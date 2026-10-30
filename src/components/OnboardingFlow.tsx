import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Modal,
  TextInput,
  Dimensions,
  useColorScheme,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Rect, G } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { WALASR_FOREGROUND_SVG_INLINED } from '../assets/walasrSvg';
import {
  WALASR_LOGO_LIGHT_SVG,
  WALASR_LOGO_DARK_SVG,
  WALASR_LOGO_AR_CREAM_SVG,
  WALASR_LOGO_AR_PETROL_SVG,
} from '../assets/walasrLogoSvg';
import { inlineGradientHrefs } from '../assets/svgUtils';
import * as Location from 'expo-location';
import { AstroLottie } from './AstroLottie';
import { toggleAudioPreview, stopAudioPreview, subscribeAudioState } from '../lib/audioService';
import WalAsrLocationMap from './WalAsrLocationMap';
import { GoldBorderCard } from './GoldBorderCard';
import { getThemeColors, WALASR_GOLD_PALETTE } from '../theme/colors';

import {
  AppSettings,
  PREDEFINED_CITIES,
  CityConfig,
  CALCULATION_METHODS,
  CalculationMethodKey,
  MadhabKey,
  getCityDisplayName,
  getCountryFlag,
  getAutomatedPrayerProfile,
  AutomatedPrayerProfile,
  getMethodDisplayName,
  getMethodDescription,
  KeepAwakeMode,
} from '../lib/settingsService';
import { TRANSLATIONS, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { requestNotificationPermission } from '../notifications/prayerNotifications';
import { getPrayerTimesForLocation } from '../lib/prayerService';
import { isValidIanaTimeZone } from '../lib/timeZoneUtils';

// Palette dynamique synchronisée avec le thème officiel Wal-Asr (Dark/Light) et WALASR_GOLD_PALETTE
export const getBrandColors = (isDark: boolean) => {
  const theme = getThemeColors(isDark);
  return {
    isDark,
    bg: theme.bg,                                       // #121316 en dark (fond officiel de l'app), #FAF7F2 en light
    card: theme.card,                                   // #1C1E22 en dark, #F3EFEA en light (fond officiel des cartes de l'app)
    cardAlt: theme.cardAlt,                             // #25282F en dark, #F3EFEA en light (fond officiel des sous-cartes / tuiles)
    cardInner: theme.cardAlt,
    cardBorder: theme.cardBorder,                       // #2E323B en dark, #E5E0D8 en light (bordure sobre des inactifs)
    blue: theme.badgeBg,                                // signature Wal-Asr
    blueSubtle: theme.emeraldTint,
    blueMuted: theme.emeraldMuted,
    cream: '#F2E7D2',                                   // Beige crème pierre Wal-Asr
    gold: WALASR_GOLD_PALETTE.radiant,                  // Or rayonnant officiel Wal-Asr (#cfae68)
    goldLight: WALASR_GOLD_PALETTE.specular,            // Éclat zénithal (#f8e8ac)
    borderGold: WALASR_GOLD_PALETTE.radiant,
    border: theme.cardBorder,                           // #2E323B en dark, #E5E0D8 en light (sobre pour inactifs)
    borderDiscreet: theme.cardBorder,
    goldMuted: isDark ? 'rgba(207, 174, 104, 0.16)' : 'rgba(207, 174, 104, 0.18)',
    textPrimary: theme.textPrimary,                     // #F2E7D2 en dark, #1A1814 en light (conforme à l'accueil)
    textSecondary: theme.textSecondary,                 // #C5BEB3 en dark, #475569 en light (conforme à l'accueil)
    textMuted: theme.textMuted,                         // #8E887E en dark, #6B6660 en light (conforme à l'accueil)
    inputBg: theme.cardAlt,
    inputBorder: theme.cardBorder,
    modalOverlay: theme.modalOverlay,
  };
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Icône : médaillon circulaire centré
const HERO_ICON_SIZE = Math.min(Math.round(SCREEN_WIDTH * 0.35), 136);

// Logo Wal-Asr, indépendant de l'icône
const LOGO_WIDTH = Math.min(Math.round(SCREEN_WIDTH * 0.52), 210);
const LOGO_HEIGHT = LOGO_WIDTH / 5.1;

// Recopie les stops des dégradés (xlink:href non supporté), puis cadre parfaitement le médaillon circulaire complet
const HERO_ICON_XML = inlineGradientHrefs(WALASR_FOREGROUND_SVG_INLINED).replace(
  'viewBox="0 0 1024 1024"',
  'viewBox="196 196 632 632"'
);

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

async function resolveTimezoneForCoords(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await safeFetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m&timezone=auto`,
      4000
    );
    if (!res.ok) return null;
    const data = await res.json();
    return isValidIanaTimeZone(data?.timezone) ? data.timezone : null;
  } catch {
    return null;
  }
}

const getPrayerLottieName = (
  id: string
): 'sunrise' | 'sunset' | 'moonrise' | 'moonset' | 'clear-day' | 'clear-night' => {
  switch (id) {
    case 'fajr':
      return 'sunrise';
    case 'sunrise':
      return 'clear-day';
    case 'dhuhr':
      return 'clear-day';
    case 'asr':
      return 'clear-day';
    case 'maghrib':
      return 'sunset';
    case 'isha':
      return 'clear-night';
    default:
      return 'clear-day';
  }
};

interface OnboardingFlowProps {
  initialSettings: AppSettings;
  onComplete: (updated: Partial<AppSettings>) => void;
}

export function OnboardingFlow({ initialSettings, onComplete }: OnboardingFlowProps) {
  const systemScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<number>(1);
  const [lang, setLang] = useState<SupportedLanguage>(initialSettings.language || 'fr');
  const [langModalVisible, setLangModalVisible] = useState(false);

  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [detectedCityName, setDetectedCityName] = useState<string | null>(null);
  const [isGpsActive, setIsGpsActive] = useState<boolean>(false);

  // Local state for onboarding selections
  const [selectedCity, setSelectedCity] = useState(initialSettings.selectedCity);
  const [locationMode, setLocationMode] = useState<'gps' | 'city'>(initialSettings.locationMode);
  const [autoProfile, setAutoProfile] = useState<AutomatedPrayerProfile>(() =>
    getAutomatedPrayerProfile(initialSettings.selectedCity.country, undefined, initialSettings.selectedCity.latitude, initialSettings.selectedCity.longitude)
  );
  const [method, setMethod] = useState<CalculationMethodKey>(() => autoProfile.method || initialSettings.calculationMethod);
  const [madhab, setMadhab] = useState<MadhabKey>(() => autoProfile.madhab || initialSettings.madhab);
  const [isCustomMethodExpanded, setIsCustomMethodExpanded] = useState<boolean>(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);

  // Détection automatique du mode du téléphone dès l'ouverture
  const [themeMode, setThemeMode] = useState<'auto' | 'dark' | 'light'>(
    () => initialSettings.themeMode || 'auto'
  );

  const isDark = themeMode === 'auto' ? systemScheme === 'dark' : themeMode === 'dark';
  const BRAND = useMemo(() => getBrandColors(isDark), [isDark]);
  const styles = useMemo(() => createStyles(BRAND), [BRAND]);

  const [keepAwakeMode, setKeepAwakeMode] = useState<KeepAwakeMode>(initialSettings.keepAwakeMode || 'reading_and_listening');
  const [adhanSoundType, setAdhanSoundType] = useState<string>(initialSettings.adhanAudio?.soundType || 'makkah');
  const [prayerNotifications, setPrayerNotifications] = useState<Record<string, boolean>>({
    fajr: initialSettings.adhanAudio?.fajr ?? true,
    sunrise: initialSettings.adhanAudio?.sunrise ?? true,
    dhuhr: initialSettings.adhanAudio?.dhuhr ?? true,
    asr: initialSettings.adhanAudio?.asr ?? true,
    maghrib: initialSettings.adhanAudio?.maghrib ?? true,
    isha: initialSettings.adhanAudio?.isha ?? true,
  });

  const togglePrayerNotification = (key: string) => {
    setPrayerNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };
  const [preReminderMinutes, setPreReminderMinutes] = useState<number>(initialSettings.adhanAudio?.preReminderMinutes ?? 0);
  const [ongoingNotification, setOngoingNotification] = useState<boolean>(initialSettings.ongoingNotification ?? true);
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);
  const [quranReciterId, setQuranReciterId] = useState<string>(
    initialSettings.quranSettings?.reciterId || 'mishary'
  );
  const [quranTranslationLang, setQuranTranslationLang] = useState<'fr' | 'en' | 'ar_only'>(
    initialSettings.quranSettings?.translationLang && !(initialSettings.language === 'en' && initialSettings.quranSettings.translationLang === 'fr')
      ? initialSettings.quranSettings.translationLang
      : (initialSettings.language === 'ar' ? 'ar_only' : (initialSettings.language === 'en' ? 'en' : 'fr'))
  );

  useEffect(() => {
    const unsub = subscribeAudioState((key) => {
      setCurrentlyPlayingAudio(key);
    });
    return () => {
      unsub();
      stopAudioPreview();
    };
  }, []);

  const previewPrayerTimes = useMemo(() => {
    const lat = selectedCity?.latitude || 48.8566;
    const lng = selectedCity?.longitude || 2.3522;
    return getPrayerTimesForLocation(
      lat,
      lng,
      new Date(),
      method,
      madhab,
      undefined,
      autoProfile.highLatitudeRule,
      undefined,
      undefined,
      { language: lang },
      selectedCity?.timezone
    );
  }, [selectedCity?.latitude, selectedCity?.longitude, selectedCity?.timezone, method, madhab, autoProfile.highLatitudeRule, lang]);

  // Dynamic search and manual decimal coordinates state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<CityConfig[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [draftLat, setDraftLat] = useState<string>('');
  const [draftLng, setDraftLng] = useState<string>('');
  const [placeLabel, setPlaceLabel] = useState<string | undefined>();
  const [coordError, setCoordError] = useState<string | null>(null);
  const [isManualCoords, setIsManualCoords] = useState<boolean>(false);

  const t = TRANSLATIONS[lang];
  const isRTL = lang === 'ar';

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const q = trimmed.toLowerCase();
    const localMatches = PREDEFINED_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.nameAr && c.nameAr.toLowerCase().includes(q)) ||
        (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
        c.country.toLowerCase().includes(q)
    );
    if (localMatches.length > 0) {
      setSearchResults(localMatches);
    }

    setIsSearching(true);
    let isCancelled = false;

    const timer = setTimeout(async () => {
      const results: CityConfig[] = [];
      const targetLang = lang || 'fr';

      // 1. Primary: Open-Meteo Worldwide Geocoding API
      try {
        const res = await safeFetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=${targetLang}`,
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
            `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=8`,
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
        const combined = [...results];
        for (const loc of localMatches) {
          if (!combined.some((c) => c.name.toLowerCase() === loc.name.toLowerCase())) {
            combined.push(loc);
          }
        }
        setSearchResults(combined.length > 0 ? combined : localMatches);
        setIsSearching(false);
      }
    }, 320);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, lang]);

  const applyManualCoordinates = (latStr: string, lngStr: string, label?: string, syncDrafts = false) => {
    const trimmedLat = latStr.trim().replace(',', '.');
    const trimmedLng = lngStr.trim().replace(',', '.');
    if (!trimmedLat || !trimmedLng) return;

    const lat = parseFloat(trimmedLat);
    const lng = parseFloat(trimmedLng);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return;
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return;

    setCoordError(null);
    const fallbackFr = label || placeLabel || 'Emplacement personnalisé';
    const fallbackEn = label || placeLabel || 'Custom Location';
    const fallbackAr = label || placeLabel || 'موقع مخصص';

    const customCity: CityConfig = {
      id: `manual_${Date.now()}`,
      name: fallbackFr,
      nameAr: fallbackAr,
      nameEn: fallbackEn,
      country: lang === 'ar' ? 'مخصص' : lang === 'en' ? 'Custom' : 'Manuel',
      countryAr: 'مخصص',
      countryEn: 'Custom',
      flag: '📍',
      latitude: lat,
      longitude: lng,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    };

    setSelectedCity(customCity);
    setLocationMode('city');
    setIsGpsActive(false);
    setIsManualCoords(true);
    if (syncDrafts) {
      setDraftLat(trimmedLat);
      setDraftLng(trimmedLng);
    }

    const prof = getAutomatedPrayerProfile(undefined, undefined, lat, lng);
    setAutoProfile(prof);
    setMethod(prof.method);
    setMadhab(prof.madhab);

    resolveTimezoneForCoords(lat, lng).then((tz) => {
      if (tz) {
        setSelectedCity((prev) => (prev.id === customCity.id ? { ...prev, timezone: tz } : prev));
      }
    });

    // Asynchronously reverse geocode to get the actual location/city name
    safeFetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=${lang}`,
      3500
    )
      .then((res) => res.json())
      .then((data) => {
        const detected = data.locality || data.city || data.principalSubdivision;
        if (detected) {
          setPlaceLabel(detected);
          setSelectedCity((prev) =>
            prev.id !== customCity.id
              ? prev
              : {
                  ...prev,
                  name: detected,
                  nameAr: lang === 'ar' ? detected : prev.nameAr,
                  nameEn: lang === 'en' ? detected : prev.nameEn,
                }
          );
        }
      })
      .catch(() => { });
  };

  const handleSelectSearchResult = (city: CityConfig) => {
    setSelectedCity(city);
    setLocationMode('city');
    setIsGpsActive(false);
    setIsManualCoords(false);
    setDraftLat(city.latitude.toString());
    setDraftLng(city.longitude.toString());
    setPlaceLabel(getCityDisplayName(city, lang));
    setCoordError(null);
    setSearchQuery('');
    setSearchResults([]);

    const prof = getAutomatedPrayerProfile(city.country, undefined, city.latitude, city.longitude);
    setAutoProfile(prof);
    setMethod(prof.method);
    setMadhab(prof.madhab);

    if (!isValidIanaTimeZone(city.timezone) || city.timezone === 'UTC') {
      resolveTimezoneForCoords(city.latitude, city.longitude).then((tz) => {
        if (tz) {
          setSelectedCity((prev) => (prev.id === city.id ? { ...prev, timezone: tz } : prev));
        }
      });
    }
  };

  const handleDetectGps = async () => {
    setDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        let name = lang === 'ar' ? 'موقع GPS تلقائي' : lang === 'en' ? 'Automatic GPS Position' : 'Position GPS automatique';
        let country: string | undefined;
        let countryCode: string | undefined;
        try {
          const [geo] = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          if (geo?.city) name = geo.city;
          if (geo?.country) country = geo.country;
          if (geo?.isoCountryCode) countryCode = geo.isoCountryCode;
        } catch (_) { }
        setDetectedCityName(name);
        setLocationMode('gps');
        setIsGpsActive(true);
        setIsManualCoords(false);
        setCoordError(null);
        setDraftLat(loc.coords.latitude.toFixed(4));
        setDraftLng(loc.coords.longitude.toFixed(4));

        const gpsCity: CityConfig = {
          id: 'gps_detected',
          name: name,
          nameAr: name,
          nameEn: name,
          country: country || (lang === 'ar' ? 'موقع تلقائي' : lang === 'en' ? 'Auto Position' : 'Position Automatique'),
          flag: countryCode ? getCountryFlag(countryCode) : '📍',
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        };
        setSelectedCity(gpsCity);

        // Automatisation globale des prières selon le pays / coordonnées GPS
        const prof = getAutomatedPrayerProfile(country, countryCode, loc.coords.latitude, loc.coords.longitude);
        setAutoProfile(prof);
        setMethod(prof.method);
        setMadhab(prof.madhab);
      } else {
        setCoordError(
          lang === 'ar'
            ? 'تم رفض إذن الموقع. اختر مدينة أو أدخل الإحداثيات يدويًا.'
            : lang === 'en'
              ? 'Location permission denied. Choose a city or enter coordinates manually.'
              : "Autorisation de localisation refusée. Choisissez une ville ou saisissez les coordonnées."
        );
      }
    } catch (e) {
      console.log('GPS detection error:', e);
      setCoordError(
        lang === 'ar'
          ? 'تعذّر تحديد الموقع. اختر مدينة أو أدخل الإحداثيات يدويًا.'
          : lang === 'en'
            ? 'Could not get your position. Choose a city or enter coordinates manually.'
            : "Position indisponible. Choisissez une ville ou saisissez les coordonnées."
      );
    } finally {
      setDetectingGps(false);
    }
  };

  const handleFinish = () => {
    stopAudioPreview();
    const chosenVoice =
      adhanSoundType === 'beep' || adhanSoundType === 'system_default'
        ? 'system_default'
        : adhanSoundType;

    onComplete({
      locationMode,
      selectedCity,
      calculationMethod: method,
      madhab,
      highLatitudeRule: autoProfile.highLatitudeRule,
      language: lang,
      themeMode,
      keepAwakeMode,
      ongoingNotification,
      hasCompletedOnboarding: true,
      adhanAudio: {
        ...initialSettings.adhanAudio,
        fajr: !!prayerNotifications.fajr,
        sunrise: !!prayerNotifications.sunrise,
        dhuhr: !!prayerNotifications.dhuhr,
        asr: !!prayerNotifications.asr,
        maghrib: !!prayerNotifications.maghrib,
        isha: !!prayerNotifications.isha,
        middleOfTheNight: false,
        lastThirdOfTheNight: false,
        soundType: chosenVoice,
        prayerSounds: {
          fajr: 'fajr_makkah',
          sunrise: 'system_default',
          dhuhr: 'makkah',
          asr: 'makkah',
          maghrib: 'makkah',
          isha: 'makkah',
          middleOfTheNight: 'system_default',
          lastThirdOfTheNight: 'system_default',
        },
        preReminderMinutes,
      },
      quranSettings: {
        ...initialSettings.quranSettings,
        reciterId: quranReciterId,
        translationLang: quranTranslationLang,
      },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: BRAND.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={BRAND.bg} />

      {/* Floating Top Bar with Navigation and Centered Step Dots */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(18, 19, 22, 0.98)', 'rgba(18, 19, 22, 0.85)', 'rgba(18, 19, 22, 0)']
            : ['rgba(250, 247, 242, 0.98)', 'rgba(250, 247, 242, 0.85)', 'rgba(250, 247, 242, 0)']
        }
        locations={[0, 0.65, 1]}
        style={[
          styles.topBarWrapper,
          {
            paddingTop: Math.max(insets.top, 10) + 4,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.topBar} pointerEvents="box-none">
          {step > 1 ? (
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={19}
              angle="diagonal"
              innerBackgroundColor={BRAND.blue}
            >
              <TouchableOpacity style={styles.navBtn} onPress={() => setStep(step - 1)}>
                <Ionicons
                  name={isRTL ? 'arrow-forward' : 'arrow-back'}
                  size={20}
                  color="#F2E7D2"
                />
              </TouchableOpacity>
            </GoldBorderCard>
          ) : (
            <View style={styles.navPlaceholder} />
          )}

          {/* Step Indicator Dots (7 steps) */}
          <GoldBorderCard
            borderWidth={1.2}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={BRAND.blue}
            contentStyle={{ paddingHorizontal: 10, paddingVertical: 5 }}
          >
            <View style={styles.indicatorRow}>
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      backgroundColor: step === i ? '#F2E7D2' : 'rgba(242, 231, 210, 0.40)',
                      width: step === i ? 22 : 6,
                    },
                  ]}
                />
              ))}
            </View>
          </GoldBorderCard>

          <View style={styles.navPlaceholder} />
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 10) + 60,
            paddingBottom: Math.max(insets.bottom, 16) + 90,
          },
          step === 1 && styles.fullPageContent,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.step1Container}>
            {/* Icône officielle de l'application (Médaillon Circulaire Foreground SVG) */}
            <View style={styles.heroIconBox}>
              <SvgXml xml={HERO_ICON_XML} width={HERO_ICON_SIZE} height={HERO_ICON_SIZE} />
            </View>

            {/* Logo SVG wordmark Wal-asr (Bleu en Light, Crème en Dark, Arabe en mode ar) */}
            <SvgXml
              xml={
                lang === 'ar'
                  ? isDark
                    ? WALASR_LOGO_AR_CREAM_SVG
                    : WALASR_LOGO_AR_PETROL_SVG
                  : isDark
                    ? WALASR_LOGO_DARK_SVG
                    : WALASR_LOGO_LIGHT_SVG
              }
              width={lang === 'ar' ? Math.round(LOGO_HEIGHT * 1.5 * 2.22) : LOGO_WIDTH}
              height={lang === 'ar' ? Math.round(LOGO_HEIGHT * 1.5) : LOGO_HEIGHT}
              style={{ marginBottom: 10 }}
            />

            <Text
              style={styles.greetingHeader}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {t.salam}
            </Text>

            {/* Bénédiction / Sous-titre dans la langue sélectionnée */}
            <Text style={styles.greetingTranslation}>{t.salamTranslation}</Text>

            {/* Welcome Title & Subtitle */}
            <Text style={styles.welcomeTitle}>{t.welcomeTitle}</Text>
            <Text style={styles.welcomeSubtitle}>{t.welcomeSubtitle}</Text>

            {/* Deux premiers choix : Langue et Mode d'affichage */}
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={20}
              angle="diagonal"
              glow={isDark}
              innerBackgroundColor={BRAND.card}
              style={{ width: '100%', maxWidth: 420, marginTop: 12 }}
              contentStyle={styles.firstChoicesCard}
            >
              {/* Choix 1 : Langue */}
              <View style={styles.choiceSection}>
                <View style={[styles.choiceHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={styles.choiceHeaderLeft}>
                    <Ionicons name="globe-outline" size={13.5} color={BRAND.gold} />
                    <Text style={styles.choiceSectionTitle}>
                      {lang === 'ar' ? 'اللغة' : lang === 'en' ? 'Language' : 'Langue'}
                    </Text>
                  </View>
                </View>
                <View style={[styles.choicePillsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    { code: 'fr', label: 'Français' },
                    { code: 'en', label: 'English' },
                    { code: 'ar', label: 'العربية' },
                  ].map((item) => {
                    const isSel = lang === item.code;
                    return isSel ? (
                      <GoldBorderCard
                        key={item.code}
                        borderWidth={1.5}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={BRAND.blue}
                        style={{ flex: 1 }}
                      >
                        <TouchableOpacity
                          style={styles.choicePillSelected}
                          onPress={() => {
                            const newCode = item.code as SupportedLanguage;
                            setLang(newCode);
                            setQuranTranslationLang(newCode === 'ar' ? 'ar_only' : newCode === 'en' ? 'en' : 'fr');
                          }}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.choicePillTextSelected}>
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      </GoldBorderCard>
                    ) : (
                      <TouchableOpacity
                        key={item.code}
                        style={styles.choicePill}
                        onPress={() => {
                          const newCode = item.code as SupportedLanguage;
                          setLang(newCode);
                          setQuranTranslationLang(newCode === 'ar' ? 'ar_only' : newCode === 'en' ? 'en' : 'fr');
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.choicePillText}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.choiceDivider} />

              {/* Choix 2 : Mode d'affichage (Auto / Clair / Sombre) avec indication du mobile */}
              <View style={styles.choiceSection}>
                <View style={[styles.choiceHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={styles.choiceHeaderLeft}>
                    <Ionicons name="contrast-outline" size={13.5} color={BRAND.gold} />
                    <Text style={styles.choiceSectionTitle}>
                      {lang === 'ar' ? 'المظهر' : lang === 'en' ? 'Theme' : 'Thème'}
                    </Text>
                  </View>
                  {/* Badge indiquant le mode actuel du mobile */}
                  <GoldBorderCard
                    borderWidth={1.2}
                    borderRadius={8}
                    angle="diagonal"
                    innerBackgroundColor={BRAND.blue}
                  >
                    <View style={[styles.systemBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons
                        name="phone-portrait-outline"
                        size={10.5}
                        color="#F2E7D2"
                        style={{ marginRight: isRTL ? 0 : 4, marginLeft: isRTL ? 4 : 0 }}
                      />
                      <Text style={styles.systemBadgeText}>
                        {lang === 'ar'
                          ? (systemScheme === 'dark' ? 'الهاتف : داكن' : 'الهاتف : فاتح')
                          : lang === 'en'
                            ? (systemScheme === 'dark' ? 'Device: Dark' : 'Device: Light')
                            : (systemScheme === 'dark' ? 'Mobile : Sombre' : 'Mobile : Clair')}
                      </Text>
                    </View>
                  </GoldBorderCard>
                </View>
                <View style={[styles.choicePillsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {[
                    {
                      key: 'auto',
                      label: lang === 'ar' ? 'تلقائي' : lang === 'en' ? 'Auto' : 'Auto',
                      icon: 'phone-portrait-outline',
                      activeIcon: 'phone-portrait',
                    },
                    {
                      key: 'light',
                      label: lang === 'ar' ? 'فاتح' : lang === 'en' ? 'Light' : 'Clair',
                      icon: 'sunny-outline',
                      activeIcon: 'sunny',
                    },
                    {
                      key: 'dark',
                      label: lang === 'ar' ? 'داكن' : lang === 'en' ? 'Dark' : 'Sombre',
                      icon: 'moon-outline',
                      activeIcon: 'moon',
                    },
                  ].map((item) => {
                    const isSel = themeMode === item.key;
                    return isSel ? (
                      <GoldBorderCard
                        key={item.key}
                        borderWidth={1.5}
                        borderRadius={12}
                        angle="diagonal"
                        innerBackgroundColor={BRAND.blue}
                        style={{ flex: 1 }}
                      >
                        <TouchableOpacity
                          style={styles.choicePillSelected}
                          onPress={() => setThemeMode(item.key as 'auto' | 'light' | 'dark')}
                          activeOpacity={0.8}
                        >
                          <Ionicons
                            name={item.activeIcon as any}
                            size={13.5}
                            color="#F2E7D2"
                            style={{ marginRight: isRTL ? 0 : 4, marginLeft: isRTL ? 4 : 0 }}
                          />
                          <Text style={styles.choicePillTextSelected}>
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      </GoldBorderCard>
                    ) : (
                      <TouchableOpacity
                        key={item.key}
                        style={styles.choicePill}
                        onPress={() => setThemeMode(item.key as 'auto' | 'light' | 'dark')}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={item.icon as any}
                          size={13.5}
                          color={BRAND.textPrimary}
                          style={{ marginRight: isRTL ? 0 : 4, marginLeft: isRTL ? 4 : 0 }}
                        />
                        <Text style={styles.choicePillText}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </GoldBorderCard>
          </View>
        )}

        {/* STEP 2 : LOCATION (INSPIRÉ DE MIHRAB & ADAPTÉ WAL-ASR) */}
        {step === 2 && (
          <View style={[styles.stepContainer, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.stepHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={19}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
              >
                <View style={styles.stepIconBoxSmall}>
                  <Ionicons name="location-sharp" size={20} color="#F2E7D2" />
                </View>
              </GoldBorderCard>
              <Text style={[styles.stepTitle, isRTL && { textAlign: 'right' }]}>{t.whereAreYouTitle}</Text>
            </View>
            <Text style={[styles.stepDesc, isRTL && { textAlign: 'right' }]}>{t.whereAreYouDesc}</Text>

            {/* Option 1 : Détection GPS Automatique */}
            {isGpsActive ? (
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={14}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
                style={{ width: '100%', marginBottom: 12 }}
              >
                <TouchableOpacity
                  style={styles.gpsActionBtn}
                  onPress={handleDetectGps}
                  disabled={detectingGps}
                  activeOpacity={0.8}
                >
                  <View style={styles.btnIconWrap}>
                    {detectingGps ? (
                      <ActivityIndicator size="small" color="#F2E7D2" />
                    ) : (
                      <Ionicons name="navigate-circle" size={24} color="#F2E7D2" />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Text style={[styles.gpsBtnTitle, { color: '#F2E7D2' }]}>
                        {detectingGps ? t.detectingGps : (detectedCityName || t.gpsDetected)}
                      </Text>
                      <View style={{ backgroundColor: 'rgba(242, 231, 210, 0.22)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(242, 231, 210, 0.4)' }}>
                        <Text style={{ fontSize: 11, fontFamily: 'Outfit_700Bold', color: '#F2E7D2' }}>
                          {isRTL ? 'مفعّل' : '✓ Activé'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              </GoldBorderCard>
            ) : (
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={14}
                angle="diagonal"
                innerBackgroundColor={BRAND.card}
                style={{ width: '100%', marginBottom: 12 }}
              >
                <TouchableOpacity
                  style={styles.gpsActionBtn}
                  onPress={handleDetectGps}
                  disabled={detectingGps}
                  activeOpacity={0.8}
                >
                  <View style={styles.btnIconWrap}>
                    {detectingGps ? (
                      <ActivityIndicator size="small" color={isDark ? BRAND.gold : BRAND.blue} />
                    ) : (
                      <Ionicons name="navigate-circle-outline" size={24} color={isDark ? BRAND.gold : BRAND.blue} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gpsBtnTitle}>
                      {detectingGps ? t.detectingGps : t.useGpsBtn}
                    </Text>
                  </View>
                </TouchableOpacity>
              </GoldBorderCard>
            )}

            {/* Carte Satellite / Plan Interactive (identique à celle des Réglages) */}
            <View style={styles.mapSectionWrapper}>
              <WalAsrLocationMap
                latitude={selectedCity.latitude}
                longitude={selectedCity.longitude}
                accuracy={locationMode === 'gps' ? 10 : null}
                altitude={null}
                locationName={detectedCityName || getCityDisplayName(selectedCity, lang)}
                isDark={isDark}
                height={230}
                isRTL={isRTL}
                onCoordinatesChange={(lat, lng) => {
                  setPlaceLabel(undefined);
                  applyManualCoordinates(lat.toFixed(4), lng.toFixed(4), undefined, true);
                }}
              />
            </View>

            {/* Séparateur élégant */}
            <View style={styles.orDividerContainer}>
              <View style={styles.orDividerBar} />
              <Text style={styles.orDividerText}>
                — {isRTL ? 'أو تحديد يدوي' : 'OU LOCALISATION MANUELLE'} —
              </Text>
              <View style={styles.orDividerBar} />
            </View>

            {/* Option 2 : Carte Localisation Manuelle */}
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={18}
              angle="diagonal"
              innerBackgroundColor={BRAND.card}
              style={{ width: '100%', marginBottom: 16 }}
              contentStyle={{ padding: 16 }}
            >
              <View style={[styles.manualHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons
                  name="search"
                  size={20}
                  color={BRAND.gold}
                  style={isRTL ? { marginLeft: 8 } : { marginRight: 8 }}
                />
                <Text style={styles.manualTitle}>{t.manualLocationTitle}</Text>
              </View>

              {/* Champ Recherche Ville / Adresse */}
              <Text style={[styles.inputLabel, isRTL && { textAlign: 'right' }]}>
                {t.searchCityLabel}
              </Text>
              <View style={[styles.searchInputWrapper, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={BRAND.textMuted}
                  style={isRTL ? { marginLeft: 8 } : { marginRight: 8 }}
                />
                <TextInput
                  value={searchQuery}
                  onChangeText={(txt) => {
                    setSearchQuery(txt);
                    setCoordError(null);
                  }}
                  placeholder={t.searchCityPlaceholder}
                  placeholderTextColor={BRAND.textMuted}
                  style={[styles.searchInput, isRTL && { textAlign: 'right' }]}
                  autoCorrect={false}
                  autoCapitalize="words"
                />
                {isSearching ? (
                  <ActivityIndicator size="small" color={BRAND.gold} style={{ marginLeft: 6 }} />
                ) : searchQuery.length > 0 ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={10}>
                    <Ionicons name="close-circle" size={18} color={BRAND.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Résultats de recherche dynamiques */}
              {searchQuery.trim().length >= 2 && (
                <View style={styles.searchResultsContainer}>
                  {searchResults.length > 0 ? (
                    searchResults.slice(0, 6).map((city) => {
                      const isSelected = locationMode === 'city' && selectedCity.id === city.id;
                      return (
                        <TouchableOpacity
                          key={city.id}
                          style={[
                            styles.searchResultItem,
                            isSelected && styles.searchResultItemSelected,
                            isRTL && { flexDirection: 'row-reverse' },
                          ]}
                          onPress={() => handleSelectSearchResult(city)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.resultFlag}>{city.flag}</Text>
                          <View style={{ flex: 1, paddingHorizontal: 10 }}>
                            <Text
                              style={[
                                styles.resultName,
                                isSelected && { color: BRAND.gold, fontWeight: '800' },
                                isRTL && { textAlign: 'right' },
                              ]}
                            >
                              {getCityDisplayName(city, lang)}
                            </Text>
                            <Text
                              style={[styles.resultCountry, isRTL && { textAlign: 'right' }]}
                              numberOfLines={1}
                            >
                              {city.country || ''} • {city.latitude.toFixed(2)}°, {city.longitude.toFixed(2)}°
                            </Text>
                          </View>
                          {isSelected ? (
                            <Ionicons name="checkmark-circle" size={20} color={BRAND.gold} />
                          ) : (
                            <Ionicons
                              name={isRTL ? 'chevron-back' : 'chevron-forward'}
                              size={16}
                              color={BRAND.textMuted}
                            />
                          )}
                        </TouchableOpacity>
                      );
                    })
                  ) : !isSearching ? (
                    <View style={styles.noResultBox}>
                      <Text style={styles.noResultText}>{t.noResultsFound}</Text>
                    </View>
                  ) : null}
                </View>
              )}

              {/* Champ Coordonnées Décimales */}
              <Text style={[styles.inputLabel, { marginTop: 18 }, isRTL && { textAlign: 'right' }]}>
                {t.decimalCoordsLabel}
              </Text>

              <View style={styles.coordInputsContainer}>
                <TextInput
                  value={draftLat}
                  onChangeText={(val) => {
                    if (val === draftLat) return;
                    setDraftLat(val);
                    setCoordError(null);
                    setPlaceLabel(undefined);
                    setIsManualCoords(true);
                    setLocationMode('city');
                    applyManualCoordinates(val, draftLng);
                  }}
                  keyboardType="numbers-and-punctuation"
                  placeholder={t.latitudePlaceholder}
                  placeholderTextColor={BRAND.textMuted}
                  style={[styles.coordInput, isRTL && { textAlign: 'right' }]}
                />
                <TextInput
                  value={draftLng}
                  onChangeText={(val) => {
                    if (val === draftLng) return;
                    setDraftLng(val);
                    setCoordError(null);
                    setPlaceLabel(undefined);
                    setIsManualCoords(true);
                    setLocationMode('city');
                    applyManualCoordinates(draftLat, val);
                  }}
                  keyboardType="numbers-and-punctuation"
                  placeholder={t.longitudePlaceholder}
                  placeholderTextColor={BRAND.textMuted}
                  style={[styles.coordInput, isRTL && { textAlign: 'right' }]}
                />
              </View>

              {coordError && (
                <View style={[styles.errorRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="alert-circle" size={16} color="#DC2626" />
                  <Text style={styles.errorText}>{coordError}</Text>
                </View>
              )}

              {/* Badge indicatif si un lieu ou des coordonnées manuelles sont sélectionnées */}
              {locationMode === 'city' && selectedCity && (
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={12}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                  style={{ marginTop: 14 }}
                >
                  <View style={[styles.selectedCityBadge, { backgroundColor: 'transparent', borderWidth: 0, marginTop: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="checkmark-circle" size={18} color="#F2E7D2" />
                    <Text style={styles.selectedCityText} numberOfLines={1}>
                      {t.selectedLocationLabel} : {selectedCity.flag} {selectedCity.name} ({selectedCity.latitude.toFixed(3)}°, {selectedCity.longitude.toFixed(3)}°)
                    </Text>
                  </View>
                </GoldBorderCard>
              )}
            </GoldBorderCard>
          </View>
        )}

        {/* STEP 3 : JURISPRUDENCE & METHODE DE CALCUL AUTOMATISÉE */}
        {step === 3 && (
          <View style={[styles.stepContainer, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.stepHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={19}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
              >
                <View style={styles.stepIconBoxSmall}>
                  <Ionicons name="book-outline" size={20} color="#F2E7D2" />
                </View>
              </GoldBorderCard>
              <Text style={[styles.stepTitle, isRTL && { textAlign: 'right' }]}>
                {t.stepJurisprudenceTitle}
              </Text>
            </View>
            <Text style={[styles.stepDesc, isRTL && { textAlign: 'right' }]}>
              {t.stepJurisprudenceDesc}
            </Text>

            {/* 1. SECTION MADHAB AU PREMIER PLAN */}
            <View style={{ width: '100%', marginBottom: 20 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="school-outline" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>{t.madhabTitle}</Text>
              </View>
              <Text style={[styles.sectionHeaderSub, isRTL && { textAlign: 'right' }]}>
                {t.madhabSectionSub}
              </Text>

              <View style={styles.madhabRow}>
                {madhab === 'shafi' ? (
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={16}
                    angle="diagonal"
                    innerBackgroundColor={BRAND.blue}
                    style={{ flex: 1 }}
                  >
                    <TouchableOpacity
                      style={[styles.madhabCard, { backgroundColor: 'transparent', borderWidth: 0 }]}
                      onPress={() => setMadhab('shafi')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.madhabName, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                        {t.madhabStandard}
                      </Text>
                      <Text style={[styles.madhabDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                        {t.madhabStandardDesc}
                      </Text>
                    </TouchableOpacity>
                  </GoldBorderCard>
                ) : (
                  <TouchableOpacity
                    style={[styles.madhabCard, { backgroundColor: BRAND.card, borderColor: BRAND.borderDiscreet }]}
                    onPress={() => setMadhab('shafi')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.madhabName, isRTL && { textAlign: 'right' }]}>
                      {t.madhabStandard}
                    </Text>
                    <Text style={[styles.madhabDesc, isRTL && { textAlign: 'right' }]}>
                      {t.madhabStandardDesc}
                    </Text>
                  </TouchableOpacity>
                )}

                {madhab === 'hanafi' ? (
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={16}
                    angle="diagonal"
                    innerBackgroundColor={BRAND.blue}
                    style={{ flex: 1 }}
                  >
                    <TouchableOpacity
                      style={[styles.madhabCard, { backgroundColor: 'transparent', borderWidth: 0 }]}
                      onPress={() => setMadhab('hanafi')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.madhabName, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                        {t.madhabHanafi}
                      </Text>
                      <Text style={[styles.madhabDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                        {t.madhabHanafiDesc}
                      </Text>
                    </TouchableOpacity>
                  </GoldBorderCard>
                ) : (
                  <TouchableOpacity
                    style={[styles.madhabCard, { backgroundColor: BRAND.card, borderColor: BRAND.borderDiscreet }]}
                    onPress={() => setMadhab('hanafi')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.madhabName, isRTL && { textAlign: 'right' }]}>
                      {t.madhabHanafi}
                    </Text>
                    <Text style={[styles.madhabDesc, isRTL && { textAlign: 'right' }]}>
                      {t.madhabHanafiDesc}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* 2. SECTION METHODE DE CALCUL AUTOMATISÉE */}
            <View style={{ width: '100%', marginBottom: 12 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="sparkles" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>{t.stepMethodTitle}</Text>
              </View>

              {/* Carte de la méthode automatique recommandée */}
              <GoldBorderCard
                borderWidth={1.5}
                borderRadius={18}
                angle="diagonal"
                innerBackgroundColor={BRAND.card}
                style={{ width: '100%' }}
                contentStyle={{ padding: 14, gap: 4 }}
              >
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={8}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                  style={{ alignSelf: 'flex-start', marginBottom: 6 }}
                >
                  <View style={[styles.autoBadge, { backgroundColor: 'transparent', borderWidth: 0, marginBottom: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="checkmark-done" size={15} color="#F2E7D2" />
                    <Text style={styles.autoBadgeText}>
                      {`${t.autoMethodRecommendedPrefix} : ${lang === 'ar' ? autoProfile.regionNameAr : lang === 'en' ? autoProfile.regionNameEn : autoProfile.regionNameFr}`}
                    </Text>
                  </View>
                </GoldBorderCard>

                <Text style={[styles.autoMethodTitle, isRTL && { textAlign: 'right' }]}>
                  {getMethodDisplayName(method, lang)}
                </Text>

                <Text style={[styles.autoMethodSub, isRTL && { textAlign: 'right' }]}>
                  {(() => {
                    const currentMethodItem = CALCULATION_METHODS.find((m) => m.key === method);
                    return currentMethodItem
                      ? getMethodDescription(currentMethodItem, lang)
                      : (lang === 'ar' ? autoProfile.reasonAr : lang === 'en' ? autoProfile.reasonEn : autoProfile.reasonFr);
                  })()}
                </Text>

                {/* Bouton pour personnaliser si besoin */}
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={12}
                  angle="diagonal"
                  innerBackgroundColor={isCustomMethodExpanded ? BRAND.blue : BRAND.cardAlt}
                  style={{ marginTop: 10, width: '100%' }}
                >
                  <TouchableOpacity
                    style={[styles.customMethodToggleBtn, isRTL && { flexDirection: 'row-reverse' }]}
                    onPress={() => setIsCustomMethodExpanded((prev) => !prev)}
                    activeOpacity={0.8}
                  >
                    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons
                        name={isCustomMethodExpanded ? 'close-circle-outline' : 'options-outline'}
                        size={17}
                        color={isCustomMethodExpanded ? '#F2E7D2' : BRAND.gold}
                      />
                      <Text
                        style={[
                          styles.customMethodToggleText,
                          isCustomMethodExpanded && { color: '#F2E7D2', fontFamily: 'Outfit_700Bold' },
                        ]}
                      >
                        {isCustomMethodExpanded
                          ? (lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Close' : 'Fermer')
                          : (lang === 'ar' ? 'تعديل' : 'Modifier')}
                      </Text>
                    </View>
                    <Ionicons
                      name={isCustomMethodExpanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={isCustomMethodExpanded ? '#F2E7D2' : BRAND.gold}
                    />
                  </TouchableOpacity>
                </GoldBorderCard>
              </GoldBorderCard>

              {/* Liste déroulante des autres méthodes si dépliée */}
              {isCustomMethodExpanded && (
                <View style={[styles.optionsList, { marginTop: 10 }]}>
                  {CALCULATION_METHODS.map((m) => {
                    const isSelected = method === m.key;
                    return isSelected ? (
                      <GoldBorderCard
                        key={m.key}
                        borderWidth={1.5}
                        borderRadius={16}
                        angle="diagonal"
                        innerBackgroundColor={BRAND.blue}
                        style={{ width: '100%', marginBottom: 10 }}
                      >
                        <TouchableOpacity
                          style={[styles.optionCard, { backgroundColor: 'transparent', borderWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}
                          onPress={() => setMethod(m.key)}
                          activeOpacity={0.8}
                        >
                          <View style={[styles.optionRadio, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]}>
                            <View style={styles.optionRadioInner} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.optionTitle, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                              {getMethodDisplayName(m.key, lang)}
                            </Text>
                            <Text style={[styles.optionDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                              {getMethodDescription(m, lang)}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      </GoldBorderCard>
                    ) : (
                      <TouchableOpacity
                        key={m.key}
                        style={[styles.optionCard, { backgroundColor: BRAND.card, borderColor: BRAND.borderDiscreet, marginBottom: 10 }, isRTL && { flexDirection: 'row-reverse' }]}
                        onPress={() => setMethod(m.key)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.optionRadio, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optionTitle, isRTL && { textAlign: 'right' }]}>
                            {getMethodDisplayName(m.key, lang)}
                          </Text>
                          <Text style={[styles.optionDesc, isRTL && { textAlign: 'right' }]}>
                            {getMethodDescription(m, lang)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}

        {/* STEP 4 : ADHAN & NOTIFICATIONS */}
        {step === 4 && (
          <View style={[styles.stepContainer, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.stepHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={19}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
              >
                <View style={styles.stepIconBoxSmall}>
                  <Ionicons name="notifications-outline" size={20} color="#F2E7D2" />
                </View>
              </GoldBorderCard>
              <Text style={[styles.stepTitle, isRTL && { textAlign: 'right' }]}>{t.stepAdhanTitle}</Text>
            </View>
            <Text style={[styles.stepDesc, isRTL && { textAlign: 'right' }]}>{t.stepAdhanDesc}</Text>

            {/* Location & Calculation Method Info Card */}
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={16}
              angle="diagonal"
              innerBackgroundColor={BRAND.card}
              style={{ width: '100%', marginBottom: 16 }}
              contentStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
            >
              {/* Top Row: Location Flag & City (Left) + Today Badge (Right) */}
              <View style={[styles.locationCardTopRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.locationCardCityWrap, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={styles.locationCardFlag}>{selectedCity.flag}</Text>
                  <Text style={[styles.locationCardCityText, isRTL && { textAlign: 'right' }]}>
                    {getCityDisplayName(selectedCity, lang)}
                  </Text>
                </View>

                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={8}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={[styles.locationCardBadge, { backgroundColor: 'transparent', borderWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="time-outline" size={13} color="#F2E7D2" />
                    <Text style={styles.locationCardBadgeText}>
                      {t.recapTodayTimes}
                    </Text>
                  </View>
                </GoldBorderCard>
              </View>

              {/* Subtle Divider */}
              <View style={styles.locationCardDivider} />

              {/* Bottom Row: Calculation Method & Madhab full width */}
              <View style={[styles.locationCardBottomRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="compass-outline" size={14} color={isDark ? BRAND.gold : '#835e24'} />
                <Text
                  style={[
                    styles.locationCardSubText,
                    isRTL && { textAlign: 'right', marginRight: 6, marginLeft: 0 },
                  ]}
                  numberOfLines={1}
                >
                  {getMethodDisplayName(method, lang)} · {madhab === 'hanafi' ? t.madhabHanafi : t.madhabStandard}
                </Text>
              </View>
            </GoldBorderCard>

            {/* List of Prayer Cards with Default Adhans & Audio Preview */}
            <View style={{ width: '100%', marginBottom: 20, gap: 10 }}>
              {[
                {
                  key: 'fajr',
                  name: t.prayerFajr,
                  time: previewPrayerTimes.fajr,
                  defaultVoiceKey: 'fajr_makkah',
                  defaultVoiceName: lang === 'ar' ? 'أذان الفجر · مكة المكرمة' : lang === 'en' ? 'Fajr Adhan · Makkah' : 'Adhan du Fajr · La Mecque',
                  isSystemOnly: false,
                },
                {
                  key: 'sunrise',
                  name: t.prayerSunrise,
                  time: previewPrayerTimes.sunrise,
                  defaultVoiceKey: 'system_default',
                  defaultVoiceName: lang === 'ar' ? 'نغمة الهاتف' : lang === 'en' ? 'Phone ringtone' : 'Sonnerie du téléphone',
                  isSystemOnly: true,
                },
                {
                  key: 'dhuhr',
                  name: t.prayerDhuhr,
                  time: previewPrayerTimes.dhuhr,
                  defaultVoiceKey: 'makkah',
                  defaultVoiceName: lang === 'ar' ? 'الأذان · مكة المكرمة' : lang === 'en' ? 'Adhan · Makkah' : 'Adhan · La Mecque',
                  isSystemOnly: false,
                },
                {
                  key: 'asr',
                  name: t.prayerAsr,
                  time: previewPrayerTimes.asr,
                  defaultVoiceKey: 'makkah',
                  defaultVoiceName: lang === 'ar' ? 'الأذان · مكة المكرمة' : lang === 'en' ? 'Adhan · Makkah' : 'Adhan · La Mecque',
                  isSystemOnly: false,
                },
                {
                  key: 'maghrib',
                  name: t.prayerMaghrib,
                  time: previewPrayerTimes.maghrib,
                  defaultVoiceKey: 'makkah',
                  defaultVoiceName: lang === 'ar' ? 'الأذان · مكة المكرمة' : lang === 'en' ? 'Adhan · Makkah' : 'Adhan · La Mecque',
                  isSystemOnly: false,
                },
                {
                  key: 'isha',
                  name: t.prayerIsha,
                  time: previewPrayerTimes.isha,
                  defaultVoiceKey: 'makkah',
                  defaultVoiceName: lang === 'ar' ? 'الأذان · مكة المكرمة' : lang === 'en' ? 'Adhan · Makkah' : 'Adhan · La Mecque',
                  isSystemOnly: false,
                },
              ].map((p) => {
                const isEnabled = !!prayerNotifications[p.key];
                const isNext = previewPrayerTimes.nextPrayer === p.key;
                const displayTime = isRTL ? toArabicDigits(p.time) : p.time;
                const defaultTag = lang === 'ar' ? '(افتراضي)' : lang === 'en' ? '(Default)' : '(Par défaut)';

                return (
                  <GoldBorderCard
                    key={p.key}
                    borderWidth={isEnabled ? (isNext ? 1.5 : 1.2) : 1}
                    borderRadius={16}
                    angle="diagonal"
                    glow={isNext}
                    innerBackgroundColor={
                      isEnabled
                        ? (isNext ? BRAND.blue : BRAND.card)
                        : BRAND.cardAlt
                    }
                    style={{ width: '100%' }}
                    contentStyle={{ padding: 12 }}
                  >
                    {/* Top Row: Icon + Name + Next Badge + Time + Switch */}
                    <View style={[styles.prayerCardTopRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[styles.prayerCardHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                        <AstroLottie
                          name={getPrayerLottieName(p.key)}
                          size={28}
                          isDark={isDark}
                        />
                        <View style={[styles.prayerCardNameCol, isRTL ? { marginRight: 10, alignItems: 'flex-end' } : { marginLeft: 10 }]}>
                          <View style={[styles.prayerCardTitleWithBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={[
                              styles.prayerCardTitleText,
                              isNext ? styles.prayerCardTitleTextNext : styles.prayerCardTitleTextNormal,
                              !isEnabled && styles.prayerCardTitleTextDisabled,
                              isRTL && { textAlign: 'right' }
                            ]}>
                              {p.name}
                            </Text>
                            {isNext && (
                              <View style={[styles.prayerNextBadge, isRTL && { marginLeft: 0, marginRight: 6 }]}>
                                <Text style={styles.prayerNextBadgeText}>
                                  {lang === 'ar' ? 'القادمة' : lang === 'en' ? 'Next' : 'Suivante'}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={[
                            styles.prayerCardTimeText,
                            isNext ? styles.prayerCardTimeTextNext : styles.prayerCardTimeTextNormal,
                            !isEnabled && styles.prayerCardTimeTextDisabled,
                          ]}>
                            {displayTime}
                          </Text>
                        </View>
                      </View>

                      <Switch
                        value={isEnabled}
                        onValueChange={() => togglePrayerNotification(p.key)}
                        trackColor={{
                          false: isDark ? '#334155' : '#CBD5E1',
                          true: BRAND.blue,
                        }}
                        thumbColor={isDark ? '#F2E7D2' : '#FFFFFF'}
                      />
                    </View>

                    {/* Bottom Row: Default Audio Info */}
                    <View style={[styles.prayerCardDivider, isNext && styles.prayerCardDividerNext]} />
                    <View style={[styles.prayerCardBottomRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={[styles.prayerVoiceInfo, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Ionicons
                          name={p.isSystemOnly ? 'notifications-outline' : 'volume-high-outline'}
                          size={15}
                          color={isEnabled ? (isNext ? BRAND.goldLight : (isDark ? BRAND.gold : '#835e24')) : BRAND.textMuted}
                        />
                        <Text
                          style={[
                            styles.prayerVoiceText,
                            isNext ? styles.prayerVoiceTextNext : styles.prayerVoiceTextNormal,
                            !isEnabled && styles.prayerVoiceTextDisabled,
                            isRTL && { textAlign: 'right', marginRight: 6, marginLeft: 0 },
                          ]}
                          numberOfLines={1}
                        >
                          {p.defaultVoiceName} <Text style={[styles.prayerDefaultBadge, isNext && styles.prayerDefaultBadgeNext]}>{defaultTag}</Text>
                        </Text>
                      </View>
                    </View>
                  </GoldBorderCard>
                );
              })}
            </View>

            {/* Section : Rappel avant la prière */}
            <View style={{ width: '100%', marginBottom: 20 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="time-outline" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>
                  {t.preReminderSectionTitle}
                </Text>
              </View>
              <Text style={[styles.sectionHeaderSub, isRTL && { textAlign: 'right' }]}>
                {t.preReminderSectionSub}
              </Text>

              <View style={[styles.chipsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                {[
                  { value: 0, label: t.preReminderExact },
                  { value: 5, label: t.preReminder5 },
                  { value: 10, label: t.preReminder10 },
                  { value: 15, label: t.preReminder15 },
                  { value: 20, label: t.preReminder20 },
                ].map((chip) => {
                  const isSel = preReminderMinutes === chip.value;
                  return isSel ? (
                    <GoldBorderCard
                      key={chip.value}
                      borderWidth={1.2}
                      borderRadius={14}
                      angle="diagonal"
                      innerBackgroundColor={BRAND.blue}
                    >
                      <TouchableOpacity
                        style={[styles.reminderChip, { backgroundColor: 'transparent', borderWidth: 0 }]}
                        onPress={() => setPreReminderMinutes(chip.value)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.reminderChipText, { color: '#F2E7D2', fontWeight: '700' }]}>
                          {chip.label}
                        </Text>
                      </TouchableOpacity>
                    </GoldBorderCard>
                  ) : (
                    <TouchableOpacity
                      key={chip.value}
                      style={[styles.reminderChip, { backgroundColor: BRAND.cardAlt, borderColor: BRAND.borderDiscreet }]}
                      onPress={() => setPreReminderMinutes(chip.value)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.reminderChipText, { color: BRAND.textPrimary }]}>
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Section : Barre d'état & Écran de verrouillage */}
            <View style={{ width: '100%', marginBottom: 16 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="phone-portrait-outline" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>
                  {t.statusBarSectionTitle}
                </Text>
              </View>
              <Text style={[styles.sectionHeaderSub, isRTL && { textAlign: 'right' }]}>
                {t.statusBarSectionSub}
              </Text>

              {ongoingNotification ? (
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                  style={{ width: '100%' }}
                >
                  <TouchableOpacity
                    style={[
                      styles.optionCard,
                      { backgroundColor: 'transparent', borderWidth: 0, marginBottom: 0 },
                      isRTL && { flexDirection: 'row-reverse' },
                    ]}
                    onPress={() => setOngoingNotification((prev) => !prev)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.optionRadio, { borderColor: '#F2E7D2' }, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]}>
                      <View style={[styles.optionRadioInner, { backgroundColor: '#F2E7D2' }]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTitle, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                        {t.statusBarEnableTitle}
                      </Text>
                      <Text style={[styles.optionDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                        {t.statusBarEnableDesc}
                      </Text>
                    </View>
                    <Ionicons name="checkbox" size={22} color="#F2E7D2" />
                  </TouchableOpacity>
                </GoldBorderCard>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.optionCard,
                    { backgroundColor: BRAND.cardAlt, borderColor: BRAND.borderDiscreet },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                  onPress={() => setOngoingNotification((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.optionRadio, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionTitle, isRTL && { textAlign: 'right' }]}>
                      {t.statusBarEnableTitle}
                    </Text>
                    <Text style={[styles.optionDesc, isRTL && { textAlign: 'right' }]}>
                      {t.statusBarEnableDesc}
                    </Text>
                  </View>
                  <Ionicons name="square-outline" size={22} color={BRAND.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* STEP 5 : MAINTIEN DE L'ÉCRAN ALLUMÉ */}
        {step === 5 && (
          <View style={[styles.stepContainer, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.stepHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={19}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
              >
                <View style={styles.stepIconBoxSmall}>
                  <Ionicons name="eye-outline" size={20} color="#F2E7D2" />
                </View>
              </GoldBorderCard>
              <Text style={[styles.stepTitle, isRTL && { textAlign: 'right' }]}>
                {t.screenSectionTitle}
              </Text>
            </View>
            <Text style={[styles.stepDesc, isRTL && { textAlign: 'right' }]}>
              {t.screenSectionSub}
            </Text>

            <View style={[styles.optionsList, { width: '100%', marginTop: 8 }]}>
              {[
                { key: 'reading_and_listening', title: t.screenReadingTitle, desc: t.screenReadingDesc },
                { key: 'always', title: t.screenAlwaysTitle, desc: t.screenAlwaysDesc },
                { key: 'never', title: t.screenNeverTitle, desc: t.screenNeverDesc },
              ].map((opt) => {
                const isSel = keepAwakeMode === opt.key;
                return isSel ? (
                  <GoldBorderCard
                    key={opt.key}
                    borderWidth={1.5}
                    borderRadius={16}
                    angle="diagonal"
                    innerBackgroundColor={BRAND.blue}
                    style={{ width: '100%', marginBottom: 10 }}
                  >
                    <TouchableOpacity
                      style={[styles.optionCard, { backgroundColor: 'transparent', borderWidth: 0, marginBottom: 0 }, isRTL && { flexDirection: 'row-reverse' }]}
                      onPress={() => setKeepAwakeMode(opt.key as any)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.optionRadio, { borderColor: '#F2E7D2' }, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]}>
                        <View style={[styles.optionRadioInner, { backgroundColor: '#F2E7D2' }]} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionTitle, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                          {opt.title}
                        </Text>
                        <Text style={[styles.optionDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                          {opt.desc}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </GoldBorderCard>
                ) : (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.optionCard, { backgroundColor: BRAND.cardAlt, borderColor: BRAND.borderDiscreet }, isRTL && { flexDirection: 'row-reverse' }]}
                    onPress={() => setKeepAwakeMode(opt.key as any)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.optionRadio, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTitle, isRTL && { textAlign: 'right' }]}>
                        {opt.title}
                      </Text>
                      <Text style={[styles.optionDesc, isRTL && { textAlign: 'right' }]}>
                        {opt.desc}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 6 : EXPÉRIENCE DU SAINT CORAN (RÉCITATEUR & TRADUCTION) */}
        {step === 6 && (
          <View style={[styles.stepContainer, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.stepHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={19}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
              >
                <View style={styles.stepIconBoxSmall}>
                  <Ionicons name="book-outline" size={20} color="#F2E7D2" />
                </View>
              </GoldBorderCard>
              <Text style={[styles.stepTitle, isRTL && { textAlign: 'right' }]}>
                {t.stepQuranTitle}
              </Text>
            </View>
            <Text style={[styles.stepDesc, isRTL && { textAlign: 'right' }]}>
              {t.stepQuranDesc}
            </Text>

            {/* Section 1 : Récitateur favori */}
            <View style={{ width: '100%', marginBottom: 20 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="musical-notes-outline" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>
                  {t.reciterSectionTitle}
                </Text>
              </View>
              <Text style={[styles.sectionHeaderSub, isRTL && { textAlign: 'right' }]}>
                {t.reciterSectionSub}
              </Text>

              <View style={styles.optionsList}>
                {[
                  {
                    key: 'mishary',
                    name: t.reciterMisharyName,
                    sub: t.reciterMisharySub,
                  },
                  {
                    key: 'abdul_basit',
                    name: t.reciterAbdulBasitName,
                    sub: t.reciterAbdulBasitSub,
                  },
                  {
                    key: 'husary',
                    name: t.reciterHusaryName,
                    sub: t.reciterHusarySub,
                  },
                  {
                    key: 'ghamdi',
                    name: t.reciterGhamdiName,
                    sub: t.reciterGhamdiSub,
                  },
                  {
                    key: 'minshawi',
                    name: t.reciterMinshawiName,
                    sub: t.reciterMinshawiSub,
                  },
                  {
                    key: 'muaiqly',
                    name: t.reciterMuaiqlyName,
                    sub: t.reciterMuaiqlySub,
                  },
                ].map((rec) => {
                  const isSel = quranReciterId === rec.key;
                  return isSel ? (
                    <GoldBorderCard
                      key={rec.key}
                      borderWidth={1.5}
                      borderRadius={16}
                      angle="diagonal"
                      innerBackgroundColor={BRAND.blue}
                      style={{ width: '100%', marginBottom: 8 }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.soundCardOnboarding,
                          { backgroundColor: 'transparent', borderWidth: 0, marginBottom: 0 },
                          isRTL && { flexDirection: 'row-reverse' },
                        ]}
                        onPress={() => setQuranReciterId(rec.key)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.optionRadio, { borderColor: '#F2E7D2' }, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]}>
                          <View style={[styles.optionRadioInner, { backgroundColor: '#F2E7D2' }]} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optionTitle, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                            {rec.name}
                          </Text>
                          <Text style={[styles.optionDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                            {rec.sub}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </GoldBorderCard>
                  ) : (
                    <TouchableOpacity
                      key={rec.key}
                      style={[
                        styles.soundCardOnboarding,
                        { backgroundColor: BRAND.cardAlt, borderColor: BRAND.borderDiscreet },
                        isRTL && { flexDirection: 'row-reverse' },
                      ]}
                      onPress={() => setQuranReciterId(rec.key)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.optionRadio, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionTitle, isRTL && { textAlign: 'right' }]}>
                          {rec.name}
                        </Text>
                        <Text style={[styles.optionDesc, isRTL && { textAlign: 'right' }]}>
                          {rec.sub}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Section 2 : Affichage de la traduction */}
            <View style={{ width: '100%', marginBottom: 10 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="language-outline" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>
                  {t.translationSectionTitle}
                </Text>
              </View>
              <Text style={[styles.sectionHeaderSub, isRTL && { textAlign: 'right' }]}>
                {t.translationSectionSub}
              </Text>

              <View style={styles.optionsList}>
                {[
                  {
                    key: 'fr',
                    title: t.translationFrTitle,
                    desc: t.translationFrDesc,
                    icon: 'book-outline',
                  },
                  {
                    key: 'en',
                    title: t.translationEnTitle,
                    desc: t.translationEnDesc,
                    icon: 'globe-outline',
                  },
                  {
                    key: 'ar_only',
                    title: t.translationArTitle,
                    desc: t.translationArDesc,
                    icon: 'document-text-outline',
                  },
                ].map((opt) => {
                  const isSel = quranTranslationLang === opt.key;
                  return isSel ? (
                    <GoldBorderCard
                      key={opt.key}
                      borderWidth={1.5}
                      borderRadius={16}
                      angle="diagonal"
                      innerBackgroundColor={BRAND.blue}
                      style={{ width: '100%', marginBottom: 8 }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.optionCard,
                          { backgroundColor: 'transparent', borderWidth: 0, marginBottom: 0 },
                          isRTL && { flexDirection: 'row-reverse' },
                        ]}
                        onPress={() => setQuranTranslationLang(opt.key as any)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.optionRadio, { borderColor: '#F2E7D2' }, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]}>
                          <View style={[styles.optionRadioInner, { backgroundColor: '#F2E7D2' }]} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optionTitle, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                            {opt.title}
                          </Text>
                          <Text style={[styles.optionDesc, { color: 'rgba(242, 231, 210, 0.85)' }, isRTL && { textAlign: 'right' }]}>
                            {opt.desc}
                          </Text>
                        </View>
                        <Ionicons name={opt.icon as any} size={20} color="#F2E7D2" />
                      </TouchableOpacity>
                    </GoldBorderCard>
                  ) : (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.optionCard,
                        { backgroundColor: BRAND.cardAlt, borderColor: BRAND.borderDiscreet },
                        isRTL && { flexDirection: 'row-reverse' },
                      ]}
                      onPress={() => setQuranTranslationLang(opt.key as any)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.optionRadio, isRTL ? { marginRight: 0, marginLeft: 12 } : { marginRight: 12 }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionTitle, isRTL && { textAlign: 'right' }]}>
                          {opt.title}
                        </Text>
                        <Text style={[styles.optionDesc, isRTL && { textAlign: 'right' }]}>
                          {opt.desc}
                        </Text>
                      </View>
                      <Ionicons name={opt.icon as any} size={20} color={BRAND.textMuted} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* STEP 7 : READY & RECAP COMPLET */}
        {step === 7 && (
          <View style={[styles.stepContainer, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.stepHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={19}
                angle="diagonal"
                innerBackgroundColor={BRAND.blue}
              >
                <View style={styles.stepIconBoxSmall}>
                  <Ionicons name="checkmark-done-circle" size={22} color="#F2E7D2" />
                </View>
              </GoldBorderCard>
              <Text style={[styles.stepTitle, isRTL && { textAlign: 'right' }]}>{t.stepReadyTitle}</Text>
            </View>
            <Text style={[styles.stepDesc, isRTL && { textAlign: 'right' }]}>{t.stepReadyDesc}</Text>

            {/* Recap Box Complet avec Madhab, Calcul, Notifications, Adhan, Thème, Veille et Coran */}
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={20}
              angle="diagonal"
              innerBackgroundColor={BRAND.card}
              style={{ width: '100%', marginTop: 14 }}
              contentStyle={styles.recapCard}
            >
              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="location" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>{t.stepLocationTitle}</Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={2}>
                    {locationMode === 'gps'
                      ? (detectedCityName || t.gpsDetected)
                      : getCityDisplayName(selectedCity, lang)}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="school" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>{t.madhabTitle}</Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={2}>
                    {madhab === 'hanafi' ? t.madhabHanafi : t.madhabStandard}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="time" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>{t.stepMethodTitle}</Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={2}>
                    {CALCULATION_METHODS.find((m) => m.key === method)?.label || method}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="notifications" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapNotifLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {(() => {
                      const count = Object.values(prayerNotifications).filter(Boolean).length;
                      if (count === 6) return t.recapNotifEnabled;
                      if (count === 0) return t.recapNotifDisabled;
                      return `${count}/6 ${lang === 'ar' ? 'صلوات' : lang === 'en' ? 'prayers active' : 'prières activées'}`;
                    })()}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="volume-high" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapAdhanLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {t.recapAdhanMakkah}
                    {' · '}
                    {preReminderMinutes === 0
                      ? t.recapReminderExact
                      : (lang === 'ar' ? `قبل ${preReminderMinutes} د` : `${preReminderMinutes} min`)}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="phone-portrait" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapStatusBarLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {ongoingNotification
                      ? t.recapStatusBarEnabled
                      : t.recapStatusBarDisabled}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="color-palette" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapThemeLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {themeMode === 'auto'
                      ? t.recapThemeAuto
                      : themeMode === 'dark'
                        ? t.recapThemeDark
                        : t.recapThemeLight}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="eye" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapScreenLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {keepAwakeMode === 'reading_and_listening'
                      ? t.recapScreenReading
                      : keepAwakeMode === 'always'
                        ? t.recapScreenAlways
                        : t.recapScreenNever}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="book" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapQuranLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {quranReciterId === 'mishary'
                      ? t.recapQuranMishary
                      : quranReciterId === 'abdul_basit'
                        ? t.recapQuranAbdulBasit
                        : quranReciterId === 'husary'
                          ? t.recapQuranHusary
                          : quranReciterId === 'ghamdi'
                            ? t.recapQuranGhamdi
                            : quranReciterId === 'minshawi'
                              ? t.recapQuranMinshawi
                              : t.recapQuranMuaiqly}
                    {' · '}
                    {quranTranslationLang === 'ar_only'
                      ? t.recapTranslationAr
                      : quranTranslationLang === 'en'
                        ? t.recapTranslationEn
                        : t.recapTranslationFr}
                  </Text>
                </View>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={19}
                  angle="diagonal"
                  innerBackgroundColor={BRAND.blue}
                >
                  <View style={styles.recapIconWrap}>
                    <Ionicons name="compass" size={18} color="#F2E7D2" />
                  </View>
                </GoldBorderCard>
                <View style={[styles.recapTextWrap, isRTL ? { marginRight: 12 } : { marginLeft: 12 }]}>
                  <Text style={[styles.recapLabel, isRTL && { textAlign: 'right' }]}>
                    {t.recapQiblaLabel}
                  </Text>
                  <Text style={[styles.recapValue, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                    {t.recapQiblaValue}
                  </Text>
                </View>
              </View>
            </GoldBorderCard>
          </View>
        )}
      </ScrollView>

      {/* Floating Bottom Sticky Action Bar */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(18, 19, 22, 0)', 'rgba(18, 19, 22, 0.88)', 'rgba(18, 19, 22, 0.98)']
            : ['rgba(250, 247, 242, 0)', 'rgba(250, 247, 242, 0.88)', 'rgba(250, 247, 242, 0.98)']
        }
        locations={[0, 0.35, 1]}
        style={[
          styles.bottomBar,
          {
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
        pointerEvents="box-none"
      >
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={14}
          angle="diagonal"
          glow={false}
          innerBackgroundColor={BRAND.blue}
          style={{ width: '100%' }}
        >
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={async () => {
              if (step === 2) {
                if (isManualCoords && (draftLat.trim() || draftLng.trim())) {
                  const lat = parseFloat(draftLat.trim().replace(',', '.'));
                  const lng = parseFloat(draftLng.trim().replace(',', '.'));
                  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
                    setCoordError(t.coordErrorLat);
                    return;
                  }
                  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
                    setCoordError(t.coordErrorLng);
                    return;
                  }
                  applyManualCoordinates(draftLat, draftLng);
                }
                setStep(3);
              } else if (step === 3) {
                setStep(4);
              } else if (step === 4) {
                stopAudioPreview();
                const anyPrayerActive = Object.values(prayerNotifications).some(Boolean);
                if (anyPrayerActive) {
                  try {
                    const granted = await requestNotificationPermission();
                    setNotificationsEnabled(granted);
                    if (!granted) {
                      Alert.alert(
                        lang === 'ar' ? 'الإشعارات' : lang === 'en' ? 'Notifications' : 'Notifications',
                        lang === 'ar'
                          ? 'لم يُمنح إذن الإشعارات. يمكنك تفعيله لاحقًا من إعدادات النظام.'
                          : lang === 'en'
                            ? 'Notification permission was not granted. You can enable it later in system settings.'
                            : "L'autorisation des notifications n'a pas été accordée. Vous pourrez l'activer plus tard dans les réglages du système."
                      );
                    }
                  } catch (err) {
                    console.warn('[Onboarding] Notification permission request error:', err);
                  }
                }
                setStep(5);
              } else if (step === 5) {
                setStep(6);
              } else if (step === 6) {
                setStep(7);
              } else if (step === 7) {
                handleFinish();
              } else {
                setStep(step + 1);
              }
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>
              {step === 7 ? t.startBtn : t.continue}
            </Text>
            <Ionicons
              name={isRTL ? 'arrow-back' : 'arrow-forward'}
              size={18}
              color="#F2E7D2"
              style={{ marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 }}
            />
          </TouchableOpacity>
        </GoldBorderCard>
      </LinearGradient>

      {/* Language Selection Modal */}
      <Modal visible={langModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {lang === 'ar' ? 'اختر اللغة' : lang === 'en' ? 'Select Language' : 'Choisir la langue'}
            </Text>

            {(['fr', 'en', 'ar'] as SupportedLanguage[]).map((code) => {
              const active = lang === code;
              return (
                <TouchableOpacity
                  key={code}
                  style={[styles.langOption, active && styles.langOptionActive]}
                  onPress={() => {
                    const newCode = code as SupportedLanguage;
                    setLang(newCode);
                    setQuranTranslationLang(newCode === 'ar' ? 'ar_only' : newCode === 'en' ? 'en' : 'fr');
                    setLangModalVisible(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.langOptionName, active && styles.langOptionNameActive]}>
                    {TRANSLATIONS[code].languageName}
                  </Text>
                  {active && <Ionicons name="checkmark-circle" size={20} color={BRAND.gold} />}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setLangModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>
                {lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Close' : 'Fermer'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (BRAND: ReturnType<typeof getBrandColors>) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BRAND.bg,
  },
  topBarWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPlaceholder: {
    width: 38,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.blue,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.gold,
  },
  langPillText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.cream,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  fullPageContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  stepContainer: {
    width: '100%',
    alignItems: 'flex-start',
    paddingTop: 8,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 12,
    marginBottom: 8,
  },
  stepIconBoxSmall: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingCard: {
    width: '100%',
    backgroundColor: BRAND.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.gold,
    padding: 20,
    marginTop: 8,
    alignItems: 'flex-start',
  },
  step1Container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  heroIconBox: {
    marginBottom: 32, // Marge aérée demandée par l'utilisateur
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingHeader: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 3,
    letterSpacing: 0.3,
    width: '100%',
  },
  arabicGreeting: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 3,
    letterSpacing: 0.2,
    width: '100%',
  },
  greetingTranslation: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14.5,
    fontStyle: 'italic',
    color: BRAND.textSecondary,
    opacity: 0.85,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  welcomeTitle: {
    fontSize: 24,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    textAlign: 'center',
    marginBottom: 3,
    letterSpacing: -0.3,
  },
  welcomeSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    color: BRAND.textSecondary,
    opacity: 0.85,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 16,
    maxWidth: 420,
    marginBottom: 2,
  },
  firstChoicesCard: {
    width: '100%',
    padding: 14,
    gap: 12,
  },
  choiceSection: {
    width: '100%',
  },
  choiceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
    paddingHorizontal: 2,
  },
  choiceHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  choiceSectionTitle: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  systemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  systemBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: BRAND.cream,
  },
  choicePillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  choicePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRAND.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BRAND.borderDiscreet,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  choicePillSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  choicePillText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: BRAND.textPrimary,
    opacity: 0.85,
  },
  choicePillTextSelected: {
    color: BRAND.cream,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  choiceDivider: {
    height: 1,
    backgroundColor: BRAND.borderDiscreet,
    width: '100%',
  },
  stepIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: BRAND.blueSubtle,
    borderWidth: 1,
    borderColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  reminderChip: {
    flex: 1,
    backgroundColor: BRAND.card,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: BRAND.border,
  },
  reminderChipSelected: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.blue,
  },
  reminderChipText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
  },
  reminderChipTextSelected: {
    color: BRAND.cream,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  soundCardOnboarding: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.2,
    borderColor: BRAND.border,
    marginBottom: 10,
    width: '100%',
  },
  previewPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.blueSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BRAND.gold,
    gap: 4,
    marginLeft: 8,
  },
  previewPlayBtnSelected: {
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderColor: BRAND.gold,
  },
  previewPlayBtnActive: {
    backgroundColor: '#C53030',
    borderColor: '#E53E3E',
  },
  previewPlayBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  previewPlayBtnTextSelected: {
    color: '#F2E7D2',
  },
  previewPlayBtnTextActive: {
    color: '#FFFFFF',
  },
  stepTitle: {
    fontSize: 20,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    textAlign: 'left',
    flex: 1,
    lineHeight: 26,
  },
  stepDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    color: BRAND.textSecondary,
    opacity: 0.85,
    textAlign: 'left',
    lineHeight: 20,
    marginBottom: 20,
    width: '100%',
  },
  gpsActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    width: '100%',
  },
  mapSectionWrapper: {
    width: '100%',
    marginBottom: 4,
  },
  selectedActionBtn: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.blue,
  },
  btnIconWrap: {
    marginRight: 12,
  },
  gpsBtnTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
  },
  gpsBtnTitleSelected: {
    color: BRAND.cream,
  },
  gpsBtnSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textSecondary,
    marginTop: 2,
  },
  gpsBtnSubSelected: {
    color: BRAND.gold,
  },
  orDividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: 14,
  },
  orDividerBar: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(207, 174, 104, 0.35)',
  },
  orDividerText: {
    fontSize: 11.5,
    color: BRAND.textMuted,
    marginHorizontal: 12,
    letterSpacing: 1,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  manualCard: {
    width: '100%',
    backgroundColor: BRAND.card,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: BRAND.gold,
    padding: 16,
    marginBottom: 16,
  },
  manualHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  manualTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
  },
  manualSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    color: BRAND.textSecondary,
    lineHeight: 19,
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
    marginBottom: 8,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    color: BRAND.textPrimary,
    fontFamily: 'Outfit_400Regular',
    fontSize: 14.5,
    paddingVertical: 8,
  },
  inputCaption: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textMuted,
    marginTop: 6,
    lineHeight: 16,
  },
  searchResultsContainer: {
    backgroundColor: BRAND.card,
    borderWidth: 1.2,
    borderColor: BRAND.gold,
    borderRadius: 14,
    marginTop: 10,
    overflow: 'hidden',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(207, 174, 104, 0.2)',
  },
  searchResultItemSelected: {
    backgroundColor: BRAND.blueSubtle,
  },
  resultFlag: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 20,
  },
  resultName: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
  },
  resultCountry: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textSecondary,
    marginTop: 2,
  },
  noResultBox: {
    padding: 14,
    alignItems: 'center',
  },
  noResultText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: BRAND.textSecondary,
  },
  coordInputsContainer: {
    flexDirection: 'column',
    gap: 10,
  },
  coordInput: {
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    color: BRAND.textPrimary,
    fontFamily: 'Outfit_400Regular',
    fontSize: 14.5,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  errorText: {
    fontSize: 12.5,
    color: '#DC2626',
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  selectedCityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BRAND.blueSubtle,
    borderWidth: 1,
    borderColor: BRAND.gold,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 14,
  },
  selectedCityText: {
    fontSize: 13,
    color: BRAND.textPrimary,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    flex: 1,
  },
  optionsList: {
    width: '100%',
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.card,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: BRAND.border,
  },
  optionCardSelected: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.blue,
  },
  optionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: BRAND.cream,
  },
  optionTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
    marginBottom: 2,
  },
  optionTitleSelected: {
    color: BRAND.cream,
  },
  optionDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textSecondary,
    opacity: 0.8,
  },
  optionDescSelected: {
    color: 'rgba(242, 231, 210, 0.85)',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
  },
  sectionHeaderSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textSecondary,
    opacity: 0.8,
    marginBottom: 10,
    lineHeight: 17,
  },
  cardHeaderWithCheck: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  autoMethodCard: {
    width: '100%',
    backgroundColor: BRAND.card,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: BRAND.gold,
    padding: 14,
    gap: 4,
  },
  autoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    backgroundColor: BRAND.blueSubtle,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    borderWidth: 1,
    borderColor: BRAND.gold,
  },
  autoBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.cream,
    flexShrink: 1,
    lineHeight: 16,
  },
  autoMethodTitle: {
    fontSize: 15.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
  },
  autoMethodSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textSecondary,
    opacity: 0.85,
    lineHeight: 17,
  },
  customMethodToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  customMethodToggleText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: BRAND.textPrimary,
    letterSpacing: 0.2,
  },
  madhabRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  madhabCard: {
    flex: 1,
    backgroundColor: BRAND.card,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: BRAND.border,
  },
  madhabCardSelected: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.blue,
  },
  madhabName: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
    marginBottom: 6,
    lineHeight: 19,
  },
  madhabNameSelected: {
    color: BRAND.cream,
  },
  madhabDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11.5,
    color: BRAND.textSecondary,
    opacity: 0.8,
    lineHeight: 16,
  },
  madhabDescSelected: {
    color: 'rgba(242, 231, 210, 0.85)',
  },
  recapCard: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  recapIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapTextWrap: {
    flex: 1,
  },
  recapLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: BRAND.textSecondary,
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  recapValue: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
    lineHeight: 19,
  },
  recapDivider: {
    height: 1,
    backgroundColor: BRAND.borderDiscreet,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    paddingHorizontal: 24,
    paddingTop: 10,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 11,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 0,
  },
  primaryBtnText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.cream,
    letterSpacing: 0.3,
  },
  notifContentBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  notifTitle: {
    fontSize: 27,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  notifDesc: {
    fontSize: 16,
    fontFamily: 'Outfit_400Regular',
    fontWeight: '400',
    color: BRAND.textSecondary,
    opacity: 0.85,
    textAlign: 'center',
    lineHeight: 25,
    paddingHorizontal: 10,
  },
  notifBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    paddingHorizontal: 24,
    paddingTop: 20,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
  },
  notifPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 16,
    borderRadius: 20,
    borderWidth: 0,
  },
  notifPrimaryBtnText: {
    fontSize: 16.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
    letterSpacing: 0.3,
  },
  notifSkipBtn: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifSkipBtnText: {
    fontSize: 15.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: BRAND.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 24, 20, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: BRAND.card,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.5,
    borderColor: BRAND.gold,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    marginBottom: 8,
  },
  langOptionActive: {
    backgroundColor: BRAND.blue,
    borderWidth: 1.2,
    borderColor: BRAND.gold,
  },
  langOptionName: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.textPrimary,
  },
  langOptionNameActive: {
    color: '#F2E7D2',
  },
  modalCloseBtn: {
    marginTop: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontSize: 14,
    color: BRAND.gold,
  },
  prayerPreviewCard: {
    width: '100%',
    backgroundColor: BRAND.card,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: BRAND.gold,
    padding: 16,
    marginBottom: 8,
  },
  prayerPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  prayerPreviewHeaderLeft: {
    flex: 1,
  },
  prayerPreviewCity: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    marginBottom: 2,
  },
  prayerPreviewSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11.5,
    color: BRAND.textSecondary,
    opacity: 0.8,
  },
  prayerPreviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: BRAND.blue,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BRAND.gold,
  },
  prayerPreviewBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: BRAND.cream,
  },
  prayerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  prayerGridItem: {
    width: '31%',
    backgroundColor: BRAND.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  prayerGridItemNext: {
    backgroundColor: BRAND.blue,
    borderColor: BRAND.gold,
  },
  prayerGridName: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: BRAND.textSecondary,
    opacity: 0.85,
  },
  prayerGridNameNext: {
    color: BRAND.cream,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    opacity: 1,
  },
  prayerGridTime: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  prayerGridTimeNext: {
    color: BRAND.cream,
  },
  locationCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationCardCityWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  locationCardFlag: {
    fontSize: 18,
  },
  locationCardCityText: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: BRAND.textPrimary,
  },
  locationCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  locationCardBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  locationCardDivider: {
    height: 1,
    backgroundColor: BRAND.isDark ? 'rgba(242, 231, 210, 0.12)' : BRAND.border,
    marginVertical: 8,
  },
  locationCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationCardSubText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: BRAND.textSecondary,
    flex: 1,
  },
  prayerCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prayerCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  prayerCardNameCol: {
    flex: 1,
  },
  prayerCardTitleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prayerCardTitleText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  prayerCardTitleTextNormal: {
    color: BRAND.textPrimary,
  },
  prayerCardTitleTextNext: {
    color: BRAND.cream,
  },
  prayerCardTitleTextDisabled: {
    color: BRAND.textMuted,
  },
  prayerNextBadge: {
    backgroundColor: 'rgba(242, 231, 210, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(242, 231, 210, 0.4)',
  },
  prayerNextBadgeText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#F2E7D2',
  },
  prayerCardTimeText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  prayerCardTimeTextNormal: {
    color: BRAND.isDark ? BRAND.gold : '#926a1d',
  },
  prayerCardTimeTextNext: {
    color: BRAND.isDark ? BRAND.goldLight : '#f8e8ac',
  },
  prayerCardTimeTextDisabled: {
    color: BRAND.textMuted,
  },
  prayerCardDivider: {
    height: 1,
    backgroundColor: BRAND.isDark ? 'rgba(242, 231, 210, 0.12)' : BRAND.border,
    marginVertical: 10,
  },
  prayerCardDividerNext: {
    backgroundColor: 'rgba(242, 231, 210, 0.20)',
  },
  prayerCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prayerVoiceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  prayerVoiceText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_500Medium',
    flex: 1,
  },
  prayerVoiceTextNormal: {
    color: BRAND.textSecondary,
  },
  prayerVoiceTextNext: {
    color: BRAND.cream,
  },
  prayerVoiceTextDisabled: {
    color: BRAND.textMuted,
  },
  prayerDefaultBadge: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    color: BRAND.isDark ? BRAND.gold : BRAND.textMuted,
    opacity: 0.9,
  },
  prayerDefaultBadgeNext: {
    color: BRAND.goldLight,
    opacity: 1,
  },
  previewPlayBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(242, 231, 210, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(242, 231, 210, 0.35)',
  },
  previewPlayBtnSmallActive: {
    backgroundColor: BRAND.blue,
    borderColor: BRAND.gold,
  },
  previewPlayBtnSmallText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: '#F2E7D2',
  },
  previewPlayBtnSmallTextActive: {
    color: '#FFFFFF',
  },
});
