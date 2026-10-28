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
  AppState,
  Alert,
  LayoutAnimation,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import appJson from '../../app.json';

import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';

import { WALASR_SVG_INLINED } from '../assets/walasrSvg';
import {
  WALASR_LOGO_DARK_SVG,
  WALASR_LOGO_PETROL_SVG,
  WALASR_LOGO_AR_CREAM_SVG,
  WALASR_LOGO_AR_PETROL_SVG,
} from '../assets/walasrLogoSvg';
import { inlineGradientHrefs } from '../assets/svgUtils';
import { BANNER_BG2_SVG_LIGHT } from '../assets/bannerSvg';
import { HOME_BANNERS, HomeBannerKey } from '../assets/bannersCatalog';

import DynamicBanner from './DynamicBanner';
import { GoldBorderCard, WALASR_GOLD_PALETTE } from './GoldBorderCard';
import { AodIcon } from './AodIcon';
import { QuranSpaceTimeCorrelationCard } from './QuranSpaceTimeCorrelationCard';
import WalAsrLocationMap from './WalAsrLocationMap';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuranAudio } from '../quran/useQuranAudio';
import { VerseShareModal } from './quran/VerseShareModal';
import { SURAH_LOADERS } from '../quran/surahLoaders';
import { QuranTranslationLang } from '../quran/types';
import { RECITERS_CATALOG, normalizeReciterId } from '../quran/recitersCatalog';
import { setReciter } from '../quran/quranService';

import { useTheme } from '../theme/ThemeContext';
import { formatHighPrecisionCoordinates } from '../lib/astronomyMetrics';

import {
  toggleAudioPreview,
  stopAudioPreview,
  subscribeAudioState,
  subscribeAudioProgress,
  seekAudioPreview,
  skipAudioPreview,
  AudioProgressState,
  SOUND_CATALOG,
  SoundOptionItem,
} from '../lib/audioService';
import { AudioScrubberBar } from './AudioScrubberBar';

import {
  triggerTestAdhanNotification,
  stopTestAdhanNotification,
  getNotificationHealth,
  NotificationHealth,
  openNotificationSettings,
  openAlarmPermissionSettings,
  openBatteryOptimizationSettings,
  openPowerManagerSettings,
} from '../notifications/prayerNotifications';
import { AdhanPlayer } from '../lib/adhanPlayer';
import { getAodModule } from '../native/AodModule';

import {
  AppSettings,
  NotificationPrayerKey,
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
  ThemeModeKey,
  GoldThemeKey,
} from '../lib/settingsService';

import { getTranslation, formatDigits, toArabicDigits } from '../lib/i18n/translations';
import {
  markPrayerWidgetTimeZoneUnavailable,
  syncPrayerWidget,
} from '../widget/syncPrayerWidget';
import { getPrayerTimesForLocation } from '../lib/prayerService';
import { formatHijriUmmAlQura } from '../lib/hijri';
import { isValidIanaTimeZone, utcOffsetSecondsAt } from '../lib/timeZoneUtils';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const APP_VERSION = Constants.expoConfig?.version ?? appJson.expo?.version ?? '1.3.0';

// react-native-svg ne supporte pas xlink:href sur les dégradés : on recopie les stops
const ABOUT_ICON_XML = inlineGradientHrefs(WALASR_SVG_INLINED);
const ABOUT_LOGO_DARK_XML = inlineGradientHrefs(WALASR_LOGO_DARK_SVG);
const ABOUT_LOGO_LIGHT_XML = inlineGradientHrefs(WALASR_LOGO_PETROL_SVG);
const ABOUT_LOGO_AR_CREAM_XML = inlineGradientHrefs(WALASR_LOGO_AR_CREAM_SVG);
const ABOUT_LOGO_AR_PETROL_XML = inlineGradientHrefs(WALASR_LOGO_AR_PETROL_SVG);

// Textes et traductions officiels strictement issus du Saint Coran embarqué (assets/quran/surahs/)
const surah10Data = SURAH_LOADERS[10] ? SURAH_LOADERS[10]() : null;
const YUNUS_35_ARABIC: string =
  surah10Data?.arabic?.[34]
    ? `${surah10Data.arabic[34]} ﴿٣٥﴾`
    : 'قُلْ هَلْ مِن شُرَكَآئِكُم مَّن يَهْدِىٓ إِلَى ٱلْحَقِّ ۚ قُلِ ٱللَّهُ يَهْدِى لِلْحَقِّ ۗ أَفَمَن يَهْدِىٓ إِلَى ٱلْحَقِّ أَحَقُّ أَن يُتَّبَعَ أَمَّن لَّا يَهِدِّىٓ إِلَّآ أَن يُهْدَىٰ ۖ فَمَا لَكُمْ كَيْفَ تَحْكُمُونَ ﴿٣٥﴾';
const YUNUS_35_FR: string =
  surah10Data?.translation?.[34] ??
  "Dis: «Est-ce qu'il y a parmi vos associés un qui guide vers la vérité?» Dis: «C'est Allah qui guide vers la vérité. Celui qui guide vers la vérité est-il plus digne d'être suivi, ou bien celui qui ne se dirige qu'autant qu'il est lui-même dirigé? Qu'avez-vous donc? Comment jugez-vous ainsi?»";
const YUNUS_35_EN: string =
  surah10Data?.translationEn?.[34] ??
  'Say, "Are there of your \'partners\' any who guides to the truth?" Say, "Allah guides to the truth. So is He who guides to the truth more worthy to be followed or he who guides not unless he is guided? Then what is [wrong] with you - how do you judge?"';

const surah3Data = SURAH_LOADERS[3] ? SURAH_LOADERS[3]() : null;
const ALI_IMRAN_103_ARABIC: string =
  surah3Data?.arabic?.[102]
    ? `${surah3Data.arabic[102]} ﴿١٠٣﴾`
    : 'وَٱعْتَصِمُوا۟ بِحَبْلِ ٱللَّهِ جَمِيعًۭا وَلَا تَفَرَّقُوا۟ ۚ وَٱذْكُرُوا۟ نِعْمَتَ ٱللَّهِ عَلَيْكُمْ إِذْ كُنتُمْ أَعْدَآءًۭ فَأَلَّفَ بَيْنَ قُلُوبِكُمْ فَأَصْبَحْتُم بِنِعْمَتِهِۦٓ إِخْوَٰنًۭا وَكُنتُمْ عَلَىٰ شَفَا حُفْرَةٍۢ مِّنَ ٱلنَّارِ فَأَنقَذَكُم مِّنْهَا ۗ كَذَٰلِكَ يُبَيِّنُ ٱللَّهُ لَكُمْ ءَايَٰتِهِۦ لَعَلَّكُمْ تَهْتَدُونَ ﴿١٠٣﴾';
const ALI_IMRAN_103_FR: string =
  surah3Data?.translation?.[102] ??
  "Et cramponnez-vous tous ensemble au «Habl» (câble) d'Allah et ne soyez pas divisés; et rappelez-vous le bienfait d'Allah sur vous: lorsque vous étiez ennemis, c'est Lui qui réconcilia vos cœurs. Puis, par Son bienfait, vous êtes devenus frères. Et alors que vous étiez au bord d'un abîme de Feu, c'est Lui qui vous en a sauvés. Ainsi Allah vous montre Ses signes afin que vous soyez bien guidés.";
const ALI_IMRAN_103_EN: string =
  surah3Data?.translationEn?.[102] ??
  'And hold firmly to the rope of Allah all together and do not become divided. And remember the favor of Allah upon you - when you were enemies and He brought your hearts together and you became, by His favor, brothers. And you were on the edge of a pit of the Fire, and He saved you from it. Thus does Allah make clear to you His verses that you may be guided.';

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
import { EphemerisData } from '../lib/ephemeris';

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
  ephemeris?: EphemerisData | null;
  onOpenAod?: () => void;
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
}

type TabType = 'location' | 'prayer' | 'audio' | 'quran' | 'widgets' | 'theme' | 'about';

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
    locationManualLatPlaceholder: 'Ex. : 14.739001',
    locationManualLngPlaceholder: 'Ex. : -17.440221',
    locationManualAltPlaceholder: 'Ex. : 48',
    locationManualNamePlaceholder: 'Ex. : Mon observatoire',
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
    themeDisplayPrefsTitle: "Préférences d'affichage",
    temperatureUnitTitle: 'Unité de température',
    temperatureUnitHelp: "Ce choix s'applique à la météo, à l'AOD et aux widgets.",
    temperatureCelsius: 'Celsius (°C)',
    temperatureFahrenheit: 'Fahrenheit (°F)',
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
    audioFajrSub: "Avertissement de l'aube · Appel à la prière du matin",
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
    audioPreReminderTitle: 'Rappel avant la prière',
    audioPreReminderSub: "Recevez une notification discrète avant l'heure exacte pour vous préparer.",
    audioPreReminderOff: 'Désactivé',
    audioFajrSpecificTitle: 'Adhan du Fajr',
    audioFajrSpecificHelp: "Vous pouvez choisir une voix dédiée spécialement pour le Fajr, ou laisser la voix standard s'appliquer à toutes les prières.",
    audioFajrSpecificToggleTitle: 'Voix spécifique pour le Fajr',
    audioFajrSpecificToggleSub: "Personnaliser la voix de l'Adhan pour la prière de l'aube",
    audioFajrUsesStandard: 'Le Fajr utilise la même voix que les autres prières.',
    audioMuadhinTitle: "Voix de l'Adhan",
    audioDeviceTitle: 'Notification du téléphone',
    audioDeviceDefaultLabel: 'Sonnerie du téléphone (par défaut)',
    audioDeviceDefaultSub: 'Utilise la sonnerie de notification configurée sur votre appareil',
    audioBeepLabel: 'Sonnerie du téléphone',
    audioBeepSub: 'Sonnerie de notification du système',
    audioOpenDeviceSettingsTitle: "Ouvrir les sons de l'appareil",
    audioOpenDeviceSettingsSub: 'Gérer les tonalités et volumes de notifications dans les paramètres Android',
    audioCustomTitle: 'Audio personnalisé',
    audioCustomImported: 'Audio personnalisé importé',
    audioCustomReplace: 'Remplacer le fichier audio',
    audioCustomUpload: 'Téléverser un fichier audio',
    audioCustomSelected: 'Sélectionné',
    audioCustomChoose: 'Choisir pour toutes les prières',
    audioCustomChooseFajr: 'Choisir pour le Fajr',
    audioHealthTitle: 'État des notifications & Fiabilité',
    audioHealthSub: "Vérifiez les autorisations pour garantir que l'Adhan sonne à l'heure exacte",
    audioHealthNotifTitle: 'Notifications système',
    audioHealthNotifOk: 'Autorisées pour Wal-Asr',
    audioHealthNotifWarn: 'Bloquées dans Android',
    audioHealthAlarmTitle: 'Alarmes à la minute exacte',
    audioHealthAlarmOk: 'Autorisées (SCHEDULE_EXACT_ALARM)',
    audioHealthAlarmWarn: "Requises pour l'heure exacte",
    audioHealthBatteryTitle: 'Mode veille & batterie',
    audioHealthBatteryOk: 'Non restreint (Recommandé)',
    audioHealthBatteryWarn: "Optimisation active (peut bloquer l'Adhan)",
    audioHealthPowerTitle: "Démarrage automatique de l'app",
    audioHealthPowerSub: '',
    audioHealthActionFix: 'Régler',
    audioHealthActionOpen: 'Ouvrir',
    audioHealthRefresh: 'Actualiser',
    audioVolumeNotice: "Note : L'Adhan retentit au volume Alarme de votre appareil (pas au volume Média).",
    audioTestAdhanTitle: "Tester l'Adhan",
    audioTestFajrTitle: 'Tester le Fajr',
    audioTestStopTitle: "Arrêter l'Adhan",
    audioPlayBtn: 'Écouter',
    audioStopBtn: 'Arrêter',
    audioModeAdhan: 'Adhan',
    audioModeSystem: 'Sonnerie téléphone',
    audioChourouqSystemOnly: 'Sonnerie de notification du système',
    audioModifyVoice: 'Modifier',
    audioApplyToPrayer: 'Appliquer à cette prière',
    audioApplyToAllPrayers: 'Appliquer à toutes les prières',
    audioSelectVoiceTitle: "Voix de l'Adhan",
    audioCurrentVoice: 'Voix :',
    audioMiddleOfTheNightLabel: 'Milieu de la nuit',
    audioLastThirdLabel: 'Dernier 1/3 (Tahajjud)',
    audioReplaceVoice: 'Remplacer',
    audioRestoreVoice: "Rétablir l'original",
    audioDeleteVoice: 'Supprimer',
    audioReplacedBadge: 'Audio personnalisé :',
    audioConfirmDeleteTitle: 'Supprimer cet Adhan ?',
    audioConfirmDeleteMsg: 'Cet Adhan sera masqué du catalogue. Vous pourrez le restaurer à tout moment.',
    audioDeletedVoicesSection: 'Voix masquées du catalogue',
    audioRestoreAllBtn: 'Restaurer tout',
    audioRestoreItemBtn: 'Restaurer',
    audioCancelBtn: 'Annuler',
    audioDeleteBtn: 'Supprimer',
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
    locationManualLatPlaceholder: 'e.g. 14.739001',
    locationManualLngPlaceholder: 'e.g. -17.440221',
    locationManualAltPlaceholder: 'e.g. 48',
    locationManualNamePlaceholder: 'e.g. My Observatory',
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
    themeDisplayPrefsTitle: 'Display preferences',
    temperatureUnitTitle: 'Temperature unit',
    temperatureUnitHelp: 'This setting applies to weather, the AOD, and widgets.',
    temperatureCelsius: 'Celsius (°C)',
    temperatureFahrenheit: 'Fahrenheit (°F)',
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
    audioFajrSub: 'Dawn notification · Morning prayer call',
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
    audioPreReminderTitle: 'Pre-Prayer Reminder',
    audioPreReminderSub: 'Receive a discreet notification before prayer time to prepare.',
    audioPreReminderOff: 'Disabled',
    audioFajrSpecificTitle: 'Fajr Adhan',
    audioFajrSpecificHelp: 'You can choose a specific voice for Fajr, or let the standard voice apply to all prayers.',
    audioFajrSpecificToggleTitle: 'Specific Fajr Voice',
    audioFajrSpecificToggleSub: 'Customize the Adhan voice for the dawn prayer',
    audioFajrUsesStandard: 'Fajr uses the same voice as the other prayers.',
    audioMuadhinTitle: 'Adhan Voice',
    audioDeviceTitle: 'Phone Notification',
    audioDeviceDefaultLabel: 'Phone ringtone (Default)',
    audioDeviceDefaultSub: 'Uses the default notification ringtone configured on your device',
    audioBeepLabel: 'Phone ringtone',
    audioBeepSub: 'System notification tone',
    audioOpenDeviceSettingsTitle: 'Open Device Sounds',
    audioOpenDeviceSettingsSub: 'Manage notification tones and volume in Android settings',
    audioCustomTitle: 'Custom Audio',
    audioCustomImported: 'Imported custom audio',
    audioCustomReplace: 'Replace audio file',
    audioCustomUpload: 'Upload audio file',
    audioCustomSelected: 'Selected',
    audioCustomChoose: 'Choose for all prayers',
    audioCustomChooseFajr: 'Choose for Fajr',
    audioHealthTitle: 'Notification Health & Reliability',
    audioHealthSub: 'Verify permissions to guarantee that Adhan rings at the exact minute',
    audioHealthNotifTitle: 'System Notifications',
    audioHealthNotifOk: 'Allowed for Wal-Asr',
    audioHealthNotifWarn: 'Blocked in Android settings',
    audioHealthAlarmTitle: 'Exact minute alarms',
    audioHealthAlarmOk: 'Allowed (SCHEDULE_EXACT_ALARM)',
    audioHealthAlarmWarn: 'Required for exact prayer times',
    audioHealthBatteryTitle: 'Sleep mode & battery',
    audioHealthBatteryOk: 'Unrestricted (Recommended)',
    audioHealthBatteryWarn: 'Optimisation active (may delay adhan)',
    audioHealthPowerTitle: 'App auto-start',
    audioHealthPowerSub: '',
    audioHealthActionFix: 'Configure',
    audioHealthActionOpen: 'Open',
    audioHealthRefresh: 'Refresh',
    audioVolumeNotice: 'Note: Adhan plays at your device Alarm volume (not Media volume).',
    audioTestAdhanTitle: 'Test Adhan',
    audioTestFajrTitle: 'Test Fajr',
    audioTestStopTitle: 'Stop Adhan',
    audioPlayBtn: 'Play',
    audioStopBtn: 'Stop',
    audioModeAdhan: 'Adhan',
    audioModeSystem: 'Phone ringtone',
    audioChourouqSystemOnly: 'System notification tone',
    audioModifyVoice: 'Change',
    audioApplyToPrayer: 'Apply to this prayer',
    audioApplyToAllPrayers: 'Apply to all prayers',
    audioSelectVoiceTitle: 'Adhan Voice',
    audioCurrentVoice: 'Voice:',
    audioMiddleOfTheNightLabel: 'Midnight',
    audioLastThirdLabel: 'Last Third (Tahajjud)',
    audioReplaceVoice: 'Replace',
    audioRestoreVoice: 'Restore original',
    audioDeleteVoice: 'Remove',
    audioReplacedBadge: 'Custom audio:',
    audioConfirmDeleteTitle: 'Remove this Adhan?',
    audioConfirmDeleteMsg: 'This Adhan will be hidden from the catalog. You can restore it anytime below.',
    audioDeletedVoicesSection: 'Hidden catalog voices',
    audioRestoreAllBtn: 'Restore all',
    audioRestoreItemBtn: 'Restore',
    audioCancelBtn: 'Cancel',
    audioDeleteBtn: 'Remove',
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
    locationManualLatPlaceholder: 'مثال: 14.739001',
    locationManualLngPlaceholder: 'مثال: -17.440221',
    locationManualAltPlaceholder: 'مثال: 48',
    locationManualNamePlaceholder: 'مثال: مرصدي',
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
    themeDisplayPrefsTitle: 'تفضيلات العرض',
    temperatureUnitTitle: 'وحدة درجة الحرارة',
    temperatureUnitHelp: 'يُطبّق هذا الاختيار على الطقس وشاشة العرض الدائم والودجات.',
    temperatureCelsius: 'مئوية (°C)',
    temperatureFahrenheit: 'فهرنهايت (°F)',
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
    audioFajrSub: 'نداء الصباح المبارك · صلاة الفجر',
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
    audioPreReminderTitle: 'التذكير قبل وقت الصلاة',
    audioPreReminderSub: 'إشعار خفيف وهادئ قبل دخول الوقت للاستعداد والتطهر.',
    audioPreReminderOff: 'معطّل',
    audioFajrSpecificTitle: 'أذان الفجر',
    audioFajrSpecificHelp: 'يمكنك اختيار مؤذن مخصص لصلاة الفجر، أو اعتماد صوت الأذان العام لجميع الصلوات.',
    audioFajrSpecificToggleTitle: 'تخصيص مؤذن مستقل للفجر',
    audioFajrSpecificToggleSub: 'اختيار صوت أذان خاص بصلاة الفجر',
    audioFajrUsesStandard: 'صلاة الفجر تستخدم نفس صوت الأذان المعتمد لبقية الصلوات.',
    audioMuadhinTitle: 'صوت الأذان',
    audioDeviceTitle: 'نغمة الهاتف',
    audioDeviceDefaultLabel: 'نغمة إشعار الجهاز الافتراضية',
    audioDeviceDefaultSub: 'استخدام صوت الإشعار الافتراضي المضبوط في هاتفك',
    audioBeepLabel: 'نغمة الجهاز',
    audioBeepSub: 'نغمة إشعار النظام',
    audioOpenDeviceSettingsTitle: 'فتح إعدادات أصوات الجهاز',
    audioOpenDeviceSettingsSub: 'إدارة نغمات ومستويات صوت الإشعارات في إعدادات أندرويد',
    audioCustomTitle: 'صوت مخصص',
    audioCustomImported: 'تم استيراد الصوت المخصص بنجاح',
    audioCustomReplace: 'استبدال الملف الصوتي',
    audioCustomUpload: 'تحميل ملف صوتي',
    audioCustomSelected: 'مُفعّل',
    audioCustomChoose: 'اختيار لكافة الصلوات',
    audioCustomChooseFajr: 'اختيار لصلاة الفجر',
    audioHealthTitle: 'حالة الإشعارات ودقة التنبيه',
    audioHealthSub: 'تحقق من الأذونات لضمان رفع الأذان في وقته الدقيق حتى في وضع السكون',
    audioHealthNotifTitle: 'إشعارات النظام',
    audioHealthNotifOk: 'مسموحة لتطبيق وَالْعَصْرِ',
    audioHealthNotifWarn: 'محظورة في إعدادات النظام',
    audioHealthAlarmTitle: 'المنبهات الدقيقة',
    audioHealthAlarmOk: 'مفعلة (SCHEDULE_EXACT_ALARM)',
    audioHealthAlarmWarn: 'مطلوبة للأذان في الوقت بالدقيقة',
    audioHealthBatteryTitle: 'تحسين البطارية والسكون',
    audioHealthBatteryOk: 'بلا قيود (موصى به لضمان الأذان)',
    audioHealthBatteryWarn: 'تحسين البطارية نشط (قد يمنع الأذان)',
    audioHealthPowerTitle: 'التشغيل التلقائي للتطبيق',
    audioHealthPowerSub: '',
    audioHealthActionFix: 'ضبط',
    audioHealthActionOpen: 'فتح',
    audioHealthRefresh: 'تحديث',
    audioVolumeNotice: 'ملاحظة: يُرفع صوت الأذان بمستوى صوت المنبه (وليس صوت الوسائط).',
    audioTestAdhanTitle: 'تجربة الأذان',
    audioTestFajrTitle: 'تجربة أذان الفجر',
    audioTestStopTitle: 'إيقاف تجربة الأذان',
    audioPlayBtn: 'استماع',
    audioStopBtn: 'إيقاف',
    audioModeAdhan: 'أذان',
    audioModeSystem: 'نغمة الهاتف',
    audioChourouqSystemOnly: 'نغمة إشعار النظام',
    audioModifyVoice: 'تعديل',
    audioApplyToPrayer: 'تطبيق على هذه الصلاة',
    audioApplyToAllPrayers: 'تطبيق على جميع الصلوات',
    audioSelectVoiceTitle: 'صوت الأذان',
    audioCurrentVoice: 'المؤذن:',
    audioMiddleOfTheNightLabel: 'منتصف الليل',
    audioLastThirdLabel: 'ثلث الليل الأخير (التهجد)',
    audioReplaceVoice: 'استبدال',
    audioRestoreVoice: 'استعادة الأصلي',
    audioDeleteVoice: 'حذف',
    audioReplacedBadge: 'صوت مخصص:',
    audioConfirmDeleteTitle: 'حذف هذا الأذان؟',
    audioConfirmDeleteMsg: 'سيتم إخفاء هذا الأذان من القائمة. يمكنك استعادته في أي وقت من الأسفل.',
    audioDeletedVoicesSection: 'الأصوات المخفية من القائمة',
    audioRestoreAllBtn: 'استعادة الكل',
    audioRestoreItemBtn: 'استعادة',
    audioCancelBtn: 'إلغاء',
    audioDeleteBtn: 'حذف',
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

