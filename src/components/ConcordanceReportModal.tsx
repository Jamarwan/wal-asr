import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

export interface ConcordanceReportModalProps {
  visible: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  date: Date;
  cityName: string;
  language?: SupportedLanguage;
  methodKey: string;
  methodDisplay: string;
  fajrAngle: number;
  ishaAngle: number;
  ishaInterval: number;
  isHanafi: boolean;
  dhuhrBufferMin: number;
  prayerTimes: {
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
  };
  astroTimes: {
    riseHM: string;
    riseHMS: string;
    setHM: string;
    setHMS: string;
    transitHM: string;
    transitHMS: string;
    dawn18HM: string;
    dawn18HMS: string;
    dusk18HM: string;
    dusk18HMS: string;
    methodDawnHM: string;
    methodDawnHMS: string;
    methodDuskHM: string;
    methodDuskHMS: string;
  };
}

export const ConcordanceReportModal: React.FC<ConcordanceReportModalProps> = ({
  visible,
  onClose,
  lat,
  lon,
  date,
  cityName,
  language = 'fr',
  methodDisplay,
  fajrAngle,
  ishaAngle,
  ishaInterval,
  isHanafi,
  dhuhrBufferMin,
  prayerTimes,
  astroTimes,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const isAr = language === 'ar';
  const isEn = language === 'en';
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [showTextPreview, setShowTextPreview] = useState(false);

  const num = (val: string | number) => (isRTL ? toArabicDigits(val) : String(val));

  const dateFormatted = useMemo(() => {
    return date.toLocaleDateString(
      language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR',
      { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
    );
  }, [date, language]);

  const latStr = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? (isRTL ? 'شمالاً' : 'N') : (isRTL ? 'جنوباً' : 'S')}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? (isRTL ? 'شرقاً' : 'E') : (isRTL ? 'غرباً' : language === 'en' ? 'W' : 'O')}`;

  // ── 1. RAPPORT TEXTUEL OFFICIEL (ZÉRO EMOJI, PRÉSENTATION INSTITUTIONNELLE) ──
  const fullReportText = useMemo(() => {
    if (language === 'ar') {
      return [
        '────────────────────────────────',
        'والعصر · تقرير التوافق الفلكي والشرعي',
        'قسم الحسابات الفلكية والتقويم الشرعي',
        '────────────────────────────────',
        '',
        'الموقع والتقويم',
        '────────────────────────────────',
        `المدينة  : ${cityName} (${latStr}، ${lonStr})`,
        `التاريخ   : ${dateFormatted}`,
        '',
        'الإعدادات الشرعية النشطة',
        '────────────────────────────────',
        `طريقة الحساب : ${methodDisplay}`,
        `زاوية الفجر   : -${num(fajrAngle)}° (الفجر الصادق / البياض المعترض)`,
        `زاوية العشاء : ${ishaInterval > 0 ? `فاصل زمني ${num(ishaInterval)} دقيقة بعد المغرب` : `-${num(ishaAngle)}° (مغيب الشفق الأحمر)`}`,
        `مذهب العصر   : ${isHanafi ? 'المذهب الحنفي (ظل مثلين)' : 'جمهور الفقهاء (مالك، الشافعي، أحمد) - ظل مثل واحد'}`,
        `احتياط الظهر : +${num(dhuhrBufferMin)} دقيقة بعد الاستواء الفلكي`,
        '',
        'البيان العلمي والفقهي المفصل لكل وقت',
        '────────────────────────────────',
        '',
        '١. الفجر (الفجر الفلكي مقابل الفجر الشرعي)',
        `• الفلكي الفيزيائي (-١٨٫٠°) : ${num(astroTimes.dawn18HM)} (${num(astroTimes.dawn18HMS)})`,
        '  يشير إلى الفجر الفلكي التام عند زاوية -١٨٫٠° تحت الأفق، وهو أول',
        '  استشعار للضوء في طبقات الجو العليا وفق معايير NASA وIAU.',
        `• الصلاة الشرعية : ${num(prayerTimes.fajr)}`,
        fajrAngle === 18
          ? '  تعتمد الطريقة زاوية -١٨٫٠° للفجر الصادق (البياض المعترض المنبثق في الأفق)،' +
            `  وهو ما يسجل فلكياً ${num(astroTimes.dawn18HMS)}، محققاً تطابقاً تاماً.`
          : `  تعتمد الطريقة زاوية -${num(fajrAngle)}° للفجر الصادق. وتبلغ الشمس هذه الزاوية` +
            `  عند ${num(astroTimes.methodDawnHMS)}، ما يحدد دخول الصلاة شرعاً.`,
        '',
        '٢. الشروق (طلوع الشمس وانتهاء وقت الفجر)',
        `• الفلكي الفيزيائي (٠٫٠°) : ${num(astroTimes.riseHM)} (${num(astroTimes.riseHMS)})`,
        '  أول ظهور لطرف القرص الشمسي فوق الأفق الشرقي.',
        `• الضابط الشرعي : ${num(prayerTimes.sunrise)}`,
        '  خروج وقت الفجر التام عند أول بزوغ للحافة. ويضمن جبر الثواني',
        '  التحقق من خروج الوقت واجتناب الصلاة وقت الطلوع المنهي عنه.',
        '',
        '٣. الظهر (الاستواء الفلكي والزوال الشرعي)',
        `• الاستواء الفلكي : ${num(astroTimes.transitHM)} (${num(astroTimes.transitHMS)})`,
        '  بلوغ مركز الشمس كبد السماء والعبور الدقيق لخط الزوال المحلي.',
        `• صلاة الظهر : ${num(prayerTimes.dhuhr)}`,
        '  نهى النبي ﷺ بإجماع الأئمة الأربعة عن الصلاة حال الاستواء التام',
        '  (وقت النهي). ولا يدخل الظهر إلا بالزوال الحقيقي وميل الشمس نحو الغرب.',
        `  تضيف الطريقة هامش أمان قدره +${num(dhuhrBufferMin)} دقيقة بعد الاستواء مع جبر الكسر.`,
        '',
        '٤. العصر (مقياس ظل الشاخص)',
        `• الضابط الفلكي : ${isHanafi ? 'طول ظل الشاخص مساوٍ لمثلين' : 'طول ظل الشاخص مساوٍ لمثل واحد'}`,
        `• صلاة العصر : ${num(prayerTimes.asr)}`,
        isHanafi
          ? '  عملاً بمذهب الإمام أبي حنيفة رحمه الله، يدخل وقت العصر إذا صار' +
            '  ظل كل شيء مثليه بعد فيء الزوال.'
          : '  عملاً بمذهب جمهور الفقهاء (المالكية والشافعية والحنابلة)، يدخل الوقت' +
            '  إذا صار ظل كل شيء مثله بعد فيء الزوال.',
        '',
        '٥. المغرب (غروب الشمس وصحة الإفطار)',
        `• الفلكي الفيزيائي (٠٫٠°) : ${num(astroTimes.setHM)} (${num(astroTimes.setHMS)})`,
        '  غياب الحافة العليا للقرص الشمسي تحت الأفق الغربي.',
        `• صلاة المغرب : ${num(prayerTimes.maghrib)}`,
        '  صحة الإفطار وجواز الصلاة مشروطان بالإجماع بزوال كامل جرم القرص',
        '  تحت الأفق يقيناً. وجبر الثواني احتياط شرعي لمنع الفطر قبل أوانه.',
        '',
        '٦. العشاء (الشفق الفلكي مقابل الشفق الشرعي)',
        `• الفلكي الفيزيائي (-١٨٫٠°) : ${num(astroTimes.dusk18HM)} (${num(astroTimes.dusk18HMS)})`,
        '  الظلام الحالك واختفاء أي أثر لضوء الشمس في الغلاف الجوي.',
        `• صلاة العشاء : ${num(prayerTimes.isha)}`,
        ishaInterval > 0
          ? `  تطبق الطريقة قاعدة الفاصل الزمني المحدد بـ ${num(ishaInterval)} دقيقة بعد المغرب.`
          : ishaAngle === 18
          ? '  تعتمد الطريقة زاوية -١٨٫٠° لمغيب الشفق الأبيض، متطابقة مع الشفق الفلكي.'
          : `  تعتمد الطريقة زاوية -${num(ishaAngle)}° لمغيب الشفق الأحمر (الشفق الشرعي عند الجمهور).`,
        '',
        'جدول التوافق الحي',
        '────────────────────────────────',
        'الوقت       الفلكي        الشرعي (الصلاة)    الضابط والقاعدة',
        `الفجر       ${num(astroTimes.dawn18HM)} (-١٨°) ${num(prayerTimes.fajr)}              زاوية الطريقة (-${num(fajrAngle)}°)`,
        `الشروق      ${num(astroTimes.riseHM)}         ${num(prayerTimes.sunrise)}              انتهاء وقت الفجر يقيناً`,
        `الظهر       ${num(astroTimes.transitHM)}      ${num(prayerTimes.dhuhr)}              الزوال الشرعي (+${num(dhuhrBufferMin)} دقيقة)`,
        `العصر       ${isHanafi ? 'ظل مثلين' : 'ظل مثل واحد'}   ${num(prayerTimes.asr)}              ${isHanafi ? 'المذهب الحنفي' : 'جمهور الفقهاء'}`,
        `المغرب      ${num(astroTimes.setHM)}         ${num(prayerTimes.maghrib)}              مغيب كامل القرص (الإفطار)`,
        `العشاء      ${num(astroTimes.dusk18HM)} (-١٨°) ${num(prayerTimes.isha)}              ${ishaInterval > 0 ? `فاصل ${num(ishaInterval)} دقيقة` : `زاوية -${num(ishaAngle)}°`}`,
        '',
        '────────────────────────────────',
        'تطبيق والعصر · الحسابات الفلكية والأحكام الشرعية المعتمدة',
        '────────────────────────────────',
      ].join('\n');
    }

    if (language === 'en') {
      return [
        '────────────────────────────────',
        'WAL-ASR · ASTRONOMICAL & FIQH CONCORDANCE REPORT',
        'Institute for Ephemeris & Canonical Calculations',
        '────────────────────────────────',
        '',
        'LOCATION & CALENDAR',
        '────────────────────────────────',
        `City : ${cityName} (${latStr}, ${lonStr})`,
        `Date : ${dateFormatted}`,
        '',
        'ACTIVE LITURGICAL SETTINGS',
        '────────────────────────────────',
        `Calculation Method : ${methodDisplay}`,
        `Fajr Angle         : -${num(fajrAngle)}° (True Dawn / Al-Fajr As-Sadiq)`,
        `Isha Rule          : ${ishaInterval > 0 ? `${num(ishaInterval)}m interval after Maghrib` : `-${num(ishaAngle)}° (Red Twilight Disappearance)`}`,
        `Asr Madhab         : ${isHanafi ? 'Hanafi (2x shadow)' : 'Majority (Shafi, Maliki, Hanbali) - 1x shadow'}`,
        `Dhuhr Buffer       : +${num(dhuhrBufferMin)} min after astronomical transit`,
        '',
        'SCIENTIFIC & JURISPRUDENTIAL EXPLANATIONS',
        '────────────────────────────────',
        '',
        '1. FAJR (ASTRONOMICAL DAWN vs LITURGICAL DAWN)',
        `• Raw Astrophysics (-18.0°): ${num(astroTimes.dawn18HM)} (${num(astroTimes.dawn18HMS)})`,
        '  Universal astronomical dawn marks the earliest photon scattering',
        '  in the upper atmosphere according to NASA and IAU standards.',
        `• Fajr Prayer (Fiqh): ${num(prayerTimes.fajr)}`,
        fajrAngle === 18
          ? '  The method applies -18.0° for true dawn (Al-Fajr As-Sadiq / البياض المعترض),' +
            `  yielding an exact match with the calculated ${num(astroTimes.dawn18HMS)}.`
          : `  The method applies -${num(fajrAngle)}° for true dawn, reached at ${num(astroTimes.methodDawnHMS)},` +
            `  while universal astronomical dawn (-18°) occurs at ${num(astroTimes.dawn18HM)}.`,
        '',
        '2. CHOUROUQ (SUNRISE & CONCLUSION OF FAJR)',
        `• Raw Astrophysics (0.0°): ${num(astroTimes.riseHM)} (${num(astroTimes.riseHMS)})`,
        '  Geometric emergence of the upper limb of the solar disk.',
        `• Prayer Time: ${num(prayerTimes.sunrise)}`,
        '  Strict conclusion of the legal window for Fajr. Rounding ensures',
        '  certainty and avoids praying during the prohibited sunrise window.',
        '',
        '3. DHUHR (SOLAR ZENITH & CANONICAL ZAWAL)',
        `• Solar Meridian Transit: ${num(astroTimes.transitHM)} (${num(astroTimes.transitHMS)})`,
        '  Exact passage of the solar center across the local meridian.',
        `• Dhuhr Prayer (Fiqh): ${num(prayerTimes.dhuhr)}`,
        '  Prayer is strictly prohibited at exact zenith (Waqt an-Nahi).',
        '  Dhuhr begins exclusively upon ZAWAL (solar westward decline).',
        `  A safety buffer of +${num(dhuhrBufferMin)} min is added after transit, rounded up.`,
        '',
        '4. ASR (GNOMON SHADOW LENGTH)',
        `• Gnomonic Rule: ${isHanafi ? 'Shadow length = 2x object height' : 'Shadow length = 1x object height'}`,
        `• Asr Prayer (Fiqh): ${num(prayerTimes.asr)}`,
        isHanafi
          ? '  In accordance with the Hanafi school (Abu Hanifa), Asr begins when' +
            "  an object's shadow equals twice its height after noon shadow."
          : '  In accordance with the majority of jurists (Maliki, Shafi, Hanbali), Asr' +
            "  begins when an object's shadow equals its height after noon shadow.",
        '',
        '5. MAGHRIB (SUNSET & FAST-BREAKING)',
        `• Raw Astrophysics (0.0°): ${num(astroTimes.setHM)} (${num(astroTimes.setHMS)})`,
        '  Disappearance of the solar disk below the western horizon.',
        `• Maghrib Prayer (Fiqh): ${num(prayerTimes.maghrib)}`,
        '  Valid fast-breaking (Iftar) requires the complete, unquestioned',
        '  immersion of the entire solar disk below the horizon.',
        '',
        '6. ISHA (ASTRONOMICAL TWILIGHT vs RED DUSK)',
        `• Raw Astrophysics (-18.0°): ${num(astroTimes.dusk18HM)} (${num(astroTimes.dusk18HMS)})`,
        '  Complete absence of solar photons in the upper atmosphere.',
        `• Isha Prayer (Fiqh): ${num(prayerTimes.isha)}`,
        ishaInterval > 0
          ? `  A fixed interval of ${num(ishaInterval)} min after Maghrib is applied.`
          : ishaAngle === 18
          ? '  Exact match with -18.0° white astronomical twilight.'
          : `  Canonical angle of -${num(ishaAngle)}° for red twilight disappearance (Ash-Shafaq).`,
        '',
        'LIVE CONCORDANCE TABLE',
        '────────────────────────────────',
        'Event       Astronomy     Prayer (Fiqh)   Applied Rule',
        `Fajr        ${num(astroTimes.dawn18HM)} (-18°)  ${num(prayerTimes.fajr)}           Method Angle (-${num(fajrAngle)}°)`,
        `Chourouq    ${num(astroTimes.riseHM)}         ${num(prayerTimes.sunrise)}           Fajr Conclusion Rounding`,
        `Dhuhr       ${num(astroTimes.transitHM)}      ${num(prayerTimes.dhuhr)}           Mandatory Zawal (+${num(dhuhrBufferMin)}m)`,
        `Asr         ${isHanafi ? 'Shadow = 2x' : 'Shadow = 1x'}   ${num(prayerTimes.asr)}           ${isHanafi ? 'Hanafi Madhab' : 'Majority Madhab'}`,
        `Maghrib     ${num(astroTimes.setHM)}         ${num(prayerTimes.maghrib)}           Complete Disk Disappearance`,
        `Isha        ${num(astroTimes.dusk18HM)} (-18°)  ${num(prayerTimes.isha)}           ${ishaInterval > 0 ? `${num(ishaInterval)}m interval` : `Red Twilight (-${num(ishaAngle)}°)`}`,
        '',
        '────────────────────────────────',
        'Wal-Asr — Canonical Astrophysics & Islamic Jurisprudence',
        '────────────────────────────────',
      ].join('\n');
    }

    // Default French
    return [
      '────────────────────────────────',
      'WAL-ASR · RAPPORT D\'HARMONISATION ASTRONOMIQUE & FIQH',
      'Institut d\'Éphémérides et de Calcul Liturgique',
      '────────────────────────────────',
      '',
      'LOCALISATION ET CALENDRIER',
      '────────────────────────────────',
      `Ville : ${cityName} (${latStr}, ${lonStr})`,
      `Date  : ${dateFormatted}`,
      '',
      'PARAMÈTRES LITURGIQUES ACTIFS',
      '────────────────────────────────',
      `Méthode de calcul : ${methodDisplay}`,
      `Angle du Fajr     : -${num(fajrAngle)}° (Aube véritable Al-Fajr As-Sadiq)`,
      `Règle de l'Icha   : ${ishaInterval > 0 ? `Intervalle fixe de ${num(ishaInterval)} min après Maghrib` : `-${num(ishaAngle)}° (Disparition de la lueur rouge)`}`,
      `École de l'Asr    : ${isHanafi ? 'École Hanafi (2x ombre du gnomon)' : 'Majorité Shafi\'i / Maliki / Hanbali (1x ombre)'}`,
      `Marge du Zawal    : +${num(dhuhrBufferMin)} min après le zénith physique`,
      '',
      'EXPLICATIONS SCIENTIFIQUES ET JURIDIQUES DÉTAILLÉES',
      '────────────────────────────────',
      '',
      '1. FAJR (AUBE ASTRONOMIQUE vs AUBE LITURGIQUE)',
      `• Astronomie physique (-18,0°) : ${num(astroTimes.dawn18HM)} (${num(astroTimes.dawn18HMS)})`,
      '  L\'aube astronomique universelle correspond à la première diffusion',
      '  photonique dans la haute atmosphère selon les standards NASA et UAI',
      '  (dépression solaire de -18,0° sous l\'horizon).',
      `• Prière du Fajr (Fiqh) : ${num(prayerTimes.fajr)}`,
      fajrAngle === 18
        ? '  La méthode applique un angle canonique de -18,0° pour l\'aube véritable' +
          `  (Al-Fajr As-Sadiq / البياض المعترض). Le calcul astronomique donne ${num(astroTimes.dawn18HMS)},` +
          `  arrondi à la minute supérieure à ${num(prayerTimes.fajr)}, en concordance parfaite.`
        : `  La méthode applique un angle canonique de -${num(fajrAngle)}° pour l\'aube véritable.` +
          `  Le soleil atteint cette dépression à ${num(astroTimes.methodDawnHMS)}, fixant le Fajr à ${num(prayerTimes.fajr)}.`,
      '',
      '2. CHOUROUQ (LEVER DU SOLEIL & FIN DU FAJR)',
      `• Astronomie physique (0,0°) : ${num(astroTimes.riseHM)} (${num(astroTimes.riseHMS)})`,
      '  Apparition géométrique du bord supérieur du disque solaire à l\'horizon.',
      `• Prière (Fiqh) : ${num(prayerTimes.sunrise)}`,
      '  Fin stricte du temps de validité de la prière de l\'Aube (Fajr). L\'arrondi',
      '  de précaution certifie la clôture du temps et prévient toute prière',
      '  durant l\'intervalle prohibé du lever.',
      '',
      '3. DHOUHR (ZÉNITH SOLAIRE & DÉCLIN DU ZAWAL)',
      `• Zénith astronomique physique : ${num(astroTimes.transitHM)} (${num(astroTimes.transitHMS)})`,
      '  Passage exact du centre du Soleil au méridien local (culminance céleste).',
      `• Prière du Dhouhr (Fiqh) : ${num(prayerTimes.dhuhr)}`,
      '  Selon le consensus des quatre écoles juridiques et les prescriptions',
      '  prophétiques, la prière est prohibée au zénith exact (Waqt an-Nahi).',
      '  Le temps du Dhouhr s\'ouvre impérativement au Zawal (déclin effectif',
      `  vers l'ouest). Une marge de sécurité de +${num(dhuhrBufferMin)} min est ajoutée après`,
      '  le transit, avec arrondi de sécurité.',
      '',
      '4. ASR (LONGUEUR D\'OMBRE DU GNOMON)',
      `• Règle gnomonique : ${isHanafi ? 'Ombre égale à 2 fois la longueur du style' : 'Ombre égale à 1 fois la longueur du style'}`,
      `• Prière de l'Asr (Fiqh) : ${num(prayerTimes.asr)}`,
      isHanafi
        ? '  Conformément à l\'école Hanafi (Abou Hanifa), le temps débute dès que' +
          '  l\'ombre d\'un objet atteint le double de sa taille, déduction faite de l\'ombre méridienne.'
        : '  Conformément à la majorité des juristes (Maliki, Shafi\'i, Hanbali),' +
          '  le temps débute dès que l\'ombre d\'un objet atteint sa taille réelle, déduction faite de l\'ombre méridienne.',
      '',
      '5. MAGHRIB (COUCHER DU SOLEIL & RUPTURE DU JEÛNE)',
      `• Astronomie physique (0,0°) : ${num(astroTimes.setHM)} (${num(astroTimes.setHMS)})`,
      '  Disparition géométrique du sommet du disque solaire sous l\'horizon.',
      `• Prière du Maghrib (Fiqh) : ${num(prayerTimes.maghrib)}`,
      '  La validité de la rupture du jeûne (Iftar) et l\'entrée du temps du',
      '  Maghrib requièrent l\'immersion complète et certaine de l\'intégralité',
      '  du disque sous l\'horizon. Un arrondi de précaution garantit qu\'aucun',
      '  jeûne ne soit rompu avant confirmation absolue du coucher.',
      '',
      '6. ICHA (CRÉPUSCULE ASTRONOMIQUE vs CRÉPUSCULE ROUGE)',
      `• Astronomie physique (-18,0°) : ${num(astroTimes.dusk18HM)} (${num(astroTimes.dusk18HMS)})`,
      '  Disparition totale de toute diffusion photonique dans la haute atmosphère',
      '  (nuit noire absolue).',
      `• Prière de l'Icha (Fiqh) : ${num(prayerTimes.isha)}`,
      ishaInterval > 0
        ? `  La méthode applique un intervalle fixe de ${num(ishaInterval)} min après le Maghrib.`
        : ishaAngle === 18
        ? '  Concordance exacte avec l\'angle astronomique de -18,0° (crépuscule blanc).'
        : `  La méthode retient l'angle canonique de -${num(ishaAngle)}° marquant la disparition` +
          '  de la lueur rouge crépusculaire (Ash-Shafaq al-Ahmar).',
      '',
      'TABLEAU SYNTHÉTIQUE DE CONCORDANCE',
      '────────────────────────────────',
      'Événement   Astronomie    Prière (Fiqh)   Règle appliquée',
      `Fajr        ${num(astroTimes.dawn18HM)} (-18°)  ${num(prayerTimes.fajr)}           Angle canonique MWL (-${num(fajrAngle)}°)`,
      `Chourouq    ${num(astroTimes.riseHM)}         ${num(prayerTimes.sunrise)}           Arrondi fin de validité Fajr`,
      `Dhouhr      ${num(astroTimes.transitHM)}      ${num(prayerTimes.dhuhr)}           Zawal obligatoire (+${num(dhuhrBufferMin)} min)`,
      `Asr         ${isHanafi ? 'Ombre = 2x' : 'Ombre = 1x'}    ${num(prayerTimes.asr)}           ${isHanafi ? 'École Hanafi' : 'Majorité Shafi/Maliki/Hanbali'}`,
      `Maghrib     ${num(astroTimes.setHM)}         ${num(prayerTimes.maghrib)}           Disparition totale du disque`,
      `Icha        ${num(astroTimes.dusk18HM)} (-18°)  ${num(prayerTimes.isha)}           ${ishaInterval > 0 ? `Intervalle ${num(ishaInterval)} min` : `Angle crépuscule rouge (-${num(ishaAngle)}°)`}`,
      '',
      '────────────────────────────────',
      'Wal-Asr — Précision Astrophysique & Jurisprudence Islamique',
      '────────────────────────────────',
    ].join('\n');
  }, [
    language,
    cityName,
    latStr,
    lonStr,
    dateFormatted,
    methodDisplay,
    fajrAngle,
    ishaAngle,
    ishaInterval,
    isHanafi,
    dhuhrBufferMin,
    prayerTimes,
    astroTimes,
  ]);

  // ── 2. MODÈLE HTML POUR L'EXPORT PDF OFFICIEL HAUT DE GAMME ──
  const generatePdfHtml = (): string => {
    const title = isAr
      ? 'تقرير التوافق الفلكي والشرعي'
      : isEn
      ? 'ASTRONOMICAL & FIQH CONCORDANCE REPORT'
      : 'RAPPORT D\'HARMONISATION ASTRONOMIQUE & FIQH';

    const sub = isAr
      ? 'قسم الحسابات الفلكية والتقويم الشرعي · تطبيق والعصر'
      : isEn
      ? 'Institute for Ephemeris & Canonical Calculations · Wal-Asr'
      : 'Institut d\'Éphémérides et de Calcul Liturgique · Application Wal-Asr';

    return `
<!DOCTYPE html>
<html lang="${language}" dir="${isAr ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    @page {
      size: A4;
      margin: 18mm 16mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1F2421;
      background-color: #FFFFFF;
      margin: 0;
      padding: 0;
      font-size: 11pt;
      line-height: 1.5;
    }
    .header {
      border-bottom: 2px solid #0F4D44;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .header-title {
      color: #0F4D44;
      font-size: 18pt;
      font-weight: 800;
      letter-spacing: 0.5px;
      margin: 0 0 4px 0;
    }
    .header-sub {
      color: #8C7335;
      font-size: 10pt;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin: 0;
    }
    .meta-box {
      background-color: #F8F6F0;
      border: 1px solid #D9CEB2;
      border-left: 4px solid #CFAE68;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 20px;
    }
    .meta-row {
      margin: 4px 0;
      font-size: 9.5pt;
    }
    .meta-label {
      font-weight: 700;
      color: #0F4D44;
    }
    h2 {
      color: #0F4D44;
      font-size: 12pt;
      font-weight: 700;
      border-bottom: 1px solid #E5DFD3;
      padding-bottom: 4px;
      margin-top: 20px;
      margin-bottom: 12px;
      letter-spacing: 0.5px;
    }
    .event-card {
      background: #FAFAFA;
      border: 1px solid #E2DCD2;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .event-title {
      font-size: 11pt;
      font-weight: 700;
      color: #0F4D44;
      margin-bottom: 6px;
    }
    .event-row {
      font-size: 9.5pt;
      margin: 4px 0;
    }
    .astro-label {
      color: #00798E;
      font-weight: 700;
    }
    .fiqh-label {
      color: #8C7335;
      font-weight: 700;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 14px;
      margin-bottom: 20px;
      font-size: 9pt;
      page-break-inside: avoid;
    }
    th {
      background-color: #0F4D44;
      color: #F2E7D2;
      padding: 8px 10px;
      font-weight: 700;
      text-align: ${isAr ? 'right' : 'left'};
      border: 1px solid #0F4D44;
    }
    td {
      padding: 7px 10px;
      border: 1px solid #DCD6C9;
    }
    tr:nth-child(even) td {
      background-color: #F8F6F2;
    }
    .footer {
      border-top: 1px solid #CFAE68;
      padding-top: 8px;
      margin-top: 24px;
      text-align: center;
      font-size: 8.5pt;
      color: #666666;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-title">${title}</div>
    <div class="header-sub">${sub}</div>
  </div>

  <div class="meta-box">
    <div class="meta-row"><span class="meta-label">${isAr ? 'المدينة' : isEn ? 'Location' : 'Localisation'} :</span> ${cityName} (${latStr}, ${lonStr}) — ${dateFormatted}</div>
    <div class="meta-row"><span class="meta-label">${isAr ? 'طريقة الحساب' : isEn ? 'Method' : 'Méthode'} :</span> ${methodDisplay}</div>
    <div class="meta-row"><span class="meta-label">${isAr ? 'الضوابط النشطة' : isEn ? 'Parameters' : 'Paramètres'} :</span> Fajr ${num(fajrAngle)}° | Icha ${ishaInterval > 0 ? num(ishaInterval) + ' min' : num(ishaAngle) + '°'} | Asr : ${isHanafi ? 'Hanafi (2x)' : 'Majorité (1x)'} | Zawal : +${num(dhuhrBufferMin)} min</div>
  </div>

  <h2>${isAr ? 'البيان العلمي والفقهي المفصل' : isEn ? 'DETAILED SCIENTIFIC & CANONICAL ANALYSIS' : 'ANALYSE SCIENTIFIQUE & JURIDIQUE DÉTAILLÉE'}</h2>

  <div class="event-card">
    <div class="event-title">1. ${isAr ? 'الفجر' : 'FAJR'} (${num(prayerTimes.fajr)}) — ${isAr ? 'مقابل الفجر الفلكي' : isEn ? 'vs Astronomical Dawn' : 'vs Aube Astronomique'} (${num(astroTimes.dawn18HM)})</div>
    <div class="event-row"><span class="astro-label">${isAr ? 'الفيزياء الفلكية (-١٨°)' : isEn ? 'Astrophysics (-18°)' : 'Astronomie physique (-18°)'} :</span> ${num(astroTimes.dawn18HMS)} (${num(astroTimes.dawn18HM)}). ${isAr ? 'أول استشعار للضوء في الغلاف الجوي (NASA/IAU).' : isEn ? 'First photon scattering in the upper atmosphere.' : 'Première diffusion photonique dans la haute atmosphère.'}</div>
    <div class="event-row"><span class="fiqh-label">${isAr ? 'الضابط الشرعي' : isEn ? 'Canonical Rule' : 'Règle canonique'} :</span> ${fajrAngle === 18 ? (isAr ? 'تطابق تام للفجر الصادق (-١٨°)' : isEn ? 'Exact match for true dawn (-18°)' : 'Concordance exacte à -18° (Al-Fajr As-Sadiq)') : (isAr ? `زاوية الطريقة المعتمدة (${num(fajrAngle)}°)` : isEn ? `Configured method angle (${num(fajrAngle)}°)` : `Angle canonique de la méthode (${num(fajrAngle)}°)`)}.</div>
  </div>

  <div class="event-card">
    <div class="event-title">2. ${isAr ? 'الشروق' : 'CHOUROUQ'} (${num(prayerTimes.sunrise)}) — ${isAr ? 'مقابل الشروق الفلكي' : isEn ? 'vs Astronomical Sunrise' : 'vs Lever Physique'} (${num(astroTimes.riseHM)})</div>
    <div class="event-row"><span class="astro-label">${isAr ? 'الفيزياء الفلكية (٠°)' : isEn ? 'Astrophysics (0°)' : 'Astronomie physique (0°)'} :</span> ${num(astroTimes.riseHMS)} (${num(astroTimes.riseHM)}). ${isAr ? 'ظهور الحافة العليا للقرص الشمسي فوق الأفق.' : isEn ? 'Emergence of upper limb of the solar disk.' : 'Apparition du bord supérieur du disque solaire.'}</div>
    <div class="event-row"><span class="fiqh-label">${isAr ? 'الضابط الشرعي' : isEn ? 'Canonical Rule' : 'Règle canonique'} :</span> ${isAr ? 'انتهاء وقت الفجر يقيناً عند أول بزوغ، مع جبر الثواني للتحوط من وقت النهي.' : isEn ? 'Fajr validity ends at first visible ray; safety rounding prevents forbidden window.' : 'Fin stricte de validité du Fajr au premier rayon; l\'arrondi de précaution prévient le temps prohibé.'}</div>
  </div>

  <div class="event-card">
    <div class="event-title">3. ${isAr ? 'الظهر' : 'DHOUHR'} (${num(prayerTimes.dhuhr)}) — ${isAr ? 'مقابل الاستواء الفلكي' : isEn ? 'vs Solar Zenith' : 'vs Zénith Physique'} (${num(astroTimes.transitHM)})</div>
    <div class="event-row"><span class="astro-label">${isAr ? 'الاستواء الفلكي' : isEn ? 'Meridian Transit' : 'Zénith méridien'} :</span> ${num(astroTimes.transitHMS)} UTC (${num(astroTimes.transitHM)}). ${isAr ? 'عبور مركز الشمس لخط الزوال المحلي.' : isEn ? 'Solar center transit across local meridian.' : 'Culminance céleste exacte du centre du Soleil.'}</div>
    <div class="event-row"><span class="fiqh-label">${isAr ? 'الضابط الشرعي' : isEn ? 'Canonical Rule' : 'Règle canonique'} :</span> ${isAr ? `الصلاة منهي عنها حال الاستواء (وقت النهي). ويبدأ الظهر بعد الزوال (+${num(dhuhrBufferMin)} دقيقة).` : isEn ? `Prayer forbidden at exact zenith (Waqt an-Nahi); begins upon Zawal (+${num(dhuhrBufferMin)}m).` : `Prière strictement interdite au zénith exact (Waqt an-Nahi); début impératif au Zawal (+${num(dhuhrBufferMin)} min).`}</div>
  </div>

  <div class="event-card">
    <div class="event-title">4. ${isAr ? 'العصر' : 'ASR'} (${num(prayerTimes.asr)}) — ${isAr ? 'مقياس ظل الشاخص' : isEn ? 'Gnomonic Shadow Measure' : 'Mesure Gnomonique'}</div>
    <div class="event-row"><span class="astro-label">${isAr ? 'المقياس الفلكي' : isEn ? 'Gnomonic Ratio' : 'Ratio gnomonique'} :</span> ${isHanafi ? 'Ombre = 2x' : 'Ombre = 1x'}.</div>
    <div class="event-row"><span class="fiqh-label">${isAr ? 'المذهب المعتمد' : isEn ? 'School' : 'École appliquée'} :</span> ${isHanafi ? (isAr ? 'المذهب الحنفي (ظل مثلين)' : isEn ? 'Hanafi school (2x shadow)' : 'École Hanafi (2x ombre du gnomon)') : (isAr ? 'جمهور الفقهاء (مالك، الشافعي، أحمد) - ظل مثل واحد' : isEn ? 'Majority (Shafi, Maliki, Hanbali) - 1x shadow' : 'Majorité Shafi\'i, Maliki, Hanbali (1x ombre)')}.</div>
  </div>

  <div class="event-card">
    <div class="event-title">5. ${isAr ? 'المغرب' : 'MAGHRIB'} (${num(prayerTimes.maghrib)}) — ${isAr ? 'مقابل الغروب الفلكي' : isEn ? 'vs Astronomical Sunset' : 'vs Coucher Physique'} (${num(astroTimes.setHM)})</div>
    <div class="event-row"><span class="astro-label">${isAr ? 'الفيزياء الفلكية (٠°)' : isEn ? 'Astrophysics (0°)' : 'Astronomie physique (0°)'} :</span> ${num(astroTimes.setHMS)} (${num(astroTimes.setHM)}). ${isAr ? 'غياب الحافة العليا للقرص الشمسي.' : isEn ? 'Disappearance of upper limb under horizon.' : 'Immersion complète du sommet du disque solaire.'}</div>
    <div class="event-row"><span class="fiqh-label">${isAr ? 'الضابط الشرعي' : isEn ? 'Canonical Rule' : 'Règle canonique'} :</span> ${isAr ? 'صحة الإفطار مشروطة بمغيب كامل الجرم يقيناً دون أي شك.' : isEn ? 'Fast-breaking strictly requires full, verified immersion of entire solar disk.' : 'Validité de l\'Iftar conditionnée par l\'immersion intégrale et certaine du disque sous l\'horizon.'}</div>
  </div>

  <div class="event-card">
    <div class="event-title">6. ${isAr ? 'العشاء' : 'ICHA'} (${num(prayerTimes.isha)}) — ${isAr ? 'مقابل الشفق الفلكي' : isEn ? 'vs Astronomical Twilight' : 'vs Crépuscule Astronomique'} (${num(astroTimes.dusk18HM)})</div>
    <div class="event-row"><span class="astro-label">${isAr ? 'الفيزياء الفلكية (-١٨°)' : isEn ? 'Astrophysics (-18°)' : 'Astronomie physique (-18°)'} :</span> ${num(astroTimes.dusk18HMS)} (${num(astroTimes.dusk18HM)}). ${isAr ? 'الظلام الحالك وانعدام الضوء التام.' : isEn ? 'Total darkness in the upper atmosphere.' : 'Nuit noire absolue et absence de diffusion photonique.'}</div>
    <div class="event-row"><span class="fiqh-label">${isAr ? 'الضابط الشرعي' : isEn ? 'Canonical Rule' : 'Règle canonique'} :</span> ${ishaInterval > 0 ? (isAr ? `فاصل زمني ${num(ishaInterval)} دقيقة بعد المغرب` : isEn ? `${num(ishaInterval)}m interval after Maghrib` : `Intervalle fixe de ${num(ishaInterval)} min après Maghrib`) : ishaAngle === 18 ? (isAr ? 'تطابق تام مع الشفق الأبيض (-١٨°)' : isEn ? 'Exact match with -18° white twilight' : 'Concordance exacte à -18° (crépuscule blanc)') : (isAr ? `زاوية الشفق الأحمر (-${num(ishaAngle)}°)` : isEn ? `Red twilight angle (-${num(ishaAngle)}°)` : `Angle canonique de -${num(ishaAngle)}° (disparition de la lueur rouge)`)}.</div>
  </div>

  <h2>${isAr ? 'جدول التوافق الحي' : isEn ? 'LIVE CONCORDANCE TABLE' : 'TABLEAU SYNTHÉTIQUE DE CONCORDANCE'}</h2>

  <table>
    <thead>
      <tr>
        <th>${isAr ? 'الحدث' : isEn ? 'Event' : 'Événement'}</th>
        <th>${isAr ? 'الفيزياء الفلكية' : isEn ? 'Astrophysics' : 'Astronomie'}</th>
        <th>${isAr ? 'الصلاة الشرعية' : isEn ? 'Prayer (Fiqh)' : 'Prière (Fiqh)'}</th>
        <th>${isAr ? 'الضابط والقاعدة' : isEn ? 'Canonical Rule' : 'Règle Canonique'}</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>${isAr ? 'الفجر' : 'Fajr'}</b></td>
        <td>${num(astroTimes.dawn18HM)} (-18°)</td>
        <td><b>${num(prayerTimes.fajr)}</b></td>
        <td>${fajrAngle === 18 ? (isAr ? 'تطابق تام (-١٨°)' : isEn ? 'Exact match (-18°)' : 'Concordance exacte (-18°)') : (isAr ? `زاوية -${num(fajrAngle)}°` : isEn ? `Angle -${num(fajrAngle)}°` : `Angle canonique -${num(fajrAngle)}°`)}</td>
      </tr>
      <tr>
        <td><b>${isAr ? 'الشروق' : 'Chourouq'}</b></td>
        <td>${num(astroTimes.riseHM)} (0°)</td>
        <td><b>${num(prayerTimes.sunrise)}</b></td>
        <td>${isAr ? 'انتهاء الفجر يقيناً' : isEn ? 'Fajr Conclusion' : 'Fin de validité Fajr'}</td>
      </tr>
      <tr>
        <td><b>${isAr ? 'الظهر' : 'Dhouhr'}</b></td>
        <td>${num(astroTimes.transitHM)} (${num(astroTimes.transitHMS)})</td>
        <td><b>${num(prayerTimes.dhuhr)}</b></td>
        <td>${isAr ? `الزوال الشرعي (+${num(dhuhrBufferMin)} د)` : isEn ? `Mandatory Zawal (+${num(dhuhrBufferMin)}m)` : `Zawal obligatoire (+${num(dhuhrBufferMin)} min)`}</td>
      </tr>
      <tr>
        <td><b>${isAr ? 'العصر' : 'Asr'}</b></td>
        <td>${isHanafi ? 'Ombre = 2x' : 'Ombre = 1x'}</td>
        <td><b>${num(prayerTimes.asr)}</b></td>
        <td>${isHanafi ? (isAr ? 'المذهب الحنفي' : isEn ? 'Hanafi Madhab' : 'École Hanafi (2x)') : (isAr ? 'جمهور الفقهاء' : isEn ? 'Majority Madhab' : 'Majorité (1x ombre)')}</td>
      </tr>
      <tr>
        <td><b>${isAr ? 'المغرب' : 'Maghrib'}</b></td>
        <td>${num(astroTimes.setHM)} (0°)</td>
        <td><b>${num(prayerTimes.maghrib)}</b></td>
        <td>${isAr ? 'مغيب كامل القرص (الإفطار)' : isEn ? 'Complete Disk Immersion' : 'Disparition totale (Iftar)'}</td>
      </tr>
      <tr>
        <td><b>${isAr ? 'العشاء' : 'Icha'}</b></td>
        <td>${num(astroTimes.dusk18HM)} (-18°)</td>
        <td><b>${num(prayerTimes.isha)}</b></td>
        <td>${ishaInterval > 0 ? (isAr ? `فاصل ${num(ishaInterval)} دقيقة` : isEn ? `${num(ishaInterval)}m interval` : `Intervalle ${num(ishaInterval)} min`) : ishaAngle === 18 ? (isAr ? 'تطابق -١٨°' : isEn ? 'Exact match -18°' : 'Concordance -18°') : (isAr ? `زاوية -${num(ishaAngle)}°` : isEn ? `Angle -${num(ishaAngle)}°` : `Angle rouge -${num(ishaAngle)}°`)}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    Wal-Asr — ${isAr ? 'الدقة الفيزيائية الفلكية والضوابط الفقهية المعتمدة' : isEn ? 'Canonical Astrophysics & Islamic Jurisprudence' : 'Précision Astrophysique & Jurisprudence Islamique'}
  </div>
</body>
</html>
    `.trim();
  };

  // ── 3. ACTIONS DE PARTAGE ──
  const handleShareText = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const shareTitle = isRTL
        ? `تقرير التوافق الفلكي والشرعي — ${cityName}`
        : language === 'en'
        ? `Astronomical & Fiqh Concordance Report — ${cityName}`
        : `Rapport d'harmonisation Astronomie & Fiqh — ${cityName}`;

      await Share.share({
        message: fullReportText,
        title: shareTitle,
      });
    } catch (error) {
      console.warn('[ConcordanceReportModal] Erreur de partage texte:', error);
    }
  };

  const handleSharePdf = async () => {
    try {
      setGeneratingPdf(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

      const htmlContent = generatePdfHtml();
      const pdfFile = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      // Nom de fichier institutionnel, descriptif et soigné (au lieu du UUID temporaire)
      const safeCity = cityName.replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, '_');
      const dateIso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const customFileName = isRTL
        ? `تقرير_التوافق_الفلكي_${safeCity}_${dateIso}.pdf`
        : language === 'en'
        ? `WalAsr_Concordance_Report_${safeCity}_${dateIso}.pdf`
        : `WalAsr_Rapport_Harmonisation_${safeCity}_${dateIso}.pdf`;

      const targetUri = `${FileSystem.cacheDirectory}${customFileName}`;

      await FileSystem.copyAsync({
        from: pdfFile.uri,
        to: targetUri,
      });

      setGeneratingPdf(false);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(targetUri, {
          UTI: '.pdf',
          mimeType: 'application/pdf',
          dialogTitle: isRTL
            ? `تقرير التوافق الفلكي والشرعي — ${cityName}`
            : language === 'en'
            ? `Concordance Report (PDF) — ${cityName}`
            : `Rapport d'harmonisation (PDF) — ${cityName}`,
        });
      } else {
        await Share.share({
          url: targetUri,
          title: customFileName,
        });
      }
    } catch (error) {
      setGeneratingPdf(false);
      console.warn('[ConcordanceReportModal] Erreur export PDF:', error);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: theme.modalOverlay }]}>
        <View style={styles.sheetContainer}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={24}
            glow={true}
            innerBackgroundColor={theme.card}
            contentStyle={styles.modalCard}
          >
            {/* ── EN-TÊTE SOBRE & INSTITUTIONNEL (AUCUN EMOJI) ── */}
            <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.headerTitleWrap, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                  {isRTL
                    ? 'تقرير التوافق الفلكي والشرعي'
                    : language === 'en'
                    ? 'Concordance Report'
                    : 'Rapport d\'harmonisation'}
                </Text>
                <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
                  {cityName} • {latStr}, {lonStr} • {dateFormatted}
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                ]}
              >
                <Ionicons name="close" size={18} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* ── CONTENU DÉFILABLE AVEC PRÉSENTATION EXEMPLAIRE ── */}
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={true}
            >
              {/* Cartouche des paramètres liturgiques actifs */}
              <View
                style={[
                  styles.configBadge,
                  {
                    backgroundColor: isDark ? theme.goldMuted : theme.emeraldTint,
                    borderColor: isDark ? theme.gold : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.configBadgeTitle, { color: isDark ? theme.gold : theme.emerald }]}>
                  {isRTL ? 'الضوابط الفقهية المعتمدة' : language === 'en' ? 'ACTIVE LITURGICAL SETTINGS' : 'PARAMÈTRES LITURGIQUES ACTIFS'}
                </Text>
                <Text style={[styles.configBadgeLine, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {isRTL ? 'الطريقة : ' : language === 'en' ? 'Method: ' : 'Méthode : '}
                  <Text style={{ color: theme.textPrimary, fontFamily: 'Outfit_700Bold' }}>{methodDisplay}</Text>
                </Text>
                <Text style={[styles.configBadgeLine, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                  {isRTL
                    ? `زاوية الفجر ${num(fajrAngle)}° · العشاء ${ishaInterval > 0 ? num(ishaInterval) + ' د' : num(ishaAngle) + '°'} · ${isHanafi ? 'المذهب الحنفي (مثلين)' : 'الجمهور (مثل واحد)'} · زوال +${num(dhuhrBufferMin)} د`
                    : language === 'en'
                    ? `Fajr ${num(fajrAngle)}° · Isha ${ishaInterval > 0 ? num(ishaInterval) + 'm' : num(ishaAngle) + '°'} · ${isHanafi ? 'Hanafi (2x shadow)' : 'Majority (1x shadow)'} · Transit +${num(dhuhrBufferMin)}m`
                    : `Fajr ${num(fajrAngle)}° · Icha ${ishaInterval > 0 ? num(ishaInterval) + ' min' : num(ishaAngle) + '°'} · ${isHanafi ? 'Hanafi (2x ombre)' : 'Majorité (1x ombre)'} · Zawal +${num(dhuhrBufferMin)} min`}
                </Text>
              </View>

              {/* ── SECTION DÉTAILLÉE : LES 6 ÉVÉNEMENTS CHRONOLOGIQUES ── */}
              <Text style={[styles.sectionHeading, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                {isRTL ? 'البيان العلمي والفقهي التفصيلي' : language === 'en' ? 'DETAILED SCIENTIFIC & LITURGICAL ANALYSIS' : 'ANALYSE SCIENTIFIQUE & CANONIQUE DÉTAILLÉE'}
              </Text>

              {/* 1. FAJR */}
              <View style={[styles.eventCard, { backgroundColor: isDark ? theme.cardAlt : theme.bg, borderColor: theme.cardBorder }]}>
                <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.numberBadge, { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted }]}>
                    <Text style={[styles.numberBadgeText, { color: isDark ? theme.gold : theme.emerald }]}>1</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? `الفجر (${num(prayerTimes.fajr)}) مقابل الفجر الفلكي (-١٨°)` : language === 'en' ? `Fajr (${num(prayerTimes.fajr)}) vs Astronomical Dawn (-18°)` : `Fajr (${num(prayerTimes.fajr)}) vs Aube Astronomique (-18°)`}
                  </Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.bodyMetaLabel, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الفيزياء الفلكية (-١٨٫٠°) :' : language === 'en' ? 'Raw Astrophysics (-18.0°):' : 'Astronomie physique (-18,0°) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `أول استشعار للضوء في طبقات الجو العليا (NASA/IAU). تبلغ الشمس -١٨° اليوم في ${cityName} عند ${num(astroTimes.dawn18HMS)} (${num(astroTimes.dawn18HM)}).`
                      : language === 'en'
                      ? `First photon scattering in the upper atmosphere (NASA/IAU). Sun reaches -18° in ${cityName} at ${num(astroTimes.dawn18HMS)} (${num(astroTimes.dawn18HM)}).`
                      : `Première diffusion photonique dans la haute atmosphère (NASA/UAI). Le soleil atteint -18° à ${cityName} à ${num(astroTimes.dawn18HMS)} (${num(astroTimes.dawn18HM)}).`}
                  </Text>
                  <Text style={[styles.bodyMetaLabel, { color: isDark ? theme.gold : theme.emerald, marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الضابط الفقهي (الفجر الصادق) :' : language === 'en' ? 'Liturgical Fiqh (True Dawn):' : 'Fiqh liturgique (Aube véritable Al-Fajr As-Sadiq) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {fajrAngle === 18
                      ? (isRTL
                          ? `تعتمد طريقة ${methodDisplay} زاوية -١٨٫٠° للفجر الصادق (البياض المعترض). الحساب يعطي ${num(astroTimes.dawn18HMS)} مقرباً إلى ${num(prayerTimes.fajr)} بتطابق تام.`
                          : language === 'en'
                          ? `Method uses -18.0° for true dawn (Al-Fajr As-Sadiq). The calculation yields ${num(astroTimes.dawn18HMS)}, rounded to ${num(prayerTimes.fajr)} in perfect agreement.`
                          : `La méthode applique -18,0° pour l'aube véritable (Al-Fajr As-Sadiq / البياض المعترض). Le calcul donne ${num(astroTimes.dawn18HMS)}, arrondi à ${num(prayerTimes.fajr)} en concordance exacte.`)
                      : (isRTL
                          ? `تعتمد الطريقة زاوية -${num(fajrAngle)}° للفجر الصادق، وتبلغها الشمس عند ${num(astroTimes.methodDawnHMS)} (${num(prayerTimes.fajr)}).`
                          : language === 'en'
                          ? `Method uses -${num(fajrAngle)}° for true dawn, reached at ${num(astroTimes.methodDawnHMS)} (${num(prayerTimes.fajr)}).`
                          : `La méthode retient l'angle de -${num(fajrAngle)}°, atteint à ${num(astroTimes.methodDawnHMS)}, fixant la prière à ${num(prayerTimes.fajr)}.`)}
                  </Text>
                </View>
              </View>

              {/* 2. CHOUROUQ */}
              <View style={[styles.eventCard, { backgroundColor: isDark ? theme.cardAlt : theme.bg, borderColor: theme.cardBorder }]}>
                <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.numberBadge, { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted }]}>
                    <Text style={[styles.numberBadgeText, { color: isDark ? theme.gold : theme.emerald }]}>2</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? `شروق الشمس (${num(astroTimes.riseHM)}) مقابل الشروق (${num(prayerTimes.sunrise)})` : language === 'en' ? `Sunrise (${num(astroTimes.riseHM)}) vs Chourouq (${num(prayerTimes.sunrise)})` : `Lever du Soleil (${num(astroTimes.riseHM)}) vs Chourouq (${num(prayerTimes.sunrise)})`}
                  </Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.bodyMetaLabel, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الفيزياء الفلكية (٠٫٠°) :' : language === 'en' ? 'Raw Astrophysics (0.0°):' : 'Astronomie physique (0,0°) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `ظهور الحافة العليا للقرص الشمسي فوق الأفق عند ${num(astroTimes.riseHMS)} (${num(astroTimes.riseHM)}).`
                      : language === 'en'
                      ? `Emergence of the upper limb of the solar disk above the horizon at ${num(astroTimes.riseHMS)} (${num(astroTimes.riseHM)}).`
                      : `Apparition géométrique du bord supérieur du disque solaire à l'horizon à ${num(astroTimes.riseHMS)} (${num(astroTimes.riseHM)}).`}
                  </Text>
                  <Text style={[styles.bodyMetaLabel, { color: isDark ? theme.gold : theme.emerald, marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الضابط الفقهي (خروج وقت الفجر) :' : language === 'en' ? 'Liturgical Fiqh (Conclusion of Fajr):' : 'Fiqh liturgique (Fin du Fajr & prohibition) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `ينتهي وقت الفجر عند أول بزوغ للقرص الشمسي. وجبر الثواني إلى ${num(prayerTimes.sunrise)} يضمن الخروج بيقين واجتناب الصلاة وقت الطلوع.`
                      : language === 'en'
                      ? `Fajr ends upon the first visible solar ray. Rounding up to ${num(prayerTimes.sunrise)} ensures certain conclusion and avoids praying during forbidden window.`
                      : `Le temps du Fajr s'achève dès le 1er rayon visible. L'arrondi de précaution à ${num(prayerTimes.sunrise)} certifie avec certitude la fin de validité.`}
                  </Text>
                </View>
              </View>

              {/* 3. DHOUHR */}
              <View style={[styles.eventCard, { backgroundColor: isDark ? theme.cardAlt : theme.bg, borderColor: theme.cardBorder }]}>
                <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.numberBadge, { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted }]}>
                    <Text style={[styles.numberBadgeText, { color: isDark ? theme.gold : theme.emerald }]}>3</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? `الاستواء الفلكي (${num(astroTimes.transitHM)}) مقابل صلاة الظهر (${num(prayerTimes.dhuhr)})` : language === 'en' ? `Zenith (${num(astroTimes.transitHM)}) vs Dhuhr (${num(prayerTimes.dhuhr)})` : `Zénith (${num(astroTimes.transitHM)}) vs Dhouhr (${num(prayerTimes.dhuhr)})`}
                  </Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.bodyMetaLabel, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الاستواء الفلكي الفيزيائي :' : language === 'en' ? 'Solar Meridian Transit:' : 'Zénith physique méridien :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `عبور مركز الشمس خط الزوال المحلي الأقصى اليوم عند ${num(astroTimes.transitHMS)} UTC (${num(astroTimes.transitHM)}).`
                      : language === 'en'
                      ? `Solar center meridian transit at ${num(astroTimes.transitHMS)} UTC (${num(astroTimes.transitHM)}).`
                      : `Passage du centre du Soleil au méridien local (culminance céleste) à ${num(astroTimes.transitHMS)} UTC (${num(astroTimes.transitHM)}).`}
                  </Text>
                  <Text style={[styles.bodyMetaLabel, { color: isDark ? theme.gold : theme.emerald, marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الضابط الفقهي (تحريم وقت الاستواء والزوال) :' : language === 'en' ? 'Liturgical Fiqh (Forbidden Window & Zawal):' : 'Fiqh liturgique (Interdiction du zénith & Zawal) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `تحرم الصلاة وقت الاستواء التام (وقت النهي). ولا يدخل الظهر إلا بالزوال وميل الشمس غرباً. وتضاف +${num(dhuhrBufferMin)} دقيقة احتياطاً لتصبح ${num(prayerTimes.dhuhr)}.`
                      : language === 'en'
                      ? `Prayer is forbidden at exact zenith (Waqt an-Nahi). Dhuhr opens only after Zawal (westward decline). A +${num(dhuhrBufferMin)} min buffer is added to ensure validity (${num(prayerTimes.dhuhr)}).`
                      : `Prière prohibée au zénith exact (Waqt an-Nahi). Le Dhouhr débute impérativement au Zawal (déclin vers l'ouest). Une marge de sécurité de +${num(dhuhrBufferMin)} min est appliquée (${num(prayerTimes.dhuhr)}).`}
                  </Text>
                </View>
              </View>

              {/* 4. ASR */}
              <View style={[styles.eventCard, { backgroundColor: isDark ? theme.cardAlt : theme.bg, borderColor: theme.cardBorder }]}>
                <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.numberBadge, { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted }]}>
                    <Text style={[styles.numberBadgeText, { color: isDark ? theme.gold : theme.emerald }]}>4</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? `العصر (${num(prayerTimes.asr)}) · مقياس الظل الفقهي` : language === 'en' ? `Asr (${num(prayerTimes.asr)}) · Gnomonic Shadow Measure` : `Asr (${num(prayerTimes.asr)}) · Mesure Gnomonique de l'Ombre`}
                  </Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.bodyMetaLabel, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الضابط الفلكي الجيوديسي :' : language === 'en' ? 'Gnomonic Calculation:' : 'Calcul gnomonique :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isHanafi
                      ? (isRTL ? 'طول ظل الشاخص يبلغ مثلين (ظل مثلين) بعد فيء الزوال.' : language === 'en' ? 'Shadow reaches twice the object length (2x shadow) after noon shadow.' : 'L\'ombre atteint le double de la taille du style (2x ombre) après le déclin.')
                      : (isRTL ? 'طول ظل الشاخص يبلغ مثلاً واحداً (ظل مثل واحد) بعد فيء الزوال.' : language === 'en' ? 'Shadow reaches single object length (1x shadow) after noon shadow.' : 'L\'ombre égale la taille du style (1x ombre) après le déclin méridien.')}
                  </Text>
                  <Text style={[styles.bodyMetaLabel, { color: isDark ? theme.gold : theme.emerald, marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'المذهب الفقهي المعتمد :' : language === 'en' ? 'Applied School of Jurisprudence:' : 'École juridique appliquée :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isHanafi
                      ? (isRTL ? 'مذهب الإمام أبي حنيفة رحمه الله باشتراط ظل مثلين.' : language === 'en' ? 'Hanafi school requiring twice the shadow length.' : 'École Hanafi (Abou Hanifa) exigeant une ombre double (2x).')
                      : (isRTL ? 'مذهب جمهور الفقهاء (المالكية والشافعية والحنابلة) بظل مثل واحد.' : language === 'en' ? 'Majority consensus (Maliki, Shafi, Hanbali) applying 1x shadow.' : 'Consensus de la majorité (Maliki, Shafi\'i, Hanbali) appliquant 1x ombre.')}
                  </Text>
                </View>
              </View>

              {/* 5. MAGHRIB */}
              <View style={[styles.eventCard, { backgroundColor: isDark ? theme.cardAlt : theme.bg, borderColor: theme.cardBorder }]}>
                <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.numberBadge, { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted }]}>
                    <Text style={[styles.numberBadgeText, { color: isDark ? theme.gold : theme.emerald }]}>5</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? `غروب الشمس (${num(astroTimes.setHM)}) مقابل المغرب (${num(prayerTimes.maghrib)})` : language === 'en' ? `Sunset (${num(astroTimes.setHM)}) vs Maghrib (${num(prayerTimes.maghrib)})` : `Coucher du Soleil (${num(astroTimes.setHM)}) vs Maghrib (${num(prayerTimes.maghrib)})`}
                  </Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.bodyMetaLabel, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الفيزياء الفلكية (٠٫٠°) :' : language === 'en' ? 'Raw Astrophysics (0.0°):' : 'Astronomie physique (0,0°) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `اختفاء الحافة العليا للقرص الشمسي تحت الأفق عند ${num(astroTimes.setHMS)} (${num(astroTimes.setHM)}).`
                      : language === 'en'
                      ? `Upper edge of solar disk disappears under the horizon at ${num(astroTimes.setHMS)} (${num(astroTimes.setHM)}).`
                      : `Disparition du sommet du disque solaire sous l'horizon à ${num(astroTimes.setHMS)} (${num(astroTimes.setHM)}).`}
                  </Text>
                  <Text style={[styles.bodyMetaLabel, { color: isDark ? theme.gold : theme.emerald, marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الضابط الفقهي (صحة الإفطار) :' : language === 'en' ? 'Liturgical Fiqh (Iftar Validity):' : 'Fiqh liturgique (Validité de l\'Iftar) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `صحة الإفطار مشروطة بزوال كامل جرم القرص يقيناً. وجبر الثواني إلى ${num(prayerTimes.maghrib)} احتياط واجب لمنع الفطر قبل أوانه.`
                      : language === 'en'
                      ? `Fast-breaking requires complete disappearance of the entire disk. Rounding to ${num(prayerTimes.maghrib)} ensures no fast is broken prematurely.`
                      : `L'Iftar exige l'immersion complète et certaine de tout le disque sous l'horizon. L'arrondi à ${num(prayerTimes.maghrib)} garantit la sécurité légale.`}
                  </Text>
                </View>
              </View>

              {/* 6. ICHA */}
              <View style={[styles.eventCard, { backgroundColor: isDark ? theme.cardAlt : theme.bg, borderColor: theme.cardBorder }]}>
                <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.numberBadge, { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted }]}>
                    <Text style={[styles.numberBadgeText, { color: isDark ? theme.gold : theme.emerald }]}>6</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? `العشاء (${num(prayerTimes.isha)}) مقابل الشفق الفلكي (-١٨°)` : language === 'en' ? `Isha (${num(prayerTimes.isha)}) vs Astronomical Twilight (-18°)` : `Icha (${num(prayerTimes.isha)}) vs Crépuscule Astronomique (-18°)`}
                  </Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.bodyMetaLabel, { color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الفيزياء الفلكية (-١٨٫٠°) :' : language === 'en' ? 'Raw Astrophysics (-18.0°):' : 'Astronomie physique (-18,0°) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `الشفق الفلكي التام وغياب أي أثر للضوء في الجو عند ${num(astroTimes.dusk18HMS)} (${num(astroTimes.dusk18HM)}).`
                      : language === 'en'
                      ? `Complete astronomical twilight and total darkness at ${num(astroTimes.dusk18HMS)} (${num(astroTimes.dusk18HM)}).`
                      : `Crépuscule astronomique complet et nuit noire absolue à ${num(astroTimes.dusk18HMS)} (${num(astroTimes.dusk18HM)}).`}
                  </Text>
                  <Text style={[styles.bodyMetaLabel, { color: isDark ? theme.gold : theme.emerald, marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                    {isRTL ? 'الضابط الفقهي (مغيب الشفق الشرعي) :' : language === 'en' ? 'Liturgical Fiqh (Twilight Rule):' : 'Fiqh liturgique (Règle canonique) :'}
                  </Text>
                  <Text style={[styles.bodyMetaText, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {ishaInterval > 0
                      ? (isRTL ? `فاصل زمني محدد بـ ${num(ishaInterval)} دقيقة بعد المغرب.` : language === 'en' ? `Fixed ${num(ishaInterval)}m interval after Maghrib.` : `Intervalle fixe de ${num(ishaInterval)} min après Maghrib.`)
                      : ishaAngle === 18
                      ? (isRTL ? 'تطابق تام مع الشفق الأبيض عند -١٨٫٠°.' : language === 'en' ? 'Exact match with -18.0° white twilight.' : 'Concordance exacte avec l\'angle astronomique de -18,0° (crépuscule blanc).')
                      : (isRTL ? `زاوية -${num(ishaAngle)}° لمغيب الشفق الأحمر (الشفق الشرعي عند الجمهور).` : language === 'en' ? `Canonical angle of -${num(ishaAngle)}° for red twilight disappearance.` : `Angle canonique de -${num(ishaAngle)}° marquant la disparition de la lueur rouge (Ash-Shafaq al-Ahmar).`)}
                  </Text>
                </View>
              </View>

              {/* ── TABLEAU RÉCAPITULATIF DE CONCORDANCE ── */}
              <View style={styles.tableSection}>
                <Text style={[styles.sectionHeading, { color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                  {isRTL ? 'جدول التوافق الحي' : language === 'en' ? 'LIVE CONCORDANCE TABLE' : 'TABLEAU SYNTHÉTIQUE DE CONCORDANCE'}
                </Text>

                <View style={[styles.tableContainer, { backgroundColor: isDark ? theme.cardAlt : theme.card, borderColor: theme.cardBorder }]}>
                  {/* Entête du tableau */}
                  <View
                    style={[
                      styles.tableHeaderRow,
                      { backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted },
                      isRTL && { flexDirection: 'row-reverse' },
                    ]}
                  >
                    <Text style={[styles.tableHeaderCell, { width: '22%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                      {isRTL ? 'الحدث' : language === 'en' ? 'Event' : 'Événement'}
                    </Text>
                    <Text style={[styles.tableHeaderCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>
                      {isRTL ? 'فلكي' : language === 'en' ? 'Astronomy' : 'Astronomie'}
                    </Text>
                    <Text style={[styles.tableHeaderCell, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>
                      {isRTL ? 'شرعي' : language === 'en' ? 'Prayer' : 'Prière'}
                    </Text>
                    <Text style={[styles.tableHeaderCell, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isRTL ? 'الضابط' : language === 'en' ? 'Rule' : 'Règle'}
                    </Text>
                  </View>

                  {/* Ligne Fajr */}
                  <View style={[styles.tableRow, { borderBottomColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.tableCellBold, { width: '22%', color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>{isRTL ? 'الفجر' : 'Fajr'}</Text>
                    <Text style={[styles.tableCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>{num(astroTimes.dawn18HM)} (-18°)</Text>
                    <Text style={[styles.tableCellBold, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>{num(prayerTimes.fajr)}</Text>
                    <Text style={[styles.tableCellSmall, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {fajrAngle === 18 ? (isAr ? 'تطابق -١٨°' : isEn ? 'Concordance -18°' : 'Concordance -18°') : `Angle -${num(fajrAngle)}°`}
                    </Text>
                  </View>

                  {/* Ligne Chourouq */}
                  <View style={[styles.tableRow, { borderBottomColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.tableCellBold, { width: '22%', color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>{isRTL ? 'الشروق' : isEn ? 'Sunrise' : 'Chourouq'}</Text>
                    <Text style={[styles.tableCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>{num(astroTimes.riseHM)} (0°)</Text>
                    <Text style={[styles.tableCellBold, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>{num(prayerTimes.sunrise)}</Text>
                    <Text style={[styles.tableCellSmall, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isAr ? 'انتهاء الفجر' : isEn ? 'End of Fajr + safety' : 'Fin Fajr + sécurité'}
                    </Text>
                  </View>

                  {/* Ligne Dhouhr */}
                  <View style={[styles.tableRow, { borderBottomColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.tableCellBold, { width: '22%', color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>{isRTL ? 'الظهر' : 'Dhouhr'}</Text>
                    <Text style={[styles.tableCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>{num(astroTimes.transitHM)}</Text>
                    <Text style={[styles.tableCellBold, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>{num(prayerTimes.dhuhr)}</Text>
                    <Text style={[styles.tableCellSmall, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isAr ? `زوال (+${num(dhuhrBufferMin)} د)` : `Zawal (+${num(dhuhrBufferMin)} min)`}
                    </Text>
                  </View>

                  {/* Ligne Asr */}
                  <View style={[styles.tableRow, { borderBottomColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.tableCellBold, { width: '22%', color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>{isRTL ? 'العصر' : 'Asr'}</Text>
                    <Text style={[styles.tableCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>{isHanafi ? '2x' : '1x'}</Text>
                    <Text style={[styles.tableCellBold, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>{num(prayerTimes.asr)}</Text>
                    <Text style={[styles.tableCellSmall, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isHanafi ? 'Hanafi (2x)' : isAr ? 'الجمهور (١x)' : isEn ? 'Majority (1x)' : 'Majorité (1x)'}
                    </Text>
                  </View>

                  {/* Ligne Maghrib */}
                  <View style={[styles.tableRow, { borderBottomColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.tableCellBold, { width: '22%', color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>{isRTL ? 'المغرب' : 'Maghrib'}</Text>
                    <Text style={[styles.tableCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>{num(astroTimes.setHM)} (0°)</Text>
                    <Text style={[styles.tableCellBold, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>{num(prayerTimes.maghrib)}</Text>
                    <Text style={[styles.tableCellSmall, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isAr ? 'مغيب كامل (إفطار)' : isEn ? 'Full disk setting (Iftar)' : 'Disparition disque (Iftar)'}
                    </Text>
                  </View>

                  {/* Ligne Icha */}
                  <View style={[styles.tableRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.tableCellBold, { width: '22%', color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}>{isRTL ? 'العشاء' : isEn ? 'Isha' : 'Icha'}</Text>
                    <Text style={[styles.tableCell, { width: '26%', color: theme.cyan }, isRTL && { textAlign: 'right' }]}>{num(astroTimes.dusk18HM)} (-18°)</Text>
                    <Text style={[styles.tableCellBold, { width: '20%', color: isDark ? theme.gold : theme.emerald }, isRTL && { textAlign: 'right' }]}>{num(prayerTimes.isha)}</Text>
                    <Text style={[styles.tableCellSmall, { width: '32%', color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {ishaInterval > 0 ? (isAr ? `+${num(ishaInterval)} د` : `+${num(ishaInterval)} min`) : ishaAngle === 18 ? (isAr ? '-١٨°' : '-18°') : `-${num(ishaAngle)}°`}
                    </Text>
                  </View>
                </View>
              </View>

              {/* ── ACCORDÉON DISCRET : APERÇU DU TEXTE DU RAPPORT ── */}
              <View style={styles.previewSection}>
                <TouchableOpacity
                  onPress={() => setShowTextPreview((prev) => !prev)}
                  style={[
                    styles.togglePreviewBtn,
                    {
                      borderColor: theme.cardBorder,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                    },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="file-text"
                    size={13}
                    color={theme.textSecondary}
                  />
                  <Text style={[styles.togglePreviewBtnText, { color: theme.textSecondary }]}>
                    {isRTL
                      ? (showTextPreview ? 'إخفاء نص التقرير الخام' : 'معاينة نص التقرير الخام')
                      : language === 'en'
                      ? (showTextPreview ? 'Hide plain text preview' : 'View plain text preview')
                      : (showTextPreview ? 'Masquer l\'aperçu textuel' : 'Afficher l\'aperçu du texte brut')}
                  </Text>
                  <Feather
                    name={showTextPreview ? 'chevron-up' : 'chevron-down'}
                    size={13}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>

                {showTextPreview && (
                  <View
                    style={[
                      styles.reportBox,
                      {
                        backgroundColor: isDark ? theme.cardAlt : theme.card,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <ScrollView
                      style={styles.reportScroll}
                      nestedScrollEnabled={true}
                      showsVerticalScrollIndicator={true}
                    >
                      <Text
                        selectable={true}
                        style={[
                          styles.reportMonoText,
                          {
                            color: theme.textPrimary,
                            textAlign: isRTL ? 'right' : 'left',
                            writingDirection: isRTL ? 'rtl' : 'ltr',
                          },
                        ]}
                      >
                        {fullReportText}
                      </Text>
                    </ScrollView>
                  </View>
                )}
              </View>
            </ScrollView>

            {/* ── PIED DE PAGE : OPTIONS DE PARTAGE TEXTE & PDF ── */}
            <View style={[styles.footerRow, { borderTopColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Option 1 : Partager en Texte */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: isDark ? theme.goldMuted : theme.emeraldMuted,
                    borderColor: isDark ? theme.gold : theme.emerald,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
                onPress={handleShareText}
                activeOpacity={0.8}
              >
                <Feather name="file-text" size={15} color={isDark ? theme.gold : theme.emerald} />
                <Text style={[styles.actionBtnText, { color: isDark ? theme.gold : theme.emerald }]}>
                  {isRTL
                    ? 'نص'
                    : language === 'en'
                    ? 'Text'
                    : 'Texte'}
                </Text>
              </TouchableOpacity>

              {/* Option 2 : Exporter & Partager en PDF */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: theme.emerald,
                    borderColor: isDark ? theme.gold : theme.borderGold,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
                onPress={handleSharePdf}
                disabled={generatingPdf}
                activeOpacity={0.8}
              >
                {generatingPdf ? (
                  <ActivityIndicator size="small" color="#F2E7D2" />
                ) : (
                  <>
                    <Feather name="download" size={15} color="#F2E7D2" />
                    <Text style={[styles.actionBtnText, { color: '#F2E7D2' }]}>
                      {isRTL
                        ? 'PDF'
                        : 'PDF'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Bouton Fermer */}
              <TouchableOpacity
                style={[
                  styles.dismissFooterBtn,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                    borderColor: theme.cardBorder,
                  },
                ]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={[styles.dismissFooterBtnText, { color: theme.textSecondary }]}>
                  {isRTL ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
                </Text>
              </TouchableOpacity>
            </View>
          </GoldBorderCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  sheetContainer: {
    width: '100%',
    maxHeight: '94%',
  },
  modalCard: {
    padding: 16,
    borderRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  modalSubtitle: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  scrollArea: {
    maxHeight: 520,
  },
  scrollContent: {
    paddingBottom: 12,
    gap: 12,
  },
  configBadge: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  configBadgeTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  configBadgeLine: {
    fontSize: 11.5,
    fontFamily: 'Outfit_500Medium',
    lineHeight: 16,
  },
  sectionHeading: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  eventCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  eventCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  numberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  eventTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    flex: 1,
  },
  eventBody: {
    gap: 2,
    paddingLeft: 4,
  },
  bodyMetaLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  bodyMetaText: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16,
  },
  tableSection: {
    marginTop: 6,
    gap: 6,
  },
  tableContainer: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tableCellBold: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tableCell: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
  },
  tableCellSmall: {
    fontSize: 9.5,
    fontFamily: 'Outfit_400Regular',
  },
  previewSection: {
    marginTop: 10,
    gap: 8,
  },
  togglePreviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  togglePreviewBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_500Medium',
  },
  reportBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    maxHeight: 180,
  },
  reportScroll: {
    maxHeight: 160,
  },
  reportMonoText: {
    fontSize: 9.5,
    lineHeight: 14,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dismissFooterBtn: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissFooterBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
  },
});
