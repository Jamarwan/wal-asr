import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useFonts } from 'expo-font';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
} from '@expo-google-fonts/outfit';
import {
  StyleSheet,
  View,
  Text,
  Image,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  RefreshControl,
  Platform,
  LayoutAnimation,
  UIManager,
  AppState,
  Animated,
  Easing,
  Linking,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';
import { BANNER_BG1_SVG_LIGHT } from './src/assets/bannerBg1Svg';
import { getHomeBannerXml } from './src/assets/bannersCatalog';
import {
  WALASR_LOGO_DARK_SVG,
  WALASR_LOGO_LIGHT_SVG,
  WALASR_LOGO_AR_CREAM_SVG,
  WALASR_LOGO_AR_PETROL_SVG,
  WALASR_LOGO_PETROL_SVG,
} from './src/assets/walasrLogoSvg';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { PrayerHeroCard } from './src/components/PrayerHeroCard';
import { WeatherCard } from './src/components/WeatherCard';
import { WeatherSummaryCard } from './src/components/WeatherSummaryCard';
import { EphemerisSummaryCard } from './src/components/EphemerisSummaryCard';
import { CalendarCard } from './src/components/CalendarCard';
import { PrayerTimesList } from './src/components/PrayerTimesList';
import { EphemerisCard } from './src/components/EphemerisCard';
import { MoonCard } from './src/components/MoonCard';
import { QiblaCompass } from './src/components/QiblaCompass';
import { TaamudSunQiblaCard } from './src/components/TaamudSunQiblaCard';
import { SettingsModal, GpsDetails } from './src/components/SettingsModal';
import { OnboardingFlow } from './src/components/OnboardingFlow';
import { MihrabSplashScreen } from './src/components/MihrabSplashScreen';
import { SunDetailView } from './src/components/SunDetailView';
import { MoonTabContainer } from './src/components/MoonTabContainer';
import { QuranModal } from './src/components/quran/QuranModal';
import { ZakatView, ZakatModal } from './src/components/zakat/ZakatModal';
import { HeaderShortcutPill } from './src/components/HeaderShortcutPill';
import { QuranMiniPlayer } from './src/components/quran/QuranMiniPlayer';
import { SurahPickerModal } from './src/components/quran/SurahPickerModal';
import { VerseOfTheDayCard } from './src/components/quran/VerseOfTheDayCard';
import { CelestialVerseCard } from './src/components/CelestialVerseCard';
import { WeatherVerseCard } from './src/components/WeatherVerseCard';
import { AlwaysOnDisplayModal } from './src/components/AlwaysOnDisplayModal';
import { AodIcon } from './src/components/AodIcon';
import { aodEventEmitter, getAodModule } from './src/native/AodModule';
import { useQuranAudio } from './src/quran/useQuranAudio';
import {
  togglePlaySingleAyah,
  setCurrentAyah,
  setReciter,
  refreshQuranLockScreenMetadata,
  restoreLastQuranPosition,
} from './src/quran/quranService';
import { normalizeReciterId } from './src/quran/recitersCatalog';
import {
  markPrayerWidgetTimeZoneUnavailable,
  syncPrayerWidget,
} from './src/widget/syncPrayerWidget';
import {
  schedulePrayerNotifications,
  clearPrayerNotificationSchedule,
  requestNotificationPermission,
  promptNotificationReliability,
  syncOngoingPrayerNotification,
} from './src/notifications/prayerNotifications';

// ▶ JOUR/NUIT : nouveaux imports
import DynamicBanner, { DYNAMIC_BANNER_HEIGHT } from './src/components/DynamicBanner';
import { GoldBorderCard } from './src/components/GoldBorderCard';

import { getPrayerTimesForLocation } from './src/lib/prayerService';
import { calculateEphemeris } from './src/lib/ephemeris';
import { formatHijriUmmAlQura } from './src/lib/hijri';
import { fetchCurrentWeather, CurrentWeather } from './src/lib/weatherService';
import {
  AppSettings,
  ThemeModeKey,
  GoldThemeKey,
  getSettings,
  saveSettings,
  loadSettingsFromStorage,
  getCityDisplayName,
  localizeCityName,
} from './src/lib/settingsService';
import { WALASR_GOLD_PALETTE } from './src/theme/colors';
import {
  getLocationDateParts,
  isValidIanaTimeZone,
  utcOffsetSecondsAt,
} from './src/lib/timeZoneUtils';
import {
  SupportedLanguage,
  getTranslation,
  toArabicDigits,
} from './src/lib/i18n/translations';

// En Nouvelle Architecture (Fabric), les animations de layout sont actives par défaut.
if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  (UIManager as any).setLayoutAnimationEnabledExperimental
) {
  (UIManager as any).setLayoutAnimationEnabledExperimental(true);
}

type Tab = 'dashboard' | 'prayers' | 'weather' | 'ephemeris' | 'moon' | 'qibla' | 'zakat';

// ▶ Hauteur de la bannière d'en-tête (ajuste cette valeur pour la agrandir / réduire)
const HEADER_HEIGHT = DYNAMIC_BANNER_HEIGHT;
// ▶ Petit espace entre la barre d'état et la bannière
const HEADER_TOP_GAP = 4;

function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function safeTimeoutFetch(url: string, timeoutMs = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// Borne un appel natif ou réseau qui pourrait ne jamais répondre (l'acquisition GPS resterait alors bloquée)
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}

async function resolveLocationTelemetry(
  coords: {
    latitude: number;
    longitude: number;
    altitude?: number | null;
    accuracy?: number | null;
    heading?: number | null;
    speed?: number | null;
  },
  lang: SupportedLanguage,
  timestamp: number = Date.now()
): Promise<GpsDetails> {
  let detectedCity = '';
  let district = '';
  let region = '';
  let country = '';
  let formattedAddress = '';

  const lat = coords.latitude;
  const lon = coords.longitude;

  // 1. Primary: Multilingual online reverse-geocode via BigDataCloud client API
  // Fully localized into Arabic (دكار، السنغال), French, English with zero API keys
  try {
    const res = await safeTimeoutFetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang}`,
      3500
    );
    if (res.ok) {
      const data = await res.json();
      district = data.locality || '';
      detectedCity = data.city || data.principalSubdivision || '';
      region = data.principalSubdivision || '';
      country = data.countryName || '';

      const parts = [district, detectedCity, country].filter(
        (item, idx, arr) => Boolean(item) && arr.indexOf(item) === idx
      );
      formattedAddress = parts.join(', ');
    }
  } catch (e) {
    // network timeout or offline
  }

  // 2. Secondary fallback: Photon Komoot (OpenStreetMap)
  if (!detectedCity && !district) {
    try {
      const photonRes = await safeTimeoutFetch(
        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`,
        3000
      );
      if (photonRes.ok) {
        const photonJson = await photonRes.json();
        const props = photonJson?.features?.[0]?.properties;
        if (props) {
          if (props.city) detectedCity = props.city;
          if (props.locality || props.district) {
            district = props.locality || props.district;
          }
          if (props.country) country = props.country;
          if (props.state) region = props.state;

          const parts = [props.locality, props.district, props.city, props.country].filter(
            (item, idx, arr) => Boolean(item) && arr.indexOf(item) === idx
          );
          formattedAddress = parts.join(', ');
        }
      }
    } catch (e) { }
  }

  // 3. Tertiary fallback: Native OS geocoder
  if (!detectedCity && !district) {
    try {
      const geocoded = await withTimeout(
        Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }),
        4000
      );
      if (geocoded && geocoded.length > 0) {
        const geo = geocoded[0];
        district = geo.district || geo.subregion || geo.street || '';
        detectedCity = geo.city || geo.subregion || geo.region || '';
        region = geo.region || '';
        country = geo.country || '';
        formattedAddress = [district, detectedCity, country].filter(Boolean).join(', ');
      }
    } catch (e) { }
  }

  const fallbackName =
    lang === 'ar' ? 'الموقع الحالي' : lang === 'en' ? 'Current location' : 'Position actuelle';
  const primaryCity = detectedCity || district || region || fallbackName;

  return {
    latitude: lat,
    longitude: lon,
    altitude: coords.altitude != null ? Math.round(coords.altitude) : null,
    accuracy: coords.accuracy != null ? Number(coords.accuracy.toFixed(1)) : null,
    heading: coords.heading != null ? Math.round(coords.heading) : null,
    speed: coords.speed != null ? Number(coords.speed.toFixed(1)) : null,
    cityName: primaryCity,
    district: district || undefined,
    region: region || undefined,
    country: country || undefined,
    formattedAddress: formattedAddress || primaryCity,
    timestamp,
  };
}

