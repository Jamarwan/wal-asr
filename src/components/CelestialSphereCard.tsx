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
import { SupportedLanguage } from '../lib/i18n/translations';
import {
  computeCelestialSphere,
  CelestialSpherePayload,
  CelestialSphereSettings,
  DEFAULT_CELESTIAL_SETTINGS,
} from '../lib/celestialSphereService';
import { buildCelestialSphereHtml } from '../lib/celestialSphereHtml';
import { GoldBorderCard } from './GoldBorderCard';
import { CelestialSphereModal } from './CelestialSphereModal';
import { CelestialSphereSettingsModal } from './CelestialSphereSettingsModal';

interface Props {
  lat: number;
  lon: number;
  language?: SupportedLanguage;
}

export const CelestialSphereCard: React.FC<Props> = ({
  lat,
  lon,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState<boolean>(true);
  const [settings, setSettings] = useState<CelestialSphereSettings>(DEFAULT_CELESTIAL_SETTINGS);
  const [settingsModalVisible, setSettingsModalVisible] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [fullscreenVisible, setFullscreenVisible] = useState<boolean>(false);

  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // Horloge en direct
  useEffect(() => {
    if (!isLive) return;
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [isLive]);

  // Données astronomiques
  const payload: CelestialSpherePayload = useMemo(() => {
    return computeCelestialSphere(lat, lon, currentDate, language);
  }, [lat, lon, currentDate, language]);

  // HTML initial
  const htmlContent = useMemo(() => {
    return buildCelestialSphereHtml({ payload, compact: true, language, settings });
  }, [lat, lon, language]);

  // Mises à jour en direct des coordonnées dans la WebView
  useEffect(() => {
    if (loading) return;
    const dataJson = JSON.stringify({
      sun: { alt: payload.sun.altitude, az: payload.sun.azimuth },
      moon: { alt: payload.moon.altitude, az: payload.moon.azimuth },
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
    webViewRef.current?.injectJavaScript(`window.updateCelestialSphere && window.updateCelestialSphere(${dataJson}); true;`);
  }, [payload, loading]);

  // Synchronisation des paramètres d'affichage sans rechargement
  const applySettings = (newSettings: CelestialSphereSettings) => {
    setSettings(newSettings);
    const settingsJson = JSON.stringify(newSettings);
    webViewRef.current?.injectJavaScript(`
      if (window.updateCelestialSettings) window.updateCelestialSettings(${settingsJson});
      if (window.setGridVisible) window.setGridVisible(${newSettings.showGrid});
      if (window.setPlanetsVisible) window.setPlanetsVisible(${newSettings.showPlanets});
      if (window.setStarsVisible) window.setStarsVisible(${newSettings.showStars});
      true;
    `);
  };

  const addTime = (hours: number) => {
    setIsLive(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCurrentDate((prev) => new Date(prev.getTime() + hours * 3600 * 1000));
  };

  const resetToNow = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsLive(true);
    setCurrentDate(new Date());
  };

  const toggleToolbarOption = (key: keyof CelestialSphereSettings) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const updated = { ...settings, [key]: !settings[key] };
    applySettings(updated);
  };

  return (
    <>
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={16}
        angle="diagonal"
        innerBackgroundColor={theme.cardAlt}
        style={{ width: '100%', marginTop: 14 }}
        contentStyle={{ padding: 14 }}
      >
        {/* En-tête de la carte */}
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardTitle, { color: theme.textSecondary }]} numberOfLines={1}>
            {isRTL ? 'الكرة السماوية المحلية' : language === 'en' ? 'LOCAL CELESTIAL SPHERE' : 'SPHÈRE CÉLESTE LOCALE'}
          </Text>

          <TouchableOpacity
            style={[styles.expandBtn, { borderColor: isDark ? 'rgba(207, 174, 104, 0.4)' : 'rgba(0, 121, 142, 0.3)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setFullscreenVisible(true);
            }}
            activeOpacity={0.7}
            accessibilityLabel="Ouvrir la sphère céleste en plein écran"
          >
            <Ionicons name="scan-outline" size={13} color={theme.gold} />
            <Text style={[styles.expandBtnText, { color: theme.gold }]}>
              {isRTL ? 'ملء الشاشة' : 'Plein écran'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stepper Temporel compact */}
        <View style={[styles.timeRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={styles.timeInfoBox}>
            <Text style={styles.dateText}>{payload.dateStr}</Text>
            <Text style={styles.timeText}>{payload.timeStr}</Text>
          </View>

          <View style={[styles.btnGroup, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity style={styles.miniBtn} onPress={() => addTime(-24)}>
              <Text style={styles.miniBtnText}>◀◀</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniBtn} onPress={() => addTime(-1)}>
              <Text style={styles.miniBtnText}>◀</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.miniBtn, isLive && styles.miniBtnActive]}
              onPress={() => (isLive ? setIsLive(false) : resetToNow())}
            >
              <Text style={[styles.miniBtnText, isLive && { color: '#4ADE80' }]}>
                {isLive ? '⏸' : '▶'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniBtn} onPress={() => addTime(1)}>
              <Text style={styles.miniBtnText}>▶</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniBtn} onPress={() => addTime(24)}>
              <Text style={styles.miniBtnText}>▶▶</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Conteneur 3D WebView avec boutons flottants intégrés */}
        <View style={styles.sphereContainer}>
          <WebView
            ref={webViewRef}
            source={{ html: htmlContent }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            nestedScrollEnabled
            overScrollMode="never"
            androidLayerType="hardware"
            originWhitelist={['*']}
            onLoadEnd={() => setLoading(false)}
          />

          {/* Bouton flottant bas-gauche : Agrandir / Plein écran */}
          <TouchableOpacity
            style={styles.floatBtnLeft}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setFullscreenVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="expand-outline" size={18} color="#CBD5E1" />
          </TouchableOpacity>

          {loading && (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator size="large" color={theme.gold} />
              <Text style={[styles.loaderText, { color: theme.textSecondary }]}>
                {isRTL ? 'جاري تحميل الكرة السماوية...' : 'Chargement de la sphère céleste 3D...'}
              </Text>
            </View>
          )}
        </View>

        {/* Barre d'options à cocher rapide (Conforme à Daff Lune) */}
        <View style={[styles.quickBar, isRTL && styles.quickBarRTL]}>
          {/* Case Planètes */}
          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => toggleToolbarOption('showPlanets')}
            activeOpacity={0.7}
          >
            <View style={[styles.sqCheck, settings.showPlanets && styles.sqCheckActive]}>
              {settings.showPlanets && <Ionicons name="checkmark" size={13} color="#38BDF8" />}
            </View>
            <Text style={styles.checkText}>{isRTL ? 'الكواكب' : 'Planètes'}</Text>
          </TouchableOpacity>

          {/* Case Étoiles */}
          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => toggleToolbarOption('showStars')}
            activeOpacity={0.7}
          >
            <View style={[styles.sqCheck, settings.showStars && styles.sqCheckActive]}>
              {settings.showStars && <Ionicons name="checkmark" size={13} color="#38BDF8" />}
            </View>
            <Text style={styles.checkText}>{isRTL ? 'النجوم' : 'Étoiles'}</Text>
          </TouchableOpacity>

          {/* Case Grille */}
          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => toggleToolbarOption('showGrid')}
            activeOpacity={0.7}
          >
            <View style={[styles.sqCheck, settings.showGrid && styles.sqCheckActive]}>
              {settings.showGrid && <Ionicons name="checkmark" size={13} color="#38BDF8" />}
            </View>
            <MaterialCommunityIcons name="grid" size={14} color="#CBD5E1" style={{ marginLeft: 2 }} />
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
            <Ionicons name="chevron-down" size={14} color="#CBD5E1" />
            <Text style={styles.moreBtnText}>{isRTL ? 'المزيد...' : 'Plus...'}</Text>
          </TouchableOpacity>
        </View>

        {/* Télémétrie DMS en temps réel */}
        <View style={styles.telemetryBox}>
          {/* Ligne Lune */}
          <View style={[styles.telemetryRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.astroName, { color: '#38BDF8' }]}>
              {isRTL ? 'القمر' : 'Lune'}
            </Text>
            <Text style={styles.coordLabel}>{isRTL ? 'الارتفاع:' : 'Alt:'}</Text>
            <Text style={styles.coordValue}>{payload.moon.altitudeDMS.formatted}</Text>
            <Text style={styles.coordLabel}>{isRTL ? 'السمت:' : 'Az:'}</Text>
            <Text style={styles.coordValue}>{payload.moon.azimuthDMS.formatted}</Text>
            <Text style={[styles.illumBadge, { color: '#38BDF8' }]}>
              {Math.round(payload.moon.illumPct || 0)}%
            </Text>
          </View>

          {/* Ligne Soleil */}
          <View style={[styles.telemetryRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.astroName, { color: '#FBBF24' }]}>
              {isRTL ? 'الشمس' : 'Soleil'}
            </Text>
            <Text style={styles.coordLabel}>{isRTL ? 'الارتفاع:' : 'Alt:'}</Text>
            <Text style={styles.coordValue}>{payload.sun.altitudeDMS.formatted}</Text>
            <Text style={styles.coordLabel}>{isRTL ? 'السمت:' : 'Az:'}</Text>
            <Text style={styles.coordValue}>{payload.sun.azimuthDMS.formatted}</Text>
            <Text style={[styles.illumBadge, { color: payload.sun.isVisible ? '#4ADE80' : '#94A3B8' }]}>
              {payload.sun.isVisible ? (isRTL ? 'فوق الأفق' : 'Visible') : (isRTL ? 'تحت الأفق' : 'Sous horizon')}
            </Text>
          </View>
        </View>

        {/* Bannière crépusculaire */}
        <View style={styles.eventBanner}>
          <Ionicons name="notifications-outline" size={13} color="#FBBF24" />
          <Text style={styles.eventBannerText} numberOfLines={1}>{payload.nextEventLabel}</Text>
        </View>
      </GoldBorderCard>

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
        lat={lat}
        lon={lon}
        language={language}
        initialSettings={settings}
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
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(15, 77, 68, 0.25)',
  },
  expandBtnText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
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
    flexDirection: 'column',
  },
  dateText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    color: '#FBBF24',
    letterSpacing: 0.2,
  },
  timeText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    letterSpacing: 0.5,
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
  floatBtnLeft: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  floatBtnRight: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 8,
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
  telemetryBox: {
    marginTop: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    gap: 6,
    marginTop: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
  },
  eventBannerText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    color: '#FBBF24',
    flex: 1,
  },
});
