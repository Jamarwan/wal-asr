import React, { useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
  ScrollView,
  Share,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Astronomy from 'astronomy-engine';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { ConcordanceReportModal } from './ConcordanceReportModal';
import { getPrayerTimesForLocation, getCalculationParameters } from '../lib/prayerService';
import { getSettings, AppSettings, CalculationMethodKey, MadhabKey } from '../lib/settingsService';
import { Madhab } from '../lib/adhan/Madhab';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { getLocationCalendarDate, getLocationDateParts, utcOffsetSecondsAt } from '../lib/timeZoneUtils';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface AstronomyFiqhConcordanceCardProps {
  lat: number;
  lon: number;
  date?: Date;
  cityName?: string;
  language?: SupportedLanguage;
  settings?: AppSettings;
  utcOffsetMinutes?: number;
  timeZone?: string;
  scrollRef?: React.RefObject<ScrollView | null>;
}

function formatHM(d: Date | null, utcOffsetMinutes?: number, timeZone?: string): string {
  if (!d || isNaN(d.getTime())) return '--:--';
  const fallbackOffsetSeconds = typeof utcOffsetMinutes === 'number' ? utcOffsetMinutes * 60 : -d.getTimezoneOffset() * 60;
  const offsetSeconds = utcOffsetSecondsAt(timeZone, d.getTime(), fallbackOffsetSeconds);
  const shifted = new Date(d.getTime() + offsetSeconds * 1000);
  const h = String(shifted.getUTCHours()).padStart(2, '0');
  const m = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function formatHMS(d: Date | null, utcOffsetMinutes?: number, timeZone?: string): string {
  if (!d || isNaN(d.getTime())) return '--:--:--';
  const fallbackOffsetSeconds = typeof utcOffsetMinutes === 'number' ? utcOffsetMinutes * 60 : -d.getTimezoneOffset() * 60;
  const offsetSeconds = utcOffsetSecondsAt(timeZone, d.getTime(), fallbackOffsetSeconds);
  const shifted = new Date(d.getTime() + offsetSeconds * 1000);
  const h = String(shifted.getUTCHours()).padStart(2, '0');
  const m = String(shifted.getUTCMinutes()).padStart(2, '0');
  const s = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

const METHOD_LABELS: Record<string, { fr: string; en: string; ar: string }> = {
  MuslimWorldLeague: {
    fr: 'Ligue Islamique Mondiale (MWL)',
    en: 'Muslim World League (MWL)',
    ar: 'رابطة العالم الإسلامي (MWL)',
  },
  Egyptian: {
    fr: 'Autorité Égyptienne (EGAS)',
    en: 'Egyptian General Authority',
    ar: 'الهيئة المصرية العامة للمساحة',
  },
  Karachi: {
    fr: 'Université de Karachi',
    en: 'University of Karachi',
    ar: 'جامعة العلوم الإسلامية بكراتشي',
  },
  UmmAlQura: {
    fr: 'Umm al-Qura (La Mecque)',
    en: 'Umm al-Qura (Makkah)',
    ar: 'جامعة أم القرى (مكة المكرمة)',
  },
  Dubai: {
    fr: 'Dubaï (Awqaf)',
    en: 'Dubai',
    ar: 'دائرة الشؤون الإسلامية بدبي',
  },
  MoonsightingCommittee: {
    fr: 'Comité Moonsighting',
    en: 'Moonsighting Committee',
    ar: 'لجنة مراقبة الأهلة العالمية',
  },
  NorthAmerica: {
    fr: 'ISNA (Amérique du Nord)',
    en: 'ISNA (North America)',
    ar: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
  },
  Kuwait: {
    fr: 'Ministère des Awqaf (Koweït)',
    en: 'Kuwait Awqaf',
    ar: 'وزارة الأوقاف والشؤون الإسلامية (الكويت)',
  },
  Qatar: {
    fr: 'Ministère des Awqaf (Qatar)',
    en: 'Qatar Awqaf',
    ar: 'وزارة الأوقاف والشؤون الإسلامية (قطر)',
  },
  Singapore: {
    fr: 'MUIS (Singapour)',
    en: 'MUIS (Singapore)',
    ar: 'مجلس أوغاما إسلام سينغافورا (MUIS)',
  },
  Tehran: {
    fr: 'Institut de Géophysique (Téhéran)',
    en: 'Tehran Geophysics',
    ar: 'معهد الجيوفيزياء بجامعة طهران',
  },
  Turkey: {
    fr: 'Diyanet (Turquie)',
    en: 'Diyanet (Turkey)',
    ar: 'رئاسة الشؤون الدينية التركية (Diyanet)',
  },
  UOIF: {
    fr: 'UOIF / Musulmans de France (12°)',
    en: 'UOIF (France 12°)',
    ar: 'اتحاد المنظمات الإسلامية بفرنسا (١٢°)',
  },
  Morocco: {
    fr: 'Ministère des Habous (Maroc)',
    en: 'Morocco Habous',
    ar: 'وزارة الأوقاف والشؤون الإسلامية (المغرب)',
  },
  Tunisia: {
    fr: 'Ministère des Affaires Religieuses (Tunisie)',
    en: 'Tunisia Religious Affairs',
    ar: 'وزارة الشؤون الدينية (تونس)',
  },
  Algeria: {
    fr: 'Ministère des Affaires Religieuses (Algérie)',
    en: 'Algeria Religious Affairs',
    ar: 'وزارة الشؤون الدينية (الجزائر)',
  },
};

export const AstronomyFiqhConcordanceCard: React.FC<AstronomyFiqhConcordanceCardProps> = ({
  lat,
  lon,
  date: propDate,
  cityName = 'Dakar',
  language = 'fr',
  settings: propSettings,
  utcOffsetMinutes,
  timeZone,
  scrollRef,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const num = (val: string | number) => (isRTL ? toArabicDigits(val) : String(val));
  const [expanded, setExpanded] = useState<boolean>(false);
  const [reportModalVisible, setReportModalVisible] = useState<boolean>(false);
  const ctaContainerRef = useRef<View>(null);
  const ctaYRef = useRef<number>(0);

  const effectiveDate = useMemo(() => propDate || new Date(), [propDate]);
  const activeSettings = useMemo(() => propSettings || getSettings(), [propSettings]);

  // 1. Paramètres canoniques de la forme juridique configurée par le fidèle
  const methodKey = activeSettings?.calculationMethod || 'MuslimWorldLeague';
  const madhabKey = activeSettings?.madhab || 'shafi';

  const canonParams = useMemo(() => {
    return getCalculationParameters(
      methodKey,
      madhabKey,
      activeSettings?.offsets,
      activeSettings?.highLatitudeRule,
      activeSettings?.polarCircleResolution
    );
  }, [methodKey, madhabKey, activeSettings]);

  const fajrAngle = canonParams.fajrAngle || 18;
  const ishaAngle = canonParams.ishaAngle || 17;
  const ishaInterval = canonParams.ishaInterval || 0;
  const dhuhrBufferMin = (canonParams.methodAdjustments?.dhuhr || 0) + (canonParams.adjustments?.dhuhr || 0) || 1;
  const isHanafi = canonParams.madhab === Madhab.Hanafi || madhabKey === 'hanafi';

  const methodDisplay = METHOD_LABELS[methodKey]
    ? METHOD_LABELS[methodKey][language] || METHOD_LABELS[methodKey].fr
    : methodKey;

  // 2. Calcul en direct des Heures de Prière Canoniques (Fiqh) pour le jour actif
  const prayerTimes = useMemo(() => {
    return getPrayerTimesForLocation(
      lat,
      lon,
      effectiveDate,
      activeSettings?.calculationMethod,
      activeSettings?.madhab,
      activeSettings?.offsets,
      activeSettings?.highLatitudeRule,
      activeSettings?.polarCircleResolution,
      utcOffsetMinutes,
      { language: language as any },
      timeZone
    );
  }, [lat, lon, effectiveDate, activeSettings, utcOffsetMinutes, timeZone, language]);

  // 3. Calcul en direct de l'Astronomie Physique Pure (Astronomy Engine)
  const astroTimes = useMemo(() => {
    const obs = new Astronomy.Observer(lat, lon, 0);
    const fallbackOffsetSeconds = typeof utcOffsetMinutes === 'number' ? utcOffsetMinutes * 60 : -effectiveDate.getTimezoneOffset() * 60;
    const civilDate = getLocationDateParts(effectiveDate, timeZone, fallbackOffsetSeconds);
    const noon = getLocationCalendarDate(civilDate.year, civilDate.month, civilDate.day, timeZone, fallbackOffsetSeconds);

    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, noon, -1);
    const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, noon, +1);
    const transit = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, noon);

    const safeAlt = (dir: number, alt: number) => {
      try {
        const r = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, dir, noon, dir === 1 ? -1 : 1, alt);
        return r ? r.date : null;
      } catch {
        return null;
      }
    };

    const dawn18 = safeAlt(+1, -18);
    const dusk18 = safeAlt(-1, -18);

    // Calcul dynamique de l'angle spécifique à la méthode configurée
    const methodDawnDate = safeAlt(+1, -fajrAngle);
    const methodDuskDate = ishaInterval > 0 ? null : safeAlt(-1, -ishaAngle);

    return {
      riseDate: rise ? rise.date : null,
      setDate: set ? set.date : null,
      transitDate: transit ? transit.time.date : null,
      dawn18Date: dawn18,
      dusk18Date: dusk18,
      methodDawnDate,
      methodDuskDate,
      // Valeurs formatées
      riseHM: formatHM(rise ? rise.date : null, utcOffsetMinutes, timeZone),
      riseHMS: formatHMS(rise ? rise.date : null, utcOffsetMinutes, timeZone),
      setHM: formatHM(set ? set.date : null, utcOffsetMinutes, timeZone),
      setHMS: formatHMS(set ? set.date : null, utcOffsetMinutes, timeZone),
      transitHM: formatHM(transit ? transit.time.date : null, utcOffsetMinutes, timeZone),
      transitHMS: formatHMS(transit ? transit.time.date : null, utcOffsetMinutes, timeZone),
      dawn18HM: formatHM(dawn18, utcOffsetMinutes, timeZone),
      dawn18HMS: formatHMS(dawn18, utcOffsetMinutes, timeZone),
      dusk18HM: formatHM(dusk18, utcOffsetMinutes, timeZone),
      dusk18HMS: formatHMS(dusk18, utcOffsetMinutes, timeZone),
      methodDawnHM: formatHM(methodDawnDate, utcOffsetMinutes, timeZone),
      methodDawnHMS: formatHMS(methodDawnDate, utcOffsetMinutes, timeZone),
      methodDuskHM: formatHM(methodDuskDate, utcOffsetMinutes, timeZone),
      methodDuskHMS: formatHMS(methodDuskDate, utcOffsetMinutes, timeZone),
    };
  }, [lat, lon, effectiveDate, utcOffsetMinutes, timeZone, fajrAngle, ishaAngle, ishaInterval]);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Haptics.selectionAsync().catch(() => {});
    setExpanded((prev) => !prev);
  };

  const handleCollapseToCTA = () => {
    Haptics.selectionAsync().catch(() => {});

    const doScroll = (y: number) => {
      if (scrollRef?.current) {
        scrollRef.current.scrollTo({ y: Math.max(0, y - 16), animated: true });
      }
    };

    if (scrollRef?.current && ctaContainerRef.current) {
      try {
        ctaContainerRef.current.measureLayout(
          scrollRef.current as any,
          (_left, top) => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setExpanded(false);
            doScroll(top);
            setTimeout(() => doScroll(top), 80);
            setTimeout(() => doScroll(top), 250);
          },
          () => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setExpanded(false);
            if (ctaYRef.current > 0) {
              doScroll(ctaYRef.current);
            }
          }
        );
      } catch (_e) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(false);
        if (ctaYRef.current > 0) {
          doScroll(ctaYRef.current);
        }
      }
    } else {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setExpanded(false);
    }
  };

  const handleOpenReportModal = () => {
    Haptics.selectionAsync().catch(() => {});
    setReportModalVisible(true);
  };

  return (
    <View
      ref={ctaContainerRef}
      onLayout={(e) => {
        ctaYRef.current = e.nativeEvent.layout.y;
      }}
      style={styles.container}
    >
      {/* ── CTA BOUTON GOLD BORDER (Style officiel Oumm al-Qura) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={10}
        angle="horizontal"
        innerBackgroundColor={isDark ? theme.card : theme.badgeBg}
      >
        <TouchableOpacity
          style={[styles.ctaBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="scale-balance"
            size={16}
            color={isDark ? theme.emerald : '#f2e7d2'}
          />
          <Text
            style={[
              styles.ctaBtnText,
              {
                color: isDark ? theme.emerald : '#f2e7d2',
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
            numberOfLines={1}
          >
            {language === 'ar'
              ? 'التوافق بين الفلك والتقويم الشرعي'
              : language === 'en'
              ? 'Astronomical & Fiqh Concordance'
              : 'Harmonisation des éphémérides et du Fiqh'}
          </Text>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={isDark ? theme.gold : '#f2e7d2'}
          />
        </TouchableOpacity>
      </GoldBorderCard>

      {/* ── CONTENU DÉPLIABLE DYNAMIQUE (Style officiel KaabaUniversalCalendarCard) ── */}
      {expanded && (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.aboutSectionCard}
          style={{ marginTop: 6 }}
        >
          {/* ── EN-TÊTE PRINCIPAL ── */}
          <Text
            style={[
              styles.aboutSectionHeader,
              { color: theme.textPrimary },
              isRTL && { textAlign: 'right' },
            ]}
          >
            {language === 'ar'
              ? 'التوافق الفلكي والفقهي'
              : language === 'en'
              ? 'ASTRONOMY & CANONICAL FIQH CONCORDANCE'
              : 'ASTRONOMIE PHYSIQUE & FIQH CANONIQUE'}
          </Text>

          {/* ── INTRODUCTION GÉNÉRALE ── */}
          <View style={styles.introContainer}>
            <Text
              style={[
                styles.introSub,
                { color: theme.textSecondary },
                isRTL && { textAlign: 'right' },
              ]}
            >
              {language === 'ar'
                ? `تبيّن هذه المقارنة التوافق التام بين الحسابات الفلكية الفيزيائية الخام والضوابط الشرعية المعتمدة في طريقة ${methodDisplay}.`
                : language === 'en'
                ? `This guide details the exact concordance between raw astrophysics and canonical liturgical jurisprudence under ${methodDisplay}.`
                : `Cette synthèse explicative détaille l'harmonisation exacte entre l'astrophysique pure et les critères canoniques appliqués par la méthode ${methodDisplay}.`}
            </Text>
          </View>

          <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

          {/* ── BADGE DE CONFIGURATION JURIDIQUE ACTIVE ── */}
          <View
            style={[
              styles.fiqhConfigBadge,
              {
                backgroundColor: theme.emeraldTint,
                borderColor: theme.line,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <MaterialCommunityIcons
              name="cog-outline"
              size={16}
              color={isDark ? theme.gold : theme.emerald}
            />
            <Text style={[styles.fiqhConfigText, { color: theme.textPrimary }]}>
              {language === 'ar'
                ? `الطريقة النشطة : ${methodDisplay} (الفجر ${num(fajrAngle)}°، العشاء ${ishaInterval > 0 ? num(ishaInterval) + ' دقيقة' : num(ishaAngle) + '°'}) · مذهب العصر : ${isHanafi ? 'حنفي (ظل مثلين)' : 'جمهور (شافعي/مالكي/حنبلي)'}`
                : language === 'en'
                ? `Active Method: ${methodDisplay} (Fajr ${num(fajrAngle)}°, Isha ${ishaInterval > 0 ? num(ishaInterval) + ' min' : num(ishaAngle) + '°'}) · Asr Madhab: ${isHanafi ? 'Hanafi (2x shadow)' : 'Majority (Shafi/Maliki/Hanbali)'}`
                : `Méthode active : ${methodDisplay} (Fajr ${num(fajrAngle)}°, Icha ${ishaInterval > 0 ? num(ishaInterval) + ' min' : num(ishaAngle) + '°'}) · Asr : ${isHanafi ? 'École Hanafi (2x ombre)' : 'Majorité Shafi/Maliki/Hanbali (1x ombre)'}`}
            </Text>
          </View>

          {/* ── SECTION 1 : FAJR vs AUBE ASTRONOMIQUE ── */}
          <View style={styles.sectionBlock}>
            <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.aboutFeatureIcon,
                  { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : theme.emeraldMuted },
                ]}
              >
                <Text style={[styles.ruleBadgeNumber, { color: isDark ? theme.gold : theme.emerald }]}>1</Text>
              </View>
              <Text
                style={[
                  styles.aboutFeatureTitle,
                  { color: theme.textPrimary, flex: 1 },
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {language === 'ar'
                  ? `الفجر (${num(prayerTimes.fajr)}) مقابل الفجر الفلكي -١٨° (${num(astroTimes.dawn18HM)})`
                  : language === 'en'
                  ? `Fajr (${num(prayerTimes.fajr)}) vs Astronomical Dawn -18° (${num(astroTimes.dawn18HM)})`
                  : `Fajr (${num(prayerTimes.fajr)}) vs Aube Astronomique -18° (${num(astroTimes.dawn18HM)})`}
              </Text>
            </View>

            <View style={[styles.ruleBox, { backgroundColor: theme.emeraldTint, borderColor: theme.line }]}>
              <Text style={[styles.ruleSubLabel, { color: theme.cyan }]}>
                {language === 'ar' ? 'في مرصد الشمس (الفجر الفلكي) :' : language === 'en' ? 'On Sun Ephemeris Card (Dawn):' : 'Sur la carte du Soleil (Aube) :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `تشير السجلات إلى الفجر الفلكي الفيزيائي عند زاوية -١٨٫٠° تحت الأفق (أول استشعار للضوء في طبقات الجو العليا وفق NASA وIAU). تبلغ الشمس زاوية -١٨° اليوم في ${cityName} عند ${num(astroTimes.dawn18HMS)}، وتُعرض مقربة إلى ${num(astroTimes.dawn18HM)}.`
                  : language === 'en'
                  ? `The ephemeris indicates universal physical dawn at -18.0° below horizon (first solar photons scattering according to NASA/IAU). The sun reaches -18° today in ${cityName} at ${num(astroTimes.dawn18HMS)}, displayed as ${num(astroTimes.dawn18HM)}.`
                  : `La ligne encadrée indique l'aube astronomique physique universelle à -18,0° sous l'horizon (première diffusion photonique dans la haute atmosphère selon la NASA et l'UAI). Le soleil atteint -18,0° aujourd'hui à ${cityName} à ${num(astroTimes.dawn18HMS)}, d'où ${num(astroTimes.dawn18HM)}.`}
              </Text>

              <View style={{ height: 6 }} />

              <Text style={[styles.ruleSubLabel, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {language === 'ar' ? `في صلاة الفجر (${num(prayerTimes.fajr)}) وفق ${methodDisplay} :` : language === 'en' ? `On Prayer Screen (${num(prayerTimes.fajr)}) using ${methodDisplay}:` : `Sur l'écran des Prières (${num(prayerTimes.fajr)}) selon ${methodDisplay} :`}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {fajrAngle === 18 ? (
                  language === 'ar'
                    ? `تعتمد طريقة ${methodDisplay} زاوية -١٨٫٠° للفجر الصادق (البياض المعترض). والحساب الفلكي عند -١٨° اليوم يسجل ${num(astroTimes.dawn18HMS)}، ما يعطي ${num(prayerTimes.fajr)} في كِلا العرضين، محققاً تطابقاً كلياً تاماً.`
                    : language === 'en'
                    ? `The ${methodDisplay} method uses -18.0° for true dawn (Al-Fajr As-Sadiq). The astronomical calculation at -18° yields ${num(astroTimes.dawn18HMS)}, producing ${num(prayerTimes.fajr)} in both screens, in perfect agreement.`
                    : `La méthode configurée (${methodDisplay}) utilise l'angle de -18,0° pour l'aube véritable (Al-Fajr As-Sadiq / البياض المعترض). Le calcul astronomique à -18° donne aujourd'hui ${num(astroTimes.dawn18HMS)}, ce qui donne ${num(prayerTimes.fajr)} dans les deux vues, créant une concordance parfaite.`
                ) : (
                  language === 'ar'
                    ? `تعتمد طريقة ${methodDisplay} زاوية -${num(fajrAngle)}° للفجر الصادق. وتبلغ الشمس هذه الزاوية عند ${num(astroTimes.methodDawnHMS)}، ما يعطي صلاة الفجر في تمام ${num(prayerTimes.fajr)}. بالمقابل، يقع الشفق الفلكي العالمي (-١٨°) عند ${num(astroTimes.dawn18HM)}، وهذا يفسر الفارق الزمني بينهما.`
                    : language === 'en'
                    ? `The ${methodDisplay} method uses -${num(fajrAngle)}° for true dawn. Sun reaches this angle at ${num(astroTimes.methodDawnHMS)}, setting Fajr at ${num(prayerTimes.fajr)}. Meanwhile, universal astronomical dawn (-18°) occurs at ${num(astroTimes.dawn18HM)}, explaining the difference.`
                    : `La méthode configurée (${methodDisplay}) retient un angle canonique de -${num(fajrAngle)}° pour l'aube véritable. Le soleil atteint cette dépression à ${num(astroTimes.methodDawnHMS)}, fixant le Fajr à ${num(prayerTimes.fajr)}. Pendant ce temps, l'aube astronomique universelle (-18°) se produit à ${num(astroTimes.dawn18HM)}, ce qui explique la variation.`
                )}
              </Text>
            </View>
          </View>

          {/* ── SECTION 2 : LEVER DU SOLEIL & CHOUROUQ ── */}
          <View style={styles.sectionBlock}>
            <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.aboutFeatureIcon,
                  { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : theme.emeraldMuted },
                ]}
              >
                <Text style={[styles.ruleBadgeNumber, { color: isDark ? theme.gold : theme.emerald }]}>2</Text>
              </View>
              <Text
                style={[
                  styles.aboutFeatureTitle,
                  { color: theme.textPrimary, flex: 1 },
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {language === 'ar'
                  ? `شروق الشمس (${num(astroTimes.riseHM)}) مقابل الشروق (${num(prayerTimes.sunrise)})`
                  : language === 'en'
                  ? `Sunrise (${num(astroTimes.riseHM)}) vs Chourouq (${num(prayerTimes.sunrise)})`
                  : `Lever du Soleil (${num(astroTimes.riseHM)}) vs Chourouq (${num(prayerTimes.sunrise)})`}
              </Text>
            </View>

            <View style={[styles.ruleBox, { backgroundColor: theme.emeraldTint, borderColor: theme.line }]}>
              <Text style={[styles.ruleSubLabel, { color: theme.cyan }]}>
                {language === 'ar' ? 'الفيزياء الفلكية الخام :' : language === 'en' ? 'Raw Astrophysics:' : 'Astronomie physique :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `يظهر طرف القرص الشمسي صباحاً في ${cityName} عند ${num(astroTimes.riseHMS)} (يعرض ${num(astroTimes.riseHM)} في التقريب).`
                  : language === 'en'
                  ? `Sun's upper limb emerges at morning in ${cityName} at ${num(astroTimes.riseHMS)} (displayed as ${num(astroTimes.riseHM)}).`
                  : `Le bord supérieur du soleil apparaît géométriquement à l'horizon le matin à ${cityName} à ${num(astroTimes.riseHMS)} (affiché ${num(astroTimes.riseHM)} en troncature).`}
              </Text>

              <View style={{ height: 6 }} />

              <Text style={[styles.ruleSubLabel, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {language === 'ar' ? 'الضابط الفقهي (خروج وقت الفجر) :' : language === 'en' ? 'Liturgical Fiqh (End of Fajr):' : 'Fiqh liturgique (Fin du temps du Fajr) :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `ينتهي وقت الفجر شرعاً عند أول بزوغ للقرص الشمسي فوق الأفق. ويضمن التقريب إلى ${num(prayerTimes.sunrise)} خروج وقت الفجر التام بيقين وتجنب الصلاة وقت طلوع الشمس المنهي عنه قطيعاً.`
                  : language === 'en'
                  ? `Fajr legal time ends upon the very first visible ray of sunrise. Rounding up to ${num(prayerTimes.sunrise)} certifies the complete conclusion of Fajr and prevents praying during the forbidden sunrise window.`
                  : `Le temps légal de la prière du Fajr prend fin dès le tout premier rayon visible à l'horizon. L'arrondi de précaution à ${num(prayerTimes.sunrise)} certifie avec certitude la fin de validité du Fajr et prévient toute prière durant l'intervalle prohibé du lever.`}
              </Text>
            </View>
          </View>

          {/* ── SECTION 3 : ZÉNITH vs DHOUHR ── */}
          <View style={styles.sectionBlock}>
            <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.aboutFeatureIcon,
                  { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : theme.emeraldMuted },
                ]}
              >
                <Text style={[styles.ruleBadgeNumber, { color: isDark ? theme.gold : theme.emerald }]}>3</Text>
              </View>
              <Text
                style={[
                  styles.aboutFeatureTitle,
                  { color: theme.textPrimary, flex: 1 },
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {language === 'ar'
                  ? `الزوال الفلكي (${num(astroTimes.transitHM)}) مقابل صلاة الظهر (${num(prayerTimes.dhuhr)})`
                  : language === 'en'
                  ? `Zenith (${num(astroTimes.transitHM)}) vs Dhuhr (${num(prayerTimes.dhuhr)})`
                  : `Zénith (${num(astroTimes.transitHM)}) vs Dhouhr (${num(prayerTimes.dhuhr)})`}
              </Text>
            </View>

            <View style={[styles.ruleBox, { backgroundColor: theme.emeraldTint, borderColor: theme.line }]}>
              <Text style={[styles.ruleSubLabel, { color: theme.cyan }]}>
                {language === 'ar' ? 'في مرصد الشمس :' : language === 'en' ? 'On Sun Ephemeris Card:' : 'Sur la carte du Soleil :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `يقع الاستواء الفلكي الأقصى (الزوال الهندسي لمركز القرص) اليوم عند الساعة ${num(astroTimes.transitHMS)} UTC، ما يُعرض كـ ${num(astroTimes.transitHM)}.`
                  : language === 'en'
                  ? `Astronomical noon (exact solar meridian transit) occurs today at ${num(astroTimes.transitHMS)} UTC, displayed as ${num(astroTimes.transitHM)}.`
                  : `Le zénith physique (passage exact du centre du Soleil au méridien local / culminance céleste) a lieu aujourd'hui à ${num(astroTimes.transitHMS)} UTC, affiché ${num(astroTimes.transitHM)}.`}
              </Text>

              <View style={{ height: 6 }} />

              <Text style={[styles.ruleSubLabel, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {language === 'ar' ? `في صلاة الظهر (${num(prayerTimes.dhuhr)}) :` : language === 'en' ? `On Prayer Times Screen (${num(prayerTimes.dhuhr)}):` : `Sur l'écran des Prières (${num(prayerTimes.dhuhr)}) :`}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `نهى النبي ﷺ بإجماع المذاهب عن الصلاة وقت الاستواء التام (وقت النهي). ولا يدخل وقت الظهر إلا بعد الزوال الشرعي (ميل القرص غرباً). وللتحقق من ذلك يقيناً، تضيف طريقة ${methodDisplay} هامش أمان قدره +${num(dhuhrBufferMin)} دقيقة بعد الاستواء، ثم يجبر الكسر، لتصبح الصلاة في تمام ${num(prayerTimes.dhuhr)}.`
                  : language === 'en'
                  ? `Prayer is forbidden at exact solar zenith (Waqt an-Nahi). Dhuhr begins only upon ZAWAL (Sun visibly declining westward). Method ${methodDisplay} adds +${num(dhuhrBufferMin)} min buffer after transit, then rounds up, yielding ${num(prayerTimes.dhuhr)}.`
                  : `Selon le Prophète ﷺ et le consensus des 4 écoles, il est strictement interdit de prier au zénith exact (Waqt an-Nahi). Le Dhouhr ne débute qu'au Zawal (الزوال) : lorsque le disque amorce son déclin vers l'ouest. La méthode active (${methodDisplay}) applique une marge de sécurité de +${num(dhuhrBufferMin)} min après le zénith, arrondie à la minute supérieure, ce qui donne ${num(prayerTimes.dhuhr)}.`}
              </Text>
            </View>
          </View>

          {/* ── SECTION 4 : COUCHER DU SOLEIL & MAGHRIB ── */}
          <View style={styles.sectionBlock}>
            <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.aboutFeatureIcon,
                  { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : theme.emeraldMuted },
                ]}
              >
                <Text style={[styles.ruleBadgeNumber, { color: isDark ? theme.gold : theme.emerald }]}>4</Text>
              </View>
              <Text
                style={[
                  styles.aboutFeatureTitle,
                  { color: theme.textPrimary, flex: 1 },
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {language === 'ar'
                  ? `غروب الشمس (${num(astroTimes.setHM)}) مقابل المغرب (${num(prayerTimes.maghrib)})`
                  : language === 'en'
                  ? `Sunset (${num(astroTimes.setHM)}) vs Maghrib (${num(prayerTimes.maghrib)})`
                  : `Coucher du Soleil (${num(astroTimes.setHM)}) vs Maghrib (${num(prayerTimes.maghrib)})`}
              </Text>
            </View>

            <View style={[styles.ruleBox, { backgroundColor: theme.emeraldTint, borderColor: theme.line }]}>
              <Text style={[styles.ruleSubLabel, { color: theme.cyan }]}>
                {language === 'ar' ? 'الفيزياء الفلكية الخام :' : language === 'en' ? 'Raw Astrophysics:' : 'Astronomie physique :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `يغيب القرص الشمسي تحت الأفق مساءً في ${cityName} عند ${num(astroTimes.setHMS)} (يعرض ${num(astroTimes.setHM)}).`
                  : language === 'en'
                  ? `The solar disk disappears below the horizon at evening in ${cityName} at ${num(astroTimes.setHMS)} (displayed as ${num(astroTimes.setHM)}).`
                  : `Le disque solaire disparaît sous l'horizon le soir à ${cityName} à ${num(astroTimes.setHMS)} (affiché ${num(astroTimes.setHM)} en troncature).`}
              </Text>

              <View style={{ height: 6 }} />

              <Text style={[styles.ruleSubLabel, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {language === 'ar' ? 'الضابط الفقهي (صحة الإفطار) :' : language === 'en' ? 'Liturgical Fiqh (Fast-breaking / Iftar):' : 'Fiqh liturgique (Rupture du jeûne / Iftar) :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `صحة الإفطار ودخول وقت المغرب مشروطان شرعاً بزوال كامل جرم الشمس تحت الأفق يقيناً. وجبر الثواني من ${num(astroTimes.setHMS)} إلى ${num(prayerTimes.maghrib)} احتياط واجب يضمن عدم الإفطار بثانية واحدة قبل التحقق من الغروب.`
                  : language === 'en'
                  ? `Fast-breaking (Iftar) and Maghrib prayer strictly require the complete, unquestioned disappearance of the entire solar disk below the horizon. The canonical rule rounds up from ${num(astroTimes.setHMS)} to ${num(prayerTimes.maghrib)} to ensure no fast is broken prematurely.`
                  : `La rupture du jeûne (Iftar) et la validité de la prière du Maghrib exigent impérativement la disparition intégrale et certaine de la totalité du disque sous l'horizon. La règle canonique arrondit ${num(astroTimes.setHMS)} à ${num(prayerTimes.maghrib)} par précaution légale absolue afin d'éviter d'interrompre le jeûne ne serait-ce qu'une seconde trop tôt.`}
              </Text>
            </View>
          </View>

          {/* ── SECTION 5 : ICHA vs CRÉPUSCULE ASTRONOMIQUE ── */}
          <View style={styles.sectionBlock}>
            <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.aboutFeatureIcon,
                  { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : theme.emeraldMuted },
                ]}
              >
                <Text style={[styles.ruleBadgeNumber, { color: isDark ? theme.gold : theme.emerald }]}>5</Text>
              </View>
              <Text
                style={[
                  styles.aboutFeatureTitle,
                  { color: theme.textPrimary, flex: 1 },
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {language === 'ar'
                  ? `العشاء (${num(prayerTimes.isha)}) مقابل الشفق الفلكي -١٨° (${num(astroTimes.dusk18HM)})`
                  : language === 'en'
                  ? `Isha (${num(prayerTimes.isha)}) vs Astronomical Twilight -18° (${num(astroTimes.dusk18HM)})`
                  : `Icha (${num(prayerTimes.isha)}) vs Crépuscule Astronomique -18° (${num(astroTimes.dusk18HM)})`}
              </Text>
            </View>

            <View style={[styles.ruleBox, { backgroundColor: theme.emeraldTint, borderColor: theme.line }]}>
              <Text style={[styles.ruleSubLabel, { color: theme.cyan }]}>
                {language === 'ar' ? 'في مرصد الشمس (الفيزياء الفلكية) :' : language === 'en' ? 'On Sun Ephemeris Card (Astrophysics):' : 'Sur la carte du Soleil (Crépuscules) :'}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? `تشير السجلات إلى الشفق الفلكي الفيزيائي التام عند زاوية -١٨٫٠° تحت الأفق (اختفاء أدنى ضوء شمسي في طبقات الجو وفق NASA وIAU). تبلغ الشمس زاوية -١٨° اليوم في ${cityName} تمام الساعة ${num(astroTimes.dusk18HMS)}، وتُعرض مقربة إلى ${num(astroTimes.dusk18HM)}.`
                  : language === 'en'
                  ? `The ephemeris indicates universal physical twilight at -18.0° below horizon (total absence of solar photons according to NASA/IAU). The sun reaches -18° today in ${cityName} at ${num(astroTimes.dusk18HMS)}, displayed as ${num(astroTimes.dusk18HM)}.`
                  : `La ligne encadrée indique le crépuscule astronomique physique universel à -18,0° sous l'horizon (disparition totale de toute diffusion photonique dans la haute atmosphère selon la NASA et l'UAI). Le soleil atteint -18,0° aujourd'hui à ${cityName} à ${num(astroTimes.dusk18HMS)}, d'où ${num(astroTimes.dusk18HM)}.`}
              </Text>

              <View style={{ height: 6 }} />

              <Text style={[styles.ruleSubLabel, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {language === 'ar' ? `في صلاة العشاء (${num(prayerTimes.isha)}) وفق ${methodDisplay} :` : language === 'en' ? `On Prayer Screen (${num(prayerTimes.isha)}) using ${methodDisplay}:` : `Sur l'écran des Prières (${num(prayerTimes.isha)}) selon ${methodDisplay} :`}
              </Text>
              <Text style={[styles.ruleBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {ishaInterval > 0 ? (
                  language === 'ar'
                    ? `تطبق طريقة ${methodDisplay} قاعدة الفاصل الزمني الثابت : يدخل وقت العشاء بعد انقضاء ${num(ishaInterval)} دقيقة من غروب الشمس (المغرب ${num(prayerTimes.maghrib)} + ${num(ishaInterval)} د = ${num(prayerTimes.isha)}). لذا لا يعتمد هذا التوقيت على زاوية انخفاض تحت الأفق.`
                    : language === 'en'
                    ? `The ${methodDisplay} method applies a fixed interval: Isha begins exactly ${num(ishaInterval)} minutes after sunset (Maghrib ${num(prayerTimes.maghrib)} + ${num(ishaInterval)}m = ${num(prayerTimes.isha)}). It does not depend on a depression angle.`
                    : `La méthode configurée (${methodDisplay}) applique une règle d'intervalle fixe : l'Icha débute exactement ${num(ishaInterval)} minutes après le coucher du soleil (Maghrib ${num(prayerTimes.maghrib)} + ${num(ishaInterval)} min = ${num(prayerTimes.isha)}). Ce calcul est temporel et ne dépend pas d'un angle sous l'horizon.`
                ) : ishaAngle === 18 ? (
                  language === 'ar'
                    ? `تعتمد طريقة ${methodDisplay} زاوية -١٨٫٠° للعشاء (مغيب الشفق الأبيض التام). لذا يتطابق وقت العشاء كلياً مع الشفق الفلكي عند الساعة ${num(prayerTimes.isha)} !`
                    : language === 'en'
                    ? `The ${methodDisplay} method uses -18.0° for Isha (full disappearance of white twilight). It perfectly matches astronomical twilight at ${num(prayerTimes.isha)}!`
                    : `La méthode configurée (${methodDisplay}) retient un angle de -18,0° pour l'Icha (disparition du crépuscule blanc). Il y a donc concordance directe avec le crépuscule astronomique à ${num(prayerTimes.isha)} !`
                ) : (
                  language === 'ar'
                    ? `تعتمد طريقة ${methodDisplay} زاوية -${num(ishaAngle)}° لمغيب الشفق الأحمر (الشفق الشرعي). وتبلغ الشمس هذه الزاوية المحددة بدقة عند الساعة ${num(astroTimes.methodDuskHMS)}، أي تمام الساعة ${num(prayerTimes.isha)} !`
                    : language === 'en'
                    ? `The ${methodDisplay} method uses -${num(ishaAngle)}° for red twilight disappearance (Ash-Shafaq al-Ahmar). The sun reaches this exact angle at ${num(astroTimes.methodDuskHMS)}, yielding exactly ${num(prayerTimes.isha)}!`
                    : `La méthode configurée (${methodDisplay}) retient l'angle canonique de -${num(ishaAngle)}° sous l'horizon (disparition de la lueur rouge Ash-Shafaq al-Ahmar). À cet angle précis de -${num(ishaAngle)}°, le soleil est calculé à ${num(astroTimes.methodDuskHMS)}, soit exactement ${num(prayerTimes.isha)} !`
                )}
              </Text>
            </View>
          </View>

          {/* ── TABLEAU RÉCAPITULATIF DYNAMIQUE ── */}
          <View style={[styles.summaryTableWrap, { borderColor: theme.line }]}>
            <View
              style={[
                styles.tableHeaderBar,
                { backgroundColor: theme.emeraldMuted },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Feather name="list" size={14} color={isDark ? theme.gold : theme.emerald} />
              <Text
                style={[styles.tableHeaderBarTitle, { color: isDark ? theme.gold : theme.emerald }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {language === 'ar'
                  ? 'جدول التوافق الحي · فلك وشريعة'
                  : language === 'en'
                  ? 'LIVE CONCORDANCE TABLE'
                  : 'SYNTHÈSE EN DIRECT · ASTRONOMIE & FIQH'}
              </Text>
            </View>

            {/* Colonnes du Tableau */}
            <View
              style={[
                styles.tableHeadRow,
                { backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.03)' },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <View style={styles.colCellEvent}>
                <Text style={[styles.colHead, { color: theme.textMuted }, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                  {language === 'ar' ? 'الحدث' : language === 'en' ? 'Event' : 'Événement'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colHead, { color: theme.cyan }, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                  {language === 'ar' ? 'فلكي (شمس)' : language === 'en' ? 'Astronomy' : 'Astronomie'}
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colHead, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                  {language === 'ar' ? 'شرعي (صلاة)' : language === 'en' ? 'Prayer (Fiqh)' : 'Prière (Fiqh)'}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colHead, { color: theme.textMuted }, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                  {language === 'ar' ? 'العلة والضابط' : language === 'en' ? 'Canonical Rule' : 'Règle Canonique'}
                </Text>
              </View>
            </View>

            {/* Ligne 1 : Fajr */}
            <View style={[styles.tableDataRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.colCellEvent}>
                <Text style={[styles.colCellName, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'الفجر' : 'Fajr'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colCellAstroText, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                  {num(astroTimes.dawn18HM)} (-18°)
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colCellPrayerText, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {num(prayerTimes.fajr)}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colCellReason, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {fajrAngle === 18
                    ? (language === 'ar' ? `تطابق تام (${methodDisplay} = ١٨°)` : language === 'en' ? `Exact match (${methodDisplay} = 18°)` : `Concordance exacte (${methodDisplay} = 18°)`)
                    : (language === 'ar' ? `زاوية الطريقة : ${num(fajrAngle)}°` : language === 'en' ? `Method angle: ${num(fajrAngle)}°` : `Angle méthode : ${num(fajrAngle)}°`)}
                </Text>
              </View>
            </View>

            {/* Ligne 2 : Lever / Chourouq */}
            <View style={[styles.tableDataRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.colCellEvent}>
                <Text style={[styles.colCellName, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'الشروق' : 'Chourouq'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colCellAstroText, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                  {num(astroTimes.riseHM)} ({num(astroTimes.riseHMS)})
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colCellPrayerText, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {num(prayerTimes.sunrise)}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colCellReason, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'احتياط انتهاء الفجر' : language === 'en' ? 'End of Fajr safety rounding' : 'Arrondi de sécurité de fin de validité du Fajr'}
                </Text>
              </View>
            </View>

            {/* Ligne 3 : Zénith / Dhouhr */}
            <View style={[styles.tableDataRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.colCellEvent}>
                <Text style={[styles.colCellName, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'الظهر' : 'Dhouhr'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colCellAstroText, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                  {num(astroTimes.transitHM)} ({num(astroTimes.transitHMS)})
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colCellPrayerText, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {num(prayerTimes.dhuhr)}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colCellReason, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar'
                    ? `وجوب الزوال (+${num(dhuhrBufferMin)} د ميل)`
                    : language === 'en'
                    ? `Mandatory Zawal (+${num(dhuhrBufferMin)}m decline)`
                    : `Zawal obligatoire (+${num(dhuhrBufferMin)} min déclin + arrondi)`}
                </Text>
              </View>
            </View>

            {/* Ligne 4 : Asr */}
            <View style={[styles.tableDataRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.colCellEvent}>
                <Text style={[styles.colCellName, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'العصر' : 'Asr'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colCellAstroText, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                  {isHanafi ? 'Ombre = 2x' : 'Ombre = 1x'}
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colCellPrayerText, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {num(prayerTimes.asr)}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colCellReason, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {isHanafi
                    ? (language === 'ar' ? 'المذهب الحنفي (ظل مثلين)' : language === 'en' ? 'Hanafi Madhab (2x shadow)' : 'École Hanafi (2x ombre du gnomon)')
                    : (language === 'ar' ? 'الجمهور (مالكي/شافعي/حنبلي)' : language === 'en' ? 'Majority (Shafi/Maliki/Hanbali)' : 'Majorité Shafi/Maliki/Hanbali (1x ombre)')}
                </Text>
              </View>
            </View>

            {/* Ligne 5 : Coucher / Maghrib */}
            <View style={[styles.tableDataRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.colCellEvent}>
                <Text style={[styles.colCellName, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'المغرب' : 'Maghrib'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colCellAstroText, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                  {num(astroTimes.setHM)} ({num(astroTimes.setHMS)})
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colCellPrayerText, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {num(prayerTimes.maghrib)}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colCellReason, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'يقين غياب القرص (الإفطار)' : language === 'en' ? 'Full disk disappearance (Iftar)' : 'Arrondi de précaution pour disparition totale du disque (Iftar)'}
                </Text>
              </View>
            </View>

            {/* Ligne 6 : Icha */}
            <View style={[styles.tableDataRow, { borderBottomWidth: 0, borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.colCellEvent}>
                <Text style={[styles.colCellName, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'العشاء' : 'Icha'}
                </Text>
              </View>
              <View style={styles.colCellAstro}>
                <Text style={[styles.colCellAstroText, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                  {num(astroTimes.dusk18HM)} (-18°)
                </Text>
              </View>
              <View style={styles.colCellPrayer}>
                <Text style={[styles.colCellPrayerText, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {num(prayerTimes.isha)}
                </Text>
              </View>
              <View style={styles.colCellRule}>
                <Text style={[styles.colCellReason, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {ishaInterval > 0
                    ? (language === 'ar' ? `فاصل ${num(ishaInterval)} دقيقة بعد المغرب` : language === 'en' ? `${num(ishaInterval)}m interval after Maghrib` : `Intervalle de ${num(ishaInterval)} min après Maghrib`)
                    : ishaAngle === 18
                    ? (language === 'ar' ? 'تطابق تام (الشفق الأبيض -١٨°)' : language === 'en' ? 'Exact match (-18° white dusk)' : 'Concordance exacte (-18° crépuscule blanc)')
                    : (language === 'ar' ? `زاوية -${num(ishaAngle)}° للشفق الأحمر` : language === 'en' ? `-${num(ishaAngle)}° angle for red twilight` : `Angle à -${num(ishaAngle)}° (lueur rouge Ash-Shafaq)`)}
                </Text>
              </View>
            </View>
          </View>

          {/* ── BOUTON CONSULTER & PARTAGER LE RAPPORT D'HARMONISATION ── */}
          <TouchableOpacity
            onPress={handleOpenReportModal}
            style={[
              styles.shareReportBtn,
              {
                backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted,
                borderColor: isDark ? theme.gold : theme.emerald,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            activeOpacity={0.75}
          >
            <Feather
              name="file-text"
              size={15}
              color={isDark ? theme.gold : theme.emerald}
            />
            <Text
              style={[
                styles.shareReportBtnText,
                { color: isDark ? theme.gold : theme.emerald },
              ]}
            >
              {language === 'ar'
                ? 'تقرير التوافق الفلكي والشرعي'
                : language === 'en'
                ? 'Concordance Report'
                : "Rapport d'harmonisation"}
            </Text>
          </TouchableOpacity>

          {/* Bouton pour replier avec retour fluide au CTA */}
          <TouchableOpacity
            onPress={handleCollapseToCTA}
            style={[styles.collapseBottomBtn, { borderColor: theme.line }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.collapseBottomText, { color: isDark ? theme.gold : theme.emerald }]}>
              {language === 'ar' ? '▲ إغلاق الشرح التوضيحي' : language === 'en' ? '▲ Collapse Explanation' : '▲ Réduire l\'harmonisation'}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      )}

      {/* ── MODALE OFFICIELLE DE RAPPORT D'HARMONISATION (AVANT ENVOI) ── */}
      <ConcordanceReportModal
        visible={reportModalVisible}
        onClose={() => setReportModalVisible(false)}
        lat={lat}
        lon={lon}
        date={effectiveDate}
        cityName={cityName}
        language={language}
        methodKey={methodKey}
        methodDisplay={methodDisplay}
        fajrAngle={fajrAngle}
        ishaAngle={ishaAngle}
        ishaInterval={ishaInterval}
        isHanafi={isHanafi}
        dhuhrBufferMin={dhuhrBufferMin}
        prayerTimes={prayerTimes}
        astroTimes={astroTimes}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 0,
    marginTop: 6,
    marginBottom: 6,
  },
  ctaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  ctaBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    flex: 1,
    marginHorizontal: 8,
  },
  aboutSectionCard: {
    padding: 16,
    gap: 14,
  },
  aboutSectionHeader: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  introContainer: {
    gap: 8,
  },
  introLead: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    lineHeight: 19,
  },
  introSub: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 18,
  },
  sectionDivider: {
    height: 1,
    marginVertical: 4,
    opacity: 0.6,
  },
  sectionBlock: {
    gap: 10,
  },
  featureHeaderRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  aboutFeatureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleBadgeNumber: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
  },
  aboutFeatureTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  ruleBox: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  ruleSubLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    marginBottom: 2,
  },
  ruleBody: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16,
  },
  fiqhConfigBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  fiqhConfigText: {
    flex: 1,
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    lineHeight: 16,
  },
  summaryTableWrap: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    marginTop: 4,
  },
  tableHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
  },
  tableHeaderBarTitle: {
    flex: 1,
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.5,
  },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  colHead: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  colCellEvent: {
    flex: 1.1,
    paddingHorizontal: 2,
    justifyContent: 'flex-start',
  },
  colCellAstro: {
    flex: 1.35,
    paddingHorizontal: 2,
    justifyContent: 'flex-start',
  },
  colCellPrayer: {
    flex: 1.15,
    paddingHorizontal: 2,
    justifyContent: 'flex-start',
  },
  colCellRule: {
    flex: 2.0,
    paddingHorizontal: 2,
    justifyContent: 'flex-start',
  },
  colCellName: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    lineHeight: 15,
  },
  colCellAstroText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    lineHeight: 14,
  },
  colCellPrayerText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    lineHeight: 15,
  },
  colCellReason: {
    fontSize: 9.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 13.5,
  },
  collapseBottomBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 6,
    borderTopWidth: 1,
  },
  collapseBottomText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
  },
  shareReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  shareReportBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
