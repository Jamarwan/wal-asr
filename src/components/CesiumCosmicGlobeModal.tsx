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
import { buildEarthGlobeHtml, buildSunUpdateScript, buildCenterLonScript } from '../lib/earthGlobeHtml';

interface Props {
  visible: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  currentDate?: Date;
}

export const CesiumCosmicGlobeModal: React.FC<Props> = ({
  visible,
  onClose,
  lon,
  language = 'fr',
  currentDate,
}) => {
  const [loading, setLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // Générer le HTML 3D à l'ouverture de la modal avec la date exacte du lecteur
  const [openDate, setOpenDate] = useState<Date | null>(null);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      setOpenDate(currentDate || new Date());
    } else {
      setOpenDate(null);
    }
  }, [visible]);

  const htmlContent = useMemo(() => {
    if (!visible || !openDate) return '';
    return buildEarthGlobeHtml({
      lon,
      compact: false,
      date: openDate,
      language,
    });
  }, [visible, openDate, lon, language]);

  // Terminateur jour/nuit : injecté à chaque changement de date tant que la modale est visible
  useEffect(() => {
    if (!visible) return;
    const dateToUse = currentDate || new Date();
    webViewRef.current?.injectJavaScript(buildSunUpdateScript(dateToUse));
  }, [visible, currentDate]);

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
            accessibilityLabel={language === 'ar' ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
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
                webViewRef.current?.injectJavaScript(buildCenterLonScript(lon));
                webViewRef.current?.injectJavaScript(buildSunUpdateScript(currentDate || new Date()));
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
