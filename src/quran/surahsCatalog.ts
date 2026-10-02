export interface SurahMeta {
  number: number;
  romanized: string;
  arabic: string;
  english: string;
  french: string;
  ayahCount: number;
  type: 'meccan' | 'medinan';
  juz: number;
}

export const SURAHS_CATALOG: readonly SurahMeta[] = [
  {
    "number": 1,
    "romanized": "Al-Fatihah",
    "arabic": "الفاتحة",
    "english": "The Opening",
    "french": "L'Ouverture",
    "ayahCount": 7,
    "type": "meccan",
    "juz": 1
  },
  {
    "number": 2,
    "romanized": "Al-Baqarah",
    "arabic": "البقرة",
    "english": "The Cow",
    "french": "La Vache",
    "ayahCount": 286,
    "type": "medinan",
    "juz": 1
  },
  {
    "number": 3,
    "romanized": "Aal-i-Imran",
    "arabic": "آل عمران",
    "english": "Family of Imran",
    "french": "La Famille d'Imran",
    "ayahCount": 200,
    "type": "medinan",
    "juz": 3
  },
  {
    "number": 4,
    "romanized": "An-Nisa",
    "arabic": "النساء",
    "english": "The Women",
    "french": "Les Femmes",
    "ayahCount": 176,
    "type": "medinan",
    "juz": 4
  },
  {
    "number": 5,
    "romanized": "Al-Maidah",
    "arabic": "المائدة",
    "english": "The Table Spread",
    "french": "La Table servie",
    "ayahCount": 120,
    "type": "medinan",
    "juz": 6
  },
  {
    "number": 6,
    "romanized": "Al-Anam",
    "arabic": "الأنعام",
    "english": "The Cattle",
    "french": "Les Bestiaux",
    "ayahCount": 165,
    "type": "meccan",
    "juz": 7
  },
  {
    "number": 7,
    "romanized": "Al-Araf",
    "arabic": "الأعراف",
    "english": "The Heights",
    "french": "Les Murailles",
    "ayahCount": 206,
    "type": "meccan",
    "juz": 8
  },
  {
    "number": 8,
    "romanized": "Al-Anfal",
    "arabic": "الأنفال",
    "english": "The Spoils of War",
    "french": "Le Butin",
    "ayahCount": 75,
    "type": "medinan",
    "juz": 9
  },
  {
    "number": 9,
    "romanized": "At-Tawbah",
    "arabic": "التوبة",
    "english": "The Repentance",
    "french": "Le Repentir",
    "ayahCount": 129,
    "type": "medinan",
    "juz": 10
  },
  {
    "number": 10,
    "romanized": "Yunus",
    "arabic": "يونس",
    "english": "Jonah",
    "french": "Jonas",
    "ayahCount": 109,
    "type": "meccan",
    "juz": 11
  },
  {
    "number": 11,
    "romanized": "Hud",
    "arabic": "هود",
    "english": "Hud",
    "french": "Houd",
    "ayahCount": 123,
    "type": "meccan",
    "juz": 11
  },
  {
    "number": 12,
    "romanized": "Yusuf",
    "arabic": "يوسف",
    "english": "Joseph",
    "french": "Joseph",
    "ayahCount": 111,
    "type": "meccan",
    "juz": 12
  },
  {
    "number": 13,
    "romanized": "Ar-Rad",
    "arabic": "الرعد",
    "english": "The Thunder",
    "french": "Le Tonnerre",
    "ayahCount": 43,
    "type": "medinan",
    "juz": 13
  },
  {
    "number": 14,
    "romanized": "Ibrahim",
    "arabic": "إبراهيم",
    "english": "Abraham",
    "french": "Abraham",
    "ayahCount": 52,
    "type": "meccan",
    "juz": 13
  },
  {
    "number": 15,
    "romanized": "Al-Hijr",
    "arabic": "الحجر",
    "english": "The Rocky Tract",
    "french": "Al-Hijr",
    "ayahCount": 99,
    "type": "meccan",
    "juz": 14
  },
  {
    "number": 16,
    "romanized": "An-Nahl",
    "arabic": "النحل",
    "english": "The Bee",
    "french": "Les Abeilles",
    "ayahCount": 128,
    "type": "meccan",
    "juz": 14
  },
  {
    "number": 17,
    "romanized": "Al-Isra",
    "arabic": "الإسراء",
    "english": "The Night Journey",
    "french": "Le Voyage nocturne",
    "ayahCount": 111,
    "type": "meccan",
    "juz": 15
  },
  {
    "number": 18,
    "romanized": "Al-Kahf",
    "arabic": "الكهف",
    "english": "The Cave",
    "french": "La Caverne",
    "ayahCount": 110,
    "type": "meccan",
    "juz": 15
  },
  {
    "number": 19,
    "romanized": "Maryam",
    "arabic": "مريم",
    "english": "Mary",
    "french": "Marie",
    "ayahCount": 98,
    "type": "meccan",
    "juz": 16
  },
  {
    "number": 20,
    "romanized": "Ta-Ha",
    "arabic": "طه",
    "english": "Ta-Ha",
    "french": "Ta-Ha",
    "ayahCount": 135,
    "type": "meccan",
    "juz": 16
  },
  {
    "number": 21,
    "romanized": "Al-Anbya",
    "arabic": "الأنبياء",
    "english": "The Prophets",
    "french": "Les Prophètes",
    "ayahCount": 112,
    "type": "meccan",
    "juz": 17
  },
  {
    "number": 22,
    "romanized": "Al-Hajj",
    "arabic": "الحج",
    "english": "The Pilgrimage",
    "french": "Le Pèlerinage",
    "ayahCount": 78,
    "type": "medinan",
    "juz": 17
  },
  {
    "number": 23,
    "romanized": "Al-Muminun",
    "arabic": "المؤمنون",
    "english": "The Believers",
    "french": "Les Croyants",
    "ayahCount": 118,
    "type": "meccan",
    "juz": 18
  },
  {
    "number": 24,
    "romanized": "An-Nur",
    "arabic": "النور",
    "english": "The Light",
    "french": "La Lumière",
    "ayahCount": 64,
    "type": "medinan",
    "juz": 18
  },
  {
    "number": 25,
    "romanized": "Al-Furqan",
    "arabic": "الفرقان",
    "english": "The Criterion",
    "french": "Le Discernement",
    "ayahCount": 77,
    "type": "meccan",
    "juz": 18
  },
  {
    "number": 26,
    "romanized": "Ash-Shuara",
    "arabic": "الشعراء",
    "english": "The Poets",
    "french": "Les Poètes",
    "ayahCount": 227,
    "type": "meccan",
    "juz": 19
  },
  {
    "number": 27,
    "romanized": "An-Naml",
    "arabic": "النمل",
    "english": "The Ant",
    "french": "Les Fourmis",
    "ayahCount": 93,
    "type": "meccan",
    "juz": 19
  },
  {
    "number": 28,
    "romanized": "Al-Qasas",
    "arabic": "القصص",
    "english": "The Stories",
    "french": "Le Récit",
    "ayahCount": 88,
    "type": "meccan",
    "juz": 20
  },
  {
    "number": 29,
    "romanized": "Al-Ankabut",
    "arabic": "العنكبوت",
    "english": "The Spider",
    "french": "L'Araignée",
    "ayahCount": 69,
    "type": "meccan",
    "juz": 20
  },
  {
    "number": 30,
    "romanized": "Ar-Rum",
    "arabic": "الروم",
    "english": "The Romans",
    "french": "Les Romains",
    "ayahCount": 60,
    "type": "meccan",
    "juz": 21
  },
  {
    "number": 31,
    "romanized": "Luqman",
    "arabic": "لقمان",
    "english": "Luqman",
    "french": "Luqman",
    "ayahCount": 34,
    "type": "meccan",
    "juz": 21
  },
  {
    "number": 32,
    "romanized": "As-Sajdah",
    "arabic": "السجدة",
    "english": "The Prostration",
    "french": "La Prosternation",
    "ayahCount": 30,
    "type": "meccan",
    "juz": 21
  },
  {
    "number": 33,
    "romanized": "Al-Ahzab",
    "arabic": "الأحزاب",
    "english": "The Combined Forces",
    "french": "Les Coalisés",
    "ayahCount": 73,
    "type": "medinan",
    "juz": 21
  },
  {
    "number": 34,
    "romanized": "Saba",
    "arabic": "سبأ",
    "english": "Sheba",
    "french": "Saba",
    "ayahCount": 54,
    "type": "meccan",
    "juz": 22
  },
  {
    "number": 35,
    "romanized": "Fatir",
    "arabic": "فاطر",
    "english": "Originator",
    "french": "Le Créateur",
    "ayahCount": 45,
    "type": "meccan",
    "juz": 22
  },
  {
    "number": 36,
    "romanized": "Ya-Sin",
    "arabic": "يس",
    "english": "Ya-Sin",
    "french": "Ya-Sin",
    "ayahCount": 83,
    "type": "meccan",
    "juz": 22
  },
  {
    "number": 37,
    "romanized": "As-Saffat",
    "arabic": "الصافات",
    "english": "Those Who Set the Ranks",
    "french": "Les Rangées",
    "ayahCount": 182,
    "type": "meccan",
    "juz": 23
  },
  {
    "number": 38,
    "romanized": "Sad",
    "arabic": "ص",
    "english": "Sad",
    "french": "Sad",
    "ayahCount": 88,
    "type": "meccan",
    "juz": 23
  },
  {
    "number": 39,
    "romanized": "Az-Zumar",
    "arabic": "الزمر",
    "english": "The Throngs",
    "french": "Les Groupes",
    "ayahCount": 75,
    "type": "meccan",
    "juz": 23
  },
  {
    "number": 40,
    "romanized": "Ghafir",
    "arabic": "غافر",
    "english": "The Forgiver",
    "french": "Le Pardonneur",
    "ayahCount": 85,
    "type": "meccan",
    "juz": 24
  },
  {
    "number": 41,
    "romanized": "Fussilat",
    "arabic": "فصلت",
    "english": "Explained in Detail",
    "french": "Les Versets détaillés",
    "ayahCount": 54,
    "type": "meccan",
    "juz": 24
  },
  {
    "number": 42,
    "romanized": "Ash-Shura",
    "arabic": "الشورى",
    "english": "The Consultation",
    "french": "La Consultation",
    "ayahCount": 53,
    "type": "meccan",
    "juz": 25
  },
  {
    "number": 43,
    "romanized": "Az-Zukhruf",
    "arabic": "الزخرف",
    "english": "The Ornaments of Gold",
    "french": "L'Ornement",
    "ayahCount": 89,
    "type": "meccan",
    "juz": 25
  },
  {
    "number": 44,
    "romanized": "Ad-Dukhan",
    "arabic": "الدخان",
    "english": "The Smoke",
    "french": "La Fumée",
    "ayahCount": 59,
    "type": "meccan",
    "juz": 25
  },
  {
    "number": 45,
    "romanized": "Al-Jathiyah",
    "arabic": "الجاثية",
    "english": "The Crouching",
    "french": "L'Agenouillée",
    "ayahCount": 37,
    "type": "meccan",
    "juz": 25
  },
  {
    "number": 46,
    "romanized": "Al-Ahqaf",
    "arabic": "الأحقاف",
    "english": "The Wind-Curved Sandhills",
    "french": "Al-Ahqaf",
    "ayahCount": 35,
    "type": "meccan",
    "juz": 26
  },
  {
    "number": 47,
    "romanized": "Muhammad",
    "arabic": "محمد",
    "english": "Muhammad",
    "french": "Muhammad",
    "ayahCount": 38,
    "type": "medinan",
    "juz": 26
  },
  {
    "number": 48,
    "romanized": "Al-Fath",
    "arabic": "الفتح",
    "english": "The Victory",
    "french": "La Victoire éclatante",
    "ayahCount": 29,
    "type": "medinan",
    "juz": 26
  },
  {
    "number": 49,
    "romanized": "Al-Hujurat",
    "arabic": "الحجرات",
    "english": "The Rooms",
    "french": "Les Appartements",
    "ayahCount": 18,
    "type": "medinan",
    "juz": 26
  },
  {
    "number": 50,
    "romanized": "Qaf",
    "arabic": "ق",
    "english": "Qaf",
    "french": "Qaf",
    "ayahCount": 45,
    "type": "meccan",
    "juz": 26
  },
  {
    "number": 51,
    "romanized": "Adh-Dhariyat",
    "arabic": "الذاريات",
    "english": "The Winnowing Winds",
    "french": "Qui éparpillent",
    "ayahCount": 60,
    "type": "meccan",
    "juz": 26
  },
  {
    "number": 52,
    "romanized": "At-Tur",
    "arabic": "الطور",
    "english": "The Mount",
    "french": "Le Mont",
    "ayahCount": 49,
    "type": "meccan",
    "juz": 27
  },
  {
    "number": 53,
    "romanized": "An-Najm",
    "arabic": "النجم",
    "english": "The Star",
    "french": "L'Étoile",
    "ayahCount": 62,
    "type": "meccan",
    "juz": 27
  },
  {
    "number": 54,
    "romanized": "Al-Qamar",
    "arabic": "القمر",
    "english": "The Moon",
    "french": "La Lune",
    "ayahCount": 55,
    "type": "meccan",
    "juz": 27
  },
  {
    "number": 55,
    "romanized": "Ar-Rahman",
    "arabic": "الرحمن",
    "english": "The Beneficent",
    "french": "Le Tout Miséricordieux",
    "ayahCount": 78,
    "type": "medinan",
    "juz": 27
  },
  {
    "number": 56,
    "romanized": "Al-Waqiah",
    "arabic": "الواقعة",
    "english": "The Inevitable",
    "french": "L'Événement",
    "ayahCount": 96,
    "type": "meccan",
    "juz": 27
  },
  {
    "number": 57,
    "romanized": "Al-Hadid",
    "arabic": "الحديد",
    "english": "The Iron",
    "french": "Le Fer",
    "ayahCount": 29,
    "type": "medinan",
    "juz": 27
  },
  {
    "number": 58,
    "romanized": "Al-Mujadilah",
    "arabic": "المجادلة",
    "english": "The Pleading Woman",
    "french": "La Discussion",
    "ayahCount": 22,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 59,
    "romanized": "Al-Hashr",
    "arabic": "الحشر",
    "english": "The Exile",
    "french": "L'Exode",
    "ayahCount": 24,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 60,
    "romanized": "Al-Mumtahanah",
    "arabic": "الممتحنة",
    "english": "She That Is To Be Examined",
    "french": "L'Éprouvée",
    "ayahCount": 13,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 61,
    "romanized": "As-Saff",
    "arabic": "الصف",
    "english": "The Ranks",
    "french": "Le Rang",
    "ayahCount": 14,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 62,
    "romanized": "Al-Jumuah",
    "arabic": "الجمعة",
    "english": "The Congregation",
    "french": "Le Vendredi",
    "ayahCount": 11,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 63,
    "romanized": "Al-Munafiqun",
    "arabic": "المنافقون",
    "english": "The Hypocrites",
    "french": "Les Hypocrites",
    "ayahCount": 11,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 64,
    "romanized": "At-Taghabun",
    "arabic": "التغابن",
    "english": "The Mutual Disillusion",
    "french": "La Grande Perte",
    "ayahCount": 18,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 65,
    "romanized": "At-Talaq",
    "arabic": "الطلاق",
    "english": "The Divorce",
    "french": "Le Divorce",
    "ayahCount": 12,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 66,
    "romanized": "At-Tahrim",
    "arabic": "التحريم",
    "english": "The Prohibition",
    "french": "L'Interdiction",
    "ayahCount": 12,
    "type": "medinan",
    "juz": 28
  },
  {
    "number": 67,
    "romanized": "Al-Mulk",
    "arabic": "الملك",
    "english": "The Sovereignty",
    "french": "La Royauté",
    "ayahCount": 30,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 68,
    "romanized": "Al-Qalam",
    "arabic": "القلم",
    "english": "The Pen",
    "french": "La Plume",
    "ayahCount": 52,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 69,
    "romanized": "Al-Haqqah",
    "arabic": "الحاقة",
    "english": "The Reality",
    "french": "L'Inévitable",
    "ayahCount": 52,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 70,
    "romanized": "Al-Maarij",
    "arabic": "المعارج",
    "english": "The Ascending Stairways",
    "french": "Les Voies d'ascension",
    "ayahCount": 44,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 71,
    "romanized": "Nuh",
    "arabic": "نوح",
    "english": "Noah",
    "french": "Noé",
    "ayahCount": 28,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 72,
    "romanized": "Al-Jinn",
    "arabic": "الجن",
    "english": "The Jinn",
    "french": "Les Djinns",
    "ayahCount": 28,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 73,
    "romanized": "Al-Muzzammil",
    "arabic": "المزمل",
    "english": "The Enshrouded One",
    "french": "L'Enveloppé",
    "ayahCount": 20,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 74,
    "romanized": "Al-Muddaththir",
    "arabic": "المدثر",
    "english": "The Cloaked One",
    "french": "Le Revêtu d'un manteau",
    "ayahCount": 56,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 75,
    "romanized": "Al-Qiyamah",
    "arabic": "القيامة",
    "english": "The Resurrection",
    "french": "La Résurrection",
    "ayahCount": 40,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 76,
    "romanized": "Al-Insan",
    "arabic": "الإنسان",
    "english": "Man",
    "french": "L'Homme",
    "ayahCount": 31,
    "type": "medinan",
    "juz": 29
  },
  {
    "number": 77,
    "romanized": "Al-Mursalat",
    "arabic": "المرسلات",
    "english": "The Emissaries",
    "french": "Les Envoyés",
    "ayahCount": 50,
    "type": "meccan",
    "juz": 29
  },
  {
    "number": 78,
    "romanized": "An-Naba",
    "arabic": "النبأ",
    "english": "The Announcement",
    "french": "La Nouvelle",
    "ayahCount": 40,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 79,
    "romanized": "An-Naziat",
    "arabic": "النازعات",
    "english": "Those Who Drag Forth",
    "french": "Les Anges qui arrachent",
    "ayahCount": 46,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 80,
    "romanized": "Abasa",
    "arabic": "عبس",
    "english": "He Frowned",
    "french": "Il s'est renfrogné",
    "ayahCount": 42,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 81,
    "romanized": "At-Takwir",
    "arabic": "التكوير",
    "english": "The Folding Up",
    "french": "L'Obscurcissement",
    "ayahCount": 29,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 82,
    "romanized": "Al-Infitar",
    "arabic": "الإنفطار",
    "english": "The Cleaving",
    "french": "La Rupture",
    "ayahCount": 19,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 83,
    "romanized": "Al-Mutaffifin",
    "arabic": "المطففين",
    "english": "Defrauding",
    "french": "Les Fraudeurs",
    "ayahCount": 36,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 84,
    "romanized": "Al-Inshiqaq",
    "arabic": "الإنشقاق",
    "english": "The Splitting Open",
    "french": "La Déchirure",
    "ayahCount": 25,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 85,
    "romanized": "Al-Buruj",
    "arabic": "البروج",
    "english": "The Mansions of the Stars",
    "french": "Les Constellations",
    "ayahCount": 22,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 86,
    "romanized": "At-Tariq",
    "arabic": "الطارق",
    "english": "The Morning Star",
    "french": "L'Astre nocturne",
    "ayahCount": 17,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 87,
    "romanized": "Al-Ala",
    "arabic": "الأعلى",
    "english": "The Most High",
    "french": "Le Très-Haut",
    "ayahCount": 19,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 88,
    "romanized": "Al-Ghashiyah",
    "arabic": "الغاشية",
    "english": "The Overwhelming",
    "french": "L'Enveloppante",
    "ayahCount": 26,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 89,
    "romanized": "Al-Fajr",
    "arabic": "الفجر",
    "english": "The Dawn",
    "french": "L'Aube",
    "ayahCount": 30,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 90,
    "romanized": "Al-Balad",
    "arabic": "البلد",
    "english": "The City",
    "french": "La Cité",
    "ayahCount": 20,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 91,
    "romanized": "Ash-Shams",
    "arabic": "الشمس",
    "english": "The Sun",
    "french": "Le Soleil",
    "ayahCount": 15,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 92,
    "romanized": "Al-Layl",
    "arabic": "الليل",
    "english": "The Night",
    "french": "La Nuit",
    "ayahCount": 21,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 93,
    "romanized": "Ad-Duhaa",
    "arabic": "الضحى",
    "english": "The Morning Hours",
    "french": "Le Jour montant",
    "ayahCount": 11,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 94,
    "romanized": "Ash-Sharh",
    "arabic": "الشرح",
    "english": "The Relief",
    "french": "L'Ouverture",
    "ayahCount": 8,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 95,
    "romanized": "At-Tin",
    "arabic": "التين",
    "english": "The Fig",
    "french": "Le Figuier",
    "ayahCount": 8,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 96,
    "romanized": "Al-Alaq",
    "arabic": "العلق",
    "english": "The Clot",
    "french": "L'Adhérence",
    "ayahCount": 19,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 97,
    "romanized": "Al-Qadr",
    "arabic": "القدر",
    "english": "The Power",
    "french": "La Destinée",
    "ayahCount": 5,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 98,
    "romanized": "Al-Bayyinah",
    "arabic": "البينة",
    "english": "The Clear Proof",
    "french": "La Preuve",
    "ayahCount": 8,
    "type": "medinan",
    "juz": 30
  },
  {
    "number": 99,
    "romanized": "Az-Zalzalah",
    "arabic": "الزلزلة",
    "english": "The Earthquake",
    "french": "La Secousse",
    "ayahCount": 8,
    "type": "medinan",
    "juz": 30
  },
  {
    "number": 100,
    "romanized": "Al-Adiyat",
    "arabic": "العاديات",
    "english": "The Courser",
    "french": "Les Coursiers",
    "ayahCount": 11,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 101,
    "romanized": "Al-Qariah",
    "arabic": "القارعة",
    "english": "The Calamity",
    "french": "Le Fracas",
    "ayahCount": 11,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 102,
    "romanized": "At-Takathur",
    "arabic": "التكاثر",
    "english": "Rivalry in World Increase",
    "french": "La Course aux richesses",
    "ayahCount": 8,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 103,
    "romanized": "Al-Asr",
    "arabic": "العصر",
    "english": "The Declining Day",
    "french": "Le Temps",
    "ayahCount": 3,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 104,
    "romanized": "Al-Humazah",
    "arabic": "الهمزة",
    "english": "The Traducer",
    "french": "Les Calomniateurs",
    "ayahCount": 9,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 105,
    "romanized": "Al-Fil",
    "arabic": "الفيل",
    "english": "The Elephant",
    "french": "L'Éléphant",
    "ayahCount": 5,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 106,
    "romanized": "Quraysh",
    "arabic": "قريش",
    "english": "Quraysh",
    "french": "Quraïsh",
    "ayahCount": 4,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 107,
    "romanized": "Al-Maun",
    "arabic": "الماعون",
    "english": "Small Kindnesses",
    "french": "L'Ustensile",
    "ayahCount": 7,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 108,
    "romanized": "Al-Kawthar",
    "arabic": "الكوثر",
    "english": "The Abundance",
    "french": "L'Abondance",
    "ayahCount": 3,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 109,
    "romanized": "Al-Kafirun",
    "arabic": "الكافرون",
    "english": "The Disbelievers",
    "french": "Les Infidèles",
    "ayahCount": 6,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 110,
    "romanized": "An-Nasr",
    "arabic": "النصر",
    "english": "The Help",
    "french": "Les Secours",
    "ayahCount": 3,
    "type": "medinan",
    "juz": 30
  },
  {
    "number": 111,
    "romanized": "Al-Masad",
    "arabic": "المسد",
    "english": "The Palm Fiber",
    "french": "Les Fibres",
    "ayahCount": 5,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 112,
    "romanized": "Al-Ikhlas",
    "arabic": "الإخلاص",
    "english": "Sincerity",
    "french": "Le Monothéisme pur",
    "ayahCount": 4,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 113,
    "romanized": "Al-Falaq",
    "arabic": "الفلق",
    "english": "The Daybreak",
    "french": "L'Aube naissante",
    "ayahCount": 5,
    "type": "meccan",
    "juz": 30
  },
  {
    "number": 114,
    "romanized": "An-Nas",
    "arabic": "الناس",
    "english": "Mankind",
    "french": "Les Hommes",
    "ayahCount": 6,
    "type": "meccan",
    "juz": 30
  }
] as const;

export function getSurahMeta(number: number): SurahMeta | undefined {
  return SURAHS_CATALOG.find(s => s.number === number);
}

export const getSurahByNumber = getSurahMeta;
