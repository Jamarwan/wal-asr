import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoldBorderCard } from './GoldBorderCard';
import { useTheme } from '../theme/ThemeContext';
import { getDynamicTaamudExplanation } from '../lib/taamudService';
import { formatQuranReference } from '../lib/i18n/translations';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  (UIManager as any).setLayoutAnimationEnabledExperimental
) {
  (UIManager as any).setLayoutAnimationEnabledExperimental(true);
}

interface QuranSpaceTimeCorrelationCardProps {
  language?: 'fr' | 'en' | 'ar';
}

export const QuranSpaceTimeCorrelationCard: React.FC<QuranSpaceTimeCorrelationCardProps> = ({
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setExpanded((prev) => !prev);
  };

  const iconBg = isDark ? 'rgba(207, 174, 104, 0.12)' : 'rgba(31, 95, 74, 0.1)';
  const iconColor = isDark ? theme.gold : theme.emerald;
  const verseBoxBg = theme.emeraldTint;
  const verseBoxBorder = theme.line;
  const verseArabicColor = theme.textPrimary;
  const titleColor = theme.textPrimary;
  const bodyColor = theme.textSecondary;
  const goldAccent = theme.gold;

  const dynamicTaamudDesc = useMemo(
    () => getDynamicTaamudExplanation(new Date(), language),
    [language]
  );

  return (
    <View style={styles.container}>
      {/* ── CTA BOUTON GOLD BORDER (Style officiel Wal-Asr) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={12}
        angle="horizontal"
        innerBackgroundColor={isDark ? theme.card : theme.cardAlt}
      >
        <TouchableOpacity
          style={[styles.ctaBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          <Ionicons name="planet-outline" size={16} color={goldAccent} />
          <Text
            style={[
              styles.ctaBtnText,
              {
                color: isDark ? '#F2E7D2' : titleColor,
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
            numberOfLines={1}
          >
            {language === 'en'
              ? 'QURANIC COSMOLOGY · SPACE & TIME'
              : language === 'ar'
              ? 'المحور الكوني والشرعي · الزمان والمكان'
              : 'COSMOLOGIE CORANIQUE · ESPACE & TEMPS'}
          </Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={goldAccent}
          />
        </TouchableOpacity>
      </GoldBorderCard>

      {/* ── CONTENU DÉPLIABLE DYNAMIQUE ── */}
      {expanded && (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          style={styles.cardOuter}
          contentStyle={styles.aboutSectionCard}
        >
          {/* ── EN-TÊTE PRINCIPAL (CRÈME WAL-ASR STRICT) ── */}
          <Text style={[styles.aboutSectionHeader, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
            {language === 'en'
              ? 'QURANIC COSMOLOGY · SPACE & TIME'
              : language === 'ar'
              ? 'المحور الكوني والشرعي · الزمان والمكان'
              : 'COSMOLOGIE CORANIQUE · ESPACE & TEMPS'}
          </Text>

      {/* ── INTRODUCTION GÉNÉRALE ── */}
      <View style={styles.introContainer}>
        <Text style={[styles.introLead, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'في القرآن الكريم، يعد الارتباط بين الاتجاه (المكان / القبلة) والوقت (الصلوات والدورات والأجرام الفلكية) من أعمق التوافقات الكونية والشرعية.'
            : language === 'en'
            ? 'In the Holy Quran, the correlation between direction (space / Qibla) and time (hours, celestial cycles) is one of the most profound cosmological and theological correspondences.'
            : 'Dans le Saint Coran, la corrélation entre la direction (l’espace / la Qibla) et le temps (les heures, les cycles, les astres) est l’une des correspondances cosmologiques et théologiques les plus fascinantes.'}
        </Text>
        <Text style={[styles.introSub, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'فالقرآن لا يفصل المكان عن الزمان: نفس الأجرام السماوية وظواهر الظلال هي التي تعين وقت الصلاة والوجهة التي يُتجه إليها.'
            : language === 'en'
            ? 'The Quran never separates space from time: the exact same celestial bodies and shadow dynamics indicate both the prayer hour and the sacred direction to face.'
            : 'Le Coran ne sépare jamais l’espace du temps : ce sont les mêmes corps célestes et les mêmes phénomènes d’ombre qui indiquent à la fois l’heure de la prière et la direction vers laquelle se prosterner.'}
        </Text>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 1. L’OMBRE ET LE SOLEIL ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="sunny-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '١. الظل والشمس : قياس الزمان ودلالة الاتجاه'
              : language === 'en'
              ? '1. Shadow and Sun: Measuring Time to Reveal Direction'
              : '1. L’Ombre et le Soleil : La mesure du temps qui révèle la direction'}
          </Text>
        </View>

        {/* Verset 25:45-46 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ أَلَمْ تَرَ إِلَىٰ رَبِّكَ كَيْفَ مَدَّ الظِّلَّ وَلَوْ شَاءَ لَجَعَلَهُ سَاكِنًا ثُمَّ جَعَلْنَا الشَّمْسَ عَلَيْهِ دَلِيلًا ۞ ثُمَّ قَبَضْنَاهُ إِلَيْنَا قَبْضًا يَسِيرًا ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« Have you not considered your Lord - how He extends the shadow? And if He willed, He could have made it stationary. Then We made the sun for it an indicator (its guide); then We hold it in Our hand for a gentle grasping. »'
                : '« N’as-tu pas vu comment ton Seigneur étend l’ombre ? S’Il avait voulu, certes, Il l’aurait faite immobile. Puis Nous lui fîmes du soleil son indice, puis Nous la saisissons [pour la ramener] vers Nous avec facilité. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة الفرقان ${formatQuranReference(25, '45-46', true)})` : '(Sourate Al-Furqān 25:45-46)'}
          </Text>
        </View>

        {/* Explication et sous-points */}
        <View style={styles.bulletList}>
          <Text style={[styles.correlationLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'الارتباط الكوني والشرعي :' : language === 'en' ? 'The Correlation:' : 'La corrélation :'}
          </Text>
          <Text style={[styles.bulletBody, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'الظل هو الجسر المطلق بين الزمان والاتجاه :'
              : language === 'en'
              ? 'Shadow is the absolute bridge between time and direction:'
              : 'L’ombre est le pont absolu entre le temps et la direction :'}
          </Text>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'بالنسبة للوقت : ' : language === 'en' ? 'For time: ' : 'Pour le temps : '}
              </Text>
              {language === 'ar'
                ? 'طول الظل يحدد دخول وقت الظهر (بداية الزيادة بعد الزوال) والعصر حسب المذهب الفقهي: مِثْل طول الشاخص عند الجمهور (الشافعي والمالكي والحنبلي) أو مِثْلَيْه عند الحنفية، مضافاً لفيء الزوال.'
                : language === 'en'
                ? 'the shadow length determines the entry of Dhuhr (beginning of elongation) and ’Asr according to calculation method: 1× object length in Standard method (Shafi\'i, Maliki, Hanbali) or 2× in Hanafi school, added to noon shadow.'
                : 'la longueur de l’ombre détermine l’entrée des prières de Dhuhr (quand l’ombre commence à s’allonger après le zénith) et de ’Asr selon la méthode de calcul : 1 fois la taille de l’objet en méthode standard (Chaféite, Mâlikite, Hanbalite) ou 2 fois pour l’école Hanafite, ajoutée à l’ombre du midi.'}
            </Text>
          </View>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'بالنسبة للقبلة : ' : language === 'en' ? 'For direction (Qibla): ' : 'Pour la direction (Qibla) : '}
              </Text>
              {language === 'ar'
                ? 'محور الظل عند الزوال الشمسي يعين بدقة تامة خط الشمال-الجنوب الجغرافي.'
                : language === 'en'
                ? 'the solar noon shadow axis indicates true geographical North-South.'
                : 'l’axe de l’ombre à midi solaire indique l’axe Nord-Sud exact.'}
            </Text>
          </View>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar'
                  ? 'الظاهرة الفلكية للقبلة (التعامد) : '
                  : language === 'en'
                  ? 'Astronomical Qibla Phenomenon (Ta’āmud): '
                  : 'Le phénomène astronomique de la Qibla (Ta’āmud) : '}
              </Text>
              {dynamicTaamudDesc}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 2. LA FUSION DE L’ESPACE ET DU TEMPS (AL-MASHRIQ & AL-MAGHRIB) ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="compass-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٢. وحدة المكان والزمان : المشرق والمغرب'
              : language === 'en'
              ? '2. The Fusion of Space and Time: Al-Mashriq and Al-Maghrib'
              : '2. La fusion de l’espace et du temps : Al-Mashriq et Al-Maghrib'}
          </Text>
        </View>

        <Text style={[styles.contextNotice, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'في سياق نزول آيات تحويل القبلة (سورة البقرة) :'
            : language === 'en'
            ? 'In the direct context of the Qibla redirection revelation (Surah Al-Baqarah):'
            : 'Dans le contexte même de la révélation sur le changement de la Qibla (Sourate Al-Baqarah) :'}
        </Text>

        {/* Verset 2:115 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ وَلِلَّهِ الْمَشْرِقُ وَالْمَغْرِبُ ۚ فَأَيْنَمَا تُوَلُّوا فَثَمَّ وَجْهُ اللَّهِ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« And to Allah belongs the East and the West. So wherever you [might] turn, there is the Face of Allah. »'
                : '« A Allah seul appartiennent l’Est et l’Ouest. Où que vous vous tourniez, la Face (direction) d’Allah est donc là, car Allah a la grâce immense; Il est Omniscient. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة البقرة ${formatQuranReference(2, 115, true)})` : '(Sourate Al-Baqarah 2:115)'}
          </Text>
        </View>

        <Text style={[styles.contextNotice, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'ثم بعد بضع آيات، لتثبيت القبلة الدائمة الخالدة :'
            : language === 'en'
            ? 'Then, a few verses later, establishing the permanent Qibla:'
            : 'Puis, quelques versets plus loin, pour fixer la Qibla définitive :'}
        </Text>

        {/* Verset 2:144 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ قَدْ نَرَىٰ تَقَلُّبَ وَجْهِكَ فِي السَّمَاءِ ۖ فَلَنُوَلِّيَنَّكَ قِبْلَةً تَرْضَاهَا ۚ فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« We have certainly seen the turning of your face toward the heaven, and We will surely turn you to a qiblah with which you will be pleased. So turn your face toward al-Masjid al-Haram. »'
                : '« Certes nous te voyons tourner le visage en tous sens dans le ciel. Nous te faisons donc orienter vers une direction qui te plaît. Tourne donc ton visage vers la Mosquée sacrée. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة البقرة ${formatQuranReference(2, 144, true)})` : '(Sourate Al-Baqarah 2:144)'}
          </Text>
        </View>

        {/* Explication linguistique et céleste */}
        <View style={styles.bulletList}>
          <Text style={[styles.correlationLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'الارتباط اللغوي والفلكي :' : language === 'en' ? 'The Linguistic and Celestial Correlation:' : 'La corrélation linguistique et céleste :'}
          </Text>
          <Text style={[styles.bulletBody, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'في لسان القرآن الكريم، لكلمتي المشرق والمغرب طبيعة مزدوجة لا تنفصم :'
              : language === 'en'
              ? 'In Quranic Arabic, Al-Mashriq and Al-Maghrib share an inseparable dual nature:'
              : 'En arabe coranique, Al-Mashriq et Al-Maghrib ont une double nature indissociable :'}
          </Text>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'هما أوقات زمنية : الشروق (الفجر وطلوع الشمس) والغروب (المغرب ومغيب الشفق).'
                : language === 'en'
                ? 'They are temporal moments: dawn/sunrise (Shurūq) and twilight/sunset (Ghurūb).'
                : 'Ce sont des temps : l’aube (Shurūq) et le crépuscule (Ghurūb).'}
            </Text>
          </View>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'وهما اتجاهان جغرافيان : الشرق والغرب.'
                : language === 'en'
                ? 'They are spatial directions: East and West.'
                : 'Ce sont des directions spatiales : l’Est et l’Ouest.'}
            </Text>
          </View>

          <Text style={[styles.bulletConcludingText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'لقد كان النبي ﷺ يقلب وجهه في السماء (نحو مسارات الشمس والنجوم وحركتها الزمنية) قبل أن يتنزل عليه الأمر الإلهي بتوجيه الجسد على الأرض شطر الكعبة المشرفة.'
              : language === 'en'
              ? 'The Prophet ﷺ was looking up toward the heavens (watching celestial paths and timekeeping cycles) before receiving the divine command to orient the body on Earth toward the Holy Kaaba.'
              : 'Le Prophète ﷺ levait les yeux au ciel (vers les trajectoires solaires et les mouvements temporels) avant de recevoir l’injonction d’orienter le corps sur terre vers la Ste Kaaba.'}
          </Text>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 3. LES ÉTOILES : HORLOGES DE LA NUIT ET BOUSSOLES DE LA QIBLA ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="star-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٣. النجوم : ساعات الليل وبوصلة القبلة'
              : language === 'en'
              ? '3. The Stars: Clocks of the Night & Compasses for the Qibla'
              : '3. Les Étoiles : Horloges de la nuit et boussoles de la Qibla'}
          </Text>
        </View>

        {/* Verset 16:16 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ وَعَلَامَاتٍ ۚ وَبِالنَّجْمِ هُمْ يَهْتَدُونَ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« And landmarks. And by the stars they are [also] guided. »'
                : '« ainsi que des points de repère. Et au moyen des étoiles [les gens] se guident. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة النحل ${formatQuranReference(16, 16, true)})` : '(Sourate An-Nahl 16:16)'}
          </Text>
        </View>

        {/* Verset 6:97 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ وَهُوَ الَّذِي جَعَلَ لَكُمُ النُّجُومَ لِتَهْتَدُوا بِهَا فِي ظُلُمَاتِ الْبَرِّ وَالْبَحْرِ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« And it is He who has placed for you the stars that you may be guided by them through the darknesses of the land and sea. »'
                : '« Et c’est Lui qui vous a assigné les étoiles, pour que, par elles, vous vous guidiez dans les ténèbres de la terre et de la mer. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة الأنعام ${formatQuranReference(6, 97, true)})` : '(Sourate Al-An’ām 6:97)'}
          </Text>
        </View>

        {/* Explication */}
        <View style={styles.bulletList}>
          <Text style={[styles.correlationLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'الارتباط :' : language === 'en' ? 'The Correlation:' : 'La corrélation :'}
          </Text>
          <Text style={[styles.bulletBody, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'في الصحراء وفي ظلمات الليل، كانت النجوم كالنجم القطبي (الجدي) والمجموعات الفلكية تخدم المؤمنين في أمرين :'
              : language === 'en'
              ? 'In the desert and during nighttime voyages, the Polaris star (Al-Jady) and constellations served believers for two vital purposes:'
              : 'Dans le désert et la nuit, l’étoile polaire (Al-Jady) et les constellations servaient aux croyants :'}
          </Text>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'لمعرفة التوجه المكاني نحو مكة المكرمة (تحديد القبلة بدون بوصلة).'
                : language === 'en'
                ? 'To establish spatial orientation toward Mecca (locating the Qibla without a magnetic compass).'
                : 'À connaître l’orientation spatiale vers La Mecque (déterminer la Qibla sans boussole).'}
            </Text>
          </View>

          <View style={[styles.bulletItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.bulletItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'لتقدير مضي ساعات الليل (وقت قيام الليل، والسحور، والفجر) من خلال رصد مواضع تلك النجوم في القبة السماوية.'
                : language === 'en'
                ? 'To evaluate the progression of the night (the hour for Qiyām al-Layl, Sahur, and Fajr) through star positioning in the sky dome.'
                : 'À évaluer l’avancement de la nuit (l’heure du Qiyām al-Layl, du Suhūr et du Fajr) par la position de ces mêmes étoiles dans la voûte céleste.'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 4. LE « MĪQĀT » ET LE « SHATR » ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="time-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٤. الميقات والشطر : ركنا الصلاة اللذان لا ينفصلان'
              : language === 'en'
              ? '4. “Mīqāt” (Time) and “Shatr” (Direction): The Inseparable Pillars'
              : '4. Le « Mīqāt » (Le Temps) et le « Shatr » (La Direction) : Les deux piliers inséparables de la Prière'}
          </Text>
        </View>

        <Text style={[styles.contextNotice, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'يحدد القرآن الكريم الصلاة كلقاء يتوجب فيه على المؤمن محاذاة إحداثيتين كونيتين وضعهما الله سبحانه وتعالى :'
            : language === 'en'
            ? 'The Quran formulates prayer as an encounter where believers must align with two cosmic coordinates decreed by Allah:'
            : 'Le Coran formule la prière comme une rencontre où le croyant doit s’aligner sur deux coordonnées cosmiques établies par Allah :'}
        </Text>

        {/* 1. Coordonnée temporelle */}
        <View style={styles.subCoordinateBox}>
          <Text style={[styles.subCoordinateLabel, { color: goldAccent }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? '١. الإحداثية الزمنية :' : language === 'en' ? '1. The Temporal Coordinate:' : '1. La coordonnée temporelle :'}
          </Text>
          <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
            <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
              ﴿ إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا ﴾
            </Text>
            {language !== 'ar' && (
              <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
                {language === 'en'
                  ? '« Indeed, prayer has been decreed upon the believers a decree of specified times (fixed in time). »'
                  : '« ... car la Salât demeure, pour les croyants, une prescription, à des temps déterminés. »'}
              </Text>
            )}
            <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
              {language === 'ar' ? `(سورة النساء ${formatQuranReference(4, 103, true)})` : '(Sourate An-Nisā’ 4:103)'}
            </Text>
          </View>
        </View>

        {/* 2. Coordonnée spatiale */}
        <View style={styles.subCoordinateBox}>
          <Text style={[styles.subCoordinateLabel, { color: goldAccent }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? '٢. الإحداثية المكانية :' : language === 'en' ? '2. The Spatial Coordinate:' : '2. La coordonnée spatiale :'}
          </Text>
          <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
            <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
              ﴿ وَحَيْثُ مَا كُنتُمْ فَوَلُّوا وُجُوهَكُمْ شَطْرَهُ ﴾
            </Text>
            {language !== 'ar' && (
              <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
                {language === 'en'
                  ? '« And wherever you [believers] are, turn your faces toward it [the Sacred Mosque]. »'
                  : '« Et où que vous soyez, tournez-y vos visages. »'}
              </Text>
            )}
            <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
              {language === 'ar' ? `(سورة البقرة ${formatQuranReference(2, 144, true)})` : '(Sourate Al-Baqarah 2:144)'}
            </Text>
          </View>
        </View>

        <Text style={[styles.fiqhNote, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'في الفقه الإسلامي المستنبط من القرآن، لا ينفك أحدهما عن الآخر أبداً : فالصلاة المؤداة نحو القبلة الصحيحة ولكن خارج وقتها باطلة، والصلاة المؤداة في وقتها ولكن مع تعمد الانحراف عن القبلة باطلة.'
            : language === 'en'
            ? 'In Islamic jurisprudence (Fiqh), one never works without the other: a prayer offered facing the right Qibla but outside its time is invalid, and a prayer offered at the right time while intentionally diverted from the Qibla is invalid.'
            : 'Dans la jurisprudence coranique (Fiqh), l’une ne va jamais sans l’autre : une prière faite vers la bonne Qibla mais hors de son temps est invalide, et une prière faite au bon moment mais volontairement détournée de la Qibla est invalide.'}
        </Text>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── 5. LE SEIGNEUR DES DEUX LEVANTS ET DES DEUX COUCHANTS ── */}
      <View style={styles.sectionBlock}>
        <View style={[styles.featureHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.aboutFeatureIcon, { backgroundColor: iconBg }]}>
            <Ionicons name="sync-outline" size={18} color={iconColor} />
          </View>
          <Text style={[styles.aboutFeatureTitle, { color: titleColor, flex: 1 }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? '٥. « رب المشرقين ورب المغربين » : دورة الفصول والسمت الزاوي'
              : language === 'en'
              ? '5. “Lord of the Two Easts & Two Wests”: Seasonal Cycles & Azimuth'
              : '5. « Le Seigneur des deux Levants et des deux Couchants » : Le cycle des saisons et l’angle azimutal'}
          </Text>
        </View>

        {/* Verset 55:17 */}
        <View style={[styles.verseBox, { backgroundColor: verseBoxBg, borderColor: verseBoxBorder }]}>
          <Text style={[styles.verseArabic, { color: verseArabicColor }]}>
            ﴿ رَبُّ الْمَشْرِقَيْنِ وَرَبُّ الْمَغْرِبَيْنِ ﴾
          </Text>
          {language !== 'ar' && (
            <Text style={[styles.verseTranslation, { color: theme.textSecondary }]}>
              {language === 'en'
                ? '« [He is] Lord of the two sunrises and Lord of the two sunsets. »'
                : '« Seigneur des deux Levants et Seigneur des deux Couchants. »'}
            </Text>
          )}
          <Text style={[styles.verseRef, { color: goldAccent }, isRTL && { writingDirection: 'rtl' }]}>
            {language === 'ar' ? `(سورة الرحمن ${formatQuranReference(55, 17, true)})` : '(Sourate Ar-Rahmān 55:17)'}
          </Text>
        </View>

        {/* Explication astronomique */}
        <View style={styles.bulletList}>
          <Text style={[styles.correlationLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'الارتباط الفلكي :' : language === 'en' ? 'The Astronomical Correlation:' : 'La corrélation astronomique :'}
          </Text>
          <Text style={[styles.bulletBody, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'الشمس لا تشرق ولا تغرب أبداً من نفس النقطة على مدار فصول السنة (بين الانقلاب الشتوي والانقلاب الصيفي).'
              : language === 'en'
              ? 'The Sun never rises or sets at the exact same horizon point across the seasons (between winter and summer solstices).'
              : 'Le soleil ne se lève et ne se couche jamais au même point selon l’époque de l’année (solstice d’hiver et solstice d’été).'}
          </Text>
          <Text style={[styles.bulletConcludingText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'تبين هذه الآية أن اتجاه الشمس في الأفق يتغير باستمرار مع مرور الزمن (الأشهر والفصول). وقد استند علماء الفلك والميقات المسلمون إلى هذه الفروق في الزوايا الشمسية لوضع الجداول الرياضية المثلثية الدقيقة التي تربط التوقيت المحلي بالزاوية الهندسية الصريحة للكعبة المشرفة.'
              : language === 'en'
              ? 'This verse shows that the Sun’s horizon direction shifts continuously through time (months and seasons). Early Muslim astronomers (’Ilm al-Mīqāt and ’Ilm al-Falak) leveraged these Quranic angular variations to establish trigonometric tables tying local time to the exact angle of the Holy Kaaba.'
              : 'Ce verset montre que la direction du soleil à l’horizon change continuellement au fil du temps (les mois et les saisons). Les premiers astronomes musulmans (’Ilm al-Mīqāt et ’Ilm al-Falak) ont utilisé ces variations d’angles solaires décrites dans le Coran pour établir les tables trigonométriques reliant l’heure locale à l’angle exact de la Ste Kaaba.'}
          </Text>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

      {/* ── EN RÉSUMÉ ── */}
      <View style={[styles.summaryBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)', borderColor: theme.line }]}>
        <View style={[styles.summaryHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="sparkles" size={16} color={goldAccent} />
          <Text style={[styles.summaryTitle, { color: goldAccent }]}>
            {language === 'ar' ? 'خلاصة وبيان' : language === 'en' ? 'Summary' : 'En résumé'}
          </Text>
        </View>
        <Text style={[styles.summaryLead, { color: titleColor }, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'يعلمنا القرآن أن خلق الأجرام والظلال والسموات يخضع لحساب كوني دقيق :'
            : language === 'en'
            ? 'The Quran teaches that the creation of celestial bodies, shadows, and the heavens follows a flawless divine calculation:'
            : 'Le Coran enseigne que la création des astres, des ombres et du ciel obéit à un calcul parfait :'}
        </Text>
        <View style={styles.summaryList}>
          <View style={[styles.summaryItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.summaryItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'الشمس وظلها : ' : language === 'en' ? 'The Sun and its shadow: ' : 'Le Soleil et son ombre '}
              </Text>
              {language === 'ar'
                ? 'يقيسان الزمان نهاراً ويرسمان محور القبلة.'
                : language === 'en'
                ? 'measure daytime and define the Qibla bearing.'
                : 'mesurent le temps pendant le jour et donnent l’axe de la direction (Qibla).'}
            </Text>
          </View>
          <View style={[styles.summaryItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.summaryItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'النجوم : ' : language === 'en' ? 'The Stars: ' : 'Les Étoiles '}
              </Text>
              {language === 'ar'
                ? 'تضبط ساعات الليل وترشد المسافر في طريقه نحو مكة.'
                : language === 'en'
                ? 'rhythm the hours of the night and chart the path to Mecca.'
                : 'rythment les heures de la nuit et tracent la route vers La Mecque.'}
            </Text>
          </View>
          <View style={[styles.summaryItemRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.bulletDot, { color: goldAccent }]}>•</Text>
            <Text style={[styles.summaryItemText, { color: bodyColor }, isRTL && { textAlign: 'right' }]}>
              <Text style={{ fontFamily: 'Outfit_700Bold', color: titleColor }}>
                {language === 'ar' ? 'المكان (القبلة) والزمان (الميقات) : ' : language === 'en' ? 'Space (Qibla) and Time (Mīqāt): ' : 'L’espace (la Qibla) et le temps (le Mīqāt) '}
              </Text>
              {language === 'ar'
                ? 'يتحدان خمس مرات كل يوم في كل صلاة يؤديها المسلم.'
                : language === 'en'
                ? 'unite 5 times a day in every single prayer.'
                : 's’unissent 5 fois par jour dans chaque prière.'}
            </Text>
          </View>
        </View>
      </View>
          {/* Bouton pour replier */}
          <TouchableOpacity
            onPress={toggleExpand}
            style={[styles.collapseBottomBtn, { borderTopColor: theme.line }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.collapseBottomText, { color: isDark ? goldAccent : theme.emerald }]}>
              {language === 'ar'
                ? '▲ طي المحور الكوني والشرعي'
                : language === 'en'
                ? '▲ Collapse Quranic Cosmology'
                : '▲ Réduire la cosmologie coranique'}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      )}
    </View>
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
  contextNotice: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    fontStyle: 'italic',
    lineHeight: 16.5,
  },
  subCoordinateBox: {
    gap: 4,
    marginTop: 2,
  },
  subCoordinateLabel: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.3,
  },
  fiqhNote: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 17,
    marginTop: 4,
    fontStyle: 'italic',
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
  bulletBody: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16.5,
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
  bulletConcludingText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 17,
    marginTop: 4,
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
  container: {
    width: '100%',
    marginTop: 10,
  },
  ctaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  ctaBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.6,
    flex: 1,
    marginHorizontal: 8,
  },
  cardOuter: {
    width: '100%',
    marginTop: 6,
  },
  collapseBottomBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 8,
    borderTopWidth: 1,
  },
  collapseBottomText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
  },
});
