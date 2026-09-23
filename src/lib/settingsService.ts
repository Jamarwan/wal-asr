// Settings service for Wal-asr
export interface CityConfig {
  id: string;
  name: string;
  country: string;
  flag: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export type CalculationMethodKey =
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'Egyptian'
  | 'NorthAmerica'
  | 'Dubai'
  | 'Qatar'
  | 'Kuwait'
  | 'Singapore'
  | 'MoonsightingCommittee'
  | 'Turkey'
  | 'Tehran';

export type MadhabKey = 'shafi' | 'hanafi';

export type HighLatitudeRuleKey =
  | 'middleofthenight'
  | 'seventhofthenight'
  | 'twilightangle';

export type ThemeModeKey = 'auto' | 'dark' | 'light';

export type PolarCircleResolutionKey =
  | 'AqrabBalad'
  | 'AqrabYaum'
  | 'Unresolved';

export interface PrayerOffsets {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface AdhanSoundConfig {
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  soundType: 'makkah' | 'madinah' | 'quds' | 'short_takbeer' | 'beep';
  preReminderMinutes: number; // 0 = off, 10, 15
}

export interface AppSettings {
  locationMode: 'gps' | 'city';
  selectedCity: CityConfig;
  calculationMethod: CalculationMethodKey;
  madhab: MadhabKey;
  highLatitudeRule: HighLatitudeRuleKey;
  polarCircleResolution: PolarCircleResolutionKey;
  themeMode: ThemeModeKey;
  offsets: PrayerOffsets;
  adhanAudio: AdhanSoundConfig;
  temperatureUnit: 'C' | 'F';
  timeFormat24h: boolean;
  hasCompletedOnboarding: boolean;
}

// 40+ Major worldwide cities
export const PREDEFINED_CITIES: CityConfig[] = [
  // Holy Cities & Middle East
  { id: 'makkah', name: 'Makkah (La Mecque)', country: 'Arabie Saoudite', flag: '🇸🇦', latitude: 21.4225, longitude: 39.8262, timezone: 'Asia/Riyadh' },
  { id: 'madinah', name: 'Médine', country: 'Arabie Saoudite', flag: '🇸🇦', latitude: 24.4672, longitude: 39.6111, timezone: 'Asia/Riyadh' },
  { id: 'quds', name: 'Al-Quds (Jérusalem)', country: 'Palestine', flag: '🇵🇸', latitude: 31.7683, longitude: 35.2137, timezone: 'Asia/Jerusalem' },
  { id: 'cairo', name: 'Le Caire', country: 'Égypte', flag: '🇪🇬', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo' },
  { id: 'dubai', name: 'Dubaï', country: 'Émirats Arabes Unis', flag: '🇦🇪', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai' },
  { id: 'doha', name: 'Doha', country: 'Qatar', flag: '🇶🇦', latitude: 25.2854, longitude: 51.531, timezone: 'Asia/Qatar' },
  { id: 'kuwait', name: 'Koweït City', country: 'Koweït', flag: '🇰🇼', latitude: 29.3759, longitude: 47.9774, timezone: 'Asia/Kuwait' },
  { id: 'riyadh', name: 'Riyad', country: 'Arabie Saoudite', flag: '🇸🇦', latitude: 24.7136, longitude: 46.6753, timezone: 'Asia/Riyadh' },
  { id: 'istanbul', name: 'Istanbul', country: 'Turquie', flag: '🇹🇷', latitude: 41.0082, longitude: 28.9784, timezone: 'Europe/Istanbul' },
  { id: 'amman', name: 'Amman', country: 'Jordanie', flag: '🇯🇴', latitude: 31.9539, longitude: 35.9106, timezone: 'Asia/Amman' },
  { id: 'beirut', name: 'Beyrouth', country: 'Liban', flag: '🇱🇧', latitude: 33.8938, longitude: 35.5018, timezone: 'Asia/Beirut' },
  { id: 'baghdad', name: 'Bagdad', country: 'Irak', flag: '🇮🇶', latitude: 33.3152, longitude: 44.3661, timezone: 'Asia/Baghdad' },

  // Maghreb & North Africa
  { id: 'casablanca', name: 'Casablanca', country: 'Maroc', flag: '🇲🇦', latitude: 33.5731, longitude: -7.5898, timezone: 'Africa/Casablanca' },
  { id: 'rabat', name: 'Rabat', country: 'Maroc', flag: '🇲🇦', latitude: 34.0209, longitude: -6.8416, timezone: 'Africa/Casablanca' },
  { id: 'marrakech', name: 'Marrakech', country: 'Maroc', flag: '🇲🇦', latitude: 31.6295, longitude: -7.9811, timezone: 'Africa/Casablanca' },
  { id: 'algiers', name: 'Alger', country: 'Algérie', flag: '🇩🇿', latitude: 36.7538, longitude: 3.0588, timezone: 'Africa/Algiers' },
  { id: 'oran', name: 'Oran', country: 'Algérie', flag: '🇩🇿', latitude: 35.6987, longitude: -0.6349, timezone: 'Africa/Algiers' },
  { id: 'constantine', name: 'Constantine', country: 'Algérie', flag: '🇩🇿', latitude: 36.365, longitude: 6.6147, timezone: 'Africa/Algiers' },
  { id: 'tunis', name: 'Tunis', country: 'Tunisie', flag: '🇹🇳', latitude: 36.8065, longitude: 10.1815, timezone: 'Africa/Tunis' },
  { id: 'sfax', name: 'Sfax', country: 'Tunisie', flag: '🇹🇳', latitude: 34.7406, longitude: 10.7603, timezone: 'Africa/Tunis' },
  { id: 'tripoli', name: 'Tripoli', country: 'Libye', flag: '🇱🇾', latitude: 32.8872, longitude: 13.1913, timezone: 'Africa/Tripoli' },

  // Sub-Saharan Africa
  { id: 'dakar', name: 'Dakar', country: 'Sénégal', flag: '🇸🇳', latitude: 14.7167, longitude: -17.4677, timezone: 'Africa/Dakar' },
  { id: 'abidjan', name: 'Abidjan', country: 'Côte d\'Ivoire', flag: '🇨🇮', latitude: 5.36, longitude: -4.0083, timezone: 'Africa/Abidjan' },
  { id: 'bamako', name: 'Bamako', country: 'Mali', flag: '🇲🇱', latitude: 12.6392, longitude: -8.0029, timezone: 'Africa/Bamako' },
  { id: 'niamey', name: 'Niamey', country: 'Niger', flag: '🇳🇪', latitude: 13.5116, longitude: 2.1254, timezone: 'Africa/Niamey' },
  { id: 'nouakchott', name: 'Nouakchott', country: 'Mauritanie', flag: '🇲🇷', latitude: 18.0735, longitude: -15.9582, timezone: 'Africa/Nouakchott' },

  // France & Europe
  { id: 'paris', name: 'Paris', country: 'France', flag: '🇫🇷', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris' },
  { id: 'marseille', name: 'Marseille', country: 'France', flag: '🇫🇷', latitude: 43.2965, longitude: 5.3698, timezone: 'Europe/Paris' },
  { id: 'lyon', name: 'Lyon', country: 'France', flag: '🇫🇷', latitude: 45.764, longitude: 4.8357, timezone: 'Europe/Paris' },
  { id: 'toulouse', name: 'Toulouse', country: 'France', flag: '🇫🇷', latitude: 43.6047, longitude: 1.4442, timezone: 'Europe/Paris' },
  { id: 'nice', name: 'Nice', country: 'France', flag: '🇫🇷', latitude: 43.7102, longitude: 7.262, timezone: 'Europe/Paris' },
  { id: 'strasbourg', name: 'Strasbourg', country: 'France', flag: '🇫🇷', latitude: 48.5734, longitude: 7.7521, timezone: 'Europe/Paris' },
  { id: 'lille', name: 'Lille', country: 'France', flag: '🇫🇷', latitude: 50.6292, longitude: 3.0573, timezone: 'Europe/Paris' },
  { id: 'bordeaux', name: 'Bordeaux', country: 'France', flag: '🇫🇷', latitude: 44.8378, longitude: -0.5792, timezone: 'Europe/Paris' },
  { id: 'brussels', name: 'Bruxelles', country: 'Belgique', flag: '🇧🇪', latitude: 50.8503, longitude: 4.3517, timezone: 'Europe/Brussels' },
  { id: 'london', name: 'Londres', country: 'Royaume-Uni', flag: '🇬🇧', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' },
  { id: 'geneva', name: 'Genève', country: 'Suisse', flag: '🇨🇭', latitude: 46.2044, longitude: 6.1432, timezone: 'Europe/Zurich' },

  // Americas & Asia
  { id: 'montreal', name: 'Montréal', country: 'Canada', flag: '🇨🇦', latitude: 45.5017, longitude: -73.5673, timezone: 'America/Toronto' },
  { id: 'newyork', name: 'New York', country: 'États-Unis', flag: '🇺🇸', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York' },
  { id: 'jakarta', name: 'Jakarta', country: 'Indonésie', flag: '🇮🇩', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta' },
  { id: 'kualalumpur', name: 'Kuala Lumpur', country: 'Malaisie', flag: '🇲🇾', latitude: 3.139, longitude: 101.6869, timezone: 'Asia/Kuala_Lumpur' },
];

export const CALCULATION_METHODS: { key: CalculationMethodKey; label: string; description: string }[] = [
  {
    key: 'MuslimWorldLeague',
    label: 'Ligue Islamique Mondiale (MWL)',
    description: 'Fajr 18°, Isha 17°. Recommandé en Europe et en France.',
  },
  {
    key: 'UmmAlQura',
    label: 'Oumm al-Qura (La Mecque)',
    description: 'Fajr 18.5°, Isha 90 min après Maghrib (120 min pendant Ramadan).',
  },
  {
    key: 'Egyptian',
    label: 'Autorité Générale Égyptienne',
    description: 'Fajr 19.5°, Isha 17.5°. Afrique du Nord, Moyen-Orient.',
  },
  {
    key: 'NorthAmerica',
    label: 'ISNA (Amérique du Nord)',
    description: 'Fajr 15°, Isha 15°. États-Unis et Canada.',
  },
  {
    key: 'Turkey',
    label: 'Diyanet (Turquie)',
    description: 'Fajr 18°, Isha 17°. Turquie et communauté turque européenne.',
  },
  {
    key: 'MoonsightingCommittee',
    label: 'Comité d\'Observation Lunaire',
    description: 'Fajr 18°, Isha 18°. Méthode astronomique rigoureuse.',
  },
  {
    key: 'Dubai',
    label: 'Dubaï (E.A.U)',
    description: 'Fajr 18.2°, Isha 18.2°. Recommandé aux Émirats.',
  },
  {
    key: 'Qatar',
    label: 'Qatar',
    description: 'Fajr 18°, Isha 90 min après Maghrib.',
  },
  {
    key: 'Kuwait',
    label: 'Koweït',
    description: 'Fajr 18°, Isha 17.5°.',
  },
  {
    key: 'Singapore',
    label: 'Singapour (MUIS)',
    description: 'Fajr 20°, Isha 18°.',
  },
];

export const HIGH_LATITUDE_RULES: { key: HighLatitudeRuleKey; label: string; description: string }[] = [
  {
    key: 'middleofthenight',
    label: 'Milieu de la Nuit (Middle of the Night)',
    description: 'Fajr et Isha ne dépassent pas la moitié de la durée de la nuit.',
  },
  {
    key: 'seventhofthenight',
    label: 'Un Septième de la Nuit (Seventh of the Night)',
    description: 'Fajr et Isha sont limités à 1/7ème de la nuit. Recommandé au-delà de 48°N.',
  },
  {
    key: 'twilightangle',
    label: 'Angle de Crépuscule (Twilight Angle)',
    description: 'Calcul proportionnel basé sur le ratio d\'angle crépusculaire.',
  },
];

export const POLAR_CIRCLE_RESOLUTIONS: { key: PolarCircleResolutionKey; label: string; description: string }[] = [
  {
    key: 'AqrabBalad',
    label: 'Ville la plus proche (Aqrab Balad)',
    description: 'Utilise les horaires de la ville la plus proche en dessous du cercle polaire (recommandé).',
  },
  {
    key: 'AqrabYaum',
    label: 'Jour le plus proche (Aqrab Yaum)',
    description: 'Utilise les horaires du dernier jour normal avant le soleil de minuit.',
  },
  {
    key: 'Unresolved',
    label: 'Non résolu (Standard)',
    description: 'Aucune correction de substitution pour le soleil de minuit.',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  locationMode: 'gps',
  selectedCity: PREDEFINED_CITIES[25], // Paris by default
  calculationMethod: 'MuslimWorldLeague',
  madhab: 'shafi',
  highLatitudeRule: 'middleofthenight',
  polarCircleResolution: 'AqrabBalad',
  themeMode: 'auto',
  offsets: {
    fajr: 0,
    sunrise: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
  adhanAudio: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
    soundType: 'makkah',
    preReminderMinutes: 0,
  },
  temperatureUnit: 'C',
  timeFormat24h: true,
  hasCompletedOnboarding: false,
};

let currentSettings: AppSettings = { ...DEFAULT_SETTINGS };

export function getSettings(): AppSettings {
  return currentSettings;
}

export function saveSettings(newSettings: Partial<AppSettings>): AppSettings {
  currentSettings = {
    ...currentSettings,
    ...newSettings,
    offsets: {
      ...currentSettings.offsets,
      ...(newSettings.offsets || {}),
    },
    adhanAudio: {
      ...currentSettings.adhanAudio,
      ...(newSettings.adhanAudio || {}),
    },
  };
  return currentSettings;
}
