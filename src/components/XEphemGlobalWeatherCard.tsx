import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import Svg, { Path, Circle, Rect, Text as SvgText, G } from 'react-native-svg';
import * as Astronomy from 'astronomy-engine';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage } from '../lib/i18n/translations';
import { DEFAULT_LOCATION } from '../lib/defaultLocation';

const WXM_W = 640;
const WXM_H = 480;
const WXM_LX = 11;
const WXM_RX = 629;
const WXM_TY = 84;
const WXM_BY = 396;

const SSEC_URL = 'https://www.ssec.wisc.edu/data/comp/latest_cmoll.gif';

/**
 * Formule exacte d'XEphem earthmenu.c:L5060 (mollweide_llxy)
 * Convertit latitude et longitude (degrés) en pixel (x, y) dans le repère 640x480 du GIF SSEC.
 */
function mollweideLatLonToXY(latDeg: number, lonDeg: number): { x: number; y: number } {
  const l = (latDeg * Math.PI) / 180;
  let L = (lonDeg * Math.PI) / 180;

  const twoPi = 2 * Math.PI;
  L = ((L % twoPi) + twoPi) % twoPi;
  if (L > Math.PI) {
    L -= twoPi;
  }

  const tmp = 1.116 * Math.sin(0.7071 * l);
  const clampedTmp = Math.max(-0.9999, Math.min(0.9999, tmp));

  const y = (WXM_TY + WXM_BY) / 2 - clampedTmp * ((WXM_BY - WXM_TY) / 2);
  const cosFactor = Math.sqrt(Math.max(0, 1 - clampedTmp * clampedTmp));
  const x = (WXM_LX + WXM_RX) / 2 + (L / Math.PI) * cosFactor * ((WXM_RX - WXM_LX) / 2);

  return { x, y };
}

/**
 * Calcule la courbe du terminateur et le polygone d'obscurité nocturne projetés en Mollweide.
 */
function computeMollweideTerminator(sunLatDeg: number, sunLngDeg: number): { lineD: string; nightPolyD: string } {
  const tanDec = Math.tan((sunLatDeg * Math.PI) / 180);
  const points: { x: number; y: number; lat: number }[] = [];
  const step = 2;

  for (let lng = -180; lng <= 180; lng += step) {
    const dLngRad = ((lng - sunLngDeg) * Math.PI) / 180;
    let latDeg: number;

    if (Math.abs(tanDec) < 0.0001) {
      latDeg = -Math.cos(dLngRad) * 90;
    } else {
      const latRad = Math.atan(-Math.cos(dLngRad) / tanDec);
      latDeg = (latRad * 180) / Math.PI;
    }

    latDeg = Math.max(-88, Math.min(88, latDeg));
    const pt = mollweideLatLonToXY(latDeg, lng);
    points.push({ x: pt.x, y: pt.y, lat: latDeg });
  }

  if (points.length === 0) return { lineD: '', nightPolyD: '' };

  let lineD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    lineD += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }

  let nightPolyD = lineD;
  const startLat = points[0].lat;
  const endLat = points[points.length - 1].lat;
  const latStep = 3;

  if (sunLatDeg < 0) {
    for (let l = endLat; l <= 90; l += latStep) {
      const edgePt = mollweideLatLonToXY(l, 180);
      nightPolyD += ` L ${edgePt.x.toFixed(1)} ${edgePt.y.toFixed(1)}`;
    }
    for (let l = 90; l >= startLat; l -= latStep) {
      const edgePt = mollweideLatLonToXY(l, -180);
      nightPolyD += ` L ${edgePt.x.toFixed(1)} ${edgePt.y.toFixed(1)}`;
    }
    nightPolyD += ' Z';
  } else {
    for (let l = endLat; l >= -90; l -= latStep) {
      const edgePt = mollweideLatLonToXY(l, 180);
      nightPolyD += ` L ${edgePt.x.toFixed(1)} ${edgePt.y.toFixed(1)}`;
    }
    for (let l = -90; l <= startLat; l += latStep) {
      const edgePt = mollweideLatLonToXY(l, -180);
      nightPolyD += ` L ${edgePt.x.toFixed(1)} ${edgePt.y.toFixed(1)}`;
    }
    nightPolyD += ' Z';
  }

  return { lineD, nightPolyD };
}

export interface XEphemGlobalWeatherCardProps {
  lat?: number;
  lon?: number;
  cityName?: string;
  language?: SupportedLanguage;
}

