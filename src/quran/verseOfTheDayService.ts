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
 * Curated collection of 30 profound and inspiring verses (1 for each day of the month)
 * Aligned with the canonical translation of Dr. Muhammad Hamidullah (Tanzil / Complexe du Roi Fahd)
 */
export const CURATED_INSPIRATIONAL_VERSES: DailyVerse[] = [
  {
    "surahNumber": 94,
    "ayahNumber": 6,
    "arabic": "إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    "translationFr": "À côté de la difficulté est, certes, une facilité !",
    "translationEn": "Indeed, with hardship comes ease.",
    "themeFr": "Espoir & Réconfort",
    "themeAr": "أمل وتيسير",
    "surahRomanized": "Al-Inshirah",
    "surahArabic": "الشرح"
  },
  {
    "surahNumber": 2,
    "ayahNumber": 152,
    "arabic": "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
    "translationFr": "Souvenez-vous de Moi donc. Je vous récompenserai. Remerciez-Moi et ne soyez pas ingrats envers Moi !",
    "translationEn": "So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
    "themeFr": "Gratitude & Rappel",
    "themeAr": "ذكر وشكر",
    "surahRomanized": "Al-Baqarah",
    "surahArabic": "البقرة"
  },
  {
    "surahNumber": 2,
    "ayahNumber": 286,
    "arabic": "لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
    "translationFr": "Allah n’impose à aucune âme une charge supérieure à sa capacité.",
    "translationEn": "Allah does not burden a soul beyond that it can bear.",
    "themeFr": "Miséricorde Divine",
    "themeAr": "رحمة وتخفيف",
    "surahRomanized": "Al-Baqarah",
    "surahArabic": "البقرة"
  },
  {
    "surahNumber": 2,
    "ayahNumber": 186,
    "arabic": "وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ",
    "translationFr": "Et quand Mes serviteurs t’interrogent sur Moi.. alors Je suis tout proche: Je réponds à l’appel de celui qui Me prie quand il Me prie.",
    "translationEn": "And when My servants ask you concerning Me, indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.",
    "themeFr": "Proximité & Invocation",
    "themeAr": "قرب ودعاء",
    "surahRomanized": "Al-Baqarah",
    "surahArabic": "البقرة"
  },
  {
    "surahNumber": 13,
    "ayahNumber": 28,
    "arabic": "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    "translationFr": "Certes, c’est par l’évocation d’Allah que les cœurs se tranquillisent.",
    "translationEn": "Unquestionably, by the remembrance of Allah hearts are assured.",
    "themeFr": "Sérénité du Cœur",
    "themeAr": "طمأنينة القلوب",
    "surahRomanized": "Ar-Ra’d",
    "surahArabic": "الرعد"
  },
  {
    "surahNumber": 65,
    "ayahNumber": 3,
    "arabic": "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ",
    "translationFr": "Et quiconque place sa confiance en Allah, Il [Allah] lui suffit.",
    "translationEn": "And whoever relies upon Allah - then He is sufficient for him.",
    "themeFr": "Confiance en Allah (Tawakkul)",
    "themeAr": "توكل ويقين",
    "surahRomanized": "At-Talaq",
    "surahArabic": "الطلاق"
  },
  {
    "surahNumber": 3,
    "ayahNumber": 139,
    "arabic": "وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ",
    "translationFr": "Ne vous laissez pas battre, ne vous affligez pas alors que vous êtes les supérieurs, si vous êtes de vrais croyants.",
    "translationEn": "So do not weaken and do not grieve, and you will be superior if you are true believers.",
    "themeFr": "Courage & Foi",
    "themeAr": "ثبات وقوة",
    "surahRomanized": "Ali ’Imran",
    "surahArabic": "آل عمران"
  },
  {
    "surahNumber": 39,
    "ayahNumber": 53,
    "arabic": "قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ",
    "translationFr": "Dis: « Ô Mes serviteurs qui avez commis des excès à votre propre détriment, ne désespérez pas de la miséricorde d’Allah. »",
    "translationEn": "Say, \"O My servants who have transgressed against themselves, do not despair of the mercy of Allah.\"",
    "themeFr": "Miséricorde Infinie",
    "themeAr": "رحمة ومغفرة",
    "surahRomanized": "Az-Zumar",
    "surahArabic": "الزمر"
  },
  {
    "surahNumber": 55,
    "ayahNumber": 60,
    "arabic": "هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ",
    "translationFr": "Y a-t-il d’autre récompense pour le bien, que le bien ?",
    "translationEn": "Is the reward for good [anything] but good?",
    "themeFr": "Bienfaisance (Ihsan)",
    "themeAr": "إحسان وبر",
    "surahRomanized": "Ar-Rahman",
    "surahArabic": "الرحمن"
  },
  {
    "surahNumber": 21,
    "ayahNumber": 87,
    "arabic": "لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ",
    "translationFr": "« Pas de divinité à part Toi ! Pureté à Toi ! J’ai été vraiment du nombre des injustes ».",
    "translationEn": "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.",
    "themeFr": "Pardon & Délivrance",
    "themeAr": "تسبيح ونجاة",
    "surahRomanized": "Al-Anbiya",
    "surahArabic": "الأنبياء"
  },
  {
    "surahNumber": 14,
    "ayahNumber": 7,
    "arabic": "لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
    "translationFr": "« Si vous êtes reconnaissants, très certainement J’augmenterai [Mes bienfaits] pour vous... »",
    "translationEn": "If you are grateful, I will surely increase you [in favor].",
    "themeFr": "Multiplication des Bienfaits",
    "themeAr": "شكر ونعمة",
    "surahRomanized": "Ibrahim",
    "surahArabic": "إبراهيم"
  },
  {
    "surahNumber": 93,
    "ayahNumber": 5,
    "arabic": "وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ",
    "translationFr": "Ton Seigneur t’accordera certes [Ses faveurs], et alors tu seras satisfait.",
    "translationEn": "And your Lord is going to give you, and you will be satisfied.",
    "themeFr": "Générosité & Contentement",
    "themeAr": "رضا وعطاء",
    "surahRomanized": "Ad-Duha",
    "surahArabic": "الضحى"
  },
  {
    "surahNumber": 2,
    "ayahNumber": 155,
    "arabic": "وَبَشِّرِ الصَّابِرِينَ",
    "translationFr": "Et fais la bonne annonce aux endurants,",
    "translationEn": "And give good tidings to the patient.",
    "themeFr": "Patience dans l’Épreuve",
    "themeAr": "صبر وبشرى",
    "surahRomanized": "Al-Baqarah",
    "surahArabic": "البقرة"
  },
  {
    "surahNumber": 25,
    "ayahNumber": 63,
    "arabic": "وَعِبَادُ الرَّحْمَٰنِ الَّذِينَ يَمْشُونَ عَلَى الْأَرْضِ هَوْنًا وَإِذَا خَاطَبَهُمُ الْجَاهِلُونَ قَالُوا سَلَامًا",
    "translationFr": "Les serviteurs du Tout Miséricordieux sont ceux qui marchent humblement sur terre, et qui, lorsque les ignorants s’adressent à eux, disent: « Paix »",
    "translationEn": "And the servants of the Most Merciful are those who walk upon the earth easily, and when the ignorant address them, they say words of peace.",
    "themeFr": "Humilité & Paix",
    "themeAr": "سكينة وسلام",
    "surahRomanized": "Al-Furqan",
    "surahArabic": "الفرقان"
  },
  {
    "surahNumber": 6,
    "ayahNumber": 162,
    "arabic": "قُلْ إِنَّ صَلَاتِي وَنُسُكِي وَمَحْيَايَ وَمَمَاتِي لِلَّهِ رَبِّ الْعَالَمِينَ",
    "translationFr": "Dis: « En vérité, ma Salât, mes actes de dévotion, ma vie et ma mort appartiennent à Allah, Seigneur de l’Univers. »",
    "translationEn": "Say, \"Indeed, my prayer, my rites of sacrifice, my living and my dying are for Allah, Lord of the worlds.\"",
    "themeFr": "Dévotion Pure",
    "themeAr": "إخلاص وتوحيد",
    "surahRomanized": "Al-An’am",
    "surahArabic": "الأنعام"
  },
  {
    "surahNumber": 59,
    "ayahNumber": 22,
    "arabic": "هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ ۖ عَالِمُ الْغَيْبِ وَالشَّهَادَةِ ۖ هُوَ الرَّحْمَٰنُ الرَّحِيمُ",
    "translationFr": "C’est Lui Allah. Nulle divinité autre que Lui, le Connaisseur de l’Invisible tout comme du visible. C’est Lui, le Tout Miséricordieux, le Très Miséricordieux.",
    "translationEn": "He is Allah, other than whom there is no deity, Knower of the unseen and the witnessed. He is the Entirely Merciful, the Especially Merciful.",
    "themeFr": "Noms Sublimes d’Allah",
    "themeAr": "أسماء الله الحسنى",
    "surahRomanized": "Al-Hashr",
    "surahArabic": "الحشر"
  },
  {
    "surahNumber": 20,
    "ayahNumber": 114,
    "arabic": "وَقُل رَّبِّ زِدْنِي عِلْمًا",
    "translationFr": "Et dis: « Ô mon Seigneur, accrois mes connaissances ! »",
    "translationEn": "And say, \"My Lord, increase me in knowledge.\"",
    "themeFr": "Quête du Savoir",
    "themeAr": "طلب العلم",
    "surahRomanized": "Ta-Ha",
    "surahArabic": "طه"
  },
  {
    "surahNumber": 17,
    "ayahNumber": 80,
    "arabic": "وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا",
    "translationFr": "Et dis: « Ô mon Seigneur, fais que j’entre par une entrée de vérité et que je sorte par une sortie de vérité; et accorde-moi de Ta part, un pouvoir bénéficiant de Ton secours. »",
    "translationEn": "And say, \"My Lord, cause me to enter a sound entrance and to exit a sound exit and grant me from Yourself a supporting authority.\"",
    "themeFr": "Soutien & Vérité",
    "themeAr": "صدق ونصر",
    "surahRomanized": "Al-Isra",
    "surahArabic": "الإسراء"
  },
  {
    "surahNumber": 33,
    "ayahNumber": 41,
    "arabic": "يَا أَيُّهَا الَّذِينَ آمَنُوا اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا",
    "translationFr": "Ô vous qui croyez ! Évoquez Allah d’une façon abondante,",
    "translationEn": "O you who have believed, remember Allah with much remembrance.",
    "themeFr": "Évocation Abondante",
    "themeAr": "ذكر كثير",
    "surahRomanized": "Al-Ahzab",
    "surahArabic": "الأحزاب"
  },
  {
    "surahNumber": 18,
    "ayahNumber": 10,
    "arabic": "رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا",
    "translationFr": "« Ô notre Seigneur, donne-nous de Ta part une miséricorde; et assure-nous la droiture dans tout ce qui nous concerne ».",
    "translationEn": "Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.",
    "themeFr": "Miséricorde & Droiture",
    "themeAr": "رحمة ورشد",
    "surahRomanized": "Al-Kahf",
    "surahArabic": "الكهف"
  },
  {
    "surahNumber": 41,
    "ayahNumber": 34,
    "arabic": "ادْفَعْ بِالَّتِي هِيَ أَحْسَنُ فَإِذَا الَّذِي بَيْنَكَ وَبَيْنَهُ عَدَاوَةٌ كَأَنَّهُ وَلِيٌّ حَمِيمٌ",
    "translationFr": "Repousse [le mal] par ce qui est meilleur; et voilà que celui avec qui tu avais une animosité devient tel un ami chaleureux.",
    "translationEn": "Repel [evil] by that [deed] which is better; and thereupon the one whom between you and him is enmity [will become] as though he was a devoted friend.",
    "themeFr": "Bienveillance Supérieure",
    "themeAr": "دفع بالتي هي أحسن",
    "surahRomanized": "Fussilat",
    "surahArabic": "فصلت"
  },
  {
    "surahNumber": 16,
    "ayahNumber": 128,
    "arabic": "إِنَّ اللَّهَ مَعَ الَّذِينَ اتَّقَوا وَّالَّذِينَ هُم مُّحْسِنُونَ",
    "translationFr": "Certes, Allah est avec ceux qui [L’] ont craint avec piété et ceux qui sont bienfaisants.",
    "translationEn": "Indeed, Allah is with those who fear Him and those who are doers of good.",
    "themeFr": "Compagnie Divine",
    "themeAr": "معية الله",
    "surahRomanized": "An-Nahl",
    "surahArabic": "النحل"
  },
  {
    "surahNumber": 24,
    "ayahNumber": 35,
    "arabic": "اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ",
    "translationFr": "Allah est la Lumière des cieux et de la terre.",
    "translationEn": "Allah is the Light of the heavens and the earth.",
    "themeFr": "Lumière Divine",
    "themeAr": "نور على نور",
    "surahRomanized": "An-Nur",
    "surahArabic": "النور"
  },
  {
    "surahNumber": 57,
    "ayahNumber": 4,
    "arabic": "وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ ۚ وَاللَّهُ بِمَا تَعْمَلُونَ بَصِيرٌ",
    "translationFr": "Et Il est avec vous où que vous soyez. Et Allah observe parfaitement ce que vous faites.",
    "translationEn": "And He is with you wherever you are. And Allah, of what you do, is Seeing.",
    "themeFr": "Omniprésence d’Allah",
    "themeAr": "معية وقرب",
    "surahRomanized": "Al-Hadid",
    "surahArabic": "الحديد"
  },
  {
    "surahNumber": 50,
    "ayahNumber": 16,
    "arabic": "وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ الْوَرِيدِ",
    "translationFr": "et Nous sommes plus près de lui que sa veine jugulaire,",
    "translationEn": "and We are closer to him than [his] jugular vein.",
    "themeFr": "Proximité Absolue",
    "themeAr": "علم وقرب",
    "surahRomanized": "Qaf",
    "surahArabic": "ق"
  },
  {
    "surahNumber": 76,
    "ayahNumber": 3,
    "arabic": "إِنَّا هَدَيْنَاهُ السَّبِيلَ إِمَّا شَاكِرًا وَإِمَّا كَفُورًا",
    "translationFr": "Nous l’avons guidé dans le chemin, - qu’il soit reconnaissant ou ingrat -",
    "translationEn": "Indeed, We guided him to the way, be he grateful or be he ungrateful.",
    "themeFr": "Reconnaissance & Voie",
    "themeAr": "هداية وشكر",
    "surahRomanized": "Al-Insan",
    "surahArabic": "الإنسان"
  },
  {
    "surahNumber": 89,
    "ayahNumber": 27,
    "arabic": "يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً",
    "translationFr": "« Ô toi, âme apaisée, retourne vers ton Seigneur, satisfaite et agréée »",
    "translationEn": "[To the righteous it will be said], \"O reassured soul, return to your Lord, well-pleased and pleasing [to Him].\"",
    "themeFr": "L’Âme Apaisée",
    "themeAr": "نفس مطمئنة",
    "surahRomanized": "Al-Fajr",
    "surahArabic": "الفجر"
  },
  {
    "surahNumber": 112,
    "ayahNumber": 1,
    "arabic": "قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ",
    "translationFr": "Dis: « Il est Allah, Unique. Allah, Le Seul à être imploré pour ce que nous désirons. »",
    "translationEn": "Say, \"He is Allah, [who is] One, Allah, the Eternal Refuge.\"",
    "themeFr": "Unicité Pure (Tawhid)",
    "themeAr": "توحيد خالص",
    "surahRomanized": "Al-Ikhlas",
    "surahArabic": "الإخلاص"
  },
  {
    "surahNumber": 113,
    "ayahNumber": 1,
    "arabic": "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ",
    "translationFr": "Dis: « Je cherche protection auprès du Seigneur de l’aube naissante, »",
    "translationEn": "Say, \"I seek refuge in the Lord of daybreak.\"",
    "themeFr": "Refuge & Protection",
    "themeAr": "استعاذة وحفظ",
    "surahRomanized": "Al-Falaq",
    "surahArabic": "الفلق"
  },
  {
    "surahNumber": 114,
    "ayahNumber": 1,
    "arabic": "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۞ مَلِكِ النَّاسِ",
    "translationFr": "Dis: « Je cherche protection auprès du Seigneur des hommes, Le Souverain des hommes, »",
    "translationEn": "Say, \"I seek refuge in the Lord of mankind, The Sovereign of mankind,\"",
    "themeFr": "Seigneur des Hommes",
    "themeAr": "رب الناس",
    "surahRomanized": "An-Nas",
    "surahArabic": "الناس"
  }
];

/**
 * Deterministic picker for the verse of the day based on day of year
 */
export function getVerseOfTheDay(date: Date = new Date()): DailyVerse {
  // Day of year deterministic seed
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime() + (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60 * 1000;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  const index = Math.abs(dayOfYear) % CURATED_INSPIRATIONAL_VERSES.length;
  const item = { ...CURATED_INSPIRATIONAL_VERSES[index] };

  // Enrich with surah metadata if needed
  const meta = getSurahMeta(item.surahNumber);
  if (meta) {
    item.surahRomanized = meta.romanized;
    item.surahArabic = meta.arabic;
  }

  return item;
}
