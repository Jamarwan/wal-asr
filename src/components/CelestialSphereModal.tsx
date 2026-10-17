import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { formatHijriUmmAlQura } from '../lib/hijri';
import {
  computeCelestialSphere,
  CelestialSpherePayload,
  CelestialSphereSettings,
  DEFAULT_CELESTIAL_SETTINGS,
  civilNoonUtc,
} from '../lib/celestialSphereService';
import { buildCelestialSphereHtml } from '../lib/celestialSphereHtml';
import { CelestialSphereSettingsModal } from './CelestialSphereSettingsModal';
import {
  KAABA_LAT,
  KAABA_LNG,
  KAABA_COORDINATES,
  KAABA_ELEVATION,
} from '../lib/compass/qiblaMath';
import { useCompassSensor } from '../lib/compass/useCompassSensor';
import {
  UmmAlQuraCriterionResult,
  getHijriYearOverview,
} from '../lib/hijriUmmAlQura';

function formatMakkahClock(date: Date | null, lang: SupportedLanguage): string {
  if (!date) return '--:--';
  const makkahDate = new Date(date.getTime() + 3 * 3600000);
  const hh = String(makkahDate.getUTCHours()).padStart(2, '0');
  const mm = String(makkahDate.getUTCMinutes()).padStart(2, '0');
  const str = `${hh}:${mm}`;
  return lang === 'ar' ? toArabicDigits(str) : str;
}

function formatMakkahDateStr(date: Date | null, lang: SupportedLanguage): string {
  if (!date) return '---';
  const makkahDate = new Date(date.getTime() + 3 * 3600000);
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const s = makkahDate.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return lang === 'ar' ? toArabicDigits(s) : s;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  language?: SupportedLanguage;
  initialSettings?: CelestialSphereSettings;
  onSettingsChange?: (s: CelestialSphereSettings) => void;
  viewMode?: 'local' | 'kaaba';
  onViewModeChange?: (m: 'local' | 'kaaba') => void;
  fixedKaaba?: boolean;
  initialDate?: Date;
  initialIsLive?: boolean;
  initialCameraMode?: 'external' | 'observer';
  activeEventTarget?: 'sun' | 'moon' | 'both' | null;
  activeEventTitle?: string | null;
  day29Criterion?: UmmAlQuraCriterionResult | null;
  selectedAstroEvent?: 'conjunction' | 'sunset' | 'moonset' | 'lag' | null;
  onSelectAstroEvent?: (event: 'conjunction' | 'sunset' | 'moonset' | 'lag') => void;
  onResetToLive?: () => void;
  onDateChange?: (date: Date, isLive: boolean) => void;
  onCameraModeChange?: (mode: 'external' | 'observer') => void;
}

