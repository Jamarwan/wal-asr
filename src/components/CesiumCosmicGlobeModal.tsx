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
import { SupportedLanguage } from '../lib/i18n/translations';
import { buildEarthGlobeHtml, buildSunUpdateScript } from '../lib/earthGlobeHtml';

interface Props {
  visible: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
}

export const CesiumCosmicGlobeModal: React.FC<Props> = ({
  visible,
  onClose,
  lon,
  language = 'fr',
}) => {
  const [loading, setLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  const htmlContent = useMemo(() => buildEarthGlobeHtml({ lon, compact: false }), [lon]);

  // Terminateur en temps réel tant que la modal est ouverte
  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    const id = setInterval(() => {
      webViewRef.current?.injectJavaScript(buildSunUpdateScript(new Date()));
    }, 60_000);
    return () => clearInterval(id);
  }, [visible]);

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

        <View style={[styles.headerContainer, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onClose();
            }}
            activeOpacity={0.7}
            accessibilityLabel="Fermer"
          >
            <Ionicons name="close" size={22} color="#F2E7D2" />
          </TouchableOpacity>

          <View style={styles.titleBox}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {isRTL ? 'الكرة الأرضية ثلاثية الأبعاد' : language === 'en' ? '3D Earth' : 'Globe Terrestre 3D'}
            </Text>
            <Text style={styles.headerSub}>
              {isRTL
                ? 'صور NASA VIIRS · خط الليل والنهار الحقيقي'
                : language === 'en'
                ? 'NASA VIIRS imagery · Real day/night terminator'
                : 'Imagerie NASA VIIRS · Terminateur jour/nuit réel'}
            </Text>
          </View>

          <View style={{ width: 38 }} />
        </View>

        <View style={styles.webviewWrap}>
          {visible && (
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
              onLoadEnd={() => setLoading(false)}
            />
          )}

          {loading && (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color="#CFAE68" />
              <Text style={styles.loaderText}>
                {isRTL ? 'جاري تهيئة نموذج الأرض 3D...' : 'Chargement du globe terrestre 3D...'}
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
  headerContainer: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(5, 15, 18, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(207, 174, 104, 0.25)',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
  },
  titleBox: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: '#F2E7D2',
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    color: '#4ADE80',
    marginTop: 2,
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
