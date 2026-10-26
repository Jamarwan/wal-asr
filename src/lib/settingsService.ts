// Settings service for Wal-asr
import { KAABA_LAT, KAABA_LNG } from './compass/qiblaMath';
import { DEFAULT_LOCATION } from './defaultLocation';
import { normalizeReciterId } from '../quran/recitersCatalog';
export interface CityConfig {
  id: string;
  name: string;
  nameAr?: string;
  nameEn?: string;
  country: string;
  countryAr?: string;
  countryEn?: string;
  flag: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export function getCountryFlag(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌍';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export function getCityDisplayName(city: CityConfig, lang: 'fr' | 'en' | 'ar' = 'fr'): string {
  let name = city.name;
  if (lang === 'ar' && city.nameAr) name = city.nameAr;
  else if (lang === 'en' && city.nameEn) name = city.nameEn;
  else name = city.name;

  if (name && /^(Coordonnées manuelles|Custom Coordinates|إحداثيات مخصصة)\s*\(.*\)$/i.test(name.trim())) {
    return lang === 'ar' ? 'موقع مخصص' : lang === 'en' ? 'Custom Location' : 'Emplacement personnalisé';
  }
  return localizeCityName(name, lang);
}

export function getCityDisplayCountry(city: CityConfig, lang: 'fr' | 'en' | 'ar' = 'fr'): string {
  if (lang === 'ar' && city.countryAr) return city.countryAr;
  if (lang === 'en' && city.countryEn) return city.countryEn;
  return city.country;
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
  | 'Tehran'
  | 'Jafari'
  | 'GulfRegion'
  | 'UOIF'
  | 'Russia'
  | 'JAKIM'
  | 'Tunisia'
  | 'Algeria'
  | 'KEMENAG'
  | 'Morocco'
  | 'Lisbon'
  | 'Jordan';

export type MadhabKey = 'shafi' | 'hanafi';

export type HighLatitudeRuleKey =
  | 'middleofthenight'
  | 'seventhofthenight'
  | 'twilightangle';

export type ThemeModeKey = 'auto' | 'dark' | 'light';
export type GoldThemeKey = 'gold_24k' | 'celeste' | 'bordeaux' | 'cafe';
export type { HomeBannerKey } from '../assets/bannersCatalog';
import type { HomeBannerKey } from '../assets/bannersCatalog';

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

export type NotificationPrayerKey =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'isha'
  | 'middleOfTheNight'
  | 'lastThirdOfTheNight';

export interface ReplacedVoiceItem {
  uri: string;
  name: string;
  dateAdded?: number;
}

export interface AdhanSoundConfig {
  fajr: boolean;
  sunrise: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  middleOfTheNight?: boolean;
  lastThirdOfTheNight?: boolean;
  soundType: string;
  prayerSounds?: Partial<Record<NotificationPrayerKey, string>>;
  fajrSoundType: string;
  useSpecificFajrSound: boolean;
  customAudio?: { uri: string; name: string } | null;
  preReminderMinutes: number; // 0 = off, 10, 15
  replacedVoices?: Record<string, ReplacedVoiceItem>;
  deletedVoices?: string[];
}

export interface QuranSettings {
  translationLang: 'fr' | 'en' | 'ar_only';
  arabicFontSize: number;
  translationFontSize: number;
  reciterId: string;
}

export interface WidgetConfig {
  theme: 'auto' | 'dark' | 'light';
  opacity: number; // 0 to 100
}

export interface WidgetSettings {
  prayerWidget: WidgetConfig;
  prayerWidgetSmall: WidgetConfig;
  prayerWidgetHijriSquare: WidgetConfig;
  prayerWidgetHijri: WidgetConfig;
  prayerWidgetFull?: WidgetConfig;
  prayerWidgetVerse?: WidgetConfig;
  prayerWidgetCelestial?: WidgetConfig;
  prayerWidgetDashboard?: WidgetConfig;
}

export interface AppSettings {
  locationMode: 'gps' | 'city';
  selectedCity: CityConfig;
  calculationMethod: CalculationMethodKey;
  madhab: MadhabKey;
  highLatitudeRule: HighLatitudeRuleKey;
  polarCircleResolution: PolarCircleResolutionKey;
  themeMode: ThemeModeKey;
  goldTheme: GoldThemeKey;
  homeBanner?: HomeBannerKey;
  offsets: PrayerOffsets;
  adhanAudio: AdhanSoundConfig;
  temperatureUnit: 'C' | 'F';
  timeFormat24h: boolean;
  hasCompletedOnboarding: boolean;
  language: 'fr' | 'en' | 'ar';
  hijriAdjustment: number; // -2, -1, 0 (Auto), +1, +2
  keepAwakeMode: KeepAwakeMode;
  quranSettings: QuranSettings;
  widgetSettings: WidgetSettings;
  ongoingNotification: boolean;
  aodAutoOnCharging?: boolean;
  aodShowSeconds?: boolean;
}

export type KeepAwakeMode = 'reading_and_listening' | 'always' | 'never';

// 40+ Major worldwide cities with multilingual names
export const PREDEFINED_CITIES: CityConfig[] = [
  // Holy Cities & Middle East
  { id: 'makkah', name: 'Makkah (La Mecque)', nameAr: 'مكة المكرمة', nameEn: 'Makkah', country: 'Arabie Saoudite', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', flag: '🇸🇦', latitude: KAABA_LAT, longitude: KAABA_LNG, timezone: 'Asia/Riyadh' },
  { id: 'madinah', name: 'Médine', nameAr: 'المدينة المنورة', nameEn: 'Madinah', country: 'Arabie Saoudite', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', flag: '🇸🇦', latitude: 24.4672, longitude: 39.6111, timezone: 'Asia/Riyadh' },
  { id: 'quds', name: 'Al-Quds (Jérusalem)', nameAr: 'القدس الشريف', nameEn: 'Jerusalem (Al-Quds)', country: 'Palestine', countryAr: 'فلسطين', countryEn: 'Palestine', flag: '🇵🇸', latitude: 31.7683, longitude: 35.2137, timezone: 'Asia/Jerusalem' },
  { id: 'cairo', name: 'Le Caire', nameAr: 'القاهرة', nameEn: 'Cairo', country: 'Égypte', countryAr: 'مصر', countryEn: 'Egypt', flag: '🇪🇬', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo' },
  { id: 'dubai', name: 'Dubaï', nameAr: 'دبي', nameEn: 'Dubai', country: 'Émirats Arabes Unis', countryAr: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', flag: '🇦🇪', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai' },
  { id: 'doha', name: 'Doha', nameAr: 'الدوحة', nameEn: 'Doha', country: 'Qatar', countryAr: 'قطر', countryEn: 'Qatar', flag: '🇶🇦', latitude: 25.2854, longitude: 51.531, timezone: 'Asia/Qatar' },
  { id: 'kuwait', name: 'Koweït City', nameAr: 'مدينة الكويت', nameEn: 'Kuwait City', country: 'Koweït', countryAr: 'الكويت', countryEn: 'Kuwait', flag: '🇰🇼', latitude: 29.3759, longitude: 47.9774, timezone: 'Asia/Kuwait' },
  { id: 'riyadh', name: 'Riyad', nameAr: 'الرياض', nameEn: 'Riyadh', country: 'Arabie Saoudite', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', flag: '🇸🇦', latitude: 24.7136, longitude: 46.6753, timezone: 'Asia/Riyadh' },
  { id: 'istanbul', name: 'Istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', country: 'Turquie', countryAr: 'تركيا', countryEn: 'Turkey', flag: '🇹🇷', latitude: 41.0082, longitude: 28.9784, timezone: 'Europe/Istanbul' },
  { id: 'amman', name: 'Amman', nameAr: 'عَمّان', nameEn: 'Amman', country: 'Jordanie', countryAr: 'الأردن', countryEn: 'Jordan', flag: '🇯🇴', latitude: 31.9539, longitude: 35.9106, timezone: 'Asia/Amman' },
  { id: 'beirut', name: 'Beyrouth', nameAr: 'بيروت', nameEn: 'Beirut', country: 'Liban', countryAr: 'لبنان', countryEn: 'Lebanon', flag: '🇱🇧', latitude: 33.8938, longitude: 35.5018, timezone: 'Asia/Beirut' },
  { id: 'baghdad', name: 'Bagdad', nameAr: 'بغداد', nameEn: 'Baghdad', country: 'Irak', countryAr: 'العراق', countryEn: 'Iraq', flag: '🇮🇶', latitude: 33.3152, longitude: 44.3661, timezone: 'Asia/Baghdad' },

  // Maghreb & North Africa
  { id: 'casablanca', name: 'Casablanca', nameAr: 'الدار البيضاء', nameEn: 'Casablanca', country: 'Maroc', countryAr: 'المغرب', countryEn: 'Morocco', flag: '🇲🇦', latitude: 33.5731, longitude: -7.5898, timezone: 'Africa/Casablanca' },
  { id: 'rabat', name: 'Rabat', nameAr: 'الرباط', nameEn: 'Rabat', country: 'Maroc', countryAr: 'المغرب', countryEn: 'Morocco', flag: '🇲🇦', latitude: 34.0209, longitude: -6.8416, timezone: 'Africa/Casablanca' },
  { id: 'marrakech', name: 'Marrakech', nameAr: 'مراكش', nameEn: 'Marrakech', country: 'Maroc', countryAr: 'المغرب', countryEn: 'Morocco', flag: '🇲🇦', latitude: 31.6295, longitude: -7.9811, timezone: 'Africa/Casablanca' },
  { id: 'algiers', name: 'Alger', nameAr: 'الجزائر العاصمة', nameEn: 'Algiers', country: 'Algérie', countryAr: 'الجزائر', countryEn: 'Algeria', flag: '🇩🇿', latitude: 36.7538, longitude: 3.0588, timezone: 'Africa/Algiers' },
  { id: 'oran', name: 'Oran', nameAr: 'وهران', nameEn: 'Oran', country: 'Algérie', countryAr: 'الجزائر', countryEn: 'Algeria', flag: '🇩🇿', latitude: 35.6987, longitude: -0.6349, timezone: 'Africa/Algiers' },
  { id: 'constantine', name: 'Constantine', nameAr: 'قسنطينة', nameEn: 'Constantine', country: 'Algérie', countryAr: 'الجزائر', countryEn: 'Algeria', flag: '🇩🇿', latitude: 36.365, longitude: 6.6147, timezone: 'Africa/Algiers' },
  { id: 'tunis', name: 'Tunis', nameAr: 'تونس العاصمة', nameEn: 'Tunis', country: 'Tunisie', countryAr: 'تونس', countryEn: 'Tunisia', flag: '🇹🇳', latitude: 36.8065, longitude: 10.1815, timezone: 'Africa/Tunis' },
  { id: 'sfax', name: 'Sfax', nameAr: 'صفاقس', nameEn: 'Sfax', country: 'Tunisie', countryAr: 'تونس', countryEn: 'Tunisia', flag: '🇹🇳', latitude: 34.7406, longitude: 10.7603, timezone: 'Africa/Tunis' },
  { id: 'tripoli', name: 'Tripoli', nameAr: 'طرابلس', nameEn: 'Tripoli', country: 'Libye', countryAr: 'ليبيا', countryEn: 'Libya', flag: '🇱🇾', latitude: 32.8872, longitude: 13.1913, timezone: 'Africa/Tripoli' },

  // Sub-Saharan Africa
  { id: 'dakar', name: 'Dakar', nameAr: 'داكار', nameEn: 'Dakar', country: 'Sénégal', countryAr: 'السنغال', countryEn: 'Senegal', flag: '🇸🇳', latitude: DEFAULT_LOCATION.lat, longitude: DEFAULT_LOCATION.lon, timezone: 'Africa/Dakar' },
  { id: 'conakry', name: 'Conakry', nameAr: 'كوناكري', nameEn: 'Conakry', country: 'Guinée', countryAr: 'غينيا', countryEn: 'Guinea', flag: '🇬🇳', latitude: 9.5379, longitude: -13.6773, timezone: 'Africa/Conakry' },
  { id: 'abidjan', name: 'Abidjan', nameAr: 'أبيدجان', nameEn: 'Abidjan', country: 'Côte d\'Ivoire', countryAr: 'ساحل العاج', countryEn: 'Ivory Coast', flag: '🇨🇮', latitude: 5.36, longitude: -4.0083, timezone: 'Africa/Abidjan' },
  { id: 'bamako', name: 'Bamako', nameAr: 'باماكو', nameEn: 'Bamako', country: 'Mali', countryAr: 'مالي', countryEn: 'Mali', flag: '🇲🇱', latitude: 12.6392, longitude: -8.0029, timezone: 'Africa/Bamako' },
  { id: 'niamey', name: 'Niamey', nameAr: 'نيامي', nameEn: 'Niamey', country: 'Niger', countryAr: 'النيجر', countryEn: 'Niger', flag: '🇳🇪', latitude: 13.5116, longitude: 2.1254, timezone: 'Africa/Niamey' },
  { id: 'nouakchott', name: 'Nouakchott', nameAr: 'نواكشوط', nameEn: 'Nouakchott', country: 'Mauritanie', countryAr: 'موريتانيا', countryEn: 'Mauritania', flag: '🇲🇷', latitude: 18.0735, longitude: -15.9582, timezone: 'Africa/Nouakchott' },
  { id: 'ouagadougou', name: 'Ouagadougou', nameAr: 'واغادوغو', nameEn: 'Ouagadougou', country: 'Burkina Faso', countryAr: 'بوركينا فاسو', countryEn: 'Burkina Faso', flag: '🇧🇫', latitude: 12.3714, longitude: -1.5197, timezone: 'Africa/Ouagadougou' },
  { id: 'lome', name: 'Lomé', nameAr: 'لومي', nameEn: 'Lome', country: 'Togo', countryAr: 'توغو', countryEn: 'Togo', flag: '🇹🇬', latitude: 6.1375, longitude: 1.2125, timezone: 'Africa/Lome' },
  { id: 'cotonou', name: 'Cotonou', nameAr: 'كوتونو', nameEn: 'Cotonou', country: 'Bénin', countryAr: 'بنين', countryEn: 'Benin', flag: '🇧🇯', latitude: 6.3654, longitude: 2.4183, timezone: 'Africa/Porto-Novo' },
  { id: 'ndjamena', name: 'N\'Djamena', nameAr: 'انجمينا', nameEn: 'N\'Djamena', country: 'Tchad', countryAr: 'تشاد', countryEn: 'Chad', flag: '🇹🇩', latitude: 12.1348, longitude: 15.0557, timezone: 'Africa/Ndjamena' },
  { id: 'yaounde', name: 'Yaoundé', nameAr: 'ياوندي', nameEn: 'Yaounde', country: 'Cameroun', countryAr: 'الكاميرون', countryEn: 'Cameroon', flag: '🇨🇲', latitude: 3.848, longitude: 11.5021, timezone: 'Africa/Douala' },

  // France & Europe
  { id: 'paris', name: 'Paris', nameAr: 'باريس', nameEn: 'Paris', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris' },
  { id: 'marseille', name: 'Marseille', nameAr: 'مارسيليا', nameEn: 'Marseille', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 43.2965, longitude: 5.3698, timezone: 'Europe/Paris' },
  { id: 'lyon', name: 'Lyon', nameAr: 'ليون', nameEn: 'Lyon', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 45.764, longitude: 4.8357, timezone: 'Europe/Paris' },
  { id: 'toulouse', name: 'Toulouse', nameAr: 'تولوز', nameEn: 'Toulouse', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 43.6047, longitude: 1.4442, timezone: 'Europe/Paris' },
  { id: 'nice', name: 'Nice', nameAr: 'نيس', nameEn: 'Nice', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 43.7102, longitude: 7.262, timezone: 'Europe/Paris' },
  { id: 'strasbourg', name: 'Strasbourg', nameAr: 'ستراسبورغ', nameEn: 'Strasbourg', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 48.5734, longitude: 7.7521, timezone: 'Europe/Paris' },
  { id: 'lille', name: 'Lille', nameAr: 'ليل', nameEn: 'Lille', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 50.6292, longitude: 3.0573, timezone: 'Europe/Paris' },
  { id: 'bordeaux', name: 'Bordeaux', nameAr: 'بوردو', nameEn: 'Bordeaux', country: 'France', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', latitude: 44.8378, longitude: -0.5792, timezone: 'Europe/Paris' },
  { id: 'brussels', name: 'Bruxelles', nameAr: 'بروكسل', nameEn: 'Brussels', country: 'Belgique', countryAr: 'بلجيكا', countryEn: 'Belgium', flag: '🇧🇪', latitude: 50.8503, longitude: 4.3517, timezone: 'Europe/Brussels' },
  { id: 'london', name: 'Londres', nameAr: 'لندن', nameEn: 'London', country: 'Royaume-Uni', countryAr: 'المملكة المتحدة', countryEn: 'United Kingdom', flag: '🇬🇧', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' },
  { id: 'geneva', name: 'Genève', nameAr: 'جنيف', nameEn: 'Geneva', country: 'Suisse', countryAr: 'سويسرا', countryEn: 'Switzerland', flag: '🇨🇭', latitude: 46.2044, longitude: 6.1432, timezone: 'Europe/Zurich' },

  // Americas & Asia
  { id: 'montreal', name: 'Montréal', nameAr: 'مونتريال', nameEn: 'Montreal', country: 'Canada', countryAr: 'كندا', countryEn: 'Canada', flag: '🇨🇦', latitude: 45.5017, longitude: -73.5673, timezone: 'America/Toronto' },
  { id: 'newyork', name: 'New York', nameAr: 'نيويورك', nameEn: 'New York', country: 'États-Unis', countryAr: 'الولايات المتحدة', countryEn: 'United States', flag: '🇺🇸', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York' },
  { id: 'jakarta', name: 'Jakarta', nameAr: 'جاكرتا', nameEn: 'Jakarta', country: 'Indonésie', countryAr: 'إندونيسيا', countryEn: 'Indonesia', flag: '🇮🇩', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta' },
];

export function localizeCityName(name?: string | null, lang: 'fr' | 'en' | 'ar' = 'fr'): string {
  if (!name) return lang === 'ar' ? 'الموقع الحالي' : lang === 'en' ? 'Current location' : 'Position actuelle';
  
  const trimmed = name.trim();
  if (/^(Coordonnées manuelles|Custom Coordinates|إحداثيات مخصصة)\s*\(.*\)$/i.test(trimmed)) {
    return lang === 'ar' ? 'موقع مخصص' : lang === 'en' ? 'Custom Location' : 'Emplacement personnalisé';
  }

  const clean = trimmed.toLowerCase();
  
  if (clean === 'dakar' || clean.includes('dakar')) {
    return lang === 'ar' ? 'داكار' : 'Dakar';
  }
  if (clean === 'makkah' || clean === 'la mecque' || clean.includes('makkah') || clean.includes('mecque')) {
    return lang === 'ar' ? 'مكة المكرمة' : lang === 'en' ? 'Makkah' : 'La Mecque';
  }
  if (clean === 'medine' || clean === 'médine' || clean === 'madinah' || clean.includes('madinah')) {
    return lang === 'ar' ? 'المدينة المنورة' : lang === 'en' ? 'Madinah' : 'Médine';
  }

  const match = PREDEFINED_CITIES.find((c) => {
    return (
      c.id.toLowerCase() === clean ||
      c.name.toLowerCase() === clean ||
      (c.nameEn && c.nameEn.toLowerCase() === clean) ||
      (c.nameAr && c.nameAr === trimmed) ||
      clean.includes(c.id.toLowerCase()) ||
      clean.includes(c.name.toLowerCase()) ||
      (c.nameEn && clean.includes(c.nameEn.toLowerCase()))
    );
  });

  if (match) {
    if (lang === 'ar' && match.nameAr) return match.nameAr;
    if (lang === 'en' && match.nameEn) return match.nameEn;
    return match.name;
  }

  return name;
}

export interface CalculationMethodItem {
  key: CalculationMethodKey;
  label: string;
  nameEn?: string;
  nameAr?: string;
  description: string;
  descriptionEn?: string;
  descriptionAr?: string;
}

export const CALCULATION_METHODS: CalculationMethodItem[] = [
  {
    key: 'MuslimWorldLeague',
    label: 'Ligue Islamique Mondiale (MWL)',
    nameEn: 'Muslim World League (MWL)',
    nameAr: 'رابطة العالم الإسلامي (MWL)',
    description: 'Fajr 18°, Isha 17°. Recommandé en Europe et en France.',
    descriptionEn: 'Fajr 18°, Isha 17°. Recommended in Europe and France.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٧°. معتمد في أوروبا ومعظم الدول.',
  },
  {
    key: 'UmmAlQura',
    label: 'Oumm al-Qura (La Mecque)',
    nameEn: 'Umm Al-Qura (Makkah)',
    nameAr: 'أم القرى (مكة المكرمة)',
    description: 'Fajr 18.5°, Isha 90 min après Maghrib (120 min pendant Ramadan).',
    descriptionEn: 'Fajr 18.5°, Isha 90 min after Maghrib (120 min during Ramadan).',
    descriptionAr: 'الفجر ١٨.٥°، العشاء ٩٠ دقيقة بعد المغرب (١٢٠ في رمضان).',
  },
  {
    key: 'Egyptian',
    label: 'Autorité Générale Égyptienne',
    nameEn: 'Egyptian General Authority',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    description: 'Fajr 19.5°, Isha 17.5°. Afrique du Nord, Moyen-Orient.',
    descriptionEn: 'Fajr 19.5°, Isha 17.5°. North Africa, Middle East.',
    descriptionAr: 'الفجر ١٩.٥°، العشاء ١٧.٥°. معتمد في مصر وشمال إفريقيا.',
  },
  {
    key: 'NorthAmerica',
    label: 'ISNA (Amérique du Nord)',
    nameEn: 'ISNA (North America)',
    nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    description: 'Fajr 15°, Isha 15°. États-Unis et Canada.',
    descriptionEn: 'Fajr 15°, Isha 15°. United States and Canada.',
    descriptionAr: 'الفجر ١٥°، العشاء ١٥°. معتمد في أمريكا وكندا.',
  },
  {
    key: 'Turkey',
    label: 'Diyanet (Turquie)',
    nameEn: 'Diyanet (Turkey)',
    nameAr: 'رئاسة الشؤون الدينية (تركيا)',
    description: 'Fajr 18°, Isha 17°. Turquie et communauté turque européenne.',
    descriptionEn: 'Fajr 18°, Isha 17°. Turkey and European Turkish community.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٧°. معتمد في تركيا والبلقان.',
  },
  {
    key: 'MoonsightingCommittee',
    label: 'Comité d\'Observation Lunaire',
    nameEn: 'Moonsighting Committee Worldwide',
    nameAr: 'لجنة رؤية الهلال العالمية',
    description: 'Fajr 18°, Isha 18°. Méthode astronomique rigoureuse.',
    descriptionEn: 'Fajr 18°, Isha 18°. Rigorous astronomical criteria.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٨°. حساب فلكي دقيق وفق الرؤية.',
  },
  {
    key: 'Dubai',
    label: 'Dubaï (E.A.U)',
    nameEn: 'Dubai (UAE)',
    nameAr: 'دائرة الشؤون الإسلامية بدبي',
    description: 'Fajr 18.2°, Isha 18.2°. Recommandé aux Émirats.',
    descriptionEn: 'Fajr 18.2°, Isha 18.2°. Official method in UAE.',
    descriptionAr: 'الفجر ١٨.٢°، العشاء ١٨.٢°. معتمد في الإمارات العربية المتحدة.',
  },
  {
    key: 'Qatar',
    label: 'Qatar',
    nameEn: 'Qatar',
    nameAr: 'وزارة الأوقاف القطرية',
    description: 'Fajr 18°, Isha 90 min après Maghrib.',
    descriptionEn: 'Fajr 18°, Isha 90 min after Maghrib.',
    descriptionAr: 'الفجر ١٨°، العشاء ٩٠ دقيقة بعد المغرب.',
  },
  {
    key: 'Kuwait',
    label: 'Koweït',
    nameEn: 'Kuwait',
    nameAr: 'وزارة الأوقاف الكويتية',
    description: 'Fajr 18°, Isha 17.5°.',
    descriptionEn: 'Fajr 18°, Isha 17.5°.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٧.٥°. معتمد في دولة الكويت.',
  },
  {
    key: 'Singapore',
    label: 'Singapour (MUIS)',
    nameEn: 'Singapore (MUIS)',
    nameAr: 'المجلس الإسلامي لسنغافورة (MUIS)',
    description: 'Fajr 20°, Isha 18°.',
    descriptionEn: 'Fajr 20°, Isha 18°. Official MUIS method.',
    descriptionAr: 'الفجر ٢٠°، العشاء ١٨°. معتمد في سنغافورة وماليزيا.',
  },
  {
    key: 'Tehran',
    label: 'Téhéran (Institut Géophysique)',
    nameEn: 'Tehran (Geophysics Institute)',
    nameAr: 'معهد الجيوفيزياء بجامعة طهران',
    description: 'Fajr 17.7°, Isha 14°.',
    descriptionEn: 'Fajr 17.7°, Isha 14°.',
    descriptionAr: 'الفجر ١٧.٧°، العشاء ١٤°.',
  },
  {
    key: 'Jafari',
    label: 'Jafari (Shia Ithna-Ashari)',
    nameEn: 'Jafari (Shia Ithna-Ashari)',
    nameAr: 'الجعفري (الشيعة الإثنا عشرية)',
    description: 'Fajr 16°, Isha 14°.',
    descriptionEn: 'Fajr 16°, Isha 14°.',
    descriptionAr: 'الفجر ١٦°، العشاء ١٤°.',
  },
  {
    key: 'GulfRegion',
    label: 'Région du Golfe',
    nameEn: 'Gulf Region',
    nameAr: 'منطقة الخليج',
    description: 'Fajr 19.5°, Isha 90 min après Maghrib.',
    descriptionEn: 'Fajr 19.5°, Isha 90 min after Maghrib.',
    descriptionAr: 'الفجر ١٩.٥°، العشاء ٩٠ دقيقة بعد المغرب.',
  },
  {
    key: 'UOIF',
    label: 'UOIF (France)',
    nameEn: 'UOIF (France)',
    nameAr: 'اتحاد المنظمات الإسلامية في فرنسا',
    description: 'Fajr 12°, Isha 12°.',
    descriptionEn: 'Fajr 12°, Isha 12°.',
    descriptionAr: 'الفجر ١٢°، العشاء ١٢°.',
  },
  {
    key: 'Russia',
    label: 'Russie',
    nameEn: 'Spiritual Administration (Russia)',
    nameAr: 'الإدارة الدينية لمسلمي روسيا',
    description: 'Fajr 16°, Isha 15°.',
    descriptionEn: 'Fajr 16°, Isha 15°.',
    descriptionAr: 'الفجر ١٦°، العشاء ١٥°.',
  },
  {
    key: 'JAKIM',
    label: 'JAKIM (Malaisie)',
    nameEn: 'JAKIM (Malaysia)',
    nameAr: 'جاكيم (ماليزيا)',
    description: 'Fajr 20°, Isha 18°.',
    descriptionEn: 'Fajr 20°, Isha 18°.',
    descriptionAr: 'الفجر ٢٠°، العشاء ١٨°.',
  },
  {
    key: 'Tunisia',
    label: 'Tunisie',
    nameEn: 'Tunisia',
    nameAr: 'تونس',
    description: 'Fajr 18°, Isha 18°.',
    descriptionEn: 'Fajr 18°, Isha 18°.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٨°.',
  },
  {
    key: 'Algeria',
    label: 'Algérie',
    nameEn: 'Algeria',
    nameAr: 'الجزائر',
    description: 'Fajr 18°, Isha 17°.',
    descriptionEn: 'Fajr 18°, Isha 17°.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٧°.',
  },
  {
    key: 'KEMENAG',
    label: 'KEMENAG (Indonésie)',
    nameEn: 'KEMENAG (Indonesia)',
    nameAr: 'وزارة الشؤون الدينية (إندونيسيا)',
    description: 'Fajr 20°, Isha 18°.',
    descriptionEn: 'Fajr 20°, Isha 18°.',
    descriptionAr: 'الفجر ٢٠°، العشاء ١٨°.',
  },
  {
    key: 'Morocco',
    label: 'Maroc',
    nameEn: 'Morocco',
    nameAr: 'المغرب',
    description: 'Fajr 19°, Isha 17°.',
    descriptionEn: 'Fajr 19°, Isha 17°.',
    descriptionAr: 'الفجر ١٩°، العشاء ١٧°.',
  },
  {
    key: 'Lisbon',
    label: 'Lisbonne (Portugal)',
    nameEn: 'Comunidade Islamica de Lisboa',
    nameAr: 'المجتمع الإسلامي بلشبونة',
    description: 'Fajr 18°, Isha 18°.',
    descriptionEn: 'Fajr 18°, Isha 18°.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٨°.',
  },
  {
    key: 'Jordan',
    label: 'Jordanie',
    nameEn: 'Awqaf (Jordan)',
    nameAr: 'الأوقاف الأردنية',
    description: 'Fajr 18°, Isha 18°.',
    descriptionEn: 'Fajr 18°, Isha 18°.',
    descriptionAr: 'الفجر ١٨°، العشاء ١٨°.',
  },
];

export function getMethodDisplayName(key: CalculationMethodKey, lang: 'fr' | 'en' | 'ar' = 'fr'): string {
  const m = CALCULATION_METHODS.find((item) => item.key === key);
  if (!m) return key;
  if (lang === 'ar' && m.nameAr) return m.nameAr;
  if (lang === 'en' && m.nameEn) return m.nameEn;
  return m.label;
}

export function getMethodDescription(m: CalculationMethodItem, lang: 'fr' | 'en' | 'ar' = 'fr'): string {
  if (lang === 'ar' && m.descriptionAr) return m.descriptionAr;
  if (lang === 'en' && m.descriptionEn) return m.descriptionEn;
  return m.description;
}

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

export interface AutomatedPrayerProfile {
  method: CalculationMethodKey;
  madhab: MadhabKey;
  highLatitudeRule: HighLatitudeRuleKey;
  regionNameFr: string;
  regionNameAr: string;
  regionNameEn: string;
  reasonFr: string;
  reasonAr: string;
  reasonEn: string;
}

/**
 * Détermine et configure automatiquement la convention de prière optimale
 * (Méthode de calcul, Madhab, Règle de haute latitude) selon la position géographique.
 */
export function getAutomatedPrayerProfile(
  country?: string,
  countryCode?: string,
  latitude?: number,
  longitude?: number
): AutomatedPrayerProfile {
  const c = (country || '').toLowerCase();
  const code = (countryCode || '').toUpperCase();
  const lat = latitude ?? 0;

  // 1. Règle des hautes latitudes automatique (latitude >= 48°N ou <= -48°S)
  const isHighLat = Math.abs(lat) >= 48.0;
  const highLatRule: HighLatitudeRuleKey = isHighLat ? 'seventhofthenight' : 'middleofthenight';

  // 2. Arabie Saoudite, Yémen, Oman, Bahreïn -> Oumm al-Qura & Standard
  if (
    code === 'SA' || code === 'YE' || code === 'OM' || code === 'BH' ||
    c.includes('saoudite') || c.includes('saudi') || c.includes('yémen') || c.includes('yemen') || c.includes('oman')
  ) {
    return {
      method: 'UmmAlQura',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Péninsule Arabique & Arabie Saoudite',
      regionNameAr: 'المملكة العربية السعودية والخليج',
      regionNameEn: 'Saudi Arabia & Arabian Peninsula',
      reasonFr: "Méthode officielle d'Oumm al-Qura (La Mecque / KACST) · Madhab Standard (1x)",
      reasonAr: 'تقويم أم القرى الرسمي (مكة المكرمة) · المذهب المعتمد (١x)',
      reasonEn: 'Official Umm al-Qura method (Makkah / KACST) · Standard Madhab (1x)',
    };
  }

  // 3. Émirats Arabes Unis -> Dubaï
  if (code === 'AE' || c.includes('émirats') || c.includes('emirates') || c.includes('dubai') || c.includes('dubaï')) {
    return {
      method: 'Dubai',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Émirats Arabes Unis',
      regionNameAr: 'الإمارات العربية المتحدة',
      regionNameEn: 'United Arab Emirates',
      reasonFr: 'Affaires Islamiques de Dubaï (Fajr 18.2°, Icha 18.2°)',
      reasonAr: 'دائرة الشؤون الإسلامية بدبي (الفجر ١٨.٢°، العشاء ١٨.٢°)',
      reasonEn: 'Dubai Islamic Affairs standard (Fajr 18.2°, Isha 18.2°)',
    };
  }

  // 4. Qatar
  if (code === 'QA' || c.includes('qatar')) {
    return {
      method: 'Qatar',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'État du Qatar',
      regionNameAr: 'دولة قطر',
      regionNameEn: 'State of Qatar',
      reasonFr: 'Ministère des Awqaf du Qatar (Icha 90 min)',
      reasonAr: 'تقويم وزارة الأوقاف بقطر',
      reasonEn: 'Ministry of Awqaf Qatar standard',
    };
  }

  // 5. Koweït
  if (code === 'KW' || c.includes('kuwait') || c.includes('koweït')) {
    return {
      method: 'Kuwait',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'État du Koweït',
      regionNameAr: 'دولة الكويت',
      regionNameEn: 'State of Kuwait',
      reasonFr: 'Ministère des Awqaf du Koweït (Fajr 18°, Icha 17.5°)',
      reasonAr: 'تقويم وزارة الأوقاف بالكويت',
      reasonEn: 'Kuwait Ministry of Awqaf standard',
    };
  }

  // 6. Turquie, Azerbaïdjan, Balkans, Asie Centrale -> Diyanet & Madhab Hanafite
  if (
    code === 'TR' || code === 'AZ' || code === 'UZ' || code === 'KZ' || code === 'TM' || code === 'KG' ||
    code === 'BA' || code === 'AL' || code === 'XK' ||
    c.includes('turquie') || c.includes('turkey') || c.includes('azerbaïdjan') || c.includes('bosnie')
  ) {
    return {
      method: 'Turkey',
      madhab: 'hanafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Turquie & Régions Hanafites',
      regionNameAr: 'تركيا ومناطق المذهب الحنفي',
      regionNameEn: 'Turkey & Hanafi regions',
      reasonFr: 'Diyanet İşleri Başkanlığı · Madhab Hanafite (Ombre = 2x)',
      reasonAr: 'رئاسة الشؤون الدينية التركية (ديانت) · مذهب حنفي (٢x)',
      reasonEn: 'Presidency of Religious Affairs (Diyanet) · Hanafi Madhab',
    };
  }

  // 7. Asie du Sud (Pakistan, Inde, Bangladesh, Afghanistan) -> MWL & Madhab Hanafite
  if (
    code === 'PK' || code === 'IN' || code === 'BD' || code === 'AF' ||
    c.includes('pakistan') || c.includes('inde') || c.includes('india') || c.includes('bangladesh')
  ) {
    return {
      method: 'MuslimWorldLeague',
      madhab: 'hanafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Asie du Sud',
      regionNameAr: 'جنوب آسيا',
      regionNameEn: 'South Asia',
      reasonFr: 'Convention MWL 18°/17° · Madhab Hanafite prédominant (Ombre = 2x)',
      reasonAr: 'معيار ١٨° / ١٧° · المذهب الحنفي (ظل ٢x)',
      reasonEn: 'MWL standard · Hanafi Madhab (Shadow = 2x)',
    };
  }

  // 8. Égypte, Soudan, Libye, Tunisie, Algérie, Maroc, Mauritanie -> Autorité Égyptienne & Madhab Standard
  if (
    code === 'EG' || code === 'MA' || code === 'DZ' || code === 'TN' || code === 'LY' || code === 'SD' ||
    code === 'MR' || code === 'TD' || code === 'NE' ||
    c.includes('égypte') || c.includes('egypt') || c.includes('maroc') || c.includes('morocco') ||
    c.includes('algérie') || c.includes('algeria') || c.includes('tunisie') || c.includes('tunisia') ||
    c.includes('libye') || c.includes('libya') || c.includes('soudan') || c.includes('sudan') ||
    c.includes('mauritanie') || c.includes('tchad') || c.includes('niger')
  ) {
    return {
      method: 'Egyptian',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Égypte, Maghreb & Sahel',
      regionNameAr: 'مصر والمغرب العربي وبلاد الساحل',
      regionNameEn: 'Egypt, Maghreb & North Africa',
      reasonFr: 'Autorité Générale Égyptienne (Fajr 19.5°, Icha 17.5°) · Madhab Standard (Malikite)',
      reasonAr: 'الهيئة المصرية العامة للمساحة (الفجر ١٩.٥°، العشاء ١٧.٥°) · مذهب مالكي',
      reasonEn: 'Egyptian General Authority (Fajr 19.5°, Isha 17.5°) · Standard Madhab',
    };
  }

  // 9. Amérique du Nord (USA, Canada) -> ISNA
  if (
    code === 'US' || code === 'CA' ||
    c.includes('états-unis') || c.includes('united states') || c.includes('canada')
  ) {
    return {
      method: 'NorthAmerica',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Amérique du Nord (USA & Canada)',
      regionNameAr: 'أمريكا الشمالية (ISNA)',
      regionNameEn: 'North America (ISNA)',
      reasonFr: 'ISNA (Fajr 15°, Icha 15°) · Madhab Standard',
      reasonAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA : ١٥° / ١٥°)',
      reasonEn: 'Islamic Society of North America (15°/15°) · Standard Madhab',
    };
  }

  // 10. Singapour, Malaisie, Indonésie -> MUIS
  if (
    code === 'SG' || code === 'MY' || code === 'ID' || code === 'BN' ||
    c.includes('singapour') || c.includes('singapore') || c.includes('malaisie') || c.includes('indonésie')
  ) {
    return {
      method: 'Singapore',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Asie du Sud-Est (Singapour, Malaisie, Indonésie)',
      regionNameAr: 'جنوب شرق آسيا (MUIS)',
      regionNameEn: 'Southeast Asia (MUIS)',
      reasonFr: 'MUIS Singapour (Fajr 20°, Icha 18°) · Madhab Chaféite',
      reasonAr: 'المجلس الإسلامي لسنغافورة (MUIS) · مذهب شافعي',
      reasonEn: 'MUIS Singapore standard (Fajr 20°, Isha 18°) · Shafi\'i Madhab',
    };
  }

  // 11. France, Sénégal, Guinée, Mali, Côte d'Ivoire, Europe & Reste du monde -> MWL
  return {
    method: 'MuslimWorldLeague',
    madhab: 'shafi',
    highLatitudeRule: highLatRule,
    regionNameFr: "France, Afrique de l'Ouest & Europe",
    regionNameAr: 'رابطة العالم الإسلامي (أوروبا وغرب إفريقيا)',
    regionNameEn: 'Muslim World League (Europe & West Africa)',
    reasonFr: 'Ligue Islamique Mondiale (MWL : Fajr 18°, Icha 17°) · Madhab Standard (Malikite / Chafi\'i)',
    reasonAr: 'رابطة العالم الإسلامي (الفجر ١٨°، العشاء ١٧°) · مذهب مالكي / شافعي',
    reasonEn: 'Muslim World League standard (Fajr 18°, Isha 17°) · Standard Madhab',
  };
}

const DEFAULT_CITY = PREDEFINED_CITIES.find((city) => city.id === 'dakar');
if (!DEFAULT_CITY) {
  throw new Error('Default city "dakar" is missing from PREDEFINED_CITIES.');
}

export const DEFAULT_SETTINGS: AppSettings = {
  locationMode: 'gps',
  selectedCity: DEFAULT_CITY,
  calculationMethod: 'MuslimWorldLeague',
  madhab: 'shafi',
  highLatitudeRule: 'middleofthenight',
  polarCircleResolution: 'AqrabBalad',
  themeMode: 'auto',
  goldTheme: 'gold_24k',
  homeBanner: 'bg-4',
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
    sunrise: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
    middleOfTheNight: false,
    lastThirdOfTheNight: false,
    soundType: 'makkah',
    prayerSounds: {
      fajr: 'makkah',
      sunrise: 'system_default',
      dhuhr: 'makkah',
      asr: 'makkah',
      maghrib: 'makkah',
      isha: 'makkah',
      middleOfTheNight: 'system_default',
      lastThirdOfTheNight: 'system_default',
    },
    fajrSoundType: 'fajr_makkah',
    useSpecificFajrSound: true,
    customAudio: null,
    preReminderMinutes: 0,
    replacedVoices: {},
    deletedVoices: [],
  },
  temperatureUnit: 'C',
  timeFormat24h: true,
  hasCompletedOnboarding: false,
  language: 'fr',
  hijriAdjustment: 0,
  keepAwakeMode: 'reading_and_listening',
  quranSettings: {
    translationLang: 'fr',
    arabicFontSize: 24,
    translationFontSize: 14,
    reciterId: 'mishary', // Mishary Rashid Alafasy default
  },
  ongoingNotification: true,
  widgetSettings: {
    prayerWidget: { theme: 'auto', opacity: 100 },
    prayerWidgetSmall: { theme: 'auto', opacity: 100 },
    prayerWidgetHijriSquare: { theme: 'auto', opacity: 100 },
    prayerWidgetHijri: { theme: 'auto', opacity: 100 },
    prayerWidgetFull: { theme: 'auto', opacity: 100 },
    prayerWidgetVerse: { theme: 'auto', opacity: 100 },
    prayerWidgetCelestial: { theme: 'auto', opacity: 100 },
    prayerWidgetDashboard: { theme: 'auto', opacity: 100 },
  },
  aodAutoOnCharging: false,
  aodShowSeconds: false,
};

const SETTINGS_KEY = 'wal_asr_settings_v1';
let currentSettings: AppSettings = { ...DEFAULT_SETTINGS };

export function getSettings(): AppSettings {
  return currentSettings;
}

import AsyncStorage from '@react-native-async-storage/async-storage';

export async function loadSettingsFromStorage(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const parsedAdhan = parsed.adhanAudio || {};
      const generalSound = parsedAdhan.soundType || DEFAULT_SETTINGS.adhanAudio.soundType || 'makkah';
      const fajrFallback = (parsedAdhan.useSpecificFajrSound !== false && parsedAdhan.fajrSoundType)
        ? parsedAdhan.fajrSoundType
        : generalSound;

      const rawPrayerSounds = parsedAdhan.prayerSounds || {};
      const migratedPrayerSounds: Record<NotificationPrayerKey, string> = {
        fajr: rawPrayerSounds.fajr || fajrFallback,
        sunrise: rawPrayerSounds.sunrise || 'system_default',
        dhuhr: rawPrayerSounds.dhuhr || generalSound,
        asr: rawPrayerSounds.asr || generalSound,
        maghrib: rawPrayerSounds.maghrib || generalSound,
        isha: rawPrayerSounds.isha || generalSound,
        middleOfTheNight: rawPrayerSounds.middleOfTheNight || 'system_default',
        lastThirdOfTheNight: rawPrayerSounds.lastThirdOfTheNight || 'system_default',
      };

      currentSettings = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        ongoingNotification: parsed.ongoingNotification !== undefined ? parsed.ongoingNotification : true,
        aodAutoOnCharging: parsed.aodAutoOnCharging !== undefined ? parsed.aodAutoOnCharging : false,
        aodShowSeconds: parsed.aodShowSeconds !== undefined ? parsed.aodShowSeconds : false,
        offsets: {
          ...DEFAULT_SETTINGS.offsets,
          ...(parsed.offsets || {}),
        },
        adhanAudio: {
          ...DEFAULT_SETTINGS.adhanAudio,
          ...parsedAdhan,
          prayerSounds: migratedPrayerSounds,
        },
        quranSettings: {
          ...DEFAULT_SETTINGS.quranSettings,
          ...(parsed.quranSettings || {}),
          reciterId: normalizeReciterId(parsed.quranSettings?.reciterId),
          translationLang: (
            parsed.language === 'en'
              ? (parsed.quranSettings?.translationLang === 'fr' || parsed.quranSettings?.translationLang === 'ar_only' ? 'en' : (parsed.quranSettings?.translationLang || 'en'))
              : parsed.language === 'ar'
              ? (parsed.quranSettings?.translationLang === 'fr' || parsed.quranSettings?.translationLang === 'en' ? 'ar_only' : (parsed.quranSettings?.translationLang || 'ar_only'))
              : (parsed.quranSettings?.translationLang === 'ar_only' ? 'fr' : (parsed.quranSettings?.translationLang || 'fr'))
          ),
        },
        widgetSettings: {
          ...DEFAULT_SETTINGS.widgetSettings,
          ...(parsed.widgetSettings || {}),
        },
        goldTheme: parsed.goldTheme || 'gold_24k',
        homeBanner: parsed.homeBanner || 'bg-4',
        keepAwakeMode: parsed.keepAwakeMode || 'reading_and_listening',
      };
    }
  } catch (e) {
    console.warn('[settingsService] Error reading AsyncStorage:', e);
  }
  return currentSettings;
}

export function saveSettings(newSettings: Partial<AppSettings>): AppSettings {
  const updatedQuranSettings = {
    ...currentSettings.quranSettings,
    ...(newSettings.quranSettings || {}),
    reciterId: normalizeReciterId(newSettings.quranSettings?.reciterId || currentSettings.quranSettings?.reciterId),
  };

  // Synchronisation automatique de la traduction du Coran si la langue de l'application change
  if (newSettings.language && newSettings.language !== currentSettings.language) {
    if (!newSettings.quranSettings?.translationLang) {
      updatedQuranSettings.translationLang =
        newSettings.language === 'ar' ? 'ar_only' : newSettings.language === 'en' ? 'en' : 'fr';
    }
  }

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
      prayerSounds: {
        ...(currentSettings.adhanAudio.prayerSounds || {}),
        ...(newSettings.adhanAudio?.prayerSounds || {}),
      },
      replacedVoices: newSettings.adhanAudio?.replacedVoices !== undefined
        ? newSettings.adhanAudio.replacedVoices
        : (currentSettings.adhanAudio.replacedVoices || {}),
      deletedVoices: newSettings.adhanAudio?.deletedVoices !== undefined
        ? newSettings.adhanAudio.deletedVoices
        : (currentSettings.adhanAudio.deletedVoices || []),
    },
    quranSettings: updatedQuranSettings,
    widgetSettings: {
      ...currentSettings.widgetSettings,
      ...(newSettings.widgetSettings || {}),
    },
  };

  // Persist asynchronously
  AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(currentSettings)).catch((err) => {
    console.warn('[settingsService] Error saving to AsyncStorage:', err);
  });

  return currentSettings;
}
