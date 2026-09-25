// Canonical 15 Sajda (Prostration) verses of the Holy Quran
export interface SajdaItem {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  surahNameAr: string;
  surahNameFr: string;
  isObligatory: boolean;
  juzNumber: number;
}

export const SAJDA_CATALOG: SajdaItem[] = [
  { id: 1, surahNumber: 7, ayahNumber: 206, surahName: "Al-A'raf", surahNameAr: 'الأعراف', surahNameFr: 'Les Murailles', isObligatory: false, juzNumber: 9 },
  { id: 2, surahNumber: 13, ayahNumber: 15, surahName: "Ar-Ra'd", surahNameAr: 'الرعد', surahNameFr: 'Le Tonnerre', isObligatory: false, juzNumber: 13 },
  { id: 3, surahNumber: 16, ayahNumber: 50, surahName: 'An-Nahl', surahNameAr: 'النحل', surahNameFr: 'Les Abeilles', isObligatory: false, juzNumber: 14 },
  { id: 4, surahNumber: 17, ayahNumber: 109, surahName: 'Al-Isra', surahNameAr: 'الإسراء', surahNameFr: 'Le Voyage Nocturne', isObligatory: false, juzNumber: 15 },
  { id: 5, surahNumber: 19, ayahNumber: 58, surahName: 'Maryam', surahNameAr: 'مريم', surahNameFr: 'Marie', isObligatory: false, juzNumber: 16 },
  { id: 6, surahNumber: 22, ayahNumber: 18, surahName: 'Al-Hajj', surahNameAr: 'الحج', surahNameFr: 'Le Pèlerinage', isObligatory: false, juzNumber: 17 },
  { id: 7, surahNumber: 22, ayahNumber: 77, surahName: 'Al-Hajj', surahNameAr: 'الحج', surahNameFr: 'Le Pèlerinage (2)', isObligatory: false, juzNumber: 17 },
  { id: 8, surahNumber: 25, ayahNumber: 60, surahName: 'Al-Furqan', surahNameAr: 'الفرقان', surahNameFr: 'Le Discernement', isObligatory: false, juzNumber: 19 },
  { id: 9, surahNumber: 27, ayahNumber: 26, surahName: 'An-Naml', surahNameAr: 'النمل', surahNameFr: 'Les Fourmis', isObligatory: false, juzNumber: 19 },
  { id: 10, surahNumber: 32, ayahNumber: 15, surahName: 'As-Sajdah', surahNameAr: 'السجدة', surahNameFr: 'La Prosternation', isObligatory: true, juzNumber: 21 },
  { id: 11, surahNumber: 38, ayahNumber: 24, surahName: 'Sad', surahNameAr: 'ص', surahNameFr: 'Sad', isObligatory: false, juzNumber: 23 },
  { id: 12, surahNumber: 41, ayahNumber: 38, surahName: 'Fussilat', surahNameAr: 'فصلت', surahNameFr: 'Les Versets Détaillés', isObligatory: true, juzNumber: 24 },
  { id: 13, surahNumber: 53, ayahNumber: 62, surahName: 'An-Najm', surahNameAr: 'النجم', surahNameFr: "L'Étoile", isObligatory: true, juzNumber: 27 },
  { id: 14, surahNumber: 84, ayahNumber: 21, surahName: 'Al-Inshiqaq', surahNameAr: 'الانشقاق', surahNameFr: 'La Déchirure', isObligatory: false, juzNumber: 30 },
  { id: 15, surahNumber: 96, ayahNumber: 19, surahName: 'Al-Alaq', surahNameAr: 'العلق', surahNameFr: "L'Adhérence", isObligatory: true, juzNumber: 30 },
];

export function isSajdaAyah(surahNumber: number, ayahNumber: number): SajdaItem | undefined {
  return SAJDA_CATALOG.find(
    (s) => s.surahNumber === surahNumber && s.ayahNumber === ayahNumber
  );
}