const STANDARD_VOICES_I18N: Record<string, Record<string, { label: string; sub: string }>> = {
  ar: {
    makkah: { label: 'أذان مكة المكرمة (المسجد الحرام)', sub: 'صوت جليل ومهيب من الحرم المكي الشريف' },
    abdul_basit: { label: 'أذان الشيخ عبد الباسط عبد الصمد', sub: 'تلاوة وأداء تراثي مصري عريق' },
    short_takbeer: { label: 'تكبيرات مختصرة (الله أكبر ٢x)', sub: 'تنبيه هادئ وسريع ومختصر' },
    abdul_ghaffar: { label: 'الشيخ عبد الغفار', sub: 'نبرة وقورة وأداء كلاسيكي هادئ' },
    abdul_hakam: { label: 'الشيخ محمود عبد الحكم', sub: 'من أصوات العصر الذهبي للقرآن بمصر' },
    al_hussaini: { label: 'الشيخ الحسيني', sub: 'صوت رخيم وأداء متقن' },
    bakir_bash: { label: 'الشيخ باكير باش', sub: 'مقام عثماني أصيل بنغم شجي' },
    hafez: { label: 'الشيخ مصطفى حافظ', sub: 'أداء عذب خاشع' },
    naghshbandi: { label: 'الشيخ سيد النقشبندي', sub: 'ابتهال وتكبير بصفاء صوتي فريد' },
    saber: { label: 'الشيخ صابر', sub: 'أداء معبر ونقي' },
    islam_sobhi: { label: 'الشيخ إسلام صبحي', sub: 'صوت خاشع شجي ومؤثر' },
    nasser_qatami: { label: 'الشيخ ناصر القطامي', sub: 'صوت جهوري خاشع ومهيب' },
    alafasy_duaa: { label: 'الشيخ مشاري العفاسي (مع الدعاء)', sub: 'الأذان كاملاً مع دعاء ما بعد الأذان' },
    majid_hamthany: { label: 'الشيخ ماجد الهمذاني', sub: 'نغم حجازي أصيل وهادئ' },
    ghazi_asaadoun: { label: 'الشيخ غازي السعدون', sub: 'نبرة وقورة وأداء كلاسيكي' },
    takbeer_ali_mulla: { label: 'تكبيرات العيد (الشيخ علي ملا)', sub: 'تكبيرات العيد المهيبة من الحرم المكي الشريف' },
    algerie: { label: 'أذان الجزائر', sub: 'نغم مغاربي أصيل وتراثي' },
    kuwait_0: { label: 'أذان الكويت', sub: 'أداء كويتي ندي ومؤثر' },
    umm_al_quwain: { label: 'أذان أم القيوين (الإمارات)', sub: 'نداء خاشع وهادئ من دولة الإمارات' },

    // Adhans spécifiques au Fajr
    fajr_makkah: { label: 'أذان فجر مكة المكرمة (المسجد الحرام)', sub: 'الصلاة خير من النوم من رحاب الحرم المكي الشريف' },
    fajr_madinah: { label: 'أذان فجر المدينة المنورة (المسجد النبوي)', sub: 'سكينة فجرية من رحاب الروضة الشريفة' },
    fajr_madina: { label: 'أذان فجر المدينة المنورة (المسجد النبوي)', sub: 'سكينة فجرية من رحاب الروضة الشريفة' },
    fajr_mansoor_zahrani: { label: 'أذان فجر الشيخ منصور الزهراني', sub: 'نداء الفجر الخاشع (الصلاة خير من النوم)' },
    fajr_malek_hamd: { label: 'أذان فجر الشيخ مالك شيبة الحمد', sub: 'أذان الفجر بنبرة هادئة ومباركة' },
    fajr_ahmed_darar: { label: 'أذان فجر أحمد عبد الرحمن ضرار', sub: 'أذان فجر ندي بمقام سوداني خاشع' },
  },
  en: {
    makkah: { label: 'Adhan of Makkah (Al-Masjid Al-Haram)', sub: 'Majestic voice from the Grand Mosque' },
    abdul_basit: { label: 'Sheikh Abdul Basit Abdus Samad', sub: 'Classic heritage recording from Egypt' },
    short_takbeer: { label: 'Short Takbeer (Allahu Akbar 2x)', sub: 'Brief and subtle notification' },
    abdul_ghaffar: { label: 'Sheikh Abdul Ghaffar', sub: 'Calm and classical cadence' },
    abdul_hakam: { label: 'Sheikh Mahmoud Abdul Hakam', sub: 'Warm golden age Egyptian broadcast' },
    al_hussaini: { label: 'Sheikh Al-Hussaini', sub: 'Resonant and solemn tone' },
    bakir_bash: { label: 'Sheikh Bakir Bash', sub: 'Traditional Ottoman makam' },
    hafez: { label: 'Sheikh Mustafa Hafez', sub: 'Melodic and heartfelt call' },
    naghshbandi: { label: 'Sayed Al-Naghshbandi', sub: 'Iconic spiritual resonance' },
    saber: { label: 'Sheikh Saber', sub: 'Vibrant and expressive call' },
    islam_sobhi: { label: 'Sheikh Islam Sobhi', sub: 'Contemporary, deeply emotional voice' },
    nasser_qatami: { label: 'Sheikh Nasser Al-Qatami', sub: 'Powerful and solemn tone from Riyadh' },
    alafasy_duaa: { label: 'Mishary Alafasy (with Post-Adhan Duaa)', sub: 'Full adhan followed by the prophetic duaa' },
    majid_hamthany: { label: 'Sheikh Majid Al-Hamthany', sub: 'Traditional Hijazi/Yemeni tone' },
    ghazi_asaadoun: { label: 'Sheikh Ghazi Asaadoun', sub: 'Poised voice with classic cadence' },
    takbeer_ali_mulla: { label: 'Eid Takbeerat (Sheikh Ali Mulla)', sub: 'Solemn Makkah Eid takbeers by Sheikh Ali Mulla' },
    algerie: { label: 'Algeria Adhan', sub: 'Authentic North African Maghrebi call' },
    kuwait_0: { label: 'Kuwait Adhan', sub: 'Melodic and heartfelt Kuwaiti call' },
    umm_al_quwain: { label: 'Umm Al-Quwain (UAE)', sub: 'Peaceful and spiritual call from the Emirates' },

    // Specific Fajr adhans
    fajr_makkah: { label: 'Fajr · Makkah (Al-Masjid Al-Haram)', sub: 'Dawn call with "As-Salatu Khayrun Minan-Nawm"' },
    fajr_madinah: { label: 'Fajr · Madinah (Masjid An-Nabawi)', sub: 'Serene dawn call from the Prophet’s Mosque' },
    fajr_madina: { label: 'Fajr · Madinah (Masjid An-Nabawi)', sub: 'Serene dawn call from the Prophet’s Mosque' },
    fajr_mansoor_zahrani: { label: 'Fajr · Mansoor Az-Zahrani', sub: 'Solemn dawn call with "As-Salatu Khayrun Minan-Nawm"' },
    fajr_malek_hamd: { label: 'Fajr · Malek Chibat Al-Hamd', sub: 'Serene and gentle dawn call' },
    fajr_ahmed_darar: { label: 'Fajr · Ahmed AbduRahman Darar', sub: 'Deeply moving Sudanese dawn melody' },
  },
  fr: {
    makkah: { label: 'Adhan de La Mecque (Al-Masjid Al-Haram)', sub: 'Voix majestueuse du Muadhin de La Mecque' },
    abdul_basit: { label: 'Cheikh Abdul Basit Abdus Samad', sub: "Makam traditionnel d'Égypte" },
    short_takbeer: { label: 'Takbeer Court (Allahu Akbar 2x)', sub: 'Annonce brève et discrète' },
    abdul_ghaffar: { label: 'Cheikh Abdul Ghaffar', sub: 'Tonalité classique et posée' },
    abdul_hakam: { label: 'Cheikh Mahmoud Abdul Hakam', sub: "Voix chaleureuse de l'âge d'or égyptien" },
    al_hussaini: { label: 'Cheikh Al-Hussaini', sub: 'Clarté et résonance solennelle' },
    bakir_bash: { label: 'Cheikh Bakir Bash', sub: 'Récitation ottomane traditionnelle' },
    hafez: { label: 'Cheikh Mustafa Hafez', sub: 'Mélodie douce et émouvante' },
    naghshbandi: { label: 'Sayed Al-Naghshbandi', sub: 'Pureté vocale et invocation céleste' },
    saber: { label: 'Cheikh Saber', sub: 'Tonalité pure et vibrante' },
    islam_sobhi: { label: 'Cheikh Islam Sobhi', sub: 'Voix contemporaine, douce et émouvante' },
    nasser_qatami: { label: 'Cheikh Nasser Al-Qatami', sub: 'Tonalité puissante et solennelle de Riyad' },
    alafasy_duaa: { label: 'Mishary Alafasy (avec Invocation)', sub: 'Adhan complet suivi du Duaa de l’Adhan' },
    majid_hamthany: { label: 'Cheikh Majid Al-Hamthany', sub: 'Makam traditionnel yéménite/hijazi' },
    ghazi_asaadoun: { label: 'Cheikh Ghazi Asaadoun', sub: 'Voix posée et cadence classique' },
    takbeer_ali_mulla: { label: 'Takbeerat Al-Eid (Ali Mulla)', sub: 'Takbeers solennels de La Mecque (Cheikh Ali Mulla)' },
    algerie: { label: 'Adhan d\'Algérie', sub: 'Appel au makam maghrébin traditionnel' },
    kuwait_0: { label: 'Adhan du Koweït', sub: 'Makam koweïtien mélodieux' },
    umm_al_quwain: { label: 'Umm Al-Quwain (Émirats)', sub: 'Appel apaisant et spirituel des Émirats' },

    // Adhans spécifiques au Fajr
    fajr_makkah: { label: 'Fajr · La Mecque (Al-Masjid Al-Haram)', sub: 'Appel de l’Aube avec « As-Salatu Khayrun Minan-Nawm »' },
    fajr_madinah: { label: 'Fajr · Médine (Masjid An-Nabawi)', sub: 'Douceur et sérénité de Médine l’Illuminée à l’Aube' },
    fajr_madina: { label: 'Fajr · Médine (Masjid An-Nabawi)', sub: 'Douceur et sérénité de Médine l’Illuminée à l’Aube' },
    fajr_mansoor_zahrani: { label: 'Fajr · Mansoor Az-Zahrani', sub: 'Appel solennel de l’Aube avec « As-Salatu Khayrun Minan-Nawm »' },
    fajr_malek_hamd: { label: 'Fajr · Malek Chibat Al-Hamd', sub: 'Appel doux et apaisant de l’Aube' },
    fajr_ahmed_darar: { label: 'Fajr · Ahmed Darar', sub: 'Mélodie soudanaise / nubienne émouvante de l’Aube' },
  },
};

