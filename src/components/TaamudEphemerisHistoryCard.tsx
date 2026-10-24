import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface TaamudEphemerisHistoryCardProps {
  language?: SupportedLanguage;
  initialExpanded?: boolean;
}

export interface TaamudEphemerisRecord {
  year: number;
  isLeap: boolean;
  mayDay: number;
  mayTime: string; // AST (Makkah Time UTC+3)
  mayAlt: number;
  julyDay: number;
  julyTime: string;
  julyAlt: number;
}

// Calculs réels de haute précision issus des éphémérides astronomiques de Wal-Asr
export const TAAMUD_EPHEMERIS_DATA: TaamudEphemerisRecord[] = [
  { year: 2024, isLeap: true, mayDay: 27, mayTime: '12:17:53', mayAlt: 89.98, julyDay: 15, julyTime: '12:26:44', julyAlt: 89.99 },
  { year: 2025, isLeap: false, mayDay: 27, mayTime: '12:17:51', mayAlt: 89.94, julyDay: 15, julyTime: '12:26:42', julyAlt: 89.97 },
  { year: 2026, isLeap: false, mayDay: 28, mayTime: '12:17:57', mayAlt: 89.93, julyDay: 15, julyTime: '12:26:41', julyAlt: 89.93 },
  { year: 2027, isLeap: false, mayDay: 28, mayTime: '12:17:56', mayAlt: 89.97, julyDay: 16, julyTime: '12:26:46', julyAlt: 89.94 },
  { year: 2028, isLeap: true, mayDay: 27, mayTime: '12:17:55', mayAlt: 89.99, julyDay: 15, julyTime: '12:26:43', julyAlt: 89.98 },
  { year: 2029, isLeap: false, mayDay: 27, mayTime: '12:17:52', mayAlt: 89.95, julyDay: 15, julyTime: '12:26:42', julyAlt: 89.98 },
  { year: 2030, isLeap: false, mayDay: 28, mayTime: '12:17:59', mayAlt: 89.93, julyDay: 15, julyTime: '12:26:42', julyAlt: 89.94 },
  { year: 2031, isLeap: false, mayDay: 28, mayTime: '12:17:58', mayAlt: 89.97, julyDay: 16, julyTime: '12:26:46', julyAlt: 89.93 },
  { year: 2032, isLeap: true, mayDay: 27, mayTime: '12:17:56', mayAlt: 89.99, julyDay: 15, julyTime: '12:26:45', julyAlt: 89.97 },
  { year: 2033, isLeap: false, mayDay: 27, mayTime: '12:17:54', mayAlt: 89.95, julyDay: 15, julyTime: '12:26:44', julyAlt: 89.99 },
  { year: 2034, isLeap: false, mayDay: 28, mayTime: '12:18:00', mayAlt: 89.93, julyDay: 15, julyTime: '12:26:43', julyAlt: 89.95 },
  { year: 2035, isLeap: false, mayDay: 28, mayTime: '12:17:59', mayAlt: 89.97, julyDay: 16, julyTime: '12:26:49', julyAlt: 89.93 },
];

