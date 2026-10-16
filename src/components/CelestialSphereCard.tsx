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

  useEffect(() => {
    if (activeEventTarget) {
      setSelectedBodyTarget(activeEventTarget === 'both' ? 'sun' : activeEventTarget);
    }
  }, [activeEventTarget]);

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

  // Synchronisation avec externalDate lorsqu'un événement astronomique est cliqué
  const externalTime = externalDate ? externalDate.getTime() : null;
  const prevExternalTimeRef = useRef<number | null>(null);
  useEffect(() => {
    if (externalTime !== null) {
      if (externalTime !== prevExternalTimeRef.current) {
        prevExternalTimeRef.current = externalTime;
        setIsLive(false);
        setCurrentDate(new Date(externalTime));
      }
    } else {
      if (prevExternalTimeRef.current !== null) {
        prevExternalTimeRef.current = null;
        setIsLive(true);
        setCurrentDate(new Date());
      }
    }
  }, [externalTime]);

  // Réorientation automatique de la sphère lors d'un changement d'événement astronomique
  const prevEventTargetRef = useRef<string | null>(null);
  useEffect(() => {
    if (loading) return;
    if (activeEventTarget && activeEventTarget !== prevEventTargetRef.current) {
      prevEventTargetRef.current = activeEventTarget;
      webViewRef.current?.injectJavaScript(`
        if (window.lookAtAzimuth) window.lookAtAzimuth(${targetAstroCoords.az}, ${targetAstroCoords.alt});
        true;
      `);
    } else if (!activeEventTarget && prevEventTargetRef.current !== null) {
      prevEventTargetRef.current = null;
      webViewRef.current?.injectJavaScript(`
        if (window.clearTarget) window.clearTarget();
        true;
      `);
    }
  }, [loading, activeEventTarget, targetAstroCoords]);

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
                  backgroundColor: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 121, 142, 0.08)',
                  borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(207, 174, 104, 0.35)',
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.viewModeBtn,
                  viewMode === 'local' && {
                    backgroundColor: isDark ? '#0F4D44' : '#00798E',
                    borderColor: isDark ? '#E5C478' : '#CFAE68',
                    borderWidth: 1,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setViewMode('local');
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="location-sharp"
                  size={11}
                  color={viewMode === 'local' ? '#F2E7D2' : theme.textMuted}
                />
                <Text
                  style={[
                    styles.viewModeText,
                    { color: viewMode === 'local' ? '#F2E7D2' : theme.textMuted },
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
                    backgroundColor: isDark ? '#0F4D44' : '#00798E',
                    borderColor: isDark ? '#E5C478' : '#CFAE68',
                    borderWidth: 1,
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
                    { color: viewMode === 'kaaba' ? '#F2E7D2' : theme.textMuted },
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
              backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : 'rgba(0, 121, 142, 0.08)',
              borderColor: activeEventTitle ? (isDark ? '#E5C478' : '#CFAE68') : (isDark ? 'rgba(229, 196, 120, 0.35)' : 'rgba(207, 174, 104, 0.35)'),
              borderWidth: activeEventTitle ? 1.5 : 1,
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <Text style={[styles.dateBadgeText, { color: activeEventTitle ? (isDark ? '#F2E7D2' : theme.textPrimary) : theme.textSecondary, fontFamily: activeEventTitle ? 'Outfit_600SemiBold' : 'Outfit_500Medium' }]}>
            {gregorianDateStr}
          </Text>

          <Text style={[styles.dateDividerDot, { color: isDark ? '#E5C478' : '#CFAE68' }]}>·</Text>

          <Text style={[styles.dateBadgeText, { color: isDark ? '#E5C478' : '#CFAE68', fontFamily: 'Outfit_700Bold' }]}>
            {hijriDateStr}
          </Text>
        </View>

        {/* Stepper Temporel compact */}
        <View
          style={[
            styles.timeRow,
            {
              backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : 'rgba(0, 121, 142, 0.08)',
              borderColor: activeEventTitle ? (isDark ? '#E5C478' : '#CFAE68') : (isDark ? 'rgba(229, 196, 120, 0.35)' : 'rgba(207, 174, 104, 0.35)'),
              borderWidth: 1,
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={[styles.timeInfoBox, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.timeText, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>{payload.timeStr}</Text>
          </View>

          <View style={[styles.btnGroup, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.12)',
                  borderColor: isDark ? 'rgba(229, 196, 120, 0.3)' : 'rgba(0, 121, 142, 0.25)',
                },
              ]}
              onPress={() => addTime(-24)}
            >
              <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : '#00798E' }]}>◀◀</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.12)',
                  borderColor: isDark ? 'rgba(229, 196, 120, 0.3)' : 'rgba(0, 121, 142, 0.25)',
                },
              ]}
              onPress={() => addTime(-1)}
            >
              <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : '#00798E' }]}>◀</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isLive
                    ? (isDark ? '#0F4D44' : '#00798E')
                    : (isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.12)'),
                  borderColor: isLive
                    ? (isDark ? '#E5C478' : '#CFAE68')
                    : (isDark ? 'rgba(229, 196, 120, 0.3)' : 'rgba(0, 121, 142, 0.25)'),
                },
              ]}
              onPress={() => (isLive ? setIsLive(false) : resetToNow())}
            >
              <Text
                style={[
                  styles.miniBtnText,
                  { color: isLive ? (isDark ? '#E5C478' : '#F2E7D2') : (isDark ? '#F2E7D2' : '#00798E') },
                ]}
              >
                {isLive ? '⏸' : '▶'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.12)',
                  borderColor: isDark ? 'rgba(229, 196, 120, 0.3)' : 'rgba(0, 121, 142, 0.25)',
                },
              ]}
              onPress={() => addTime(1)}
            >
              <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : '#00798E' }]}>▶</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.miniBtn,
                {
                  backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.12)',
                  borderColor: isDark ? 'rgba(229, 196, 120, 0.3)' : 'rgba(0, 121, 142, 0.25)',
                },
              ]}
              onPress={() => addTime(24)}
            >
              <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : '#00798E' }]}>▶▶</Text>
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
                backgroundColor: isDark ? 'rgba(15, 77, 68, 0.75)' : 'rgba(0, 121, 142, 0.8)',
                borderColor: isDark ? 'rgba(229, 196, 120, 0.45)' : 'rgba(207, 174, 104, 0.5)',
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setFullscreenVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="expand-outline" size={18} color="#F2E7D2" />
          </TouchableOpacity>

          {/* Bouton flottant haut-gauche : Boussole Céleste (Technologie 9-axes Qibla) */}
          <TouchableOpacity
            style={[
              styles.floatBtnTopLeft,
              {
                backgroundColor: liveCompassActive
                  ? (isDark ? '#0F4D44' : '#00798E')
                  : (isDark ? 'rgba(15, 77, 68, 0.75)' : 'rgba(0, 121, 142, 0.8)'),
                borderColor: liveCompassActive
                  ? (isDark ? '#E5C478' : '#CFAE68')
                  : (isDark ? 'rgba(229, 196, 120, 0.45)' : 'rgba(207, 174, 104, 0.5)'),
              },
            ]}
            onPress={handleCompassPress}
            activeOpacity={0.7}
          >
            <Ionicons
              name={liveCompassActive ? 'compass' : 'compass-outline'}
              size={18}
              color={liveCompassActive ? (isDark ? '#E5C478' : '#F2E7D2') : '#F2E7D2'}
            />
          </TouchableOpacity>

          {/* Bouton flottant haut-gauche 2 : Revenir à la localisation actuelle (quand boussole inactive) */}
          {!liveCompassActive && (
            <TouchableOpacity
              style={[
                styles.floatBtnLocate,
                {
                  backgroundColor: isDark ? 'rgba(15, 77, 68, 0.75)' : 'rgba(0, 121, 142, 0.8)',
                  borderColor: viewMode === 'kaaba'
                    ? (isDark ? '#E5C478' : '#CFAE68')
                    : (isDark ? 'rgba(229, 196, 120, 0.45)' : 'rgba(207, 174, 104, 0.5)'),
                },
              ]}
              onPress={handleResetToCurrentLocation}
              activeOpacity={0.7}
            >
              <Ionicons
                name="locate"
                size={18}
                color={viewMode === 'kaaba' ? (isDark ? '#E5C478' : '#CFAE68') : '#F2E7D2'}
              />
            </TouchableOpacity>
          )}

          {/* Boutons flottants bas-gauche : Zoom (-) en haut, Zoom (+) en bas */}
          <TouchableOpacity
            style={[
              styles.floatBtnZoomOut,
              {
                backgroundColor: isDark ? 'rgba(15, 77, 68, 0.75)' : 'rgba(0, 121, 142, 0.8)',
                borderColor: isDark ? 'rgba(229, 196, 120, 0.45)' : 'rgba(207, 174, 104, 0.5)',
              },
            ]}
            onPress={() => handleZoom(-1)}
            activeOpacity={0.7}
          >
            <Ionicons name="remove" size={18} color="#F2E7D2" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.floatBtnZoomIn,
              {
                backgroundColor: isDark ? 'rgba(15, 77, 68, 0.75)' : 'rgba(0, 121, 142, 0.8)',
                borderColor: isDark ? 'rgba(229, 196, 120, 0.45)' : 'rgba(207, 174, 104, 0.5)',
              },
            ]}
            onPress={() => handleZoom(1)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={18} color="#F2E7D2" />
          </TouchableOpacity>

          {/* Bouton flottant bas-droite : Bascule vue Observateur / Externe */}
          <TouchableOpacity
            style={[
              styles.floatBtnRight,
              {
                backgroundColor: cameraMode === 'observer'
                  ? (isDark ? '#0F4D44' : '#00798E')
                  : (isDark ? 'rgba(15, 77, 68, 0.75)' : 'rgba(0, 121, 142, 0.8)'),
                borderColor: cameraMode === 'observer'
                  ? (isDark ? '#E5C478' : '#CFAE68')
                  : (isDark ? 'rgba(229, 196, 120, 0.45)' : 'rgba(207, 174, 104, 0.5)'),
              },
            ]}
            onPress={toggleCameraMode}
            activeOpacity={0.7}
          >
            <Ionicons
              name={cameraMode === 'observer' ? 'globe-outline' : 'body-outline'}
              size={18}
              color={cameraMode === 'observer' ? (isDark ? '#E5C478' : '#F2E7D2') : '#F2E7D2'}
            />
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

        {/* Barre d'options à cocher rapide */}
        <View
          style={[
            styles.quickBar,
            {
              borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
            },
            isRTL && styles.quickBarRTL,
          ]}
        >
          {/* Case Planètes */}
          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => toggleToolbarOption('showPlanets')}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.sqCheck,
                { borderColor: isDark ? '#94A3B8' : theme.textMuted },
                settings.showPlanets && {
                  borderColor: isDark ? theme.emerald : '#00798E',
                  backgroundColor: isDark ? '#0F4D44' : '#00798E',
                },
              ]}
            >
              {settings.showPlanets && <Ionicons name="checkmark" size={13} color="#F2E7D2" />}
            </View>
            <Text style={[styles.checkText, { color: theme.textPrimary }]}>
              {language === 'ar' ? 'الكواكب' : language === 'en' ? 'Planets' : 'Planètes'}
            </Text>
          </TouchableOpacity>

          {/* Case Étoiles */}
          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => toggleToolbarOption('showStars')}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.sqCheck,
                { borderColor: isDark ? '#94A3B8' : theme.textMuted },
                settings.showStars && {
                  borderColor: isDark ? theme.emerald : '#00798E',
                  backgroundColor: isDark ? '#0F4D44' : '#00798E',
                },
              ]}
            >
              {settings.showStars && <Ionicons name="checkmark" size={13} color="#F2E7D2" />}
            </View>
            <Text style={[styles.checkText, { color: theme.textPrimary }]}>
              {language === 'ar' ? 'النجوم' : language === 'en' ? 'Stars' : 'Étoiles'}
            </Text>
          </TouchableOpacity>

          {/* Case Grille */}
          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => toggleToolbarOption('showGrid')}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.sqCheck,
                { borderColor: isDark ? '#94A3B8' : theme.textMuted },
                settings.showGrid && {
                  borderColor: isDark ? theme.emerald : '#00798E',
                  backgroundColor: isDark ? '#0F4D44' : '#00798E',
                },
              ]}
            >
              {settings.showGrid && <Ionicons name="checkmark" size={13} color="#F2E7D2" />}
            </View>
            <MaterialCommunityIcons
              name="grid"
              size={14}
              color={settings.showGrid ? (isDark ? theme.emerald : '#00798E') : theme.textMuted}
              style={{ marginLeft: 2 }}
            />
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          {/* Bouton Plus... (ouvre la modale des paramètres de la sphère céleste) */}
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setSettingsModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-down" size={14} color={isDark ? '#E5C478' : '#00798E'} />
            <Text style={[styles.moreBtnText, { color: isDark ? '#E5C478' : '#00798E' }]}>
              {language === 'ar' ? 'المزيد...' : language === 'en' ? 'More...' : 'Plus...'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Indication d'interaction : centrage caméra (garantie sur 1 seule ligne) */}
        <View style={[styles.telemetryHintRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="locate-outline" size={11} color={isDark ? '#E5C478' : '#CFAE68'} />
          <Text
            style={[styles.telemetryHintText, { color: isDark ? '#E5C478' : '#CFAE68' }]}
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
              backgroundColor: isDark ? 'rgba(15, 77, 68, 0.2)' : 'rgba(0, 121, 142, 0.08)',
              borderColor: isDark ? 'rgba(229, 196, 120, 0.25)' : 'rgba(207, 174, 104, 0.25)',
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
                    ? (isDark ? 'rgba(15, 77, 68, 0.65)' : 'rgba(0, 121, 142, 0.2)')
                    : (isDark ? 'rgba(15, 77, 68, 0.18)' : 'rgba(0, 121, 142, 0.05)'),
                borderColor:
                  effectiveEventTarget === 'moon'
                    ? (isDark ? '#E5C478' : '#CFAE68')
                    : (isDark ? 'rgba(229, 196, 120, 0.25)' : 'rgba(207, 174, 104, 0.25)'),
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
            <Text style={[styles.coordLabel, { color: isDark ? 'rgba(229, 196, 120, 0.6)' : '#64748B' }]}>{isRTL ? 'الارتفاع:' : 'Alt:'}</Text>
            <Text style={[styles.coordValue, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>{payload.moon.altitudeDMS.formatted}</Text>
            <Text style={[styles.coordLabel, { color: isDark ? 'rgba(229, 196, 120, 0.6)' : '#64748B' }]}>{isRTL ? 'السمت:' : 'Az:'}</Text>
            <Text style={[styles.coordValue, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>{payload.moon.azimuthDMS.formatted}</Text>
            <Text
              style={[
                styles.illumBadge,
                { color: payload.moon.isVisible ? (isDark ? '#E5C478' : '#00798E') : theme.textMuted },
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
                    ? (isDark ? 'rgba(15, 77, 68, 0.65)' : 'rgba(0, 121, 142, 0.2)')
                    : (isDark ? 'rgba(15, 77, 68, 0.18)' : 'rgba(0, 121, 142, 0.05)'),
                borderColor:
                  effectiveEventTarget === 'sun'
                    ? (isDark ? '#E5C478' : '#CFAE68')
                    : (isDark ? 'rgba(229, 196, 120, 0.25)' : 'rgba(207, 174, 104, 0.25)'),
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
            <Text style={[styles.astroName, { color: isDark ? '#E5C478' : '#CFAE68' }]}>
              {language === 'ar' ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil'}
            </Text>
            <Text style={[styles.coordLabel, { color: isDark ? 'rgba(229, 196, 120, 0.6)' : '#64748B' }]}>{isRTL ? 'الارتفاع:' : 'Alt:'}</Text>
            <Text style={[styles.coordValue, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>{payload.sun.altitudeDMS.formatted}</Text>
            <Text style={[styles.coordLabel, { color: isDark ? 'rgba(229, 196, 120, 0.6)' : '#64748B' }]}>{isRTL ? 'السمت:' : 'Az:'}</Text>
            <Text style={[styles.coordValue, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>{payload.sun.azimuthDMS.formatted}</Text>
            <Text
              style={[
                styles.illumBadge,
                { color: payload.sun.isVisible ? (isDark ? '#E5C478' : '#00798E') : theme.textMuted },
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
              backgroundColor: isDark ? 'rgba(15, 77, 68, 0.3)' : 'rgba(0, 121, 142, 0.12)',
              borderColor: isDark ? 'rgba(229, 196, 120, 0.4)' : 'rgba(207, 174, 104, 0.35)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={[styles.eventBannerLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="notifications-outline" size={13} color={isDark ? '#E5C478' : '#CFAE68'} />
            <Text style={[styles.eventBannerText, { color: isDark ? '#F2E7D2' : theme.textPrimary }]} numberOfLines={1}>{payload.nextEventLabel}</Text>
          </View>
          {!!payload.nextEventTimeRange && (
            <Text style={[styles.eventTimeRangeText, { color: isDark ? '#E5C478' : '#CFAE68' }]}>{payload.nextEventTimeRange}</Text>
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
        onDateChange={(d, live) => {
          setCurrentDate(d);
          setIsLive(live);
        }}
        onCameraModeChange={(m) => setCameraMode(m)}
      />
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
  quickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    gap: 16,
  },
  quickBarRTL: {
    flexDirection: 'row-reverse',
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sqCheck: {
    width: 17,
    height: 17,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sqCheckActive: {
    borderColor: '#38BDF8',
    backgroundColor: '#0F2936',
  },
  checkText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: '#E2E8F0',
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  moreBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: '#E2E8F0',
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
    fontVariant: ['tabular-nums'],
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
