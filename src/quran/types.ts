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
  subAr: string;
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
  /** Position actuelle de lecture en millisecondes */
  currentTimeMs?: number;
  /** Index du mot actif en cours de récitation (1-indexé) */
  activeWordIndex?: number | null;
  /** Page du Mushaf de Médine (1..604) contenant ce verset */
  mushafPageNumber?: number;
  /** Vitesse de lecture (0.75, 1.0, 1.25, 1.5) */
  playbackRate?: number;
  /** Minuterie de sommeil active : durée en minutes, 'end_of_surah' ou null */
  sleepTimerMode?: number | 'end_of_surah' | null;
  /** Secondes restantes sur le minuteur de sommeil */
  sleepTimerRemainingSec?: number | null;
  /** Indique si le verset est récité de manière autonome (ex: Verset du Jour, sans ouvrir le grand lecteur) */
  isStandaloneAyah?: boolean;
}
