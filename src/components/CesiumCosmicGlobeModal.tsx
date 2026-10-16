import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { buildEarthGlobeHtml, buildSunUpdateScript, buildCenterLonScript } from '../lib/earthGlobeHtml';
import { KAABA_LAT, KAABA_LNG } from '../lib/compass/qiblaMath';

interface Props {
  visible: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  currentDate?: Date;
  viewMode?: 'local' | 'kaaba';
  isLive?: boolean;
  onViewModeChange?: (mode: 'local' | 'kaaba') => void;
  onDateChange?: (date: Date) => void;
  onLiveChange?: (live: boolean) => void;
}

export const CesiumCosmicGlobeModal: React.FC<Props> = ({
  visible,
  onClose,
  lon,
  language = 'fr',
  currentDate: propCurrentDate,
  viewMode: propViewMode = 'local',
  isLive: propIsLive = true,
  onViewModeChange,
  onDateChange,
  onLiveChange,
}) => {
  const { theme, isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'local' | 'kaaba'>(propViewMode);
  const [currentDate, setCurrentDate] = useState<Date>(propCurrentDate || new Date());
  const [isLive, setIsLive] = useState<boolean>(propIsLive);
  const [htmlContent, setHtmlContent] = useState<string>('');

  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  const propCurrentDateRef = useRef(propCurrentDate);
  propCurrentDateRef.current = propCurrentDate;
  const propViewModeRef = useRef(propViewMode);
  propViewModeRef.current = propViewMode;
  const propIsLiveRef = useRef(propIsLive);
  propIsLiveRef.current = propIsLive;
  const lonRef = useRef(lon);
  lonRef.current = lon;

  // Initialisation à l'ouverture de la modale :
  // Le code HTML Three.js est construit UNE SEULE FOIS par session d'ouverture.
  // Les bascules Locale ⇄ Kaaba et les pas de temps ne reconstruisent JAMAIS le HTML,
  // ce qui garantit un basculement immédiat et sans rechargement, exactement comme sur la carte.
  useEffect(() => {
    if (visible) {
      setLoading(true);
      const initialDate = propCurrentDateRef.current || new Date();
      const initialMode = propViewModeRef.current || 'local';
      const initialLon = initialMode === 'kaaba' ? KAABA_LNG : lonRef.current;
      setCurrentDate(initialDate);
      setViewMode(initialMode);
      setIsLive(propIsLiveRef.current ?? true);
      setHtmlContent(
        buildEarthGlobeHtml({
          lon: initialLon,
          compact: false,
          date: initialDate,
          language,
        })
      );
    } else {
      setHtmlContent('');
    }
  }, [visible, language]);

  // Horloge en direct dans la modale
  useEffect(() => {
    if (!visible || !isLive) return;
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentDate(now);
      if (onDateChange) onDateChange(now);
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, isLive, onDateChange]);

  // Formatage de la date et de l'heure selon la localisation choisie (Locale vs Kaaba Asia/Riyadh)
  const timeStrings = useMemo(() => {
    const effectiveTz = viewMode === 'kaaba' ? 'Asia/Riyadh' : undefined;
    const dOptions: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      weekday: 'short',
      ...(effectiveTz ? { timeZone: effectiveTz } : {}),
    };
    const tOptions: Intl.DateTimeFormatOptions = {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      ...(effectiveTz ? { timeZone: effectiveTz } : {}),
    };
    const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
    let dateStr = currentDate.toLocaleDateString(locale, dOptions);
    let timeStr = new Intl.DateTimeFormat(locale, tOptions).format(currentDate);
    if (viewMode === 'kaaba') {
      timeStr = `${timeStr} UTC+3`;
    }
    if (isRTL) {
      dateStr = toArabicDigits(dateStr);
      timeStr = toArabicDigits(timeStr);
    }
    return { dateStr, timeStr };
  }, [currentDate, viewMode, language, isRTL]);

  // Terminateur jour/nuit : injecté dynamiquement sans recharger la WebView
  useEffect(() => {
    if (!visible) return;
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(currentDate));
  }, [visible, currentDate]);

  const addTime = (hours: number) => {
    setIsLive(false);
    if (onLiveChange) onLiveChange(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const newDate = new Date(currentDate.getTime() + hours * 3600 * 1000);
    setCurrentDate(newDate);
    if (onDateChange) onDateChange(newDate);
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(newDate));
  };

  const resetToNow = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsLive(true);
    if (onLiveChange) onLiveChange(true);
    const now = new Date();
    setCurrentDate(now);
    if (onDateChange) onDateChange(now);
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(now));
  };

  const switchViewMode = (mode: 'local' | 'kaaba') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setViewMode(mode);
    if (onViewModeChange) onViewModeChange(mode);
    const targetLon = mode === 'kaaba' ? KAABA_LNG : lon;
    webViewRef.current?.injectJavaScript(buildCenterLonScript(targetLon));
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(currentDate));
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

        {/* Section de contrôle supérieure compacte */}
        <View style={styles.topControlSection}>
          {/* Ligne 1 : Bouton Fermer + Titre + Sélecteur Locale / Kaaba */}
          <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={[
                styles.closeBtn,
                {
                  backgroundColor: isDark ? '#0F4D44' : theme.badgeBg,
                  borderColor: theme.borderGold,
                  borderWidth: 1.5,
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              activeOpacity={0.7}
              accessibilityLabel={language === 'ar' ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
            >
              <Ionicons name="close" size={18} color="#F2E7D2" />
            </TouchableOpacity>

            <Text style={[styles.headerTitle, { color: '#F2E7D2' }]} numberOfLines={1}>
              {isRTL ? 'الكرة الأرضية 3D' : language === 'en' ? '3D EARTH GLOBE' : 'GLOBE TERRESTRE 3D'}
            </Text>

            {/* Sélecteur compact Vue Locale / Kaaba aux couleurs officielles Wal-Asr */}
            <View
              style={[
                styles.viewModeSelector,
                {
                  backgroundColor: isDark ? 'rgba(0, 0, 0, 0.45)' : theme.emeraldTint,
                  borderColor: theme.borderGold,
                  borderWidth: 1.5,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.viewModeBtn,
                  viewMode === 'local' && {
                    backgroundColor: isDark ? '#0F4D44' : theme.badgeBg,
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => switchViewMode('local')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="location-sharp"
                  size={11}
                  color={viewMode === 'local' ? '#F2E7D2' : '#94A3B8'}
                />
                <Text
                  style={[
                    styles.viewModeText,
                    { color: viewMode === 'local' ? '#F2E7D2' : '#94A3B8' },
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
                    backgroundColor: isDark ? '#0F4D44' : theme.badgeBg,
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => switchViewMode('kaaba')}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 10 }}>🕋</Text>
                <Text
                  style={[
                    styles.viewModeText,
                    { color: viewMode === 'kaaba' ? '#F2E7D2' : '#94A3B8' },
                    viewMode === 'kaaba' && styles.viewModeTextActive,
                  ]}
                >
                  {isRTL ? 'الكعبة' : 'Kaaba'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Ligne 2 : Stepper Temporel compact aux couleurs officielles Wal-Asr */}
          <View
            style={[
              styles.timeRow,
              {
                backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : theme.emeraldTint,
                borderColor: theme.borderGold,
                borderWidth: 1,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <View style={styles.timeInfoBox}>
              <Text style={[styles.dateText, { color: isDark ? theme.borderGold : theme.gold }]}>
                {timeStrings.dateStr}
              </Text>
              <Text style={styles.timeText}>{timeStrings.timeStr}</Text>
            </View>

            <View style={[styles.btnGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <TouchableOpacity
                style={[
                  styles.miniBtn,
                  {
                    backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : theme.emeraldTint,
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => addTime(-24)}
              >
                <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : theme.emerald }]}>◀◀</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.miniBtn,
                  {
                    backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : theme.emeraldTint,
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => addTime(-1)}
              >
                <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : theme.emerald }]}>◀</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.miniBtn,
                  {
                    backgroundColor: isLive
                      ? (isDark ? '#0F4D44' : theme.badgeBg)
                      : (isDark ? 'rgba(15, 77, 68, 0.35)' : theme.emeraldTint),
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => (isLive ? setIsLive(false) : resetToNow())}
              >
                <Text
                  style={[
                    styles.miniBtnText,
                    { color: isLive ? '#F2E7D2' : (isDark ? '#F2E7D2' : theme.emerald) },
                  ]}
                >
                  {isLive ? '⏸' : '▶'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.miniBtn,
                  {
                    backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : theme.emeraldTint,
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => addTime(1)}
              >
                <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : theme.emerald }]}>▶</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.miniBtn,
                  {
                    backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : theme.emeraldTint,
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => addTime(24)}
              >
                <Text style={[styles.miniBtnText, { color: isDark ? '#F2E7D2' : theme.emerald }]}>▶▶</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.webviewWrap}>
          {visible && !!htmlContent && (
            <WebView
              ref={webViewRef}
              source={{ html: htmlContent, baseUrl: 'https://unpkg.com' }}
              style={styles.webview}
              javaScriptEnabled
              domStorageEnabled
              scrollEnabled={false}
              overScrollMode="never"
              androidLayerType="hardware"
              originWhitelist={['*']}
              mixedContentMode="always"
              onLoadEnd={() => {
                setLoading(false);
                const targetLon = viewMode === 'kaaba' ? KAABA_LNG : lon;
                webViewRef.current?.injectJavaScript(buildCenterLonScript(targetLon));
                webViewRef.current?.injectJavaScript(buildSunUpdateScript(currentDate));
              }}
            />
          )}

          {loading && (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color="#CFAE68" />
              <Text style={styles.loaderText}>
                {language === 'ar'
                  ? 'جاري تهيئة نموذج الأرض 3D...'
                  : language === 'en'
                  ? 'Initializing 3D Earth Globe...'
                  : 'Chargement du globe terrestre 3D...'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topControlSection: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : 14,
    paddingHorizontal: 12,
    paddingBottom: 8,
    backgroundColor: '#070C16',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(207, 174, 104, 0.3)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  headerTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    flex: 1,
    marginHorizontal: 10,
  },
  viewModeSelector: {
    flexDirection: 'row',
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
  viewModeText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    color: '#94A3B8',
  },
  viewModeTextActive: {
    fontFamily: 'Outfit_700Bold',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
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
    fontVariant: ['tabular-nums'],
    letterSpacing: 0,
    paddingRight: 6,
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
  miniBtnText: {
    fontSize: 10,
    color: '#F2E7D2',
    fontFamily: 'Outfit_600SemiBold',
  },
  webviewWrap: {
    flex: 1,
    backgroundColor: '#000000',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loaderWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 12,
    color: '#F2E7D2',
    fontFamily: 'Outfit_500Medium',
  },
});