export const CelestialSphereModal: React.FC<Props> = ({
  visible,
  onClose,
  lat,
  lon,
  language = 'fr',
  initialSettings = DEFAULT_CELESTIAL_SETTINGS,
  onSettingsChange,
  viewMode = 'local',
  onViewModeChange,
  fixedKaaba = false,
  initialDate,
  initialIsLive,
  initialCameraMode,
  activeEventTarget = null,
  activeEventTitle = null,
  day29Criterion = null,
  selectedAstroEvent = null,
  onSelectAstroEvent,
  onResetToLive,
  onDateChange,
  onCameraModeChange,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(initialDate ? new Date(initialDate.getTime()) : new Date());
  const [isLive, setIsLive] = useState<boolean>(initialIsLive !== undefined ? initialIsLive : true);
  const [currentViewMode, setCurrentViewMode] = useState<'local' | 'kaaba'>(fixedKaaba ? 'kaaba' : viewMode);
  const [settings, setSettings] = useState<CelestialSphereSettings>(initialSettings);
  const [settingsModalVisible, setSettingsModalVisible] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [cameraMode, setCameraMode] = useState<'external' | 'observer'>(initialCameraMode || 'external');
  const [selectedBodyTarget, setSelectedBodyTarget] = useState<'sun' | 'moon' | null>(
    activeEventTarget === 'both' ? 'sun' : (activeEventTarget ?? null)
  );
  const [liveCompassActive, setLiveCompassActive] = useState<boolean>(false);
  const [localSelectedEvent, setLocalSelectedEvent] = useState<'conjunction' | 'sunset' | 'moonset' | 'lag' | null>(
    selectedAstroEvent ?? null
  );

  useEffect(() => {
    setLocalSelectedEvent(selectedAstroEvent ?? null);
  }, [selectedAstroEvent]);

  useEffect(() => {
    if (activeEventTarget) {
      setSelectedBodyTarget(activeEventTarget === 'both' ? 'sun' : activeEventTarget);
    }
  }, [activeEventTarget]);

  const effectiveEventTarget = selectedBodyTarget;

  const effectiveLat = fixedKaaba || currentViewMode === 'kaaba' ? KAABA_LAT : lat;
  const effectiveLon = fixedKaaba || currentViewMode === 'kaaba' ? KAABA_LNG : lon;

  const compassReading = useCompassSensor(liveCompassActive && visible, lat, lon);

  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // Synchronisation continue du cap de la boussole physique vers la sphère 3D
  useEffect(() => {
    if (!liveCompassActive || !visible) return;
    webViewRef.current?.injectJavaScript(`
      if (window.setCompassHeading) window.setCompassHeading(${compassReading.heading});
      true;
    `);
  }, [liveCompassActive, visible, compassReading.heading]);

  useEffect(() => {
    if (!fixedKaaba && viewMode) setCurrentViewMode(viewMode);
  }, [viewMode, fixedKaaba]);

  const switchMode = (m: 'local' | 'kaaba') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    setCurrentViewMode(m);
    onViewModeChange?.(m);
  };

  useEffect(() => {
    if (visible && initialSettings) {
      setSettings(initialSettings);
      const settingsJson = JSON.stringify(initialSettings);
      webViewRef.current?.injectJavaScript(`
        if (window.updateCelestialSettings) window.updateCelestialSettings(${settingsJson});
        if (window.setGridVisible) window.setGridVisible(${initialSettings.showGrid});
        if (window.setPlanetsVisible) window.setPlanetsVisible(${initialSettings.showPlanets});
        if (window.setStarsVisible) window.setStarsVisible(${initialSettings.showStars});
        if (window.setConstellationsVisible) window.setConstellationsVisible(${initialSettings.showConstellations});
        true;
      `);
    }
  }, [visible, initialSettings]);

  // Synchronisation temporelle et caméra STRICTEMENT à l'ouverture de la modale plein écran
  const wasVisibleRef = useRef<boolean>(false);
  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      wasVisibleRef.current = true;
      if (initialDate) {
        setCurrentDate(new Date(initialDate.getTime()));
      }
      if (initialIsLive !== undefined) {
        setIsLive(initialIsLive);
      }
      if (initialCameraMode) {
        setCameraMode(initialCameraMode);
        webViewRef.current?.injectJavaScript(`if (window.setCameraMode) window.setCameraMode('${initialCameraMode}'); true;`);
      }
    } else if (!visible) {
      wasVisibleRef.current = false;
    }
  }, [visible]);

  // Horloge en direct si mode isLive activé
  useEffect(() => {
    if (!visible || !isLive) return;
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, isLive]);

  // Fuseau horaire d'affichage (Riyad pour la Kaaba, sinon fuseau local du téléphone)
  const displayTz = fixedKaaba || currentViewMode === 'kaaba' ? 'Asia/Riyadh' : undefined;

  // Calcul astronomique
  const payload: CelestialSpherePayload = useMemo(() => {
    return computeCelestialSphere(effectiveLat, effectiveLon, currentDate, language, displayTz);
  }, [effectiveLat, effectiveLon, currentDate, language, displayTz]);

  // Détermination de l'azimut et de l'élévation cibles de l'astre (événement ou astre du jour/nuit en direct)
  const targetAstroCoords = useMemo(() => {
    if (effectiveEventTarget === 'moon') {
      return { az: payload.moon.azimuth, alt: payload.moon.altitude };
    }
    if (effectiveEventTarget === 'sun') {
      return { az: payload.sun.azimuth, alt: payload.sun.altitude };
    }
    if (effectiveEventTarget === 'both') {
      return { az: payload.sun.azimuth, alt: payload.sun.altitude };
    }
    // En journée ou crépuscule civil : cibler le Soleil
    if (payload.sun.altitude > -6) {
      return { az: payload.sun.azimuth, alt: payload.sun.altitude };
    }
    // La nuit : cibler la Lune par défaut avec son altitude réelle
    return { az: payload.moon.azimuth, alt: payload.moon.altitude };
  }, [effectiveEventTarget, payload.sun.azimuth, payload.sun.altitude, payload.moon.azimuth, payload.moon.altitude]);

  // Réorientation automatique de la sphère lors de l'ouverture ou du changement d'événement
  const prevModalEventTargetRef = useRef<string | null>(null);
  const prevVisibleRef = useRef<boolean>(false);
  useEffect(() => {
    if (!visible) {
      prevVisibleRef.current = false;
      return;
    }
    const justOpened = !prevVisibleRef.current && visible;
    prevVisibleRef.current = visible;

    if (!loading && (justOpened || (activeEventTarget && activeEventTarget !== prevModalEventTargetRef.current))) {
      prevModalEventTargetRef.current = activeEventTarget;
      webViewRef.current?.injectJavaScript(`if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt}); true;`);
    } else if (!activeEventTarget) {
      prevModalEventTargetRef.current = null;
    }
  }, [visible, loading, activeEventTarget, targetAstroCoords]);

  // Réorientation automatique lors du basculement Kaaba <-> Local dans la modale
  const prevModalViewModeRef = useRef<string>(currentViewMode);
  useEffect(() => {
    if (loading || !visible) return;
    if (currentViewMode !== prevModalViewModeRef.current) {
      prevModalViewModeRef.current = currentViewMode;
      webViewRef.current?.injectJavaScript(`if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt}); true;`);
    }
  }, [loading, visible, currentViewMode, targetAstroCoords]);

  // Synchronisation des dates Grégorienne & Hégirienne (Oumm al-Qura) avec le lecteur temporel
  // Les deux jours basculent ensemble à minuit du fuseau affiché (Riyad pour la Kaaba).
  const hijriInfo = useMemo(() => {
    return formatHijriUmmAlQura(civilNoonUtc(currentDate, displayTz), language);
  }, [currentDate, language, displayTz]);

  const gregorianDateStr = useMemo(() => {
    const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
    const effectiveTz = fixedKaaba || currentViewMode === 'kaaba' ? 'Asia/Riyadh' : undefined;
    const str = currentDate.toLocaleDateString(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(effectiveTz ? { timeZone: effectiveTz } : {}),
    });
    return language === 'ar' ? toArabicDigits(str) : str;
  }, [currentDate, language, currentViewMode, fixedKaaba]);

  const hijriDateStr = useMemo(() => {
    if (language === 'ar') {
      return hijriInfo.formattedAr;
    }
    return hijriInfo.formatted;
  }, [hijriInfo, language]);

  // HTML initial - intègre settings et cible astronomique
  const htmlContent = useMemo(() => {
    return buildCelestialSphereHtml({
      payload,
      compact: false,
      language,
      settings,
      viewMode: currentViewMode,
      initialCameraMode: cameraMode,
      targetAz: targetAstroCoords.az,
      targetAlt: targetAstroCoords.alt,
    });
  }, [effectiveLat, effectiveLon, language, currentViewMode, settings]);

  // Injection fluide des mises à jour des coordonnées sans recharger
  useEffect(() => {
    if (!visible || loading) return;
    const dataJson = JSON.stringify({
      observerLat: payload.observerLat,
      observerLon: payload.observerLon,
      lstHours: payload.lstHours,
      sun: { alt: payload.sun.altitude, az: payload.sun.azimuth },
      moon: {
        alt: payload.moon.altitude,
        az: payload.moon.azimuth,
        phaseFraction: payload.moon.phaseFraction,
        phaseAngle: payload.moon.phaseAngle,
        brightLimbAngleDeg: payload.moon.brightLimbAngleDeg,
        zenithLimbAngleDeg: payload.moon.zenithLimbAngleDeg,
        parallacticAngleDeg: payload.moon.parallacticAngleDeg,
        frameNumber: payload.moon.frameNumber,
        rotationDeg: payload.moon.rotationDeg,
      },
      sunTrajectory: payload.sunTrajectory,
      moonTrajectory: payload.moonTrajectory,
      equatorTrajectory: payload.equatorTrajectory,
      eclipticTrajectory: payload.eclipticTrajectory,
      planets: payload.planets.map((p) => ({
        key: p.key,
        name: p.name,
        alt: p.altitude,
        az: p.azimuth,
        color: p.color,
      })),
      stars: (payload.stars || []).map((s) => ({
        key: s.key,
        name: s.name,
        alt: s.altitude,
        az: s.azimuth,
        mag: s.mag,
        color: s.color,
        glowColor: s.glowColor,
        isSuper: s.isSuperBright,
      })),
      targetAz: targetAstroCoords.az,
      targetAlt: targetAstroCoords.alt,
    });
    webViewRef.current?.injectJavaScript(`window.updateCelestialSphere && window.updateCelestialSphere(${dataJson}); true;`);
  }, [payload, loading, visible, targetAstroCoords]);

  // Application des paramètres à la volée
  const applySettings = (newSettings: CelestialSphereSettings) => {
    setSettings(newSettings);
    onSettingsChange?.(newSettings);
    const settingsJson = JSON.stringify(newSettings);
    webViewRef.current?.injectJavaScript(`
      if (window.updateCelestialSettings) window.updateCelestialSettings(${settingsJson});
      if (window.setGridVisible) window.setGridVisible(${newSettings.showGrid});
      if (window.setPlanetsVisible) window.setPlanetsVisible(${newSettings.showPlanets});
      if (window.setStarsVisible) window.setStarsVisible(${newSettings.showStars});
      if (window.setConstellationsVisible) window.setConstellationsVisible(${newSettings.showConstellations});
      true;
    `);
  };

  const toggleToolbarOption = (key: keyof CelestialSphereSettings) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    const updated = { ...settings, [key]: !settings[key] };
    applySettings(updated);
  };

  const toggleCameraMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    const nextMode = cameraMode === 'observer' ? 'external' : 'observer';
    setCameraMode(nextMode);
    onCameraModeChange?.(nextMode);
    webViewRef.current?.injectJavaScript(`
      if (window.setCameraMode) window.setCameraMode('${nextMode}', ${targetAstroCoords.az}, ${targetAstroCoords.alt});
      true;
    `);
  };

  const handleZoom = (delta: 1 | -1) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    webViewRef.current?.injectJavaScript(`window.zoomCelestial && window.zoomCelestial(${delta}); true;`);
  };

  const handleCardinal = (dir: 'N' | 'O' | 'E' | 'S') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    webViewRef.current?.injectJavaScript(`window.lookAtCardinal && window.lookAtCardinal('${dir}'); true;`);
  };

  const handleCompassPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
    const nextState = !liveCompassActive;
    setLiveCompassActive(nextState);
    if (!nextState) {
      webViewRef.current?.injectJavaScript(`
        if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
        true;
      `);
    }
  };

  const handleResetToCurrentLocation = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
    if (currentViewMode !== 'local' && !fixedKaaba) {
      setCurrentViewMode('local');
      onViewModeChange?.('local');
    }
    setIsLive(true);
    setCurrentDate(new Date());
    webViewRef.current?.injectJavaScript(`
      if (window.clearTarget) window.clearTarget();
      if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
      true;
    `);
  };

  const handleLookAtHorizon = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
    setCameraMode('observer');
    onCameraModeChange?.('observer');
    webViewRef.current?.injectJavaScript(`
      if (window.lookAtHorizon) window.lookAtHorizon();
      true;
    `);
  };

  const addTime = (hours: number) => {
    setIsLive(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    const nextDate = new Date(currentDate.getTime() + hours * 3600 * 1000);
    setCurrentDate(nextDate);
    onDateChange?.(nextDate, false);
  };

  const effectiveCriterion: UmmAlQuraCriterionResult | null = useMemo(() => {
    if (day29Criterion) return day29Criterion;
    if (!fixedKaaba) return null;
    try {
      const overview = getHijriYearOverview(currentDate);
      const m = overview.months.find((x) => x.monthIndex === overview.currentMonthIndex) || overview.months[0];
      return m ? m.criterion : null;
    } catch {
      return null;
    }
  }, [day29Criterion, fixedKaaba, currentDate]);

  const cardTexts = {
    fr: {
      conjunction: 'Conjonction géocentrique',
      sunset: 'Coucher du soleil',
      moonset: 'Coucher de la lune',
      lag: 'Durée de présence (المكث)',
      minUnit: 'min',
      kaabaBadge: 'Sainte Kaaba · Examen du 29ᵉ jour',
    },
    ar: {
      conjunction: 'الاقتران المركزي',
      sunset: 'غروب الشمس',
      moonset: 'غروب القمر',
      lag: 'مدة المكث',
      minUnit: 'د',
      kaabaBadge: 'الكعبة المشرفة · فحص ليلة ٢٩',
    },
    en: {
      conjunction: 'Geocentric Conjunction',
      sunset: 'Sunset in Makkah',
      moonset: 'Moonset in Makkah',
      lag: 'Moon Lag Time',
      minUnit: 'min',
      kaabaBadge: 'Holy Kaaba · 29th Day Exam',
    },
  };
  const curTexts = cardTexts[language] || cardTexts.fr;

  const lagMinutes = effectiveCriterion?.lagMinutes ?? 0;
  const isLagPositive = lagMinutes > 0;
  const lagAbs = Math.abs(lagMinutes);
  const lagAbsFormatted = language === 'ar' ? toArabicDigits(lagAbs.toFixed(1)) : lagAbs.toFixed(1);
  const lagFormatted = `${isLagPositive ? '+' : '-'}${lagAbsFormatted} ${curTexts.minUnit}`;

  const hasActiveEvent = !isLive && !!localSelectedEvent;

  const eventDisplayTitle = useMemo(() => {
    if (isLive || !localSelectedEvent || !effectiveCriterion) return null;
    const dateFormatted = formatMakkahDateStr(effectiveCriterion.sunsetMecca, language);
    switch (localSelectedEvent) {
      case 'conjunction':
        return language === 'ar'
          ? `الاقتران المركزي · ${formatMakkahClock(effectiveCriterion.conjunctionDate, language)} (${dateFormatted})`
          : language === 'en'
          ? `Geocentric Conjunction · ${formatMakkahClock(effectiveCriterion.conjunctionDate, language)} (${dateFormatted})`
          : `Conjonction géocentrique · ${formatMakkahClock(effectiveCriterion.conjunctionDate, language)} (${dateFormatted})`;
      case 'sunset':
        return language === 'ar'
          ? `غروب الشمس بمكة · ${formatMakkahClock(effectiveCriterion.sunsetMecca, language)} (${dateFormatted})`
          : language === 'en'
          ? `Sunset in Makkah · ${formatMakkahClock(effectiveCriterion.sunsetMecca, language)} (${dateFormatted})`
          : `Coucher du soleil à La Mecque · ${formatMakkahClock(effectiveCriterion.sunsetMecca, language)} (${dateFormatted})`;
      case 'moonset':
        return language === 'ar'
          ? `غروب القمر بمكة · ${formatMakkahClock(effectiveCriterion.moonsetMecca, language)} (${dateFormatted})`
          : language === 'en'
          ? `Moonset in Makkah · ${formatMakkahClock(effectiveCriterion.moonsetMecca, language)} (${dateFormatted})`
          : `Coucher de la lune à La Mecque · ${formatMakkahClock(effectiveCriterion.moonsetMecca, language)} (${dateFormatted})`;
      case 'lag':
        return language === 'ar'
          ? `مدة المكث · ${lagFormatted} (${dateFormatted})`
          : language === 'en'
          ? `Moon Lag Time · ${lagFormatted} (${dateFormatted})`
          : `Durée de présence (المكث) · ${lagFormatted} (${dateFormatted})`;
      default:
        return null;
    }
  }, [isLive, localSelectedEvent, effectiveCriterion, language, lagFormatted]);

  const handleCardPress = (eventKey: 'conjunction' | 'sunset' | 'moonset' | 'lag') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    if (localSelectedEvent === eventKey && !isLive) {
      resetToNow();
      return;
    }

    setLocalSelectedEvent(eventKey);
    onSelectAstroEvent?.(eventKey);
    if (!effectiveCriterion) return;

    setIsLive(false);

    let targetDate: Date | null = null;
    let targetType: 'sun' | 'moon' | 'both' = 'sun';

    switch (eventKey) {
      case 'conjunction':
        targetDate = effectiveCriterion.conjunctionDate;
        targetType = 'both';
        break;
      case 'sunset':
        targetDate = effectiveCriterion.sunsetMecca;
        targetType = 'sun';
        break;
      case 'moonset':
        targetDate = effectiveCriterion.moonsetMecca;
        targetType = 'moon';
        break;
      case 'lag':
        targetDate = effectiveCriterion.sunsetMecca;
        targetType = 'moon';
        break;
    }

    if (targetDate) {
      const newD = new Date(targetDate.getTime());
      setCurrentDate(newD);
      onDateChange?.(newD, false);
      setSelectedBodyTarget(targetType === 'both' ? 'sun' : targetType);
      const az = targetType === 'moon' ? payload.moon.azimuth : payload.sun.azimuth;
      const alt = targetType === 'moon' ? payload.moon.altitude : payload.sun.altitude;
      webViewRef.current?.injectJavaScript(`
        if (window.lookAtAzimuth) window.lookAtAzimuth(${az}, ${alt});
        true;
      `);
    }
  };

  const resetToNow = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
    setIsLive(true);
    setLocalSelectedEvent(null);
    onResetToLive?.();
    const now = new Date();
    setCurrentDate(now);
    onDateChange?.(now, true);
    webViewRef.current?.injectJavaScript(`
      if (window.clearTarget) window.clearTarget();
      if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
      true;
    `);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: Math.max(insets.top, StatusBar.currentHeight || 0),
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent />

        {/* En-tête : si fixedKaaba (Kaaba exclusive), continuité de l'examen du 29e jour sans le titre "Sphère Céleste 3D", sinon en-tête standard */}
        {fixedKaaba ? (
          <View style={styles.kaabaHeaderContainer}>
            {/* Barre supérieure compacte : [X], Badge Kaaba / Examen du 29e jour, [↻] */}
            <View style={[styles.kaabaTopBar, isRTL && { flexDirection: 'row-reverse' }]}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => { });
                  onClose();
                }}
                accessibilityLabel={language === 'ar' ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
              >
                <Ionicons name="close" size={22} color="#F2E7D2" />
              </TouchableOpacity>

              <View style={[styles.kaabaExamBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={{ fontSize: 11 }}>🕋</Text>
                <Text style={styles.kaabaExamBadgeText}>
                  {curTexts.kaabaBadge}
                </Text>
              </View>

              <TouchableOpacity style={styles.iconBtn} onPress={resetToNow}>
                <Ionicons name="refresh" size={18} color={isLive ? '#4ADE80' : '#F2E7D2'} />
              </TouchableOpacity>
            </View>

            {/* Grille 2x2 des 4 petites cartes interactives de l'examen astronomique */}
            <View style={[styles.modalMetricsGrid, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* 1. Conjonction géocentrique */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleCardPress('conjunction')}
                style={[
                  styles.modalMetricCell,
                  hasActiveEvent && localSelectedEvent === 'conjunction' && styles.modalMetricCellActiveGold,
                ]}
              >
                <View style={[styles.modalMetricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="sparkles" size={11} color="#CFAE68" />
                  <Text
                    style={[
                      styles.modalMetricCellLabel,
                      hasActiveEvent && localSelectedEvent === 'conjunction' && { color: '#CFAE68' },
                      { textAlign: isRTL ? 'right' : 'left' },
                    ]}
                    numberOfLines={1}
                  >
                    {curTexts.conjunction}
                  </Text>
                  {hasActiveEvent && localSelectedEvent === 'conjunction' && (
                    <Ionicons name="eye" size={11} color="#CFAE68" style={{ marginStart: 'auto' }} />
                  )}
                </View>
                <Text style={[styles.modalMetricCellValue, { textAlign: isRTL ? 'right' : 'left' }]}>
                  {formatMakkahClock(effectiveCriterion?.conjunctionDate ?? null, language)}
                </Text>
              </TouchableOpacity>

              {/* 2. Coucher du soleil */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleCardPress('sunset')}
                style={[
                  styles.modalMetricCell,
                  hasActiveEvent && localSelectedEvent === 'sunset' && styles.modalMetricCellActiveGold,
                ]}
              >
                <View style={[styles.modalMetricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Feather name="sunset" size={11} color="#CFAE68" />
                  <Text
                    style={[
                      styles.modalMetricCellLabel,
                      hasActiveEvent && localSelectedEvent === 'sunset' && { color: '#CFAE68' },
                      { textAlign: isRTL ? 'right' : 'left' },
                    ]}
                    numberOfLines={1}
                  >
                    {curTexts.sunset}
                  </Text>
                  {hasActiveEvent && localSelectedEvent === 'sunset' && (
                    <Ionicons name="eye" size={11} color="#CFAE68" style={{ marginStart: 'auto' }} />
                  )}
                </View>
                <Text style={[styles.modalMetricCellValue, { textAlign: isRTL ? 'right' : 'left' }]}>
                  {formatMakkahClock(effectiveCriterion?.sunsetMecca ?? null, language)}
                </Text>
              </TouchableOpacity>

              {/* 3. Coucher de la lune */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleCardPress('moonset')}
                style={[
                  styles.modalMetricCell,
                  hasActiveEvent && localSelectedEvent === 'moonset' && styles.modalMetricCellActiveCyan,
                ]}
              >
                <View style={[styles.modalMetricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Feather name="moon" size={11} color="#38BDF8" />
                  <Text
                    style={[
                      styles.modalMetricCellLabel,
                      hasActiveEvent && localSelectedEvent === 'moonset' && { color: '#38BDF8' },
                      { textAlign: isRTL ? 'right' : 'left' },
                    ]}
                    numberOfLines={1}
                  >
                    {curTexts.moonset}
                  </Text>
                  {hasActiveEvent && localSelectedEvent === 'moonset' && (
                    <Ionicons name="eye" size={11} color="#38BDF8" style={{ marginStart: 'auto' }} />
                  )}
                </View>
                <Text style={[styles.modalMetricCellValue, { textAlign: isRTL ? 'right' : 'left' }]}>
                  {formatMakkahClock(effectiveCriterion?.moonsetMecca ?? null, language)}
                </Text>
              </TouchableOpacity>

              {/* 4. Durée de présence (المكث) */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleCardPress('lag')}
                style={[
                  styles.modalMetricCell,
                  hasActiveEvent && localSelectedEvent === 'lag' && (isLagPositive ? styles.modalMetricCellActiveEmerald : styles.modalMetricCellActiveRed),
                ]}
              >
                <View style={[styles.modalMetricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Feather name="clock" size={11} color={isLagPositive ? '#10B981' : '#EF4444'} />
                  <Text
                    style={[
                      styles.modalMetricCellLabel,
                      hasActiveEvent && localSelectedEvent === 'lag' && { color: isLagPositive ? '#10B981' : '#EF4444' },
                      { textAlign: isRTL ? 'right' : 'left' },
                    ]}
                    numberOfLines={1}
                  >
                    {curTexts.lag}
                  </Text>
                  {hasActiveEvent && localSelectedEvent === 'lag' && (
                    <Ionicons name="eye" size={11} color={isLagPositive ? '#10B981' : '#EF4444'} style={{ marginStart: 'auto' }} />
                  )}
                </View>
                <Text
                  style={[
                    styles.modalMetricCellValue,
                    { color: isLagPositive ? '#10B981' : '#EF4444', textAlign: isRTL ? 'right' : 'left' },
                  ]}
                >
                  {lagFormatted}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => {
                Haptics.selectionAsync().catch(() => { });
                onClose();
              }}
              accessibilityLabel={language === 'ar' ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
            >
              <Ionicons name="close" size={24} color="#F2E7D2" />
            </TouchableOpacity>

            <View style={styles.headerTitleBox}>
              <Text style={styles.titleText}>
                {isRTL ? 'القبة السماوية 3D' : language === 'en' ? '3D Celestial Sphere' : 'Sphère Céleste 3D'}
              </Text>
              {/* Sélecteur Vue Locale vs Sainte Kaaba pour les sphères non exclusives */}
              <View style={[styles.modalViewModeSelector, isRTL && { flexDirection: 'row-reverse' }]}>
                <TouchableOpacity
                  style={[styles.modalViewModeBtn, currentViewMode === 'local' && styles.modalViewModeBtnActive]}
                  onPress={() => switchMode('local')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="location-sharp" size={10} color={currentViewMode === 'local' ? '#F2E7D2' : '#94A3B8'} />
                  <Text style={[styles.modalViewModeText, currentViewMode === 'local' && styles.modalViewModeTextActive]}>
                    {isRTL ? 'محلي' : language === 'en' ? 'Local' : 'Locale'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalViewModeBtn, currentViewMode === 'kaaba' && styles.modalViewModeBtnActive]}
                  onPress={() => switchMode('kaaba')}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 9 }}>🕋</Text>
                  <Text style={[styles.modalViewModeText, currentViewMode === 'kaaba' && styles.modalViewModeTextActive]}>
                    {isRTL ? 'الكعبة' : 'Kaaba'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.iconBtn} onPress={resetToNow}>
              <Ionicons name="refresh" size={20} color={isLive ? '#4ADE80' : '#F2E7D2'} />
            </TouchableOpacity>
          </View>
        )}

        {/* Double date Grégorienne & Hégirienne (Oumm al-Qura) synchronisée avec le lecteur temporel */}
        <View
          style={[
            styles.dualDateRow,
            hasActiveEvent && {
              borderColor: '#CFAE68',
              borderWidth: 1.5,
              backgroundColor: 'rgba(207, 174, 104, 0.12)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          {eventDisplayTitle ? (
            <Text style={[styles.dateBadgeText, { color: '#CFAE68', fontFamily: 'Outfit_700Bold' }]}>
              {eventDisplayTitle}
            </Text>
          ) : (
            <>
              <Text style={[styles.dateBadgeText, hasActiveEvent ? { color: '#F2E7D2', fontFamily: 'Outfit_600SemiBold' } : null]}>
                {gregorianDateStr}
              </Text>

              <Text style={[styles.dateDividerDot, hasActiveEvent && { color: '#CFAE68' }]}>·</Text>

              <Text style={[styles.dateBadgeText, { color: '#CFAE68', fontFamily: hasActiveEvent ? 'Outfit_700Bold' : 'Outfit_600SemiBold' }]}>
                {hijriDateStr}
              </Text>
            </>
          )}
        </View>

        {/* Stepper Temporel interactif */}
        <View
          style={[
            styles.timeStepper,
            hasActiveEvent && {
              borderColor: 'rgba(207, 174, 104, 0.5)',
              borderWidth: 1,
            },
          ]}
        >
          <View style={[styles.timeDisplay, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.timeValue, hasActiveEvent && { color: '#CFAE68' }]}>{payload.timeStr}</Text>
          </View>

          <View style={[styles.stepperBtns, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity style={styles.stepBtn} onPress={() => addTime(-24)}>
              <Text style={styles.stepBtnText}>◀◀</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stepBtn} onPress={() => addTime(-1)}>
              <Text style={styles.stepBtnText}>◀</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.stepBtn, isLive && styles.stepBtnActive]}
              onPress={() => {
                if (!isLive) {
                  resetToNow();
                } else {
                  setIsLive(false);
                  onDateChange?.(currentDate, false);
                }
              }}
            >
              <Text style={[styles.stepBtnText, isLive && { color: '#4ADE80' }]}>
                {isLive ? '⏸' : '▶'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stepBtn} onPress={() => addTime(1)}>
              <Text style={styles.stepBtnText}>▶</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stepBtn} onPress={() => addTime(24)}>
              <Text style={styles.stepBtnText}>▶▶</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Vue 3D WebView */}
        <View style={styles.webviewWrapper}>
          <WebView
            ref={webViewRef}
            source={{ html: htmlContent, baseUrl: 'file:///android_asset/' }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            overScrollMode="never"
            androidLayerType="hardware"
            originWhitelist={['*']}
            allowFileAccess={true}
            allowFileAccessFromFileURLs={true}
            allowUniversalAccessFromFileURLs={true}
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.type === 'cameraModeChange') {
                  setCameraMode(data.mode);
                  onCameraModeChange?.(data.mode);
                }
              } catch { }
            }}
            onLoadEnd={() => {
              setLoading(false);
              const settingsJson = JSON.stringify(settings);
              const dataJson = JSON.stringify({
                observerLat: payload.observerLat,
                observerLon: payload.observerLon,
                lstHours: payload.lstHours,
                sun: { alt: payload.sun.altitude, az: payload.sun.azimuth },
                moon: {
                  alt: payload.moon.altitude,
                  az: payload.moon.azimuth,
                  phaseFraction: payload.moon.phaseFraction,
                  phaseAngle: payload.moon.phaseAngle,
                  brightLimbAngleDeg: payload.moon.brightLimbAngleDeg,
                  zenithLimbAngleDeg: payload.moon.zenithLimbAngleDeg,
                  parallacticAngleDeg: payload.moon.parallacticAngleDeg,
                  frameNumber: payload.moon.frameNumber,
                  rotationDeg: payload.moon.rotationDeg,
                },
                sunTrajectory: payload.sunTrajectory,
                moonTrajectory: payload.moonTrajectory,
                equatorTrajectory: payload.equatorTrajectory,
                eclipticTrajectory: payload.eclipticTrajectory,
                planets: payload.planets.map((p) => ({
                  key: p.key,
                  name: p.name,
                  alt: p.altitude,
                  az: p.azimuth,
                  color: p.color,
                })),
                stars: (payload.stars || []).map((s) => ({
                  key: s.key,
                  name: s.name,
                  alt: s.altitude,
                  az: s.azimuth,
                  mag: s.mag,
                  color: s.color,
                  glowColor: s.glowColor,
                  isSuper: s.isSuperBright,
                })),
              });
              const targetAz = targetAstroCoords ? targetAstroCoords.az : null;
              const targetAlt = targetAstroCoords ? targetAstroCoords.alt : null;
              webViewRef.current?.injectJavaScript(`
                if (window.updateCelestialSphere) window.updateCelestialSphere(${dataJson});
                if (window.updateCelestialSettings) window.updateCelestialSettings(${settingsJson});
                if (window.setGridVisible) window.setGridVisible(${settings.showGrid});
                if (window.setPlanetsVisible) window.setPlanetsVisible(${settings.showPlanets});
                if (window.setStarsVisible) window.setStarsVisible(${settings.showStars});
                if (window.setConstellationsVisible) window.setConstellationsVisible(${settings.showConstellations});
                if (window.setCameraMode) window.setCameraMode('${cameraMode}');
                ${targetAz !== null ? `if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAz}, ${targetAlt});` : ''}
                true;
              `);
            }}
          />

          {/* Bouton flottant haut-gauche : Boussole Céleste (Technologie 9-axes Qibla) */}
          <TouchableOpacity
            style={[
              styles.floatBtnTopLeft,
              liveCompassActive && {
                backgroundColor: 'rgba(245, 158, 11, 0.35)',
                borderColor: '#F59E0B',
              },
            ]}
            onPress={handleCompassPress}
            activeOpacity={0.7}
          >
            <Ionicons
              name={liveCompassActive ? 'compass' : 'compass-outline'}
              size={20}
              color={liveCompassActive ? '#F59E0B' : '#CBD5E1'}
            />
          </TouchableOpacity>

          {/* Bouton flottant haut-gauche 2 : Revenir à la localisation actuelle (quand boussole inactive) */}
          {!liveCompassActive && (
            <TouchableOpacity
              style={[
                styles.floatBtnLocate,
                currentViewMode === 'kaaba' && {
                  borderColor: '#F59E0B',
                },
              ]}
              onPress={handleResetToCurrentLocation}
              activeOpacity={0.7}
            >
              <Ionicons
                name="locate"
                size={20}
                color={currentViewMode === 'kaaba' ? '#F59E0B' : '#CBD5E1'}
              />
            </TouchableOpacity>
          )}

          {/* Bouton flottant haut-droite : Vue Horizon instantanée (ajuste automatiquement la caméra observateur au niveau de l'horizon) */}
          <TouchableOpacity
            style={styles.floatBtnTopRight}
            onPress={handleLookAtHorizon}
            activeOpacity={0.7}
            accessibilityLabel={language === 'ar' ? 'أفق الرؤية' : language === 'en' ? 'Horizon View' : 'Vue Horizon'}
          >
            <MaterialCommunityIcons
              name="panorama-horizontal-outline"
              size={20}
              color="#CBD5E1"
            />
          </TouchableOpacity>

          {/* Boutons flottants bas-droite */}
          {/* 1. Bascule vue Observateur / Externe (icône bonhomme / globe) */}
          <TouchableOpacity
            style={[
              styles.floatBtnRight,
              cameraMode === 'observer' && styles.floatBtnActive,
            ]}
            onPress={toggleCameraMode}
            activeOpacity={0.7}
          >
            <Ionicons
              name={cameraMode === 'observer' ? 'globe-outline' : 'body-outline'}
              size={20}
              color={cameraMode === 'observer' ? '#38BDF8' : '#CBD5E1'}
            />
          </TouchableOpacity>

          {/* 2. Activer / Désactiver la grille céleste */}
          <TouchableOpacity
            style={[
              styles.floatBtnGrid,
              settings.showGrid && styles.floatBtnActive,
            ]}
            onPress={() => toggleToolbarOption('showGrid')}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name="grid"
              size={20}
              color={settings.showGrid ? '#38BDF8' : '#CBD5E1'}
            />
          </TouchableOpacity>

          {/* 3. Paramètres complets (+) */}
          <TouchableOpacity
            style={styles.floatBtnMore}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setSettingsModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={22} color="#CBD5E1" />
          </TouchableOpacity>

          {/* Boutons flottants bas-gauche : Zoom (-) en haut, Zoom (+) en bas */}
          <TouchableOpacity
            style={styles.floatBtnZoomOut}
            onPress={() => handleZoom(-1)}
            activeOpacity={0.7}
          >
            <Ionicons name="remove" size={20} color="#CBD5E1" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.floatBtnZoomIn}
            onPress={() => handleZoom(1)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={20} color="#CBD5E1" />
          </TouchableOpacity>

          {loading && (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color="#CFAE68" />
              <Text style={styles.loaderText}>
                {language === 'ar'
                  ? 'جاري تحميل القبة السماوية 3D...'
                  : language === 'en'
                  ? 'Loading 3D celestial sphere...'
                  : 'Chargement de la sphère céleste 3D...'}
              </Text>
            </View>
          )}
        </View>

        {/* Indication d'interaction : centrage caméra (garantie sur 1 seule ligne) */}
        <View style={[styles.telemetryHintRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="locate-outline" size={11} color="#94A3B8" />
          <Text
            style={styles.telemetryHintText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            ellipsizeMode="tail"
          >
            {language === 'ar'
              ? 'اضغط للمحاذاة على الجرم'
              : language === 'en'
              ? 'Click to center on the body'
              : "Cliquez pour centrer sur l'astre"}
          </Text>
        </View>

        {/* Tableau de télémétrie de précision */}
        <View style={styles.telemetryBox}>
          {/* Ligne Lune */}
          <TouchableOpacity
            style={[
              styles.telemRow,
              {
                backgroundColor:
                  effectiveEventTarget === 'moon'
                    ? 'rgba(56, 189, 248, 0.16)'
                    : 'rgba(255, 255, 255, 0.02)',
                borderColor:
                  effectiveEventTarget === 'moon'
                    ? 'rgba(56, 189, 248, 0.5)'
                    : 'rgba(255, 255, 255, 0.05)',
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
              const nextTarget = effectiveEventTarget === 'moon' ? null : 'moon';
              setSelectedBodyTarget(nextTarget);
              if (nextTarget === 'moon') {
                webViewRef.current?.injectJavaScript(`if (window.lookAtAzimuth) window.lookAtAzimuth(${payload.moon.azimuth}, ${payload.moon.altitude}); true;`);
              } else {
                webViewRef.current?.injectJavaScript(`if (window.clearTarget) window.clearTarget(); true;`);
              }
            }}
            activeOpacity={0.7}
          >
            <View style={styles.telemNameCol}>
              <Text style={[styles.telemBodyName, { color: '#38BDF8' }]}>{payload.moon.name}</Text>
            </View>
            <View style={styles.telemValCol}>
              <Text style={styles.telemValLabel}>Alt:</Text>
              <Text style={styles.telemValText}>{payload.moon.altitudeDMS.formatted}</Text>
            </View>
            <View style={styles.telemValCol}>
              <Text style={styles.telemValLabel}>Az:</Text>
              <Text style={styles.telemValText}>{payload.moon.azimuthDMS.formatted}</Text>
            </View>
            <View style={styles.telemStatusCol}>
              <Text style={[styles.telemStatusText, { color: payload.moon.isVisible ? '#4ADE80' : '#64748B' }]}>
                {payload.moon.isVisible
                  ? (language === 'ar' ? 'فوق الأفق' : 'Visible')
                  : (language === 'ar' ? 'تحت الأفق' : language === 'en' ? 'Below horizon' : 'Sous horizon')}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Ligne Soleil */}
          <TouchableOpacity
            style={[
              styles.telemRow,
              {
                backgroundColor:
                  effectiveEventTarget === 'sun'
                    ? 'rgba(245, 158, 11, 0.16)'
                    : 'rgba(255, 255, 255, 0.02)',
                borderColor:
                  effectiveEventTarget === 'sun'
                    ? 'rgba(245, 158, 11, 0.5)'
                    : 'rgba(255, 255, 255, 0.05)',
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
              const nextTarget = effectiveEventTarget === 'sun' ? null : 'sun';
              setSelectedBodyTarget(nextTarget);
              if (nextTarget === 'sun') {
                webViewRef.current?.injectJavaScript(`if (window.lookAtAzimuth) window.lookAtAzimuth(${payload.sun.azimuth}, ${payload.sun.altitude}); true;`);
              } else {
                webViewRef.current?.injectJavaScript(`if (window.clearTarget) window.clearTarget(); true;`);
              }
            }}
            activeOpacity={0.7}
          >
            <View style={styles.telemNameCol}>
              <Text style={[styles.telemBodyName, { color: '#FBBF24' }]}>{payload.sun.name}</Text>
            </View>
            <View style={styles.telemValCol}>
              <Text style={styles.telemValLabel}>Alt:</Text>
              <Text style={styles.telemValText}>{payload.sun.altitudeDMS.formatted}</Text>
            </View>
            <View style={styles.telemValCol}>
              <Text style={styles.telemValLabel}>Az:</Text>
              <Text style={styles.telemValText}>{payload.sun.azimuthDMS.formatted}</Text>
            </View>
            <View style={styles.telemStatusCol}>
              <Text style={[styles.telemStatusText, { color: payload.sun.isVisible ? '#4ADE80' : '#64748B' }]}>
                {payload.sun.isVisible
                  ? (language === 'ar' ? 'فوق الأفق' : 'Visible')
                  : (language === 'ar' ? 'تحت الأفق' : language === 'en' ? 'Below horizon' : 'Sous horizon')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Bannière crépusculaire avec plage horaire à droite */}
        <View style={[styles.eventBadge, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.eventBadgeLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="notifications-outline" size={14} color="#FBBF24" />
            <Text style={styles.eventText} numberOfLines={1}>{payload.nextEventLabel}</Text>
          </View>
          {!!payload.nextEventTimeRange && (
            <Text style={styles.eventTimeRangeText}>{payload.nextEventTimeRange}</Text>
          )}
        </View>
      </View>

      {/* Modale des paramètres complets de la sphère céleste */}
      <CelestialSphereSettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        settings={settings}
        onSave={applySettings}
        language={language}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#03080A',
  },
  kaabaHeaderContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  kaabaTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  kaabaExamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(207, 174, 104, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  kaabaExamBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: '#F2E7D2',
    letterSpacing: 0.2,
  },
  modalMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 4,
  },
  modalMetricCell: {
    width: '48.8%',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    gap: 2,
  },
  modalMetricCellActiveGold: {
    backgroundColor: 'rgba(207, 174, 104, 0.22)',
    borderColor: '#CFAE68',
    borderWidth: 1.5,
  },
  modalMetricCellActiveCyan: {
    backgroundColor: 'rgba(56, 189, 248, 0.20)',
    borderColor: '#38BDF8',
    borderWidth: 1.5,
  },
  modalMetricCellActiveEmerald: {
    backgroundColor: 'rgba(16, 185, 129, 0.20)',
    borderColor: '#10B981',
    borderWidth: 1.5,
  },
  modalMetricCellActiveRed: {
    backgroundColor: 'rgba(239, 68, 68, 0.20)',
    borderColor: '#EF4444',
    borderWidth: 1.5,
  },
  modalMetricCellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modalMetricCellLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: '#94A3B8',
    flex: 1,
  },
  modalMetricCellValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: '#F2E7D2',
    fontVariant: ['tabular-nums'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBox: {
    alignItems: 'center',
  },
  titleText: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    letterSpacing: 0.3,
  },
  subtitleText: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    color: '#94A3B8',
    marginTop: 2,
  },
  modalViewModeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
    marginTop: 5,
    alignSelf: 'center',
  },
  modalViewModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
    gap: 3,
  },
  modalViewModeBtnActive: {
    backgroundColor: 'rgba(207, 174, 104, 0.28)',
    borderColor: 'rgba(207, 174, 104, 0.65)',
    borderWidth: 0.5,
  },
  modalViewModeText: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    color: '#94A3B8',
  },
  modalViewModeTextActive: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
  },
  dualDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 14,
    marginHorizontal: 16,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 4,
    marginBottom: 6,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    letterSpacing: 0.2,
  },
  dateDividerDot: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CFAE68',
    opacity: 0.6,
  },
  timeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 16,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeValue: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  stepperBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  stepBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  stepBtnActive: {
    backgroundColor: 'rgba(74, 222, 128, 0.18)',
    borderColor: '#4ADE80',
  },
  stepBtnText: {
    fontSize: 11,
    color: '#F2E7D2',
    fontFamily: 'Outfit_600SemiBold',
  },
  webviewWrapper: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#03080A',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  floatBtnTopLeft: {
    position: 'absolute',
    top: 14,
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnTopRight: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnLocate: {
    position: 'absolute',
    top: 60,
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnRight: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnGrid: {
    position: 'absolute',
    bottom: 56,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnMore: {
    position: 'absolute',
    bottom: 98,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnZoomOut: {
    position: 'absolute',
    bottom: 56,
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnZoomIn: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnActive: {
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(15, 77, 100, 0.85)',
  },
  loaderWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#03080A',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    color: '#94A3B8',
  },
  telemetryHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 2,
  },
  telemetryHintText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    color: '#94A3B8',
    letterSpacing: 0.15,
  },
  telemetryBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 10,
    borderRadius: 12,
    padding: 6,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  telemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  telemNameCol: {
    width: 55,
  },
  telemBodyName: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
  },
  telemValCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  telemValLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    color: '#64748B',
  },
  telemValText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    letterSpacing: 0.3,
  },
  telemStatusCol: {
    minWidth: 50,
    alignItems: 'flex-end',
  },
  telemStatusText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    color: '#38BDF8',
  },
  eventBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.2)',
  },
  eventBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  eventText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: '#FBBF24',
    flexShrink: 1,
  },
  eventTimeRangeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: '#FCD34D',
    letterSpacing: 0.3,
  },
});
