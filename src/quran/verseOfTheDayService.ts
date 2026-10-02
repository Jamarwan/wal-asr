import { getSurahMeta } from './surahsCatalog';

export interface DailyVerse {
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  translationFr: string;
  translationEn: string;
  themeFr: string;
  themeAr: string;
  surahRomanized: string;
  surahArabic: string;
}

/**
 * Curated collection of profound and inspiring verses
 */
export const CURATED_INSPIRATIONAL_VERSES: DailyVerse[] = [
  {
    surahNumber: 94,
    ayahNumber: 6,
    arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translationFr: 'À côté de la difficulté est, certes, une facilité !',
    translationEn: 'Indeed, with hardship comes ease.',
    themeFr: 'Espoir & Réconfort',
    themeAr: 'أمل وتيسير',
    surahRomanized: 'Al-Inshirah',
    surahArabic: 'الشرح',
  },
  {
    surahNumber: 2,
    ayahNumber: 152,
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    translationFr: 'Souvenez-vous de Moi donc, Je vous récompenserai. Remerciez-Moi et ne soyez pas ingrats envers Moi.',
    translationEn: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    themeFr: 'Gratitude & Rappel',
    themeAr: 'ذكر وشكر',
    surahRomanized: 'Al-Baqarah',
    surahArabic: 'البقرة',
  },
  {
    surahNumber: 2,
    ayahNumber: 286,
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translationFr: 'Allah n\'impose à aucune âme une charge supérieure à sa capacité.',
    translationEn: 'Allah does not burden a soul beyond that it can bear.',
    themeFr: 'Miséricorde Divine',
    themeAr: 'رحمة وتخفيف',
    surahRomanized: 'Al-Baqarah',
    surahArabic: 'البقرة',
  },
  {
    surahNumber: 2,
    ayahNumber: 186,
    arabic: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    translationFr: 'Et quand Mes serviteurs te demandent à Mon sujet, Je suis proche : Je réponds à l\'appel de celui qui M\'invoque quand il M\'invoque.',
    translationEn: 'And when My servants ask you concerning Me, indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
    themeFr: 'Proximité & Invocation',
    themeAr: 'قرب ودعاء',
    surahRomanized: 'Al-Baqarah',
    surahArabic: 'البقرة',
  },
  {
    surahNumber: 13,
    ayahNumber: 28,
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translationFr: 'N\'est-ce point par l\'évocation d\'Allah que les cœurs s\'apaisent ?',
    translationEn: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    themeFr: 'Sérénité du Cœur',
    themeAr: 'طمأنينة القلوب',
    surahRomanized: 'Ar-Ra\'d',
    surahArabic: 'الرعد',
  },
  {
    surahNumber: 65,
    ayahNumber: 3,
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    translationFr: 'Et quiconque place sa confiance en Allah, Il lui suffit.',
    translationEn: 'And whoever relies upon Allah - then He is sufficient for him.',
    themeFr: 'Confiance en Allah (Tawakkul)',
    themeAr: 'توكل ويقين',
    surahRomanized: 'At-Talaq',
    surahArabic: 'الطلاق',
  },
  {
    surahNumber: 3,
    ayahNumber: 139,
    arabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    translationFr: 'Ne faiblissez pas et ne vous affligez pas, car vous serez les supérieurs si vous êtes de vrais croyants.',
    translationEn: 'So do not weaken and do not grieve, and you will be superior if you are true believers.',
    themeFr: 'Courage & Foi',
    themeAr: 'ثبات وقوة',
    surahRomanized: 'Ali \'Imran',
    surahArabic: 'آل عمران',
  },
  {
    surahNumber: 39,
    ayahNumber: 53,
    arabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ',
    translationFr: 'Dis : "Ô Mes serviteurs qui avez commis des excès à votre propre détriment, ne désespérez pas de la miséricorde d\'Allah."',
    translationEn: 'Say, "O My servants who have transgressed against themselves, do not despair of the mercy of Allah."',
    themeFr: 'Miséricorde Infinie',
    themeAr: 'رحمة ومغفرة',
    surahRomanized: 'Az-Zumar',
    surahArabic: 'الزمر',
  },
  {
    surahNumber: 55,
    ayahNumber: 60,
    arabic: 'هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ',
    translationFr: 'Y a-t-il d\'autre récompense pour le bien, que le bien ?',
    translationEn: 'Is the reward for good [anything] but good?',
    themeFr: 'Bienfaisance (Ihsan)',
    themeAr: 'إحسان وبر',
    surahRomanized: 'Ar-Rahman',
    surahArabic: 'الرحمن',
  },
  {
    surahNumber: 21,
    ayahNumber: 87,
    arabic: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    translationFr: 'Pas de divinité à part Toi, Gloire à Toi ! J\'étais certes parmi les injustes.',
    translationEn: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    themeFr: 'Pardon & Délivrance',
    themeAr: 'تسبيح ونجاة',
    surahRomanized: 'Al-Anbiya',
    surahArabic: 'الأنبياء',
  },
  {
    surahNumber: 14,
    ayahNumber: 7,
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    translationFr: 'Si vous êtes reconnaissants, très certainement J\'augmenterai [Mes bienfaits pour vous].',
    translationEn: 'If you are grateful, I will surely increase you [in favor].',
    themeFr: 'Multiplication des Bienfaits',
    themeAr: 'شكر ونعمة',
    surahRomanized: 'Ibrahim',
    surahArabic: 'إبراهيم',
  },
  {
    surahNumber: 93,
    ayahNumber: 5,
    arabic: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    translationFr: 'Ton Seigneur t\'accordera certes Ses dons, et alors tu seras comblé de satisfaction.',
    translationEn: 'And your Lord is going to give you, and you will be satisfied.',
    themeFr: 'Générosité & Contentement',
    themeAr: 'رضا وعطاء',
    surahRomanized: 'Ad-Duha',
    surahArabic: 'الضحى',
  },
];

/**
 * Deterministic picker for the verse of the day
 */
export function getVerseOfTheDay(date: Date = new Date()): DailyVerse {
  // Day of year deterministic seed
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime() + (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60 * 1000;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  const index = Math.abs(dayOfYear) % CURATED_INSPIRATIONAL_VERSES.length;
  const item = CURATED_INSPIRATIONAL_VERSES[index];

  // Enrich with surah metadata if needed
  const meta = getSurahMeta(item.surahNumber);
  if (meta) {
    item.surahRomanized = meta.romanized;
    item.surahArabic = meta.arabic;
  }

  return item;
}
