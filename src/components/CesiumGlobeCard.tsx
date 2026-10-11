import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage } from '../lib/i18n/translations';
import { buildEarthGlobeHtml, buildSunUpdateScript } from '../lib/earthGlobeHtml';
import { GoldBorderCard } from './GoldBorderCard';
import { CesiumCosmicGlobeModal } from './CesiumCosmicGlobeModal';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
}

export const CesiumGlobeCard: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Ma Position',
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // HTML construit une seule fois par longitude (la WebView n'est pas rechargée à chaque rendu)
  const htmlContent = useMemo(() => buildEarthGlobeHtml({ lon, compact: true }), [lon]);

  // Terminateur en temps réel : position du Soleil réinjectée toutes les 60 s
  useEffect(() => {
    const id = setInterval(() => {
      webViewRef.current?.injectJavaScript(buildSunUpdateScript(new Date()));
    }, 60_000);
    return () => clearInterval(id);
  }, []);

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
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardTitle, { color: theme.textSecondary }]} numberOfLines={1}>
            {isRTL ? 'الكرة الأرضية ثلاثية الأبعاد' : language === 'en' ? '3D EARTH' : 'GLOBE TERRESTRE 3D'}
          </Text>

          <TouchableOpacity
            style={[styles.expandBtn, { borderColor: isDark ? 'rgba(207, 174, 104, 0.4)' : 'rgba(0, 121, 142, 0.3)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setFullscreenVisible(true);
            }}
            activeOpacity={0.7}
            accessibilityLabel="Ouvrir le globe 3D en plein écran"
          >
            <Ionicons name="scan-outline" size={13} color={theme.gold} />
            <Text style={[styles.expandBtnText, { color: theme.gold }]}>
              {isRTL ? 'ملء الشاشة' : 'Plein écran'}
            </Text>
          </TouchableOpacity>
        </View>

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
            onLoadEnd={() => setLoading(false)}
          />

          {loading && (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator size="large" color={theme.gold} />
              <Text style={[styles.loaderText, { color: theme.textSecondary }]}>
                {isRTL ? 'جاري تحميل الكرة الأرضية...' : 'Chargement du globe 3D...'}
              </Text>
            </View>
          )}
        </View>
      </GoldBorderCard>

      <CesiumCosmicGlobeModal
        visible={fullscreenVisible}
        onClose={() => setFullscreenVisible(false)}
        lat={lat}
        lon={lon}
        cityName={cityName}
        language={language}
      />
    </>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  expandBtnText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '700',
  },
  globeContainer: {
    width: '100%',
    height: 330,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#03080A',
  },
  webview: {
    flex: 1,
    backgroundColor: '#03080A',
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
});
