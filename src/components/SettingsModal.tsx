import { ThemeColors } from '../theme/colors';

import React, { useState, useMemo, useCallback } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  Linking,
  ActivityIndicator,
  Platform,
  Animated,
  BackHandler,
  Dimensions,
} from 'react-native';

const SCREEN_HEIGHT = Dimensions.get('window').height;

import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';

import { WALASR_SVG_INLINED } from '../assets/walasrSvg';
import { WALASR_LOGO_GOLD_SVG } from '../assets/walasrLogoSvg';
import { inlineGradientHrefs } from '../assets/svgUtils';
import { BANNER_BG2_SVG_LIGHT, BANNER_BG2_SVG_DARK } from '../assets/bannerSvg';

import DynamicBanner from './DynamicBanner';
import { GoldBorderCard, WALASR_GOLD_PALETTE } from './GoldBorderCard';
import WalAsrLocationMap from './WalAsrLocationMap';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../theme/ThemeContext';
import { formatHighPrecisionCoordinates } from '../lib/astronomyMetrics';

import {
  toggleAudioPreview,
  stopAudioPreview,
  subscribeAudioState,
  SOUND_CATALOG,
  SoundOptionItem,
} from '../lib/audioService';

import { triggerTestAdhanNotification, stopTestAdhanNotification } from '../notifications/prayerNotifications';

import {
  AppSettings,
  CityConfig,
  PREDEFINED_CITIES,
  DEFAULT_SETTINGS,
  CALCULATION_METHODS,
  HIGH_LATITUDE_RULES,
  POLAR_CIRCLE_RESOLUTIONS,
  CalculationMethodKey,
  MadhabKey,
  HighLatitudeRuleKey,
  PolarCircleResolutionKey,
  getCityDisplayName,
  getCityDisplayCountry,
  getCountryFlag,
  getAutomatedPrayerProfile,
  AutomatedPrayerProfile,
} from '../lib/settingsService';

import { getTranslation, formatDigits, toArabicDigits } from '../lib/i18n/translations';
import { syncPrayerWidget } from '../widget/syncPrayerWidget';
import { getPrayerTimesForLocation } from '../lib/prayerService';
import { formatHijriUmmAlQura } from '../lib/hijri';



// react-native-svg ne supporte pas xlink:href sur les dégradés : on recopie les stops
const ABOUT_ICON_XML = inlineGradientHrefs(WALASR_SVG_INLINED);
const ABOUT_LOGO_GOLD_XML = inlineGradientHrefs(WALASR_LOGO_GOLD_SVG);

export interface GpsDetails {
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  cityName: string;
  district?: string;
  region?: string;
  country?: string;
  formattedAddress?: string;
  timestamp: number;
}

import { CurrentWeather } from '../lib/weatherService';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: Partial<AppSettings>) => void;
  onRequestGpsLocation: () => Promise<void> | void;
  gpsDetails?: GpsDetails | null;
  isLocating?: boolean;
  gpsError?: string | null;
  weather?: CurrentWeather | null;
}

type TabType = 'location' | 'prayer' | 'audio' | 'theme' | 'quran' | 'widgets' | 'about';

const SETTINGS_I18N = {
  fr: {
    locationGpsTitle: 'Localisation GPS',
    locationGpsSub: 'Capteurs GNSS & satellites actifs',
    locationGpsActive: 'Actif',
    locationGpsAcquiring: 'Acquisition des signaux satellites GNSS en cours...',
    locationLat: 'Latitude',
    locationLng: 'Longitude',
    locationAccuracy: 'Précision GNSS',
    locationAltitude: 'Altitude',
    locationSatelliteActive: 'Satellite actif',
    locationCalculating: 'Calcul en cours',
    locationTapGps: 'Appuyez ci-dessous pour capturer vos coordonnées satellites précises.',
    locationUpdateBtn: 'Actualiser ma position',
    locationUpdatingBtn: 'Acquisition satellite...',
    locationMapTitle: 'Carte satellite',
    locationCityTitle: 'Rechercher une ville',
    locationSearchPlaceholder: 'Rechercher une ville, un pays...',
    locationManualTitle: 'Coordonnées manuelles',
    locationManualSub: 'Saisissez la latitude et la longitude pour configurer votre position.',
    locationManualLat: 'Latitude (°)',
    locationManualLng: 'Longitude (°)',
    locationManualAlt: 'Altitude (m)',
    locationManualName: 'Nom du lieu',
    locationManualApplyBtn: 'Appliquer les coordonnées',
    locationManualCopyGpsBtn: 'Copier la position GPS',
    locationManualApplied: 'Coordonnées appliquées avec succès !',
    locationManualError: 'Veuillez saisir une latitude (-90 à +90) et une longitude (-180 à +180) valides.',

    prayerCalcMethodTitle: 'Méthode de calcul astronomique',
    prayerMadhabTitle: 'Jurisprudence du Asr (Madhab)',
    prayerMadhabShafi: 'Standard (Chaféite, Malikite, Hanbalite)',
    prayerMadhabShafiSub: 'Ombre = 1x',
    prayerMadhabHanafi: 'Hanafite',
    prayerMadhabHanafiSub: 'Ombre = 2x',
    prayerHighLatTitle: 'Règle des Hautes Latitudes',
    prayerHighLatHelp: 'Pour les latitudes élevées en été (Scandinavie, UK, Canada) où la nuit noire ne tombe jamais.',
    prayerPolarTitle: 'Résolution Cercle Polaire',
    prayerPolarHelp: 'Gestion du soleil de minuit et de la nuit polaire au-delà de 65°N/S.',
    prayerOffsetsTitle: 'Calibrage des minutes (Mosquée locale)',
    prayerOffsetsHelp: "Ajustez les horaires (+/- minutes) pour concorder avec l'horloge de votre mosquée.",
    hijriAdjustTitle: 'Ajustement hégirien',
    hijriAdjustHelp: "Ajustez de ±1 ou ±2 jours selon l'annonce officielle ou l'observation locale.",
    hijriAdjustAuto: '0 j',
    fajr: 'Fajr',
    sunrise: 'Chourouq',
    dhuhr: 'Dhouhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Icha',

    themeTitle: 'Apparence',
    themeHelp: "Choisissez entre le mode sombre céleste, le mode clair haute visibilité, ou laissez l'application s'adapter automatiquement à votre système.",
    themeAutoLabel: 'Automatique (Système)',
    themeAutoSub: 'Bascule automatiquement selon le réglage de votre téléphone Android',
    themeDarkLabel: 'Mode Sombre (Céleste)',
    themeDarkSub: 'Noir profond, tons or et indigo, idéal pour la nuit et préserver la batterie',
    themeLightLabel: 'Mode Clair (Journée)',
    themeLightSub: 'Fond épuré, contraste élevé, idéal pour la lecture sous le soleil',
    themeLangTitle: 'Langue',
    themeLangHelp: "Choisissez la langue d'affichage globale pour tous les écrans, calculs et notifications.",
    langFrSub: 'Interface intégrale en français, termes islamiques et transcriptions phonétiques',
    langEnSub: 'Full English interface with standard Islamic terminology and English metrics',
    langArSub: 'واجهة كاملة باللغة العربية مع دعم الخط العربي الأصيل والمصطلحات الشرعية',

    audioTitle: 'Adhan & Notifications',
    audioFajrLabel: 'Adhan du Fajr',
    audioFajrSub: "Avertissement de l'aube · Formule spécifique avec Tathwib",
    audioSunriseLabel: 'Notification du Chourouq',
    audioSunriseSub: "Lever du soleil · Fin de l'heure du Fajr",
    audioDhuhrLabel: 'Adhan du Dhouhr',
    audioDhuhrSub: 'Midi solaire',
    audioAsrLabel: 'Adhan du Asr',
    audioAsrSub: 'Après-midi',
    audioMaghribLabel: 'Adhan du Maghrib',
    audioMaghribSub: 'Coucher du soleil',
    audioIshaLabel: "Adhan de l'Icha",
    audioIshaSub: 'Nuit',
    audioFajrSpecificTitle: 'Adhan du Fajr',
    audioFajrSpecificHelp: "L'Adhan de l'aube (Fajr) se distingue par l'adjonction de la formule sacrée du Tathwib : « الصلاة خير من النوم » (La prière est meilleure que le sommeil). Vous pouvez choisir une voix dédiée spécialement au Fajr.",
    audioFajrSpecificToggleTitle: 'Adhan spécifique pour le Fajr',
    audioFajrSpecificToggleSub: 'Activer une voix avec formule du Tathwib pour le matin',
    audioMuadhinTitle: "Voix de l'Adhan (Dhohr, Asr, Maghrib, Icha)",
    audioDeviceTitle: 'Notifications',
    audioDeviceDefaultLabel: "Notification par défaut",
    audioDeviceDefaultSub: 'Utilise la sonnerie système configurée sur votre téléphone Android',
    audioBeepLabel: 'Bip discret / Réunion',
    audioBeepSub: 'Sonnerie discrète pour le bureau ou réunions',
    audioOpenDeviceSettingsTitle: "Ouvrir les sons de l'appareil",
    audioOpenDeviceSettingsSub: 'Gérer les tonalités et volumes de notifications dans les paramètres Android',
    audioCustomTitle: 'Audio personnalisé',
    audioCustomImported: 'Audio personnalisé importé',
    audioCustomReplace: 'Remplacer le fichier audio',
    audioCustomUpload: 'Téléverser un fichier audio',
    audioCustomSelected: 'Sélectionné',
    audioCustomChoose: 'Choisir',
  },
  en: {
    locationGpsTitle: 'Ultra-Precise GPS Location',
    locationGpsSub: 'Active GNSS & satellite sensors',
    locationGpsActive: 'Active',
    locationGpsAcquiring: 'Acquiring GNSS satellite signals...',
    locationLat: 'Latitude',
    locationLng: 'Longitude',
    locationAccuracy: 'GNSS Accuracy',
    locationAltitude: 'Altitude',
    locationSatelliteActive: 'Active satellite',
    locationCalculating: 'Calculating...',
    locationTapGps: 'Tap below to acquire your precise satellite coordinates.',
    locationUpdateBtn: 'Update my location',
    locationUpdatingBtn: 'Acquiring satellite...',
    locationMapTitle: 'Satellite Map',
    locationCityTitle: 'Search City',
    locationSearchPlaceholder: 'Search a city, country...',
    locationManualTitle: 'Manual Coordinates',
    locationManualSub: 'Enter latitude and longitude to configure your position.',
    locationManualLat: 'Latitude (°)',
    locationManualLng: 'Longitude (°)',
    locationManualAlt: 'Altitude (m)',
    locationManualName: 'Location Name',
    locationManualApplyBtn: 'Apply Coordinates',
    locationManualCopyGpsBtn: 'Copy Current GPS',
    locationManualApplied: 'Coordinates applied successfully!',
    locationManualError: 'Please enter a valid latitude (-90 to +90) and longitude (-180 to +180).',

    prayerCalcMethodTitle: 'Astronomical Calculation Method',
    prayerMadhabTitle: 'Asr Jurisprudence (Madhab)',
    prayerMadhabShafi: "Standard (Shafi'i, Maliki, Hanbali)",
    prayerMadhabShafiSub: 'Shadow = 1x',
    prayerMadhabHanafi: 'Hanafi',
    prayerMadhabHanafiSub: 'Shadow = 2x',
    prayerHighLatTitle: 'High Latitude Rule',
    prayerHighLatHelp: 'For high latitudes in summer where night never gets completely dark.',
    prayerPolarTitle: 'Polar Circle Resolution',
    prayerPolarHelp: 'Handling midnight sun and polar night beyond 65°N/S.',
    prayerOffsetsTitle: 'Minute Adjustments (Local Mosque)',
    prayerOffsetsHelp: 'Adjust prayer times (+/- minutes) to match your local mosque timetable.',
    hijriAdjustTitle: 'Hijri Adjustment',
    hijriAdjustHelp: 'Adjust ±1 or ±2 days according to official announcements.',
    hijriAdjustAuto: '0 d',
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',

    themeTitle: 'Appearance',
    themeHelp: 'Choose between celestial dark mode, high-visibility light mode, or let the app adapt automatically to your system.',
    themeAutoLabel: 'Automatic (System)',
    themeAutoSub: 'Switches automatically based on your Android device settings',
    themeDarkLabel: 'Dark Mode (Celestial)',
    themeDarkSub: 'Deep black, gold & indigo tones, ideal for night and battery saving',
    themeLightLabel: 'Light Mode (Daylight)',
    themeLightSub: 'Crisp background, high contrast, ideal for reading under daylight',
    themeLangTitle: 'Language',
    themeLangHelp: 'Choose the global display language for all screens, calculations, and notifications.',
    langFrSub: 'Interface intégrale en français, termes islamiques et transcriptions phonétiques',
    langEnSub: 'Full English interface with standard Islamic terminology and English metrics',
    langArSub: 'واجهة كاملة باللغة العربية مع دعم الخط العربي الأصيل والمصطلحات الشرعية',

    audioTitle: 'Adhan & Notifications',
    audioFajrLabel: 'Fajr Adhan',
    audioFajrSub: 'Dawn notification · Specific formula with Tathweeb',
    audioSunriseLabel: 'Sunrise Notification',
    audioSunriseSub: 'Sunrise · End of Fajr prayer window',
    audioDhuhrLabel: 'Dhuhr Adhan',
    audioDhuhrSub: 'Solar noon',
    audioAsrLabel: 'Asr Adhan',
    audioAsrSub: 'Afternoon',
    audioMaghribLabel: 'Maghrib Adhan',
    audioMaghribSub: 'Sunset and breaking fast',
    audioIshaLabel: 'Isha Adhan',
    audioIshaSub: 'Night',
    audioFajrSpecificTitle: 'Fajr Adhan',
    audioFajrSpecificHelp: "The dawn Adhan includes the sacred Tathweeb formula: « الصلاة خير من النوم » (Prayer is better than sleep). You can choose a specific voice dedicated to Fajr.",
    audioFajrSpecificToggleTitle: 'Specific Fajr Adhan',
    audioFajrSpecificToggleSub: 'Enable a voice with Tathweeb formula for the morning',
    audioMuadhinTitle: 'Adhan Voice',
    audioDeviceTitle: 'Notifications',
    audioDeviceDefaultLabel: 'System Default Notification',
    audioDeviceDefaultSub: 'Uses the system notification ringtone configured on your Android device',
    audioBeepLabel: 'Discreet Beep / Meeting',
    audioBeepSub: 'Subtle sound suitable for office or meetings',
    audioOpenDeviceSettingsTitle: 'Open Device Sounds',
    audioOpenDeviceSettingsSub: 'Manage notification tones and volume in Android settings',
    audioCustomTitle: 'Custom Audio',
    audioCustomImported: 'Imported custom audio',
    audioCustomReplace: 'Replace audio file',
    audioCustomUpload: 'Upload audio file',
    audioCustomSelected: 'Selected',
    audioCustomChoose: 'Choose',
  },
  ar: {
    locationGpsTitle: 'تحديد الموقع عبر GPS عالي الدقة',
    locationGpsSub: 'مستشعرات GNSS والأقمار الصناعية نشطة',
    locationGpsActive: 'نشط',
    locationGpsAcquiring: 'جاري استقبال إشارات الأقمار الصناعية GNSS...',
    locationLat: 'خط العرض',
    locationLng: 'خط الطول',
    locationAccuracy: 'دقة GNSS',
    locationAltitude: 'الارتفاع',
    locationSatelliteActive: 'قمر صناعي متصل',
    locationCalculating: 'جاري الحساب...',
    locationTapGps: 'اضغط بالأسفل لجلب إحداثيات موقعك الدقيقة عبر الأقمار الصناعية.',
    locationUpdateBtn: 'تحديث موقعي',
    locationUpdatingBtn: 'جاري الاتصال بالأقمار...',
    locationMapTitle: 'الخريطة الفضائية',
    locationCityTitle: 'البحث عن مدينة',
    locationSearchPlaceholder: 'ابحث عن مدينة أو دولة...',
    locationManualTitle: 'إحداثيات يدوية',
    locationManualSub: 'أدخل خطي العرض والطول لضبط موقعك.',
    locationManualLat: 'خط العرض (°)',
    locationManualLng: 'خط الطول (°)',
    locationManualAlt: 'الارتفاع (م)',
    locationManualName: 'اسم الموقع',
    locationManualApplyBtn: 'تطبيق الإحداثيات',
    locationManualCopyGpsBtn: 'نسخ إحداثيات GPS',
    locationManualApplied: 'تم تطبيق الإحداثيات بنجاح!',
    locationManualError: 'يرجى إدخال خط عرض (-90 إلى 90) وخط طول (-180 إلى 180) صحيحين.',

    prayerCalcMethodTitle: 'طريقة الحساب الفلكي للمواقيت',
    prayerMadhabTitle: 'المذهب الفقهي لصلاة العصر',
    prayerMadhabShafi: 'الجمهور (شافعي، مالكي، حنبلي)',
    prayerMadhabShafiSub: 'ظل المثل (١x)',
    prayerMadhabHanafi: 'المذهب الحنفي',
    prayerMadhabHanafiSub: 'ظل المثلين (٢x)',
    prayerHighLatTitle: 'قاعدة خطوط العرض العليا',
    prayerHighLatHelp: 'للمناطق الشمالية في الصيف (إسكندنافيا، بريطانيا، كندا) حيث لا يغيب الشفق تماماً.',
    prayerPolarTitle: 'معالجة الدائرة القطبية',
    prayerPolarHelp: 'معالجة ظاهرة شمس منتصف الليل والليل القطبي للمناطق وراء خط ٦٥°.',
    prayerOffsetsTitle: 'ضبط الدقائق (حسب مسجد حيك)',
    prayerOffsetsHelp: 'تعديل أوقات الصلاة بالزيادة أو النقصان لمطابقة توقيت مسجدك المحلي.',
    hijriAdjustTitle: 'تعديل التاريخ الهجري',
    hijriAdjustHelp: 'تعديل بـ ±١ أو ±٢ يوم حسب الإعلان الشرعي الرسمي.',
    hijriAdjustAuto: '٠ ي',
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',

    themeTitle: 'المظهر',
    themeHelp: 'اختر بين الوضع الداكن الفلكي، الوضع الفاتح عالي التباين، أو الضبط التلقائي حسب نظام هاتفك.',
    themeAutoLabel: 'تلقائي (حسب النظام)',
    themeAutoSub: 'يتغير تلقائياً حسب إعدادات المظهر في هاتفك الأندرويد',
    themeDarkLabel: 'الوضع الداكن (فلكي)',
    themeDarkSub: 'سواد عميق مع لمسات ذهبية وليليّة مريح للعين وموفر للبطارية',
    themeLightLabel: 'الوضع الفاتح (نهاري)',
    themeLightSub: 'خلفية نقية بتباين عالي مثالية للقراءة في وضح النهار',
    themeLangTitle: 'اللغة',
    themeLangHelp: 'اختر لغة العرض العامة لكافة الشاشات، الحسابات والإشعارات.',
    langFrSub: 'Interface intégrale en français, termes islamiques et transcriptions phonétiques',
    langEnSub: 'Full English interface with standard Islamic terminology and English metrics',
    langArSub: 'واجهة كاملة باللغة العربية مع دعم الخط العربي الأصيل والمصطلحات الشرعية',

    audioTitle: 'الأذان والإشعارات',
    audioFajrLabel: 'أذان الفجر',
    audioFajrSub: 'نداء الصباح المبارك · صيغة خاصة مع التثويب',
    audioSunriseLabel: 'تنبيه الشروق',
    audioSunriseSub: 'شروق الشمس · خروج وقت صلاة الفجر',
    audioDhuhrLabel: 'أذان الظهر',
    audioDhuhrSub: 'الزوال ومنتصف النهار الفلكي',
    audioAsrLabel: 'أذان العصر',
    audioAsrSub: 'دخول وقت صلاة العصر',
    audioMaghribLabel: 'أذان المغرب',
    audioMaghribSub: 'غروب الشمس وموعد الإفطار',
    audioIshaLabel: 'أذان العشاء',
    audioIshaSub: 'دخول وقت صلاة العشاء وبداية الليل',
    audioFajrSpecificTitle: 'أذان الفجر',
    audioFajrSpecificHelp: 'يتميز أذان الفجر بإضافة جملة التثويب النبوية: «الصلاة خير من النوم». يمكنك اختيار صوت مخصص لأذان الفجر.',
    audioFajrSpecificToggleTitle: 'تخصيص أذان مستقل للفجر',
    audioFajrSpecificToggleSub: 'تفعيل مؤذن بصوت التثويب لصلاة الفجر',
    audioMuadhinTitle: 'صوت الأذان',
    audioDeviceTitle: 'الإشعارات',
    audioDeviceDefaultLabel: 'نغمة الإشعار الافتراضية للجهاز',
    audioDeviceDefaultSub: 'استخدام صوت الإشعارات المضبوط في هاتفك الأندرويد',
    audioBeepLabel: 'نغمة تنبيه خافتة / للاجتماعات',
    audioBeepSub: 'رنين هادئ وخفيف مناسب لأوقات العمل والاجتماعات',
    audioOpenDeviceSettingsTitle: 'فتح إعدادات أصوات الجهاز',
    audioOpenDeviceSettingsSub: 'إدارة نغمات ومستويات صوت الإشعارات في إعدادات أندرويد',
    audioCustomTitle: 'صوت مخصص',
    audioCustomImported: 'تم استيراد الصوت المخصص بنجاح',
    audioCustomReplace: 'استبدال الملف الصوتي',
    audioCustomUpload: 'تحميل ملف صوتي',
    audioCustomSelected: 'مُفعّل',
    audioCustomChoose: 'اختيار',
  },
};