export const TaamudEphemerisHistoryCard: React.FC<TaamudEphemerisHistoryCardProps> = ({
  language = 'fr',
  initialExpanded = false,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const [expanded, setExpanded] = useState<boolean>(initialExpanded);
  const [tableScrollX, setTableScrollX] = useState<number>(0);
  const [tableContainerWidth, setTableContainerWidth] = useState<number>(0);
  const [tableContentWidth, setTableContentWidth] = useState<number>(478);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Haptics.selectionAsync().catch(() => { });
    setExpanded((prev) => !prev);
  };

  const num = (val: string | number) => {
    if (isRTL) return toArabicDigits(val);
    return String(val);
  };

  const formatEventDate = (day: number, monthId: 'may' | 'july', timeStr: string) => {
    const timeFormatted = isRTL ? toArabicDigits(timeStr) : timeStr;
    if (language === 'ar') {
      const monthStr = monthId === 'may' ? 'مايو' : 'يوليو';
      return `${toArabicDigits(day)} ${monthStr} (${timeFormatted})`;
    }
    if (language === 'en') {
      const monthStr = monthId === 'may' ? 'May' : 'July';
      return `${monthStr} ${day} (${timeFormatted})`;
    }
    const monthStr = monthId === 'may' ? 'mai' : 'juil.';
    return `${day} ${monthStr} à ${timeStr.replace(':', 'h').replace(':', 'm')}s`;
  };

  return (
    <View style={styles.container}>
      {/* ── CTA BOUTON GOLD BORDER (Style officiel Wal-Asr) ── */}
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
            name="calendar-clock"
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
              ? 'حسابات التعامد الفلكية (٢٠٢٤–٢٠٣٥)'
              : language === 'en'
                ? 'Astronomical Zenith Ephemeris (2024–2035)'
                : 'Éphémérides & calculs du Ta’āmud (2024–2035)'}
          </Text>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={isDark ? theme.gold : '#f2e7d2'}
          />
        </TouchableOpacity>
      </GoldBorderCard>

      {/* ── CONTENU DÉPLIABLE DYNAMIQUE ── */}
      {expanded && (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={styles.cardOuter}
          contentStyle={styles.cardContent}
        >
          {/* Header Row */}
          <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.title, { color: theme.textSecondary }]}>
              {language === 'ar'
                ? 'الحسابات الفلكية الدقيقة لتعامد الشمس على الكعبة المشرفة (٢٠٢٤–٢٠٣٥)'
                : language === 'en'
                  ? 'EXACT ASTRONOMICAL TA’ĀMUD EPHEMERIS (2024–2035)'
                  : 'ÉPHÉMÉRIDES ASTRONOMIQUES DU TA’ĀMUD (2024–2035)'}
            </Text>
          </View>

          {/* Bandeau d'avertissement scientifique */}
          <View style={[styles.noticeBanner, { borderColor: theme.line, backgroundColor: isDark ? 'rgba(207,174,104,0.08)' : 'rgba(15,77,68,0.06)' }]}>
            <MaterialCommunityIcons name="information-outline" size={16} color={theme.gold} style={{ marginTop: 1 }} />
            <Text style={[styles.noticeText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? 'هذه التواريخ والأوقات ليست متطابقة تماماً كل عام! بل تختلف بمقدار يوم واحد وبضع عشرات من الثواني تبعاً للسنة.'
                : language === 'en'
                  ? 'These dates and times are not strictly identical every year! They vary by one day and a few dozen seconds depending on the year.'
                  : 'Ces dates et heures ne sont pas strictement identiques tous les ans ! Elles varient d’un jour et de quelques dizaines de secondes selon les années.'}
            </Text>
          </View>

          {/* ── 1. POURQUOI VARIENT-ELLES D'UNE ANNÉE À L'AUTRE ? ── */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? '١. لماذا تختلف من سنة إلى أخرى؟'
                : language === 'en'
                  ? '1. Why do they vary from year to year?'
                  : '1. Pourquoi varient-elles d’une année à l’autre ?'}
            </Text>

            <Text style={[styles.paragraphText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? 'يحدث تعامد الشمس على الكعبة المشرفة عندما يتقاطع الميل الشمسي (δ) تماماً مع خط العرض الجغرافي للكعبة (+٢١° ٢٥\' ٢١" شمالاً) في لحظة الزوال الشمسي الحقيقي (العبور الزوالي بمكة).'
                : language === 'en'
                  ? 'The phenomenon of Ta’āmud occurs when the Sun’s declination (δ) precisely crosses the geographical latitude of the Holy Kaaba (+21° 25\' 21" N) at the exact moment of true solar noon (meridian transit).'
                  : 'Le phénomène du Ta’āmud (تعامد الشمس على الكعبة المشرفة) se produit quand la déclinaison du Soleil (δ☉) croise exactement la latitude géographique de la Ste Kaaba (+21° 25\' 21" N) au moment précis de son midi solaire vrai (transit méridien).'}
            </Text>

            <Text style={[styles.subHeading, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? 'تتفاوت هذه المحاذاة بسبب حقيقتين فيزيائيتين وفلكيتين:'
                : language === 'en'
                  ? 'This concordance varies due to two astrophysical realities:'
                  : 'Cette concordance varie en raison de deux réalités astrophysiques :'}
            </Text>

            {/* Facteur 1 : Année bissextile */}
            <View style={[styles.bulletItem, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.bulletDot, { backgroundColor: theme.emerald }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bulletTitle, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'السنة الكبيسة والسنة المدارية الحقيقية (٣٦٥٫٢٤٢٢ يوماً) :'
                    : language === 'en'
                      ? 'Leap years & the true tropical year (365.2422 days):'
                      : 'L’année bissextile et l’année tropique réelle (365,2422 jours) :'}
                </Text>
                <Text style={[styles.bulletBody, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'تستغرق الأرض حوالي ٣٦٥ يوماً و٥ ساعات و٤٨ دقيقة و٤٥ ثانية لإتمام دورتها حول الشمس. هذا الإزاحة بربع يوم سنوياً (التي يعوضها ٢٩ فبراير كل ٤ سنوات) تزحزح موعد الزينيث:\n• في مايو: يتراوح بين ٢٧ مايو و٢٨ مايو.\n• في يوليو: يتراوح بين ١٥ يوليو و١٦ يوليو.'
                    : language === 'en'
                      ? 'The Earth takes approx. 365 days 5 hours 48 minutes and 45 seconds to complete its orbit. This annual quarter-day shift (compensated by Feb 29 every 4 years) slides the exact zenith date:\n• In May: perfect zenith oscillates between May 27 and May 28.\n• In July: it oscillates between July 15 and July 16.'
                      : 'La Terre met environ 365 jours 5 heures 48 minutes et 45 secondes pour boucler son orbite. Ce décalage d’environ un quart de jour par an (compensé par le 29 février tous les 4 ans) fait glisser la date du zénith absolu :\n• En mai : le zénith parfait oscille entre le 27 mai et le 28 mai.\n• En juillet : il oscille entre le 15 juillet et le 16 juillet.'}
                </Text>
              </View>
            </View>

            {/* Facteur 2 : Équation du temps */}
            <View style={[styles.bulletItem, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.bulletDot, { backgroundColor: theme.gold }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bulletTitle, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'معادلة الوقت (EOT) :'
                    : language === 'en'
                      ? 'The Equation of Time (EOT):'
                      : 'L’Équation du Temps (EOT) :'}
                </Text>
                <Text style={[styles.bulletBody, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'تغيرات السرعة المدارية للأرض وميل محورها يسببان تذبذب توقيت الزوال بمكة:\n• في مايو: يقع العبور نحو ١٢:١٧:٥٠ ~ ١٢:١٨:٠٠ (توقيت مكة).\n• في يوليو: يقع العبور نحو ١٢:٢٦:٤٠ ~ ١٢:٢٧:٠٠ (توقيت مكة).'
                    : language === 'en'
                      ? 'Earth’s orbital velocity and axial tilt cause true solar noon in Makkah to oscillate:\n• In May: transit occurs around 12:17:50 ~ 12:18:00 AST.\n• In July: transit occurs around 12:26:40 ~ 12:27:00 AST.'
                      : 'La vitesse orbitale de la Terre et l’inclinaison de son axe font osciller l’heure du midi solaire vrai à La Mecque :\n• En mai, le transit a lieu vers 12h17m50s ~ 12h18m00s (heure de La Mecque).\n• En juillet, il a lieu vers 12h26m40s ~ 12h27m00s.'}
                </Text>
              </View>
            </View>
          </View>

          {/* ── 2. DONNÉES ASTRONOMIQUES CALCULÉES 2024–2035 ── */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? '٢. بيانات فلكية محسوبة لـ ١٢ سنة (٢٠٢٤–٢٠٣٥)'
                : language === 'en'
                  ? '2. Astronomical Data Calculated for 12 Years (2024–2035)'
                  : '2. Données astronomiques calculées sur 12 ans (2024–2035)'}
            </Text>

            <Text style={[styles.tableCaption, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? 'الحسابات الفعلية للنقطة الأعلى فوق الكعبة المشرفة (توقيت مكة المكرمة AST):'
                : language === 'en'
                  ? 'Actual culmination calculations above the Holy Kaaba (Makkah Time AST):'
                  : 'Voici les calculs réels du point culminant au-dessus de la Ste Kaaba (Heure de La Mecque AST) :'}
            </Text>

            {/* Tableau Scrollable Horizontal */}
            <View
              style={[styles.tableContainer, { borderColor: theme.line }]}
              onLayout={(e) => {
                setTableContainerWidth(e.nativeEvent.layout.width);
              }}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={(e) => {
                  setTableScrollX(e.nativeEvent.contentOffset.x);
                }}
                onContentSizeChange={(w) => {
                  setTableContentWidth(w);
                }}
              >
                <View style={{ minWidth: 478 }}>
                  {/* Table Header */}
                  <View
                    style={[
                      styles.tableHeaderRow,
                      {
                        backgroundColor: isDark ? 'rgba(0,121,142,0.22)' : 'rgba(15,77,68,0.10)',
                        borderBottomColor: isDark ? 'rgba(207,174,104,0.30)' : 'rgba(15,77,68,0.20)',
                      },
                    ]}
                  >
                    <Text style={[styles.colHeader, { width: 78, textAlign: 'center', color: isDark ? theme.gold : '#0F4D44' }]}>
                      {language === 'ar' ? 'السنة' : language === 'en' ? 'Year' : 'Année'}
                    </Text>
                    <Text style={[styles.colHeader, { width: 132, textAlign: 'center', color: isDark ? theme.gold : '#0F4D44' }]}>
                      {language === 'ar' ? 'حدث مايو' : language === 'en' ? 'May Event' : 'Événement Mai'}
                    </Text>
                    <Text style={[styles.colHeader, { width: 68, textAlign: 'center', color: isDark ? theme.gold : '#0F4D44' }]}>
                      {language === 'ar' ? 'السمت' : language === 'en' ? 'Zenith' : 'Alt. Zénith'}
                    </Text>
                    <Text style={[styles.colHeader, { width: 132, textAlign: 'center', color: isDark ? theme.gold : '#0F4D44' }]}>
                      {language === 'ar' ? 'حدث يوليو' : language === 'en' ? 'July Event' : 'Événement Juillet'}
                    </Text>
                    <Text style={[styles.colHeader, { width: 68, textAlign: 'center', color: isDark ? theme.gold : '#0F4D44' }]}>
                      {language === 'ar' ? 'السمت' : language === 'en' ? 'Zenith' : 'Alt. Zénith'}
                    </Text>
                  </View>

                  {/* Table Rows */}
                  {TAAMUD_EPHEMERIS_DATA.map((row, idx) => {
                    const isEven = idx % 2 === 0;
                    const rowBg = isEven
                      ? isDark ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.02)'
                      : isDark ? 'rgba(207,174,104,0.04)' : 'rgba(15,77,68,0.04)';

                    return (
                      <View
                        key={row.year}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: rowBg,
                            borderBottomColor: idx === TAAMUD_EPHEMERIS_DATA.length - 1 ? 'transparent' : theme.line,
                          },
                        ]}
                      >
                        {/* Année & Badge bissextile */}
                        <View style={[styles.cellCol, { width: 78, alignItems: 'center' }]}>
                          <Text style={[styles.cellTextYear, { color: theme.textPrimary }]}>
                            {num(row.year)}
                          </Text>
                          {row.isLeap && (
                            <View style={[styles.leapBadge, { backgroundColor: isDark ? 'rgba(207,174,104,0.18)' : 'rgba(177,131,54,0.16)' }]}>
                              <Text style={[styles.leapBadgeText, { color: isDark ? theme.gold : '#8A5700' }]}>
                                {language === 'ar' ? 'كبيسة' : language === 'en' ? 'leap' : 'bissextile'}
                              </Text>
                            </View>
                          )}
                        </View>

                        {/* Mai */}
                        <View style={[styles.cellCol, { width: 132, alignItems: 'center' }]}>
                          <Text style={[styles.cellTextDate, { color: theme.emerald }]}>
                            {formatEventDate(row.mayDay, 'may', row.mayTime)}
                          </Text>
                        </View>

                        {/* Alt Mai */}
                        <View style={[styles.cellCol, { width: 68, alignItems: 'center' }]}>
                          <Text style={[styles.cellTextAlt, { color: theme.textPrimary }]}>
                            {num(row.mayAlt.toFixed(2))}°
                          </Text>
                        </View>

                        {/* Juillet */}
                        <View style={[styles.cellCol, { width: 132, alignItems: 'center' }]}>
                          <Text style={[styles.cellTextDate, { color: theme.emerald }]}>
                            {formatEventDate(row.julyDay, 'july', row.julyTime)}
                          </Text>
                        </View>

                        {/* Alt Juillet */}
                        <View style={[styles.cellCol, { width: 68, alignItems: 'center' }]}>
                          <Text style={[styles.cellTextAlt, { color: theme.textPrimary }]}>
                            {num(row.julyAlt.toFixed(2))}°
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Barre indicatrice de défilement horizontal (Scrollbar élégante Or Wal-Asr) */}
              {tableContentWidth > tableContainerWidth && tableContainerWidth > 0 && (() => {
                const maxScroll = Math.max(1, tableContentWidth - tableContainerWidth);
                const thumbWidth = Math.max(36, (tableContainerWidth / tableContentWidth) * tableContainerWidth);
                const maxThumbTranslate = Math.max(0, tableContainerWidth - thumbWidth);
                const thumbTranslate = Math.min(maxThumbTranslate, Math.max(0, (tableScrollX / maxScroll) * maxThumbTranslate));
                return (
                  <View style={[styles.scrollTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', borderTopColor: theme.line }]}>
                    <View
                      style={[
                        styles.scrollThumb,
                        {
                          backgroundColor: theme.gold,
                          width: thumbWidth,
                          transform: [{ translateX: thumbTranslate }],
                        },
                      ]}
                    />
                  </View>
                );
              })()}
            </View>
          </View>

          {/* ── 3. POURQUOI CITE-T-ON ALORS 28 MAI À 12H18 & 16 JUILLET À 12H27 ? ── */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? '٣. لماذا يُذكر دائماً «٢٨ مايو عند ١٢:١٨» و«١٦ يوليو عند ١٢:٢٧»؟'
                : language === 'en'
                  ? '3. Why are "May 28 at 12:18" and "July 16 at 12:27" cited?'
                  : '3. Pourquoi cite-t-on alors « 28 mai à 12h18 » et « 16 juillet à 12h27 » ?'}
            </Text>

            <View style={[styles.bulletItem, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.bulletDot, { backgroundColor: theme.emerald }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bulletTitle, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'المعيار المعتمد والتبسيط التثقيفي :'
                    : language === 'en'
                      ? 'Canonical convention & popular reference:'
                      : 'Convention canonique et vulgarisation :'}
                </Text>
                <Text style={[styles.bulletBody, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'هذه هي المواعيد المرجعية المتوسطة التي تنشرها المراصد الفلكية رسمياً (لا سيما مدينة الملك عبدالعزيز للعلوم والتقنية KACST وجمعية الفلك بجدة).'
                    : language === 'en'
                      ? 'These are the standard average reference dates published by astronomical observatories (notably KACST in Riyadh and the Jeddah Astronomy Society).'
                      : 'Ce sont les dates moyennes de référence traditionnellement publiées par les observatoires astronomiques (notamment le KACST à Riyad et la Société Astronomique de Djeddah).'}
                </Text>
              </View>
            </View>

            <View style={[styles.bulletItem, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.bulletDot, { backgroundColor: theme.gold }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bulletTitle, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'الدقة الميدانية العملية :'
                    : language === 'en'
                      ? 'Practical ground precision:'
                      : 'Précision pratique sur le terrain :'}
                </Text>
                <Text style={[styles.bulletBody, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? 'بالنسبة لراصد يقف على الأرض ويرصد ظل شاخص رأسي بالعين المجردة، فإن الفارق في اتجاه القبلة بين ٢٧ و٢٨ مايو (أو بين ١٥ و١٦ يوليو، وبفارق ± دقيقة أو دقيقتين) يقل عن ٠٫٠٥ درجة قوسية، وهو فارق لا يمكن للعين البشرية ملاحظته مطلقاً. وبالتالي فإن اتجاه الظل يحدد القبلة بدقة متناهية في كلا اليومين.'
                    : language === 'en'
                      ? 'For an observer tracking the shadow of a vertical gnomon with the naked eye, the Qibla bearing discrepancy between May 27–28 or July 15–16 (or within ± 1–2 minutes) is less than 0.05° of arc, imperceptible to the naked eye. Shadow alignment remains completely valid and accurate on both dates.'
                      : 'Pour un observateur au sol traçant l’ombre d’un piquet vertical à l’œil nu, l’écart de direction de la Qibla entre le 27 et le 28 mai (ou entre le 15 et le 16 juillet, et à ± 1 ou 2 minutes près) est inférieur à 0,05° d’arc, ce qui est rigoureusement indécelable à l’œil nu. L’alignement de l’ombre reste donc parfaitement valable et précis les deux jours.'}
                </Text>
              </View>
            </View>
          </View>

          {/* Bouton Replier au bas de la carte */}
          <TouchableOpacity
            style={[styles.collapseBtn, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={toggleExpand}
            activeOpacity={0.7}
          >
            <Feather name="chevron-up" size={14} color={theme.textMuted} />
            <Text style={[styles.collapseBtnText, { color: theme.textMuted }]}>
              {language === 'ar' ? 'طي التفاصيل' : language === 'en' ? 'Collapse' : 'Replier'}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 0,
  },
  ctaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  ctaBtnText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.2,
    marginHorizontal: 8,
  },
  cardOuter: {
    width: '100%',
    marginTop: 6,
    overflow: 'hidden',
  },
  cardContent: {
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    lineHeight: 17,
  },
  sectionBlock: {
    gap: 6,
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  paragraphText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 17,
  },
  subHeading: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    marginTop: 2,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 4,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  bulletTitle: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    lineHeight: 16,
  },
  bulletBody: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16,
    marginTop: 2,
  },
  tableCaption: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    lineHeight: 15,
  },
  tableContainer: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 4,
  },
  scrollTrack: {
    height: 4,
    width: '100%',
    borderTopWidth: 0.5,
  },
  scrollThumb: {
    height: 4,
    borderRadius: 2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
  },
  colHeader: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  cellCol: {
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  cellTextYear: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  leapBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 1,
  },
  leapBadgeText: {
    fontSize: 8.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cellTextDate: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  cellTextAlt: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  collapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    marginTop: 6,
  },
  collapseBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
  },
});
