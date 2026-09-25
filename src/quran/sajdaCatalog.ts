// Canonical 15 Sajda (Prostration) verses of the Holy Quran with full Arabic text and translations
export interface SajdaItem {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  surahNameAr: string;
  surahNameFr: string;
  isObligatory: boolean;
  juzNumber: number;
  arabicText: string;
  translationFr: string;
  translationEn: string;
}

export const SAJDA_CATALOG: SajdaItem[] = [
  {
    "id": 1,
    "surahNumber": 7,
    "ayahNumber": 206,
    "surahName": "Al-Araf",
    "surahNameAr": "الأعراف",
    "surahNameFr": "Les Murailles",
    "isObligatory": false,
    "juzNumber": 9,
    "arabicText": "إِنَّ ٱلَّذِينَ عِندَ رَبِّكَ لَا يَسْتَكْبِرُونَ عَنْ عِبَادَتِهِۦ وَيُسَبِّحُونَهُۥ وَلَهُۥ يَسْجُدُونَ ۩",
    "translationFr": "Ceux qui sont auprès de ton Seigneur [les anges] ne dédaignent pas de L'adorer. Ils Le glorifient et se prosternent devant Lui.",
    "translationEn": "Indeed, those who are near your Lord are not prevented by arrogance from His worship, and they exalt Him, and to Him they prostrate."
  },
  {
    "id": 2,
    "surahNumber": 13,
    "ayahNumber": 15,
    "surahName": "Ar-Rad",
    "surahNameAr": "الرعد",
    "surahNameFr": "Le Tonnerre",
    "isObligatory": false,
    "juzNumber": 13,
    "arabicText": "وَلِلَّهِ يَسْجُدُ مَن فِى ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ طَوْعًۭا وَكَرْهًۭا وَظِلَٰلُهُم بِٱلْغُدُوِّ وَٱلْءَاصَالِ ۩",
    "translationFr": "Et c'est à Allah que se prosternent, bon gré mal gré, tous ceux qui sont dans les cieux et sur la terre, ainsi que leurs ombres, au début et à la fin de la journée.",
    "translationEn": "And to Allah prostrates whoever is within the heavens and the earth, willingly or by compulsion, and their shadows [as well] in the mornings and the afternoons."
  },
  {
    "id": 3,
    "surahNumber": 16,
    "ayahNumber": 50,
    "surahName": "An-Nahl",
    "surahNameAr": "النحل",
    "surahNameFr": "Les Abeilles",
    "isObligatory": false,
    "juzNumber": 14,
    "arabicText": "يَخَافُونَ رَبَّهُم مِّن فَوْقِهِمْ وَيَفْعَلُونَ مَا يُؤْمَرُونَ ۩",
    "translationFr": "Ils craignent leur Seigneur, au-dessus d'eux, et font ce qui leur est commandé.",
    "translationEn": "They fear their Lord above them, and they do what they are commanded."
  },
  {
    "id": 4,
    "surahNumber": 17,
    "ayahNumber": 109,
    "surahName": "Al-Isra",
    "surahNameAr": "الإسراء",
    "surahNameFr": "Le Voyage nocturne",
    "isObligatory": false,
    "juzNumber": 15,
    "arabicText": "وَيَخِرُّونَ لِلْأَذْقَانِ يَبْكُونَ وَيَزِيدُهُمْ خُشُوعًۭا ۩",
    "translationFr": "Et ils tombent sur leur menton, pleurant, et cela augmente leur humilité.",
    "translationEn": "And they fall upon their faces weeping, and the Qur'an increases them in humble submission."
  },
  {
    "id": 5,
    "surahNumber": 19,
    "ayahNumber": 58,
    "surahName": "Maryam",
    "surahNameAr": "مريم",
    "surahNameFr": "Marie",
    "isObligatory": false,
    "juzNumber": 16,
    "arabicText": "أُو۟لَٰٓئِكَ ٱلَّذِينَ أَنْعَمَ ٱللَّهُ عَلَيْهِم مِّنَ ٱلنَّبِيِّۦنَ مِن ذُرِّيَّةِ ءَادَمَ وَمِمَّنْ حَمَلْنَا مَعَ نُوحٍۢ وَمِن ذُرِّيَّةِ إِبْرَٰهِيمَ وَإِسْرَٰٓءِيلَ وَمِمَّنْ هَدَيْنَا وَٱجْتَبَيْنَآ ۚ إِذَا تُتْلَىٰ عَلَيْهِمْ ءَايَٰتُ ٱلرَّحْمَٰنِ خَرُّوا۟ سُجَّدًۭا وَبُكِيًّۭا ۩",
    "translationFr": "Voilà ceux qu'Allah a comblés de faveurs, parmi les prophètes, parmi les descendants d'Adam, et aussi parmi ceux que Nous avons transportés en compagnie de Noé, et parmi la descendance d'Abraham et d'Israël, et parmi ceux que Nous avons guidés et choisis. Quand les versets du Tout Miséricordieux leur étaient récités, ils tombaient prosternés en pleurant.",
    "translationEn": "Those were the ones upon whom Allah bestowed favor from among the prophets of the descendants of Adam and of those We carried [in the ship] with Noah, and of the descendants of Abraham and Israel, and of those whom We guided and chose. When the verses of the Most Merciful were recited to them, they fell in prostration and weeping."
  },
  {
    "id": 6,
    "surahNumber": 22,
    "ayahNumber": 18,
    "surahName": "Al-Hajj",
    "surahNameAr": "الحج",
    "surahNameFr": "Le Pèlerinage",
    "isObligatory": false,
    "juzNumber": 17,
    "arabicText": "أَلَمْ تَرَ أَنَّ ٱللَّهَ يَسْجُدُ لَهُۥ مَن فِى ٱلسَّمَٰوَٰتِ وَمَن فِى ٱلْأَرْضِ وَٱلشَّمْسُ وَٱلْقَمَرُ وَٱلنُّجُومُ وَٱلْجِبَالُ وَٱلشَّجَرُ وَٱلدَّوَآبُّ وَكَثِيرٌۭ مِّنَ ٱلنَّاسِ ۖ وَكَثِيرٌ حَقَّ عَلَيْهِ ٱلْعَذَابُ ۗ وَمَن يُهِنِ ٱللَّهُ فَمَا لَهُۥ مِن مُّكْرِمٍ ۚ إِنَّ ٱللَّهَ يَفْعَلُ مَا يَشَآءُ ۩",
    "translationFr": "N'as-tu pas vu que c'est devant Allah que se prosternent tous ceux qui sont dans les cieux et tous ceux qui sont sur la terre, le soleil, la lune, les étoiles, les montagnes, les arbres, les animaux, ainsi que beaucoup de gens? Il y en a aussi beaucoup qui méritent le châtiment. Et quiconque Allah avilit n'a personne pour l'honorer, car Allah fait ce qu'il veut.",
    "translationEn": "Do you not see that to Allah prostrates whoever is in the heavens and whoever is on the earth and the sun, the moon, the stars, the mountains, the trees, the moving creatures and many of the people? But upon many the punishment has been justified. And he whom Allah humiliates - for him there is no bestower of honor. Indeed, Allah does what He wills."
  },
  {
    "id": 7,
    "surahNumber": 22,
    "ayahNumber": 77,
    "surahName": "Al-Hajj",
    "surahNameAr": "الحج",
    "surahNameFr": "Le Pèlerinage",
    "isObligatory": false,
    "juzNumber": 17,
    "arabicText": "يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱرْكَعُوا۟ وَٱسْجُدُوا۟ وَٱعْبُدُوا۟ رَبَّكُمْ وَٱفْعَلُوا۟ ٱلْخَيْرَ لَعَلَّكُمْ تُفْلِحُونَ ۩",
    "translationFr": "O vous qui croyez! Inclinez-vous, prosternez-vous, adorez votre Seigneur, et faites le bien. Peut-être réussirez vous!",
    "translationEn": "O you who have believed, bow and prostrate and worship your Lord and do good - that you may succeed."
  },
  {
    "id": 8,
    "surahNumber": 25,
    "ayahNumber": 60,
    "surahName": "Al-Furqan",
    "surahNameAr": "الفرقان",
    "surahNameFr": "Le Discernement",
    "isObligatory": false,
    "juzNumber": 19,
    "arabicText": "وَإِذَا قِيلَ لَهُمُ ٱسْجُدُوا۟ لِلرَّحْمَٰنِ قَالُوا۟ وَمَا ٱلرَّحْمَٰنُ أَنَسْجُدُ لِمَا تَأْمُرُنَا وَزَادَهُمْ نُفُورًۭا ۩",
    "translationFr": "Et quand on leur dit: «Prosternez-vous devant le Tout Miséricordieux», ils disent: «Qu'est-ce donc que le Tout Miséricordieux? Allons-nous nous prosterner devant ce que tu nous commandes?» - Et cela accroît leur répulsion.",
    "translationEn": "And when it is said to them, \"Prostrate to the Most Merciful,\" they say, \"And what is the Most Merciful? Should we prostrate to that which you order us?\" And it increases them in aversion."
  },
  {
    "id": 9,
    "surahNumber": 27,
    "ayahNumber": 26,
    "surahName": "An-Naml",
    "surahNameAr": "النمل",
    "surahNameFr": "Les Fourmis",
    "isObligatory": false,
    "juzNumber": 19,
    "arabicText": "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ رَبُّ ٱلْعَرْشِ ٱلْعَظِيمِ ۩",
    "translationFr": "Allah! Point de divinité à part Lui, le Seigneur du Trône Immense.",
    "translationEn": "Allah - there is no deity except Him, Lord of the Great Throne.\""
  },
  {
    "id": 10,
    "surahNumber": 32,
    "ayahNumber": 15,
    "surahName": "As-Sajdah",
    "surahNameAr": "السجدة",
    "surahNameFr": "La Prosternation",
    "isObligatory": true,
    "juzNumber": 21,
    "arabicText": "إِنَّمَا يُؤْمِنُ بِـَٔايَٰتِنَا ٱلَّذِينَ إِذَا ذُكِّرُوا۟ بِهَا خَرُّوا۟ سُجَّدًۭا وَسَبَّحُوا۟ بِحَمْدِ رَبِّهِمْ وَهُمْ لَا يَسْتَكْبِرُونَ ۩",
    "translationFr": "Seuls croient en Nos versets ceux qui, lorsqu'on les leur rappelle, tombent prosternés et, par des louanges à leur Seigneur, célèbrent Sa gloire et ne s'enflent pas d'orgueil.",
    "translationEn": "Only those believe in Our verses who, when they are reminded by them, fall down in prostration and exalt [Allah] with praise of their Lord, and they are not arrogant."
  },
  {
    "id": 11,
    "surahNumber": 38,
    "ayahNumber": 24,
    "surahName": "Sad",
    "surahNameAr": "ص",
    "surahNameFr": "Sad",
    "isObligatory": false,
    "juzNumber": 23,
    "arabicText": "قَالَ لَقَدْ ظَلَمَكَ بِسُؤَالِ نَعْجَتِكَ إِلَىٰ نِعَاجِهِۦ ۖ وَإِنَّ كَثِيرًۭا مِّنَ ٱلْخُلَطَآءِ لَيَبْغِى بَعْضُهُمْ عَلَىٰ بَعْضٍ إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ وَقَلِيلٌۭ مَّا هُمْ ۗ وَظَنَّ دَاوُۥدُ أَنَّمَا فَتَنَّٰهُ فَٱسْتَغْفَرَ رَبَّهُۥ وَخَرَّ رَاكِعًۭا وَأَنَابَ ۩",
    "translationFr": "Il [David] dit: «Il a été certes injuste envers toi en demandant de joindre ta brebis à ses brebis». Beaucoup de gens transgressent les droits de leurs associés, sauf ceux qui croient et accomplissent les bonnes œuvres - cependant ils sont bien rares -. Et David pensa alors que Nous l'avions mis à l'épreuve. Il demanda donc pardon à son Seigneur et tomba prosterné et se repentit.",
    "translationEn": "[David] said, \"He has certainly wronged you in demanding your ewe [in addition] to his ewes. And indeed, many associates oppress one another, except for those who believe and do righteous deeds - and few are they.\" And David became certain that We had tried him, and he asked forgiveness of his Lord and fell down bowing [in prostration] and turned in repentance [to Allah]."
  },
  {
    "id": 12,
    "surahNumber": 41,
    "ayahNumber": 38,
    "surahName": "Fussilat",
    "surahNameAr": "فصلت",
    "surahNameFr": "Les Versets détaillés",
    "isObligatory": true,
    "juzNumber": 24,
    "arabicText": "فَإِنِ ٱسْتَكْبَرُوا۟ فَٱلَّذِينَ عِندَ رَبِّكَ يُسَبِّحُونَ لَهُۥ بِٱلَّيْلِ وَٱلنَّهَارِ وَهُمْ لَا يَسْـَٔمُونَ ۩",
    "translationFr": "Mais s'ils s'enflent d'orgueil... ceux qui sont auprès de ton Seigneur [les Anges] Le glorifient, nuit et jour, sans jamais se lasser!",
    "translationEn": "But if they are arrogant - then those who are near your Lord exalt Him by night and by day, and they do not become weary."
  },
  {
    "id": 13,
    "surahNumber": 53,
    "ayahNumber": 62,
    "surahName": "An-Najm",
    "surahNameAr": "النجم",
    "surahNameFr": "L'Étoile",
    "isObligatory": true,
    "juzNumber": 27,
    "arabicText": "فَٱسْجُدُوا۟ لِلَّهِ وَٱعْبُدُوا۟ ۩",
    "translationFr": "Prosternez-vous donc à Allah et adorez-Le.",
    "translationEn": "So prostrate to Allah and worship [Him]."
  },
  {
    "id": 14,
    "surahNumber": 84,
    "ayahNumber": 21,
    "surahName": "Al-Inshiqaq",
    "surahNameAr": "الإنشقاق",
    "surahNameFr": "La Déchirure",
    "isObligatory": false,
    "juzNumber": 30,
    "arabicText": "وَإِذَا قُرِئَ عَلَيْهِمُ ٱلْقُرْءَانُ لَا يَسْجُدُونَ ۩",
    "translationFr": "et à ne pas se prosterner quand le Coran leur est lu?",
    "translationEn": "And when the Qur'an is recited to them, they do not prostrate [to Allah]?"
  },
  {
    "id": 15,
    "surahNumber": 96,
    "ayahNumber": 19,
    "surahName": "Al-Alaq",
    "surahNameAr": "العلق",
    "surahNameFr": "L'Adhérence",
    "isObligatory": true,
    "juzNumber": 30,
    "arabicText": "كَلَّا لَا تُطِعْهُ وَٱسْجُدْ وَٱقْتَرِب ۩",
    "translationFr": "Non! Ne lui obéis pas; mais prosterne-toi et rapproche-toi.",
    "translationEn": "No! Do not obey him. But prostrate and draw near [to Allah]."
  }
];

export function isSajdaAyah(surahNumber: number, ayahNumber: number): SajdaItem | undefined {
  return SAJDA_CATALOG.find(
    (s) => s.surahNumber === surahNumber && s.ayahNumber === ayahNumber
  );
}
