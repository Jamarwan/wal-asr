export type RevelationType = 'meccan' | 'medinan';

export interface SurahMeta {
  number: number;
  romanized: string;
  arabic: string;
  english: string;
  french: string;
  ayahCount: number;
  type: RevelationType;
  juz: number;
}

export interface AyahData {
  surahNumber: number;
  ayahNumber: number; // 1-based
  arabic: string;
  translationFr: string;
  translationEn: string;
  juzNumber?: number;
  isSajda?: boolean;
}

export interface SurahDetail {
  meta: SurahMeta;
  ayahs: AyahData[];
}

export interface Reciter {
  id: string;
  name: string;
  arabicName: string;
  sub: string;
  folder: string;
  riwayah?: 'hafs' | 'warsh';
}

export type QuranTranslationLang = 'fr' | 'en' | 'ar_only';

export type QuranTabKey = 'surah' | 'juz' | 'hizb' | 'sajda' | 'favorites';

export interface QuranAudioStatus {
  isPlaying: boolean;
  isLoading: boolean;
  surahNumber: number | null;
  ayahNumber: number | null;
  reciterId: string;
  volume: number;
  isMuted: boolean;
}