const CALC_METHODS_I18N: Record<string, Record<string, { label: string; desc: string }>> = {
  ar: {
    MuslimWorldLeague: { label: 'رابطة العالم الإسلامي (MWL)', desc: 'الفجر ١٨°، العشاء ١٧°. معتمدة وموصى بها في أوروبا وفرنسا.' },
    UmmAlQura: { label: 'أم القرى (مكة المكرمة)', desc: 'الفجر ١٨.٥°، العشاء ٩٠ دقيقة بعد المغرب (١٢٠ دقيقة في رمضان).' },
    Egyptian: { label: 'الهيئة المصرية العامة للمساحة', desc: 'الفجر ١٩.٥°، العشاء ١٧.٥°. مصر، شمال إفريقيا والشرق الأوسط.' },
    NorthAmerica: { label: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', desc: 'الفجر ١٥°، العشاء ١٥°. الولايات المتحدة وكندا.' },
    Turkey: { label: 'رئاسة الشؤون الدينية التركية (Diyanet)', desc: 'الفجر ١٨°، العشاء ١٧°. تركيا والجاليات في أوروبا.' },
    MoonsightingCommittee: { label: 'لجنة رؤية الهلال (Moonsighting)', desc: 'الفجر ١٨°، العشاء ١٨°. حساب فلكي دقيق بالرؤية.' },
    Dubai: { label: 'دبي (الإمارات العربية المتحدة)', desc: 'الفجر ١٨.٢°، العشاء ١٨.٢°. معتمدة في دولة الإمارات.' },
    Qatar: { label: 'قطر', desc: 'الفجر ١٨°، العشاء ٩٠ دقيقة بعد المغرب.' },
    Kuwait: { label: 'الكويت', desc: 'الفجر ١٨°، العشاء ١٧.٥°.' },
    Singapore: { label: 'سنغافورة (MUIS)', desc: 'الفجر ٢٠°، العشاء ١٨°.' },
    Tehran: { label: 'جامعة طهران', desc: 'الفجر ١٧.٧°، المغرب ٤.٥°، العشاء ١٤°.' },
  },
  en: {
    MuslimWorldLeague: { label: 'Muslim World League (MWL)', desc: 'Fajr 18°, Isha 17°. Recommended in Europe & France.' },
    UmmAlQura: { label: 'Umm al-Qura (Makkah)', desc: 'Fajr 18.5°, Isha 90 min after Maghrib (120 min during Ramadan).' },
    Egyptian: { label: 'Egyptian General Authority', desc: 'Fajr 19.5°, Isha 17.5°. Africa & Middle East.' },
    NorthAmerica: { label: 'ISNA (North America)', desc: 'Fajr 15°, Isha 15°. USA & Canada.' },
    Turkey: { label: 'Diyanet (Turkey)', desc: 'Fajr 18°, Isha 17°. Turkey & Turkish communities.' },
    MoonsightingCommittee: { label: 'Moonsighting Committee', desc: 'Fajr 18°, Isha 18°. Strict astronomical moonsighting.' },
    Dubai: { label: 'Dubai (UAE)', desc: 'Fajr 18.2°, Isha 18.2°. Recommended in the UAE.' },
    Qatar: { label: 'Qatar', desc: 'Fajr 18°, Isha 90 min after Maghrib.' },
    Kuwait: { label: 'Kuwait', desc: 'Fajr 18°, Isha 17.5°.' },
    Singapore: { label: 'Singapore (MUIS)', desc: 'Fajr 20°, Isha 18°.' },
    Tehran: { label: 'University of Tehran', desc: 'Fajr 17.7°, Maghrib 4.5°, Isha 14°.' },
  },
};

const HIGH_LAT_I18N: Record<string, Record<string, { label: string; desc: string }>> = {
  ar: {
    middleofthenight: { label: 'منتصف الليل (Middle of the Night)', desc: 'الفجر والعشاء لا يتجاوزان نصف طول الليل.' },
    seventhofthenight: { label: 'سُبع الليل (Seventh of the Night)', desc: 'الفجر والعشاء محصوران في سُبع الليل. موصى به فوق ٤٨° شمالاً.' },
    twilightangle: { label: 'زاوية الشفق (Twilight Angle)', desc: 'حساب نسبي يعتمد على نسبة زاوية الشفق.' },
  },
  en: {
    middleofthenight: { label: 'Middle of the Night', desc: 'Fajr and Isha do not exceed half of the night duration.' },
    seventhofthenight: { label: 'Seventh of the Night', desc: 'Fajr and Isha are limited to 1/7th of the night. Recommended above 48°N.' },
    twilightangle: { label: 'Twilight Angle', desc: 'Proportional calculation based on twilight angle ratio.' },
  },
};

const POLAR_I18N: Record<string, Record<string, { label: string; desc: string }>> = {
  ar: {
    AqrabBalad: { label: 'أقرب بلدة معتدلة (Aqrab Balad)', desc: 'اعتماد مواقيت أقرب مدينة تقع تحت الدائرة القطبية (موصى به).' },
    AqrabYaum: { label: 'أقرب يوم عادي (Aqrab Yaum)', desc: 'اعتماد مواقيت آخر يوم طبيعي قبل شمس منتصف الليل.' },
    Unresolved: { label: 'بدون تعديل (Unresolved)', desc: 'لا يتم تطبيق أي تعويض بديل لشمس منتصف الليل.' },
  },
  en: {
    AqrabBalad: { label: 'Nearest City (Aqrab Balad)', desc: 'Uses prayer times of the nearest city below the polar circle (recommended).' },
    AqrabYaum: { label: 'Nearest Day (Aqrab Yaum)', desc: 'Uses prayer times of the last regular day before midnight sun.' },
    Unresolved: { label: 'Standard (Unresolved)', desc: 'No substitute correction for midnight sun.' },
  },
};

const FAJR_VOICES_I18N: Record<string, Record<string, { label: string; sub: string }>> = {
  ar: {
    fajr_makkah: { label: 'فجر مكة المكرمة (المسجد الحرام)', sub: 'نداء الفجر الخاشع مع التثويب من الحرم المكي' },
    fajr_madinah: { label: 'فجر المدينة المنورة (المسجد النبوي)', sub: 'سكينة وطمأنينة الحرم النبوي مع التثويب' },
    fajr_abdul_basit: { label: 'فجر الشيخ عبد الباسط عبد الصمد', sub: 'المقام المصري التراثي الخالد مع التثويب' },
    fajr_aqsa: { label: 'فجر المسجد الأقصى المبارك (القدس)', sub: 'نداء الفجر من رحاب أولى القبلتين الشريف' },
  },
  en: {
    fajr_makkah: { label: 'Fajr · Makkah (Al-Masjid Al-Haram)', sub: 'Dawn call with Tathweeb from the Holy Mosque' },
    fajr_madinah: { label: 'Fajr · Madinah (Masjid An-Nabawi)', sub: "Serene dawn call from the Prophet's Mosque" },
    fajr_abdul_basit: { label: 'Fajr · Sheikh Abdul Basit', sub: 'Classic Egyptian makam with wake-up call' },
    fajr_aqsa: { label: 'Fajr · Al-Aqsa Mosque (Al-Quds)', sub: 'Sacred dawn over Jerusalem with Tathweeb' },
  },
};

const STANDARD_VOICES_I18N: Record<string, Record<string, { label: string; sub: string }>> = {
  ar: {
    makkah: { label: 'أذان مكة المكرمة (المسجد الحرام)', sub: 'صوت جليل ومهيب من الحرم المكي' },
    madinah: { label: 'أذان المدينة المنورة (المسجد النبوي)', sub: 'سكينة ونفحات إيمانية من مدينة رسول الله' },
    quds: { label: 'أذان القدس الشريف (المسجد الأقصى)', sub: 'نغم مقدسي فلسطيني أصيل' },
    abdul_basit: { label: 'أذان الشيخ عبد الباسط عبد الصمد', sub: 'تلاوة وأداء تراثي مصري عريق' },
    minshawi: { label: 'أذان الشيخ محمد صديق المنشاوي', sub: 'أداء خاشع مؤثر ومتقن' },
    short_takbeer: { label: 'تكبيرات مختصرة (الله أكبر ٢x)', sub: 'تنبيه هادئ وسريع ومختصر' },
  },
  en: {
    makkah: { label: 'Adhan of Makkah (Al-Masjid Al-Haram)', sub: 'Majestic voice from the Grand Mosque' },
    madinah: { label: 'Adhan of Madinah (Masjid An-Nabawi)', sub: 'Peaceful and serene tones of Madinah' },
    quds: { label: 'Adhan of Al-Quds (Al-Aqsa Mosque)', sub: 'Traditional Palestinian melody' },
    abdul_basit: { label: 'Sheikh Abdul Basit Abdus Samad', sub: 'Classic heritage recording from Egypt' },
    minshawi: { label: 'Sheikh Mohamed Siddiq El-Minshawi', sub: 'Deeply spiritual and reverent recitation' },
    short_takbeer: { label: 'Short Takbeer (Allahu Akbar 2x)', sub: 'Brief and subtle notification' },
  },
};

async function safeFetch(url: string, timeoutMs = 5000): Promise<Response> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Network timeout')), timeoutMs);
  });
  try {
    const res = await Promise.race([fetch(url), timeoutPromise]);
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
  settings,
  onSaveSettings,
  onRequestGpsLocation,
  gpsDetails,
  isLocating = false,
  gpsError = null,
  weather = null,
}) => {
  const { theme: colors, isDark } = useTheme();

  // Local state for draft settings with complete adhanAudio defaults
  const sanitizedSettings = useMemo(() => ({
    ...settings,
    adhanAudio: Object.assign({}, DEFAULT_SETTINGS.adhanAudio, settings.adhanAudio),
  }), [settings]);

  const [localSettings, setLocalSettings] = useState<AppSettings>(sanitizedSettings);
  const lang = (localSettings.language || 'fr') as 'fr' | 'en' | 'ar';
  const t = getTranslation(lang);
  const isRTL = lang === 'ar';
  const i18n = SETTINGS_I18N[lang] || SETTINGS_I18N.fr;
  const styles = useMemo(() => getStyles(colors, isDark, isRTL), [colors, isDark, isRTL]);
  const [activeTab, setActiveTab] = useState<TabType>('location');
  const tabsScrollRef = React.useRef<ScrollView>(null);
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const [shouldRender, setShouldRender] = useState(visible);

  const SETTINGS_TABS = useMemo<Array<{ key: TabType; icon: keyof typeof Ionicons.glyphMap; label: string }>>(() => [
    { key: 'location', icon: 'location-outline', label: t.settingsTabLocation },
    { key: 'prayer', icon: 'time-outline', label: t.settingsTabPrayers },
    { key: 'theme', icon: 'color-palette-outline', label: t.settingsTabTheme },
    { key: 'audio', icon: 'volume-high-outline', label: t.settingsTabAudio },
    { key: 'quran', icon: 'book-outline', label: t.settingsTabQuran },
    { key: 'widgets', icon: 'grid-outline', label: t.settingsTabWidgets },
    { key: 'about', icon: 'information-circle-outline', label: t.settingsTabAbout },
  ], [t]);

  // Positions/largeurs réelles des pastilles (mesurées via onLayout) et largeur visible
  // de la barre : permet de centrer précisément l'onglet actif (les pastilles n'ont pas
  // toutes la même largeur, une valeur fixe le collait au bord et le coupait).
  const tabLayoutsRef = React.useRef<Record<number, { x: number; width: number }>>({});
  const tabsViewportWidthRef = React.useRef(0);

  const handleTabPress = (tabKey: TabType, index: number) => {
    setActiveTab(tabKey);
    const layout = tabLayoutsRef.current[index];
    const viewportW = tabsViewportWidthRef.current;
    const targetX = layout && viewportW > 0
      ? layout.x + layout.width / 2 - viewportW / 2
      : index * 85 - 40;
    tabsScrollRef.current?.scrollTo({
      x: Math.max(0, targetX),
      animated: true,
    });
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualAlt, setManualAlt] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualCoordsFeedback, setManualCoordsFeedback] = useState<string | null>(null);
  const [manualCoordsError, setManualCoordsError] = useState<string | null>(null);
  const [currentlyPlayingKey, setCurrentlyPlayingKey] = useState<string | null>(null);
  const [isTestingAdhan, setIsTestingAdhan] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isSyncingWidget, setIsSyncingWidget] = useState(false);
  const [widgetSyncSuccess, setWidgetSyncSuccess] = useState(false);

  const syncWidgetsWithSettings = React.useCallback(async (newSettings: AppSettings) => {
    try {
      const now = new Date();
      const lat = localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.latitude : localSettings.selectedCity.latitude;
      const lon = localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.longitude : localSettings.selectedCity.longitude;
      const prayer = getPrayerTimesForLocation(
        lat,
        lon,
        now,
        newSettings.calculationMethod,
        newSettings.madhab,
        newSettings.offsets,
        newSettings.highLatitudeRule,
        newSettings.polarCircleResolution
      );
      const hijri = formatHijriUmmAlQura(now, lang, newSettings.hijriAdjustment);
      const cityName = localSettings.locationMode === 'gps' && gpsDetails
        ? (gpsDetails.cityName || gpsDetails.formattedAddress || 'Position actuelle')
        : getCityDisplayName(newSettings.selectedCity, lang);

      await syncPrayerWidget({
        prayer,
        cityName,
        hijri,
        language: lang,
        widgetSettings: newSettings.widgetSettings,
      });
    } catch (e) {
      console.warn('Auto widget sync error:', e);
    }
  }, [localSettings, gpsDetails, lang]);

  const handleManualWidgetSync = async () => {
    setIsSyncingWidget(true);
    setWidgetSyncSuccess(false);
    try {
      await syncWidgetsWithSettings(localSettings);
      setWidgetSyncSuccess(true);
      setTimeout(() => setWidgetSyncSuccess(false), 4000);
    } catch (e) {
      console.warn('Widget sync error:', e);
    } finally {
      setIsSyncingWidget(false);
    }
  };

  // Profil automatique des prières basé sur le lieu actuel
  const autoProfile = useMemo(() => {
    if (localSettings.locationMode === 'gps' && gpsDetails) {
      return getAutomatedPrayerProfile(gpsDetails.country, undefined, gpsDetails.latitude, gpsDetails.longitude);
    }
    return getAutomatedPrayerProfile(localSettings.selectedCity.country, undefined, localSettings.selectedCity.latitude, localSettings.selectedCity.longitude);
  }, [localSettings.locationMode, localSettings.selectedCity, gpsDetails]);

  // Only reset active tab when the modal transitions from closed to open
  const prevVisibleRef = React.useRef(visible);
  React.useEffect(() => {
    if (!prevVisibleRef.current && visible) {
      setActiveTab('location');
      tabsScrollRef.current?.scrollTo({ x: 0, animated: false });
    }
    prevVisibleRef.current = visible;
  }, [visible]);

  // Sync draft settings without resetting the active tab
  React.useEffect(() => {
    setLocalSettings(sanitizedSettings);
  }, [sanitizedSettings]);

  // Stop audio preview and adhan test when modal is closed
  React.useEffect(() => {
    if (!visible) {
      stopAudioPreview();
      stopTestAdhanNotification();
      setIsTestingAdhan(false);
    }
  }, [visible]);

  // Animation fluide d'ouverture et de fermeture du panneau de réglages
  React.useEffect(() => {
    if (visible) {
      setShouldRender(true);
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setShouldRender(false);
      });
    }
  }, [visible, slideAnim]);

  // Fermeture par le bouton retour matériel d'Android
  React.useEffect(() => {
    if (!visible) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => backHandler.remove();
  }, [visible, onClose]);

  // Listen to audio player state changes (playing key)
  React.useEffect(() => {
    const unsub = subscribeAudioState((playingKey) => {
      setCurrentlyPlayingKey(playingKey);
    });
    return () => unsub();
  }, []);

  const [onlineResults, setOnlineResults] = useState<CityConfig[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Instant local filtering + Debounced worldwide online search (Open-Meteo with Photon fallback)
  React.useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    setIsSearchingOnline(true);
    let isCancelled = false;

    const timer = setTimeout(async () => {
      const results: CityConfig[] = [];
      const targetLang = localSettings.language || 'fr';

      // 1. Primary: Open-Meteo Worldwide Geocoding API
      try {
        const res = await safeFetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=12&language=${targetLang}`,
          5000
        );
        if (res.ok) {
          const json = await res.json();
          if (json?.results && Array.isArray(json.results)) {
            for (const r of json.results) {
              results.push({
                id: `om_${r.id}`,
                name: r.name,
                nameAr: targetLang === 'ar' ? r.name : undefined,
                nameEn: targetLang === 'en' ? r.name : undefined,
                country: r.country || r.admin1 || '',
                countryAr: targetLang === 'ar' ? (r.country || r.admin1 || '') : undefined,
                countryEn: targetLang === 'en' ? (r.country || r.admin1 || '') : undefined,
                flag: getCountryFlag(r.country_code),
                latitude: r.latitude,
                longitude: r.longitude,
                timezone: r.timezone || 'UTC',
              });
            }
          }
        }
      } catch (e) {
        // Fallback to Photon
      }

      // 2. Secondary fallback: Photon (OpenStreetMap) if Open-Meteo returned 0 results or failed
      if (results.length === 0) {
        try {
          const photonRes = await safeFetch(
            `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=12`,
            5000
          );
          if (photonRes.ok) {
            const photonJson = await photonRes.json();
            if (photonJson?.features && Array.isArray(photonJson.features)) {
              for (const f of photonJson.features) {
                const p = f.properties;
                const coords = f.geometry?.coordinates;
                if (p && coords && coords.length >= 2) {
                  const name = p.name || p.city || p.locality || trimmed;
                  const country = p.country || p.state || '';
                  results.push({
                    id: `ph_${p.osm_id || Math.random()}`,
                    name,
                    nameAr: targetLang === 'ar' ? name : undefined,
                    nameEn: targetLang === 'en' ? name : undefined,
                    country,
                    countryAr: targetLang === 'ar' ? country : undefined,
                    countryEn: targetLang === 'en' ? country : undefined,
                    flag: getCountryFlag(p.countrycode),
                    latitude: coords[1],
                    longitude: coords[0],
                    timezone: 'UTC',
                  });
                }
              }
            }
          }
        } catch (e) { }
      }

      if (!isCancelled) {
        setOnlineResults(results);
        setIsSearchingOnline(false);
      }
    }, 300);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, localSettings.language]);

  const filteredLocalCities = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return PREDEFINED_CITIES;
    return PREDEFINED_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.nameAr && c.nameAr.toLowerCase().includes(q)) ||
        (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
        c.country.toLowerCase().includes(q) ||
        (c.countryAr && c.countryAr.toLowerCase().includes(q)) ||
        (c.countryEn && c.countryEn.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const displayedCities = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return []; // Liste de villes prédéterminées supprimée à la demande de l'utilisateur

    // Merge local matches with online results, prioritizing local and deduplicating
    if (onlineResults.length > 0) {
      const merged = [...filteredLocalCities];
      for (const online of onlineResults) {
        const alreadyExists = merged.some(
          (m) =>
            m.name.toLowerCase() === online.name.toLowerCase() ||
            (Math.abs(m.latitude - online.latitude) < 0.05 && Math.abs(m.longitude - online.longitude) < 0.05)
        );
        if (!alreadyExists) {
          merged.push(online);
        }
      }
      return merged;
    }

    return filteredLocalCities;
  }, [searchQuery, onlineResults, filteredLocalCities]);

  const handleSelectTheme = (theme: AppSettings['themeMode']) => {
    const updated: AppSettings = {
      ...localSettings,
      themeMode: theme,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectLanguage = (lang: AppSettings['language']) => {
    const updated: AppSettings = {
      ...localSettings,
      language: lang,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };
  const handleSelectCity = (city: CityConfig) => {
    const autoProf = getAutomatedPrayerProfile(city.country, undefined, city.latitude, city.longitude);
    const updated: AppSettings = {
      ...localSettings,
      locationMode: 'city',
      selectedCity: city,
      calculationMethod: autoProf.method,
      highLatitudeRule: autoProf.highLatitudeRule,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleCopyGpsToManual = useCallback(() => {
    if (gpsDetails) {
      setManualLat(gpsDetails.latitude.toFixed(6));
      setManualLng(gpsDetails.longitude.toFixed(6));
      if (gpsDetails.altitude != null) {
        setManualAlt(Math.round(gpsDetails.altitude).toString());
      }
      if (gpsDetails.formattedAddress || gpsDetails.cityName) {
        setManualName(gpsDetails.formattedAddress || gpsDetails.cityName);
      }
      setManualCoordsError(null);
    }
  }, [gpsDetails]);

  const handleApplyManualCoords = useCallback(() => {
    const latStr = manualLat.trim().replace(',', '.');
    const lngStr = manualLng.trim().replace(',', '.');
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setManualCoordsError(i18n.locationManualError);
      setManualCoordsFeedback(null);
      return;
    }

    setManualCoordsError(null);
    const name = manualName.trim() || `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`;

    const customCity: CityConfig = {
      id: `manual_${Date.now()}`,
      name,
      country: `WGS 84 (${lat.toFixed(4)}°, ${lng.toFixed(4)}°)`,
      countryAr: `WGS 84 (${lat.toFixed(4)}°, ${lng.toFixed(4)}°)`,
      countryEn: `WGS 84 (${lat.toFixed(4)}°, ${lng.toFixed(4)}°)`,
      flag: '📍',
      latitude: lat,
      longitude: lng,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    };

    handleSelectCity(customCity);
    setManualCoordsFeedback(i18n.locationManualApplied);
    setTimeout(() => setManualCoordsFeedback(null), 3000);
  }, [manualLat, manualLng, manualName, i18n, handleSelectCity]);

  const handleToggleGps = () => {
    let autoMethod = localSettings.calculationMethod;
    let autoHighLat = localSettings.highLatitudeRule;
    if (gpsDetails) {
      const prof = getAutomatedPrayerProfile(gpsDetails.country, undefined, gpsDetails.latitude, gpsDetails.longitude);
      autoMethod = prof.method;
      autoHighLat = prof.highLatitudeRule;
    }
    const updated: AppSettings = {
      ...localSettings,
      locationMode: 'gps',
      calculationMethod: autoMethod,
      highLatitudeRule: autoHighLat,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    onRequestGpsLocation();
  };

  const handleSelectMethod = (key: CalculationMethodKey) => {
    const updated: AppSettings = {
      ...localSettings,
      calculationMethod: key,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectMadhab = (madhab: MadhabKey) => {
    const updated: AppSettings = {
      ...localSettings,
      madhab,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectHighLat = (rule: HighLatitudeRuleKey) => {
    const updated: AppSettings = {
      ...localSettings,
      highLatitudeRule: rule,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectPolar = (res: PolarCircleResolutionKey) => {
    const updated: AppSettings = {
      ...localSettings,
      polarCircleResolution: res,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const adjustOffset = (prayerKey: keyof AppSettings['offsets'], delta: number) => {
    const currentVal = localSettings.offsets[prayerKey] || 0;
    const newVal = Math.max(-30, Math.min(30, currentVal + delta));
    const updated: AppSettings = {
      ...localSettings,
      offsets: {
        ...localSettings.offsets,
        [prayerKey]: newVal,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const selectHijriAdjustment = (adj: number) => {
    const updated: AppSettings = {
      ...localSettings,
      hijriAdjustment: adj,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  // Fixed toggle ensuring sunrise and all prayers toggle cleanly
  const toggleAdhanPrayer = (prayerKey: keyof AppSettings['adhanAudio']) => {
    const currentVal = !!localSettings.adhanAudio?.[prayerKey];
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        [prayerKey]: !currentVal,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const toggleUseSpecificFajrSound = () => {
    const currentVal = !!localSettings.adhanAudio?.useSpecificFajrSound;
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        useSpecificFajrSound: !currentVal,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const setSoundType = (type: string) => {
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        soundType: type,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const setFajrSoundType = (type: string) => {
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        fajrSoundType: type,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handlePickCustomAudio = async () => {
    try {
      setIsUploadingAudio(true);
      const hasNative = !!(globalThis as any)?.expo?.modules?.ExpoDocumentPicker;
      if (!hasNative) {
        alert('Le sélecteur de fichiers nécessite l\'installation du nouvel APK.');
        return;
      }
      const pickerMod = require('expo-document-picker');

      const result = await pickerMod.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        const updated: AppSettings = {
          ...localSettings,
          adhanAudio: {
            ...localSettings.adhanAudio,
            soundType: 'custom',
            customAudio: {
              uri: file.uri,
              name: file.name || 'Adhan_personnalise.mp3',
            },
          },
        };
        setLocalSettings(updated);
        onSaveSettings(updated);
      }
    } catch (err) {
      console.warn('Erreur téléversement audio:', err);
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleRemoveCustomAudio = () => {
    stopAudioPreview();
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        soundType: 'makkah',
        customAudio: null,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  if (!shouldRender && !visible) {
    return null;
  }

  const backdropOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT * 0.9, 0],
  });

  return (
    <View style={styles.modalOverlay} pointerEvents="box-none">
      {/* Fond sombre transparent avec fermeture au tap */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          {
            backgroundColor: colors.modalOverlay || 'rgba(0,0,0,0.65)',
            opacity: backdropOpacity,
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFillObject}
          activeOpacity={1}
          onPress={onClose}
        />
      </Animated.View>

      {/* Conteneur coulissant des réglages */}
      <Animated.View
        style={[
          styles.modalContainer,
          {
            backgroundColor: colors.bgSecondary,
            borderTopWidth: 0,
            transform: [{ translateY }],
          },
        ]}
      >
        {/* Ligne dorée métallique Thème Wal-Asr (identique aux pastilles) */}
        <LinearGradient
          colors={[...WALASR_GOLD_PALETTE.colors]}
          locations={[...WALASR_GOLD_PALETTE.locations]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 2,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            zIndex: 20,
          }}
        />
        {/* Header */}
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[{ flex: 1 }, isRTL ? { paddingLeft: 12, alignItems: 'flex-end' } : { paddingRight: 12, alignItems: 'flex-start' }]}>
            <Text style={[styles.headerTitle, { color: isDark ? '#f2e7d2' : '#0F172A', textAlign: isRTL ? 'right' : 'left' }]}>
              {t.settingsTitle}
            </Text>
          </View>


        </View>

          {/* Navigation Tabs - Horizontal Scrollable Pastilles */}
          <View style={[styles.tabBarWrapper, { borderBottomColor: isDark ? '#1F293D' : '#E2E8F0' }]}>
            <ScrollView
              ref={tabsScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onLayout={(e) => { tabsViewportWidthRef.current = e.nativeEvent.layout.width; }}
              contentContainerStyle={[styles.tabBarScrollContent, isRTL && { flexDirection: 'row-reverse' }]}
            >
              {SETTINGS_TABS.map((tab, idx) => {
                const isActive = activeTab === tab.key;
                return (
                  <View
                    key={tab.key}
                    onLayout={(e) => {
                      const { x, width } = e.nativeEvent.layout;
                      tabLayoutsRef.current[idx] = { x, width };
                    }}
                  >
                  <GoldBorderCard
                    borderWidth={isActive ? 1.5 : 1}
                    borderRadius={20}
                    angle="diagonal"
                    innerBackgroundColor={
                      isActive
                        ? (isDark ? '#0F4D44' : '#00798e')
                        : (isDark ? '#1C1E22' : '#F3EFEA')
                    }
                  >
                    <TouchableOpacity
                      style={[
                        styles.tabItem,
                        {
                          backgroundColor: 'transparent',
                          borderWidth: 0,
                        },
                      ]}
                      onPress={() => handleTabPress(tab.key, idx)}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name={tab.icon}
                        size={15}
                        color={
                          isActive
                            ? '#F2E7D2'
                            : (isDark ? 'rgba(242, 231, 210, 0.65)' : '#64748B')
                        }
                      />
                      <Text
                        style={[
                          styles.tabLabel,
                          {
                            color: isActive
                              ? '#F2E7D2'
                              : (isDark ? 'rgba(242, 231, 210, 0.65)' : '#64748B'),
                            fontFamily: isActive ? 'Outfit_700Bold' : 'Outfit_600SemiBold',
                            fontWeight: isActive ? '800' : '600',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  </GoldBorderCard>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* Content Body */}
          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
            {/* TAB 1: LOCATION */}
            {activeTab === 'location' && (
              <View style={styles.tabContent}>
                {/* GPS Auto Toggle Card */}
                <TouchableOpacity
                  style={{ width: '100%', marginBottom: localSettings.locationMode === 'gps' ? 10 : 16 }}
                  onPress={handleToggleGps}
                  activeOpacity={0.8}
                >
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={12}
                    angle="diagonal"
                    innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                    contentStyle={[styles.gpsCardHeader, isRTL && { flexDirection: 'row-reverse' }]}
                  >
                    <View style={[styles.gpsLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons name="navigate" size={18} color={colors.emerald} />
                      <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
                        <View style={[styles.gpsTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text style={styles.gpsTitle} numberOfLines={1}>{i18n.locationGpsTitle}</Text>
                          {localSettings.locationMode === 'gps' && (
                            <View style={styles.activeBadge}>
                              <Text style={styles.activeBadgeText}>{i18n.locationGpsActive}</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.gpsSubtitle}>{i18n.locationGpsSub}</Text>
                      </View>
                    </View>
                  </GoldBorderCard>
                </TouchableOpacity>

                {/* High Precision Telemetry Details when GPS is active */}
                {localSettings.locationMode === 'gps' && (
                  <View style={[styles.gpsDetailsContainer, { marginBottom: 16 }]}>

                      {isLocating && !gpsDetails ? (
                        <View style={[styles.gpsLoadingBox, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Ionicons name="sync" size={20} color={colors.emerald} />
                          <Text style={styles.gpsLoadingText}>
                            {i18n.locationGpsAcquiring}
                          </Text>
                        </View>
                      ) : gpsError ? (
                        <View style={[styles.gpsErrorBox, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Ionicons name="warning-outline" size={18} color="#F87171" />
                          <Text style={styles.gpsErrorText}>{gpsError}</Text>
                        </View>
                      ) : gpsDetails ? (
                        <>
                          {/* Resolved City & Neighborhood */}
                          <View style={[styles.gpsLocationRow, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Ionicons name="location" size={15} color={colors.emerald} />
                            <Text style={[styles.gpsLocationText, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                              {gpsDetails.formattedAddress || gpsDetails.cityName}
                            </Text>
                          </View>

                        {/* 2-Column Telemetry Grid full width with manualInputsRow */}
                        <View style={[styles.manualInputsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          {/* Latitude */}
                          <View style={styles.manualInputCol}>
                            <GoldBorderCard
                              borderWidth={1.2}
                              borderRadius={12}
                              angle="diagonal"
                              innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                              contentStyle={[styles.gpsTelemetryCellContent, isRTL && { alignItems: 'flex-end' }]}
                            >
                              <Text style={styles.gpsTelemetryLabel}>{i18n.locationLat}</Text>
                              <Text style={styles.gpsTelemetryValue}>
                                {formatDigits(gpsDetails.latitude.toFixed(6), isRTL)}°
                              </Text>
                            </GoldBorderCard>
                          </View>

                          {/* Longitude */}
                          <View style={styles.manualInputCol}>
                            <GoldBorderCard
                              borderWidth={1.2}
                              borderRadius={12}
                              angle="diagonal"
                              innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                              contentStyle={[styles.gpsTelemetryCellContent, isRTL && { alignItems: 'flex-end' }]}
                            >
                              <Text style={styles.gpsTelemetryLabel}>{i18n.locationLng}</Text>
                              <Text style={styles.gpsTelemetryValue}>
                                {formatDigits(gpsDetails.longitude.toFixed(6), isRTL)}°
                              </Text>
                            </GoldBorderCard>
                          </View>
                        </View>

                        <View style={[styles.manualInputsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          {/* Précision Satellite */}
                          <View style={styles.manualInputCol}>
                            <GoldBorderCard
                              borderWidth={1.2}
                              borderRadius={12}
                              angle="diagonal"
                              innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                              contentStyle={[styles.gpsTelemetryCellContent, isRTL && { alignItems: 'flex-end' }]}
                            >
                              <Text style={styles.gpsTelemetryLabel}>{i18n.locationAccuracy}</Text>
                              <View style={[styles.gpsAccuracyRow, isRTL && { flexDirection: 'row-reverse' }]}>
                                <View style={[styles.gpsAccuracyDot, { backgroundColor: gpsDetails.accuracy && gpsDetails.accuracy <= 10 ? '#34D399' : '#FBBF24' }]} />
                                <Text style={styles.gpsTelemetryValueEmerald}>
                                  {gpsDetails.accuracy != null ? `±${formatDigits(gpsDetails.accuracy, isRTL)} ${isRTL ? 'متر' : 'm'}` : i18n.locationSatelliteActive}
                                </Text>
                              </View>
                            </GoldBorderCard>
                          </View>

                          {/* Altitude */}
                          <View style={styles.manualInputCol}>
                            <GoldBorderCard
                              borderWidth={1.2}
                              borderRadius={12}
                              angle="diagonal"
                              innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                              contentStyle={[styles.gpsTelemetryCellContent, isRTL && { alignItems: 'flex-end' }]}
                            >
                              <Text style={styles.gpsTelemetryLabel}>{i18n.locationAltitude}</Text>
                              <Text style={styles.gpsTelemetryValue}>
                                {gpsDetails.altitude != null ? `${formatDigits(gpsDetails.altitude, isRTL)} ${isRTL ? 'متر' : 'm'}` : i18n.locationCalculating}
                              </Text>
                            </GoldBorderCard>
                          </View>
                        </View>
                      </>
                    ) : (
                      <View style={styles.gpsPendingBox}>
                        <Text style={styles.gpsPendingText}>
                          {i18n.locationTapGps}
                        </Text>
                      </View>
                    )}

                    {/* Refresh Position Button */}
                    <TouchableOpacity
                      style={[{ width: '100%', marginTop: 4 }, isLocating && { opacity: 0.7 }]}
                      onPress={onRequestGpsLocation}
                      disabled={isLocating}
                      activeOpacity={0.8}
                    >
                      <GoldBorderCard
                        borderWidth={1.5}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={isDark ? '#0F4D44' : '#00798e'}
                        contentStyle={[styles.gpsRefreshBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
                      >
                        <Ionicons
                          name="refresh"
                          size={15}
                          color="#F2E7D2"
                        />
                        <Text style={[styles.gpsRefreshText, { color: '#F2E7D2' }]}>
                          {isLocating ? i18n.locationUpdatingBtn : i18n.locationUpdateBtn}
                        </Text>
                      </GoldBorderCard>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Dynamic Map displaying the mobile/active location */}
                <Text style={styles.sectionTitle}>{i18n.locationMapTitle}</Text>
                <WalAsrLocationMap
                  latitude={localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.latitude : localSettings.selectedCity.latitude}
                  longitude={localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.longitude : localSettings.selectedCity.longitude}
                  accuracy={localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.accuracy : null}
                  altitude={localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.altitude : null}
                  locationName={localSettings.locationMode === 'gps' && gpsDetails ? (gpsDetails.formattedAddress || gpsDetails.cityName) : getCityDisplayName(localSettings.selectedCity, lang)}
                  isDark={isDark}
                  height={290}
                  isRTL={isRTL}
                />

                <Text style={styles.sectionTitle}>{i18n.locationCityTitle}</Text>

                {/* City Search Bar */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={12}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                  contentStyle={[styles.searchBarContent, isRTL && { flexDirection: 'row-reverse' }]}
                  style={{ marginBottom: 8 }}
                >
                  <Ionicons name="search" size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder={i18n.locationSearchPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </GoldBorderCard>

                {/* Cities List (only rendered when user is actively searching) */}
                {(isSearchingOnline || searchQuery.trim().length >= 2) && (
                  <View style={styles.citiesContainer}>
                    {isSearchingOnline && (
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 }}>
                        <ActivityIndicator size="small" color={isDark ? '#0F4D44' : '#00798e'} />
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 12.5, color: '#CFAE68', fontWeight: '600' }}>
                          {isRTL ? 'جاري البحث في مدن العالم...' : lang === 'en' ? 'Searching worldwide cities...' : 'Recherche mondiale en cours...'}
                        </Text>
                      </View>
                    )}
                    {displayedCities.map((city) => {
                      const isSelected =
                        localSettings.locationMode === 'city' &&
                        localSettings.selectedCity.id === city.id;
                      const displayName = getCityDisplayName(city, lang);
                      const displayCountry = getCityDisplayCountry(city, lang);

                      return (
                        <TouchableOpacity
                          key={city.id}
                          style={[styles.cityRow, isSelected && styles.cityRowSelected, isRTL && { flexDirection: 'row-reverse' }]}
                          onPress={() => handleSelectCity({ ...city, name: displayName, country: displayCountry })}
                        >
                          <View style={[styles.cityLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={styles.cityFlag}>{city.flag}</Text>
                            <View style={isRTL && { alignItems: 'flex-end' }}>
                              <Text style={styles.cityName}>{displayName}</Text>
                              <Text style={styles.cityCountry}>{displayCountry}</Text>
                            </View>
                          </View>
                          {isSelected && (
                            <Ionicons name="checkmark-circle" size={22} color={isDark ? '#0F4D44' : '#00798e'} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                    {!isSearchingOnline && searchQuery.trim().length >= 2 && displayedCities.length === 0 && (
                      <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                        <Text style={{ fontFamily: 'Outfit_500Medium', fontSize: 13, color: colors.textMuted }}>
                          {isRTL ? 'لم يتم العثور على أي مدينة' : lang === 'en' ? 'No cities found' : 'Aucune ville trouvée'}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Saisie manuelle des coordonnées (WGS 84) */}
                <Text style={styles.sectionTitle}>{i18n.locationManualTitle}</Text>
                <Text style={styles.sectionHelp}>{i18n.locationManualSub}</Text>

                <View style={styles.manualCoordsContainer}>
                  {/* Lat / Lng inputs row */}
                  <View style={[styles.manualInputsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.manualInputCol}>
                      <Text style={[styles.manualInputLabel, isRTL && { textAlign: 'right' }]}>{i18n.locationManualLat}</Text>
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                      >
                        <TextInput
                          style={[styles.manualTextInputInner, isRTL && { textAlign: 'right' }]}
                          placeholder="ex: 14.739001"
                          placeholderTextColor={colors.textMuted}
                          keyboardType="numeric"
                          value={manualLat}
                          onChangeText={(v) => {
                            setManualLat(v);
                            setManualCoordsError(null);
                          }}
                        />
                      </GoldBorderCard>
                    </View>
                    <View style={styles.manualInputCol}>
                      <Text style={[styles.manualInputLabel, isRTL && { textAlign: 'right' }]}>{i18n.locationManualLng}</Text>
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                      >
                        <TextInput
                          style={[styles.manualTextInputInner, isRTL && { textAlign: 'right' }]}
                          placeholder="ex: -17.440221"
                          placeholderTextColor={colors.textMuted}
                          keyboardType="numeric"
                          value={manualLng}
                          onChangeText={(v) => {
                            setManualLng(v);
                            setManualCoordsError(null);
                          }}
                        />
                      </GoldBorderCard>
                    </View>
                  </View>

                  {/* Optional Altitude & Location Name */}
                  <View style={[styles.manualInputsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={[styles.manualInputCol, { flex: 0.8 }]}>
                      <Text style={[styles.manualInputLabel, isRTL && { textAlign: 'right' }]}>{i18n.locationManualAlt}</Text>
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                      >
                        <TextInput
                          style={[styles.manualTextInputInner, isRTL && { textAlign: 'right' }]}
                          placeholder="ex: 48"
                          placeholderTextColor={colors.textMuted}
                          keyboardType="numeric"
                          value={manualAlt}
                          onChangeText={setManualAlt}
                        />
                      </GoldBorderCard>
                    </View>
                    <View style={[styles.manualInputCol, { flex: 1.2 }]}>
                      <Text style={[styles.manualInputLabel, isRTL && { textAlign: 'right' }]}>{i18n.locationManualName}</Text>
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)'}
                      >
                        <TextInput
                          style={[styles.manualTextInputInner, isRTL && { textAlign: 'right' }]}
                          placeholder="ex: Mon Observatoire"
                          placeholderTextColor={colors.textMuted}
                          value={manualName}
                          onChangeText={setManualName}
                        />
                      </GoldBorderCard>
                    </View>
                  </View>

                  {/* Feedback or error message */}
                  {manualCoordsError && (
                    <View style={[styles.manualFeedbackBox, { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#EF4444' }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons name="alert-circle" size={15} color="#EF4444" />
                      <Text style={[styles.manualFeedbackText, { color: '#EF4444' }, isRTL && { textAlign: 'right' }]}>{manualCoordsError}</Text>
                    </View>
                  )}
                  {manualCoordsFeedback && (
                    <View style={[styles.manualFeedbackBox, { backgroundColor: 'rgba(15, 77, 68, 0.25)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons name="checkmark-circle" size={15} color="#34D399" />
                      <Text style={[styles.manualFeedbackText, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>{manualCoordsFeedback}</Text>
                    </View>
                  )}

                  {/* CTA Button in Vert Wal-Asr (#0F4D44) */}
                  <TouchableOpacity
                    style={{ width: '100%', marginTop: 4 }}
                    onPress={handleApplyManualCoords}
                    activeOpacity={0.8}
                  >
                    <GoldBorderCard
                      borderWidth={1.5}
                      borderRadius={12}
                      angle="diagonal"
                      innerBackgroundColor={isDark ? '#0F4D44' : '#00798e'}
                      contentStyle={[styles.manualApplyBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
                    >
                      <Ionicons name="checkmark" size={16} color="#F2E7D2" />
                      <Text style={styles.manualApplyBtnText}>{i18n.locationManualApplyBtn}</Text>
                    </GoldBorderCard>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* TAB 2: PRAYER CALCULATIONS */}
            {activeTab === 'prayer' && (
              <View style={styles.tabContent}>
                {/* Method selector */}
                <Text style={styles.sectionTitle}>{i18n.prayerCalcMethodTitle}</Text>

                <View style={styles.methodsContainer}>
                  {CALCULATION_METHODS.map((m) => {
                    const isSelected = localSettings.calculationMethod === m.key;
                    const isRecommended = autoProfile.method === m.key;
                    const methodInfo = CALC_METHODS_I18N[lang]?.[m.key] || {
                      label: lang === 'ar' && m.nameAr ? m.nameAr : (lang === 'en' && m.nameEn ? m.nameEn : m.label),
                      desc: lang === 'ar' && m.descriptionAr ? m.descriptionAr : (lang === 'en' && m.descriptionEn ? m.descriptionEn : m.description)
                    };
                    return (
                      <TouchableOpacity
                        key={m.key}
                        onPress={() => handleSelectMethod(m.key)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={styles.goldCardInnerPadding}
                        >
                          <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap' }, isRTL && { flexDirection: 'row-reverse' }]}>
                              <Text style={[styles.methodLabel, isSelected ? { color: '#F2E7D2', fontFamily: 'Outfit_700Bold' } : { color: isDark ? '#FFFFFF' : '#0F172A' }]}>{methodInfo.label}</Text>
                              {isRecommended && (
                                <View style={[styles.recommendedPill, { backgroundColor: isSelected ? 'rgba(242, 231, 210, 0.2)' : colors.emeraldMuted, borderWidth: 0 }]}>
                                  <Text style={[styles.recommendedPillText, { color: isSelected ? '#F2E7D2' : colors.emerald }]}>
                                    {lang === 'ar' ? '★ موصى به' : lang === 'en' ? '★ Recommended' : '★ Recommandé'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {isSelected && (
                              <Ionicons name="radio-button-on" size={18} color="#CFAE68" />
                            )}
                          </View>
                          <Text style={[styles.methodDesc, isSelected ? { color: 'rgba(242, 231, 210, 0.85)' } : { color: colors.textMuted }]}>{methodInfo.desc}</Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Asr Madhab - 2 Tuiles horizontales Wal-Asr */}
                <Text style={[styles.sectionTitle, { marginTop: 14 }]}>{i18n.prayerMadhabTitle}</Text>
                <View style={[styles.horizontalTilesRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    {
                      key: 'shafi',
                      shortLabel: lang === 'ar' ? 'الجمهور' : 'Standard',
                      sub: lang === 'ar' ? 'ظل المثل · ١x' : 'Ombre = 1x',
                      icon: 'scale-outline',
                    },
                    {
                      key: 'hanafi',
                      shortLabel: lang === 'ar' ? 'حنفي' : 'Hanafite',
                      sub: lang === 'ar' ? 'ظل المثلين · ٢x' : 'Ombre = 2x',
                      icon: 'layers-outline',
                    },
                  ].map((mOpt) => {
                    const isSelected = localSettings.madhab === mOpt.key;
                    return (
                      <TouchableOpacity
                        key={mOpt.key}
                        style={{ flex: 1 }}
                        onPress={() => handleSelectMadhab(mOpt.key as any)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={styles.horizontalTileContent}
                        >
                          <Ionicons
                            name={mOpt.icon as any}
                            size={22}
                            color={isSelected ? '#F2E7D2' : (isDark ? '#CFAE68' : '#835E24')}
                          />
                          <Text
                            style={[
                              styles.madhabBtnText,
                              isSelected ? styles.horizontalTileLabelSelected : (isDark ? { color: 'rgba(242, 231, 210, 0.75)' } : { color: '#475569' }),
                            ]}
                            numberOfLines={1}
                          >
                            {mOpt.shortLabel}
                          </Text>
                          <Text
                            style={[
                              styles.madhabSubtext,
                              isSelected ? { color: 'rgba(242, 231, 210, 0.85)' } : { color: colors.textMuted },
                            ]}
                          >
                            {mOpt.sub}
                          </Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* High Latitude Rule */}
                <Text style={styles.sectionTitle}>{i18n.prayerHighLatTitle}</Text>
                <Text style={styles.sectionHelp}>
                  {i18n.prayerHighLatHelp}
                </Text>
                <View style={styles.methodsContainer}>
                  {HIGH_LATITUDE_RULES.map((r) => {
                    const isSelected = localSettings.highLatitudeRule === r.key;
                    const highLatInfo = HIGH_LAT_I18N[lang]?.[r.key] || { label: r.label, desc: r.description };
                    return (
                      <TouchableOpacity
                        key={r.key}
                        onPress={() => handleSelectHighLat(r.key)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={styles.goldCardInnerPadding}
                        >
                          <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={[styles.methodLabel, isSelected ? { color: '#F2E7D2', fontFamily: 'Outfit_700Bold' } : { color: isDark ? '#FFFFFF' : '#0F172A' }]}>{highLatInfo.label}</Text>
                            {isSelected && (
                              <Ionicons name="radio-button-on" size={18} color="#CFAE68" />
                            )}
                          </View>
                          <Text style={[styles.methodDesc, isSelected ? { color: 'rgba(242, 231, 210, 0.85)' } : { color: colors.textMuted }]}>{highLatInfo.desc}</Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Polar Circle Resolution */}
                <Text style={styles.sectionTitle}>{i18n.prayerPolarTitle}</Text>
                <Text style={styles.sectionHelp}>
                  {i18n.prayerPolarHelp}
                </Text>
                <View style={styles.methodsContainer}>
                  {POLAR_CIRCLE_RESOLUTIONS.map((p) => {
                    const isSelected = localSettings.polarCircleResolution === p.key;
                    const polarInfo = POLAR_I18N[lang]?.[p.key] || { label: p.label, desc: p.description };
                    return (
                      <TouchableOpacity
                        key={p.key}
                        onPress={() => handleSelectPolar(p.key)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={styles.goldCardInnerPadding}
                        >
                          <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={[styles.methodLabel, isSelected ? { color: '#F2E7D2', fontFamily: 'Outfit_700Bold' } : { color: isDark ? '#FFFFFF' : '#0F172A' }]}>{polarInfo.label}</Text>
                            {isSelected && (
                              <Ionicons name="radio-button-on" size={18} color="#CFAE68" />
                            )}
                          </View>
                          <Text style={[styles.methodDesc, isSelected ? { color: 'rgba(242, 231, 210, 0.85)' } : { color: colors.textMuted }]}>{polarInfo.desc}</Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Minute Offsets calibration */}
                <Text style={styles.sectionTitle}>
                  {i18n.prayerOffsetsTitle}
                </Text>
                <Text style={styles.sectionHelp}>
                  {i18n.prayerOffsetsHelp}
                </Text>

                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                  style={{ marginBottom: 16 }}
                >
                  <View style={styles.offsetsContainer}>
                    {[
                      { key: 'fajr', label: i18n.fajr },
                      { key: 'sunrise', label: i18n.sunrise },
                      { key: 'dhuhr', label: i18n.dhuhr },
                      { key: 'asr', label: i18n.asr },
                      { key: 'maghrib', label: i18n.maghrib },
                      { key: 'isha', label: i18n.isha },
                    ].map((p) => {
                      const offsetVal =
                        localSettings.offsets[p.key as keyof AppSettings['offsets']] || 0;
                      return (
                        <View key={p.key} style={[styles.offsetRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text style={styles.offsetLabel}>{p.label}</Text>
                          <View style={[styles.offsetControls, isRTL && { flexDirection: 'row-reverse' }]}>
                            <TouchableOpacity
                              style={styles.offsetBtn}
                              onPress={() =>
                                adjustOffset(p.key as keyof AppSettings['offsets'], -1)
                              }
                            >
                              <Ionicons name="remove" size={16} color="#F2E7D2" />
                            </TouchableOpacity>
                            <Text style={styles.offsetValue}>
                              {offsetVal > 0 ? `+${formatDigits(offsetVal, isRTL)}` : formatDigits(offsetVal, isRTL)} {isRTL ? 'د' : 'min'}
                            </Text>
                            <TouchableOpacity
                              style={styles.offsetBtn}
                              onPress={() =>
                                adjustOffset(p.key as keyof AppSettings['offsets'], 1)
                              }
                            >
                              <Ionicons name="add" size={16} color="#F2E7D2" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </GoldBorderCard>

                {/* HIJRI ADJUSTMENT (OUMM AL-QURA / SAUDI SUPREME COURT) */}
                <View style={{ marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }}>
                  <Text style={styles.sectionTitle}>{i18n.hijriAdjustTitle}</Text>
                  <Text style={[styles.sectionHelp, { marginTop: 4 }]}>{i18n.hijriAdjustHelp}</Text>
                  <View style={[styles.hijriAdjustRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    {[-2, -1, 0, 1, 2].map((adj) => {
                      const isSelected = (localSettings.hijriAdjustment ?? 0) === adj;
                      const label = adj === 0 ? i18n.hijriAdjustAuto : adj > 0 ? `+${formatDigits(adj, isRTL)} j` : `${formatDigits(adj, isRTL)} j`;
                      return (
                        <TouchableOpacity
                          key={adj}
                          style={{ flex: 1 }}
                          onPress={() => selectHijriAdjustment(adj)}
                          activeOpacity={0.8}
                        >
                          <GoldBorderCard
                            borderWidth={isSelected ? 1.8 : 1}
                            borderRadius={12}
                            angle="diagonal"
                            glow={isSelected}
                            innerBackgroundColor={
                              isSelected
                                ? (isDark ? '#0F4D44' : '#00798e')
                                : (isDark ? '#1C1E22' : colors.card)
                            }
                            contentStyle={{ paddingVertical: 10, alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Text
                              style={[
                                styles.hijriAdjustChipText,
                                isSelected ? { color: '#F2E7D2', fontFamily: 'Outfit_700Bold' } : { color: isDark ? 'rgba(242, 231, 210, 0.75)' : '#475569' },
                              ]}
                              numberOfLines={1}
                            >
                              {label}
                            </Text>
                          </GoldBorderCard>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}

            {/* TAB 4: THEME / APPEARANCE */}
            {activeTab === 'theme' && (
              <View style={styles.tabContent}>
                {/* 1. THÈME */}
                <Text style={styles.sectionTitle}>{i18n.themeTitle}</Text>
                <View style={[styles.horizontalTilesRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    {
                      key: 'auto',
                      icon: 'contrast-outline',
                      activeIcon: 'contrast',
                      label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'System' : 'Système',
                    },
                    {
                      key: 'dark',
                      icon: 'moon-outline',
                      activeIcon: 'moon',
                      label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre',
                    },
                    {
                      key: 'light',
                      icon: 'sunny-outline',
                      activeIcon: 'sunny',
                      label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair',
                    },
                  ].map((tOpt) => {
                    const isSelected = localSettings.themeMode === tOpt.key;
                    return (
                      <TouchableOpacity
                        key={tOpt.key}
                        style={{ flex: 1 }}
                        onPress={() => handleSelectTheme(tOpt.key as any)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={16}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : '#F3EFEA')
                          }
                          contentStyle={styles.horizontalTileContent}
                        >
                          <Ionicons
                            name={(isSelected ? tOpt.activeIcon : tOpt.icon) as any}
                            size={24}
                            color={isSelected ? '#F2E7D2' : (isDark ? '#CFAE68' : '#835E24')}
                          />
                          <Text
                            style={[
                              styles.horizontalTileLabel,
                              isSelected ? styles.horizontalTileLabelSelected : (isDark ? { color: 'rgba(242, 231, 210, 0.75)' } : { color: '#475569' }),
                            ]}
                            numberOfLines={1}
                          >
                            {tOpt.label}
                          </Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 2. LANGUE DE L'APPLICATION */}
                <Text style={[styles.sectionTitle, { marginTop: 14 }]}>{i18n.themeLangTitle}</Text>
                <View style={[styles.horizontalTilesRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    {
                      key: 'fr',
                      flag: '🇫🇷',
                      label: 'Français',
                    },
                    {
                      key: 'en',
                      flag: '🇬🇧',
                      label: 'English',
                    },
                    {
                      key: 'ar',
                      flag: '🇸🇦',
                      label: 'العربية',
                    },
                  ].map((lOpt) => {
                    const isSelected = (localSettings.language || 'fr') === lOpt.key;
                    return (
                      <TouchableOpacity
                        key={lOpt.key}
                        style={{ flex: 1 }}
                        onPress={() => handleSelectLanguage(lOpt.key as any)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={16}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : '#F3EFEA')
                          }
                          contentStyle={styles.horizontalTileContent}
                        >
                          <Text style={styles.horizontalTileFlag}>{lOpt.flag}</Text>
                          <Text
                            style={[
                              styles.horizontalTileLabel,
                              isSelected ? styles.horizontalTileLabelSelected : (isDark ? { color: 'rgba(242, 231, 210, 0.75)' } : { color: '#475569' }),
                            ]}
                            numberOfLines={1}
                          >
                            {lOpt.label}
                          </Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 3. MAINTIEN DE L'ÉCRAN ALLUMÉ */}
                <Text style={[styles.sectionTitle, { marginTop: 14 }]}>{t.keepAwakeTitle}</Text>
                <View style={[styles.horizontalTilesRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    {
                      key: 'reading_and_listening',
                      icon: 'book-outline',
                      activeIcon: 'book',
                      label: lang === 'ar' ? 'القرآن والصوت' : lang === 'en' ? 'Quran & Audio' : 'Coran & Audio',
                    },
                    {
                      key: 'always',
                      icon: 'sunny-outline',
                      activeIcon: 'sunny',
                      label: lang === 'ar' ? 'دائماً' : lang === 'en' ? 'Always' : 'Toujours',
                    },
                    {
                      key: 'never',
                      icon: 'timer-outline',
                      activeIcon: 'timer',
                      label: lang === 'ar' ? 'قياسي' : lang === 'en' ? 'Standard' : 'Standard',
                    },
                  ].map((item) => {
                    const isSelected = (localSettings.keepAwakeMode || 'reading_and_listening') === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={{ flex: 1 }}
                        onPress={() => {
                          const updated: AppSettings = {
                            ...localSettings,
                            keepAwakeMode: item.key as any,
                          };
                          setLocalSettings(updated);
                          onSaveSettings(updated);
                        }}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={16}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : '#F3EFEA')
                          }
                          contentStyle={styles.horizontalTileContent}
                        >
                          <Ionicons
                            name={(isSelected ? item.activeIcon : item.icon) as any}
                            size={24}
                            color={isSelected ? '#F2E7D2' : (isDark ? '#CFAE68' : '#835E24')}
                          />
                          <Text
                            style={[
                              styles.horizontalTileLabel,
                              isSelected ? styles.horizontalTileLabelSelected : (isDark ? { color: 'rgba(242, 231, 210, 0.75)' } : { color: '#475569' }),
                            ]}
                            numberOfLines={1}
                          >
                            {item.label}
                          </Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 3: AUDIO & ADHAN */}
            {activeTab === 'audio' && (
              <View style={styles.tabContent}>
                {/* 1. ACTIVATION PAR PRIÈRE & CHOUROUQ */}
                <Text style={styles.sectionTitle}>{i18n.audioTitle}</Text>
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                  style={{ marginBottom: 16 }}
                >
                  <View style={styles.adhanTogglesContent}>
                    {[
                      {
                        key: 'fajr',
                        label: i18n.audioFajrLabel,
                        sub: i18n.audioFajrSub,
                        badge: 'الصلاة خير من النوم',
                      },
                      {
                        key: 'sunrise',
                        label: i18n.audioSunriseLabel,
                        sub: i18n.audioSunriseSub,
                      },
                      { key: 'dhuhr', label: i18n.audioDhuhrLabel, sub: i18n.audioDhuhrSub },
                      { key: 'asr', label: i18n.audioAsrLabel, sub: i18n.audioAsrSub },
                      { key: 'maghrib', label: i18n.audioMaghribLabel, sub: i18n.audioMaghribSub },
                      { key: 'isha', label: i18n.audioIshaLabel, sub: i18n.audioIshaSub },
                    ].map((p, idx, arr) => {
                      const enabled =
                        localSettings.adhanAudio[p.key as keyof AppSettings['adhanAudio']];
                      const isLast = idx === arr.length - 1;
                      return (
                        <View
                          key={p.key}
                          style={[
                            styles.adhanRow,
                            isLast && { borderBottomWidth: 0 },
                            isRTL && { flexDirection: 'row-reverse' },
                          ]}
                        >
                          <View style={[{ flex: 1 }, isRTL ? { paddingLeft: 10, alignItems: 'flex-end' } : { paddingRight: 10 }]}>
                            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                              <Text style={styles.adhanLabel}>{p.label}</Text>
                              {p.badge && (
                                <View style={styles.fajrTathwibBadge}>
                                  <Text style={styles.fajrTathwibBadgeText}>{p.badge}</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.adhanSub}>{p.sub}</Text>
                          </View>
                          <Switch
                            value={!!enabled}
                            onValueChange={() =>
                              toggleAdhanPrayer(p.key as keyof AppSettings['adhanAudio'])
                            }
                            trackColor={{ false: colors.bgCard, true: colors.emerald }}
                            thumbColor={colors.textPrimary}
                          />
                        </View>
                      );
                    })}
                  </View>
                </GoldBorderCard>

                {/* 2. ADHAN DU FAJR (VOIX AVEC TATHWIB) */}
                <View style={{ marginTop: 14 }}>
                  <View style={[styles.fajrSectionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="moon" size={18} color={colors.emerald} />
                    <Text style={styles.sectionTitleWithoutMargin}>{i18n.audioFajrSpecificTitle}</Text>
                  </View>

                  <View style={styles.soundTypesContainer}>
                      {[
                        {
                          key: 'fajr_makkah',
                          label: 'Fajr · La Mecque (Al-Masjid Al-Haram)',
                          sub: 'Appel de l\'aube avec Tathwib à la Grande Mosquée',
                        },
                        {
                          key: 'fajr_madinah',
                          label: 'Fajr · Médine (Masjid An-Nabawi)',
                          sub: 'Douceur sereine de Médine avec Tathwib',
                        },
                        {
                          key: 'fajr_abdul_basit',
                          label: 'Fajr · Cheikh Abdul Basit',
                          sub: 'Makam traditionnel égyptien avec formule du réveil',
                        },
                        {
                          key: 'fajr_aqsa',
                          label: 'Fajr · Mosquée Al-Aqsa (Al-Quds)',
                          sub: 'Aube sacrée sur Al-Quds avec appel au réveil',
                        },
                      ].map((s) => {
                        const isSelected = localSettings.adhanAudio.fajrSoundType === s.key;
                        const isPlaying = currentlyPlayingKey === s.key;
                        const voiceInfo = FAJR_VOICES_I18N[lang]?.[s.key] || { label: s.label, sub: s.sub };
                        return (
                          <TouchableOpacity
                            key={s.key}
                            onPress={() => setFajrSoundType(s.key)}
                            activeOpacity={0.8}
                          >
                            <GoldBorderCard
                              borderWidth={isSelected ? 1.8 : 1}
                              borderRadius={14}
                              angle="diagonal"
                              glow={isSelected}
                              innerBackgroundColor={
                                isSelected
                                  ? (isDark ? '#0F4D44' : '#00798e')
                                  : (isDark ? '#1C1E22' : colors.card)
                              }
                              contentStyle={[styles.soundCardContent, isRTL && { flexDirection: 'row-reverse' }]}
                            >
                              <Ionicons
                                name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                                size={20}
                                color={isSelected ? '#CFAE68' : (isDark ? 'rgba(207, 174, 104, 0.4)' : '#94A3B8')}
                              />
                              <View style={[styles.soundLeft, isRTL && { marginRight: 0, marginLeft: 10, alignItems: 'flex-end' }]}>
                                <Text style={[styles.soundLabel, isSelected && { color: '#F2E7D2' }]}>{voiceInfo.label}</Text>
                                <Text style={[styles.soundSub, isSelected && { color: 'rgba(242, 231, 210, 0.85)' }]}>{voiceInfo.sub}</Text>
                              </View>

                              <TouchableOpacity
                                style={[
                                  styles.playStopBtn,
                                  isPlaying && styles.playStopBtnActive,
                                  isRTL && { flexDirection: 'row-reverse' },
                                ]}
                                onPress={() => toggleAudioPreview(s.key)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <Ionicons
                                  name={isPlaying ? 'stop' : 'play'}
                                  size={14}
                                  color={isPlaying ? '#FFFFFF' : (isSelected ? '#F2E7D2' : colors.emerald)}
                                />
                                <Text
                                  style={[
                                    styles.playStopText,
                                    isPlaying && styles.playStopTextActive,
                                    isSelected && !isPlaying && { color: '#F2E7D2' },
                                  ]}
                                >
                                  {isPlaying ? (lang === 'ar' ? 'إيقاف' : 'Stop') : (lang === 'ar' ? 'استماع' : 'Play')}
                                </Text>
                              </TouchableOpacity>
                            </GoldBorderCard>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                </View>

                {/* 3. ADHANS STANDARDS (Dhouhr, Asr, Maghrib, Icha) */}
                <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
                  {i18n.audioMuadhinTitle}
                </Text>
                <View style={styles.soundTypesContainer}>
                  {[
                    {
                      key: 'makkah',
                      label: 'Adhan de La Mecque (Al-Masjid Al-Haram)',
                      sub: 'Voix majestueuse du Muadhin de La Mecque',
                    },
                    {
                      key: 'madinah',
                      label: 'Adhan de Médine (Masjid An-Nabawi)',
                      sub: 'Douceur et sérénité de Médine l\'Illuminée',
                    },
                    {
                      key: 'quds',
                      label: 'Adhan d\'Al-Quds (Mosquée Al-Aqsa)',
                      sub: 'Tonalité traditionnelle palestinienne',
                    },
                    {
                      key: 'abdul_basit',
                      label: 'Adhan Cheikh Abdul Basit Abdus Samad',
                      sub: 'Makam traditionnel d\'Égypte',
                    },
                    {
                      key: 'minshawi',
                      label: 'Adhan Cheikh Mohamed Siddiq El-Minshawi',
                      sub: 'Élévation spirituelle et recueillement',
                    },
                    {
                      key: 'short_takbeer',
                      label: 'Takbeer Court (Allahu Akbar 2x)',
                      sub: 'Annonce brève et discrète',
                    },
                  ].map((s) => {
                    const isSelected = localSettings.adhanAudio.soundType === s.key;
                    const isPlaying = currentlyPlayingKey === s.key;
                    const stdInfo = STANDARD_VOICES_I18N[lang]?.[s.key] || { label: s.label, sub: s.sub };
                    return (
                      <TouchableOpacity
                        key={s.key}
                        onPress={() => setSoundType(s.key)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={[styles.soundCardContent, isRTL && { flexDirection: 'row-reverse' }]}
                        >
                          <Ionicons
                            name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                            size={20}
                            color={isSelected ? '#CFAE68' : (isDark ? 'rgba(207, 174, 104, 0.4)' : '#94A3B8')}
                          />
                          <View style={[styles.soundLeft, isRTL && { marginRight: 0, marginLeft: 10, alignItems: 'flex-end' }]}>
                            <Text style={[styles.soundLabel, isSelected && { color: '#F2E7D2' }]}>{stdInfo.label}</Text>
                            <Text style={[styles.soundSub, isSelected && { color: 'rgba(242, 231, 210, 0.85)' }]}>{stdInfo.sub}</Text>
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.playStopBtn,
                              isPlaying && styles.playStopBtnActive,
                              isRTL && { flexDirection: 'row-reverse' },
                            ]}
                            onPress={() => toggleAudioPreview(s.key)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons
                              name={isPlaying ? 'stop' : 'play'}
                              size={14}
                              color={isPlaying ? '#FFFFFF' : (isSelected ? '#F2E7D2' : colors.emerald)}
                            />
                            <Text
                              style={[
                                styles.playStopText,
                                isPlaying && styles.playStopTextActive,
                                isSelected && !isPlaying && { color: '#F2E7D2' },
                              ]}
                            >
                              {isPlaying ? (lang === 'ar' ? 'إيقاف' : 'Stop') : (lang === 'ar' ? 'استماع' : 'Play')}
                            </Text>
                          </TouchableOpacity>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 4. NOTIFICATIONS DE L'APPAREIL */}
                <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
                  {i18n.audioDeviceTitle}
                </Text>
                <View style={styles.soundTypesContainer}>
                  {[
                    {
                      key: 'system_default',
                      label: i18n.audioDeviceDefaultLabel,
                      sub: i18n.audioDeviceDefaultSub,
                    },
                    {
                      key: 'beep',
                      label: i18n.audioBeepLabel,
                      sub: i18n.audioBeepSub,
                    },
                  ].map((s) => {
                    const isSelected = localSettings.adhanAudio.soundType === s.key;
                    const isPlaying = currentlyPlayingKey === s.key;
                    return (
                      <TouchableOpacity
                        key={s.key}
                        onPress={() => setSoundType(s.key)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={[styles.soundCardContent, isRTL && { flexDirection: 'row-reverse' }]}
                        >
                          <Ionicons
                            name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                            size={20}
                            color={isSelected ? '#CFAE68' : (isDark ? 'rgba(207, 174, 104, 0.4)' : '#94A3B8')}
                          />
                          <View style={[styles.soundLeft, isRTL && { marginRight: 0, marginLeft: 10, alignItems: 'flex-end' }]}>
                            <Text style={[styles.soundLabel, isSelected && { color: '#F2E7D2' }]}>{s.label}</Text>
                            <Text style={[styles.soundSub, isSelected && { color: 'rgba(242, 231, 210, 0.85)' }]}>{s.sub}</Text>
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.playStopBtn,
                              isPlaying && styles.playStopBtnActive,
                              isRTL && { flexDirection: 'row-reverse' },
                            ]}
                            onPress={() => toggleAudioPreview(s.key)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons
                              name={isPlaying ? 'stop' : 'play'}
                              size={14}
                              color={isPlaying ? '#FFFFFF' : (isSelected ? '#F2E7D2' : colors.emerald)}
                            />
                            <Text
                              style={[
                                styles.playStopText,
                                isPlaying && styles.playStopTextActive,
                                isSelected && !isPlaying && { color: '#F2E7D2' },
                              ]}
                            >
                              {isPlaying ? (lang === 'ar' ? 'إيقاف' : 'Stop') : (lang === 'ar' ? 'استماع' : 'Play')}
                            </Text>
                          </TouchableOpacity>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Bouton pour ouvrir les paramètres système Android */}
                  <TouchableOpacity
                    onPress={() => Linking.openSettings()}
                    activeOpacity={0.8}
                  >
                    <GoldBorderCard
                      borderWidth={1.5}
                      borderRadius={14}
                      angle="diagonal"
                      innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                      contentStyle={[styles.openDeviceSettingsContent, isRTL && { flexDirection: 'row-reverse' }]}
                      style={{ marginTop: 4 }}
                    >
                      <Ionicons name="settings-outline" size={18} color={colors.emerald} />
                      <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
                        <Text style={styles.openDeviceSettingsTitle}>{i18n.audioOpenDeviceSettingsTitle}</Text>
                        <Text style={styles.openDeviceSettingsSub}>
                          {i18n.audioOpenDeviceSettingsSub}
                        </Text>
                      </View>
                      <Ionicons name={isRTL ? "arrow-back-outline" : "open-outline"} size={16} color={colors.textSecondary} />
                    </GoldBorderCard>
                  </TouchableOpacity>
                </View>

                {/* 5. TÉLÉVERSEMENT FICHIER AUDIO PERSONNALISÉ */}
                <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
                  {i18n.audioCustomTitle}
                </Text>
                {localSettings.adhanAudio.customAudio ? (
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={14}
                    angle="diagonal"
                    innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                    contentStyle={styles.customAudioCardContent}
                  >
                    <View style={[styles.customAudioActiveRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[{ flex: 1 }, isRTL ? { marginLeft: 8, alignItems: 'flex-end' } : { marginRight: 8 }]}>
                        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Ionicons name="musical-notes" size={18} color={colors.emerald} />
                          <Text style={styles.customAudioName} numberOfLines={1}>
                            {localSettings.adhanAudio.customAudio.name}
                          </Text>
                        </View>
                        <Text style={styles.customAudioSub}>{i18n.audioCustomImported}</Text>
                      </View>

                      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                        <TouchableOpacity
                          style={[
                            styles.playStopBtn,
                            currentlyPlayingKey === 'custom' && styles.playStopBtnActive,
                            isRTL && { flexDirection: 'row-reverse' },
                          ]}
                          onPress={() =>
                            toggleAudioPreview('custom', localSettings.adhanAudio.customAudio?.uri)
                          }
                        >
                          <Ionicons
                            name={currentlyPlayingKey === 'custom' ? 'stop' : 'play'}
                            size={14}
                            color={currentlyPlayingKey === 'custom' ? '#FFFFFF' : colors.emerald}
                          />
                          <Text
                            style={[
                              styles.playStopText,
                              currentlyPlayingKey === 'custom' && styles.playStopTextActive,
                            ]}
                          >
                            {currentlyPlayingKey === 'custom' ? (lang === 'ar' ? 'إيقاف' : 'Stop') : (lang === 'ar' ? 'استماع' : 'Play')}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.soundSelectBtn,
                            localSettings.adhanAudio.soundType === 'custom' &&
                            styles.soundSelectBtnActive,
                          ]}
                          onPress={() => setSoundType('custom')}
                        >
                          <Text
                            style={[
                              styles.soundSelectText,
                              localSettings.adhanAudio.soundType === 'custom' &&
                              styles.soundSelectTextActive,
                            ]}
                          >
                            {localSettings.adhanAudio.soundType === 'custom'
                              ? i18n.audioCustomSelected
                              : i18n.audioCustomChoose}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.trashBtn}
                          onPress={handleRemoveCustomAudio}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Ionicons name="trash-outline" size={16} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.uploadBtn}
                      onPress={handlePickCustomAudio}
                      disabled={isUploadingAudio}
                      activeOpacity={0.8}
                    >
                      {isUploadingAudio ? (
                        <ActivityIndicator size="small" color={colors.emerald} />
                      ) : (
                        <>
                          <Ionicons name="cloud-upload-outline" size={18} color={colors.emerald} />
                          <Text style={styles.uploadBtnText}>
                            {i18n.audioCustomReplace}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </GoldBorderCard>
                ) : (
                  <TouchableOpacity
                    onPress={handlePickCustomAudio}
                    disabled={isUploadingAudio}
                    activeOpacity={0.8}
                  >
                    <GoldBorderCard
                      borderWidth={1.5}
                      borderRadius={14}
                      angle="diagonal"
                      innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                      contentStyle={[styles.uploadBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
                    >
                      {isUploadingAudio ? (
                        <ActivityIndicator size="small" color={colors.emerald} />
                      ) : (
                        <>
                          <Ionicons name="cloud-upload-outline" size={20} color={colors.emerald} />
                          <Text style={styles.uploadBtnText}>
                            {i18n.audioCustomUpload}
                          </Text>
                        </>
                      )}
                    </GoldBorderCard>
                  </TouchableOpacity>
                )}

                {/* 6. TEST DE L'APPEL À LA PRIÈRE EN DIRECT */}
                <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
                  {lang === 'ar' ? 'اختبار الأذان' : lang === 'en' ? 'Test Adhan' : "Test de l'Adhan"}
                </Text>
                <TouchableOpacity
                  style={{ width: '100%', marginTop: 8 }}
                  onPress={async () => {
                    try {
                      if (isTestingAdhan) {
                        setIsTestingAdhan(false);
                        await stopTestAdhanNotification();
                        await stopAudioPreview();
                      } else {
                        setIsTestingAdhan(true);
                        await triggerTestAdhanNotification(localSettings, lang);
                      }
                    } catch (e) {
                      console.warn('Error triggering test adhan:', e);
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={14}
                    angle="diagonal"
                    innerBackgroundColor={isTestingAdhan ? '#881337' : (isDark ? '#0F4D44' : '#00798e')}
                    contentStyle={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      paddingVertical: 13,
                    }}
                  >
                    <Ionicons name={isTestingAdhan ? 'stop-circle' : 'notifications'} size={18} color="#F2E7D2" />
                    <Text style={[styles.uploadBtnText, { color: '#F2E7D2' }]}>
                      {isTestingAdhan
                        ? (lang === 'ar' ? 'إيقاف تجربة الأذان' : lang === 'en' ? 'Stop Adhan' : "Arrêter l'Adhan")
                        : (lang === 'ar' ? 'تجربة نداء الأذان' : lang === 'en' ? 'Test Adhan Notification' : "Tester l'Adhan")}
                    </Text>
                  </GoldBorderCard>
                </TouchableOpacity>
              </View>
            )}

            {/* TAB 5: QURAN */}
            {activeTab === 'quran' && (
              <View style={styles.tabContent}>
                {/* Traduction */}
                <Text style={styles.sectionTitle}>{lang === 'ar' ? 'لغة الترجمة' : lang === 'en' ? 'Translation Language' : 'Langue de traduction'}</Text>
                <View style={styles.methodsContainer}>
                  {[
                    { key: 'ar_only', label: lang === 'ar' ? 'بدون ترجمة (العربية فقط)' : lang === 'en' ? 'Arabic Only' : 'Sans traduction (Arabe uniquement)' },
                    { key: 'fr', label: lang === 'ar' ? 'الفرنسية (حميد الله)' : lang === 'en' ? 'French (Hamidullah)' : 'Français (Hamidullah)' },
                    { key: 'en', label: lang === 'ar' ? 'الإنجليزية (صحيح إنترناشونال)' : lang === 'en' ? 'English (Saheeh Intl)' : 'Anglais (Saheeh Intl)' }
                  ].map((opt) => {
                    const isSelected = (localSettings.quranSettings?.translationLang || (localSettings.language === 'ar' ? 'ar_only' : 'fr')) === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() => {
                          const updated = {
                            ...localSettings,
                            quranSettings: { ...localSettings.quranSettings, translationLang: opt.key as any }
                          };
                          setLocalSettings(updated);
                          onSaveSettings(updated);
                        }}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={styles.goldCardInnerPadding}
                        >
                          <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={[styles.methodLabel, { color: isSelected ? '#F2E7D2' : colors.textPrimary }]}>{opt.label}</Text>
                            {isSelected && <Ionicons name="radio-button-on" size={18} color="#CFAE68" />}
                          </View>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Taille du texte arabe */}
                <Text style={[styles.sectionTitle, { marginTop: 24, fontSize: 14 }]}>{lang === 'ar' ? 'حجم الخط العربي' : lang === 'en' ? 'Arabic Font Size' : 'Taille de la police arabe'}</Text>
                <View style={styles.methodsContainer}>
                  {[
                    { key: 20, label: lang === 'ar' ? 'صغير' : lang === 'en' ? 'Small' : 'Petit' },
                    { key: 24, label: lang === 'ar' ? 'متوسط' : lang === 'en' ? 'Medium' : 'Moyen' },
                    { key: 28, label: lang === 'ar' ? 'كبير' : lang === 'en' ? 'Large' : 'Grand' },
                    { key: 34, label: lang === 'ar' ? 'كبير جداً' : lang === 'en' ? 'Very Large' : 'Très Grand' }
                  ].map((opt) => {
                    const isSelected = (localSettings.quranSettings?.arabicFontSize || 24) === opt.key;
                    const sizeLabel = lang === 'ar' ? `(${toArabicDigits(opt.key)} بكسل)` : `(${opt.key}px)`;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() => {
                          const updated = {
                            ...localSettings,
                            quranSettings: { ...localSettings.quranSettings, arabicFontSize: opt.key as any }
                          };
                          setLocalSettings(updated);
                          onSaveSettings(updated);
                        }}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? (isDark ? '#0F4D44' : '#00798e')
                              : (isDark ? '#1C1E22' : colors.card)
                          }
                          contentStyle={styles.goldCardInnerPadding}
                        >
                          <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={[styles.methodLabel, { color: isSelected ? '#F2E7D2' : colors.textPrimary }]}>{opt.label} {sizeLabel}</Text>
                            {isSelected && <Ionicons name="radio-button-on" size={18} color="#CFAE68" />}
                          </View>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Reciter */}
                <Text style={[styles.sectionTitle, { marginTop: 24, fontSize: 14 }]}>{lang === 'ar' ? 'القارئ الصوتي' : lang === 'en' ? 'Reciter' : 'Récitateur (Audio)'}</Text>
                <View style={styles.methodsContainer}>
                  {(() => {
                    const rawReciterId = localSettings.quranSettings?.reciterId;
                    const normalizedReciterId =
                      rawReciterId === '7' ? 'mishary' :
                      rawReciterId === '2' ? 'abdul_basit' :
                      rawReciterId === '9' ? 'husary' :
                      rawReciterId === '3' ? 'shuraim' :
                      rawReciterId || 'mishary';

                    return [
                      { key: 'mishary', label: lang === 'ar' ? 'مشاري بن راشد العفاسي' : 'Mishary Rashid Alafasy' },
                      { key: 'abdul_basit', label: lang === 'ar' ? 'عبد الباسط عبد الصمد' : 'AbdulBaset AbdulSamad' },
                      { key: 'husary', label: lang === 'ar' ? 'محمود خليل الحصري' : 'Mahmoud Khalil Al-Husary' },
                      { key: 'minshawi', label: lang === 'ar' ? 'محمد صديق المنشاوي' : 'Mohamed Siddiq El-Minshawi' },
                      { key: 'ghamdi', label: lang === 'ar' ? 'سعد الغامدي' : 'Saad Al-Ghamdi' },
                      { key: 'muaiqly', label: lang === 'ar' ? 'ماهر المعيقلي' : 'Maher Al-Muaiqly' },
                      { key: 'shuraim', label: lang === 'ar' ? 'سعود الشريم' : 'Saud Al-Shuraim' },
                    ].map((opt) => {
                      const isSelected = normalizedReciterId === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          onPress={() => {
                            const updated = {
                              ...localSettings,
                              quranSettings: { ...localSettings.quranSettings, reciterId: opt.key as any }
                            };
                            setLocalSettings(updated);
                            onSaveSettings(updated);
                          }}
                          activeOpacity={0.8}
                        >
                          <GoldBorderCard
                            borderWidth={isSelected ? 1.8 : 1}
                            borderRadius={14}
                            angle="diagonal"
                            glow={isSelected}
                            innerBackgroundColor={
                              isSelected
                                ? (isDark ? '#0F4D44' : '#00798e')
                                : (isDark ? '#1C1E22' : colors.card)
                            }
                            contentStyle={styles.goldCardInnerPadding}
                          >
                            <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                              <Text style={[styles.methodLabel, { color: isSelected ? '#F2E7D2' : colors.textPrimary }]}>{opt.label}</Text>
                              {isSelected && <Ionicons name="radio-button-on" size={18} color="#CFAE68" />}
                            </View>
                          </GoldBorderCard>
                        </TouchableOpacity>
                      );
                    });
                  })()}
                </View>
              </View>
            )}

            {/* TAB 6: WIDGETS */}
            {activeTab === 'widgets' && (
              <View style={styles.tabContent}>
                <Text style={styles.sectionTitle}>
                  {lang === 'ar' ? 'ويدجت الشاشة الرئيسية' : lang === 'en' ? 'Home Screen Widgets' : "Widgets d'écran d'accueil"}
                </Text>
                <Text style={styles.widgetSub}>
                  {lang === 'ar'
                    ? 'تخصيص مظهر الويدجت ومزامنة مواقيت الصلاة فورياً مع شاشة الهاتف'
                    : lang === 'en'
                      ? 'Configure Android widget appearance and synchronize prayer times'
                      : "Configurez l'apparence des widgets Android et synchronisez les horaires"}
                </Text>

                {/* Synchronisation Manuelle Rapide */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  style={{ marginBottom: 14 }}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'تحديث الويدجت فورياً' : lang === 'en' ? 'Sync Widgets Now' : 'Synchroniser maintenant'}
                    </Text>
                    <Ionicons name="refresh-circle-outline" size={22} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'إرسال أحدث مواقيت الصلاة والتاريخ الهجري مباشرة إلى تطبيقات الويدجت النشطة.'
                      : lang === 'en'
                        ? 'Push latest prayer times and Hijri date directly to active home screen widgets.'
                        : "Transmet immédiatement les horaires calculés et la date hégirienne aux widgets de votre écran d'accueil."}
                  </Text>

                  <TouchableOpacity
                    style={[styles.widgetSyncBtn, isRTL && { flexDirection: 'row-reverse' }]}
                    onPress={handleManualWidgetSync}
                    disabled={isSyncingWidget}
                    activeOpacity={0.8}
                  >
                    {isSyncingWidget ? (
                      <ActivityIndicator size="small" color="#F2E7D2" />
                    ) : (
                      <Ionicons name="sync-outline" size={18} color="#F2E7D2" />
                    )}
                    <Text style={styles.widgetSyncBtnText}>
                      {isSyncingWidget
                        ? (lang === 'ar' ? 'جارٍ التحديث...' : lang === 'en' ? 'Syncing...' : 'Synchronisation...')
                        : (lang === 'ar' ? 'مزامنة الويدجت الآن' : lang === 'en' ? 'Sync Widgets' : 'Synchroniser les widgets')}
                    </Text>
                  </TouchableOpacity>

                  {widgetSyncSuccess && (
                    <View style={[styles.widgetSuccessBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.emerald} />
                      <Text style={styles.widgetSuccessText}>
                        {lang === 'ar'
                          ? 'تم تحديث الويدجت على شاشة هاتفك بنجاح!'
                          : lang === 'en'
                            ? 'Widgets successfully updated on your home screen!'
                            : "Widgets synchronisés avec succès sur l'écran d'accueil !"}
                      </Text>
                    </View>
                  )}
                </GoldBorderCard>

                {/* Grand Widget (4x2) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  style={{ marginBottom: 14 }}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'الويدجت الكامل (٤×٢)' : lang === 'en' ? 'Full Schedule Widget (4x2)' : 'Widget Horaires Complets (4x2)'}
                    </Text>
                    <Ionicons name="calendar-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'يعرض جميع الصلوات الخمس مع الشروق والعد التنازلي والتاريخ الهجري والمدينة.'
                      : lang === 'en'
                        ? 'Displays all 5 prayers, sunrise, countdown, Hijri date, and city.'
                        : 'Affiche toutes les prières, le lever du soleil, le compte à rebours et la date hégirienne.'}
                  </Text>

                  {/* Theme option */}
                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'المظهر' : lang === 'en' ? 'Theme' : 'Thème'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[
                        { key: 'auto', label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'Auto' : 'Auto' },
                        { key: 'dark', label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre' },
                        { key: 'light', label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair' },
                      ].map((tOpt) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidget?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidget: {
                                    ...(localSettings.widgetSettings?.prayerWidget || { opacity: 100 }),
                                    theme: tOpt.key as any,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>{tOpt.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Opacity option */}
                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'الشفافية' : lang === 'en' ? 'Opacity' : 'Opacité'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[100, 80, 60].map((opVal) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidget?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidget: {
                                    ...(localSettings.widgetSettings?.prayerWidget || { theme: 'auto' }),
                                    opacity: opVal,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>
                              {lang === 'ar' ? `${toArabicDigits(opVal)}٪` : `${opVal}%`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </GoldBorderCard>

                {/* Petit Widget (2x2) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  style={{ marginBottom: 14 }}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'الويدجت المصغر (٢×٢)' : lang === 'en' ? 'Next Prayer Widget (2x2)' : 'Widget Prochaine Prière (2x2)'}
                    </Text>
                    <Ionicons name="time-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'ويدجت مدمج يعرض اسم الصلاة القادمة ووقتها مع العد التنازلي.'
                      : lang === 'en'
                        ? 'Compact widget highlighting the upcoming prayer, time, and live countdown.'
                        : 'Widget compact mettant en valeur la prochaine prière et le compte à rebours.'}
                  </Text>

                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'المظهر' : lang === 'en' ? 'Theme' : 'Thème'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[
                        { key: 'auto', label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'Auto' : 'Auto' },
                        { key: 'dark', label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre' },
                        { key: 'light', label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair' },
                      ].map((tOpt) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidgetSmall?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetSmall: {
                                    ...(localSettings.widgetSettings?.prayerWidgetSmall || { opacity: 100 }),
                                    theme: tOpt.key as any,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>{tOpt.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Opacity option for Small Widget (2x2) */}
                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'الشفافية' : lang === 'en' ? 'Opacity' : 'Opacité'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[100, 80, 60].map((opVal) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidgetSmall?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetSmall: {
                                    ...(localSettings.widgetSettings?.prayerWidgetSmall || { theme: 'auto' }),
                                    opacity: opVal,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>
                              {lang === 'ar' ? `${toArabicDigits(opVal)}٪` : `${opVal}%`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </GoldBorderCard>

                {/* Widget Hijri Square (2x2) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  style={{ marginBottom: 14 }}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'ويدجت التقويم الهجري المربع (٢×٢)' : lang === 'en' ? 'Hijri Date Square Widget (2x2)' : 'Widget Date Hégirienne (2x2)'}
                    </Text>
                    <Ionicons name="moon-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'بطاقة مربعة تعرض التاريخ الهجري بدقة مع التاريخ الميلادي وتقويم أم القرى.'
                      : lang === 'en'
                        ? 'Square card displaying the Hijri date, Gregorian date, and Umm Al-Qura calendar.'
                        : 'Carte carrée affichant le jour hégirien, le mois et la date grégorienne.'}
                  </Text>

                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'المظهر' : lang === 'en' ? 'Theme' : 'Thème'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[
                        { key: 'auto', label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'Auto' : 'Auto' },
                        { key: 'dark', label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre' },
                        { key: 'light', label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair' },
                      ].map((tOpt) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidgetHijriSquare?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetHijriSquare: {
                                    ...(localSettings.widgetSettings?.prayerWidgetHijriSquare || { opacity: 100 }),
                                    theme: tOpt.key as any,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>{tOpt.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Opacity option for Hijri Square Widget (2x2) */}
                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'الشفافية' : lang === 'en' ? 'Opacity' : 'Opacité'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[100, 80, 60].map((opVal) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidgetHijriSquare?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetHijriSquare: {
                                    ...(localSettings.widgetSettings?.prayerWidgetHijriSquare || { theme: 'auto' }),
                                    opacity: opVal,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>
                              {lang === 'ar' ? `${toArabicDigits(opVal)}٪` : `${opVal}%`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </GoldBorderCard>

                {/* Widget Hijri Banner (4x1) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  style={{ marginBottom: 14 }}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'ويدجت التقويم الهجري (٤×١)' : lang === 'en' ? 'Hijri Date Widget (4x1)' : 'Widget Date Hégirienne (4x1)'}
                    </Text>
                    <Ionicons name="moon-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'شريط أفقي أنيق يعرض التاريخ الهجري والميلادي والمدينة.'
                      : lang === 'en'
                        ? 'Elegant horizontal bar displaying Hijri and Gregorian dates with location.'
                        : 'Bandeau élégant affichant la date hégirienne, grégorienne et la localisation.'}
                  </Text>

                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'المظهر' : lang === 'en' ? 'Theme' : 'Thème'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[
                        { key: 'auto', label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'Auto' : 'Auto' },
                        { key: 'dark', label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre' },
                        { key: 'light', label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair' },
                      ].map((tOpt) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidgetHijri?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetHijri: {
                                    ...(localSettings.widgetSettings?.prayerWidgetHijri || { opacity: 100 }),
                                    theme: tOpt.key as any,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>{tOpt.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Opacity option for Hijri Widget (4x1) */}
                  <View style={[styles.widgetControlRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetControlLabel}>
                      {lang === 'ar' ? 'الشفافية' : lang === 'en' ? 'Opacity' : 'Opacité'}
                    </Text>
                    <View style={[styles.widgetPillGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[100, 80, 60].map((opVal) => {
                        const isSel = (localSettings.widgetSettings?.prayerWidgetHijri?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetHijri: {
                                    ...(localSettings.widgetSettings?.prayerWidgetHijri || { theme: 'auto' }),
                                    opacity: opVal,
                                  },
                                },
                              };
                              setLocalSettings(updated);
                              onSaveSettings(updated);
                              syncWidgetsWithSettings(updated);
                            }}
                          >
                            <Text style={[styles.widgetPillText, isSel && styles.widgetPillTextActive]}>
                              {lang === 'ar' ? `${toArabicDigits(opVal)}٪` : `${opVal}%`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </GoldBorderCard>

                {/* Guide d'installation sur Android */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  style={{ marginTop: 8, marginBottom: 20 }}
                  contentStyle={{ padding: 16 }}
                >
                  <Text style={[styles.widgetTitle, { marginBottom: 12 }, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar' ? 'كيفية إضافة الويدجت لشاشة هاتفك' : lang === 'en' ? 'How to Add Widgets to Android' : "Comment ajouter un widget sur Android"}
                  </Text>

                  {[
                    {
                      num: '1',
                      text: lang === 'ar'
                        ? 'المس مع الاستمرار أي مساحة فارغة على شاشة هاتفك الرئيسية.'
                        : lang === 'en'
                          ? 'Touch and hold an empty space on your Android home screen.'
                          : "Appuyez longuement sur un espace vide de l'écran d'accueil."
                    },
                    {
                      num: '2',
                      text: lang === 'ar'
                        ? 'اضغط على خيار « التطبيقات المصغرة » أو « Widgets ».'
                        : lang === 'en'
                          ? 'Tap "Widgets" in the menu that appears.'
                          : 'Appuyez sur « Widgets » dans le menu qui apparaît.'
                    },
                    {
                      num: '3',
                      text: lang === 'ar'
                        ? 'ابحث عن تطبيق « Wal-asr » أو « العَصْر » في القائمة.'
                        : lang === 'en'
                          ? 'Scroll to find "Wal-asr" in the list.'
                          : 'Faites défiler jusqu’à l’application « Wal-asr ».'
                    },
                    {
                      num: '4',
                      text: lang === 'ar'
                        ? 'اختر حجم الويدجت المطلوب واسحبه إلى المكان المفضل على شاشتك.'
                        : lang === 'en'
                          ? 'Select your preferred widget and drag it to your screen.'
                          : "Choisissez votre widget préféré et déposez-le sur l'écran."
                    }
                  ].map((st) => (
                    <View key={st.num} style={[styles.widgetGuideStep, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={styles.widgetStepNum}>
                        <Text style={styles.widgetStepNumText}>{lang === 'ar' ? toArabicDigits(Number(st.num)) : st.num}</Text>
                      </View>
                      <Text style={[styles.widgetStepText, isRTL && { textAlign: 'right' }]}>{st.text}</Text>
                    </View>
                  ))}
                </GoldBorderCard>
              </View>
            )}

            {/* TAB 6: ABOUT / À PROPOS */}
            {activeTab === 'about' && (
              <View style={styles.tabContent}>
                {/* Hero Card avec bordure Thème Gold Wal-Asr (identique aux pastilles) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? colors.bgCard : colors.card}
                  style={{ marginBottom: 14 }}
                  contentStyle={styles.aboutHeroCard}
                >
                  <View style={styles.aboutLogoWrap}>
                    <SvgXml
                      xml={ABOUT_ICON_XML}
                      width={92}
                      height={92}
                      style={{ borderRadius: 16, overflow: 'hidden' }}
                    />
                  </View>
                  <SvgXml
                    xml={ABOUT_LOGO_GOLD_XML}
                    width={150}
                    height={Math.round(150 / 5.1)}
                    style={{ marginVertical: 10 }}
                  />

                  <View style={styles.aboutVersionBadge}>
                    <Text style={styles.aboutVersionText}>
                      {lang === 'en' ? 'Version 1.0.0' : lang === 'ar' ? 'الإصدار ١.٠.٠' : 'Version 1.0.0'}
                    </Text>
                  </View>
                  <Text style={styles.aboutAppTagline}>
                    {lang === 'en'
                      ? 'Celestial Observatory & High-Precision Islamic Prayer Timetable.'
                      : lang === 'ar'
                        ? 'مرصد فلكي ومواقيت صلاة إسلامية فائقة الدقة الفلكية والجغرافية.'
                        : 'Observatoire céleste & Heures de prière islamiques de très haute précision géodésique et astronomique.'}
                  </Text>
                </GoldBorderCard>

                {/* Carte Sourate Al-Asr avec bordure Thème Gold Wal-Asr (identique aux pastilles) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#0F4D44' : '#00798e'}
                  style={{ marginBottom: 14 }}
                  contentStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: 18,
                  }}
                >
                  {/* Badge sourate */}
                  <View style={{
                    alignSelf: isRTL ? 'flex-start' : 'flex-end',
                    backgroundColor: 'rgba(242, 231, 210, 0.1)',
                    borderWidth: 1,
                    borderColor: 'rgba(207, 174, 104, 0.35)',
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    marginBottom: 14,
                  }}>
                    <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 10.5, fontWeight: '700', color: '#CFAE68', letterSpacing: 0.5 }}>
                      {lang === 'ar' ? 'سورة العصر · ١٠٣' : lang === 'en' ? 'Surah Al-ʿAsr · 103' : 'Sourate Al-ʿAsr · 103'}
                    </Text>
                  </View>

                  {/* Texte arabe */}
                  <Text style={{
                    fontSize: 20,
                    fontFamily: 'Outfit_600SemiBold',
                    fontWeight: '600',
                    color: '#F2E7D2',
                    textAlign: 'right',
                    lineHeight: 36,
                    writingDirection: 'rtl',
                  }}>
                    {'وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾'}
                  </Text>

                  {/* Traduction (FR et EN uniquement) */}
                  {lang !== 'ar' && (
                    <Text style={{
                      fontSize: 12.5,
                      fontFamily: 'Outfit_400Regular',
                      fontWeight: '400',
                      color: 'rgba(242, 231, 210, 0.75)',
                      textAlign: 'left',
                      lineHeight: 19,
                      marginTop: 14,
                      fontStyle: 'italic',
                    }}>
                      {lang === 'en'
                        ? "« By time, indeed, mankind is in loss, except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience. »"
                        : "« Par le Temps ! L'homme est certes, en perdition, sauf ceux qui croient et accomplissent les bonnes œuvres, s'enjoignent mutuellement la vérité et s'enjoignent mutuellement l'endurance. »"}
                    </Text>
                  )}
                </GoldBorderCard>

                {/* Section 1: Moteurs de calcul scientifiques avec bordure Thème Gold Wal-Asr */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                  contentStyle={styles.aboutSectionCard}
                >
                  <Text style={styles.aboutSectionHeader}>
                    {lang === 'en' ? 'SCIENTIFIC ENGINES & GEODESY' : lang === 'ar' ? 'المحركات العلمية والفلكية' : 'MOTEURS SCIENTIFIQUES & GÉODÉSIE'}
                  </Text>

                  <View style={[styles.aboutFeatureRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="planet-outline" size={18} color={isDark ? '#CFAE68' : colors.emerald} />
                    </View>
                    <View style={[styles.aboutFeatureContent, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={styles.aboutFeatureTitle}>
                        {lang === 'en' ? 'Local Astronomical Ephemeris' : lang === 'ar' ? 'التقويم الفلكي المحلي' : 'Éphémérides Astronomiques Locales'}
                      </Text>
                      <Text style={[styles.aboutFeatureDesc, isRTL && { textAlign: 'right' }]}>
                        {lang === 'en'
                          ? 'Real-time orbit calculations: azimuth, elevation, lunar phase & terminator, and civil/nautical/astronomical twilights.'
                          : lang === 'ar'
                            ? 'حسابات المدارات اللحظية: السمت، الارتفاع، أطوار القمر والشفق المدني والبحري والفلكي.'
                            : "Calculs d'orbites en temps réel : azimut, élévation, terminateur et phases de la Lune, ainsi que les crépuscules civils, nautiques et astronomiques."}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.aboutFeatureRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="time-outline" size={18} color={isDark ? '#CFAE68' : colors.emerald} />
                    </View>
                    <View style={[styles.aboutFeatureContent, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={styles.aboutFeatureTitle}>
                        {lang === 'en' ? 'Certified Islamic Timetable' : lang === 'ar' ? 'مواقيت شرعية موثقة' : 'Horaires Islamiques Certifiés'}
                      </Text>
                      <Text style={[styles.aboutFeatureDesc, isRTL && { textAlign: 'right' }]}>
                        {lang === 'en'
                          ? 'Certified calculations for all 5 daily prayers, Fajr dawn, Sunrise (Shuruk), Midnight, and the Last Third for Tahajjud.'
                          : lang === 'ar'
                            ? 'حساب شرعي دقيق للصلوات الخمس، الشروق، منتصف الليل والثلث الأخير لقيام الليل.'
                            : "Calcul certifié des 5 prières quotidiennes, de l'aube (Fajr), du lever du soleil (Shuruk), du milieu de la nuit et du dernier tiers pour Tahajjud."}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.aboutFeatureRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="moon-outline" size={18} color={isDark ? '#CFAE68' : colors.emerald} />
                    </View>
                    <View style={[styles.aboutFeatureContent, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={styles.aboutFeatureTitle}>
                        {lang === 'en' ? 'Umm Al-Qura Lunar Calendar (KACST)' : lang === 'ar' ? 'تقويم أم القرى الفلكي المعتمد' : "Calendrier Lunaire Umm Al-Qura (KACST)"}
                      </Text>
                      <Text style={[styles.aboutFeatureDesc, isRTL && { textAlign: 'right' }]}>
                        {lang === 'en'
                          ? "Official Kingdom of Saudi Arabia astronomical engine (KACST) in direct alignment with the Holy Kaaba in Mecca, featuring dynamic verification and 12-month lunar cycle tracking."
                          : lang === 'ar'
                            ? 'الحساب الفلكي والجيوديسي المعتمد بالمملكة العربية السعودية (مدينة الملك عبدالعزيز KACST) والمرتبط بإحداثيات مكة المكرمة مع التحقق والمطابقة اللحظية.'
                            : "Algorithme officiel du Royaume d'Arabie Saoudite (Cité du Roi Abdulaziz KACST) en droite ligne avec la Sainte Kaaba à La Mecque, avec vérification dynamique et suivi des 12 cycles lunaires."}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.aboutFeatureRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="navigate-outline" size={18} color={isDark ? '#CFAE68' : colors.emerald} />
                    </View>
                    <View style={[styles.aboutFeatureContent, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={styles.aboutFeatureTitle}>
                        {lang === 'en' ? 'Sensor-Motor WGS 84 Qibla' : lang === 'ar' ? 'قبلة بمستشعرات WGS ٨٤' : 'Qibla Sensori-motrice WGS 84'}
                      </Text>
                      <Text style={[styles.aboutFeatureDesc, isRTL && { textAlign: 'right' }]}>
                        {lang === 'en'
                          ? 'Great-circle bearing towards the Holy Kaaba fused with magnetometer and accelerometer sensors for haptic feedback.'
                          : lang === 'ar'
                            ? 'حساب اتجاه الكعبة المشرفة بدائرة عظمى مدمجة مع مستشعرات الهاتف وتنبيه اهتزازي.'
                            : "Cap grand-cercle vers la Sainte Kaaba fusionné avec les capteurs magnétiques et accélérométriques pour un guidage tactile avec retour haptique."}
                      </Text>
                    </View>
                  </View>
                </GoldBorderCard>



                {/* Section 3: Copyright Banner Card (aligné sur les dimensions et le style de la bannière App.tsx) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={14}
                  angle="horizontal"
                  glow={true}
                  style={styles.aboutFooterBanner}
                >
                  <DynamicBanner
                    lightXml={BANNER_BG2_SVG_LIGHT}
                    lat={localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.latitude : localSettings.selectedCity.latitude}
                    lon={localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.longitude : localSettings.selectedCity.longitude}
                    weather={weather}
                    style={{ width: '100%' }}
                  >
                    {(isNight, cycle) => {
                      const textPrimary = cycle?.textPrimary ?? '#F2E7D2';
                      const textSecondary = cycle?.textSecondary ?? '#F8E8AC';
                      return (
                        <View style={styles.aboutBannerInner}>
                          <View style={styles.aboutBannerTextContainer}>
                            <Text style={[styles.aboutBannerDevotionText, { color: textPrimary }]}>
                              {lang === 'en'
                                ? 'Engineered with rigor and devotion for the Ummah.'
                                : lang === 'ar'
                                  ? 'صُمم بإتقان وعناية للأمة الإسلامية.'
                                  : 'Conçu avec rigueur et dévotion pour la Ummah.'}
                            </Text>
                            <Text style={[styles.aboutBannerCopyrightText, { color: textSecondary }]}>
                              © {isRTL ? '٢٠٢٦' : '2026'} Wal-asr. {lang === 'en' ? 'All rights reserved.' : lang === 'ar' ? 'جميع الحقوق محفوظة.' : 'Tous droits réservés.'}
                            </Text>
                          </View>
                        </View>
                      );
                    }}
                  </DynamicBanner>
                </GoldBorderCard>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </Animated.View>
      </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean, isRTL: boolean = false) => StyleSheet.create({
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 45,
  },
  modalContainer: {
    backgroundColor: colors.bgSecondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '88%',
    paddingTop: 16,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: isDark ? colors.bgCard : colors.emeraldTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLangSelector: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderRadius: 16,
    padding: 2,
  },
  headerLangBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 13,
  },
  headerLangBtnActive: {
    backgroundColor: '#F2E7D2',
  },
  headerLangText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
    opacity: 0.85,
  },
  headerLangTextActive: {
    color: isDark ? '#0F4D44' : '#00798e',
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    opacity: 1,
  },
  tabBarWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#1F293D' : '#E2E8F0',
    paddingVertical: 2,
  },
  tabBarScrollContent: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  aboutHeroCard: {
    alignItems: 'center',
    padding: 20,
    gap: 6,
  },
  aboutSourateCard: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 18,
    marginBottom: 14,
  },
  aboutSourateBadge: {
    alignSelf: isRTL ? 'flex-start' : 'flex-end',
    backgroundColor: 'rgba(242, 231, 210, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 14,
  },
  aboutLogoWrap: {
    width: 94,
    height: 94,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    overflow: 'hidden',
  },
  aboutAppTitle: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
  aboutAppArabic: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.gold,
  },
  aboutVersionBadge: {
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  aboutVersionText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#CFAE68',
  },
  aboutAppTagline: {
    fontSize: 12.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  aboutSectionCard: {
    padding: 16,
    gap: 12,
  },
  aboutSectionHeader: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: isDark ? '#CFAE68' : '#1F5F4A',
    letterSpacing: 0.6,
  },
  aboutFeatureRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  aboutFeatureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : 'rgba(31, 95, 74, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aboutFeatureContent: {
    flex: 1,
    gap: 3,
  },
  aboutFeatureTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: isDark ? '#F2E7D2' : '#0F172A',
  },
  aboutFeatureDesc: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    color: isDark ? 'rgba(242, 231, 210, 0.75)' : '#475569',
    lineHeight: 17,
  },
  aboutFooter: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  aboutFooterText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: isDark ? 'rgba(242, 231, 210, 0.75)' : '#475569',
    textAlign: 'center',
  },
  aboutCopyrightText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? 'rgba(242, 231, 210, 0.50)' : '#6B6660',
    textAlign: 'center',
  },
  aboutFooterBanner: {
    width: '100%',
    minHeight: 150,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    marginTop: 0,
    marginBottom: 8,
  },
  aboutBannerInner: {
    minHeight: 150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: isRTL ? 'flex-start' : 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
  },
  aboutBannerTextContainer: {
    width: '58%',
    justifyContent: 'center',
    alignItems: isRTL ? 'flex-start' : 'flex-end',
  },
  aboutBannerDevotionText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textAlign: isRTL ? 'left' : 'right',
    lineHeight: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.60)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  aboutBannerCopyrightText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    textAlign: isRTL ? 'left' : 'right',
    marginTop: 6,
    lineHeight: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.60)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 6,
  },
  tabItemInactive: {
    backgroundColor: 'transparent',
  },
  tabItemActive: {
    backgroundColor: 'transparent',
  },
  tabLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabLabelActive: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: isDark ? colors.emeraldLight : colors.emerald,
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  tabContent: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 8,
    marginBottom: 2,
    letterSpacing: 0.3,
    textAlign: isRTL ? 'right' : 'left',
  },
  sectionHelp: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    marginTop: -8,
    textAlign: isRTL ? 'right' : 'left',
  },
  gpsCardInner: {
    padding: 14,
    width: '100%',
  },
  gpsCard: {
    flexDirection: 'column',
    alignItems: 'stretch',
    width: '100%',
  },
  gpsCardActive: {
    backgroundColor: isDark ? '#0F4D44' : colors.emeraldMuted,
  },
  gpsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  gpsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  gpsSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: colors.textMuted,
    textAlign: isRTL ? 'right' : 'left',
    marginTop: 1,
  },
  activeBadge: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    flexShrink: 0,
    alignSelf: 'center',
  },
  activeBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  citiesContainer: {
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 20,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(207, 174, 104, 0.15)' : colors.border,
  },
  cityRowSelected: {
    backgroundColor: colors.emeraldMuted,
  },
  cityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cityFlag: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 22,
  },
  cityName: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  cityCountry: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: colors.textMuted,
    textAlign: isRTL ? 'right' : 'left',
  },
  recommendedPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
  },
  recommendedPillText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  methodsContainer: {
    gap: 10,
  },
  methodCard: {
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    padding: 14,
  },
  methodCardSelected: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
  },
  methodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  methodLabel: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  methodDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: colors.textMuted,
    textAlign: isRTL ? 'right' : 'left',
  },
  madhabToggleRow: {
    gap: 10,
  },
  madhabBtn: {
    backgroundColor: isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.85)',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  madhabBtnActive: {
    backgroundColor: isDark ? 'rgba(15, 77, 68, 0.45)' : 'rgba(15, 77, 68, 0.12)',
  },
  madhabBtnText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textSecondary,
  },
  madhabBtnTextActive: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  madhabSubtext: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
  offsetsContainer: {
    padding: 14,
    gap: 8,
  },
  offsetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  offsetLabel: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  offsetControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  offsetBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offsetValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? '#F2E7D2' : '#00798e',
    minWidth: 55,
    textAlign: 'center',
  },
  adhanTogglesContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  adhanTogglesCard: {
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  adhanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(207, 174, 104, 0.15)' : colors.border,
  },
  adhanLabel: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  adhanSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: colors.textMuted,
    textAlign: isRTL ? 'right' : 'left',
  },
  fajrTathwibBadge: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  fajrTathwibBadgeText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  fajrSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitleWithoutMargin: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  fajrExplanationContent: {
    padding: 14,
  },
  fajrExplanationCard: {
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  fajrExplanationText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
    textAlign: isRTL ? 'right' : 'left',
  },
  fajrToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: isDark ? 'rgba(207, 174, 104, 0.15)' : colors.border,
  },
  fajrToggleTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  fajrToggleSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    textAlign: isRTL ? 'right' : 'left',
  },
  soundTypesContainer: {
    gap: 10,
  },
  soundCardContent: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  soundCard: {
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  soundCardSelected: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
  },
  soundLeft: {
    flex: 1,
    marginRight: 10,
  },
  soundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  soundLabel: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  soundSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: colors.textMuted,
    textAlign: isRTL ? 'right' : 'left',
  },
  playStopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: isDark ? '#25282F' : 'rgba(0, 121, 142, 0.08)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(0, 121, 142, 0.15)',
  },
  playStopBtnSelected: {
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.22)',
    borderWidth: 1,
    borderColor: '#CFAE68',
  },
  playStopBtnActive: {
    backgroundColor: '#881337',
    borderColor: '#F43F5E',
  },
  playStopText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.emerald,
  },
  playStopTextActive: {
    color: '#F2E7D2',
  },
  openDeviceSettingsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  openDeviceSettingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    padding: 12,
    marginTop: 4,
  },
  openDeviceSettingsTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: isRTL ? 'right' : 'left',
  },
  openDeviceSettingsSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10.5,
    color: colors.textMuted,
    marginTop: 1,
    textAlign: isRTL ? 'right' : 'left',
  },
  customAudioCardContent: {
    padding: 12,
    gap: 10,
  },
  customAudioCard: {
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  customAudioActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  customAudioName: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    maxWidth: 160,
    textAlign: isRTL ? 'right' : 'left',
  },
  customAudioSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10.5,
    color: colors.textMuted,
    marginTop: 2,
    textAlign: isRTL ? 'right' : 'left',
  },
  soundSelectBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgSecondary,
  },
  soundSelectBtnActive: {
    backgroundColor: colors.emeraldMuted,
  },
  soundSelectText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textSecondary,
  },
  soundSelectTextActive: {
    color: colors.emerald,
  },
  trashBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
  },
  uploadBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: isDark ? '#1C1E22' : colors.emeraldMuted,
  },
  uploadBtnText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.emerald,
    textAlign: isRTL ? 'right' : 'left',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bgSecondary,
  },
  saveBtn: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  gpsLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  gpsLoadingText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: '#34D399',
  },
  gpsErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: 8,
  },
  gpsErrorText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: '#F87171',
    flex: 1,
  },
  gpsPendingBox: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  gpsPendingText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
  },
  gpsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 52,
  },
  gpsDetailsContainer: {
    width: '100%',
    marginTop: 10,
    gap: 8,
  },
  gpsDivider: {
    height: 1,
    backgroundColor: 'rgba(70, 160, 129, 0.25)',
    marginVertical: 4,
  },
  gpsLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  gpsLocationText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? '#FFFFFF' : '#0F172A',
    flex: 1,
  },
  gpsTelemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  gpsTelemetryCell: {
    width: '48%',
    backgroundColor: isDark ? '#1C1E22' : 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    gap: 3,
    alignItems: isRTL ? 'flex-end' : 'flex-start',
  },
  gpsTelemetryLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: isDark ? '#94A3B8' : '#475569',
    textAlign: isRTL ? 'right' : 'left',
  },
  gpsTelemetryValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: isDark ? '#FFFFFF' : '#0F172A',
    fontVariant: ['tabular-nums'],
  },
  gpsAccuracyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gpsAccuracyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  gpsTelemetryValueEmerald: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: isDark ? '#34D399' : '#065F46',
    fontVariant: ['tabular-nums'],
  },
  gpsDmsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: isDark ? 'rgba(70, 160, 129, 0.15)' : 'rgba(70, 160, 129, 0.12)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: 2,
  },
  gpsDmsText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? '#A7F3D0' : '#064E3B',
    fontVariant: ['tabular-nums'],
  },
  gpsRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  gpsRefreshText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  hijriAdjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
  },
  hijriAdjustChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 10,
    backgroundColor: isDark ? '#1C1E22' : colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hijriAdjustChipSelected: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
  },
  hijriAdjustChipText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: isDark ? '#94A3B8' : '#64748B',
  },
  hijriAdjustChipTextSelected: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  horizontalTilesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginTop: 6,
  },
  horizontalTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: isDark ? '#1C1E22' : colors.card,
    gap: 8,
  },
  horizontalTileSelected: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
  },
  horizontalTileLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: isDark ? '#94A3B8' : '#64748B',
    textAlign: 'center',
  },
  horizontalTileLabelSelected: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  horizontalTileFlag: {
    fontSize: 26,
    lineHeight: 30,
  },
  goldCardInnerPadding: {
    padding: 14,
  },
  horizontalTileContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    gap: 8,
  },
  widgetCard: {
    padding: 16,
    marginBottom: 14,
  },
  widgetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  widgetTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  widgetSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 12,
    lineHeight: 18,
  },
  widgetControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  widgetControlLabel: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
  },
  widgetPillGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  widgetPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: isDark ? '#1C1E22' : colors.bgCard,
  },
  widgetPillActive: {
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
  },
  widgetPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textSecondary,
  },
  widgetPillTextActive: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  widgetSyncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  widgetSyncBtnText: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  widgetSuccessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.emeraldMuted,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  widgetSuccessText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? colors.emeraldLight : colors.emerald,
  },
  widgetGuideCard: {
    padding: 16,
    marginTop: 8,
    marginBottom: 20,
  },
  widgetGuideStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  widgetStepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.emeraldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetStepNumText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: colors.emerald,
  },
  widgetStepText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: colors.textPrimary,
    flex: 1,
  },
  manualCoordsContainer: {
    gap: 12,
    marginBottom: 16,
    width: '100%',
  },
  manualInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  manualInputCol: {
    flex: 1,
    gap: 4,
  },
  manualInputLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: isDark ? 'rgba(242, 231, 210, 0.85)' : '#475569',
    fontWeight: '600',
  },
  manualTextInput: {
    backgroundColor: isDark ? '#1C1E22' : colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
    color: colors.textPrimary,
  },
  manualFeedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 6,
  },
  manualFeedbackText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11.5,
    flex: 1,
  },
  manualCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : 'rgba(0, 121, 142, 0.12)',
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 2,
  },
  manualCopyBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: isDark ? '#F2E7D2' : '#00798e',
  },
  manualApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: isDark ? '#0F4D44' : '#00798e',
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 4,
  },
  manualApplyBtnText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  searchBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  gpsTelemetryCellContent: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    gap: 3,
  },
  gpsDmsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  gpsRefreshBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  manualCopyBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  manualTextInputInner: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
    color: colors.textPrimary,
  },
  manualApplyBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
  },
});