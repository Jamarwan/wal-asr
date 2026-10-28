import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoldBorderCard } from './GoldBorderCard';
import { useTheme } from '../theme/ThemeContext';
import { formatQuranReference } from '../lib/i18n/translations';

interface KaabaUniversalCalendarCardProps {
  language?: 'fr' | 'en' | 'ar';
  style?: any;
}

export const KaabaUniversalCalendarCard: React.FC<KaabaUniversalCalendarCardProps> = ({
  language = 'fr',
  style,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  const iconBg = isDark ? 'rgba(207, 174, 104, 0.12)' : 'rgba(31, 95, 74, 0.1)';
  const iconColor = isDark ? theme.gold : theme.emerald;
  const verseBoxBg = theme.emeraldTint;
  const verseBoxBorder = theme.line;
  const verseArabicColor = theme.textPrimary;
  const titleColor = theme.textPrimary;
  const bodyColor = theme.textSecondary;
  const goldAccent = theme.gold;

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={18}
      angle="diagonal"
      innerBackgroundColor={theme.card}
      contentStyle={styles.aboutSectionCard}
      style={[{ marginTop: 18, marginBottom: 28 }, style]}
    >
      {/* ── EN-TÊTE PRINCIPAL ── */}
      <Text style={[styles.aboutSectionHeader, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
        {language === 'en'
          ? 'THE HOLY KAABA · UNIVERSAL HIJRI CALENDAR REFERENCE'
          : language === 'ar'
          ? 'الكعبة المشرفة · المرجع العالمي للتقويم الهجري'
          : 'LA STE KAABA · POINT DE RÉFÉRENCE DU CALENDRIER UNIVERSEL'}
      </Text>

      {/* ── INTRODUCTION GÉNÉRALE ── */}
      <View style={styles.introContainer}>
        <Text style={[styles.introLead, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'تُبيّن نصوص القرآن الكريم أن الكعبة المشرفة (مكة المكرمة / أم القرى) هي نقطة المرجع المركزية والعالمية للتقويم الهجري لكافة بقاع الأرض، من خلال منظومة متكاملة من الآيات.'
            : language === 'en'
            ? 'The Holy Quran establishes that the Holy Kaaba (Makkah / Umm al-Qura) serves as the central, universal reference point for the Hijri calendar worldwide, through a convergent framework of divine verses.'
            : 'La Ste Kaaba (La Mecque / Oumm al-Qourâ) constitue le point de référence central et universel pour l’orientation temporelle (le calendrier hégirien) de toutes les localisations sur Terre, tel qu’établi par un faisceau convergent de versets coraniques.'}
        </Text>
        <Text style={[styles.introSub, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'ورغم أن القرآن الكريم لا يستعمل المصطلح المعاصر "خط الزوال الصفري"، إلا أنه يقرر أصولاً تشريعية وكونية تربط ربطاً وثيقاً بين حساب الشهور القمرية وحرم مكة المكرمة.'
            : language === 'en'
            ? 'While the Holy Quran does not employ the modern term "prime meridian", it establishes theological, spatial, and temporal foundations that inextricably unite lunar calendar reckoning with the sanctuary of Makkah.'
            : 'Bien que le St Coran n’utilise pas le terme moderne de « méridien zéro », il établit des principes théologiques, spatiaux et temporels qui lient indissociablement la mesure du temps lunaire au sanctuaire de La Mecque.'}
        </Text>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 1. LA STE KAABA : PILIER RÉGULATEUR UNIVERSEL ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="cube-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '١. الكعبة المشرفة : قيام وركيزة جامعة للناس زماناً ومكاناً'
              : language === 'en'
              ? '1. The Holy Kaaba: Universal Regulating Pillar for Humanity'
              : '1. La Ste Kaaba désignée comme pilier régulateur universel'}
          </Text>
        </View>

        {/* Verset 5:97 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ جَعَلَ اللَّهُ الْكَعْبَةَ الْبَيْتَ الْحَرَامَ قِيَامًا لِّلنَّاسِ وَالشَّهْرَ الْحَرَامَ وَالْهَدْيَ وَالْقَلَائِدَ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« Allah has made the Holy Kaaba, the Sacred House, an establishment (qiyāman) for the people, and [likewise] the sacred month, the sacrificial offering, and the garlands... »'
                : '« Allah a institué la Ste Kaaba, la Maison sacrée, comme un lieu de rassemblement pour les gens. (Il a institué) le mois sacré, l’offrande (d’animaux,) et les guirlandes... »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة المائدة ${formatQuranReference(5, 97, true)})` : '(Sourate Al-Mā’idah 5:97)'}
          </Text>
        </View>

        {/* Verset 3:96 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ إِنَّ أَوَّلَ بَيْتٍ وُضِعَ لِلنَّاسِ لَلَّذِي بِبَكَّةَ مُبَارَكًا وَهُدًى لِّلْعَالَمِينَ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« Indeed, the first House [of worship] established for mankind was that at Bakkah (Makkah) - blessed and a guidance for the worlds. »'
                : '« La première Maison qui ait été édifiée pour les gens, c’est bien celle de Bakka (la Mecque) bénie et une bonne direction pour l’univers. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة آل عمران ${formatQuranReference(3, 96, true)})` : '(Sourate Āli ’Imrān 3:96)'}
          </Text>
        </View>

        {/* Argument déductif */}
        <View style={styles.bulletList}>
          <Text style={[styles.correlationLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'الاستنباط الشرعي والكوني :' : language === 'en' ? 'Deductive Insight:' : 'L’argument déductif :'}
          </Text>
          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? '«قياماً للناس» : ' : language === 'en' ? '“Qiyāman lin-nās”: ' : '« Qiyāman lin-nās » : '}
              </Text>
              {language === 'ar'
                ? 'يدل على ما تقوم به مصالح الناس وتستقيم به أمور دينهم ودنياهم لكافة البشرية بلا تفريق.'
                : language === 'en'
                ? 'designates that which sustains and harmonizes religious and temporal affairs for all of humanity.'
                : 'désigne ce par quoi les affaires spirituelles, temporelles et communautaires de tous les êtres humains trouvent leur consistance et leur ordre.'}
            </Text>
          </View>
          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'اقتران الكعبة المشرفة بالشهر الحرام : ' : language === 'en' ? 'Holy Kaaba coupled with the Sacred Month: ' : 'Couplage Ste Kaaba / Mois Sacré : '}
              </Text>
              {language === 'ar'
                ? 'قرن الله الكعبة المشرفة (المكان) بالشهر الحرام (الزمان) في آية واحدة، تأكيداً على أن الكعبة المشرفة مرجع للانتظام الزماني كما هي مركز للتوجه المكاني.'
                : language === 'en'
                ? 'Allah united the Holy Kaaba (space) and the Sacred Month (time) in the same verse, confirming the Holy Kaaba as the anchor of temporal order.'
                : 'le verset associe dans une même proposition la Ste Kaaba (le lieu) et le Mois Sacré (le temps), confirmant la Ste Kaaba comme pivot régulateur du calendrier divin.'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 2. LA MECQUE : « MÈRE DES CITÉS » (OUMM AL-QURÂ) ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="globe-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٢. مكة المكرمة « أم القرى » : قطب ومركز ما حولها'
              : language === 'en'
              ? '2. Makkah as the "Mother of Cities" (Umm al-Qura)'
              : '2. La Mecque qualifiée de « Mère des Cités » (Oumm al-Qurā)'}
          </Text>
        </View>

        {/* Verset 6:92 & 42:7 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ وَلِتُنذِرَ أُمَّ الْقُرَىٰ وَمَنْ حَوْلَهَا ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« ... that you may warn the Mother of Cities [Makkah] and those around it. »'
                : '« ... afin que tu avertisses la Mère des Cités (la Mecque) et les gens tout autour. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar'
              ? `(سورة الأنعام ${formatQuranReference(6, 92, true)} والشورى ${formatQuranReference(42, 7, true)})`
              : '(Sourate Al-An’ām 6:92 & Ach-Chūrā 42:7)'}
          </Text>
        </View>

        <View style={styles.bulletList}>
          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'دلالة «الأم» في لسان العرب : ' : language === 'en' ? 'Significance of "Umm" (Mother): ' : 'Désignation matricielle (« Oumm ») : '}
              </Text>
              {language === 'ar'
                ? 'الأم هي الأصل والمرجع والمركز الذي يتبعه ما سواه ويؤول إليه.'
                : language === 'en'
                ? 'signifies the origin, matrix, and primary anchor to which everything peripheral returns.'
                : 'en langue arabe, « Oumm » désigne la matrice, la racine originelle et le point d’attache central auquel tous les éléments périphériques se rattachent.'}
            </Text>
          </View>
          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? '«ومن حولها» : ' : language === 'en' ? '"Those around it": ' : '« Tout ce qui gravite autour d’elle » : '}
              </Text>
              {language === 'ar'
                ? 'يشمل الأرض بأسرها؛ فإذا كانت مكة أم القرى ومركزها، فهي النقطة المرجعية الأولى لمزامنة سائر بقاع المعمورة.'
                : language === 'en'
                ? 'encompasses the entire globe; as the mother city, Makkah serves as the primary reference meridian to synchronize all surrounding lands.'
                : 'englobe la planète entière ; La Mecque étant la métropole matricielle, elle est le repère d’origine naturel pour synchroniser les cités réparties sur le globe.'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 3. LES CROISSANTS LUNAIRES ET LE HAJJ ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="moon-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٣. الأهلة والمواقيت : الارتباط الجوهري بالحج ومكة'
              : language === 'en'
              ? '3. Structural Link: Lunar Crescents and the Hajj'
              : '3. Le lien structurel entre les croissants et le Hajj'}
          </Text>
        </View>

        {/* Verset 2:189 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ يَسْأَلُونَكَ عَنِ الْأَهِلَّةِ ۖ قُلْ هِيَ مَوَاقِيتُ لِلنَّاسِ وَالْحَجِّ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« They ask you about the new moons. Say: "They are measurements of time for the people and for Hajj." »'
                : '« Ils t’interrogent sur les nouvelles lunes - Dis: “Elles servent aux gens pour compter le temps, et aussi pour le hajj [pèlerinage]”. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة البقرة ${formatQuranReference(2, 189, true)})` : '(Sourate Al-Baqarah 2:189)'}
          </Text>
        </View>

        {/* Verset 9:36 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ إِنَّ عِدَّةَ الشُّهُورِ عِندَ اللَّهِ اثْنَا عَشَرَ شَهْرًا فِي كِتَابِ اللَّهِ يَوْمَ خَلَقَ السَّمَاوَاتِ وَالْأَرْضَ مِنْهَا أَرْبَعَةٌ حُرُمٌ ۚ ذَٰلِكَ الدِّينُ الْقَيِّمُ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« Indeed, the number of months with Allah is twelve [lunar] months in the register of Allah [from] the day He created the heavens and the earth; of these, four are sacred. That is the correct religion... »'
                : '« Le nombre de mois, auprès d’Allah, est de douze [mois], dans la prescription d’Allah, le jour où Il créa les cieux et la terre. Quatre d’eux sont sacrés: telle est la religion droite... »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة التوبة ${formatQuranReference(9, 36, true)})` : '(Sourate At-Tawbah 9:36)'}
          </Text>
        </View>

        <View style={styles.bulletList}>
          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'خصوصية الحج وعرفة : ' : language === 'en' ? 'Unicity of Hajj and Arafah: ' : 'Unicité d’Arafat et du Hajj : '}
              </Text>
              {language === 'ar'
                ? 'الحج ويوم عرفة (٩ ذو الحجة) شعيرة لا تقبل التعدد ولا تتجزأ على بقاع الأرض، بل هي مرتبطة حصرياً بأفق مكة. فإذا كان توقيت هذا الشهر موحداً للعالم بمكة، فإن دورة شهور العام الـ ١٢ تتبع ذات المرجع.'
                : language === 'en'
                ? 'the Hajj and the Day of Arafah (9th Dhul-Hijjah) can occur on only one single day on Earth, anchored to Makkah. If the pilgrimage month is globally bound to Makkah, the entire 12-month cycle naturally follows this same axis.'
                : 'le Hajj et le Jour d’Arafat (9 Dhou al-Hijja) ont lieu un jour unique sur Terre, déterminé par la lune de La Mecque. Si le mois du pèlerinage est synchronisé mondialement sur La Mecque, les 12 mois de l’année suivent cette même trame.'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 4. ANALOGIE ESPACE / TEMPS : LA QIBLA UNIVERSELLE ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="navigate-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٤. قياس الزمان على المكان : القبلة الجامعة حيثما كنتم'
              : language === 'en'
              ? '4. Space & Time Analogy: The Universal Qibla'
              : '4. L’analogie Espace / Temps : La Qibla universelle'}
          </Text>
        </View>

        {/* Verset 2:149-150 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ وَمِنْ حَيْثُ خَرَجْتَ فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ ۚ وَحَيْثُ مَا كُنتُمْ فَوَلُّوا وُجُوهَكُمْ شَطْرَهُ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« And from wherever you go out [for prayer], turn your face toward al-Masjid al-Haram. And wherever you [believers] may be, turn your faces toward it... »'
                : '« Et d’où que tu sortes, tourne ton visage vers la Mosquée sacrée. Et où que vous soyez, tournez-y vos visages... »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة البقرة ${formatQuranReference(2, '149-150', true)})` : '(Sourate Al-Baqarah 2:149-150)'}
          </Text>
        </View>

        <View style={styles.bulletList}>
          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'القياس الشرعي بين التوجهين : ' : language === 'en' ? 'The Spatial / Temporal Analogy: ' : 'L’analogie théologique (Qiyās) : '}
              </Text>
              {language === 'ar'
                ? 'كما وحّد الله وجهة المكان لكافة المسلمين حول الأرض نحو الكعبة المشرفة (حيثما كنتم)، فإن توحيد الميقات الزماني والتقويمي حول ذات المركز يحقق الوحدة الجامعة ويدرأ التفرق والتناقض.'
                : language === 'en'
                ? 'just as Allah unified spatial orientation for all believers towards the Holy Kaaba (wherever you may be), unifying temporal reckoning around that same axis fulfills collective harmony.'
                : 'de même qu’Allah a unifié l’orientation spatiale de tous les croyants vers la Ste Kaaba (où que vous soyez), faire de ce même pôle le référentiel calendaire commun préserve l’unité temporelle de la communauté.'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── EN RÉSUMÉ / SYNTHÈSE OUMM AL-QOURÂ ── */}
      <View
        style={[
          styles.summaryBox,
          {
            backgroundColor: isDark ? 'rgba(207, 174, 104, 0.08)' : 'rgba(70, 160, 129, 0.08)',
            borderColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(70, 160, 129, 0.25)',
          },
        ]}
      >
        <View style={[styles.summaryHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="sparkles" size={14} color={goldAccent} />
          <Text style={[styles.summaryTitle, { color: goldAccent }]}>
            {language === 'ar'
              ? 'خلاصة وتطبيق معاصر : تقويم أم القرى'
              : language === 'en'
              ? 'SUMMARY & APPLICATION: UMM AL-QURA CALENDAR'
              : 'EN RÉSUMÉ · APPLICATION CONTEMPORAINE (OUMM AL-QOURÂ)'}
          </Text>
        </View>

        <Text style={[styles.summaryLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'تتجسد هذه المنظومة في المعيار الفلكي والشرعي المعتمد لتقويم أم القرى (KACST) :'
            : language === 'en'
            ? 'This Quranic foundation materializes in the official astronomical Umm al-Qura standard (KACST):'
            : 'Ces principes coraniques se matérialisent dans le standard astronomique officiel d’Oumm al-Qura (KACST) :'}
        </Text>

        <View style={styles.summaryList}>
          <View style={[styles.summaryItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.summaryItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'إحداثيات الكعبة المشرفة : ' : language === 'en' ? 'Geodetic Holy Kaaba Datum: ' : 'Coordonnées de la Ste Kaaba : '}
              </Text>
              {language === 'ar'
                ? '(٢١° ٢٥\' ٢١" شمالاً، ٣٩° ٤٩\' ٣٤" شرقاً) تشكل خط المرجع المعتمد عالمياً للحساب.'
                : language === 'en'
                ? '(21°25\'21" N, 39°49\'34" E) serve as the global meridian of computation.'
                : '(21°25\'21" N, 39°49\'34" E) comme méridien de calcul mondial.'}
            </Text>
          </View>
          <View style={[styles.summaryItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.summaryItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'معيارا الدخول الفلكي : ' : language === 'en' ? 'Astronomical Dual Criteria: ' : 'Critères au coucher du soleil à La Mecque : '}
              </Text>
              {language === 'ar'
                ? 'حدوث الاقتران المركزي قبل غروب الشمس بمكة، وغروب القمر بعدها بأفق مكة.'
                : language === 'en'
                ? 'Geocentric conjunction before sunset in Makkah, and moonset after sunset on Makkah horizon.'
                : 'conjonction avant le coucher du soleil et lune couchée après le soleil à l’horizon mecquois.'}
            </Text>
          </View>
          <View style={[styles.summaryItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.summaryItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'اتحاد المطالع المكي : ' : language === 'en' ? 'Universal Matla’ (Unity of Horizons): ' : 'Unité des horizons (Ittihād al-Matāli’) '}
              </Text>
              {language === 'ar'
                ? 'يجعل من مكة المكرمة محوراً جامعاً لوحدة المسلمين حول العالم في عباداتهم وتاريخهم.'
                : language === 'en'
                ? 'establishes Makkah as the unifying temporal axis for the worldwide Ummah.'
                : 'faisant de La Mecque le pivot de synchronisation mondial pour tous les musulmans.'}
            </Text>
          </View>
        </View>
      </View>
    </GoldBorderCard>
  );
};

const styles = StyleSheet.create({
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
    fontFamily: 'Outfit_600SemiBold',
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
  aboutFeatureTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  bulletList: {
    gap: 6,
    marginTop: 2,
  },
  correlationLead: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  bulletItemRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    paddingLeft: 4,
  },
  bulletDot: {
    fontSize: 14,
    lineHeight: 17,
    fontWeight: 'bold',
  },
  bulletItemText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 17,
  },
  verseBox: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginVertical: 4,
    gap: 4,
  },
  verseArabic: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 15,
    lineHeight: 27,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  verseTranslation: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    lineHeight: 18,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 2,
  },
  verseRef: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 2,
    letterSpacing: 0.3,
  },
  summaryBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    marginTop: 4,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  summaryLead: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    lineHeight: 17,
  },
  summaryList: {
    gap: 6,
  },
  summaryItemRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    paddingLeft: 2,
  },
  summaryItemText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16.5,
  },
});
