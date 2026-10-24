import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { buildEarthGlobeHtml, buildSunUpdateScript, buildCenterLonScript } from '../lib/earthGlobeHtml';
import { GoldBorderCard } from './GoldBorderCard';
import { CesiumCosmicGlobeModal } from './CesiumCosmicGlobeModal';
import { KAABA_LAT, KAABA_LNG } from '../lib/compass/qiblaMath';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  borderless?: boolean;
  showHeader?: boolean;
  style?: any;
}

export const CesiumGlobeCard: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Ma Position',
  language = 'fr',
  borderless = false,
  showHeader = true,
  style,
}) => {
  const { theme, isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [viewMode, setViewMode] = useState<'local' | 'kaaba'>('local');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState<boolean>(true);

  const effectiveLat = viewMode === 'kaaba' ? KAABA_LAT : lat;
  const effectiveLon = viewMode === 'kaaba' ? KAABA_LNG : lon;
  const effectiveCity = viewMode === 'kaaba' ? (language === 'ar' ? 'مكة المكرمة' : 'La Mecque') : cityName;

  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // Horloge en direct (mise en pause si le plein écran est ouvert pour éviter les doubles ticks)
  useEffect(() => {
    if (!isLive || fullscreenVisible) return;
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [isLive, fullscreenVisible]);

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

  // HTML 3D Three.js construit UNE SEULE FOIS au chargement initial.
  // Les bascules Locale ⇄ Kaaba et les changements d'heure s'effectuent par injection dynamique (setCenterLon / setSun)
  // sans jamais recharger la WebView ni perdre les textures satellite NASA téléchargées.
  const initialLonRef = useRef(effectiveLon);
  const initialDateRef = useRef(currentDate);
  const htmlContent = useMemo(() => {
    return buildEarthGlobeHtml({
      lon: initialLonRef.current,
      compact: true,
      date: initialDateRef.current,
      language,
    });
  }, [language]);

  // Terminateur jour/nuit : injecte la position exacte du Soleil à chaque changement de currentDate
  // (en direct chaque seconde, ainsi qu'à chaque pas du stepper temporel ±1h/±24h)
  useEffect(() => {
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(currentDate));
  }, [currentDate]);

  // Recentrer si la longitude locale GPS change
  useEffect(() => {
    if (viewMode === 'local') {
      webViewRef.current?.injectJavaScript(buildCenterLonScript(lon));
    }
  }, [lon, viewMode]);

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

  const switchViewMode = (mode: 'local' | 'kaaba') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setViewMode(mode);
    const targetLon = mode === 'kaaba' ? KAABA_LNG : lon;
    webViewRef.current?.injectJavaScript(buildCenterLonScript(targetLon));
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(currentDate));
  };

  const cardBody = (
    <>
      {/* En-tête de la carte avec sélecteur Vue Locale vs Sainte Kaaba */}
      {showHeader && (
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {isRTL ? 'الكرة الأرضية 3D' : language === 'en' ? '3D EARTH GLOBE' : 'GLOBE TERRESTRE 3D'}
          </Text>

          {/* Sélecteur compact Vue Locale / Kaaba */}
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
              onPress={() => switchViewMode('local')}
              activeOpacity={0.8}
            >
              <Ionicons name="location-sharp" size={11} color={viewMode === 'local' ? theme.gold : theme.textMuted} />
              <Text
                style={[
                  styles.viewModeText,
                  { color: viewMode === 'local' ? theme.gold : theme.textMuted },
                  viewMode === 'local' && styles.viewModeTextActive,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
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
              onPress={() => switchViewMode('kaaba')}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 10 }}>🕋</Text>
              <Text
                style={[
                  styles.viewModeText,
                  { color: viewMode === 'kaaba' ? theme.gold : theme.textMuted },
                  viewMode === 'kaaba' && styles.viewModeTextActive,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {isRTL ? 'الكعبة المشرفة' : language === 'en' ? 'Holy Kaaba' : 'Ste Kaaba'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Stepper Temporel compact avec heure correspondant à la localisation choisie */}
        <View
          style={[
            styles.timeRow,
            {
              backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.05)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)',
              borderWidth: 1,
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={styles.timeInfoBox}>
            <Text style={[styles.dateText, { color: theme.gold }]}>{timeStrings.dateStr}</Text>
            <Text style={[styles.timeText, { color: theme.textPrimary }]}>{timeStrings.timeStr}</Text>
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

        {/* Conteneur Globe 3D avec bouton flottant bas-gauche */}
        <View style={styles.globeContainer}>
          <WebView
            ref={webViewRef}
            source={{ html: htmlContent, baseUrl: 'https://unpkg.com' }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            nestedScrollEnabled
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

          {/* Bouton flottant bas-gauche : Agrandir / Plein écran */}
          <TouchableOpacity
            style={[
              styles.floatBtnLeft,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(243, 239, 234, 0.9)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setFullscreenVisible(true);
            }}
            activeOpacity={0.7}
            accessibilityLabel={
              language === 'ar'
                ? 'فتح الكرة الأرضية في وضع ملء الشاشة'
                : language === 'en'
                ? 'Open 3D globe in fullscreen'
                : 'Ouvrir le globe 3D en plein écran'
            }
          >
            <Ionicons name="expand-outline" size={18} color={isDark ? '#CBD5E1' : theme.textPrimary} />
          </TouchableOpacity>

          {loading && (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator size="large" color={theme.gold} />
              <Text style={[styles.loaderText, { color: theme.textSecondary }]}>
                {language === 'ar'
                  ? 'جاري تحميل الكرة الأرضية...'
                  : language === 'en'
                  ? 'Loading 3D Earth Globe...'
                  : 'Chargement du globe 3D...'}
              </Text>
            </View>
          )}
        </View>

        {/* Note exégétique et géodésique : « Yukawwiru » (Enroulement sphérique et rotation terrestre) */}
        <View style={styles.exegesisSection}>
          <View style={[styles.exegesisDivider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }]} />
          <View style={[styles.exegesisHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.exegesisIconWrap, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.15)' }]}>
              <Ionicons name="globe-outline" size={13} color={isDark ? theme.emeraldLight : '#00798E'} />
            </View>
            <Text style={[styles.exegesisTitle, { color: isDark ? theme.emeraldLight : '#00798E' }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'دلالة فعل « يُكَوِّرُ » :'
                : language === 'en'
                ? 'The Verb “Yukawwiru” (يُكَوِّرُ) :'
                : 'Le verbe « Yukawwiru » (يُكَوِّرُ) :'}
            </Text>
          </View>
          <Text style={[styles.exegesisBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'مشتق من الجذر (ك-و-ر)، الذي يدل في اللغة العربية على اللفّ والتدوير (التكوير)، كلفّ العمامة (الكِوارة) على الرأس المستدير. ويدل استعمال هذا الفعل على أن الليل والنهار يتعاقبان ويلتفان باستمرار على سطح كروي، واصفاً دوران الأرض وحركة خط الغلس والضوء (الترمينيتور).'
              : language === 'en'
              ? 'Derived from the root K-W-R (ك-و-ر), which in Arabic signifies wrapping or winding (Takwīr), just as a turban (Kuwārah) is wound around a spherical head. The use of this verb indicates that light and shadow continuously wrap around a curved, spherical surface, describing the rotation of the Earth and the continuous progression of the day/night terminator.'
              : 'Issu de la racine K-W-R (ك-و-ر), qui désigne en arabe l’action d’enrouler (Takwîr), comme on enroule un turban (Kuwârah) autour d’une tête sphérique. L’usage de ce verbe indique que l’ombre et la lumière s’enroulent continuellement sur une surface courbe et sphérique, décrivant la rotation de la Terre et la progression continue du terminateur jour/nuit.'}
          </Text>
        </View>
    </>
  );

  return (
    <>
      {borderless ? (
        <View style={[{ width: '100%', marginTop: 14 }, style]}>{cardBody}</View>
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

      <CesiumCosmicGlobeModal
        visible={fullscreenVisible}
        onClose={() => setFullscreenVisible(false)}
        lat={lat}
        lon={lon}
        cityName={cityName}
        language={language}
        currentDate={currentDate}
        viewMode={viewMode}
        isLive={isLive}
        onViewModeChange={switchViewMode}
        onDateChange={setCurrentDate}
        onLiveChange={setIsLive}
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
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    flex: 1,
    marginRight: 8,
  },
  viewModeSelector: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: 14,
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
    flexShrink: 0,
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
  globeContainer: {
    width: '100%',
    height: 370,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#03080A',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.2)',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: '#03080A',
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
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#03080A',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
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
