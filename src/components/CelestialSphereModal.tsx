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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SupportedLanguage } from '../lib/i18n/translations';
import {
  computeCelestialSphere,
  CelestialSpherePayload,
  CelestialSphereSettings,
  DEFAULT_CELESTIAL_SETTINGS,
} from '../lib/celestialSphereService';
import { buildCelestialSphereHtml } from '../lib/celestialSphereHtml';
import { CelestialSphereSettingsModal } from './CelestialSphereSettingsModal';

interface Props {
  visible: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  language?: SupportedLanguage;
  initialSettings?: CelestialSphereSettings;
}

export const CelestialSphereModal: React.FC<Props> = ({
  visible,
  onClose,
  lat,
  lon,
  language = 'fr',
  initialSettings = DEFAULT_CELESTIAL_SETTINGS,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState<boolean>(true);
  const [settings, setSettings] = useState<CelestialSphereSettings>(initialSettings);
  const [settingsModalVisible, setSettingsModalVisible] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  useEffect(() => {
    if (visible && initialSettings) {
      setSettings(initialSettings);
    }
  }, [visible, initialSettings]);

  // Horloge en direct si mode isLive activé
  useEffect(() => {
    if (!visible || !isLive) return;
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, isLive]);

  // Calcul astronomique
  const payload: CelestialSpherePayload = useMemo(() => {
    return computeCelestialSphere(lat, lon, currentDate, language);
  }, [lat, lon, currentDate, language]);

  // HTML initial
  const htmlContent = useMemo(() => {
    return buildCelestialSphereHtml({ payload, compact: false, language, settings });
  }, [lat, lon, language]);

  // Injection fluide des mises à jour des coordonnées sans recharger
  useEffect(() => {
    if (!visible || loading) return;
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
  }, [payload, loading, visible]);

  // Application des paramètres à la volée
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

  const toggleToolbarOption = (key: keyof CelestialSphereSettings) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const updated = { ...settings, [key]: !settings[key] };
    applySettings(updated);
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent />

        {/* En-tête */}
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onClose();
            }}
            accessibilityLabel="Fermer"
          >
            <Ionicons name="close" size={24} color="#F2E7D2" />
          </TouchableOpacity>

          <View style={styles.headerTitleBox}>
            <Text style={styles.titleText}>
              {isRTL ? 'الكرة السماوية المحلية' : language === 'en' ? 'Local Celestial Sphere' : 'Sphère Céleste Locale'}
            </Text>
            <Text style={styles.subtitleText}>
              {isRTL ? 'نظام الإحداثيات الأفقية والسمتية' : 'Système de coordonnées horizontales Alt / Az'}
            </Text>
          </View>

          <TouchableOpacity style={styles.iconBtn} onPress={resetToNow}>
            <Ionicons name="refresh" size={20} color={isLive ? '#4ADE80' : '#F2E7D2'} />
          </TouchableOpacity>
        </View>

        {/* Stepper Temporel interactif */}
        <View style={styles.timeStepper}>
          <View style={styles.timeDisplay}>
            <Text style={styles.dateLabel}>{payload.dateStr}</Text>
            <Text style={styles.timeValue}>{payload.timeStr}</Text>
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
              onPress={() => setIsLive(!isLive)}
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
            source={{ html: htmlContent }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            overScrollMode="never"
            androidLayerType="hardware"
            originWhitelist={['*']}
            onLoadEnd={() => setLoading(false)}
          />

          {loading && (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color="#CFAE68" />
              <Text style={styles.loaderText}>Chargement de la sphère céleste 3D...</Text>
            </View>
          )}
        </View>

        {/* Barre d'options à cocher rapide (Daff Lune Toolbar) */}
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

          {/* Bouton Plus... */}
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

        {/* Tableau de télémétrie de précision */}
        <View style={styles.telemetryBox}>
          {/* Ligne Lune */}
          <View style={[styles.telemRow, isRTL && { flexDirection: 'row-reverse' }]}>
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
              <Text style={styles.telemStatusText}>{Math.round(payload.moon.illumPct || 0)}%</Text>
            </View>
          </View>

          {/* Séparateur fin */}
          <View style={styles.telemDivider} />

          {/* Ligne Soleil */}
          <View style={[styles.telemRow, isRTL && { flexDirection: 'row-reverse' }]}>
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
                {payload.sun.isVisible ? (isRTL ? 'فوق الأفق' : 'Visible') : (isRTL ? 'تحت الأفق' : 'Sous horizon')}
              </Text>
            </View>
          </View>
        </View>

        {/* Bannière crépusculaire */}
        <View style={styles.eventBadge}>
          <Ionicons name="notifications-outline" size={14} color="#FBBF24" />
          <Text style={styles.eventText} numberOfLines={1}>{payload.nextEventLabel}</Text>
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
    paddingTop: StatusBar.currentHeight || 36,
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
  timeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  timeDisplay: {
    flexDirection: 'column',
  },
  dateLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    color: '#FBBF24',
  },
  timeValue: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    letterSpacing: 0.5,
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
  floatBtnRight: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 10,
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
  quickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    gap: 18,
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
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 1.6,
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
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    color: '#E2E8F0',
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  moreBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    color: '#E2E8F0',
  },
  telemetryBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    marginHorizontal: 14,
    marginVertical: 10,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  telemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  telemDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginVertical: 6,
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
    justifyContent: 'center',
    gap: 6,
    marginHorizontal: 14,
    marginBottom: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.2)',
  },
  eventText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: '#FBBF24',
  },
});