const PRAYER_NAMES_MAP: Record<string, Record<string, string>> = {
  fr: {
    fajr: 'Fajr',
    sunrise: 'Chourouq',
    dhuhr: 'Dhouhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Icha',
    middleOfTheNight: 'Milieu de la nuit',
    lastThirdOfTheNight: 'Dernier 1/3 (Tahajjud)',
  },
  en: {
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
    middleOfTheNight: 'Midnight',
    lastThirdOfTheNight: 'Last Third (Tahajjud)',
  },
  ar: {
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
    middleOfTheNight: 'منتصف الليل',
    lastThirdOfTheNight: 'ثلث الليل الأخير (التهجد)',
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
  ephemeris = null,
  onOpenAod,
  onOpenQuranToAyah,
}) => {
  const { theme: colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const scrollBottomPadding = useMemo(() => Math.max(insets.bottom, 24) + 106, [insets.bottom]);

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
  const mainBodyScrollRef = React.useRef<ScrollView>(null);
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const [shouldRender, setShouldRender] = useState(visible);

  const SETTINGS_TABS = useMemo<Array<{ key: TabType; icon: keyof typeof Ionicons.glyphMap; label: string }>>(() => [
    { key: 'location', icon: 'location-outline', label: t.settingsTabLocation },
    { key: 'prayer', icon: 'time-outline', label: t.settingsTabPrayers },
    { key: 'audio', icon: 'notifications-outline', label: t.settingsTabAudio },
    { key: 'quran', icon: 'book-outline', label: t.settingsTabQuran },
    { key: 'widgets', icon: 'grid-outline', label: t.settingsTabWidgets },
    { key: 'theme', icon: 'color-palette-outline', label: t.settingsTabTheme },
    { key: 'about', icon: 'information-circle-outline', label: t.settingsTabAbout },
  ], [t]);

  // Positions/largeurs réelles des pastilles (mesurées via onLayout) et largeur visible
  // de la barre : permet de centrer précisément l'onglet actif (les pastilles n'ont pas
  // toutes la même largeur, une valeur fixe le collait au bord et le coupait).
  const tabLayoutsRef = React.useRef<Record<number, { x: number; width: number }>>({});
  const tabsViewportWidthRef = React.useRef(0);

  const handleTabPress = (tabKey: TabType, index: number) => {
    setActiveTab(tabKey);
    mainBodyScrollRef.current?.scrollTo({ y: 0, animated: false });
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
  const [playingPrayerKey, setPlayingPrayerKey] = useState<string | null>(null);
  const [isTestingAdhan, setIsTestingAdhan] = useState(false);
  const [isTestingFajr, setIsTestingFajr] = useState(false);
  const [voicePickerPrayer, setVoicePickerPrayer] = useState<NotificationPrayerKey | null>(null);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [health, setHealth] = useState<NotificationHealth | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const quranAudio = useQuranAudio();
  const [asrShareModalVisible, setAsrShareModalVisible] = useState(false);
  const isSurahAsrCurrent = quranAudio.surahNumber === 103;
  const isSurahAsrPlaying = isSurahAsrCurrent && quranAudio.isPlaying;
  const isSurahAsrLoading = isSurahAsrCurrent && quranAudio.isLoading;

  const handleSurahAsrPlayToggle = () => {
    if (isSurahAsrPlaying) {
      quranAudio.stopQuranAudio();
    } else {
      quranAudio.playAyah(103, 1);
    }
  };

  const [aliImranShareModalVisible, setAliImranShareModalVisible] = useState(false);
  const isAliImranCurrent = quranAudio.surahNumber === 3 && quranAudio.ayahNumber === 103;
  const isAliImranPlaying = isAliImranCurrent && quranAudio.isPlaying;
  const isAliImranLoading = isAliImranCurrent && quranAudio.isLoading;

  const handleAliImranPlayToggle = () => {
    if (isAliImranPlaying) {
      quranAudio.stopQuranAudio();
    } else {
      quranAudio.togglePlaySingleAyah(3, 103);
    }
  };

  const [yunusShareModalVisible, setYunusShareModalVisible] = useState(false);
  const isYunusCurrent = quranAudio.surahNumber === 10 && quranAudio.ayahNumber === 35;
  const isYunusPlaying = isYunusCurrent && quranAudio.isPlaying;
  const isYunusLoading = isYunusCurrent && quranAudio.isLoading;

  const handleYunusPlayToggle = () => {
    if (isYunusPlaying) {
      quranAudio.stopQuranAudio();
    } else {
      quranAudio.togglePlaySingleAyah(10, 35);
    }
  };

  const [isVocationExpanded, setIsVocationExpanded] = useState(false);
  const [isEnginesExpanded, setIsEnginesExpanded] = useState(false);

  const toggleVocationExpand = () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setIsVocationExpanded((prev) => !prev);
  };

  const toggleEnginesExpand = () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setIsEnginesExpanded((prev) => !prev);
  };

  const syncWidgetsWithSettings = React.useCallback(async (newSettings: AppSettings) => {
    try {
      const now = new Date();
      const lat = newSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.latitude : newSettings.selectedCity.latitude;
      const lon = newSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.longitude : newSettings.selectedCity.longitude;
      const weatherMatchesLocation =
        !!weather &&
        !weather.isSimulated &&
        Math.abs((weather.lat ?? Number.POSITIVE_INFINITY) - lat) < 0.01 &&
        Math.abs((weather.lon ?? Number.POSITIVE_INFINITY) - lon) < 0.01;
      const targetTimeZone = newSettings.locationMode === 'city' || !gpsDetails
        ? newSettings.selectedCity.timezone
        : weatherMatchesLocation
          ? weather?.timezone
          : undefined;
      if (!isValidIanaTimeZone(targetTimeZone)) {
        console.warn('[SettingsModal] Skipping widget sync until the location time zone is confirmed.');
        await markPrayerWidgetTimeZoneUnavailable(lang);
        return;
      }
      const targetOffsetSeconds = utcOffsetSecondsAt(
        targetTimeZone,
        now.getTime(),
        weatherMatchesLocation ? weather?.utcOffsetSeconds ?? 0 : 0
      );
      const prayer = getPrayerTimesForLocation(
        lat,
        lon,
        now,
        newSettings.calculationMethod,
        newSettings.madhab,
        newSettings.offsets,
        newSettings.highLatitudeRule,
        newSettings.polarCircleResolution,
        targetOffsetSeconds / 60,
        { language: lang, jumuahOnFriday: true },
        targetTimeZone
      );
      const hijri = formatHijriUmmAlQura(now, lang, newSettings.hijriAdjustment, targetTimeZone, targetOffsetSeconds);
      const cityName = newSettings.locationMode === 'gps' && gpsDetails
        ? (gpsDetails.cityName || gpsDetails.formattedAddress || 'Position actuelle')
        : getCityDisplayName(newSettings.selectedCity, lang);

      await syncPrayerWidget({
        prayer,
        cityName,
        hijri,
        language: lang,
        widgetSettings: newSettings.widgetSettings,
        latitude: lat,
        longitude: lon,
        timeZone: targetTimeZone,
        utcOffsetSeconds: targetOffsetSeconds,
        weather,
        ephemeris,
        goldTheme: newSettings.goldTheme,
        homeBanner: newSettings.homeBanner,
      });
    } catch (e) {
      console.warn('Auto widget sync error:', e);
    }
  }, [gpsDetails, lang, weather, ephemeris]);

  // Profil automatique des prières basé sur le lieu actuel
  const autoProfile = useMemo(() => {
    if (localSettings.locationMode === 'gps' && gpsDetails) {
      return getAutomatedPrayerProfile(gpsDetails.country, undefined, gpsDetails.latitude, gpsDetails.longitude);
    }
    return getAutomatedPrayerProfile(localSettings.selectedCity.country, undefined, localSettings.selectedCity.latitude, localSettings.selectedCity.longitude);
  }, [localSettings.locationMode, localSettings.selectedCity, gpsDetails]);

  // Only reset active tab and scroll to top when the modal transitions from closed to open
  const prevVisibleRef = React.useRef(visible);
  React.useEffect(() => {
    if (!prevVisibleRef.current && visible) {
      setActiveTab('location');
      setTimeout(() => {
        tabsScrollRef.current?.scrollTo({ x: 0, animated: false });
        mainBodyScrollRef.current?.scrollTo({ y: 0, animated: false });
      }, 60);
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
      setPlayingPrayerKey(null);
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

  // Audio progress and scrubber state
  const [audioProgress, setAudioProgress] = React.useState<AudioProgressState>({
    playingKey: null,
    isPlaying: false,
    positionSec: 0,
    durationSec: 0,
  });

  // Listen to audio player state and position changes
  React.useEffect(() => {
    const unsub = subscribeAudioProgress((progress) => {
      setAudioProgress(progress);
      setCurrentlyPlayingKey(progress.playingKey);
      if (!progress.playingKey) {
        setPlayingPrayerKey(null);
      }
    });
    return () => unsub();
  }, []);

  const handleTogglePrayerPreview = async (
    prayerKey: string,
    soundKey: string,
    customUri?: string
  ) => {
    const isThisPrayerCurrentlyPlaying =
      currentlyPlayingKey !== null &&
      (playingPrayerKey === prayerKey || currentlyPlayingKey === soundKey);

    if (isThisPrayerCurrentlyPlaying) {
      setPlayingPrayerKey(null);
      await stopAudioPreview();
      return;
    }

    setPlayingPrayerKey(prayerKey);
    await toggleAudioPreview(soundKey, customUri);
    setPlayingPrayerKey(prayerKey);
  };

  const checkHealth = useCallback(async () => {
    try {
      setIsCheckingHealth(true);
      const h = await getNotificationHealth();
      setHealth(h);
    } catch (e) {
      console.warn('Error fetching notification health:', e);
    } finally {
      setIsCheckingHealth(false);
    }
  }, []);

  React.useEffect(() => {
    if (visible && activeTab === 'audio') {
      checkHealth();
    }
  }, [visible, activeTab, checkHealth]);

  React.useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && visible && activeTab === 'audio') {
        checkHealth();
      }
    });
    return () => sub.remove();
  }, [visible, activeTab, checkHealth]);

  // Auto-reset test buttons when audio playback ends
  React.useEffect(() => {
    if (!isTestingAdhan && !isTestingFajr) return;
    const interval = setInterval(async () => {
      try {
        const playing = await AdhanPlayer.isPlaying();
        if (!playing) {
          setIsTestingAdhan(false);
          setIsTestingFajr(false);
        }
      } catch {
        setIsTestingAdhan(false);
        setIsTestingFajr(false);
      }
    }, 800);
    return () => clearInterval(interval);
  }, [isTestingAdhan, isTestingFajr]);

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

  const handleSelectGoldTheme = (goldTheme: GoldThemeKey) => {
    const updated: AppSettings = {
      ...localSettings,
      goldTheme,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  const handleSelectThemeCombination = (mode: ThemeModeKey, goldTheme: GoldThemeKey) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch { }
    const updated: AppSettings = {
      ...localSettings,
      themeMode: mode,
      goldTheme,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  // Switch exclusif entre les modes clairs (Bleu Pétrole -> Bordeaux Impérial -> Café Précieux)
  const cycleLightTheme = () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch { }
    let nextGoldTheme: GoldThemeKey = 'gold_24k';

    if (localSettings.goldTheme === 'gold_24k' || localSettings.goldTheme === 'celeste') {
      nextGoldTheme = 'bordeaux';
    } else if (localSettings.goldTheme === 'bordeaux') {
      nextGoldTheme = 'cafe';
    } else {
      nextGoldTheme = 'gold_24k';
    }

    const updated: AppSettings = {
      ...localSettings,
      themeMode: isDark ? 'light' : localSettings.themeMode,
      goldTheme: nextGoldTheme,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  // Switch circulaire entre les modes de thème (Automatique système -> Clair -> Sombre)
  const cycleThemeMode = () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch { }
    const nextMode: ThemeModeKey =
      localSettings.themeMode === 'auto'
        ? 'light'
        : localSettings.themeMode === 'light'
        ? 'dark'
        : 'auto';
    const updated: AppSettings = {
      ...localSettings,
      themeMode: nextMode,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  const handleSelectHomeBanner = (homeBanner: HomeBannerKey) => {
    const updated: AppSettings = {
      ...localSettings,
      homeBanner,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  const handleSelectLanguage = (lang: AppSettings['language']) => {
    const defaultQuranLang: QuranTranslationLang = lang === 'ar' ? 'ar_only' : lang === 'en' ? 'en' : 'fr';
    const updated: AppSettings = {
      ...localSettings,
      language: lang,
      quranSettings: {
        ...localSettings.quranSettings,
        translationLang: defaultQuranLang,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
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
    syncWidgetsWithSettings(updated);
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
    syncWidgetsWithSettings(updated);
    onRequestGpsLocation();
  };

  const handleSelectMethod = (key: CalculationMethodKey) => {
    const updated: AppSettings = {
      ...localSettings,
      calculationMethod: key,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  const handleSelectMadhab = (madhab: MadhabKey) => {
    const updated: AppSettings = {
      ...localSettings,
      madhab,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  const handleSelectHighLat = (rule: HighLatitudeRuleKey) => {
    const updated: AppSettings = {
      ...localSettings,
      highLatitudeRule: rule,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
  };

  const handleSelectPolar = (res: PolarCircleResolutionKey) => {
    const updated: AppSettings = {
      ...localSettings,
      polarCircleResolution: res,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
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
    syncWidgetsWithSettings(updated);
  };

  const selectHijriAdjustment = (adj: number) => {
    const updated: AppSettings = {
      ...localSettings,
      hijriAdjustment: adj,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    syncWidgetsWithSettings(updated);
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

  const setPrayerAudioMode = (
    prayerKey: NotificationPrayerKey,
    mode: 'adhan' | 'system'
  ) => {
    stopAudioPreview();
    setPlayingPrayerKey(null);
    const currentSounds = { ...(localSettings.adhanAudio.prayerSounds || {}) };
    if (mode === 'system') {
      currentSounds[prayerKey] = 'system_default';
    } else {
      const prev = currentSounds[prayerKey];
      currentSounds[prayerKey] =
        prev && prev !== 'system_default'
          ? prev
          : prayerKey === 'fajr'
            ? localSettings.adhanAudio.fajrSoundType || 'fajr_makkah'
            : localSettings.adhanAudio.soundType || 'makkah';
    }
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        prayerSounds: currentSounds,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const setPrayerVoice = (
    prayerKey: NotificationPrayerKey,
    soundKey: string,
    applyToAll: boolean = false
  ) => {
    const currentSounds = { ...(localSettings.adhanAudio.prayerSounds || {}) };
    if (applyToAll) {
      (['dhuhr', 'asr', 'maghrib', 'isha', 'lastThirdOfTheNight'] as const).forEach((pk) => {
        currentSounds[pk] = soundKey;
      });
    } else {
      currentSounds[prayerKey] = soundKey;
    }
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        soundType: applyToAll ? soundKey : localSettings.adhanAudio.soundType,
        prayerSounds: currentSounds,
        ...(prayerKey === 'fajr' ? { fajrSoundType: soundKey } : {}),
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const getVoiceDisplayName = (soundKey: string): string => {
    if (soundKey === 'custom' && localSettings.adhanAudio.customAudio) {
      return localSettings.adhanAudio.customAudio.name;
    }
    const replaced = localSettings.adhanAudio.replacedVoices?.[soundKey];
    if (replaced) {
      return replaced.name;
    }
    const stdInfo = STANDARD_VOICES_I18N[lang]?.[soundKey] || STANDARD_VOICES_I18N['fr'][soundKey];
    if (stdInfo) return stdInfo.label;
    const catalogItem = SOUND_CATALOG.find((s) => s.key === soundKey);
    return catalogItem ? catalogItem.label : soundKey;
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
        // Copy out of the cache directory (purgeable by Android) into private storage.
        const persistedUri = await AdhanPlayer.persistCustomAudio(file.uri, 'custom');
        const updated: AppSettings = {
          ...localSettings,
          adhanAudio: {
            ...localSettings.adhanAudio,
            soundType: 'custom',
            customAudio: {
              uri: persistedUri,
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

  const handleReplaceCatalogVoice = async (voiceKey: string) => {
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
        const persistedUri = await AdhanPlayer.persistCustomAudio(file.uri, voiceKey);
        const currentReplaced = { ...(localSettings.adhanAudio.replacedVoices || {}) };
        currentReplaced[voiceKey] = {
          uri: persistedUri,
          name: file.name || `${voiceKey}.mp3`,
          dateAdded: Date.now(),
        };

        const updated: AppSettings = {
          ...localSettings,
          adhanAudio: {
            ...localSettings.adhanAudio,
            replacedVoices: currentReplaced,
          },
        };
        setLocalSettings(updated);
        onSaveSettings(updated);

        // If currently previewing this sound, switch preview to newly imported audio
        if (currentlyPlayingKey === voiceKey) {
          stopAudioPreview();
          toggleAudioPreview(voiceKey, persistedUri);
        }
      }
    } catch (err) {
      console.warn('Erreur remplacement audio catalogue:', err);
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleRestoreOriginalVoice = (voiceKey: string) => {
    const currentReplaced = { ...(localSettings.adhanAudio.replacedVoices || {}) };
    delete currentReplaced[voiceKey];

    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        replacedVoices: currentReplaced,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);

    if (currentlyPlayingKey === voiceKey) {
      stopAudioPreview();
    }
  };

  const handleDeleteCatalogVoice = (voiceKey: string, voiceLabel: string) => {
    Alert.alert(
      i18n.audioConfirmDeleteTitle,
      `${voiceLabel}\n\n${i18n.audioConfirmDeleteMsg}`,
      [
        { text: i18n.audioCancelBtn, style: 'cancel' },
        {
          text: i18n.audioDeleteBtn,
          style: 'destructive',
          onPress: () => {
            const currentDeleted = Array.from(
              new Set([...(localSettings.adhanAudio.deletedVoices || []), voiceKey])
            );
            const currentReplaced = { ...(localSettings.adhanAudio.replacedVoices || {}) };
            delete currentReplaced[voiceKey];

            const isFajrPicker = voicePickerPrayer === 'fajr';
            const defaultVoice = isFajrPicker ? 'fajr_makkah' : 'makkah';
            const updatedPrayerSounds = { ...(localSettings.adhanAudio.prayerSounds || {}) };
            if (voicePickerPrayer && updatedPrayerSounds[voicePickerPrayer] === voiceKey) {
              updatedPrayerSounds[voicePickerPrayer] = defaultVoice;
            }

            const updated: AppSettings = {
              ...localSettings,
              adhanAudio: {
                ...localSettings.adhanAudio,
                deletedVoices: currentDeleted,
                replacedVoices: currentReplaced,
                prayerSounds: updatedPrayerSounds,
                soundType: localSettings.adhanAudio.soundType === voiceKey ? 'makkah' : localSettings.adhanAudio.soundType,
                fajrSoundType: localSettings.adhanAudio.fajrSoundType === voiceKey ? 'fajr_makkah' : localSettings.adhanAudio.fajrSoundType,
              },
            };

            if (currentlyPlayingKey === voiceKey) {
              stopAudioPreview();
            }

            setLocalSettings(updated);
            onSaveSettings(updated);
          },
        },
      ]
    );
  };

  const handleRestoreDeletedVoice = (voiceKey: string) => {
    const currentDeleted = (localSettings.adhanAudio.deletedVoices || []).filter((k) => k !== voiceKey);
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        deletedVoices: currentDeleted,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleRestoreAllDeletedVoices = () => {
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        deletedVoices: [],
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const setPreReminderMinutes = (minutes: number) => {
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        preReminderMinutes: minutes,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleRemoveCustomAudio = () => {
    stopAudioPreview();
    setPlayingPrayerKey(null);
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        soundType: localSettings.adhanAudio.soundType === 'custom' ? 'makkah' : localSettings.adhanAudio.soundType,
        fajrSoundType: localSettings.adhanAudio.fajrSoundType === 'custom' ? 'fajr_makkah' : localSettings.adhanAudio.fajrSoundType,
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

          {/* Bouton sobre circulaire sélecteur de mode (Automatique / Clair / Sombre) */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={cycleThemeMode}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={
              localSettings.themeMode === 'auto'
                ? (lang === 'ar' ? 'الوضع التلقائي (حسب الهاتف)' : lang === 'en' ? 'Auto mode (system)' : 'Mode automatique (système)')
                : localSettings.themeMode === 'light'
                ? (lang === 'ar' ? 'الوضع النهاري' : lang === 'en' ? 'Light mode' : 'Mode clair')
                : (lang === 'ar' ? 'الوضع الليلي' : lang === 'en' ? 'Dark mode' : 'Mode sombre')
            }
            style={[
              styles.themeCycleBtn,
              {
                backgroundColor: isDark ? '#0F4D44' : '#00798E',
                borderColor: WALASR_GOLD_PALETTE.radiant,
                marginRight: isRTL ? 0 : 8,
                marginLeft: isRTL ? 8 : 0,
              },
            ]}
          >
            <Ionicons
              name={
                localSettings.themeMode === 'auto'
                  ? 'phone-portrait-outline'
                  : localSettings.themeMode === 'light'
                  ? 'sunny-outline'
                  : 'moon-outline'
              }
              size={17}
              color="#F2E7D2"
            />
          </TouchableOpacity>

          {/* Bouton sobre circulaire sélecteur de thème */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={cycleLightTheme}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={
              localSettings.goldTheme === 'cafe'
                ? (lang === 'ar' ? 'المظهر النهاري: قهوة ملكية (انقر للتغيير)' : lang === 'en' ? 'Light Theme: Precious Coffee (tap to change)' : 'Thème clair : Café Précieux (toucher pour changer)')
                : localSettings.goldTheme === 'bordeaux'
                ? (lang === 'ar' ? 'المظهر النهاري: عنابي ملكي (انقر للتغيير)' : lang === 'en' ? 'Light Theme: Imperial Bordeaux (tap to change)' : 'Thème clair : Bordeaux Impérial (toucher pour changer)')
                : (lang === 'ar' ? 'المظهر النهاري: أزرق بترولي (انقر للتغيير)' : lang === 'en' ? 'Light Theme: Celestial Petrol Blue (tap to change)' : 'Thème clair : Bleu Pétrole (toucher pour changer)')
            }
            style={[
              styles.themeCycleBtn,
              {
                backgroundColor:
                  localSettings.goldTheme === 'cafe'
                    ? '#6F4E37'
                    : localSettings.goldTheme === 'bordeaux'
                    ? '#7F1734'
                    : '#00798E',
                borderColor: WALASR_GOLD_PALETTE.radiant,
              },
            ]}
          >
            <Ionicons
              name="color-palette-outline"
              size={17}
              color="#F2E7D2"
            />
          </TouchableOpacity>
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
                        ? colors.badgeBg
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
          <ScrollView
            ref={mainBodyScrollRef}
            style={styles.body}
            contentContainerStyle={{ paddingBottom: scrollBottomPadding }}
            showsVerticalScrollIndicator={false}
          >
            {/* TAB 1: LOCATION */}
            {activeTab === 'location' && (
              <View style={styles.tabContent}>
                {/* GPS Auto Toggle Card */}
                <TouchableOpacity
                  style={{ width: '100%' }}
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
                        innerBackgroundColor={colors.badgeBg}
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
                        <ActivityIndicator size="small" color={colors.badgeBg} />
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
                            <Ionicons name="checkmark-circle" size={22} color={colors.badgeBg} />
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
                          style={[styles.manualTextInputInner, { writingDirection: 'ltr', textAlign: 'left' }]}
                          placeholder={i18n.locationManualLatPlaceholder}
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
                          style={[styles.manualTextInputInner, { writingDirection: 'ltr', textAlign: 'left' }]}
                          placeholder={i18n.locationManualLngPlaceholder}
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
                          style={[styles.manualTextInputInner, { writingDirection: 'ltr', textAlign: 'left' }]}
                          placeholder={i18n.locationManualAltPlaceholder}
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
                          placeholder={i18n.locationManualNamePlaceholder}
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
                      innerBackgroundColor={colors.badgeBg}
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
                              ? colors.badgeBg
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
                              ? colors.badgeBg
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
                              ? colors.badgeBg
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
                              ? colors.badgeBg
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
                                ? colors.badgeBg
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

            {/* TAB 3: AUDIO & ADHAN */}
            {activeTab === 'audio' && (
              <View style={styles.tabContent}>
                {/* CARTES DÉDIÉES : PRIÈRES & REPÈRES NOCTURNES */}
                <Text style={styles.sectionTitle}>{i18n.audioTitle}</Text>
                {[
                  { key: 'fajr', label: i18n.audioFajrLabel },
                  { key: 'sunrise', label: i18n.audioSunriseLabel },
                  { key: 'dhuhr', label: i18n.audioDhuhrLabel },
                  { key: 'asr', label: i18n.audioAsrLabel },
                  { key: 'maghrib', label: i18n.audioMaghribLabel },
                  { key: 'isha', label: i18n.audioIshaLabel },
                  { key: 'middleOfTheNight', label: i18n.audioMiddleOfTheNightLabel },
                  { key: 'lastThirdOfTheNight', label: i18n.audioLastThirdLabel },
                ].map((p) => {
                  const isEnabled = !!localSettings.adhanAudio[p.key as keyof AppSettings['adhanAudio']];
                  const isSystemOnly =
                    p.key === 'sunrise' ||
                    p.key === 'middleOfTheNight' ||
                    p.key === 'lastThirdOfTheNight';
                  const currentSound =
                    localSettings.adhanAudio.prayerSounds?.[p.key as NotificationPrayerKey] ||
                    (p.key === 'fajr' ? (localSettings.adhanAudio.fajrSoundType || 'fajr_makkah') : undefined) ||
                    (isSystemOnly ? 'system_default' : (localSettings.adhanAudio.soundType || 'makkah'));
                  const isSystemSound = isSystemOnly || currentSound === 'system_default';
                  const isPlayingThisPrayer =
                    currentlyPlayingKey !== null &&
                    (playingPrayerKey === p.key || (playingPrayerKey === null && currentlyPlayingKey === currentSound));
                  const voiceName = getVoiceDisplayName(currentSound);

                  return (
                    <GoldBorderCard
                      key={p.key}
                      borderWidth={isEnabled ? 1.5 : 1}
                      borderRadius={16}
                      angle="diagonal"
                      glow={isEnabled}
                      innerBackgroundColor={colors.card}
                    >
                      <View style={styles.prayerCardInner}>
                        {/* Header: Title + Switch */}
                        <View style={[styles.prayerCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text
                            style={[
                              styles.prayerCardTitle,
                              !isEnabled && styles.prayerCardTitleDisabled,
                              isRTL && { textAlign: 'right' },
                            ]}
                          >
                            {p.label}
                          </Text>
                          <Switch
                            value={isEnabled}
                            onValueChange={() =>
                              toggleAdhanPrayer(p.key as keyof AppSettings['adhanAudio'])
                            }
                            trackColor={{
                              false: isDark ? '#334155' : '#CBD5E1',
                              true: colors.badgeBg,
                            }}
                            thumbColor={isDark ? '#F2E7D2' : '#FFFFFF'}
                          />
                        </View>

                        {/* Body if enabled */}
                        {isEnabled && (
                          <View style={styles.prayerCardBody}>
                            <View style={styles.prayerCardDivider} />

                            {isSystemOnly ? (
                              /* Chourouq & repères nocturnes : notification système uniquement */
                              <View style={[styles.prayerSystemBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                                <Ionicons
                                  name="notifications-outline"
                                  size={16}
                                  color={isDark ? '#CFAE68' : colors.emerald}
                                />
                                <Text style={[styles.prayerSystemBadgeText, isRTL && { textAlign: 'right' }]}>
                                  {i18n.audioChourouqSystemOnly}
                                </Text>
                              </View>
                            ) : (
                              /* Prières et repères : Choix Audio (Système vs Adhan) */
                              <>
                                <View style={[styles.prayerAudioModeRow, isRTL && { flexDirection: 'row-reverse' }]}>
                                  <TouchableOpacity
                                    style={[
                                      styles.prayerAudioModeBtn,
                                      isSystemSound
                                        ? styles.prayerAudioModeBtnActive
                                        : styles.prayerAudioModeBtnInactive,
                                      isRTL && { flexDirection: 'row-reverse' },
                                    ]}
                                    onPress={() =>
                                      setPrayerAudioMode(p.key as NotificationPrayerKey, 'system')
                                    }
                                    activeOpacity={0.8}
                                  >
                                    <Ionicons
                                      name={isSystemSound ? 'radio-button-on' : 'radio-button-off'}
                                      size={15}
                                      color={
                                        isSystemSound
                                          ? '#F2E7D2'
                                          : (isDark ? 'rgba(242, 231, 210, 0.5)' : '#64748B')
                                      }
                                    />
                                    <Text
                                      style={[
                                        styles.prayerAudioModeText,
                                        isSystemSound
                                          ? styles.prayerAudioModeTextActive
                                          : styles.prayerAudioModeTextInactive,
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {i18n.audioModeSystem}
                                    </Text>
                                  </TouchableOpacity>

                                  <TouchableOpacity
                                    style={[
                                      styles.prayerAudioModeBtn,
                                      !isSystemSound
                                        ? styles.prayerAudioModeBtnActive
                                        : styles.prayerAudioModeBtnInactive,
                                      isRTL && { flexDirection: 'row-reverse' },
                                    ]}
                                    onPress={() =>
                                      setPrayerAudioMode(p.key as NotificationPrayerKey, 'adhan')
                                    }
                                    activeOpacity={0.8}
                                  >
                                    <Ionicons
                                      name={!isSystemSound ? 'radio-button-on' : 'radio-button-off'}
                                      size={15}
                                      color={
                                        !isSystemSound
                                          ? '#F2E7D2'
                                          : (isDark ? 'rgba(242, 231, 210, 0.5)' : '#64748B')
                                      }
                                    />
                                    <Text
                                      style={[
                                        styles.prayerAudioModeText,
                                        !isSystemSound
                                          ? styles.prayerAudioModeTextActive
                                          : styles.prayerAudioModeTextInactive,
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {i18n.audioModeAdhan}
                                    </Text>
                                  </TouchableOpacity>
                                </View>

                                {/* If Adhan audio: display voice name, preview and modify buttons */}
                                {!isSystemSound && (
                                  <View style={styles.prayerVoiceContainer}>
                                    <View style={[styles.prayerVoiceRow, isRTL && { flexDirection: 'row-reverse' }]}>
                                      <View
                                        style={[
                                          { flex: 1 },
                                          isRTL ? { marginLeft: 8, alignItems: 'flex-end' } : { marginRight: 8 },
                                        ]}
                                      >
                                        <Text style={[styles.prayerVoicePrefix, isRTL && { textAlign: 'right' }]}>
                                          {i18n.audioCurrentVoice}
                                        </Text>
                                        <Text
                                          style={[styles.prayerVoiceLabel, isRTL && { textAlign: 'right' }]}
                                          numberOfLines={1}
                                        >
                                          {voiceName}
                                        </Text>
                                      </View>

                                      <View
                                        style={[
                                          styles.prayerVoiceActions,
                                          isRTL && { flexDirection: 'row-reverse' },
                                        ]}
                                      >
                                        <TouchableOpacity
                                          style={[
                                            styles.playStopBtn,
                                            isPlayingThisPrayer && styles.playStopBtnActive,
                                            isRTL && { flexDirection: 'row-reverse' },
                                          ]}
                                          onPress={() => {
                                            const soundUri =
                                              currentSound === 'custom'
                                                ? localSettings.adhanAudio.customAudio?.uri
                                                : localSettings.adhanAudio.replacedVoices?.[currentSound]?.uri;
                                            handleTogglePrayerPreview(
                                              p.key,
                                              currentSound === 'custom' ? 'custom' : currentSound,
                                              soundUri
                                            );
                                          }}
                                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                        >
                                          <Ionicons
                                            name={isPlayingThisPrayer ? 'stop' : 'play'}
                                            size={13}
                                            color={isPlayingThisPrayer ? colors.sectionBadgeIcon : (isDark ? colors.textPrimary : colors.emerald)}
                                          />
                                          <Text
                                            style={[
                                              styles.playStopText,
                                              isPlayingThisPrayer && styles.playStopTextActive,
                                            ]}
                                            numberOfLines={1}
                                          >
                                            {isPlayingThisPrayer ? i18n.audioStopBtn : i18n.audioPlayBtn}
                                          </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                          style={[
                                            styles.prayerModifyBtn,
                                            isRTL && { flexDirection: 'row-reverse' },
                                          ]}
                                          onPress={() => {
                                            stopAudioPreview();
                                            setPlayingPrayerKey(null);
                                            setVoicePickerPrayer(p.key as NotificationPrayerKey);
                                          }}
                                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                        >
                                          <Ionicons name="pencil" size={13} color={colors.sectionBadgeIcon} />
                                          <Text style={styles.prayerModifyBtnText} numberOfLines={1}>
                                            {i18n.audioModifyVoice}
                                          </Text>
                                        </TouchableOpacity>
                                      </View>
                                    </View>

                                    {/* Barre de défilement audio pleine largeur sous la ligne */}
                                    {isPlayingThisPrayer && (
                                      <View style={styles.prayerScrubberWrapper}>
                                        <AudioScrubberBar
                                          positionSec={audioProgress.positionSec}
                                          durationSec={audioProgress.durationSec}
                                          onSeek={seekAudioPreview}
                                          onSkip={skipAudioPreview}
                                          isRTL={isRTL}
                                          accentColor={isDark ? colors.borderGold : colors.emerald}
                                          isDark={isDark}
                                          isOnAccentBg={false}
                                        />
                                      </View>
                                    )}
                                  </View>
                                )}
                              </>
                            )}
                          </View>
                        )}
                      </View>
                    </GoldBorderCard>
                  );
                })}

                {/* 2. RAPPEL AVANT LA PRIÈRE */}
                <Text style={[styles.sectionTitle, { marginTop: 14 }]}>{i18n.audioPreReminderTitle}</Text>
                <Text style={styles.sectionHelp}>{i18n.audioPreReminderSub}</Text>
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                >
                  <View style={{ padding: 14 }}>
                    <View style={[styles.reminderChipsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      {[0, 5, 10, 15, 20].map((mins) => {
                        const isSelected = (localSettings.adhanAudio.preReminderMinutes ?? 0) === mins;
                        const chipLabel = mins === 0 ? i18n.audioPreReminderOff : `${formatDigits(mins, isRTL)} min`;
                        return (
                          <TouchableOpacity
                            key={mins}
                            style={[
                              styles.reminderChip,
                              isSelected ? styles.reminderChipActive : styles.reminderChipInactive,
                            ]}
                            onPress={() => setPreReminderMinutes(mins)}
                            activeOpacity={0.75}
                          >
                            <Text
                              style={[
                                styles.reminderChipText,
                                isSelected ? styles.reminderChipTextActive : styles.reminderChipTextInactive,
                              ]}
                            >
                              {chipLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </GoldBorderCard>

                {/* Notice avertissement volume alarme (Audit Point 3) */}
                <View style={[styles.volumeNoticeCard, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="volume-medium-outline" size={18} color={colors.emerald} />
                  <Text style={[styles.volumeNoticeText, isRTL && { textAlign: 'right' }]}>
                    {i18n.audioVolumeNotice}
                  </Text>
                </View>

                {/* 8. ÉTAT DES NOTIFICATIONS & FIABILITÉ (Audit Point 10) */}
                <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.sectionTitleWithoutMargin]}>
                    {i18n.audioHealthTitle}
                  </Text>
                  <TouchableOpacity
                    onPress={checkHealth}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    disabled={isCheckingHealth}
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={18}
                      color={isCheckingHealth ? colors.emerald : colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
                <Text style={styles.sectionHelp}>{i18n.audioHealthSub}</Text>

                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                >
                  <View style={styles.healthCardContent}>
                    {/* Item 1: Notifications d'alerte */}
                    <View style={[styles.healthRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[styles.healthRowLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Ionicons
                          name={health?.notificationsAllowed ? 'checkmark-circle' : 'alert-circle'}
                          size={20}
                          color={health?.notificationsAllowed ? '#10B981' : '#EF4444'}
                        />
                        <View style={[styles.healthTextCol, isRTL && { alignItems: 'flex-end' }]}>
                          <Text style={styles.healthTitleText}>{i18n.audioHealthNotifTitle}</Text>
                          <Text style={styles.healthSubText}>
                            {health?.notificationsAllowed ? i18n.audioHealthNotifOk : i18n.audioHealthNotifWarn}
                          </Text>
                        </View>
                      </View>
                      {!health?.notificationsAllowed && (
                        <TouchableOpacity
                          style={styles.healthActionBtn}
                          onPress={openNotificationSettings}
                        >
                          <Text style={styles.healthActionText}>{i18n.audioHealthActionFix}</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Item 2: Alarmes exactes */}
                    <View style={[styles.healthRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[styles.healthRowLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Ionicons
                          name={health?.exactAlarms ? 'checkmark-circle' : 'alert-circle'}
                          size={20}
                          color={health?.exactAlarms ? '#10B981' : '#F59E0B'}
                        />
                        <View style={[styles.healthTextCol, isRTL && { alignItems: 'flex-end' }]}>
                          <Text style={styles.healthTitleText}>{i18n.audioHealthAlarmTitle}</Text>
                          <Text style={styles.healthSubText}>
                            {health?.exactAlarms ? i18n.audioHealthAlarmOk : i18n.audioHealthAlarmWarn}
                          </Text>
                        </View>
                      </View>
                      {!health?.exactAlarms && (
                        <TouchableOpacity
                          style={styles.healthActionBtn}
                          onPress={openAlarmPermissionSettings}
                        >
                          <Text style={styles.healthActionText}>{i18n.audioHealthActionFix}</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Item 3: Optimisation de la batterie */}
                    <View style={[styles.healthRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[styles.healthRowLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Ionicons
                          name={!health?.batteryOptimized ? 'checkmark-circle' : 'warning'}
                          size={20}
                          color={!health?.batteryOptimized ? '#10B981' : '#F59E0B'}
                        />
                        <View style={[styles.healthTextCol, isRTL && { alignItems: 'flex-end' }]}>
                          <Text style={styles.healthTitleText}>{i18n.audioHealthBatteryTitle}</Text>
                          <Text style={styles.healthSubText}>
                            {!health?.batteryOptimized ? i18n.audioHealthBatteryOk : i18n.audioHealthBatteryWarn}
                          </Text>
                        </View>
                      </View>
                      {health?.batteryOptimized && (
                        <TouchableOpacity
                          style={styles.healthActionBtn}
                          onPress={openBatteryOptimizationSettings}
                        >
                          <Text style={styles.healthActionText}>{i18n.audioHealthActionFix}</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Item 4: Démarrage automatique de l'app */}
                    {Platform.OS === 'android' && (
                      <View style={[styles.healthRow, { borderBottomWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                        <View style={[styles.healthRowLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Ionicons
                            name="power-outline"
                            size={20}
                            color="#CFAE68"
                          />
                          <View style={[styles.healthTextCol, isRTL && { alignItems: 'flex-end' }]}>
                            <Text style={styles.healthTitleText}>{i18n.audioHealthPowerTitle}</Text>
                            {!!i18n.audioHealthPowerSub && (
                              <Text style={styles.healthSubText}>{i18n.audioHealthPowerSub}</Text>
                            )}
                          </View>
                        </View>
                        <TouchableOpacity
                          style={styles.healthActionBtn}
                          onPress={openPowerManagerSettings}
                        >
                          <Text style={styles.healthActionText}>{i18n.audioHealthActionOpen}</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </GoldBorderCard>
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
                    const defaultQuranLang = localSettings.language === 'ar' ? 'ar_only' : localSettings.language === 'en' ? 'en' : 'fr';
                    const isSelected = (localSettings.quranSettings?.translationLang || defaultQuranLang) === opt.key;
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
                              ? colors.badgeBg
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
                              ? colors.badgeBg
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
                    const normalizedReciterId = normalizeReciterId(rawReciterId);

                    return RECITERS_CATALOG.map((reciter) => {
                      const isSelected = normalizedReciterId === reciter.id;
                      const label = lang === 'ar' ? reciter.arabicName : reciter.name;
                      return (
                        <TouchableOpacity
                          key={reciter.id}
                          onPress={() => {
                            const updated = {
                              ...localSettings,
                              quranSettings: { ...localSettings.quranSettings, reciterId: reciter.id as any }
                            };
                            setLocalSettings(updated);
                            onSaveSettings(updated);
                            setReciter(reciter.id);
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
                                ? colors.badgeBg
                                : (isDark ? '#1C1E22' : colors.card)
                            }
                            contentStyle={styles.goldCardInnerPadding}
                          >
                            <View style={[styles.methodHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                              <View style={{ flex: 1, marginRight: isRTL ? 0 : 8, marginLeft: isRTL ? 8 : 0 }}>
                                <View style={[{ flexDirection: 'row', alignItems: 'center' }, isRTL && { flexDirection: 'row-reverse' }]}>
                                  <Text style={[styles.methodLabel, { color: isSelected ? '#F2E7D2' : colors.textPrimary }]}>{label}</Text>
                                  {reciter.riwayah === 'warsh' && (
                                    <View style={{ backgroundColor: 'rgba(207, 174, 104, 0.2)', borderWidth: 1, borderColor: '#CFAE68', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 }}>
                                      <Text style={{ fontSize: 10, color: '#CFAE68', fontWeight: 'bold' }}>{isRTL ? 'ورش' : 'Warsh'}</Text>
                                    </View>
                                  )}
                                </View>
                                {reciter.sub ? (
                                  <Text style={[{ fontSize: 11, color: isSelected ? 'rgba(242,231,210,0.75)' : colors.textSecondary, marginTop: 2 }, isRTL && { textAlign: 'right' }]}>
                                    {lang === 'ar' ? reciter.subAr : reciter.sub}
                                  </Text>
                                ) : null}
                              </View>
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
                    ? 'تخصيص مظهر وتنسيق عناصر الشاشة الرئيسية. يتم حفظ وتحديث كافة التغييرات تلقائياً.'
                    : lang === 'en'
                      ? 'Customize Android widget appearance. All changes are automatically saved and synced.'
                      : "Configurez l'apparence de vos widgets Android. Chaque choix est automatiquement sauvegardé et synchronisé."}
                </Text>

                {/* 1. Wal-Asr Dashboard (Tout-en-un) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar'
                        ? 'لوحة التحكم الشاملة'
                        : lang === 'en'
                        ? 'Wal-Asr Dashboard (All-in-one)'
                        : 'Wal-Asr Dashboard (Tout-en-un)'}
                    </Text>
                    <Ionicons name="apps" size={20} color={colors.gold} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'لوحة القيادة الكاملة المتطورة: بانيير سماوي متفاعل، ٨ مقاييس للطقس، صلوات اليوم وأفلاك الشمس والقمر بأطواره الحقيقية.'
                      : lang === 'en'
                      ? 'Ultimate all-in-one dashboard: celestial banner, 8 atmospheric metrics, 6 prayers, and real-phase Moon & Sun ephemeris.'
                      : 'Le grand dashboard Wal-Asr : bannière céleste dynamique, 8 métriques météo complètes, horaires de prière et éphémérides Soleil & Lune (phase réelle).'}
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetDashboard?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetDashboard: {
                                    ...(localSettings.widgetSettings?.prayerWidgetDashboard || { opacity: 100 }),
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetDashboard?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetDashboard: {
                                    ...(localSettings.widgetSettings?.prayerWidgetDashboard || { theme: 'auto' }),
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

                {/* 2. Bannière Céleste & Prières (4x4) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar'
                        ? 'البانيير السماوي والصلوات (٤×٤)'
                        : lang === 'en'
                        ? 'Celestial Banner & Prayers (4x4)'
                        : 'Bannière Céleste & Prières (4x4)'}
                    </Text>
                    <Ionicons name="sunny-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'بانيير سماوي متفاعل في الوقت الفعلي مع الطقس، العد التنازلي التفاعلي وشبكة الصلوات الخمس مع الشروق.'
                      : lang === 'en'
                      ? 'Real-time dynamic celestial banner with live weather, interactive countdown, 5 prayers and sunrise.'
                      : 'Bannière céleste dynamique en temps réel avec météo live, compte à rebours interactif et grille des prières avec Chourouq.'}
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetCelestial?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetCelestial: {
                                    ...(localSettings.widgetSettings?.prayerWidgetCelestial || { opacity: 100 }),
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetCelestial?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetCelestial: {
                                    ...(localSettings.widgetSettings?.prayerWidgetCelestial || { theme: 'auto' }),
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

                {/* Grand Widget Dashboard (4x4) · Météo, Éphémérides & Prière */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar'
                        ? 'الطقس المتقدم والصلاة (٤×٤)'
                        : lang === 'en'
                        ? 'Weather & Next Prayer (4x4)'
                        : 'Météo Atmosphérique & Prière (4x4)'}
                    </Text>
                    <Ionicons name="partly-sunny-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'ويدجت الطقس المتقدم: ٨ مقاييس للغلاف الجوي، الصلاة القادمة وشريط تقدم الوقت.'
                      : lang === 'en'
                      ? 'Advanced weather widget: 8 atmospheric metrics, upcoming prayer hero card, and progress bar.'
                      : 'Météo détaillée avec 8 métriques atmosphériques, carte de la prochaine prière et jauge de progression.'}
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetFull?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetFull: {
                                    ...(localSettings.widgetSettings?.prayerWidgetFull || { opacity: 100 }),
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetFull?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetFull: {
                                    ...(localSettings.widgetSettings?.prayerWidgetFull || { theme: 'auto' }),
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

                {/* Grand Widget (4x2) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'أوقات الصلاة (٤×٢)' : lang === 'en' ? 'Prayer Times (4x2)' : 'Horaires de Prière (4x2)'}
                    </Text>
                    <Ionicons name="calendar-outline" size={20} color={colors.emerald} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'يعرض جميع الصلوات الخمس مع الشروق والعد التنازلي والتاريخ الهجري والمدينة.'
                      : lang === 'en'
                        ? 'Displays all 5 prayers, sunrise, countdown, Hijri date, and city.'
                        : 'Grille horizontale des horaires canoniques et décompte de la prochaine prière.'}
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
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'الصلاة القادمة (٢×٢)' : lang === 'en' ? 'Next Prayer (2x2)' : 'Prochaine Prière (2x2)'}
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
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'التقويم الهجري المربع (٢×٢)' : lang === 'en' ? 'Hijri Calendar (2x2)' : 'Calendrier Hégirien (2x2)'}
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
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'شريط التاريخ الهجري (٤×١)' : lang === 'en' ? 'Hijri Banner (4x1)' : 'Bandeau Hégirien (4x1)'}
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

                {/* Widget Verset du Jour (4x2) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={isDark ? '#1C1E22' : colors.bgCard}
                  contentStyle={{ padding: 16 }}
                >
                  <View style={[styles.widgetHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.widgetTitle}>
                      {lang === 'ar' ? 'آية اليوم (٤×٢)' : lang === 'en' ? 'Verse of the Day (4x2)' : 'Verset du Jour (4x2)'}
                    </Text>
                    <Ionicons name="sparkles" size={18} color={colors.gold} />
                  </View>
                  <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                    {lang === 'ar'
                      ? 'آية قرآنية ملهمة يومياً مع الخط العربي والترجمة والتشغيل الصوتي والمشاركة السريعة.'
                      : lang === 'en'
                        ? 'Daily inspiring Quranic verse with Arabic calligraphy, translation, audio playback, and quick sharing.'
                        : 'Verset coranique quotidien avec calligraphie arabe, traduction, récitation audio et partage direct.'}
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetVerse?.theme || 'auto') === tOpt.key;
                        return (
                          <TouchableOpacity
                            key={tOpt.key}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetVerse: {
                                    ...(localSettings.widgetSettings?.prayerWidgetVerse || { opacity: 100 }),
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
                        const isSel = (localSettings.widgetSettings?.prayerWidgetVerse?.opacity ?? 100) === opVal;
                        return (
                          <TouchableOpacity
                            key={opVal}
                            style={[styles.widgetPill, isSel && styles.widgetPillActive]}
                            onPress={() => {
                              const updated: AppSettings = {
                                ...localSettings,
                                widgetSettings: {
                                  ...localSettings.widgetSettings,
                                  prayerWidgetVerse: {
                                    ...(localSettings.widgetSettings?.prayerWidgetVerse || { theme: 'auto' }),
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

            {/* TAB: THÈME / APPARENCE */}
            {activeTab === 'theme' && (
              <View style={styles.tabContent}>
                <Text style={styles.sectionTitle}>
                  {lang === 'ar' ? 'المظهر والسمات البصرية' : lang === 'en' ? 'Visual Theme & Adornments' : 'Thèmes & Parures Métalliques'}
                </Text>
                <Text style={styles.widgetSub}>
                  {lang === 'ar'
                    ? 'تخصيص فوري للمظهر الجمالي للتطبيق وعناصر الشاشة الرئيسية (الويدجت). اختر طابعك المفضل بنقرة واحدة.'
                    : lang === 'en'
                    ? 'Instantly customize the aesthetic style of the app and home screen widgets. Choose your preferred palette in one click.'
                    : "Personnalisez l'esthétique générale de l'application et de tous vos widgets Android. Chaque choix s'applique instantanément."}
                </Text>

                <Text style={[styles.sectionTitle, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>
                  {i18n.themeDisplayPrefsTitle}
                </Text>
                <Text style={[styles.widgetStepText, { marginTop: 6 }, isRTL && { textAlign: 'right' }]}>
                  {i18n.temperatureUnitTitle}
                </Text>
                <Text style={[styles.widgetSub, isRTL && { textAlign: 'right' }]}>
                  {i18n.temperatureUnitHelp}
                </Text>
                <View style={[{ flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
                  {([
                    { key: 'C', label: i18n.temperatureCelsius },
                    { key: 'F', label: i18n.temperatureFahrenheit },
                  ] as const).map((option) => {
                    const isSelected = localSettings.temperatureUnit === option.key;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        activeOpacity={0.8}
                        style={{ flex: 1 }}
                        onPress={() => {
                          const updated: AppSettings = {
                            ...localSettings,
                            temperatureUnit: option.key,
                          };
                          setLocalSettings(updated);
                          onSaveSettings(updated);
                          syncWidgetsWithSettings(updated);
                        }}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={12}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={isSelected ? colors.badgeBg : (isDark ? '#1C1E22' : '#F3EFEA')}
                          contentStyle={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 8 }}
                        >
                          <Text
                            style={{
                              fontFamily: isSelected ? 'Outfit_700Bold' : 'Outfit_600SemiBold',
                              fontSize: 13,
                              color: isSelected ? '#F2E7D2' : (isDark ? colors.textMuted : '#64748B'),
                              textAlign: 'center',
                            }}
                          >
                            {option.label}
                          </Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Sélecteur de Mode Système / Manuel */}
                <View style={[{ flexDirection: 'row', gap: 8, marginVertical: 12 }, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    { key: 'auto', icon: 'settings-outline', label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'Auto (System)' : 'Auto (Système)' },
                    { key: 'dark', icon: 'moon-outline', label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre' },
                    { key: 'light', icon: 'sunny-outline', label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair' },
                  ].map((opt) => {
                    const isSel = (localSettings.themeMode || 'auto') === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        activeOpacity={0.8}
                        style={{ flex: 1 }}
                        onPress={() => {
                          const updated: AppSettings = {
                            ...localSettings,
                            themeMode: opt.key as ThemeModeKey,
                          };
                          setLocalSettings(updated);
                          onSaveSettings(updated);
                          syncWidgetsWithSettings(updated);
                        }}
                      >
                        <GoldBorderCard
                          borderWidth={isSel ? 1.8 : 1}
                          borderRadius={12}
                          angle="diagonal"
                          glow={isSel}
                          innerBackgroundColor={isSel ? colors.badgeBg : (isDark ? '#1C1E22' : '#F3EFEA')}
                          contentStyle={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                            paddingVertical: 10,
                            paddingHorizontal: 2,
                          }}
                        >
                          <Ionicons
                            name={opt.icon as any}
                            size={14}
                            color={isSel ? '#F2E7D2' : (isDark ? colors.textMuted : '#64748B')}
                          />
                          <Text
                            style={{
                              fontFamily: isSel ? 'Outfit_700Bold' : 'Outfit_600SemiBold',
                              fontSize: 11,
                              color: isSel ? '#F2E7D2' : (isDark ? colors.textMuted : '#64748B'),
                            }}
                            numberOfLines={1}
                          >
                            {opt.label}
                          </Text>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* OPTION 1: OR 24K CÉLESTE */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => handleSelectGoldTheme('gold_24k')}
                >
                  <GoldBorderCard
                    palette={WALASR_GOLD_PALETTE}
                    borderWidth={localSettings.goldTheme === 'gold_24k' ? 2.5 : 1.2}
                    borderRadius={18}
                    angle="diagonal"
                    glow={localSettings.goldTheme === 'gold_24k'}
                    innerBackgroundColor={isDark ? colors.bgCard : colors.card}
                    contentStyle={{ padding: 18 }}
                  >
                    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                        <View style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          backgroundColor: 'rgba(207, 174, 104, 0.16)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: WALASR_GOLD_PALETTE.radiant,
                          flexShrink: 0,
                        }}>
                          <Ionicons name="sparkles" size={20} color={WALASR_GOLD_PALETTE.radiant} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 16, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                            {lang === 'ar' ? 'الذهب عيار ٢٤ السماوي' : lang === 'en' ? '24K Celestial Gold' : 'Or 24K Céleste'}
                          </Text>
                          <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted }} numberOfLines={1} ellipsizeMode="tail">
                            {lang === 'ar' ? 'الأصالة السماوية · شعار والـعصر' : lang === 'en' ? 'Celestial Classic · Official Wal-Asr Logo' : 'Classique Céleste · Logo officiel Wal-Asr'}
                          </Text>
                        </View>
                      </View>

                      {localSettings.goldTheme === 'gold_24k' ? (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: 'rgba(207, 174, 104, 0.20)',
                          borderWidth: 1,
                          borderColor: WALASR_GOLD_PALETTE.radiant,
                          flexShrink: 0,
                          minWidth: 74,
                        }}>
                          <Ionicons name="checkmark-circle" size={13} color={WALASR_GOLD_PALETTE.radiant} />
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11, fontWeight: '700', color: WALASR_GOLD_PALETTE.radiant }}>
                            {lang === 'ar' ? 'نشط' : lang === 'en' ? 'ACTIVE' : 'ACTIF'}
                          </Text>
                        </View>
                      ) : (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                          borderWidth: 1,
                          borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.10)',
                          flexShrink: 0,
                          minWidth: 74,
                        }}>
                          <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                            {lang === 'ar' ? 'اختيار' : lang === 'en' ? 'SELECT' : 'CHOISIR'}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Dégradé or 24K 7-stops visual preview */}
                    <LinearGradient
                      colors={[...WALASR_GOLD_PALETTE.colors]}
                      locations={[...WALASR_GOLD_PALETTE.locations]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={{ height: 10, borderRadius: 5, marginVertical: 10, width: '100%' }}
                    />

                    {/* Fonds d'accentuation compacts & harmonisés */}
                    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSelectThemeCombination('dark', 'gold_24k')}
                        style={{
                          flex: 1,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: '#0F4D44',
                          borderWidth: (isDark && localSettings.goldTheme === 'gold_24k') ? 2 : 1,
                          borderColor: (isDark && localSettings.goldTheme === 'gold_24k') ? WALASR_GOLD_PALETTE.specular : WALASR_GOLD_PALETTE.radiant,
                        }}
                      >
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 10, color: 'rgba(242, 231, 210, 0.85)', letterSpacing: 0.2 }}>
                          {lang === 'ar' ? '🌙 الوضع الليلي' : lang === 'en' ? '🌙 Dark' : '🌙 Sombre'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11.5, color: '#F2E7D2', marginTop: 1 }} numberOfLines={1}>
                          {lang === 'ar' ? 'زمردي داكن' : lang === 'en' ? 'Night Emerald' : 'Vert Émeraude'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSelectThemeCombination('light', 'gold_24k')}
                        style={{
                          flex: 1,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: '#00798E',
                          borderWidth: (!isDark && localSettings.goldTheme === 'gold_24k') ? 2 : 1,
                          borderColor: (!isDark && localSettings.goldTheme === 'gold_24k') ? WALASR_GOLD_PALETTE.specular : WALASR_GOLD_PALETTE.radiant,
                        }}
                      >
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 10, color: 'rgba(242, 231, 210, 0.85)', letterSpacing: 0.2 }}>
                          {lang === 'ar' ? '☀️ الوضع النهاري' : lang === 'en' ? '☀️ Light' : '☀️ Clair'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11.5, color: '#F2E7D2', marginTop: 1 }} numberOfLines={1}>
                          {lang === 'ar' ? 'أزرق بترولي' : lang === 'en' ? 'Petrol Blue' : 'Bleu Pétrole'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </GoldBorderCard>
                </TouchableOpacity>

                {/* OPTION 2: OR 24K BORDEAUX */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => handleSelectGoldTheme('bordeaux')}
                >
                  <GoldBorderCard
                    palette={WALASR_GOLD_PALETTE}
                    borderWidth={localSettings.goldTheme === 'bordeaux' ? 2.5 : 1.2}
                    borderRadius={18}
                    angle="diagonal"
                    glow={localSettings.goldTheme === 'bordeaux'}
                    innerBackgroundColor={isDark ? colors.bgCard : colors.card}
                    contentStyle={{ padding: 18 }}
                  >
                    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                        <View style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          backgroundColor: 'rgba(207, 174, 104, 0.16)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: WALASR_GOLD_PALETTE.radiant,
                          flexShrink: 0,
                        }}>
                          <Ionicons name="sparkles" size={20} color={WALASR_GOLD_PALETTE.radiant} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 16, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                            {lang === 'ar' ? 'الذهب عيار ٢٤ والعنابي' : lang === 'en' ? '24K Gold & Bordeaux' : 'Or 24K Bordeaux'}
                          </Text>
                          <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted }} numberOfLines={1} ellipsizeMode="tail">
                            {lang === 'ar' ? 'ذهب عيار ٢٤ · عنابي ملكي' : lang === 'en' ? '24K Gold · Imperial Bordeaux' : 'Or 24K Céleste · Bordeaux Impérial'}
                          </Text>
                        </View>
                      </View>

                      {localSettings.goldTheme === 'bordeaux' ? (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: 'rgba(207, 174, 104, 0.22)',
                          borderWidth: 1,
                          borderColor: WALASR_GOLD_PALETTE.radiant,
                          flexShrink: 0,
                          minWidth: 74,
                        }}>
                          <Ionicons name="checkmark-circle" size={13} color={WALASR_GOLD_PALETTE.radiant} />
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11, fontWeight: '700', color: WALASR_GOLD_PALETTE.radiant }}>
                            {lang === 'ar' ? 'نشط' : lang === 'en' ? 'ACTIVE' : 'ACTIF'}
                          </Text>
                        </View>
                      ) : (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                          borderWidth: 1,
                          borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.10)',
                          flexShrink: 0,
                          minWidth: 74,
                        }}>
                          <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                            {lang === 'ar' ? 'اختيار' : lang === 'en' ? 'SELECT' : 'CHOISIR'}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Dégradé or 24K 7-stops visual preview */}
                    <LinearGradient
                      colors={[...WALASR_GOLD_PALETTE.colors]}
                      locations={[...WALASR_GOLD_PALETTE.locations]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={{ height: 10, borderRadius: 5, marginVertical: 10, width: '100%' }}
                    />

                    {/* Fonds d'accentuation compacts & harmonisés */}
                    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSelectThemeCombination('dark', 'bordeaux')}
                        style={{
                          flex: 1,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: '#0F4D44',
                          borderWidth: (isDark && localSettings.goldTheme === 'bordeaux') ? 2 : 1,
                          borderColor: (isDark && localSettings.goldTheme === 'bordeaux') ? WALASR_GOLD_PALETTE.specular : WALASR_GOLD_PALETTE.radiant,
                        }}
                      >
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 10, color: 'rgba(242, 231, 210, 0.85)', letterSpacing: 0.2 }}>
                          {lang === 'ar' ? '🌙 الوضع الليلي' : lang === 'en' ? '🌙 Dark' : '🌙 Sombre'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11.5, color: '#F2E7D2', marginTop: 1 }} numberOfLines={1}>
                          {lang === 'ar' ? 'زمردي داكن' : lang === 'en' ? 'Night Emerald' : 'Vert Émeraude'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSelectThemeCombination('light', 'bordeaux')}
                        style={{
                          flex: 1,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: '#7F1734',
                          borderWidth: (!isDark && localSettings.goldTheme === 'bordeaux') ? 2 : 1,
                          borderColor: (!isDark && localSettings.goldTheme === 'bordeaux') ? WALASR_GOLD_PALETTE.specular : WALASR_GOLD_PALETTE.radiant,
                        }}
                      >
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 10, color: 'rgba(242, 231, 210, 0.85)', letterSpacing: 0.2 }}>
                          {lang === 'ar' ? '☀️ الوضع النهاري' : lang === 'en' ? '☀️ Light' : '☀️ Clair'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11.5, color: '#F2E7D2', marginTop: 1 }} numberOfLines={1}>
                          {lang === 'ar' ? 'عنابي ملكي' : lang === 'en' ? 'Imperial Bordeaux' : 'Bordeaux Impérial'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </GoldBorderCard>
                </TouchableOpacity>

                {/* OPTION 3: OR 24K CAFÉ */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => handleSelectGoldTheme('cafe')}
                  style={{ marginTop: 12 }}
                >
                  <GoldBorderCard
                    palette={WALASR_GOLD_PALETTE}
                    borderWidth={localSettings.goldTheme === 'cafe' ? 2.5 : 1.2}
                    borderRadius={18}
                    angle="diagonal"
                    glow={localSettings.goldTheme === 'cafe'}
                    innerBackgroundColor={isDark ? colors.bgCard : colors.card}
                    contentStyle={{ padding: 18 }}
                  >
                    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                        <View style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          backgroundColor: 'rgba(111, 78, 55, 0.16)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: WALASR_GOLD_PALETTE.radiant,
                          flexShrink: 0,
                        }}>
                          <Ionicons name="sparkles" size={20} color={WALASR_GOLD_PALETTE.radiant} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 16, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                            {lang === 'ar' ? 'الذهب عيار ٢٤ والبنّي' : lang === 'en' ? '24K Gold Coffee' : 'Or 24K Café'}
                          </Text>
                          <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted }} numberOfLines={1} ellipsizeMode="tail">
                            {lang === 'ar' ? 'ذهب عيار ٢٤ · قهوة ملكية' : lang === 'en' ? '24K Celestial Gold · Precious Coffee' : 'Or 24K Céleste · Café Précieux'}
                          </Text>
                        </View>
                      </View>

                      {localSettings.goldTheme === 'cafe' ? (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: 'rgba(207, 174, 104, 0.22)',
                          borderWidth: 1,
                          borderColor: WALASR_GOLD_PALETTE.radiant,
                          flexShrink: 0,
                          minWidth: 74,
                        }}>
                          <Ionicons name="checkmark-circle" size={13} color={WALASR_GOLD_PALETTE.radiant} />
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11, fontWeight: '700', color: WALASR_GOLD_PALETTE.radiant }}>
                            {lang === 'ar' ? 'نشط' : lang === 'en' ? 'ACTIVE' : 'ACTIF'}
                          </Text>
                        </View>
                      ) : (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                          borderWidth: 1,
                          borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.10)',
                          flexShrink: 0,
                          minWidth: 74,
                        }}>
                          <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                            {lang === 'ar' ? 'اختيار' : lang === 'en' ? 'SELECT' : 'CHOISIR'}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Dégradé or 24K 7-stops visual preview */}
                    <LinearGradient
                      colors={[...WALASR_GOLD_PALETTE.colors]}
                      locations={[...WALASR_GOLD_PALETTE.locations]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={{ height: 10, borderRadius: 5, marginVertical: 10, width: '100%' }}
                    />

                    {/* Fonds d'accentuation compacts & harmonisés */}
                    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSelectThemeCombination('dark', 'cafe')}
                        style={{
                          flex: 1,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: '#0F4D44',
                          borderWidth: (isDark && localSettings.goldTheme === 'cafe') ? 2 : 1,
                          borderColor: (isDark && localSettings.goldTheme === 'cafe') ? WALASR_GOLD_PALETTE.specular : WALASR_GOLD_PALETTE.radiant,
                        }}
                      >
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 10, color: 'rgba(242, 231, 210, 0.85)', letterSpacing: 0.2 }}>
                          {lang === 'ar' ? '🌙 الوضع الليلي' : lang === 'en' ? '🌙 Dark' : '🌙 Sombre'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11.5, color: '#F2E7D2', marginTop: 1 }} numberOfLines={1}>
                          {lang === 'ar' ? 'زمردي داكن' : lang === 'en' ? 'Night Emerald' : 'Vert Émeraude'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSelectThemeCombination('light', 'cafe')}
                        style={{
                          flex: 1,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: '#6F4E37',
                          borderWidth: (!isDark && localSettings.goldTheme === 'cafe') ? 2 : 1,
                          borderColor: (!isDark && localSettings.goldTheme === 'cafe') ? WALASR_GOLD_PALETTE.specular : WALASR_GOLD_PALETTE.radiant,
                        }}
                      >
                        <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 10, color: 'rgba(242, 231, 210, 0.85)', letterSpacing: 0.2 }}>
                          {lang === 'ar' ? '☀️ الوضع النهاري' : lang === 'en' ? '☀️ Light' : '☀️ Clair'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11.5, color: '#F2E7D2', marginTop: 1 }} numberOfLines={1}>
                          {lang === 'ar' ? 'قهوة ملكية' : lang === 'en' ? 'Precious Coffee' : 'Café Précieux'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </GoldBorderCard>
                </TouchableOpacity>

                {/* 3. CARTE SYNCHRONISATION INSTANTANÉE */}
                <GoldBorderCard
                  borderWidth={1}
                  borderRadius={14}
                  angle="horizontal"
                  innerBackgroundColor={colors.card}
                  contentStyle={{ padding: 14 }}
                >
                  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="flash-outline" size={20} color={colors.gold} />
                    <Text style={{ flex: 1, fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textSecondary, lineHeight: 18, textAlign: isRTL ? 'right' : 'left' }}>
                      {lang === 'ar'
                        ? 'تطبيق فوري وتلقائي: ينعكس اختيارك لحظياً على كافة شاشات التطبيق، المصحف الشريف، لوحة الإشعارات وجميع عناصر الويدجت السبعة دون الحاجة لإعادة التشغيل.'
                        : lang === 'en'
                        ? 'Instant synchronization: Your selection applies immediately across all app screens, the Quran mushaf, adhan notifications, and all 7 Android widgets without restart.'
                        : 'Synchronisation instantanée : Votre parure s’applique en direct à tous les écrans, au Mushaf, aux alertes d’adhan et à l’ensemble des 7 widgets Android.'}
                    </Text>
                  </View>
                </GoldBorderCard>

                {/* ══════════════════════════════════════════════════════════════════ */}
                {/* 4. BANNIÈRES CÉLESTES D'ACCUEIL                                   */}
                {/* ══════════════════════════════════════════════════════════════════ */}
                <View style={{ marginTop: 4 }}>
                  <Text style={styles.sectionTitle}>
                    {lang === 'ar' ? 'شريط الشاشة الرئيسية السماوي' : lang === 'en' ? 'Home Celestial Banner' : 'Bannières Célestes d’Accueil'}
                  </Text>
                  <Text style={styles.widgetSub}>
                    {lang === 'ar'
                      ? 'اختر اللوحة الفنية التفاعلية لشريط الشاشة الرئيسية. يتفاعل كل مشهد في الوقت الحقيقي مع مسار الشمس، مراحل القمر، وتغيرات الطقس الحية.'
                      : lang === 'en'
                      ? 'Choose your favorite dynamic illustration for the home screen header. Each landscape reacts in real-time to the sun, moon phase and live weather.'
                      : 'Choisissez l’illustration vectorielle animée de l’écran d’accueil. Chaque décor s’illumine et s’assombrit en temps réel selon le soleil, la lune et la météo.'}
                  </Text>
                </View>

                {HOME_BANNERS.map((bannerItem) => {
                  const isSelected = (localSettings.homeBanner || 'bg-4') === bannerItem.id;
                  const bannerTitle = lang === 'ar' ? bannerItem.titleAr : lang === 'en' ? bannerItem.titleEn : bannerItem.titleFr;
                  const bannerSubtitle = lang === 'ar' ? bannerItem.subtitleAr : lang === 'en' ? bannerItem.subtitleEn : bannerItem.subtitleFr;
                  const bannerIcon: keyof typeof Ionicons.glyphMap =
                    bannerItem.id === 'bg-4'
                      ? 'compass-outline'
                      : bannerItem.id === 'bg-1'
                      ? 'business-outline'
                      : bannerItem.id === 'bg-2'
                      ? 'bonfire-outline'
                      : 'water-outline';
                  const activeBannerLat = localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.latitude : localSettings.selectedCity.latitude;
                  const activeBannerLon = localSettings.locationMode === 'gps' && gpsDetails ? gpsDetails.longitude : localSettings.selectedCity.longitude;

                  return (
                    <TouchableOpacity
                      key={bannerItem.id}
                      activeOpacity={0.88}
                      onPress={() => handleSelectHomeBanner(bannerItem.id)}
                    >
                      <GoldBorderCard
                        palette={WALASR_GOLD_PALETTE}
                        borderWidth={isSelected ? 2.5 : 1.2}
                        borderRadius={18}
                        angle="diagonal"
                        glow={isSelected}
                        innerBackgroundColor={colors.card}
                        contentStyle={{ padding: 16 }}
                      >
                        <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
                          <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                            <View style={{
                              width: 38,
                              height: 38,
                              borderRadius: 12,
                              backgroundColor: 'rgba(207, 174, 104, 0.16)',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1,
                              borderColor: WALASR_GOLD_PALETTE.radiant,
                              flexShrink: 0,
                            }}>
                              <Ionicons name={bannerIcon} size={20} color={WALASR_GOLD_PALETTE.radiant} />
                            </View>
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 15, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                                {bannerTitle}
                              </Text>
                              <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 1 }} numberOfLines={1} ellipsizeMode="tail">
                                {bannerSubtitle}
                              </Text>
                            </View>
                          </View>

                          {isSelected ? (
                            <View style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 4,
                              paddingHorizontal: 10,
                              height: 28,
                              borderRadius: 14,
                              backgroundColor: 'rgba(207, 174, 104, 0.20)',
                              borderWidth: 1,
                              borderColor: WALASR_GOLD_PALETTE.radiant,
                              flexShrink: 0,
                              minWidth: 74,
                            }}>
                              <Ionicons name="checkmark-circle" size={13} color={WALASR_GOLD_PALETTE.radiant} />
                              <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 11, fontWeight: '700', color: WALASR_GOLD_PALETTE.radiant }}>
                                {lang === 'ar' ? 'نشط' : lang === 'en' ? 'ACTIVE' : 'ACTIF'}
                              </Text>
                            </View>
                          ) : (
                            <View style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 4,
                              paddingHorizontal: 10,
                              height: 28,
                              borderRadius: 14,
                              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                              borderWidth: 1,
                              borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.10)',
                              flexShrink: 0,
                              minWidth: 74,
                            }}>
                              <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                                {lang === 'ar' ? 'اختيار' : lang === 'en' ? 'SELECT' : 'CHOISIR'}
                              </Text>
                            </View>
                          )}
                        </View>

                        {/* Prévisualisation dynamique miniature */}
                        <View style={{
                          height: 68,
                          borderRadius: 10,
                          overflow: 'hidden',
                          borderWidth: 1,
                          borderColor: isSelected ? 'rgba(207, 174, 104, 0.4)' : 'rgba(255, 255, 255, 0.08)',
                          backgroundColor: isDark ? '#0B131E' : '#fbd7b2',
                        }}>
                          <DynamicBanner
                            lightXml={bannerItem.xml}
                            lat={activeBannerLat}
                            lon={activeBannerLon}
                            weather={weather}
                            fit="cover"
                            style={{ width: '100%', height: '100%' }}
                          />
                        </View>
                      </GoldBorderCard>
                    </TouchableOpacity>
                  );
                })}

                {/* 5. ALWAYS-ON DISPLAY & VEILLEUSE OLED */}
                <GoldBorderCard
                  palette={WALASR_GOLD_PALETTE}
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                  contentStyle={{ padding: 18 }}
                >
                  <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: 'rgba(207, 174, 104, 0.16)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: WALASR_GOLD_PALETTE.radiant,
                      }}>
                        <AodIcon size={24} color={WALASR_GOLD_PALETTE.radiant} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                          {lang === 'ar' ? 'ساعة العرض الدائم (AOD)' : lang === 'en' ? 'Always-On Display (OLED)' : 'Veilleuse OLED & Always-On'}
                        </Text>
                        <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted }}>
                          {lang === 'ar' ? 'شاشة سوداء ١٠٠٪ وحماية ضد الاحتراق' : lang === 'en' ? 'Pure 100% OLED black & anti-burn-in' : 'Noir pur 100% OLED & anti-marquage'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 13, color: colors.textSecondary, lineHeight: 19, marginBottom: 16, textAlign: isRTL ? 'right' : 'left' }}>
                    {lang === 'ar'
                      ? 'تحويل الهاتف إلى شاشة مراقبة ليلية موفرة للطاقة مع إظهار أوقات الصلاة والتقويم الفلكي مع حركة بكسل دورية لحماية شاشات OLED.'
                      : lang === 'en'
                      ? 'Transform your phone into an ultra-low-power bedside clock featuring prayer times, astronomical telemetry, and periodic pixel shifting to prevent burn-in.'
                      : 'Transforme votre téléphone en veilleuse de chevet économe : écran noir pur OLED, horloge céleste, décompte de prière et décalage régulier des pixels anti-marquage.'}
                  </Text>

                  {/* Bouton lancer l'AOD */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      onClose();
                      setTimeout(() => {
                        onOpenAod?.();
                      }, 250);
                    }}
                    style={{
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      backgroundColor: colors.badgeBg,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.borderGold,
                      marginBottom: 16,
                    }}
                  >
                    <Ionicons name="play" size={16} color={colors.sectionBadgeIcon} />
                    <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 14, color: colors.sectionBadgeText }}>
                      {lang === 'ar' ? 'تشغيل وضع الشاشة الدائمة الآن' : lang === 'en' ? 'Launch Always-On Display Now' : 'Lancer la veilleuse OLED maintenant'}
                    </Text>
                  </TouchableOpacity>

                  {/* Switch 1 : Auto on charger */}
                  <View style={[{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.line,
                  }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
                      <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }}>
                        {lang === 'ar' ? 'تشغيل تلقائي عند الشحن' : lang === 'en' ? 'Auto-start when charging' : 'Activer au branchement du chargeur'}
                      </Text>
                      <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                        {lang === 'ar'
                          ? 'يفتح شاشة AOD تلقائياً بمجرد توصيل كابل الشاحن (AC/USB).'
                          : lang === 'en'
                          ? 'Automatically opens AOD screen whenever a charger (AC/USB) is connected.'
                          : 'Ouvre automatiquement la veilleuse OLED dès le branchement du chargeur (secteur ou USB).'}
                      </Text>
                    </View>
                    <Switch
                      value={!!localSettings.aodAutoOnCharging}
                      onValueChange={(val) => {
                        const updated: AppSettings = {
                          ...localSettings,
                          aodAutoOnCharging: val,
                        };
                        setLocalSettings(updated);
                        onSaveSettings(updated);
                      }}
                      trackColor={{ false: colors.cardBorder, true: colors.badgeBg }}
                      thumbColor={localSettings.aodAutoOnCharging ? colors.gold : '#FFFFFF'}
                    />
                  </View>

                  {/* Switch 2 : Show seconds */}
                  <View style={[{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.line,
                  }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
                      <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }}>
                        {lang === 'ar' ? 'إظهار عداد الثواني' : lang === 'en' ? 'Show live seconds' : 'Afficher les secondes'}
                      </Text>
                      <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                        {lang === 'ar'
                          ? 'عرض نبض الثواني المباشر بجانب الساعة الكبيرة.'
                          : lang === 'en'
                          ? 'Display live seconds next to the main digital clock.'
                          : 'Affiche le décompte dynamique des secondes à côté de la grande horloge.'}
                      </Text>
                    </View>
                    <Switch
                      value={!!localSettings.aodShowSeconds}
                      onValueChange={(val) => {
                        const updated: AppSettings = {
                          ...localSettings,
                          aodShowSeconds: val,
                        };
                        setLocalSettings(updated);
                        onSaveSettings(updated);
                      }}
                      trackColor={{ false: colors.cardBorder, true: colors.badgeBg }}
                      thumbColor={localSettings.aodShowSeconds ? colors.gold : '#FFFFFF'}
                    />
                  </View>

                  {/* Option 3 : Android DreamService ScreenSaver */}
                  {Platform.OS === 'android' && (
                    <View style={[{
                      paddingVertical: 10,
                      borderTopWidth: 1,
                      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                    }]}>
                      <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, isRTL && { flexDirection: 'row-reverse' }]}>
                        <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
                          <Text style={{ fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }}>
                            {lang === 'ar' ? 'شاشة توفير الطاقة لنظام أندرويد' : lang === 'en' ? 'Android System Screensaver' : 'Écran de veille système Android'}
                          </Text>
                          <Text style={{ fontFamily: 'Outfit_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                            {lang === 'ar'
                              ? 'اختيار Wal-Asr كشاشة توقف رسمية للنظام في إعدادات أندرويد (DreamService).'
                              : lang === 'en'
                              ? 'Configure Wal-Asr as the official native system screensaver (DreamService).'
                              : 'Définissez Wal-Asr comme économiseur d\'écran officiel dans les paramètres système.'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            const aod = getAodModule();
                            if (aod) {
                              aod.openScreensaverSettings().catch(() => {});
                            }
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 10,
                            backgroundColor: isDark ? 'rgba(207, 174, 104, 0.15)' : 'rgba(207, 174, 104, 0.20)',
                            borderWidth: 1,
                            borderColor: WALASR_GOLD_PALETTE.radiant,
                          }}
                        >
                          <Ionicons name="settings-outline" size={14} color={WALASR_GOLD_PALETTE.radiant} />
                          <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 12, color: WALASR_GOLD_PALETTE.radiant }}>
                            {lang === 'ar' ? 'إعدادات النظام' : lang === 'en' ? 'Settings' : 'Ouvrir'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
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
                    xml={
                      lang === 'ar'
                        ? isDark
                          ? ABOUT_LOGO_AR_CREAM_XML
                          : ABOUT_LOGO_AR_PETROL_XML
                        : isDark
                          ? ABOUT_LOGO_DARK_XML
                          : ABOUT_LOGO_LIGHT_XML
                    }
                    width={lang === 'ar' ? 140 : 150}
                    height={lang === 'ar' ? 63 : Math.round(150 / 5.1)}
                    style={{ marginVertical: lang === 'ar' ? 6 : 10 }}
                  />

                  <View style={styles.aboutVersionBadge}>
                    <Text style={styles.aboutVersionText}>
                      {lang === 'ar' ? `الإصدار ${toArabicDigits(APP_VERSION)}` : `Version ${APP_VERSION}`}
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

                {/* Carte Sourate Al-Asr avec commandes (Audio Or Wal-Asr, Mushaf, Partage) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={colors.card}
                  contentStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: 16,
                  }}
                >
                  {/* Texte arabe sacré avec calligraphie KFGQPCHafs */}
                  <View style={{ paddingVertical: 4, alignItems: 'center' }}>
                    <Text style={{
                      fontSize: 21,
                      fontFamily: 'KFGQPCHafs',
                      lineHeight: 38,
                      color: colors.textPrimary,
                      textAlign: 'center',
                      writingDirection: 'rtl',
                    }}>
                      {'وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾'}
                    </Text>
                  </View>

                  {/* Traduction (FR et EN uniquement) */}
                  {lang !== 'ar' && (
                    <View style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
                      <Text style={{
                        fontSize: 13,
                        fontFamily: 'Outfit_400Regular',
                        color: colors.textSecondary,
                        textAlign: 'center',
                        lineHeight: 20,
                        fontStyle: 'italic',
                      }}>
                        {lang === 'en'
                          ? "« By time, indeed, mankind is in loss, except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience. »"
                          : "« Par le Temps ! L’homme est certes, en perdition, sauf ceux qui croient et accomplissent les bonnes œuvres, s’enjoignent mutuellement la vérité et s’enjoignent mutuellement l’endurance. »"}
                      </Text>
                    </View>
                  )}

                  {/* Ligne de pied : Référence & Actions (comme sur Verset du Jour) */}
                  <View style={{
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.line,
                    paddingTop: 10,
                  }}>
                    <View style={{
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      gap: 4,
                    }}>
                      <Text style={{
                        fontFamily: 'Outfit_700Bold',
                        fontSize: 13,
                        fontWeight: '700',
                        color: colors.gold,
                      }}>
                        {lang === 'ar' ? 'سورة العصر' : 'Sourate Al-ʿAsr'}
                      </Text>
                      <Text style={{
                        fontFamily: 'Outfit_500Medium',
                        fontSize: 12,
                        color: colors.textMuted,
                      }}>
                        {lang === 'ar' ? '· ١٠٣' : '· 103'}
                      </Text>
                    </View>

                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}>
                      {/* Bouton 1 : Lecture audio Or Wal-Asr 7-stops */}
                      <GoldBorderCard
                        borderWidth={1}
                        borderRadius={16}
                        angle="diagonal"
                        glow={isSurahAsrPlaying}
                        innerGradient={true}
                      >
                        <TouchableOpacity
                          style={{
                            width: 32,
                            height: 32,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onPress={handleSurahAsrPlayToggle}
                          activeOpacity={0.75}
                          accessibilityLabel={isSurahAsrPlaying ? 'Pause' : 'Écouter la sourate Al-Asr'}
                        >
                          <Ionicons
                            name={isSurahAsrLoading ? 'reload' : isSurahAsrPlaying ? 'pause' : 'play'}
                            size={14}
                            color="#081c15"
                            style={!isSurahAsrPlaying && !isSurahAsrLoading ? { marginLeft: 1 } : undefined}
                          />
                        </TouchableOpacity>
                      </GoldBorderCard>

                      {/* Bouton 2 : Ouvrir dans le Saint Coran */}
                      <GoldBorderCard
                        borderWidth={1}
                        borderRadius={16}
                        angle="diagonal"
                        innerBackgroundColor={colors.cardAlt || colors.badgeBg}
                      >
                        <TouchableOpacity
                          style={{
                            width: 32,
                            height: 32,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onPress={() => {
                            if (onOpenQuranToAyah) {
                              onOpenQuranToAyah(103, 1);
                            }
                          }}
                          activeOpacity={0.75}
                          accessibilityLabel="Lire dans le Saint Coran"
                        >
                          <Ionicons name="book-outline" size={14} color={colors.textPrimary} />
                        </TouchableOpacity>
                      </GoldBorderCard>

                      {/* Bouton 3 : Partager le verset */}
                      <GoldBorderCard
                        borderWidth={1}
                        borderRadius={16}
                        angle="diagonal"
                        innerBackgroundColor={colors.cardAlt || colors.badgeBg}
                      >
                        <TouchableOpacity
                          style={{
                            width: 32,
                            height: 32,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onPress={() => setAsrShareModalVisible(true)}
                          activeOpacity={0.75}
                          accessibilityLabel="Partager la sourate Al-Asr"
                        >
                          <Ionicons name="share-social-outline" size={14} color={colors.textPrimary} />
                        </TouchableOpacity>
                      </GoldBorderCard>
                    </View>
                  </View>
                </GoldBorderCard>

                {/* Modal de Partage de la Sourate Al-Asr */}
                <VerseShareModal
                  visible={asrShareModalVisible}
                  surahNumber={103}
                  ayahNumber={1}
                  arabicText={'وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾'}
                  translationFr={"Par le Temps ! L’homme est certes, en perdition, sauf ceux qui croient et accomplissent les bonnes œuvres, s’enjoignent mutuellement la vérité et s’enjoignent mutuellement l’endurance."}
                  translationEn={"By time, indeed, mankind is in loss, except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience."}
                  language={lang}
                  onClose={() => setAsrShareModalVisible(false)}
                />

                {/* ── CTA BOUTON GOLD BORDER : VOCATION & CONVERGENCE UNIVERSELLE ── */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={12}
                  angle="horizontal"
                  innerBackgroundColor={isDark ? colors.card : colors.cardAlt}
                >
                  <TouchableOpacity
                    style={[styles.aboutCtaBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
                    onPress={toggleVocationExpand}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="sparkles" size={16} color={colors.gold} />
                    <Text
                      style={[
                        styles.aboutCtaBtnText,
                        {
                          color: isDark ? '#F2E7D2' : colors.textPrimary,
                          textAlign: isRTL ? 'right' : 'left',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {lang === 'en'
                        ? 'CALLING & UNIVERSAL CONVERGENCE'
                        : lang === 'ar'
                          ? 'الرسالة والتقاء الأمة'
                          : 'VOCATION & CONVERGENCE UNIVERSELLE'}
                    </Text>
                    <Ionicons
                      name={isVocationExpanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={colors.gold}
                    />
                  </TouchableOpacity>
                </GoldBorderCard>

                {/* Contenu Déployable : Vocation sacrée & Convergence Universelle */}
                {isVocationExpanded && (
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={18}
                    angle="diagonal"
                    innerBackgroundColor={colors.card}
                    style={{ width: '100%', marginTop: 6 }}
                    contentStyle={styles.aboutSectionCard}
                  >
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="sparkles" size={14} color={colors.gold} />
                      <Text style={styles.aboutSectionHeader}>
                        {lang === 'en'
                          ? 'CALLING & UNIVERSAL CONVERGENCE'
                          : lang === 'ar'
                            ? 'الرسالة والتقاء الأمة'
                            : 'VOCATION & CONVERGENCE UNIVERSELLE'}
                      </Text>
                    </View>

                    {/* Bismillah & Verset complet 3:103 en arabe avec calligraphie KFGQPCHafs */}
                    <View style={{ paddingVertical: 4, alignItems: 'center' }}>
                      <Text
                        style={{
                          fontFamily: 'KFGQPCHafs',
                          fontSize: 16,
                          color: colors.gold,
                          lineHeight: 26,
                          textAlign: 'center',
                          writingDirection: 'rtl',
                          marginBottom: 6,
                        }}
                      >
                        {'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'}
                      </Text>
                      <Text
                        style={{
                          fontFamily: 'KFGQPCHafs',
                          fontSize: 16.5,
                          color: colors.gold,
                          lineHeight: 28,
                          textAlign: 'center',
                          writingDirection: 'rtl',
                        }}
                      >
                        {'وَٱعْتَصِمُوا۟ بِحَبْلِ ٱللَّهِ جَمِيعًۭا وَلَا تَفَرَّقُوا۟ ۚ وَٱذْكُرُوا۟ نِعْمَتَ ٱللَّهِ عَلَيْكُمْ إِذْ كُنتُمْ أَعْدَآءًۭ فَأَلَّفَ بَيْنَ قُلُوبِكُمْ فَأَصْبَحْتُم بِنِعْمَتِهِۦٓ إِخْوَٰنًۭا وَكُنتُمْ عَلَىٰ شَفَا حُفْرَةٍۢ مِّنَ ٱلنَّارِ فَأَنقَذَكُم مِّنْهَا ۗ كَذَٰلِكَ يُبَيِّنُ ٱللَّهُ لَكُمْ ءَايَٰتِهِۦ لَعَلَّكُمْ تَهْتَدُونَ ﴿١٠٣﴾'}
                      </Text>
                    </View>

                    {/* Traduction intégrale (FR et EN) avec Bismillah */}
                    {lang !== 'ar' && (
                      <Text
                        style={{
                          fontFamily: 'Outfit_400Regular',
                          fontSize: 12,
                          fontStyle: 'italic',
                          lineHeight: 18,
                          color: colors.textSecondary,
                          textAlign: 'center',
                        }}
                      >
                        {lang === 'en'
                          ? "« In the name of Allah, the Entirely Merciful, the Especially Merciful »\n« And hold firmly to the rope of Allah all together and do not become divided. And remember the favor of Allah upon you - when you were enemies and He brought your hearts together and you became, by His favor, brothers. And you were on the edge of a pit of the Fire, and He saved you from it. Thus does Allah make clear to you His verses that you may be guided. »"
                          : "« Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux »\n« Et cramponnez-vous tous ensemble au «Habl» (câble) d’Allah et ne soyez pas divisés ; et rappelez-vous le bienfait d’Allah sur vous : lorsque vous étiez ennemis, c’est Lui qui réconcilia vos cœurs. Puis, par Son bienfait, vous êtes devenus frères. Et alors que vous étiez au bord d’un abîme de Feu, c’est Lui qui vous en a sauvés. Ainsi Allah vous montre Ses signes afin que vous soyez bien guidés. »"}
                      </Text>
                    )}

                    {/* Ligne de pied du verset : Référence & Actions (comme sur Sourate Al-Asr) */}
                    <View
                      style={{
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.line,
                        paddingTop: 10,
                        marginBottom: 10,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: isRTL ? 'row-reverse' : 'row',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '700',
                            fontFamily: 'Outfit_700Bold',
                            color: colors.gold,
                          }}
                        >
                          {lang === 'ar' ? 'سورة آل عمران' : "Sourate Āli 'Imrān"}
                        </Text>
                        <Text
                          style={{
                            fontFamily: 'Outfit_500Medium',
                            fontSize: 12,
                            color: colors.textMuted,
                          }}
                        >
                          {lang === 'ar' ? '· ٣:١٠٣' : '· 3:103'}
                        </Text>
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        {/* Bouton 1 : Lecture audio Or Wal-Asr 7-stops (Sourate 3, Verset 103) */}
                        <GoldBorderCard
                          borderWidth={1}
                          borderRadius={16}
                          angle="diagonal"
                          glow={isAliImranPlaying}
                          innerGradient={true}
                        >
                          <TouchableOpacity
                            style={{
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            onPress={handleAliImranPlayToggle}
                            activeOpacity={0.75}
                            accessibilityLabel={isAliImranPlaying ? 'Pause' : "Écouter le verset 3:103"}
                          >
                            <Ionicons
                              name={isAliImranLoading ? 'reload' : isAliImranPlaying ? 'pause' : 'play'}
                              size={14}
                              color="#081c15"
                              style={!isAliImranPlaying && !isAliImranLoading ? { marginLeft: 1 } : undefined}
                            />
                          </TouchableOpacity>
                        </GoldBorderCard>

                        {/* Bouton 2 : Ouvrir dans le Saint Coran */}
                        <GoldBorderCard
                          borderWidth={1}
                          borderRadius={16}
                          angle="diagonal"
                          innerBackgroundColor={colors.cardAlt || colors.badgeBg}
                        >
                          <TouchableOpacity
                            style={{
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            onPress={() => {
                              if (onOpenQuranToAyah) {
                                onOpenQuranToAyah(3, 103);
                              }
                            }}
                            activeOpacity={0.75}
                            accessibilityLabel="Lire dans le Saint Coran"
                          >
                            <Ionicons name="book-outline" size={14} color={colors.textPrimary} />
                          </TouchableOpacity>
                        </GoldBorderCard>

                        {/* Bouton 3 : Partager le verset */}
                        <GoldBorderCard
                          borderWidth={1}
                          borderRadius={16}
                          angle="diagonal"
                          innerBackgroundColor={colors.cardAlt || colors.badgeBg}
                        >
                          <TouchableOpacity
                            style={{
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            onPress={() => setAliImranShareModalVisible(true)}
                            activeOpacity={0.75}
                            accessibilityLabel="Partager le verset 3:103"
                          >
                            <Ionicons name="share-social-outline" size={14} color={colors.textPrimary} />
                          </TouchableOpacity>
                        </GoldBorderCard>
                      </View>
                    </View>

                    {/* Résonance symbolique forte */}
                    <View
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        backgroundColor: isDark ? 'rgba(207, 174, 104, 0.08)' : 'rgba(31, 95, 74, 0.06)',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(207, 174, 104, 0.22)' : 'rgba(31, 95, 74, 0.15)',
                        gap: 5,
                        marginTop: 2,
                      }}
                    >
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 13 }}>✨</Text>
                        <Text
                          style={{
                            fontFamily: 'Outfit_700Bold',
                            fontSize: 12.5,
                            fontWeight: '700',
                            color: colors.gold,
                          }}
                        >
                          {lang === 'en'
                            ? 'A Powerful Symbolic Resonance'
                            : lang === 'ar'
                              ? 'دلالة رمزية عميقة'
                              : 'Une résonance symbolique forte'}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontFamily: 'Outfit_400Regular',
                          fontSize: 12,
                          lineHeight: 18,
                          color: isDark ? 'rgba(242, 231, 210, 0.95)' : colors.textPrimary,
                          textAlign: isRTL ? 'right' : 'left',
                        }}
                      >
                        {lang === 'en'
                          ? "This divine command for sacred unity bears verse number 103, echoing directly the number of Surah 103 (Al-Asr)!"
                          : lang === 'ar'
                            ? "يحمل هذا الأمر الإلهي بالاعتصام ونبذ التفرق الرقم ١٠٣، في تناغم بديع مع رقم سورة العصر (١٠٣)!"
                            : "Ce commandement divin à l'union sacrée porte le numéro 103, faisant écho direct au numéro de la Sourate 103 (Al-Asr) !"}
                      </Text>
                    </View>

                    {/* Vocation & Convergence temporelle unifiée */}
                    <Text
                      style={{
                        fontFamily: 'Outfit_400Regular',
                        fontSize: 12.5,
                        lineHeight: 19,
                        color: isDark ? 'rgba(242, 231, 210, 0.92)' : colors.textPrimary,
                        textAlign: isRTL ? 'right' : 'left',
                        marginTop: 4,
                      }}
                    >
                      {lang === 'en'
                        ? "This verse perfectly embodies the calling of Wal-Asr: gathering believers in unified worship by putting the highest scientific accuracy at the service of prayer punctuality and Holy Quran contemplation. While the Holy Kaaba already seals the spatial unity of the faithful through the Qibla, Wal-Asr strives for their temporal convergence: bridging discrepancies and overcoming divisions to harmonize the community under the aegis of a single Hijri lunar calendar, attuned to the Mother of Cities (Umm al-Qurā)."
                        : lang === 'ar'
                          ? 'يجسد هذا التوجيه القرآني رسالة «والعصر»: جمع شمل المؤمنين في وحدة العبادة بوضع أعلى معايير الدقة العلمية في خدمة مواقيت الصلاة وتدبر القرآن الكريم. وإذا كانت الكعبة المشرفة قد حسمت وحدة المكان للمسلمين عبر محور القبلة، فإن «والعصر» يسعى لتحقيق التقائهم في الزمان: تدارك أي تفاوت وتجاوز كل فرقة لتوحيد الأمة تحت ظلال تقويم هجري قمري واحد، متناغم مع أم القرى.'
                          : "Ce verset illustre parfaitement la vocation de Wal-Asr : rassembler les croyants dans l'unité de l'adoration en mettant la plus haute exactitude scientifique au service de la ponctualité des prières et de la méditation du Saint Coran. Si la Ste Kaaba scelle déjà l'unité spatiale des fidèles par la Qibla, Wal-Asr œuvre pour leur convergence temporelle : pallier tout décalage et surmonter toute division afin d'harmoniser la communauté sous l'égide d'un seul et même calendrier lunaire hégirien, au diapason de la Mère des Cités (Umm al-Qurā)."}
                    </Text>

                    {/* Séparateur élégant entre les deux enseignements coraniques */}
                    <View
                      style={{
                        height: 1,
                        backgroundColor: colors.line,
                        marginVertical: 14,
                        opacity: 0.6,
                      }}
                    />

                    {/* Verset complet 10:35 (Yūnus) en arabe avec calligraphie KFGQPCHafs */}
                    <View style={{ paddingVertical: 4, alignItems: 'center' }}>
                      <Text
                        style={{
                          fontFamily: 'KFGQPCHafs',
                          fontSize: 16.5,
                          color: colors.gold,
                          lineHeight: 28,
                          textAlign: 'center',
                          writingDirection: 'rtl',
                        }}
                      >
                        {YUNUS_35_ARABIC}
                      </Text>
                    </View>

                    {/* Traduction intégrale strictement issue du Coran embarqué (FR et EN) */}
                    {lang !== 'ar' && (
                      <Text
                        style={{
                          fontFamily: 'Outfit_400Regular',
                          fontSize: 12,
                          fontStyle: 'italic',
                          lineHeight: 18,
                          color: colors.textSecondary,
                          textAlign: 'center',
                          marginTop: 4,
                        }}
                      >
                        {lang === 'en' ? `« ${YUNUS_35_EN} »` : `« ${YUNUS_35_FR} »`}
                      </Text>
                    )}

                    {/* Ligne de pied du verset : Référence & Actions (comme pour Sourate Āli 'Imrān) */}
                    <View
                      style={{
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.line,
                        paddingTop: 10,
                        marginBottom: 10,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: isRTL ? 'row-reverse' : 'row',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '700',
                            fontFamily: 'Outfit_700Bold',
                            color: colors.gold,
                          }}
                        >
                          {lang === 'ar' ? 'سورة يونس' : 'Sourate Yunus'}
                        </Text>
                        <Text
                          style={{
                            fontFamily: 'Outfit_500Medium',
                            fontSize: 12,
                            color: colors.textMuted,
                          }}
                        >
                          {lang === 'ar' ? '· ١٠:٣٥' : '· 10:35'}
                        </Text>
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        {/* Bouton 1 : Lecture audio Or Wal-Asr 7-stops (Sourate 10, Verset 35) */}
                        <GoldBorderCard
                          borderWidth={1}
                          borderRadius={16}
                          angle="diagonal"
                          glow={isYunusPlaying}
                          innerGradient={true}
                        >
                          <TouchableOpacity
                            style={{
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            onPress={handleYunusPlayToggle}
                            activeOpacity={0.75}
                            accessibilityLabel={isYunusPlaying ? 'Pause' : 'Écouter le verset 10:35'}
                          >
                            <Ionicons
                              name={isYunusLoading ? 'reload' : isYunusPlaying ? 'pause' : 'play'}
                              size={14}
                              color="#081c15"
                              style={!isYunusPlaying && !isYunusLoading ? { marginLeft: 1 } : undefined}
                            />
                          </TouchableOpacity>
                        </GoldBorderCard>

                        {/* Bouton 2 : Ouvrir dans le Saint Coran */}
                        <GoldBorderCard
                          borderWidth={1}
                          borderRadius={16}
                          angle="diagonal"
                          innerBackgroundColor={colors.cardAlt || colors.badgeBg}
                        >
                          <TouchableOpacity
                            style={{
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            onPress={() => {
                              if (onOpenQuranToAyah) {
                                onOpenQuranToAyah(10, 35);
                              }
                            }}
                            activeOpacity={0.75}
                            accessibilityLabel="Lire dans le Saint Coran"
                          >
                            <Ionicons name="book-outline" size={14} color={colors.textPrimary} />
                          </TouchableOpacity>
                        </GoldBorderCard>

                        {/* Bouton 3 : Partager le verset */}
                        <GoldBorderCard
                          borderWidth={1}
                          borderRadius={16}
                          angle="diagonal"
                          innerBackgroundColor={colors.cardAlt || colors.badgeBg}
                        >
                          <TouchableOpacity
                            style={{
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            onPress={() => setYunusShareModalVisible(true)}
                            activeOpacity={0.75}
                            accessibilityLabel="Partager le verset 10:35"
                          >
                            <Ionicons name="share-social-outline" size={14} color={colors.textPrimary} />
                          </TouchableOpacity>
                        </GoldBorderCard>
                      </View>
                    </View>

                    {/* Contexte & Portée du Verset */}
                    <View
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        backgroundColor: isDark ? 'rgba(207, 174, 104, 0.08)' : 'rgba(31, 95, 74, 0.06)',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(207, 174, 104, 0.22)' : 'rgba(31, 95, 74, 0.15)',
                        gap: 5,
                        marginTop: 2,
                      }}
                    >
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 13 }}>💡</Text>
                        <Text
                          style={{
                            fontFamily: 'Outfit_700Bold',
                            fontSize: 12.5,
                            fontWeight: '700',
                            color: colors.gold,
                          }}
                        >
                          {lang === 'en'
                            ? 'Context & Scope of the Verse'
                            : lang === 'ar'
                              ? 'سياق الآية ودلالتها العقدية'
                              : 'Contexte & Portée du Verset'}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontFamily: 'Outfit_400Regular',
                          fontSize: 12,
                          lineHeight: 18,
                          color: isDark ? 'rgba(242, 231, 210, 0.95)' : colors.textPrimary,
                          textAlign: isRTL ? 'right' : 'left',
                        }}
                      >
                        {lang === 'en'
                          ? "This passage poses a universal rhetorical and logical question:\n• The One who possesses the truth and guides others (Allah) has absolute priority to be followed and obeyed.\n• As opposed to any creature, idol, or strayed guide who is itself in need of guidance and incapable of finding its path without external help."
                          : lang === 'ar'
                            ? "يطرح هذا المقطع القرآني برهاناً عقلياً ومنطقياً قاطعاً:\n• فالذي يملك الحق ويهدي إليه سبحانه هو الأحق بالاتباع والطاعة المطلقة.\n• بخلاف المخلوقات والشركاء الذين لا يملكون لأنفسهم نفعاً ولا ضراً، بل هم مفتقرون إلى من يهديهم ولا يهتدون إلا بإرشاد غيرهم."
                            : "Ce passage pose une question rhétorique et logique universelle :\n• Celui qui possède la vérité et guide autrui (Allah) a la priorité absolue pour être suivi et obéi.\n• Par opposition à toute créature, idole ou guide égaré qui est lui-même dans le besoin d'être guidé et incapable de trouver sa voie sans aide extérieure."}
                      </Text>
                    </View>

                    {/* Bouton pour replier */}
                    <TouchableOpacity
                      onPress={toggleVocationExpand}
                      style={styles.aboutCollapseBottomBtn}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.aboutCollapseBottomText, { color: isDark ? colors.gold : colors.emerald }]}>
                        {lang === 'ar'
                          ? '▲ طي الرسالة والتقاء الأمة'
                          : lang === 'en'
                            ? '▲ Collapse Universal Calling'
                            : '▲ Réduire la vocation universelle'}
                      </Text>
                    </TouchableOpacity>
                  </GoldBorderCard>
                )}


                {/* Modal de Partage du Verset 3:103 (Āli 'Imrān) */}
                <VerseShareModal
                  visible={aliImranShareModalVisible}
                  surahNumber={3}
                  ayahNumber={103}
                  arabicText={ALI_IMRAN_103_ARABIC}
                  translationFr={ALI_IMRAN_103_FR}
                  translationEn={ALI_IMRAN_103_EN}
                  language={lang}
                  onClose={() => setAliImranShareModalVisible(false)}
                />

                {/* Modal de Partage du Verset 10:35 (Yūnus) */}
                <VerseShareModal
                  visible={yunusShareModalVisible}
                  surahNumber={10}
                  ayahNumber={35}
                  arabicText={YUNUS_35_ARABIC}
                  translationFr={YUNUS_35_FR}
                  translationEn={YUNUS_35_EN}
                  language={lang}
                  onClose={() => setYunusShareModalVisible(false)}
                />

                {/* ── CTA BOUTON GOLD BORDER : MOTEURS SCIENTIFIQUES & GÉODÉSIE ── */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={12}
                  angle="horizontal"
                  innerBackgroundColor={isDark ? colors.card : colors.cardAlt}
                  style={{ marginTop: 10 }}
                >
                  <TouchableOpacity
                    style={[styles.aboutCtaBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
                    onPress={toggleEnginesExpand}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="hardware-chip-outline" size={16} color={colors.gold} />
                    <Text
                      style={[
                        styles.aboutCtaBtnText,
                        {
                          color: isDark ? '#F2E7D2' : colors.textPrimary,
                          textAlign: isRTL ? 'right' : 'left',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {lang === 'en'
                        ? 'SCIENTIFIC ENGINES & GEODESY'
                        : lang === 'ar'
                          ? 'المحركات العلمية والفلكية'
                          : 'MOTEURS SCIENTIFIQUES & GÉODÉSIE'}
                    </Text>
                    <Ionicons
                      name={isEnginesExpanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={colors.gold}
                    />
                  </TouchableOpacity>
                </GoldBorderCard>

                {/* Contenu Déployable : Moteurs de calcul scientifiques avec bordure Thème Gold Wal-Asr */}
                {isEnginesExpanded && (
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={18}
                    angle="diagonal"
                    innerBackgroundColor={colors.card}
                    style={{ width: '100%', marginTop: 6 }}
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
                              : "Algorithme officiel du Royaume d'Arabie Saoudite (Cité du Roi Abdulaziz KACST) en droite ligne avec la Ste Kaaba à La Mecque, avec vérification dynamique et suivi des 12 cycles lunaires."}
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
                              : "Cap grand-cercle vers la Ste Kaaba fusionné avec les capteurs magnétiques et accélérométriques pour un guidage tactile avec retour haptique."}
                        </Text>
                      </View>
                    </View>

                    {/* Bouton pour replier */}
                    <TouchableOpacity
                      onPress={toggleEnginesExpand}
                      style={styles.aboutCollapseBottomBtn}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.aboutCollapseBottomText, { color: isDark ? colors.gold : colors.emerald }]}>
                        {lang === 'ar'
                          ? '▲ طي المحركات العلمية'
                          : lang === 'en'
                            ? '▲ Collapse Scientific Engines'
                            : '▲ Réduire les moteurs scientifiques'}
                      </Text>
                    </TouchableOpacity>
                  </GoldBorderCard>
                )}


                {/* Section Corrélation Coranique : La Direction de la Qibla (l'Espace) et le Temps */}
                <QuranSpaceTimeCorrelationCard language={lang} />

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
          </ScrollView>

          {/* VOICE PICKER OVERLAY */}
          {voicePickerPrayer && (
            <View style={[styles.voicePickerOverlay, { backgroundColor: colors.bgSecondary }]}>
              {/* Header */}
              <View style={[styles.voicePickerHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <TouchableOpacity
                  onPress={() => {
                    stopAudioPreview();
                    setPlayingPrayerKey(null);
                    setVoicePickerPrayer(null);
                  }}
                  style={styles.voicePickerBackBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={20} color={colors.sectionBadgeIcon} />
                </TouchableOpacity>

                <View style={[styles.voicePickerHeaderTitles, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.voicePickerTitle, isRTL && { textAlign: 'right' }]}>
                    {i18n.audioSelectVoiceTitle}
                  </Text>
                  <Text style={[styles.voicePickerSub, isRTL && { textAlign: 'right' }]}>
                    {PRAYER_NAMES_MAP[lang]?.[voicePickerPrayer] || voicePickerPrayer}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    stopAudioPreview();
                    setPlayingPrayerKey(null);
                    setVoicePickerPrayer(null);
                  }}
                  style={styles.voicePickerCloseBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color={colors.sectionBadgeIcon} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 16, paddingBottom: scrollBottomPadding }}
                showsVerticalScrollIndicator={false}
              >
                {/* Option: Appliquer cette voix à toutes les prières (masqué pour le Fajr car ses adhans sont spécifiques) */}
                {(() => {
                  const isFajrPicker = voicePickerPrayer === 'fajr';
                  if (isFajrPicker) return null;
                  const currentSelectedVoice =
                    localSettings.adhanAudio.prayerSounds?.[voicePickerPrayer] ||
                    localSettings.adhanAudio.soundType ||
                    'makkah';
                  return (
                    <TouchableOpacity
                      style={{ marginBottom: 14 }}
                      onPress={() => {
                        setPrayerVoice(voicePickerPrayer, currentSelectedVoice, true);
                        alert(
                          lang === 'en'
                            ? 'Voice applied to all regular prayers!'
                            : lang === 'ar'
                            ? 'تم تطبيق الصوت على كافة الصلوات العادية!'
                            : "Voix appliquée à l'ensemble des prières !"
                        );
                      }}
                      activeOpacity={0.8}
                    >
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={12}
                        angle="horizontal"
                        innerBackgroundColor={colors.badgeBg}
                        contentStyle={[styles.applyAllBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
                      >
                        <Ionicons name="duplicate-outline" size={17} color={colors.sectionBadgeIcon} />
                        <Text style={styles.applyAllBtnText}>
                          {i18n.audioApplyToAllPrayers}
                        </Text>
                      </GoldBorderCard>
                    </TouchableOpacity>
                  );
                })()}

                {/* Titre dynamique et catalogue filtré : Adhans spécifiques au Fajr vs Voix de l'Adhan standard */}
                {(() => {
                  const isFajrPicker = voicePickerPrayer === 'fajr';
                  const sectionTitle = isFajrPicker
                    ? (lang === 'ar'
                        ? 'أصوات أذان الفجر (الصلاة خير من النوم)'
                        : lang === 'en'
                          ? 'Fajr Adhans (As-Salatu Khayrun Minan-Nawm)'
                          : 'Adhans du Fajr (avec « As-Salatu Khayrun Minan-Nawm »)')
                    : i18n.audioMuadhinTitle;

                  const deletedVoices = localSettings.adhanAudio.deletedVoices || [];
                  const replacedVoices = localSettings.adhanAudio.replacedVoices || {};

                  const allCategoryVoices = isFajrPicker
                    ? SOUND_CATALOG.filter((s) => s.category === 'fajr')
                    : SOUND_CATALOG.filter((s) => s.category === 'standard');

                  const filteredCatalog = allCategoryVoices.filter((s) => !deletedVoices.includes(s.key));
                  const hiddenCategoryVoices = allCategoryVoices.filter((s) => deletedVoices.includes(s.key));

                  return (
                    <>
                      <Text style={[styles.sectionTitle, { marginTop: 4, marginBottom: 10 }]}>
                        {sectionTitle}
                      </Text>
                      <View style={styles.soundTypesContainer}>
                        {filteredCatalog.map((s) => {
                          const isSelected =
                            (localSettings.adhanAudio.prayerSounds?.[voicePickerPrayer] ||
                              (isFajrPicker ? (localSettings.adhanAudio.fajrSoundType || 'fajr_makkah') : undefined) ||
                              localSettings.adhanAudio.soundType ||
                              (isFajrPicker ? 'fajr_makkah' : 'makkah')) === s.key;
                          const isPlaying = currentlyPlayingKey === s.key;
                          const replacedInfo = replacedVoices[s.key];
                          const stdInfo =
                            STANDARD_VOICES_I18N[lang]?.[s.key] ||
                            STANDARD_VOICES_I18N['fr'][s.key] || { label: s.label, sub: s.sub };

                    return (
                      <TouchableOpacity
                        key={s.key}
                        onPress={() => setPrayerVoice(voicePickerPrayer, s.key, false)}
                        activeOpacity={0.8}
                      >
                        <GoldBorderCard
                          borderWidth={isSelected ? 1.8 : 1}
                          borderRadius={14}
                          angle="diagonal"
                          glow={isSelected}
                          innerBackgroundColor={
                            isSelected
                              ? colors.badgeBg
                              : colors.card
                          }
                          contentStyle={{ padding: 12 }}
                        >
                          <View style={[styles.soundCardRow, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Ionicons
                              name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                              size={20}
                              color={isSelected ? colors.borderGold : colors.textMuted}
                            />
                            <View style={[styles.soundLeft, isRTL && { marginRight: 0, marginLeft: 10, alignItems: 'flex-end' }]}>
                              <Text style={[styles.soundLabel, isSelected && { color: colors.sectionBadgeText }]}>
                                {replacedInfo ? replacedInfo.name : stdInfo.label}
                              </Text>
                              <Text style={[styles.soundSub, isSelected && { color: colors.sectionBadgeText }]}>
                                {replacedInfo ? stdInfo.label : stdInfo.sub}
                              </Text>
                              {replacedInfo && (
                                <View style={[styles.replacedVoiceBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                                  <Ionicons name="sparkles" size={11} color={colors.gold} />
                                  <Text style={styles.replacedVoiceBadgeText} numberOfLines={1}>
                                    {i18n.audioReplacedBadge} {replacedInfo.name}
                                  </Text>
                                </View>
                              )}
                            </View>

                            <TouchableOpacity
                              style={[
                                styles.playStopBtn,
                                isSelected && styles.playStopBtnSelected,
                                isPlaying && styles.playStopBtnActive,
                                isRTL && { flexDirection: 'row-reverse' },
                              ]}
                              onPress={() => {
                                setPlayingPrayerKey(null);
                                toggleAudioPreview(s.key, replacedInfo?.uri);
                              }}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Ionicons
                                name={isPlaying ? 'stop' : 'play'}
                                size={14}
                                color={isPlaying ? colors.sectionBadgeIcon : (isSelected ? colors.sectionBadgeIcon : (isDark ? colors.textPrimary : colors.emerald))}
                              />
                              <Text
                                style={[
                                  styles.playStopText,
                                  isSelected && !isPlaying && { color: colors.sectionBadgeText },
                                  isPlaying && styles.playStopTextActive,
                                ]}
                                numberOfLines={1}
                              >
                                {isPlaying ? i18n.audioStopBtn : i18n.audioPlayBtn}
                              </Text>
                            </TouchableOpacity>
                          </View>

                          {/* Curseur dynamique lors de l'écoute */}
                          {isPlaying && (
                            <AudioScrubberBar
                              positionSec={audioProgress.positionSec}
                              durationSec={audioProgress.durationSec}
                              onSeek={seekAudioPreview}
                              onSkip={skipAudioPreview}
                              isRTL={isRTL}
                              accentColor={isSelected ? colors.goldLight : (isDark ? colors.borderGold : colors.emerald)}
                              isDark={isDark}
                              isOnAccentBg={isSelected}
                            />
                          )}

                          {/* Actions: Remplacer / Rétablir / Supprimer */}
                          <View
                            style={[
                              styles.catalogItemActionsRow,
                              isSelected && {
                                borderTopColor: isDark
                                  ? 'rgba(207, 174, 104, 0.35)'
                                  : 'rgba(242, 231, 210, 0.35)',
                              },
                              isRTL && { flexDirection: 'row-reverse' },
                            ]}
                          >
                            <TouchableOpacity
                              style={[
                                styles.catalogItemActionBtn,
                                isSelected && styles.catalogItemActionBtnSelected,
                                isRTL && { flexDirection: 'row-reverse' },
                              ]}
                              onPress={() => handleReplaceCatalogVoice(s.key)}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              activeOpacity={0.7}
                            >
                              <Ionicons
                                name="swap-horizontal"
                                size={13}
                                color={isSelected ? colors.sectionBadgeIcon : (isDark ? colors.textPrimary : colors.emerald)}
                              />
                              <Text
                                style={[
                                  styles.catalogItemActionBtnText,
                                  isSelected && { color: colors.sectionBadgeText },
                                ]}
                              >
                                {i18n.audioReplaceVoice}
                              </Text>
                            </TouchableOpacity>

                            {replacedInfo && (
                              <TouchableOpacity
                                style={[
                                  styles.catalogItemActionBtn,
                                  isSelected && styles.catalogItemActionBtnSelected,
                                  isRTL && { flexDirection: 'row-reverse' },
                                ]}
                                onPress={() => handleRestoreOriginalVoice(s.key)}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                activeOpacity={0.7}
                              >
                                <Ionicons name="arrow-undo-outline" size={13} color={colors.gold} />
                                <Text style={[styles.catalogItemActionBtnText, { color: colors.gold }]}>{i18n.audioRestoreVoice}</Text>
                              </TouchableOpacity>
                            )}

                            <TouchableOpacity
                              style={[
                                styles.catalogItemActionBtn,
                                isSelected && styles.catalogItemActionBtnSelected,
                                isRTL && { flexDirection: 'row-reverse' },
                              ]}
                              onPress={() => handleDeleteCatalogVoice(s.key, stdInfo.label)}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              activeOpacity={0.7}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={13}
                                color={isSelected ? colors.sectionBadgeIcon : colors.textSecondary}
                              />
                              <Text
                                style={[
                                  styles.catalogItemActionBtnText,
                                  { color: isSelected ? colors.sectionBadgeText : colors.textSecondary },
                                ]}
                              >
                                {i18n.audioDeleteVoice}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </GoldBorderCard>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Section des voix supprimées / masquées avec restauration */}
                {hiddenCategoryVoices.length > 0 && (
                  <View style={styles.hiddenVoicesSection}>
                    <View style={[styles.hiddenVoicesHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Text style={styles.hiddenVoicesTitle}>
                        {i18n.audioDeletedVoicesSection} ({hiddenCategoryVoices.length})
                      </Text>
                      <TouchableOpacity
                        style={[styles.restoreAllBtn, isRTL && { flexDirection: 'row-reverse' }]}
                        onPress={handleRestoreAllDeletedVoices}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="refresh-outline" size={13} color={colors.gold} />
                        <Text style={styles.restoreAllBtnText}>{i18n.audioRestoreAllBtn}</Text>
                      </TouchableOpacity>
                    </View>

                    {hiddenCategoryVoices.map((hv) => {
                      const hvInfo = STANDARD_VOICES_I18N[lang]?.[hv.key] || STANDARD_VOICES_I18N['fr'][hv.key] || { label: hv.label };
                      return (
                        <View key={hv.key} style={[styles.hiddenVoiceItem, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text style={[styles.hiddenVoiceLabel, isRTL && { textAlign: 'right' }]}>{hvInfo.label}</Text>
                          <TouchableOpacity
                            style={[styles.restoreItemBtn, isRTL && { flexDirection: 'row-reverse' }]}
                            onPress={() => handleRestoreDeletedVoice(hv.key)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="arrow-undo-outline" size={13} color={colors.gold} />
                            <Text style={styles.restoreItemBtnText}>{i18n.audioRestoreItemBtn}</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            );
          })()}

                {/* Audio Personnalisé */}
                <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 10 }]}>
                  {i18n.audioCustomTitle}
                </Text>
                {localSettings.adhanAudio.customAudio ? (
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={14}
                    angle="diagonal"
                    innerBackgroundColor={colors.card}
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
                          onPress={() => {
                            setPlayingPrayerKey(null);
                            toggleAudioPreview('custom', localSettings.adhanAudio.customAudio?.uri);
                          }}
                        >
                          <Ionicons
                            name={currentlyPlayingKey === 'custom' ? 'stop' : 'play'}
                            size={14}
                            color={currentlyPlayingKey === 'custom' ? colors.sectionBadgeIcon : (isDark ? colors.textPrimary : colors.emerald)}
                          />
                          <Text
                            style={[
                              styles.playStopText,
                              currentlyPlayingKey === 'custom' && styles.playStopTextActive,
                            ]}
                            numberOfLines={1}
                          >
                            {currentlyPlayingKey === 'custom' ? i18n.audioStopBtn : i18n.audioPlayBtn}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.soundSelectBtn,
                            localSettings.adhanAudio.prayerSounds?.[voicePickerPrayer] === 'custom' &&
                              styles.soundSelectBtnActive,
                          ]}
                          onPress={() => setPrayerVoice(voicePickerPrayer, 'custom', false)}
                        >
                          <Text
                            style={[
                              styles.soundSelectText,
                              localSettings.adhanAudio.prayerSounds?.[voicePickerPrayer] === 'custom' &&
                                styles.soundSelectTextActive,
                            ]}
                            numberOfLines={1}
                          >
                            {localSettings.adhanAudio.prayerSounds?.[voicePickerPrayer] === 'custom'
                              ? i18n.audioCustomSelected
                              : i18n.audioApplyToPrayer}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.trashBtn}
                          onPress={handleRemoveCustomAudio}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {currentlyPlayingKey === 'custom' && (
                      <AudioScrubberBar
                        positionSec={audioProgress.positionSec}
                        durationSec={audioProgress.durationSec}
                        onSeek={seekAudioPreview}
                        onSkip={skipAudioPreview}
                        isRTL={isRTL}
                        accentColor={isDark ? colors.borderGold : colors.emerald}
                        isDark={isDark}
                        isOnAccentBg={false}
                      />
                    )}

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
              </ScrollView>
            </View>
          )}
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
  themeCycleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: isDark ? '#000' : '#835E24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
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
    color: colors.badgeBg,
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
    backgroundColor: colors.badgeBg,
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
    color: colors.gold,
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
    color: colors.textPrimary,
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
  aboutCtaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  aboutCtaBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.6,
    flex: 1,
    marginHorizontal: 8,
  },
  aboutCollapseBottomBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  aboutCollapseBottomText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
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
    paddingTop: 14,
  },
  tabContent: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
    marginBottom: -4,
    letterSpacing: 0.3,
    textAlign: isRTL ? 'right' : 'left',
  },
  sectionHelp: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    marginTop: -4,
    marginBottom: 0,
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
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offsetValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? '#F2E7D2' : colors.emerald,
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
    backgroundColor: colors.badgeBg,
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
  soundCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.emeraldTint,
    borderWidth: 1,
    borderColor: isDark ? colors.borderGold : colors.emeraldMuted,
    flexShrink: 0,
  },
  playStopBtnSelected: {
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: colors.borderGold,
  },
  playStopBtnActive: {
    backgroundColor: colors.badgeBg,
    borderColor: colors.borderGold,
  },
  playStopText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: isDark ? colors.textPrimary : colors.emerald,
  },
  playStopTextActive: {
    color: colors.sectionBadgeText,
  },
  replacedVoiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.goldMuted,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
    alignSelf: 'flex-start',
    borderWidth: 0.8,
    borderColor: colors.borderGold,
  },
  replacedVoiceBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    color: colors.gold,
  },
  catalogItemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  catalogItemActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 6,
    backgroundColor: colors.emeraldTint,
    borderWidth: 0.8,
    borderColor: colors.emeraldMuted,
  },
  catalogItemActionBtnSelected: {
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: colors.borderGold,
  },
  catalogItemActionBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: isDark ? colors.textPrimary : colors.emerald,
  },
  hiddenVoicesSection: {
    marginTop: 18,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  hiddenVoicesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  hiddenVoicesTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: colors.textPrimary,
  },
  restoreAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.goldMuted,
  },
  restoreAllBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: colors.gold,
  },
  hiddenVoiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 0.8,
    borderTopColor: colors.line,
  },
  hiddenVoiceLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    color: colors.textSecondary,
    flex: 1,
    marginRight: 8,
  },
  restoreItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.goldMuted,
  },
  restoreItemBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: colors.gold,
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
    backgroundColor: colors.emeraldTint,
    borderWidth: 0.8,
    borderColor: colors.cardBorder,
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
  reminderChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  reminderChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderChipActive: {
    backgroundColor: colors.badgeBg,
    borderColor: colors.borderGold,
  },
  reminderChipInactive: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
  },
  reminderChipText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  reminderChipTextActive: {
    color: colors.sectionBadgeText,
  },
  reminderChipTextInactive: {
    color: colors.textSecondary,
  },
  healthCardContent: {
    padding: 14,
    gap: 12,
  },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    gap: 10,
  },
  healthRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  healthTextCol: {
    flex: 1,
  },
  healthActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.goldMuted,
    borderWidth: 1,
    borderColor: colors.borderGold,
    flexShrink: 0,
    alignSelf: 'center',
  },
  healthActionText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.gold,
  },
  healthTitleText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: colors.textPrimary,
  },
  healthSubText: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    color: colors.textSecondary,
    marginTop: 2,
  },
  testButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  testButtonHalf: {
    flex: 1,
  },
  volumeNoticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginTop: 10,
    backgroundColor: isDark ? 'rgba(207, 174, 104, 0.08)' : colors.emeraldTint,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(207, 174, 104, 0.2)' : colors.emeraldMuted,
  },
  volumeNoticeText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    color: isDark ? 'rgba(242, 231, 210, 0.85)' : colors.textSecondary,
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bgSecondary,
  },
  saveBtn: {
    backgroundColor: colors.badgeBg,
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
    color: isDark ? colors.emeraldLight : colors.emerald,
    fontVariant: ['tabular-nums'],
  },
  gpsRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.badgeBg,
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
    marginBottom: 0,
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
    backgroundColor: colors.badgeBg,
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
    backgroundColor: colors.emeraldMuted,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 2,
  },
  manualCopyBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: isDark ? '#F2E7D2' : colors.emerald,
  },
  manualApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.badgeBg,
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
  // Dedicated prayer & night cards styles
  prayerCardInner: {
    padding: 12,
  },
  prayerCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prayerCardTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  prayerCardTitleDisabled: {
    color: colors.textMuted,
    opacity: 0.6,
  },
  prayerCardBody: {
    marginTop: 10,
  },
  prayerCardDivider: {
    height: 1,
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
    marginBottom: 10,
  },
  prayerSystemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(242, 231, 210, 0.06)' : colors.emeraldTint,
  },
  prayerSystemBadgeText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    color: isDark ? '#F2E7D2' : colors.emerald,
    flex: 1,
  },
  prayerAudioModeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  prayerAudioModeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  prayerAudioModeBtnActive: {
    backgroundColor: colors.badgeBg,
    borderColor: colors.borderGold,
  },
  prayerAudioModeBtnInactive: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
  },
  prayerAudioModeText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  prayerAudioModeTextActive: {
    color: colors.sectionBadgeText,
  },
  prayerAudioModeTextInactive: {
    color: colors.textSecondary,
  },
  prayerVoiceContainer: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: isDark ? colors.card : colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    padding: 2,
  },
  prayerVoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 8,
    width: '100%',
  },
  prayerScrubberWrapper: {
    width: '100%',
    paddingHorizontal: 6,
    paddingBottom: 6,
    paddingTop: 2,
  },
  prayerVoicePrefix: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    color: colors.textMuted,
  },
  prayerVoiceLabel: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 1,
  },
  prayerVoiceActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  prayerModifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.badgeBg,
    borderWidth: 1,
    borderColor: colors.borderGold,
    flexShrink: 0,
  },
  prayerModifyBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.sectionBadgeText,
    paddingRight: 2,
  },
  voicePickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
  },
  voicePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgPrimary,
  },
  voicePickerHeaderTitles: {
    flex: 1,
    marginHorizontal: 10,
  },
  voicePickerTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  voicePickerSub: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    color: colors.emerald,
    marginTop: 2,
  },
  voicePickerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.badgeBg,
    borderWidth: 1,
    borderColor: colors.borderGold,
  },
  voicePickerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.badgeBg,
    borderWidth: 1,
    borderColor: colors.borderGold,
  },
  applyAllBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
  },
  applyAllBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: colors.sectionBadgeText,
  },
});