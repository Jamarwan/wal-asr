import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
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
import { GoldBorderCard } from './GoldBorderCard';
import { CelestialSphereModal } from './CelestialSphereModal';
import { CelestialSphereSettingsModal } from './CelestialSphereSettingsModal';
import { KAABA_COORDINATES } from '../lib/compass/qiblaMath';
import { useCompassSensor } from '../lib/compass/useCompassSensor';
import { UmmAlQuraCriterionResult } from '../lib/hijriUmmAlQura';

interface Props {
  lat: number;
  lon: number;
  language?: SupportedLanguage;
  fixedKaaba?: boolean;
  style?: any;
  showHeader?: boolean;
  borderless?: boolean;
  externalDate?: Date | null;
  activeEventTitle?: string | null;
  activeEventSubtitle?: string | null;
  activeEventTarget?: 'sun' | 'moon' | 'both' | null;
  onResetToLive?: () => void;
  showExegesis?: boolean;
  day29Criterion?: UmmAlQuraCriterionResult | null;
  selectedAstroEvent?: 'conjunction' | 'sunset' | 'moonset' | 'lag' | null;
  onSelectAstroEvent?: (event: 'conjunction' | 'sunset' | 'moonset' | 'lag') => void;
}

export const CelestialSphereCard: React.FC<Props> = ({
  lat,
  lon,
  language = 'fr',
  fixedKaaba = false,
  style,
  showHeader = true,
  borderless = false,
  externalDate = null,
  activeEventTitle = null,
  activeEventSubtitle = null,
  activeEventTarget = null,
  onResetToLive,
  showExegesis = false,
  day29Criterion = null,
  selectedAstroEvent = null,
  onSelectAstroEvent,
}) => {
  const { theme, isDark } = useTheme();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'local' | 'kaaba'>(fixedKaaba ? 'kaaba' : 'local');
  const [settings, setSettings] = useState<CelestialSphereSettings>(DEFAULT_CELESTIAL_SETTINGS);
  const [settingsModalVisible, setSettingsModalVisible] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [fullscreenVisible, setFullscreenVisible] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<'external' | 'observer'>('external');
  const [liveCompassActive, setLiveCompassActive] = useState<boolean>(false);
  const [selectedBodyTarget, setSelectedBodyTarget] = useState<'sun' | 'moon' | null>(
    activeEventTarget === 'both' ? 'sun' : (activeEventTarget ?? null)
  );

  const externalTime = externalDate ? externalDate.getTime() : null;

  // Synchronisation synchrone lors de la sélection ou bascule d'un événement astronomique externe
  const [prevEventKey, setPrevEventKey] = useState<string | null>(null);
  const [prevExternalTime, setPrevExternalTime] = useState<number | null>(null);

  if (selectedAstroEvent !== prevEventKey || externalTime !== prevExternalTime) {
    setPrevEventKey(selectedAstroEvent ?? null);
    setPrevExternalTime(externalTime);
    if (selectedAstroEvent && externalTime !== null) {
      setIsLive(false);
      setCurrentDate(new Date(externalTime));
      if (activeEventTarget) {
        setSelectedBodyTarget(activeEventTarget === 'both' ? 'sun' : activeEventTarget);
      }
    } else if (!selectedAstroEvent && prevEventKey !== null) {
      setIsLive(true);
      setCurrentDate(new Date());
      setSelectedBodyTarget(null);
    }
  }

  // Synchronisation synchrone de la cible lors du changement d'activeEventTarget
  const [prevActiveTarget, setPrevActiveTarget] = useState<'sun' | 'moon' | 'both' | null>(
    activeEventTarget === 'both' ? 'sun' : (activeEventTarget ?? null)
  );
  if (activeEventTarget !== prevActiveTarget) {
    setPrevActiveTarget(activeEventTarget ?? null);
    if (activeEventTarget) {
      setSelectedBodyTarget(activeEventTarget === 'both' ? 'sun' : activeEventTarget);
    }
  }

  const effectiveEventTarget = selectedBodyTarget;

  const effectiveLat = fixedKaaba || viewMode === 'kaaba' ? KAABA_COORDINATES.latitude : lat;
  const effectiveLon = fixedKaaba || viewMode === 'kaaba' ? KAABA_COORDINATES.longitude : lon;

  const compassReading = useCompassSensor(liveCompassActive, lat, lon);

  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // Synchronisation continue du cap de la boussole physique vers la sphère 3D
  useEffect(() => {
    if (!liveCompassActive) return;
    webViewRef.current?.injectJavaScript(`
      if (window.setCompassHeading) window.setCompassHeading(${compassReading.heading});
      true;
    `);
  }, [liveCompassActive, compassReading.heading]);

  // Horloge en direct
  useEffect(() => {
    if (!isLive) return;
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [isLive]);

  // Fuseau horaire d'affichage (Riyad pour la Kaaba, sinon fuseau local du téléphone)
  const displayTz = fixedKaaba || viewMode === 'kaaba' ? 'Asia/Riyadh' : undefined;

  // Données astronomiques recalculées en temps réel
  const payload: CelestialSpherePayload = useMemo(() => {
    return computeCelestialSphere(effectiveLat, effectiveLon, currentDate, language, displayTz);
  }, [effectiveLat, effectiveLon, currentDate, language, displayTz]);

  // Synchronisation des dates Grégorienne & Hégirienne (Oumm al-Qura) avec le lecteur temporel
  // Les deux jours basculent ensemble à minuit du fuseau affiché (Riyad pour la Kaaba).
  const hijriInfo = useMemo(() => {
    return formatHijriUmmAlQura(civilNoonUtc(currentDate, displayTz), language);
  }, [currentDate, language, displayTz]);

  const gregorianDateStr = useMemo(() => {
    const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
    const effectiveTz = fixedKaaba || viewMode === 'kaaba' ? 'Asia/Riyadh' : undefined;
    const str = currentDate.toLocaleDateString(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(effectiveTz ? { timeZone: effectiveTz } : {}),
    });
    return language === 'ar' ? toArabicDigits(str) : str;
  }, [currentDate, language, viewMode, fixedKaaba]);

  const hijriDateStr = useMemo(() => {
    if (language === 'ar') {
      return hijriInfo.formattedAr;
    }
    return hijriInfo.formatted;
  }, [hijriInfo, language]);

  // Coordonnées de l'astre cible (événement astronomique ou astre visible en temps réel)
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

  // HTML initial
  const htmlContent = useMemo(() => {
    return buildCelestialSphereHtml({
      payload,
      compact: true,
      language,
      settings,
      viewMode: fixedKaaba ? 'kaaba' : viewMode,
      initialCameraMode: cameraMode,
      targetAz: targetAstroCoords.az,
      targetAlt: targetAstroCoords.alt,
    });
  }, [effectiveLat, effectiveLon, language, viewMode, settings, fixedKaaba]);

  // Mises à jour en direct des coordonnées dans la WebView
  useEffect(() => {
    if (loading) return;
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
  }, [payload, loading, targetAstroCoords]);

  // Synchronisation des paramètres d'affichage sans rechargement
  const applySettings = (newSettings: CelestialSphereSettings) => {
    setSettings(newSettings);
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

  // Réorientation automatique de la sphère lors d'un changement d'événement astronomique
  const prevOrientEventRef = useRef<string | null>(null);
  useEffect(() => {
    if (loading) return;
    const currentOrientKey = selectedAstroEvent
      ? `${selectedAstroEvent}_${activeEventTarget}_${externalTime}`
      : null;

    if (currentOrientKey && currentOrientKey !== prevOrientEventRef.current) {
      prevOrientEventRef.current = currentOrientKey;
      webViewRef.current?.injectJavaScript(`
        if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
        true;
      `);
    } else if (!selectedAstroEvent && prevOrientEventRef.current !== null) {
      prevOrientEventRef.current = null;
      webViewRef.current?.injectJavaScript(`
        if (window.clearTarget) window.clearTarget();
        if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
        true;
      `);
    }
  }, [loading, selectedAstroEvent, activeEventTarget, externalTime, targetAstroCoords]);

  // Réorientation automatique lors du basculement Kaaba <-> Local
  const prevViewModeRef = useRef<string>(viewMode);
  useEffect(() => {
    if (loading) return;
    if (viewMode !== prevViewModeRef.current) {
      prevViewModeRef.current = viewMode;
      webViewRef.current?.injectJavaScript(`
        if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
        true;
      `);
    }
  }, [loading, viewMode, targetAstroCoords]);

  const addTime = (hours: number) => {
    setIsLive(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCurrentDate((prev) => new Date(prev.getTime() + hours * 3600 * 1000));
  };

  const resetToNow = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsLive(true);
    setCurrentDate(new Date());
    onResetToLive?.();
    webViewRef.current?.injectJavaScript(`
      if (window.clearTarget) window.clearTarget();
      if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
      true;
    `);
  };

  const toggleToolbarOption = (key: keyof CelestialSphereSettings) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const updated = { ...settings, [key]: !settings[key] };
    applySettings(updated);
  };

  const toggleCameraMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const nextMode = cameraMode === 'observer' ? 'external' : 'observer';
    setCameraMode(nextMode);
    webViewRef.current?.injectJavaScript(`
      if (window.setCameraMode) window.setCameraMode('${nextMode}', ${targetAstroCoords.az}, ${targetAstroCoords.alt});
      true;
    `);
  };

  const handleZoom = (delta: 1 | -1) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    webViewRef.current?.injectJavaScript(`window.zoomCelestial && window.zoomCelestial(${delta}); true;`);
  };

  const handleLookAtHorizon = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setCameraMode('observer');
    webViewRef.current?.injectJavaScript(`
      if (window.lookAtHorizon) window.lookAtHorizon();
      true;
    `);
  };

  const handleCardinal = (dir: 'N' | 'O' | 'E' | 'S') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    webViewRef.current?.injectJavaScript(`window.lookAtCardinal && window.lookAtCardinal('${dir}'); true;`);
  };

  const handleCompassPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const nextState = !liveCompassActive;
    setLiveCompassActive(nextState);
    if (!nextState) {
      // Re-centrage propre lors de la désactivation
      webViewRef.current?.injectJavaScript(`
        if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
        true;
      `);
    }
  };

  const handleResetToCurrentLocation = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (viewMode !== 'local' && !fixedKaaba) {
      setViewMode('local');
    }
    setIsLive(true);
    setCurrentDate(new Date());
    onResetToLive?.();
    webViewRef.current?.injectJavaScript(`
      if (window.clearTarget) window.clearTarget();
      if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
      true;
    `);
  };

  const hasActiveEvent = (!isLive && !!activeEventTitle) || !!selectedAstroEvent;

  const cardBody = (
    <>
      {/* En-tête de la carte avec sélecteur Vue Locale vs Sainte Kaaba */}
      {showHeader && (
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {isRTL ? 'القبة السماوية 3D' : language === 'en' ? '3D CELESTIAL SPHERE' : 'SPHÈRE CÉLESTE 3D'}
          </Text>

          {/* Sélecteur compact Vue Locale / Kaaba ou Badge Kaaba fixe */}
          {fixedKaaba ? (
            <View
              style={[
                styles.viewModeBtn,
                styles.viewModeBtnActive,
                {
                  backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                  borderColor: theme.gold,
                  borderWidth: 0.5,
                  paddingHorizontal: 9,
                  paddingVertical: 3.5,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Text style={{ fontSize: 10 }}>🕋</Text>
              <Text
                style={[
                  styles.viewModeText,
                  styles.viewModeTextActive,
                  { color: theme.gold, marginStart: 4 },
                ]}
              >
                {isRTL ? 'الكعبة' : 'Kaaba'}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.viewModeSelector,
                {
                  backgroundColor: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.06)',
                  borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(177, 131, 54, 0.25)',
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.viewModeBtn,
                  viewMode === 'local' && {
                    backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                    borderColor: theme.gold,
                    borderWidth: 0.5,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setViewMode('local');
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="location-sharp" size={11} color={viewMode === 'local' ? theme.gold : theme.textMuted} />
                <Text
                  style={[
                    styles.viewModeText,
                    { color: viewMode === 'local' ? theme.gold : theme.textMuted },
                    viewMode === 'local' && styles.viewModeTextActive,
                  ]}
                >
                  {isRTL ? 'محلي' : language === 'en' ? 'Local' : 'Locale'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.viewModeBtn,
                  viewMode === 'kaaba' && {
                    backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                    borderColor: theme.gold,
                    borderWidth: 0.5,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setViewMode('kaaba');
                }}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 10 }}>🕋</Text>
                <Text
                  style={[
                    styles.viewModeText,
                    { color: viewMode === 'kaaba' ? theme.gold : theme.textMuted },
                    viewMode === 'kaaba' && styles.viewModeTextActive,
                  ]}
                >
                  {isRTL ? 'الكعبة' : 'Kaaba'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}



      {/* Double date Grégorienne & Hégirienne (Oumm al-Qura) synchronisée avec le lecteur temporel */}
      <View
        style={[
          styles.dualDateRow,
          {
            backgroundColor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.04)',
            borderColor: hasActiveEvent ? theme.gold : (isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.2)'),
            borderWidth: hasActiveEvent ? 1.5 : 1,
          },
          isRTL && { flexDirection: 'row-reverse' },
        ]}
      >
        <Text style={[styles.dateBadgeText, { color: hasActiveEvent ? theme.textPrimary : theme.textSecondary, fontFamily: hasActiveEvent ? 'Outfit_600SemiBold' : 'Outfit_500Medium' }]}>
          {gregorianDateStr}
        </Text>

        <Text style={[styles.dateDividerDot, { color: theme.gold }]}>·</Text>

        <Text style={[styles.dateBadgeText, { color: theme.gold, fontFamily: 'Outfit_700Bold' }]}>
          {hijriDateStr}
        </Text>
      </View>

      {/* Stepper Temporel compact */}
      <View
        style={[
          styles.timeRow,
          {
            backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.05)',
            borderColor: hasActiveEvent ? (isDark ? 'rgba(207, 174, 104, 0.5)' : 'rgba(177, 131, 54, 0.45)') : (isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'),
            borderWidth: 1,
          },
          isRTL && { flexDirection: 'row-reverse' },
        ]}
      >
        <View style={[styles.timeInfoBox, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.timeText, { color: hasActiveEvent ? theme.gold : theme.textPrimary }]}>{payload.timeStr}</Text>
        </View>

        <View style={[styles.btnGroup, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
                },
              ]}
              onPress={() => addTime(-24)}
            >
              <Text style={[styles.miniBtnText, { color: theme.textPrimary }]}>◀◀</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
                },
              ]}
              onPress={() => addTime(-1)}
            >
              <Text style={[styles.miniBtnText, { color: theme.textPrimary }]}>◀</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
                },
                isLive && {
                  backgroundColor: isDark ? 'rgba(15, 77, 68, 0.45)' : 'rgba(0, 121, 142, 0.15)',
                  borderColor: isDark ? '#46A081' : '#00798E',
                },
              ]}
              onPress={() => (isLive ? setIsLive(false) : resetToNow())}
            >
              <Text
                style={[
                  styles.miniBtnText,
                  { color: theme.textPrimary },
                  isLive && { color: isDark ? '#46A081' : '#00798E' },
                ]}
              >
                {isLive ? '⏸' : '▶'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
                },
              ]}
              onPress={() => addTime(1)}
            >
              <Text style={[styles.miniBtnText, { color: theme.textPrimary }]}>▶</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
                },
              ]}
              onPress={() => addTime(24)}
            >
              <Text style={[styles.miniBtnText, { color: theme.textPrimary }]}>▶▶</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Conteneur 3D WebView avec boutons flottants intégrés */}
        <View style={styles.sphereContainer}>
          <WebView
            ref={webViewRef}
            source={{ html: htmlContent, baseUrl: 'file:///android_asset/' }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            nestedScrollEnabled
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
                }
              } catch {}
            }}
            onLoadEnd={() => {
              setLoading(false);
              const settingsJson = JSON.stringify(settings);
              webViewRef.current?.injectJavaScript(`
                if (window.updateCelestialSettings) window.updateCelestialSettings(${settingsJson});
                if (window.setGridVisible) window.setGridVisible(${settings.showGrid});
                if (window.setPlanetsVisible) window.setPlanetsVisible(${settings.showPlanets});
                if (window.setStarsVisible) window.setStarsVisible(${settings.showStars});
                if (window.setConstellationsVisible) window.setConstellationsVisible(${settings.showConstellations});
                if (window.setCameraMode) window.setCameraMode('${cameraMode}');
                ${targetAstroCoords ? `if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});` : ''}
                true;
              `);
            }}
          />

          {/* Bouton flottant haut-droite : Agrandir / Plein écran */}
          <TouchableOpacity
            style={[
              styles.floatBtnTopRight,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setFullscreenVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="expand-outline" size={18} color={isDark ? '#CBD5E1' : theme.textPrimary} />
          </TouchableOpacity>

          {/* Bouton flottant haut-droite 2 : Vue Horizon instantanée (ajuste la caméra observateur au niveau de l'horizon) */}
          <TouchableOpacity
            style={[
              styles.floatBtnHorizon,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(243, 239, 234, 0.92)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            onPress={handleLookAtHorizon}
            activeOpacity={0.7}
            accessibilityLabel={language === 'ar' ? 'أفق الرؤية' : language === 'en' ? 'Horizon View' : 'Vue Horizon'}
          >
            <MaterialCommunityIcons
              name="panorama-horizontal-outline"
              size={18}
              color={isDark ? '#CBD5E1' : theme.textPrimary}
            />
          </TouchableOpacity>

          {/* Bouton flottant haut-gauche : Boussole réaligner vers le Nord */}
          {/* Bouton flottant haut-gauche : Boussole Céleste (Technologie 9-axes Qibla) */}
          <TouchableOpacity
            style={[
              styles.floatBtnTopLeft,
              {
                backgroundColor: liveCompassActive
                  ? (isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(217, 119, 6, 0.25)')
                  : (isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)'),
                borderColor: liveCompassActive
                  ? theme.gold
                  : (isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)'),
              },
            ]}
            onPress={handleCompassPress}
            activeOpacity={0.7}
          >
            <Ionicons
              name={liveCompassActive ? 'compass' : 'compass-outline'}
              size={18}
              color={liveCompassActive ? theme.gold : (isDark ? '#CBD5E1' : theme.textPrimary)}
            />
          </TouchableOpacity>

          {/* Bouton flottant haut-gauche 2 : Revenir à la localisation actuelle (quand boussole inactive) */}
          {!liveCompassActive && (
            <TouchableOpacity
              style={[
                styles.floatBtnLocate,
                {
                  backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(243, 239, 234, 0.92)',
                  borderColor: viewMode === 'kaaba' ? theme.gold : (isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)'),
                },
              ]}
              onPress={handleResetToCurrentLocation}
              activeOpacity={0.7}
            >
              <Ionicons
                name="locate"
                size={18}
                color={viewMode === 'kaaba' ? theme.gold : (isDark ? '#CBD5E1' : theme.textPrimary)}
              />
            </TouchableOpacity>
          )}

          {/* Boutons flottants bas-gauche : Zoom (-) en haut, Zoom (+) en bas */}
          <TouchableOpacity
            style={[
              styles.floatBtnZoomOut,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            onPress={() => handleZoom(-1)}
            activeOpacity={0.7}
          >
            <Ionicons name="remove" size={18} color={isDark ? '#CBD5E1' : theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.floatBtnZoomIn,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            onPress={() => handleZoom(1)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={18} color={isDark ? '#CBD5E1' : theme.textPrimary} />
          </TouchableOpacity>

          {/* Bouton flottant bas-droite : Bascule vue Observateur / Externe */}
          <TouchableOpacity
            style={[
              styles.floatBtnRight,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
              cameraMode === 'observer' && styles.floatBtnActive,
            ]}
            onPress={toggleCameraMode}
            activeOpacity={0.7}
          >
            <Ionicons
              name={cameraMode === 'observer' ? 'globe-outline' : 'body-outline'}
              size={18}
              color={cameraMode === 'observer' ? '#38BDF8' : isDark ? '#CBD5E1' : theme.textPrimary}
            />
          </TouchableOpacity>

          {/* Bouton flottant bas-droite 2 : Activer / Désactiver la grille céleste */}
          <TouchableOpacity
            style={[
              styles.floatBtnGrid,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: settings.showGrid ? (isDark ? '#38BDF8' : theme.emerald) : (isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)'),
              },
              settings.showGrid && styles.floatBtnActive,
            ]}
            onPress={() => toggleToolbarOption('showGrid')}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name="grid"
              size={18}
              color={settings.showGrid ? '#38BDF8' : isDark ? '#CBD5E1' : theme.textPrimary}
            />
          </TouchableOpacity>

          {/* Bouton flottant bas-droite 3 : Paramètres complets (+) */}
          <TouchableOpacity
            style={[
              styles.floatBtnMore,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setSettingsModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={20} color={isDark ? '#CBD5E1' : theme.textPrimary} />
          </TouchableOpacity>

          {loading && (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator size="large" color={theme.gold} />
              <Text style={[styles.loaderText, { color: theme.textSecondary }]}>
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
          <Ionicons name="locate-outline" size={11} color={theme.textMuted} />
          <Text
            style={[styles.telemetryHintText, { color: theme.textMuted }]}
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

        {/* Télémétrie DMS en temps réel */}
        <View
          style={[
            styles.telemetryBox,
            {
              backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.05)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)',
            },
          ]}
        >
          {/* Ligne Lune */}
          <TouchableOpacity
            style={[
              styles.telemetryRow,
              {
                backgroundColor:
                  effectiveEventTarget === 'moon'
                    ? (isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.12)')
                    : (isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'),
                borderColor:
                  effectiveEventTarget === 'moon'
                    ? (isDark ? 'rgba(56, 189, 248, 0.5)' : 'rgba(2, 132, 199, 0.4)')
                    : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'),
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              const nextTarget = effectiveEventTarget === 'moon' ? null : 'moon';
              setSelectedBodyTarget(nextTarget);
              if (nextTarget === 'moon') {
                webViewRef.current?.injectJavaScript(`
                  if (window.lookAtAzimuth) window.lookAtAzimuth(${payload.moon.azimuth}, ${payload.moon.altitude});
                  true;
                `);
              } else {
                webViewRef.current?.injectJavaScript(`
                  if (window.clearTarget) window.clearTarget();
                  true;
                `);
              }
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.astroName, { color: isDark ? '#38BDF8' : '#0284C7' }]}>
              {language === 'ar' ? 'القمر' : language === 'en' ? 'Moon' : 'Lune'}
            </Text>
            <Text style={[styles.coordLabel, { color: theme.textMuted }]}>{isRTL ? 'الارتفاع:' : 'Alt:'}</Text>
            <Text style={[styles.coordValue, { color: theme.textPrimary }]}>{payload.moon.altitudeDMS.formatted}</Text>
            <Text style={[styles.coordLabel, { color: theme.textMuted }]}>{isRTL ? 'السمت:' : 'Az:'}</Text>
            <Text style={[styles.coordValue, { color: theme.textPrimary }]}>{payload.moon.azimuthDMS.formatted}</Text>
            <Text
              style={[
                styles.illumBadge,
                { color: payload.moon.isVisible ? (isDark ? '#46A081' : '#00798E') : theme.textMuted },
              ]}
            >
              {payload.moon.isVisible
                ? (language === 'ar' ? 'فوق الأفق' : 'Visible')
                : (language === 'ar' ? 'تحت الأفق' : language === 'en' ? 'Below horizon' : 'Sous horizon')}
            </Text>
          </TouchableOpacity>

          {/* Ligne Soleil */}
          <TouchableOpacity
            style={[
              styles.telemetryRow,
              {
                backgroundColor:
                  effectiveEventTarget === 'sun'
                    ? (isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(217, 119, 6, 0.12)')
                    : (isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'),
                borderColor:
                  effectiveEventTarget === 'sun'
                    ? (isDark ? 'rgba(245, 158, 11, 0.5)' : 'rgba(217, 119, 6, 0.4)')
                    : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'),
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              const nextTarget = effectiveEventTarget === 'sun' ? null : 'sun';
              setSelectedBodyTarget(nextTarget);
              if (nextTarget === 'sun') {
                webViewRef.current?.injectJavaScript(`
                  if (window.lookAtAzimuth) window.lookAtAzimuth(${payload.sun.azimuth}, ${payload.sun.altitude});
                  true;
                `);
              } else {
                webViewRef.current?.injectJavaScript(`
                  if (window.clearTarget) window.clearTarget();
                  true;
                `);
              }
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.astroName, { color: theme.gold }]}>
              {language === 'ar' ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil'}
            </Text>
            <Text style={[styles.coordLabel, { color: theme.textMuted }]}>{isRTL ? 'الارتفاع:' : 'Alt:'}</Text>
            <Text style={[styles.coordValue, { color: theme.textPrimary }]}>{payload.sun.altitudeDMS.formatted}</Text>
            <Text style={[styles.coordLabel, { color: theme.textMuted }]}>{isRTL ? 'السمت:' : 'Az:'}</Text>
            <Text style={[styles.coordValue, { color: theme.textPrimary }]}>{payload.sun.azimuthDMS.formatted}</Text>
            <Text
              style={[
                styles.illumBadge,
                { color: payload.sun.isVisible ? (isDark ? '#46A081' : '#00798E') : theme.textMuted },
              ]}
            >
              {payload.sun.isVisible
                ? (language === 'ar' ? 'فوق الأفق' : 'Visible')
                : (language === 'ar' ? 'تحت الأفق' : language === 'en' ? 'Below horizon' : 'Sous horizon')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bannière crépusculaire avec plage horaire à droite */}
        <View
          style={[
            styles.eventBanner,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : 'rgba(177, 131, 54, 0.12)',
              borderColor: isDark ? 'rgba(207, 174, 104, 0.3)' : 'rgba(177, 131, 54, 0.35)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={[styles.eventBannerLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="notifications-outline" size={13} color={theme.gold} />
            <Text style={[styles.eventBannerText, { color: theme.gold }]} numberOfLines={1}>{payload.nextEventLabel}</Text>
          </View>
          {!!payload.nextEventTimeRange && (
            <Text style={[styles.eventTimeRangeText, { color: isDark ? '#F8E8AC' : theme.gold }]}>{payload.nextEventTimeRange}</Text>
          )}
        </View>

        {/* Note exégétique et cosmologique : « Kullun yajrî » (Trajectoires célestes) - Uniquement si showExegesis est vrai */}
        {showExegesis && (
          <View style={styles.exegesisSection}>
            <View style={[styles.exegesisDivider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }]} />
            <View style={[styles.exegesisHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.exegesisIconWrap, { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.15)' : 'rgba(177, 131, 54, 0.12)' }]}>
                <Ionicons name="planet-outline" size={13} color={theme.gold} />
              </View>
              <Text style={[styles.exegesisTitle, { color: theme.gold }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? 'جريان الشمس والقمر (« كُلٌّ يَجْرِي ») :'
                  : language === 'en'
                  ? 'The Course of the Sun and Moon (“Kullun yajrī” - كُلٌّ يَجْرِي) :'
                  : 'La trajectoire du Soleil et de la Lune (« Kullun yajrî » - كُلٌّ يَجْرِي) :'}
              </Text>
            </View>
            <Text style={[styles.exegesisBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'يربط القرآن الكريم هذا التكوير بحركة الأجرام السماوية للشمس والقمر، مؤكداً أن كلاً منهما يتحرك في فلك ومسار محدد إلى أجل مسمى.'
                : language === 'en'
                ? 'The verse directly links this wrapping to the celestial mechanics of the Sun and Moon, affirming that each travels along a defined orbit until an appointed term.'
                : 'Le verset relie directement cet enroulement à la mécanique céleste du Soleil et de la Lune, affirmant que chacun d’eux se déplace le long d’une orbite définie jusqu’à un terme précis.'}
            </Text>
          </View>
        )}
    </>
  );

  return (
    <>
      {borderless ? (
        <View style={[{ width: '100%' }, style]}>
          {cardBody}
        </View>
      ) : (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={[{ width: '100%', marginTop: 14 }, style]}
          contentStyle={{ padding: 14 }}
        >
          {cardBody}
        </GoldBorderCard>
      )}

      {/* Modale des paramètres complets de la sphère céleste */}
      <CelestialSphereSettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        settings={settings}
        onSave={applySettings}
        language={language}
      />

      {/* Modale Plein Écran */}
      {fullscreenVisible && (
        <CelestialSphereModal
          visible={fullscreenVisible}
          onClose={() => setFullscreenVisible(false)}
          lat={effectiveLat}
          lon={effectiveLon}
          language={language}
          initialSettings={settings}
          onSettingsChange={applySettings}
          viewMode={viewMode}
          onViewModeChange={fixedKaaba ? undefined : setViewMode}
          fixedKaaba={fixedKaaba}
          initialDate={currentDate}
          initialIsLive={isLive}
          initialCameraMode={cameraMode}
          activeEventTarget={activeEventTarget}
          activeEventTitle={activeEventTitle}
          day29Criterion={day29Criterion}
          selectedAstroEvent={selectedAstroEvent}
          onSelectAstroEvent={onSelectAstroEvent}
          onResetToLive={onResetToLive}
          onDateChange={(d, live) => {
            setCurrentDate(d);
            setIsLive(live);
          }}
          onCameraModeChange={(m) => setCameraMode(m)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    flex: 1,
  },
  viewModeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: 14,
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
  },
  viewModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 11,
    gap: 3,
  },
  viewModeBtnActive: {
    backgroundColor: 'rgba(207, 174, 104, 0.25)',
    borderColor: 'rgba(207, 174, 104, 0.6)',
    borderWidth: 0.5,
  },
  viewModeText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    color: '#94A3B8',
  },
  viewModeTextActive: {
    fontFamily: 'Outfit_700Bold',
  },
  dualDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    letterSpacing: 0.2,
  },
  dateDividerDot: {
    fontSize: 12,
    fontWeight: '700',
    opacity: 0.6,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 8,
  },
  timeInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  btnGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  miniBtn: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  miniBtnActive: {
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
    borderColor: '#4ADE80',
  },
  miniBtnText: {
    fontSize: 10,
    color: '#F2E7D2',
    fontFamily: 'Outfit_600SemiBold',
  },
  sphereContainer: {
    width: '100%',
    height: 320,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#040B0D',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.2)',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  floatBtnTopLeft: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnLocate: {
    position: 'absolute',
    top: 52,
    left: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnTopRight: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnHorizon: {
    position: 'absolute',
    top: 52,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnRight: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnGrid: {
    position: 'absolute',
    bottom: 50,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnMore: {
    position: 'absolute',
    bottom: 90,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnZoomOut: {
    position: 'absolute',
    bottom: 50,
    left: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnZoomIn: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnActive: {
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(15, 77, 100, 0.85)',
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#040B0D',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  loaderText: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
  },
  telemetryHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    marginTop: 6,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  telemetryHintText: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    letterSpacing: 0.15,
  },
  telemetryBox: {
    marginTop: 2,
    borderRadius: 12,
    padding: 6,
    gap: 6,
    borderWidth: 1,
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  astroName: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    width: 48,
  },
  coordLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_400Regular',
    color: '#94A3B8',
  },
  coordValue: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    letterSpacing: 0.3,
  },
  illumBadge: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    minWidth: 46,
    textAlign: 'right',
  },
  eventBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
  },
  eventBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  eventBannerText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    color: '#FBBF24',
    flexShrink: 1,
  },
  eventTimeRangeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FCD34D',
    letterSpacing: 0.3,
  },
  exegesisSection: {
    marginTop: 10,
    width: '100%',
    paddingBottom: 6,
  },
  exegesisDivider: {
    height: 1,
    width: '100%',
    marginBottom: 10,
  },
  exegesisHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  exegesisIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exegesisTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.3,
    flex: 1,
  },
  exegesisBody: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'Outfit_400Regular',
  },
});
