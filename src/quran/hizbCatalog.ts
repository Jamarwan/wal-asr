// Canonical 60 Hizb Catalog of the Holy Quran
export interface HizbMeta {
  hizbNumber: number;
  juzNumber: number;
  start: {
    surah: number;
    ayah: number;
  };
  surahName: string;
  surahNameAr: string;
}

export const HIZB_CATALOG: HizbMeta[] = [
  { hizbNumber: 1, juzNumber: 1, start: { surah: 1, ayah: 1 }, surahName: 'Al-Fatihah', surahNameAr: 'الفاتحة' },
  { hizbNumber: 2, juzNumber: 1, start: { surah: 2, ayah: 75 }, surahName: 'Al-Baqarah', surahNameAr: 'البقرة' },
  { hizbNumber: 3, juzNumber: 2, start: { surah: 2, ayah: 142 }, surahName: 'Al-Baqarah', surahNameAr: 'البقرة' },
  { hizbNumber: 4, juzNumber: 2, start: { surah: 2, ayah: 203 }, surahName: 'Al-Baqarah', surahNameAr: 'البقرة' },
  { hizbNumber: 5, juzNumber: 3, start: { surah: 2, ayah: 253 }, surahName: 'Al-Baqarah', surahNameAr: 'البقرة' },
  { hizbNumber: 6, juzNumber: 3, start: { surah: 3, ayah: 15 }, surahName: 'Aal-i-Imran', surahNameAr: 'آل عمران' },
  { hizbNumber: 7, juzNumber: 4, start: { surah: 3, ayah: 93 }, surahName: 'Aal-i-Imran', surahNameAr: 'آل عمران' },
  { hizbNumber: 8, juzNumber: 4, start: { surah: 3, ayah: 171 }, surahName: 'Aal-i-Imran', surahNameAr: 'آل عمران' },
  { hizbNumber: 9, juzNumber: 5, start: { surah: 4, ayah: 24 }, surahName: 'An-Nisa', surahNameAr: 'النساء' },
  { hizbNumber: 10, juzNumber: 5, start: { surah: 4, ayah: 88 }, surahName: 'An-Nisa', surahNameAr: 'النساء' },
  { hizbNumber: 11, juzNumber: 6, start: { surah: 4, ayah: 148 }, surahName: 'An-Nisa', surahNameAr: 'النساء' },
  { hizbNumber: 12, juzNumber: 6, start: { surah: 5, ayah: 27 }, surahName: 'Al-Maidah', surahNameAr: 'المائدة' },
  { hizbNumber: 13, juzNumber: 7, start: { surah: 5, ayah: 82 }, surahName: 'Al-Maidah', surahNameAr: 'المائدة' },
  { hizbNumber: 14, juzNumber: 7, start: { surah: 6, ayah: 36 }, surahName: "Al-An'am", surahNameAr: 'الأنعام' },
  { hizbNumber: 15, juzNumber: 8, start: { surah: 6, ayah: 111 }, surahName: "Al-An'am", surahNameAr: 'الأنعام' },
  { hizbNumber: 16, juzNumber: 8, start: { surah: 7, ayah: 1 }, surahName: "Al-A'raf", surahNameAr: 'الأعراف' },
  { hizbNumber: 17, juzNumber: 9, start: { surah: 7, ayah: 88 }, surahName: "Al-A'raf", surahNameAr: 'الأعراف' },
  { hizbNumber: 18, juzNumber: 9, start: { surah: 7, ayah: 171 }, surahName: "Al-A'raf", surahNameAr: 'الأعراف' },
  { hizbNumber: 19, juzNumber: 10, start: { surah: 8, ayah: 41 }, surahName: 'Al-Anfal', surahNameAr: 'الأنفال' },
  { hizbNumber: 20, juzNumber: 10, start: { surah: 9, ayah: 34 }, surahName: 'At-Tawbah', surahNameAr: 'التوبة' },
  { hizbNumber: 21, juzNumber: 11, start: { surah: 9, ayah: 93 }, surahName: 'At-Tawbah', surahNameAr: 'التوبة' },
  { hizbNumber: 22, juzNumber: 11, start: { surah: 10, ayah: 26 }, surahName: 'Yunus', surahNameAr: 'يونس' },
  { hizbNumber: 23, juzNumber: 12, start: { surah: 11, ayah: 6 }, surahName: 'Hud', surahNameAr: 'هود' },
  { hizbNumber: 24, juzNumber: 12, start: { surah: 11, ayah: 84 }, surahName: 'Hud', surahNameAr: 'هود' },
  { hizbNumber: 25, juzNumber: 13, start: { surah: 12, ayah: 53 }, surahName: 'Yusuf', surahNameAr: 'يوسف' },
  { hizbNumber: 26, juzNumber: 13, start: { surah: 13, ayah: 19 }, surahName: "Ar-Ra'd", surahNameAr: 'الرعد' },
  { hizbNumber: 27, juzNumber: 14, start: { surah: 15, ayah: 1 }, surahName: 'Al-Hijr', surahNameAr: 'الحجر' },
  { hizbNumber: 28, juzNumber: 14, start: { surah: 16, ayah: 51 }, surahName: 'An-Nahl', surahNameAr: 'النحل' },
  { hizbNumber: 29, juzNumber: 15, start: { surah: 17, ayah: 1 }, surahName: 'Al-Isra', surahNameAr: 'الإسراء' },
  { hizbNumber: 30, juzNumber: 15, start: { surah: 17, ayah: 99 }, surahName: 'Al-Isra', surahNameAr: 'الإسراء' },
  { hizbNumber: 31, juzNumber: 16, start: { surah: 18, ayah: 75 }, surahName: 'Al-Kahf', surahNameAr: 'الكهف' },
  { hizbNumber: 32, juzNumber: 16, start: { surah: 20, ayah: 1 }, surahName: 'Ta-Ha', surahNameAr: 'طه' },
  { hizbNumber: 33, juzNumber: 17, start: { surah: 21, ayah: 1 }, surahName: 'Al-Anbiya', surahNameAr: 'الأنبياء' },
  { hizbNumber: 34, juzNumber: 17, start: { surah: 22, ayah: 1 }, surahName: 'Al-Hajj', surahNameAr: 'الحج' },
  { hizbNumber: 35, juzNumber: 18, start: { surah: 23, ayah: 1 }, surahName: "Al-Mu'minun", surahNameAr: 'المؤمنون' },
  { hizbNumber: 36, juzNumber: 18, start: { surah: 24, ayah: 21 }, surahName: 'An-Nur', surahNameAr: 'النور' },
  { hizbNumber: 37, juzNumber: 19, start: { surah: 25, ayah: 21 }, surahName: 'Al-Furqan', surahNameAr: 'الفرقان' },
  { hizbNumber: 38, juzNumber: 19, start: { surah: 26, ayah: 111 }, surahName: "Ash-Shu'ara", surahNameAr: 'الشعراء' },
  { hizbNumber: 39, juzNumber: 20, start: { surah: 27, ayah: 56 }, surahName: 'An-Naml', surahNameAr: 'النمل' },
  { hizbNumber: 40, juzNumber: 20, start: { surah: 28, ayah: 51 }, surahName: 'Al-Qasas', surahNameAr: 'القصص' },
  { hizbNumber: 41, juzNumber: 21, start: { surah: 29, ayah: 46 }, surahName: 'Al-Ankabut', surahNameAr: 'العنكبوت' },
  { hizbNumber: 42, juzNumber: 21, start: { surah: 31, ayah: 22 }, surahName: 'Luqman', surahNameAr: 'لقمان' },
  { hizbNumber: 43, juzNumber: 22, start: { surah: 33, ayah: 31 }, surahName: 'Al-Ahzab', surahNameAr: 'الأحزاب' },
  { hizbNumber: 44, juzNumber: 22, start: { surah: 34, ayah: 24 }, surahName: 'Saba', surahNameAr: 'سبإ' },
  { hizbNumber: 45, juzNumber: 23, start: { surah: 36, ayah: 28 }, surahName: 'Ya-Sin', surahNameAr: 'يس' },
  { hizbNumber: 46, juzNumber: 23, start: { surah: 37, ayah: 145 }, surahName: 'As-Saffat', surahNameAr: 'الصافات' },
  { hizbNumber: 47, juzNumber: 24, start: { surah: 39, ayah: 32 }, surahName: 'Az-Zumar', surahNameAr: 'الزمر' },
  { hizbNumber: 48, juzNumber: 24, start: { surah: 40, ayah: 41 }, surahName: 'Ghafir', surahNameAr: 'غافر' },
  { hizbNumber: 49, juzNumber: 25, start: { surah: 41, ayah: 47 }, surahName: 'Fussilat', surahNameAr: 'فصلت' },
  { hizbNumber: 50, juzNumber: 25, start: { surah: 43, ayah: 24 }, surahName: 'Az-Zukhruf', surahNameAr: 'الزخرف' },
  { hizbNumber: 51, juzNumber: 26, start: { surah: 46, ayah: 1 }, surahName: 'Al-Ahqaf', surahNameAr: 'الأحقاف' },
  { hizbNumber: 52, juzNumber: 26, start: { surah: 48, ayah: 18 }, surahName: 'Al-Fath', surahNameAr: 'الفتح' },
  { hizbNumber: 53, juzNumber: 27, start: { surah: 51, ayah: 31 }, surahName: 'Adh-Dhariyat', surahNameAr: 'الذاريات' },
  { hizbNumber: 54, juzNumber: 27, start: { surah: 55, ayah: 1 }, surahName: 'Ar-Rahman', surahNameAr: 'الرحمن' },
  { hizbNumber: 55, juzNumber: 28, start: { surah: 58, ayah: 1 }, surahName: 'Al-Mujadila', surahNameAr: 'المجادلة' },
  { hizbNumber: 56, juzNumber: 28, start: { surah: 62, ayah: 1 }, surahName: "Al-Jumu'ah", surahNameAr: 'الجمعة' },
  { hizbNumber: 57, juzNumber: 29, start: { surah: 67, ayah: 1 }, surahName: 'Al-Mulk', surahNameAr: 'الملك' },
  { hizbNumber: 58, juzNumber: 29, start: { surah: 72, ayah: 1 }, surahName: 'Al-Jinn', surahNameAr: 'الجن' },
  { hizbNumber: 59, juzNumber: 30, start: { surah: 78, ayah: 1 }, surahName: 'An-Naba', surahNameAr: 'النبإ' },
  { hizbNumber: 60, juzNumber: 30, start: { surah: 87, ayah: 1 }, surahName: "Al-A'la", surahNameAr: 'الأعلى' },
];

export function getHizbMeta(hizbNumber: number): HizbMeta | undefined {
  return HIZB_CATALOG.find((h) => h.hizbNumber === hizbNumber);
}