function MainScreen({
  settings,
  onSaveSettings,
}: {
  settings: AppSettings;
  onSaveSettings: (p: Partial<AppSettings>) => void;
}) {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const mainScrollRef = useRef<ScrollView>(null);

  const t = getTranslation(settings.language);
  const isRTL = t.isRTL;

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [hasVisitedMoon, setHasVisitedMoon] = useState(false);
  const previousTabRef = useRef<Tab>('dashboard');
  // Demandes de défilement vers une section précise après navigation depuis les cartes Éphémérides de l'accueil
  const [focusTwilightsRequest, setFocusTwilightsRequest] = useState(0);
  const [focusPhasesRequest, setFocusPhasesRequest] = useState(0);

  const dismissQibla = useCallback(() => {
    if (activeTab === 'qibla') {
      setActiveTab(previousTabRef.current && previousTabRef.current !== 'qibla' ? previousTabRef.current : 'dashboard');
      mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [activeTab]);

  const dismissZakat = useCallback(() => {
    if (activeTab === 'zakat') {
      setActiveTab(previousTabRef.current && previousTabRef.current !== 'zakat' ? previousTabRef.current : 'dashboard');
      mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [activeTab]);

  // ▶ BANNIÈRE D'EN-TÊTE RÉACTIVE AU SCROLL & FOCUS QIBLA / ZAKAT :
  // - Repliée automatiquement en mode focus Qibla ou Zakat (0)
  // - Sur tous les autres onglets : se replie dès qu'on initie le scroll vers le bas (> 20px),
  //   laissant le menu flottant remonter en haut d'écran comme sur Qibla,
  //   et réapparaît en bout de scroll tout en haut (<= 12px).
  const bannerAnim = useRef(new Animated.Value(activeTab === 'qibla' || activeTab === 'zakat' ? 0 : 1)).current;
  const isBannerCollapsedRef = useRef(activeTab === 'qibla' || activeTab === 'zakat');
  const [bannerHeight, setBannerHeight] = useState(0);

  useEffect(() => {
    if (activeTab === 'qibla' || activeTab === 'zakat') {
      isBannerCollapsedRef.current = true;
      Animated.timing(bannerAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // anime la hauteur (layout)
      }).start();
    } else {
      isBannerCollapsedRef.current = false;
      Animated.timing(bannerAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [activeTab, bannerAnim]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (activeTab === 'qibla' || activeTab === 'zakat') return;
      const y = event.nativeEvent.contentOffset.y;

      // Dès qu'on initie le scroll vers le bas : repli fluide de la bannière
      if (y > 20 && !isBannerCollapsedRef.current) {
        isBannerCollapsedRef.current = true;
        Animated.timing(bannerAnim, {
          toValue: 0,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();
      }
      // Dès qu'on remonte et qu'on atteint le bout de scroll (tout en haut) : réapparition de la bannière
      else if (y <= 12 && isBannerCollapsedRef.current) {
        isBannerCollapsedRef.current = false;
        Animated.timing(bannerAnim, {
          toValue: 1,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();
      }
    },
    [activeTab, bannerAnim]
  );

  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [quranModalVisible, setQuranModalVisible] = useState(false);
  const [surahPickerVisible, setSurahPickerVisible] = useState(false);
  const [aodVisible, setAodVisible] = useState(false);
  // Évite de rouvrir l'AOD en boucle si l'utilisateur vient de le fermer pendant la même charge
  const aodDismissedForChargeRef = useRef(false);
  const settingsModalVisibleRef = useRef(false);
  settingsModalVisibleRef.current = settingsModalVisible;
  const quranAudio = useQuranAudio();
  const [floatingDismissed, setFloatingDismissed] = useState(false);
  const [isFloatingPlayerMinimized, setIsFloatingPlayerMinimized] = useState(false);
  const lastActiveSurahAyah = useRef<string | null>(null);

  // Synchronise le récitateur actif de quranService avec les réglages
  useEffect(() => {
    const rId = settings.quranSettings?.reciterId;
    if (rId) {
      setReciter(normalizeReciterId(rId), false);
    }
  }, [settings.quranSettings?.reciterId]);

  // Détection du chargeur (au démarrage, au retour au premier plan et au branchement) pour la Veilleuse OLED (AOD)
  useEffect(() => {
    const aod = getAodModule();
    const checkInitialOrForeground = () => {
      if (!aod || typeof aod.isCharging !== 'function') return;
      aod.isCharging()
        .then((charging) => {
          if (!charging) {
            aodDismissedForChargeRef.current = false;
            return;
          }
          if (
            settings.aodAutoOnCharging &&
            !aodDismissedForChargeRef.current &&
            !settingsModalVisibleRef.current
          ) {
            setAodVisible(true);
          }
        })
        .catch(() => {});
    };

    checkInitialOrForeground();

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkInitialOrForeground();
    });

    const connectSub = aodEventEmitter?.addListener('onPowerConnected', () => {
      aodDismissedForChargeRef.current = false;
      if (settings.aodAutoOnCharging) {
        setAodVisible(true);
      }
    });
    const disconnectSub = aodEventEmitter?.addListener('onPowerDisconnected', () => {
      aodDismissedForChargeRef.current = false;
    });

    return () => {
      appStateSub.remove();
      connectSub?.remove();
      disconnectSub?.remove();
    };
  }, [settings.aodAutoOnCharging]);

  // Re-enable floating player whenever a new recitation starts (unless standalone)
  useEffect(() => {
    if (quranAudio.surahNumber !== null && quranAudio.ayahNumber !== null) {
      if (quranAudio.isStandaloneAyah) {
        setFloatingDismissed(true);
        return;
      }
      const key = `${quranAudio.surahNumber}:${quranAudio.ayahNumber}`;
      if (lastActiveSurahAyah.current !== key) {
        lastActiveSurahAyah.current = key;
        setFloatingDismissed(false);
      }
    }
  }, [quranAudio.surahNumber, quranAudio.ayahNumber, quranAudio.isStandaloneAyah]);

  // Écoute des liens profonds (ex: walasr://quran?surah=2&ayah=152&action=play depuis le widget)
  const initialUrlHandledRef = useRef<boolean>(false);
  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      try {
        if (url.startsWith('walasr://quran')) {
          const matchSurah = url.match(/[?&]surah=(\d+)/);
          const matchAyah = url.match(/[?&]ayah=(\d+)/);
          const matchAction = url.match(/[?&]action=([^&]+)/);

          const sNum = matchSurah ? parseInt(matchSurah[1], 10) : 1;
          const aNum = matchAyah ? parseInt(matchAyah[1], 10) : 1;
          const act = matchAction ? matchAction[1] : 'open';

          if (act === 'play') {
            togglePlaySingleAyah(sNum, aNum);
          } else {
            setFloatingDismissed(false);
            setQuranModalVisible(true);
            setCurrentAyah(sNum, aNum);
          }
        }
      } catch (err) {
        console.warn('[App] Deep link error:', err);
      }
    };

    if (!initialUrlHandledRef.current) {
      initialUrlHandledRef.current = true;
      Linking.getInitialURL().then((url) => {
        if (url) handleUrl(url);
      });
    }

    const sub = Linking.addEventListener('url', (e) => handleUrl(e.url));
    return () => sub.remove();
  }, []);

  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());

  const androidStatusBarHeight = StatusBar.currentHeight ?? 0;
  // Le SafeAreaView ne gère plus le haut (edges={['left','right']}) :
  // on applique ici l'inset du notch / barre d'état + un petit espace.
  const topPadding = insets.top + HEADER_TOP_GAP;

  // Global Keep Awake if set to 'always'
  useEffect(() => {
    if (settings.keepAwakeMode === 'always') {
      activateKeepAwakeAsync('wal_asr_global').catch(() => { });
    } else {
      deactivateKeepAwake('wal_asr_global').catch(() => { });
    }
    return () => {
      deactivateKeepAwake('wal_asr_global').catch(() => { });
    };
  }, [settings.keepAwakeMode]);

  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lon: number;
    cityName: string;
  } | null>(null);
  const [gpsDetails, setGpsDetails] = useState<GpsDetails | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const lastLocRef = useRef<Location.LocationObject | null>(null);
  const lastGeocodedCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastWeatherCoordsRef = useRef<{ lat: number; lon: number; cityName?: string } | null>(null);
  const weatherRequestIdRef = useRef(0);
  const isGeocodingRef = useRef<boolean>(false);
  const settingsLanguageRef = useRef(settings.language);

  useEffect(() => {
    settingsLanguageRef.current = settings.language;
  }, [settings.language]);

  // Restore cached GPS details on launch so coordinates are visible in 0ms
  useEffect(() => {
    AsyncStorage.getItem('wal_asr_cached_gps_details').then((val) => {
      if (val) {
        try {
          const cached: GpsDetails = JSON.parse(val);
          if (cached && typeof cached.latitude === 'number' && typeof cached.longitude === 'number') {
            setGpsDetails((prev) => prev || cached);
            setGpsCoords((prev) => prev || {
              lat: cached.latitude,
              lon: cached.longitude,
              cityName: cached.cityName || 'Position actuelle',
            });
          }
        } catch { }
      }
    }).catch(() => { });
  }, []);

  // Ref plutôt que dépendance : sinon chaque nouvelle position recrée le callback et relance l'acquisition en boucle
  const gpsDetailsRef = useRef<GpsDetails | null>(null);
  useEffect(() => {
    gpsDetailsRef.current = gpsDetails;
  }, [gpsDetails]);

  const requestGpsLocation = useCallback(async () => {
    try {
      setIsLocating(true);
      setGpsError(null);

      // Lecture sans fenêtre système d'abord : la demande peut rester sans réponse si l'autorisation est déjà accordée
      let status: string = await withTimeout(Location.getForegroundPermissionsAsync(), 3000)
        .then((p) => p.status)
        .catch(() => 'undetermined');
      if (status !== 'granted') {
        status = await withTimeout(Location.requestForegroundPermissionsAsync(), 30000)
          .then((p) => p.status)
          .catch(() => 'timeout');
      }
      if (status === 'timeout') {
        setGpsError('Autorisation localisation sans réponse');
        setIsLocating(false);
        return;
      }
      if (status !== 'granted') {
        setGpsError('Autorisation localisation refusée dans Android');
        setIsLocating(false);
        return;
      }

      const servicesEnabled = await withTimeout(Location.hasServicesEnabledAsync(), 3000).catch(() => true);
      if (!servicesEnabled) {
        setGpsError('Services de localisation désactivés sur le mobile');
        setIsLocating(false);
        return;
      }

      if (Platform.OS === 'android') {
        try {
          await withTimeout(Location.enableNetworkProviderAsync(), 4000);
        } catch { }
      }

      const fallbackName = settingsLanguageRef.current === 'ar' ? 'الموقع الحالي' : settingsLanguageRef.current === 'en' ? 'Current location' : 'Position actuelle';

      // 1. Instant fix from last known hardware position (<50ms)
      try {
        const lastKnown = await withTimeout(Location.getLastKnownPositionAsync(), 3000);
        if (lastKnown && lastKnown.coords) {
          lastLocRef.current = lastKnown;
          setGpsCoords((prev) => {
            if (prev) return prev;
            return {
              lat: lastKnown.coords.latitude,
              lon: lastKnown.coords.longitude,
              cityName: fallbackName,
            };
          });
          setGpsDetails((prev) => {
            if (prev) return prev;
            return {
              latitude: lastKnown.coords.latitude,
              longitude: lastKnown.coords.longitude,
              altitude: lastKnown.coords.altitude != null ? Math.round(lastKnown.coords.altitude) : null,
              accuracy: lastKnown.coords.accuracy != null ? Number(lastKnown.coords.accuracy.toFixed(1)) : null,
              heading: lastKnown.coords.heading != null ? Math.round(lastKnown.coords.heading) : null,
              speed: lastKnown.coords.speed != null ? Number(lastKnown.coords.speed.toFixed(1)) : null,
              cityName: fallbackName,
              formattedAddress: fallbackName,
              timestamp: lastKnown.timestamp,
            };
          });
        }
      } catch { }

      // 2. Fresh location with fast balanced accuracy (Play Services fused provider, works indoors & outdoors)
      let loc: Location.LocationObject | null = null;
      try {
        loc = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Délai expiré')), 4000)
          ),
        ]);
      } catch (e) {
        if (!lastLocRef.current) {
          try {
            loc = await Promise.race([
              Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('Délai expiré pour la localisation GPS')), 6000)
              ),
            ]);
          } catch { }
        }
      }

      if (loc && loc.coords) {
        lastLocRef.current = loc;
        lastGeocodedCoordsRef.current = { lat: loc.coords.latitude, lon: loc.coords.longitude };

        const details = await withTimeout(
          resolveLocationTelemetry(loc.coords, settingsLanguageRef.current, loc.timestamp),
          12000
        ).catch(() => ({
          latitude: loc!.coords.latitude,
          longitude: loc!.coords.longitude,
          altitude: loc!.coords.altitude != null ? Math.round(loc!.coords.altitude) : null,
          accuracy: loc!.coords.accuracy != null ? Number(loc!.coords.accuracy.toFixed(1)) : null,
          heading: loc!.coords.heading != null ? Math.round(loc!.coords.heading) : null,
          speed: loc!.coords.speed != null ? Number(loc!.coords.speed.toFixed(1)) : null,
          cityName: fallbackName,
          formattedAddress: fallbackName,
          timestamp: loc!.timestamp,
        }));
        setGpsDetails(details);
        setGpsCoords({
          lat: loc.coords.latitude,
          lon: loc.coords.longitude,
          cityName: details.cityName,
        });
        AsyncStorage.setItem('wal_asr_cached_gps_details', JSON.stringify(details)).catch(() => { });
      } else if (!lastLocRef.current && !gpsDetailsRef.current) {
        setGpsError('Position satellite non disponible');
      }
    } catch (e: any) {
      console.log('GPS Error:', e);
      if (!lastLocRef.current && !gpsDetailsRef.current) {
        setGpsError(e?.message || 'Erreur acquisition satellite');
      }
    } finally {
      setIsLocating(false);
    }
  }, []);

  const activeLat =
    settings.locationMode === 'city'
      ? settings.selectedCity.latitude
      : (gpsCoords?.lat ?? settings.selectedCity.latitude);

  const activeLon =
    settings.locationMode === 'city'
      ? settings.selectedCity.longitude
      : (gpsCoords?.lon ?? settings.selectedCity.longitude);

  const fallbackLocationName =
    settings.language === 'ar' ? 'الموقع الحالي' : settings.language === 'en' ? 'Current location' : 'Position actuelle';

  const activeCityName: string =
    settings.locationMode === 'city'
      ? (getCityDisplayName(settings.selectedCity, settings.language) || fallbackLocationName)
      : (localizeCityName(gpsCoords?.cityName || settings.selectedCity.name, settings.language) || fallbackLocationName);

  const [weather, setWeather] = useState<CurrentWeather>({
    tempC: 0,
    feelsLikeC: 0,
    description: 'Données météo indisponibles',
    conditionCode: 800,
    humidity: 0,
    windKph: 0,
    windDirectionDeg: 0,
    precipitationProbabilityPct: 0,
    precipitationRateMmH: 0,
    surfacePressureHpa: 0,
    cloudCoverPct: 0,
    cloudCoverLowPct: 0,
    cloudCoverMidPct: 0,
    cloudCoverHighPct: 0,
    visibilityM: 0,
    directNormalIrradianceWm2: 0,
    diffuseRadiationWm2: 0,
    aerosolOpticalDepth: 0,
    dustUgM3: 0,
    elevationM: 0,
    isDay: true,
    hourly: [],
    daily: [],
    cityName: activeCityName,
    isSimulated: true,
  });

  const lastWeatherFetchTimeRef = useRef<number>(Date.now());
  const loadWeather = useCallback(async (lat: number, lon: number, cityName: string) => {
    const requestId = ++weatherRequestIdRef.current;
    try {
      const data = await fetchCurrentWeather(lat, lon, cityName);
      if (requestId !== weatherRequestIdRef.current) return;
      setWeather(data);
      lastWeatherFetchTimeRef.current = Date.now();
    } catch (e) {
      if (requestId !== weatherRequestIdRef.current) return;
      console.log('Weather fetch error:', e);
    }
  }, []);

  // Single-shot GPS acquisition on launch / mode change (avoids draining battery and keeps GPS off)
  useEffect(() => {
    if (settings.locationMode === 'gps') {
      requestGpsLocation();
    }
  }, [requestGpsLocation, settings.locationMode]);

  // Sync localized address and city when user changes language
  useEffect(() => {
    if (settings.locationMode === 'gps' && lastLocRef.current) {
      resolveLocationTelemetry(
        lastLocRef.current.coords,
        settings.language,
        lastLocRef.current.timestamp
      ).then((details) => {
        setGpsDetails(details);
        setGpsCoords((prev) =>
          prev ? { ...prev, cityName: details.cityName } : null
        );
      }).catch(() => { });
    }
  }, [settings.language, settings.locationMode]);

  // Weather update on location or significant movement (>= 1.5 km or city switch)
  useEffect(() => {
    const lastWeather = lastWeatherCoordsRef.current;
    const dist = lastWeather
      ? calculateHaversineDistanceKm(lastWeather.lat, lastWeather.lon, activeLat, activeLon)
      : Infinity;

    if (dist >= 1.5 || !lastWeather || lastWeather.cityName !== activeCityName) {
      lastWeatherCoordsRef.current = { lat: activeLat, lon: activeLon, cityName: activeCityName };
      setWeather((previous) => ({
        ...previous,
        cityName: activeCityName,
        lat: activeLat,
        lon: activeLon,
        description: 'Données météo indisponibles',
        isSimulated: true,
        isStale: false,
      }));
      loadWeather(activeLat, activeLon, activeCityName);
    }
  }, [activeLat, activeLon, activeCityName, loadWeather]);

  // Rafraîchissement automatique de la météo en direct toutes les 15 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      loadWeather(activeLat, activeLon, activeCityName);
    }, 15 * 60 * 1000);
    return () => clearInterval(interval);
  }, [activeLat, activeLon, activeCityName, loadWeather]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    if (settings.locationMode === 'gps') {
      await requestGpsLocation();
    }
    await loadWeather(activeLat, activeLon, activeCityName);
    lastWeatherCoordsRef.current = { lat: activeLat, lon: activeLon, cityName: activeCityName };
    setRefreshing(false);
  }, [activeLat, activeLon, activeCityName, loadWeather, requestGpsLocation, settings.locationMode]);

  const weatherMatchesLocation =
    !weather.isSimulated &&
    typeof weather.lat === 'number' &&
    typeof weather.lon === 'number' &&
    Math.abs(weather.lat - activeLat) < 0.01 &&
    Math.abs(weather.lon - activeLon) < 0.01;
  const weatherTimeZone =
    weatherMatchesLocation && isValidIanaTimeZone(weather.timezone)
      ? weather.timezone
      : undefined;
  const activeTimeZone = settings.locationMode === 'city' || !gpsCoords
    ? settings.selectedCity.timezone
    : weatherTimeZone;
  const locationTimeZoneReady = isValidIanaTimeZone(activeTimeZone);
  const activeOffsetSeconds = utcOffsetSecondsAt(
    activeTimeZone,
    now.getTime(),
    weatherTimeZone ? weather.utcOffsetSeconds ?? 0 : 0
  );
  const activeOffsetMinutes = activeOffsetSeconds / 60;
  const locationDateParts = getLocationDateParts(now, activeTimeZone, activeOffsetSeconds);
  const locationDayKey = `${locationDateParts.year}-${locationDateParts.month}-${locationDateParts.day}`;
  const verseDate = locationTimeZoneReady
    ? new Date(locationDateParts.year, locationDateParts.month - 1, locationDateParts.day, 12)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const timeZonePendingLabel =
    settings.language === 'ar'
      ? 'لم يتم تأكيد المنطقة الزمنية لموقع GPS. لن نعرض أوقاتاً تقديرية؛ حدّث الطقس أو اختر مدينة من الإعدادات.'
      : settings.language === 'en'
        ? 'The GPS time zone is not confirmed. Prayer times are not estimated; refresh weather or choose a city in Settings.'
        : 'Fuseau GPS non confirmé. Les horaires ne sont pas estimés ; actualisez la météo ou choisissez une ville dans les réglages.';

  const prayer = getPrayerTimesForLocation(
    activeLat,
    activeLon,
    now,
    settings.calculationMethod,
    settings.madhab,
    settings.offsets,
    settings.highLatitudeRule,
    settings.polarCircleResolution,
    activeOffsetMinutes,
    { language: settings.language, jumuahOnFriday: true },
    activeTimeZone
  );

  // Live clock tick : 1s dans la dernière minute pour décompte précis en secondes, 10s le reste du temps
  const isLastMinute = prayer.timeRemainingMs > 0 && prayer.timeRemainingMs <= 60000;
  useEffect(() => {
    const intervalTime = isLastMinute ? 1000 : 10000;
    const interval = setInterval(() => {
      setNow(new Date());
    }, intervalTime);
    return () => clearInterval(interval);
  }, [isLastMinute]);

  const ephem = calculateEphemeris(
    activeLat,
    activeLon,
    now,
    weather.isSimulated
      ? undefined
      : {
          pressureHpa: weather.surfacePressureHpa,
          tempC: weather.tempC,
          cloudCoverPct: weather.cloudCoverPct,
          humidityPct: weather.humidity,
          visibilityM: weather.visibilityM,
          aerosolOpticalDepth: weather.aerosolOpticalDepth,
          dustUgM3: weather.dustUgM3,
          isSimulated: weather.isSimulated,
          temp850hPaC: weather.temp850hPaC,
          temp500hPaC: weather.temp500hPaC,
          temp200hPaC: weather.temp200hPaC,
          windSpeed200hPaKmh: weather.windSpeed200hPaKmh,
          windKph: weather.windKph,
        },
    activeOffsetMinutes,
    settings.language,
    activeTimeZone
  );
  const hijri = formatHijriUmmAlQura(now, settings.language, settings.hijriAdjustment, activeTimeZone, activeOffsetSeconds);

  // Request notification permission, then guide the user through exact alarms and
  // battery optimisation (once per session, only after onboarding is done).
  const reliabilityPromptedRef = useRef(false);
  useEffect(() => {
    if (!settings.hasCompletedOnboarding || reliabilityPromptedRef.current) return;
    reliabilityPromptedRef.current = true;
    (async () => {
      await requestNotificationPermission();
      await promptNotificationReliability(settings.language);
    })().catch(() => { });
  }, [settings.hasCompletedOnboarding, settings.language]);

  // Synchronize native widgets (live countdown: follows the 10 s clock tick)
  const syncWidgets = useCallback(() => {
    if (!locationTimeZoneReady) return;
    void syncPrayerWidget({
      prayer,
      cityName: activeCityName,
      hijri,
      language: settings.language,
      widgetSettings: settings.widgetSettings,
      weather,
      temperatureUnit: settings.temperatureUnit,
      ephemeris: ephem,
      isDark,
      latitude: activeLat,
      longitude: activeLon,
      timeZone: activeTimeZone,
      utcOffsetSeconds: activeOffsetSeconds,
      goldTheme: settings.goldTheme,
      homeBanner: settings.homeBanner,
    }).catch((error) => {
      console.warn('[App] Native widget synchronization failed:', error);
    });
  }, [locationTimeZoneReady, prayer, activeCityName, hijri, settings.language, settings.temperatureUnit, settings.widgetSettings, settings.goldTheme, settings.homeBanner, weather, ephem, isDark, activeLat, activeLon, activeTimeZone, activeOffsetSeconds]);

  useEffect(() => {
    if (locationTimeZoneReady) return;
    void markPrayerWidgetTimeZoneUnavailable(settings.language).catch((error) => {
      console.warn('[App] Could not clear native widget data without a confirmed time zone:', error);
    });
  }, [locationTimeZoneReady, settings.language]);

  useEffect(() => {
    syncWidgets();
  }, [syncWidgets]);

  // Schedule prayer notifications + native adhan alarms.
  // Deliberately NOT tied to the clock tick: only location, settings or the day change it.
  // (schedulePrayerNotifications is also serialized and skips identical plans.)
  const dayKey = locationDayKey;
  const syncNotifications = useCallback(() => {
    if (!locationTimeZoneReady) {
      void clearPrayerNotificationSchedule();
      return;
    }
    const today = getPrayerTimesForLocation(
      activeLat,
      activeLon,
      new Date(),
      settings.calculationMethod,
      settings.madhab,
      settings.offsets,
      settings.highLatitudeRule,
      settings.polarCircleResolution,
      activeOffsetMinutes,
      { language: settings.language, jumuahOnFriday: true },
      activeTimeZone
    );
    schedulePrayerNotifications({
      prayers: today.prayers,
      cityName: activeCityName,
      settings,
      language: settings.language,
      latitude: activeLat,
      longitude: activeLon,
      timeZone: activeTimeZone,
      utcOffsetSeconds: activeOffsetSeconds,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLat, activeLon, activeCityName, activeTimeZone, activeOffsetMinutes, activeOffsetSeconds, settings, dayKey, locationTimeZoneReady]);

  useEffect(() => {
    syncNotifications();
  }, [syncNotifications]);

  // Clear the legacy Notifee ongoing notification once (native RemoteViews replaces it)
  useEffect(() => {
    syncOngoingPrayerNotification({
      prayer,
      cityName: activeCityName,
      hijri,
      settings,
      language: settings.language,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync widgets, notifications & live weather when the app is brought back to the foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncWidgets();
        syncNotifications();
        if (Date.now() - lastWeatherFetchTimeRef.current > 10 * 60 * 1000) {
          loadWeather(activeLat, activeLon, activeCityName);
        }
      }
    });
    return () => sub.remove();
  }, [syncWidgets, syncNotifications, activeLat, activeLon, activeCityName, loadWeather]);

  const topNavItems = [
    {
      key: 'dashboard' as const,
      label: t.tabDashboard,
      image: require('./assets/icones-menus/home_cream.png'),
      iconStyle: { width: 36, height: 36 },
      isActive: activeTab === 'dashboard' && !quranModalVisible,
      onPress: () => handleSelectTab('dashboard'),
    },
    {
      key: 'prayers' as const,
      label: t.tabPrayers,
      image: require('./assets/icones-menus/prayer_cream.png'),
      iconStyle: { width: 36, height: 36 },
      isActive: activeTab === 'prayers' && !quranModalVisible,
      onPress: () => handleSelectTab('prayers'),
    },
    {
      key: 'moon' as const,
      label: t.tabMoon,
      image: require('./assets/icones-menus/moon_star_cream.png'),
      iconStyle: { width: 36, height: 36 },
      isActive: activeTab === 'moon' && !quranModalVisible,
      onPress: () => handleSelectTab('moon'),
    },
    {
      key: 'weather' as const,
      label: t.tabWeather,
      image: require('./assets/icones-menus/weather_cream.png'),
      iconStyle: { width: 36, height: 36 },
      isActive: activeTab === 'weather' && !quranModalVisible,
      onPress: () => handleSelectTab('weather'),
    },
    {
      key: 'quran' as const,
      label: t.tabQuran,
      image: require('./assets/icones-menus/quran_cream.png'),
      iconStyle: { width: 36, height: 36 },
      isActive: quranModalVisible,
      onPress: () => {
        dismissQibla();
        setQuranModalVisible(true);
      },
    },
  ];

  const handleSelectTab = (tabKey: Tab) => {
    if (quranModalVisible) {
      setQuranModalVisible(false);
    }
    if (tabKey === 'qibla' || tabKey === 'zakat') {
      if (activeTab !== tabKey) {
        previousTabRef.current = activeTab;
      }
    }
    if (tabKey === 'moon') {
      setHasVisitedMoon(true);
    }
    // Toute navigation ordinaire annule une éventuelle demande de défilement vers une section
    // (les cartes de l'accueil la redéfinissent juste après l'appel).
    setFocusTwilightsRequest(0);
    setFocusPhasesRequest(0);
    setActiveTab(tabKey);
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const cycleLanguage = useCallback(() => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch { }
    const nextLang: SupportedLanguage =
      settings.language === 'fr'
        ? 'ar'
        : settings.language === 'ar'
          ? 'en'
          : 'fr';
    const nextQuranLang = nextLang === 'ar' ? 'ar_only' : nextLang === 'en' ? 'en' : 'fr';
    onSaveSettings({
      language: nextLang,
      quranSettings: {
        ...settings.quranSettings,
        translationLang: nextQuranLang,
      },
    });
  }, [settings.language, settings.quranSettings, onSaveSettings]);

  // Switch exclusif entre les modes clairs (Bleu Pétrole -> Bordeaux Impérial -> Café Précieux)
  const cycleLightTheme = useCallback(() => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch { }
    let nextGoldTheme: GoldThemeKey = 'gold_24k';

    if (settings.goldTheme === 'gold_24k' || settings.goldTheme === 'celeste') {
      nextGoldTheme = 'bordeaux';
    } else if (settings.goldTheme === 'bordeaux') {
      nextGoldTheme = 'cafe';
    } else {
      nextGoldTheme = 'gold_24k';
    }

    const updates: Partial<AppSettings> = { goldTheme: nextGoldTheme };
    if (isDark) {
      updates.themeMode = 'light';
    }
    onSaveSettings(updates);
  }, [settings.goldTheme, isDark, onSaveSettings]);

  const pillBg = theme.badgeBg;
  const pillFg = '#f2e7d2';
  const pillFgSoft = 'rgba(242, 231, 210, 0.70)';
  const pillSeparator = 'rgba(207, 174, 104, 0.35)';

  return (
    // edges={['left','right']} : le haut est géré manuellement via marginTop de la bannière
    // (évite le double décalage insets.top qui créait un grand vide sous la barre d'état).
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.container, { backgroundColor: theme.bg }]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.bg}
        translucent={true}
      />

      {/* ▶ JOUR/NUIT : bannière d'en-tête avec contour or métallisé Wal-Asr */}
      {/* Enveloppe animée : repli en mode focus Qibla (hauteur mesurée → 0) */}
      <Animated.View
        style={{
          marginTop: topPadding,
          overflow: 'hidden',
          zIndex: settingsModalVisible ? 0 : 60,
          opacity: bannerAnim,
          height: bannerHeight > 0
            ? bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [0, bannerHeight] })
            : undefined,
        }}
      >
        <View
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h > 0 && h !== bannerHeight) setBannerHeight(h);
          }}
        >
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="horizontal"
            glow={true}
            style={[styles.appHeaderWrapper, { width: 'auto' }]}
          >
            <DynamicBanner
              lightXml={getHomeBannerXml(settings.homeBanner)}
              lat={activeLat}
              lon={activeLon}
              weather={weather}
              style={{ width: '100%' }}
            >
              {(_isNight, cycleTheme) => {
                const logoOnLightSky = cycleTheme?.logoVariant === 'petrol';
                return (
                  <View style={[styles.appHeader, { position: 'relative' }]}>
                    {/* Logo Wal-Asr : variante choisie dynamiquement selon la luminosité réelle du fond.
                        Crème #F2E7D2 sur ciel sombre (nuit, crépuscule, bleu profond),
                        Bleu Pétrole #00798E sur ciel clair (couvert, brume, aube pâle).
                        Voir cycleTheme.logoVariant (contraste WCAG calculé dans DynamicBanner).
                    */}
                    <View style={{
                      position: 'absolute',
                      top: settings.language === 'ar' ? 8 : 14,
                      ...(settings.language === 'ar' ? { right: 14 } : { left: 14 }),
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: logoOnLightSky ? 0.12 : 0.35,
                      shadowRadius: 2.5,
                      elevation: 2,
                    }}>
                      {settings.language === 'ar' ? (
                        <SvgXml
                          xml={logoOnLightSky ? WALASR_LOGO_AR_PETROL_SVG : WALASR_LOGO_AR_CREAM_SVG}
                          width={96}
                          height={43}
                        />
                      ) : (
                        <SvgXml
                          xml={logoOnLightSky ? WALASR_LOGO_PETROL_SVG : WALASR_LOGO_DARK_SVG}
                          width={110}
                          height={22}
                        />
                      )}
                    </View>

                    {/* Header Action Controls : Theme Selector + Veilleuse (à droite en LTR, à gauche en RTL) */}
                    <View
                      style={{
                        position: 'absolute',
                        top: 10,
                        ...(settings.language === 'ar' ? { left: 14 } : { right: 14 }),
                        flexDirection: settings.language === 'ar' ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        gap: 7,
                      }}
                    >
                      {/* Bouton sobre circulaire sélecteur de thème avec bordure or dégradé 7-stops */}
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={14}
                        glow={false}
                        innerBackgroundColor={
                          settings.goldTheme === 'cafe'
                            ? '#6F4E37'
                            : settings.goldTheme === 'bordeaux'
                            ? '#7F1734'
                            : '#00798E'
                        }
                        style={{
                          width: 28,
                          height: 28,
                          alignSelf: 'auto',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.25,
                          shadowRadius: 2,
                          elevation: 2,
                        }}
                        contentStyle={{
                          width: '100%',
                          height: '100%',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={cycleLightTheme}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityRole="button"
                          accessibilityLabel={
                            settings.goldTheme === 'cafe'
                              ? (settings.language === 'ar' ? 'المظهر النهاري: قهوة ملكية' : settings.language === 'en' ? 'Light Theme: Precious Coffee' : 'Thème clair : Café Précieux')
                              : settings.goldTheme === 'bordeaux'
                              ? (settings.language === 'ar' ? 'المظهر النهاري: عنابي ملكي' : settings.language === 'en' ? 'Light Theme: 24K Gold Bordeaux' : 'Thème clair : Bordeaux Impérial')
                              : (settings.language === 'ar' ? 'المظهر النهاري: أزرق بترولي' : settings.language === 'en' ? 'Light Theme: Celestial Petrol Blue' : 'Thème clair : Bleu Pétrole')
                          }
                          style={{
                            width: 25.6,
                            height: 25.6,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons
                            name="color-palette-outline"
                            size={15}
                            color="#F2E7D2"
                          />
                        </TouchableOpacity>
                      </GoldBorderCard>

                      {/* Bouton Veilleuse OLED / Always-On Display avec bordure or dégradé 7-stops */}
                      <GoldBorderCard
                        borderWidth={1.2}
                        borderRadius={14}
                        glow={false}
                        innerBackgroundColor={
                          settings.goldTheme === 'cafe'
                            ? '#6F4E37'
                            : settings.goldTheme === 'bordeaux'
                            ? '#7F1734'
                            : '#00798E'
                        }
                        style={{
                          width: 28,
                          height: 28,
                          alignSelf: 'auto',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.25,
                          shadowRadius: 2,
                          elevation: 2,
                        }}
                        contentStyle={{
                          width: '100%',
                          height: '100%',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => setAodVisible(true)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityRole="button"
                          accessibilityLabel={
                            settings.language === 'ar'
                              ? 'ساعة العرض الدائم (AOD)'
                              : settings.language === 'en'
                              ? 'Always-On Display'
                              : 'Veilleuse OLED & Always-On'
                          }
                          style={{
                            width: 25.6,
                            height: 25.6,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <AodIcon
                            size={15}
                            color="#F2E7D2"
                          />
                        </TouchableOpacity>
                      </GoldBorderCard>
                    </View>
                  </View>
                );
              }}
            </DynamicBanner>
          </GoldBorderCard>
        </View>
      </Animated.View>

      {/* Conteneur principal avec Défilement Arrière-Plan et Menu Flottant Haut */}
      <View style={styles.mainScrollContainer}>
        {/* Tab content inside main scroll view */}
        <ScrollView
          ref={mainScrollRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: 94,
              paddingBottom: insets.bottom + (!quranModalVisible && !floatingDismissed && quranAudio.surahNumber !== null && !isFloatingPlayerMinimized ? 240 : 95),
            },
          ]}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.emerald}
            />
          }
        >
          {activeTab === 'dashboard' && (
            <>
              {locationTimeZoneReady ? (
                <PrayerHeroCard
                  prayer={prayer}
                  hijriFormatted={hijri.formatted}
                  cityName={activeCityName}
                  language={settings.language}
                />
              ) : (
                <View style={styles.timeZonePendingCard}>
                  <Text style={[styles.timeZonePendingText, { color: theme.textPrimary }]}>{timeZonePendingLabel}</Text>
                </View>
              )}
              <WeatherSummaryCard
                weather={weather}
                ephem={ephem}
                lat={activeLat}
                lon={activeLon}
                onPressDetails={() => handleSelectTab('weather')}
                language={settings.language}
                temperatureUnit={settings.temperatureUnit}
              />
              <VerseOfTheDayCard
                language={settings.language}
                date={verseDate}
                onOpenQuranToAyah={(surah, ayah) => {
                  setFloatingDismissed(false);
                  setQuranModalVisible(true);
                  quranAudio.setCurrentAyah(surah, ayah);
                }}
                onPlayAyah={(surah, ayah) => {
                  quranAudio.togglePlaySingleAyah(surah, ayah);
                }}
              />
              {locationTimeZoneReady ? (
                <CalendarCard
                  initialDate={now}
                  language={settings.language}
                  timeZone={activeTimeZone}
                  utcOffsetSeconds={activeOffsetSeconds}
                  onSelectDate={() => { }}
                  showWeekStrip={false}
                  showConcordance={false}
                  style={{ marginTop: 16 }}
                />
              ) : null}
              {locationTimeZoneReady ? (
                <EphemerisSummaryCard
                  ephem={ephem}
                  lat={activeLat}
                  lon={activeLon}
                  date={now}
                  cityName={activeCityName}
                  isActive={activeTab === 'dashboard'}
                  onPressSun={() => {
                    handleSelectTab('prayers');
                    setFocusTwilightsRequest(Date.now());
                  }}
                  onPressMoon={() => {
                    handleSelectTab('moon');
                    setFocusPhasesRequest(Date.now());
                  }}
                  language={settings.language}
                  showSkyConditions={false}
                  onOpenQuranToAyah={(surah, ayah) => {
                    setFloatingDismissed(false);
                    setQuranModalVisible(true);
                    quranAudio.setCurrentAyah(surah, ayah);
                  }}
                  onPlayAyah={(surah, ayah) => {
                    setFloatingDismissed(false);
                    quranAudio.playSingleAyah(surah, ayah);
                  }}
                />
              ) : null}
            </>
          )}

          {activeTab === 'prayers' && (
            locationTimeZoneReady ? (
            <>
              <PrayerTimesList
                prayers={prayer.prayers}
                lat={activeLat}
                lon={activeLon}
                settings={settings}
                prayerSummary={prayer}
                cityName={activeCityName}
                hijriFormatted={hijri.formatted}
                timeZone={activeTimeZone}
                utcOffsetSeconds={activeOffsetSeconds}
                onSaveSettings={onSaveSettings}
                scrollRef={mainScrollRef}
              />
              <CelestialVerseCard
                language={settings.language}
                onOpenQuranToAyah={(surah, ayah) => {
                  setFloatingDismissed(false);
                  setQuranModalVisible(true);
                  quranAudio.setCurrentAyah(surah, ayah);
                }}
                onPlayAyah={(surah, ayah) => {
                  quranAudio.togglePlaySingleAyah(surah, ayah);
                }}
              />
              <SunDetailView
                scrollRef={mainScrollRef}
                focusTwilightsRequest={focusTwilightsRequest}
                lat={activeLat}
                lon={activeLon}
              timeZone={activeTimeZone}
              utcOffsetSeconds={activeOffsetSeconds}
                language={settings.language}
                weather={weather}
                temperatureUnit={settings.temperatureUnit}
                onOpenQuranToAyah={(surah, ayah) => {
                  setQuranModalVisible(true);
                  quranAudio.setCurrentAyah(surah, ayah);
                }}
                onPlayAyah={(surah, ayah) => {
                  quranAudio.togglePlaySingleAyah(surah, ayah);
                }}
              />
            </>
            ) : (
              <View style={styles.timeZonePendingCard}>
                <Text style={[styles.timeZonePendingText, { color: theme.textPrimary }]}>{timeZonePendingLabel}</Text>
              </View>
            )
          )}

          {activeTab === 'weather' && (
            <>
              <WeatherCard
                weather={weather}
                temperatureUnit={settings.temperatureUnit}
                ephem={ephem}
                scrollRef={mainScrollRef}
                language={settings.language}
                lat={activeLat}
                lon={activeLon}
                cityName={activeCityName}
                hijriFormatted={hijri.formatted}
                timeZone={activeTimeZone}
                utcOffsetSeconds={activeOffsetSeconds}
              />
              <WeatherVerseCard
                language={settings.language}
                onOpenQuranToAyah={(surah, ayah) => {
                  setFloatingDismissed(false);
                  setQuranModalVisible(true);
                  quranAudio.setCurrentAyah(surah, ayah);
                }}
                onPlayAyah={(surah, ayah) => {
                  quranAudio.togglePlaySingleAyah(surah, ayah);
                }}
              />
            </>
          )}

          {hasVisitedMoon ? (
            <View style={{ display: activeTab === 'moon' ? 'flex' : 'none' }}>
              <MoonTabContainer
                scrollRef={mainScrollRef}
                focusPhasesRequest={focusPhasesRequest}
                isActive={activeTab === 'moon'}
                now={now}
                settings={settings}
                activeLat={activeLat}
                activeLon={activeLon}
                activeCityName={activeCityName}
                ephem={ephem}
                prayer={prayer}
                timeZone={activeTimeZone}
                utcOffsetSeconds={activeOffsetSeconds}
                onOpenQuranToAyah={(surah, ayah) => {
                  setFloatingDismissed(false);
                  setQuranModalVisible(true);
                  quranAudio.setCurrentAyah(surah, ayah);
                }}
                onPlayAyah={(surah, ayah) => {
                  quranAudio.togglePlaySingleAyah(surah, ayah);
                }}
              />
            </View>
          ) : null}

          {activeTab === 'qibla' && (
            <>
              <QiblaCompass
                targetAngleDeg={prayer.qiblaAngleDeg}
                latitude={activeLat}
                longitude={activeLon}
                language={settings.language}
                onClose={dismissQibla}
              />
              <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
                <TaamudSunQiblaCard
                  lat={activeLat}
                  lon={activeLon}
                  cityName={activeCityName}
                  language={settings.language}
                  utcOffsetMinutes={activeOffsetMinutes}
                  timeZone={activeTimeZone}
                  onOpenQuranToAyah={(surah, ayah) => {
                    setQuranModalVisible(true);
                    quranAudio.setCurrentAyah(surah, ayah);
                  }}
                  onPlayAyah={(surah, ayah) => {
                    quranAudio.togglePlaySingleAyah(surah, ayah);
                  }}
                />
              </View>
            </>
          )}

          {activeTab === 'zakat' && (
            <ZakatView
              language={settings.language}
              onClose={dismissZakat}
              onOpenQuranToAyah={(surah, ayah) => {
                setFloatingDismissed(false);
                setQuranModalVisible(true);
                quranAudio.setCurrentAyah(surah, ayah);
              }}
            />
          )}
        </ScrollView>

        {/* ── 1. Fondu haut de page (masqué quand Settings est ouvert) ── */}
        {!settingsModalVisible && (
          <View
            pointerEvents="none"
            style={styles.topFadeContainer}
          >
            {[0.95, 0.75, 0.50, 0.25, 0.08, 0.00].map((opacity, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  backgroundColor: isDark
                    ? `rgba(18, 19, 22, ${opacity})`
                    : `rgba(250, 247, 242, ${opacity})`,
                }}
              />
            ))}
          </View>
        )}

        {/* ── 2. Pastille flottante en haut (masquée quand Settings est ouvert) ── */}
        {!settingsModalVisible && (
          <View
            pointerEvents="box-none"
            style={styles.floatingTopNavWrapper}
          >
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={34}
              angle="diagonal"
              innerBackgroundColor={pillBg}
              glow={true}
              style={{ marginHorizontal: 12 }}
            >
              <View
                style={[
                  styles.floatingNavCapsule,
                  {
                    backgroundColor: 'transparent',
                    borderWidth: 0,
                    shadowOpacity: 0,
                    elevation: 0,
                    marginHorizontal: 0,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <View style={[styles.tabsInnerGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                  {topNavItems.map((item, idx) => {
                    const isLast = idx === topNavItems.length - 1;
                    return (
                      <React.Fragment key={item.key}>
                        <TouchableOpacity
                          style={[
                            styles.floatingTabItem,
                            item.isActive && styles.floatingTabItemActive,
                          ]}
                          onPress={item.onPress}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: item.isActive }}
                          accessibilityLabel={item.label}
                          activeOpacity={0.72}
                          focusable={false}
                        >
                          <Image
                            source={item.image}
                            style={[
                              styles.floatingTab3DIcon,
                              item.iconStyle,
                              item.isActive && styles.floatingTab3DIconActive,
                            ]}
                          />
                          {item.isActive && (
                            <View style={styles.activeTabIndicatorLine} />
                          )}
                        </TouchableOpacity>

                        {!isLast && (
                          <View style={[styles.floatingNavDivider, { backgroundColor: pillSeparator }]} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </View>
              </View>
            </GoldBorderCard>
          </View>
        )}
      </View>

      {/* Settings Modal */}
      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        settings={settings}
        onSaveSettings={onSaveSettings}
        onRequestGpsLocation={requestGpsLocation}
        gpsDetails={gpsDetails}
        isLocating={isLocating}
        gpsError={gpsError}
        weather={weather}
        ephemeris={ephem}
        onOpenAod={() => setAodVisible(true)}
        onOpenQuranToAyah={(surah, ayah) => {
          setSettingsModalVisible(false);
          setFloatingDismissed(false);
          setQuranModalVisible(true);
          quranAudio.setCurrentAyah(surah, ayah);
        }}
      />

      {/* Saint Coran - Module de Lecture et d'Écoute */}
      <QuranModal
        visible={quranModalVisible}
        initialSurahNumber={quranAudio.surahNumber || 1}
        initialAyahNumber={quranAudio.ayahNumber || 1}
        onClose={() => {
          setFloatingDismissed(false);
          setQuranModalVisible(false);
          dismissQibla();
        }}
        keepAwakeMode={settings.keepAwakeMode}
        quranSettings={settings.quranSettings}
        onSaveSettings={onSaveSettings}
        language={settings.language}
      />

      {/* Surah Picker Modal for Home Mini Player */}
      <SurahPickerModal
        visible={surahPickerVisible}
        selectedSurahNumber={quranAudio.surahNumber || 1}
        onSelectSurah={(surah) => {
          setSurahPickerVisible(false);
          const activeReciter = normalizeReciterId(settings.quranSettings?.reciterId || quranAudio.reciterId);
          quranAudio.playAyah(surah.number, 1, activeReciter);
        }}
        onClose={() => setSurahPickerVisible(false)}
        language={settings.language}
      />

      {/* ── Always-On Display (Veilleuse OLED) Modal ── */}
      <AlwaysOnDisplayModal
        visible={aodVisible}
        onClose={() => {
          aodDismissedForChargeRef.current = true;
          setAodVisible(false);
        }}
        prayer={prayer}
        cityName={activeCityName}
        hijri={hijri}
        language={settings.language}
        weather={weather}
        temperatureUnit={settings.temperatureUnit}
        ephemeris={ephem}
        showSecondsDefault={settings.aodShowSeconds}
        timeZone={activeTimeZone}
        utcOffsetSeconds={activeOffsetSeconds}
      />

      {/* ── Pastille flottante en bas (style FloatingTabPill YO) ── */}
      {/* box-none : l'enveloppe plein-écran ne capture aucun touch, */}
      {/* seule la pastille elle-même reste interactive.            */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: insets.bottom + 14,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
        }}
      >
        <View
          pointerEvents="box-none"
          style={{
            width: '100%',
            maxWidth: 350,
            paddingHorizontal: 16,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <HeaderShortcutPill
            isDark={isDark}
            isRTL={isRTL}
            accentColor={theme.emerald}
            accentLight={theme.emeraldLight}
            style={{ width: '100%' }}
            items={[
              {
                id: 'language',
                emoji: settings.language === 'ar' ? '🇸🇦' : settings.language === 'en' ? '🇬🇧' : '🇫🇷',
                label: '',
                accessibilityLabel:
                  settings.language === 'ar' ? 'تغيير اللغة' : settings.language === 'en' ? 'Change language' : 'Changer de langue',
                onPress: cycleLanguage,
              },
              {
                id: 'qibla',
                icon: 'compass-outline',
                label: '',
                active: activeTab === 'qibla' && !settingsModalVisible,
                accessibilityLabel: t.tabQibla,
                onPress: () => {
                  if (settingsModalVisible) setSettingsModalVisible(false);
                  handleSelectTab(activeTab === 'qibla' ? (previousTabRef.current || 'dashboard') : 'qibla');
                },
              },
              {
                id: 'keepAwake',
                icon:
                  (settings.keepAwakeMode || 'reading_and_listening') === 'reading_and_listening'
                    ? 'book-outline'
                    : settings.keepAwakeMode === 'always'
                      ? 'bulb-outline'
                      : 'timer-outline',
                label: '',
                accessibilityLabel:
                  (settings.keepAwakeMode || 'reading_and_listening') === 'reading_and_listening'
                    ? (settings.language === 'ar' ? 'الشاشة: القرآن والصوت' : settings.language === 'en' ? 'Screen on: Quran & Audio' : 'Écran allumé : Coran & Audio')
                    : settings.keepAwakeMode === 'always'
                      ? (settings.language === 'ar' ? 'الشاشة: دائماً' : settings.language === 'en' ? 'Screen on: Always' : 'Écran allumé : Toujours')
                      : (settings.language === 'ar' ? 'الشاشة: قياسي' : settings.language === 'en' ? 'Screen on: Standard' : 'Écran allumé : Standard'),
                onPress: () => {
                  const current = settings.keepAwakeMode || 'reading_and_listening';
                  const nextMode =
                    current === 'reading_and_listening'
                      ? 'always'
                      : current === 'always'
                        ? 'never'
                        : 'reading_and_listening';
                  onSaveSettings({ keepAwakeMode: nextMode });
                },
              },
              {
                id: 'zakat',
                icon: activeTab === 'zakat' ? 'calculator' : 'calculator-outline',
                label: '',
                active: activeTab === 'zakat' && !settingsModalVisible,
                accessibilityLabel:
                  settings.language === 'ar'
                    ? 'حاسبة الزكاة'
                    : settings.language === 'en'
                      ? 'Zakat Calculator'
                      : 'Calculateur de Zakat',
                onPress: () => {
                  if (settingsModalVisible) setSettingsModalVisible(false);
                  if (activeTab === 'zakat') {
                    dismissZakat();
                  } else {
                    handleSelectTab('zakat');
                  }
                },
              },
              {
                id: 'settings',
                icon: settingsModalVisible ? 'close' : 'options-outline',
                label: '',
                active: settingsModalVisible,
                accessibilityLabel:
                  settings.language === 'ar'
                    ? settingsModalVisible ? 'إغلاق الإعدادات' : 'الإعدادات'
                    : settings.language === 'en'
                      ? settingsModalVisible ? 'Close settings' : 'Settings'
                      : settingsModalVisible ? 'Fermer les réglages' : 'Réglages',
                onPress: () => {
                  if (settingsModalVisible) {
                    setSettingsModalVisible(false);
                  } else {
                    dismissQibla();
                    dismissZakat();
                    setSettingsModalVisible(true);
                  }
                },
              },
            ]}
          />
        </View>
      </View>

      {/* ── Fondu bas de page (masque le contenu qui passe derrière la pastille) ── */}
      {/* Implémenté sans expo-linear-gradient : calques rgba empilés.             */}
      {/* pointerEvents="none" : totalement transparent aux touches.               */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: insets.bottom + 80,
        }}
      >
        {/* 6 tranches du plus transparent (haut) au plus opaque (bas) */}
        {[0.00, 0.05, 0.15, 0.30, 0.55, 0.80].map((opacity, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              backgroundColor: isDark
                ? `rgba(11, 19, 30, ${opacity})`
                : `rgba(246, 241, 234, ${opacity})`,
            }}
          />
        ))}
      </View>

      {/* ── Lecteur Coran Flottant hors modal (au-dessus du menu pastille sans chevauchement) ── */}
      {!quranModalVisible && !floatingDismissed && !quranAudio.isStandaloneAyah && quranAudio.surahNumber !== null && quranAudio.ayahNumber !== null && (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: insets.bottom + 74,
            zIndex: 60,
          }}
        >
          <QuranMiniPlayer
            surahNumber={quranAudio.surahNumber}
            ayahNumber={quranAudio.ayahNumber}
            reciterId={quranAudio.reciterId}
            isPlaying={quranAudio.isPlaying}
            isLoading={quranAudio.isLoading}
            volume={quranAudio.volume}
            isMuted={quranAudio.isMuted}
            playbackRate={quranAudio.playbackRate}
            onPlaybackRateChange={quranAudio.setPlaybackRate}
            sleepTimerMode={quranAudio.sleepTimerMode}
            sleepTimerRemainingSec={quranAudio.sleepTimerRemainingSec}
            onSetSleepTimer={quranAudio.setSleepTimer}
            isRTL={isRTL}
            language={settings.language}
            minimized={isFloatingPlayerMinimized}
            onMinimizeChange={setIsFloatingPlayerMinimized}
            onPlayPause={() => {
              if (quranAudio.isPlaying) {
                quranAudio.pauseQuranAudio();
              } else {
                quranAudio.resumeQuranAudio();
              }
            }}
            onNext={quranAudio.playNextAyah}
            onPrevious={quranAudio.playPreviousAyah}
            onStartSurah={() => {
              quranAudio.playStartOfSurah(quranAudio.surahNumber || undefined);
            }}
            onEndSurah={() => {
              quranAudio.playEndOfSurah(quranAudio.surahNumber || undefined);
            }}
            onSelectAyah={(selectedAyah) => {
              if (quranAudio.surahNumber) {
                const activeReciter = normalizeReciterId(settings.quranSettings?.reciterId || quranAudio.reciterId);
                quranAudio.playAyah(quranAudio.surahNumber, selectedAyah, activeReciter);
              }
            }}
            onNextSurah={quranAudio.playNextSurah}
            onPreviousSurah={quranAudio.playPreviousSurah}
            onStop={() => {
              try {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              } catch { }
              setFloatingDismissed(true);
              quranAudio.stopQuranAudio();
            }}
            onOpenSurahPicker={() => setSurahPickerVisible(true)}
            onOpenReciterPicker={() => {
              dismissQibla();
              setQuranModalVisible(true);
            }}
            onOpenQuran={() => {
              dismissQibla();
              setQuranModalVisible(true);
            }}
            onVolumeChange={quranAudio.setAudioVolume}
            onToggleMute={quranAudio.toggleAudioMute}
          />
        </View>
      )}

    </SafeAreaView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    Outfit_900Black,
    AmiriQuran: require('./assets/fonts/AmiriQuran.ttf'),
    SurahNames: require('./assets/fonts/SurahNames.ttf'),
    KFGQPCHafs: require('./assets/fonts/KFGQPCHafs.ttf'),
  });
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    loadSettingsFromStorage()
      .then(async (loaded) => {
        try {
          await restoreLastQuranPosition();
        } catch (err) {
          console.warn('[App] Error restoring the last Quran position:', err);
        }
        if (isMounted) {
          setSettings({ ...loaded });
          setIsSettingsLoaded(true);
        }
      })
      .catch((err) => {
        console.warn('[App] Error loading persistent settings:', err);
        if (isMounted) {
          setIsSettingsLoaded(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveSettings = (newPartial: Partial<AppSettings>) => {
    const previousSettings = getSettings();
    const updated = saveSettings(newPartial);
    setSettings({ ...updated });
    if (
      (newPartial.themeMode !== undefined && newPartial.themeMode !== previousSettings.themeMode) ||
      (newPartial.goldTheme !== undefined && newPartial.goldTheme !== previousSettings.goldTheme) ||
      (newPartial.language !== undefined && newPartial.language !== previousSettings.language)
    ) {
      refreshQuranLockScreenMetadata().catch((err) => {
        console.warn('[App] Failed to refresh Quran media metadata after settings change:', err);
      });
    }
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider themeMode={settings.themeMode} goldTheme={settings.goldTheme}>
        {!isSplashDone || !isSettingsLoaded || !fontsLoaded ? (
          <MihrabSplashScreen onFinish={() => setIsSplashDone(true)} />
        ) : !settings.hasCompletedOnboarding ? (
          <OnboardingFlow
            initialSettings={settings}
            onComplete={handleSaveSettings}
          />
        ) : (
          <MainScreen settings={settings} onSaveSettings={handleSaveSettings} />
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  appHeaderWrapper: {
    overflow: 'hidden',
    position: 'relative',
    marginHorizontal: 12,
    borderRadius: 14,
    minHeight: HEADER_HEIGHT,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    minHeight: HEADER_HEIGHT,
  },
  brandTitle: {
    fontFamily: 'Outfit_900Black',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  brandSub: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  mainScrollContainer: {
    flex: 1,
    position: 'relative',
  },
  scrollView: {
    flex: 1,
  },
  topFadeContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 85,
    zIndex: 35,
  },
  floatingTopNavWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 10,
    zIndex: 50,
  },
  floatingNavCapsule: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    paddingHorizontal: 6,
    borderRadius: 34,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 6,
  },
  tabsInnerGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  floatingTabItem: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floatingTabItemActive: {},
  floatingTab3DIcon: {
    width: 36,
    height: 36,
    resizeMode: 'contain',
    opacity: 1,
    marginBottom: 4,
  },
  floatingTab3DIconActive: {
    transform: [{ scale: 1.10 }],
    opacity: 1,
    marginBottom: 4,
  },
  activeTabIndicatorLine: {
    position: 'absolute',
    bottom: 3,
    width: 22,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#f2e7d2',
  },
  floatingNavDivider: {
    width: 1.5,
    height: 30,
    marginHorizontal: 1,
  },
  floatingQuranWrap: {
    zIndex: 10,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  timeZonePendingCard: {
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(207, 174, 104, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
  },
  timeZonePendingText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});