export function XEphemGlobalWeatherCard({
  lat = DEFAULT_LOCATION.lat,
  lon = DEFAULT_LOCATION.lon,
  cityName = 'Dakar',
  language = 'fr',
}: XEphemGlobalWeatherCardProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  const [now, setNow] = useState<Date>(() => new Date());
  const [imageLoading, setImageLoading] = useState<boolean>(true);
  const [imageError, setImageError] = useState<boolean>(false);
  const [fullScreenVisible, setFullScreenVisible] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { sunLat, sunLng } = useMemo(() => {
    const obs = new Astronomy.Observer(lat, lon, 0);
    const sunEq = Astronomy.Equator(Astronomy.Body.Sun, now, obs, true, true);
    const gmstH = Astronomy.SiderealTime(now);

    const sLat = sunEq.dec;
    const sLng = ((sunEq.ra * 15 - gmstH * 15 + 540) % 360) - 180;
    return { sunLat: sLat, sunLng: sLng };
  }, [lat, lon, now]);

  const { lineD: terminatorLineD, nightPolyD: nightShadowD } = useMemo(() => {
    return computeMollweideTerminator(sunLat, sunLng);
  }, [sunLat, sunLng]);

  const sunPt = useMemo(() => mollweideLatLonToXY(sunLat, sunLng), [sunLat, sunLng]);
  const sitePt = useMemo(() => mollweideLatLonToXY(lat, lon), [lat, lon]);

  const sunLabel = isRTL ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil';

  return (
    <View style={styles.container}>
      {/* ── 1. En-tête : Titre + Badge UTC live (identique à Vue Terre & Terminateur) ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.titleText, { color: theme.textSecondary }]}>
          {isRTL ? 'درجات الحرارة العالمية (SSEC)' : language === 'en' ? 'GLOBAL TEMPERATURES (SSEC)' : 'TEMPÉRATURES MONDIALES'}
        </Text>

        <View
          style={[
            styles.utcBadge,
            {
              backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted,
              borderColor: theme.emerald,
            },
          ]}
        >
          <Feather name="refresh-cw" size={10} color={isDark ? theme.emeraldLight : theme.emerald} />
          <Text style={[styles.utcText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
            {isRTL ? 'دورة ٦ ساعات' : language === 'en' ? '6-Hour Cycle' : 'Cycle 6h'}
          </Text>
        </View>
      </View>

      {/* ── 2. Carte Mondiale Mollweide SSEC avec Superposition SVG ── */}
      <View style={[styles.mapWrapper, { borderColor: theme.cardBorder }]}>
        <Pressable
          style={styles.imagePressable}
          onPress={() => setFullScreenVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={isRTL ? 'عرض ملء الشاشة' : language === 'en' ? 'Full screen' : 'Plein écran'}
        >
          {/* Image de fond SSEC live */}
          <Image
            source={{ uri: SSEC_URL }}
            style={styles.ssecImage}
            resizeMode="contain"
            onLoadStart={() => {
              setImageLoading(true);
              setImageError(false);
            }}
            onLoadEnd={() => setImageLoading(false)}
            onError={() => {
              setImageLoading(false);
              setImageError(true);
            }}
          />

          {imageLoading && (
            <View style={[StyleSheet.absoluteFillObject, styles.loadingLayer]}>
              <ActivityIndicator size="small" color={theme.gold} />
            </View>
          )}

          {imageError && (
            <View style={[StyleSheet.absoluteFillObject, styles.loadingLayer]}>
              <Ionicons name="alert-circle-outline" size={24} color={theme.gold} />
              <Text style={[styles.errorText, { color: theme.textMuted }]}>
                {isRTL ? 'تعذّر تحميل خريطة SSEC' : language === 'en' ? 'SSEC map unavailable' : 'Carte SSEC indisponible'}
              </Text>
            </View>
          )}

          {/* Calque Vectoriel SVG : Terminateur Jour/Nuit + Dakar + Kaaba + Soleil */}
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${WXM_W} ${WXM_H}`}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          >
            {/* Ombre de la Nuit */}
            {nightShadowD ? (
              <Path d={nightShadowD} fill="rgba(2, 6, 23, 0.40)" />
            ) : null}

            {/* Ligne lumineuse du Terminateur Solaire */}
            {terminatorLineD ? (
              <Path d={terminatorLineD} stroke="#FDE047" strokeWidth="1.4" fill="none" opacity="0.8" />
            ) : null}

            {/* ── ☀️ ZÉNITH SOLAIRE (Subsolar Point) ── */}
            <G>
              <Circle cx={sunPt.x} cy={sunPt.y} r="10" fill="none" stroke="#FDE047" strokeWidth="0.8" strokeDasharray="2,3" opacity="0.6" />
              <Circle cx={sunPt.x} cy={sunPt.y} r="4" fill="#FDE047" />
              <SvgText
                x={sunPt.x}
                y={Math.max(WXM_TY + 12, sunPt.y - 12)}
                fontSize="9"
                fontWeight="800"
                fill="#FFFFFF"
                stroke="#000000"
                strokeWidth="2.5"
                textAnchor="middle"
              >
                ☀️ {sunLabel}
              </SvgText>
              <SvgText
                x={sunPt.x}
                y={Math.max(WXM_TY + 12, sunPt.y - 12)}
                fontSize="9"
                fontWeight="800"
                fill="#FEF08A"
                textAnchor="middle"
              >
                ☀️ {sunLabel}
              </SvgText>
            </G>

            {/* ── 📍 SITE DE L'OBSERVATEUR (DAKAR) ── */}
            <G>
              <Circle cx={sitePt.x} cy={sitePt.y} r="9" fill="none" stroke="#10B981" strokeWidth="1.3" opacity="0.9" />
              <Circle cx={sitePt.x} cy={sitePt.y} r="3.5" fill="#34D399" />
              <SvgText
                x={sitePt.x < 100 ? sitePt.x + 8 : sitePt.x}
                y={Math.max(WXM_TY + 12, Math.min(WXM_BY - 8, sitePt.y - 11))}
                fontSize="9.5"
                fontWeight="800"
                fill="#000000"
                stroke="#000000"
                strokeWidth="2.5"
                textAnchor={sitePt.x < 100 ? 'start' : 'middle'}
              >
                📍 {cityName}
              </SvgText>
              <SvgText
                x={sitePt.x < 100 ? sitePt.x + 8 : sitePt.x}
                y={Math.max(WXM_TY + 12, Math.min(WXM_BY - 8, sitePt.y - 11))}
                fontSize="9.5"
                fontWeight="800"
                fill="#34D399"
                textAnchor={sitePt.x < 100 ? 'start' : 'middle'}
              >
                📍 {cityName}
              </SvgText>
            </G>

            {/* Liseré concentrique arrondi */}
            <Rect
              x="0.6"
              y="0.6"
              width="638.8"
              height="478.8"
              rx="19.4"
              ry="19.4"
              fill="none"
              stroke={theme.cardBorder}
              strokeWidth="1.2"
            />
          </Svg>

          {/* Bouton Plein écran en haut à droite */}
          <View style={[styles.fullScreenBadge, isRTL ? { left: 10 } : { right: 10 }]}>
            <Ionicons name="expand-outline" size={12} color="#F2E7D2" />
            <Text style={styles.fullScreenBadgeText}>
              {isRTL ? 'تكبير' : language === 'en' ? 'Full screen' : 'Plein écran'}
            </Text>
          </View>
        </Pressable>
      </View>

      {/* ── 3. Modal Plein Écran avec Zoom ── */}
      <Modal
        visible={fullScreenVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setFullScreenVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.modalHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="globe-outline" size={20} color={theme.gold} />
              <Text style={[styles.modalTitle, { color: '#F2E7D2' }]}>
                {isRTL ? 'درجات الحرارة العالمية (SSEC / XEphem)' : language === 'en' ? 'Global Temperatures (SSEC / XEphem)' : 'Températures mondiales (SSEC)'}
              </Text>
            </View>
            <Pressable
              style={styles.modalCloseBtn}
              onPress={() => setFullScreenVisible(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="close-circle" size={28} color={theme.gold} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            maximumZoomScale={3}
            minimumZoomScale={1}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            centerContent={true}
          >
            <Pressable onPress={() => setFullScreenVisible(false)} style={styles.modalImageWrap}>
              <Image
                source={{ uri: SSEC_URL }}
                style={styles.modalImage}
                resizeMode="contain"
              />
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  titleText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  utcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  utcText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  mapWrapper: {
    width: '100%',
    aspectRatio: WXM_W / WXM_H,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000000',
    position: 'relative',
    borderWidth: 1.2,
  },
  imagePressable: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  ssecImage: {
    width: '100%',
    height: '100%',
  },
  loadingLayer: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
  },
  fullScreenBadge: {
    position: 'absolute',
    top: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 77, 68, 0.88)',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(242, 231, 210, 0.35)',
  },
  fullScreenBadgeText: {
    color: '#F2E7D2',
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.96)',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 52 : 20,
    paddingBottom: 12,
    zIndex: 10,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_600SemiBold',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImageWrap: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: Dimensions.get('window').width,
    height: (Dimensions.get('window').width * WXM_H) / WXM_W,
  },
});
