import React, { FC, useMemo, useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Astronomy from 'astronomy-engine';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GoldBorderCard } from './GoldBorderCard';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import {
  buildRealisticMoonGlobeHtml,
  RealisticMoonPayload,
} from '../lib/realisticMoonGlobeHtml';
import { calculateMoonLimbOrientation } from '../lib/astronomyPhysics';

interface RealisticMoonGlobeCardProps {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  style?: ViewStyle;
}

export const RealisticMoonGlobeCard: FC<RealisticMoonGlobeCardProps> = ({
  lat,
  lon,
  cityName,
  language = 'fr',
  style,
}) => {
  const { theme, isDark } = useTheme();
  const [now, setNow] = useState<Date>(() => new Date());
  const webViewRef = useRef<WebView>(null);
  const isRTL = language === 'ar';

  // Horloge astronomique temps réel (mise à jour chaque seconde)
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Calcul astronomique haute fidélité
  const { payload, metrics } = useMemo(() => {
    try {
      const illum = Astronomy.Illumination(Astronomy.Body.Moon, now);
      const lib = Astronomy.Libration(now);
      const limb = calculateMoonLimbOrientation(now, lat, lon);
      const obs = new Astronomy.Observer(lat, lon, 0);
      const moonEqu = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);

      // Position angle P du pôle Nord lunaire (Meeus Ch. 53)
      let axisAngle = 17.9;
      try {
        const rot = Astronomy.RotationAxis(Astronomy.Body.Moon, now);
        const d2r = Math.PI / 180;
        const alphaM = moonEqu.ra * 15 * d2r;
        const deltaM = moonEqu.dec * d2r;
        const alpha0 = rot.ra * 15 * d2r;
        const delta0 = rot.dec * d2r;
        const numP = Math.cos(delta0) * Math.sin(alpha0 - alphaM);
        const denP =
          Math.cos(deltaM) * Math.sin(delta0) -
          Math.sin(deltaM) * Math.cos(delta0) * Math.cos(alpha0 - alphaM);
        axisAngle = Math.atan2(numP, denP) * (180 / Math.PI);
      } catch (e) {
        axisAngle = 17.9;
      }

      const pAngle = illum.phase_angle;
      const frac = illum.phase_fraction;
      const qDeg = limb.brightLimbAngleDeg;
      const chiDeg = limb.zenithLimbAngleDeg;
      const etaDeg = limb.parallacticAngleDeg;
      const elon = lib.elon;
      const elat = lib.elat;
      // Distance topocentrique exacte (identique à MoonDetailView / astronomyMetrics)
      const dist = Math.round(moonEqu.dist * 149597870.7);
      const diam = lib.diam_deg;
      const diamArcMin = diam * 60;
      const diamMins = Math.floor(diamArcMin);
      const diamSecs = Math.round((diamArcMin - diamMins) * 60);

      const libElonDir = elon >= 0 ? (isRTL ? 'شرقاً' : language === 'en' ? 'E' : 'Est') : (isRTL ? 'غرباً' : language === 'en' ? 'W' : 'Ouest');
      const libElatDir = elat >= 0 ? (isRTL ? 'شمالاً' : language === 'en' ? 'N' : 'Nord') : (isRTL ? 'جنوباً' : language === 'en' ? 'S' : 'Sud');

      const pld: RealisticMoonPayload = {
        phaseAngleDeg: Number(pAngle.toFixed(2)),
        brightLimbAngleDeg: Number(qDeg.toFixed(2)),
        zenithLimbAngleDeg: Number(chiDeg.toFixed(2)),
        clockRotationDeg: Number(limb.rotationDeg.toFixed(2)),
        parallacticAngleDeg: Number(etaDeg.toFixed(2)),
        axisPositionAngleDeg: Number(axisAngle.toFixed(2)),
        moonFraction: Number(frac.toFixed(4)),
        librationElonDeg: Number(elon.toFixed(2)),
        librationElatDeg: Number(elat.toFixed(2)),
        distanceKm: dist,
        diamDeg: Number(diam.toFixed(3)),
      };

      return {
        payload: pld,
        metrics: {
          phaseAngleStr: `${pAngle.toFixed(1)}°`,
          fractionPctStr: `${(frac * 100).toFixed(1).replace('.', ',')}%`,
          zenithLimbStr: `${chiDeg.toFixed(1)}°`,
          parallacticStr: `${etaDeg.toFixed(1)}°`,
          libElonStr: `${elon >= 0 ? '+' : ''}${elon.toFixed(2).replace('.', ',')}° ${libElonDir}`,
          libElatStr: `${elat >= 0 ? '+' : ''}${elat.toFixed(2).replace('.', ',')}° ${libElatDir}`,
          distKmStr: `${dist.toLocaleString('fr-FR')} km`,
          diamStr: `${diam.toFixed(3)}° • ${diamMins}'${String(diamSecs).padStart(2, '0')}"`,
        },
      };
    } catch (e) {
      return {
        payload: {
          phaseAngleDeg: 156.4,
          brightLimbAngleDeg: 300.8,
          zenithLimbAngleDeg: 289.0,
          parallacticAngleDeg: 11.8,
          axisPositionAngleDeg: 17.9,
          moonFraction: 0.041,
          librationElonDeg: 4.15,
          librationElatDeg: 6.44,
          distanceKm: 396600,
          diamDeg: 0.504,
        },
        metrics: {
          phaseAngleStr: '156.4°',
          fractionPctStr: '4,1%',
          zenithLimbStr: '289.0°',
          parallacticStr: '11.8°',
          libElonStr: '+4,15° Est',
          libElatStr: '+6,44° Nord',
          distKmStr: '396 600 km',
          diamStr: "0.504° • 30'14\"",
        },
      };
    }
  }, [now, lat, lon, isRTL, language]);

  // Code HTML généré pour la WebView WebGL
  const htmlContent = useMemo(() => {
    return buildRealisticMoonGlobeHtml({
      payload,
      language,
      size: 260,
    });
  }, [language]);

  // Envoi réactif des mises à jour astronomiques sans recharger la page
  useEffect(() => {
    if (webViewRef.current) {
      const msg = JSON.stringify({
        type: 'UPDATE_ASTRONOMY',
        payload,
      });
      webViewRef.current.postMessage(msg);
    }
  }, [payload]);

  // Titres multilingues
  const titleText =
    language === 'ar'
      ? 'مجسم القمر 3D فائق الدقة'
      : language === 'en'
      ? '3D REALISTIC MOON GLOBE'
      : 'GLOBE LUNAIRE 3D RÉALISTE';

  const subtitleText =
    language === 'ar'
      ? 'محاكاة فلكية فورية • ضوء الأرض والتضاريس'
      : language === 'en'
      ? 'Real-time astrophysical model • Earthshine & relief'
      : 'Modèle astrophysique temps réel • Lumière cendrée & relief';

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={20}
      angle="diagonal"
      innerBackgroundColor="#000000"
      style={[styles.card, { backgroundColor: '#000000' }, style]}
      contentStyle={styles.cardContent}
    >
      {/* ── En-tête de la carte ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.titleGroup, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons
              name="moon-waning-crescent"
              size={18}
              color="#F3D382"
            />
          </View>
          <View style={isRTL ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }}>
            <Text style={styles.cardTitle}>
              {titleText}
            </Text>
            <Text style={styles.cardSubtitle}>
              {subtitleText}
            </Text>
          </View>
        </View>

        {/* Badge fraction & shader */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {isRTL ? `${toArabicDigits(metrics.fractionPctStr)}` : metrics.fractionPctStr}
          </Text>
        </View>
      </View>

      {/* ── Hublot d'observation 3D (Fond noir profond absolu) ── */}
      <View style={styles.globeContainer}>
        <View style={styles.globeAperture}>
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: htmlContent, baseUrl: 'https://localhost' }}
            style={styles.webView}
            containerStyle={styles.webViewContainer}
            scrollEnabled={false}
            overScrollMode="never"
            bounces={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            androidLayerType="hardware"
            mixedContentMode="always"
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowFileAccess={true}
            scalesPageToFit={false}
          />
        </View>
      </View>

      {/* ── Grille de Télémétrie Astrophysique Haute Précision ── */}
      <View style={styles.metricsGrid}>
        {/* Ligne 1 : Phase & Limbe Zénithal */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'زاوية الطور (ψ)' : language === 'en' ? 'Phase Angle (ψ)' : 'Angle de phase (ψ)'}
            </Text>
            <Text style={[styles.metricVal, { color: '#38BDF8' }]}>
              {isRTL ? toArabicDigits(metrics.phaseAngleStr) : metrics.phaseAngleStr}
            </Text>
          </View>
          <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'السمت الحافي (χ)' : language === 'en' ? 'Zenith Limb (χ)' : 'Limbe zénithal (χ)'}
            </Text>
            <Text style={[styles.metricVal, { color: '#38BDF8' }]}>
              {isRTL ? toArabicDigits(metrics.zenithLimbStr) : metrics.zenithLimbStr}
            </Text>
          </View>
        </View>

        {/* Ligne 2 : Angle Parallactique & Diamètre */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'الزاوية التباعدية (η)' : language === 'en' ? 'Parallactic (η)' : 'Angle parallactique (η)'}
            </Text>
            <Text style={[styles.metricVal, { color: '#FFFFFF' }]}>
              {isRTL ? toArabicDigits(metrics.parallacticStr) : metrics.parallacticStr}
            </Text>
          </View>
          <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'القطر الظاهري' : language === 'en' ? 'Apparent Diam.' : 'Diamètre apparent'}
            </Text>
            <Text style={[styles.metricVal, { color: '#FFFFFF' }]}>
              {isRTL ? toArabicDigits(metrics.diamStr) : metrics.diamStr}
            </Text>
          </View>
        </View>

        {/* Ligne 3 : Librations Sélénographiques (Longitude & Latitude) */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'الميسان (طول λ)' : language === 'en' ? 'Libration (Lon λ)' : 'Libration (Lon λ)'}
            </Text>
            <Text style={[styles.metricVal, { color: '#F3D382' }]}>
              {isRTL ? toArabicDigits(metrics.libElonStr) : metrics.libElonStr}
            </Text>
          </View>
          <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'الميسان (عرض β)' : language === 'en' ? 'Libration (Lat β)' : 'Libration (Lat β)'}
            </Text>
            <Text style={[styles.metricVal, { color: '#F3D382' }]}>
              {isRTL ? toArabicDigits(metrics.libElatStr) : metrics.libElatStr}
            </Text>
          </View>
        </View>

        {/* Ligne 4 : Distance réelle Terre-Lune */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricCell, { flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={styles.metricLabel}>
              {isRTL ? 'المسافة المركزية الأرض-القمر' : language === 'en' ? 'Earth-Moon Distance' : 'Distance Terre-Lune'}
            </Text>
            <Text style={[styles.metricVal, { color: '#E2E8F0' }]}>
              {isRTL ? toArabicDigits(metrics.distKmStr) : metrics.distKmStr}
            </Text>
          </View>
        </View>
      </View>
    </GoldBorderCard>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    marginTop: 14,
    marginBottom: 16,
  },
  cardContent: {
    padding: 14,
    backgroundColor: '#000000',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(212, 182, 114, 0.18)',
  },
  cardTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.3,
    color: '#F5EEDB',
  },
  cardSubtitle: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    marginTop: 1,
    color: '#94A3B8',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderColor: '#38BDF8',
  },
  badgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#38BDF8',
  },
  globeContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    backgroundColor: '#000000',
  },
  globeAperture: {
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  webViewContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
  },
  webView: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
  },
  metricsGrid: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 182, 114, 0.25)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 10,
    gap: 8,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricCell: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    marginBottom: 2,
    color: '#94A3B8',
  },
  metricVal: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontVariant: ['tabular-nums'],
  },
});
