import { getPrayerWidgetModule } from '../native/PrayerWidget';
import { PrayerSummary } from '../lib/prayerService';
import { HijriDateInfo } from '../lib/hijri';
import { SupportedLanguage, toArabicDigits, getWeatherConditionDesc, getMoonPhaseName } from '../lib/i18n/translations';
import { AppSettings, GoldThemeKey, PREDEFINED_CITIES } from '../lib/settingsService';
import { CurrentWeather, TemperatureUnit, convertTemperature, formatTemperature } from '../lib/weatherService';
import { EphemerisData, getPhaseTargetFraction } from '../lib/ephemeris';
import { getVerseOfTheDay } from '../quran/verseOfTheDayService';
import { computeSkyBodies } from '../lib/skyBodies';
import * as Astronomy from 'astronomy-engine';
import {
  DEFAULT_ATMOSPHERE,
  getApparentAltitude,
  calculateAtmosphericExtinction,
} from '../lib/astronomyPhysics';
import { getSunAltitude, computeDynamicBannerState } from '../components/DynamicBanner';
import { BANNER_BG1_SVG_LIGHT } from '../assets/bannerBg1Svg';
import { getHomeBannerXml, HomeBannerKey } from '../assets/bannersCatalog';
import { calculateTides } from '../lib/tidesService';
import { DEFAULT_LOCATION } from '../lib/defaultLocation';
import {
  getLocationDateParts,
  isValidIanaTimeZone,
  utcOffsetSecondsAt,
} from '../lib/timeZoneUtils';

export async function markPrayerWidgetTimeZoneUnavailable(
  language: SupportedLanguage = 'fr'
): Promise<void> {
  const mod = getPrayerWidgetModule();
  if (!mod) return;
  await mod.markTimeZoneUnavailable(language);
}

export async function syncPrayerWidget(params: {
  prayer: PrayerSummary;
  cityName: string;
  hijri: HijriDateInfo;
  language?: SupportedLanguage;
  widgetSettings?: AppSettings['widgetSettings'];
  ongoingNotification?: boolean;
  weather?: CurrentWeather | null;
  temperatureUnit?: TemperatureUnit;
  ephemeris?: EphemerisData | null;
  isDark?: boolean;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
  utcOffsetSeconds?: number;
  goldTheme?: GoldThemeKey;
  homeBanner?: HomeBannerKey;
}): Promise<void> {
  const mod = getPrayerWidgetModule();
  if (!mod) return;

  if (!isValidIanaTimeZone(params.timeZone)) {
    await mod.markTimeZoneUnavailable(params.language ?? 'fr');
    return;
  }

  const {
    prayer,
    cityName,
    hijri,
    language = 'fr',
    widgetSettings,
    ongoingNotification = true,
    weather,
    temperatureUnit = 'C',
    ephemeris,
    isDark = false,
    latitude,
    longitude,
    timeZone,
    utcOffsetSeconds = 0,
    goldTheme = 'gold_24k',
    homeBanner,
  } = params;

  // Localisation dynamique de la ville en arabe
  const rawCity = cityName || 'Wal-Asr';
  let effectiveCityName = rawCity;
  if (language === 'ar') {
    const lower = rawCity.trim().toLowerCase();
    if (lower === 'dakar') effectiveCityName = 'داكار';
    else if (lower === 'wal-asr' || lower === 'walasr') effectiveCityName = 'ولعصر';
    else if (lower === 'grand yoff') effectiveCityName = 'غراند يوف';
    else {
      const match = PREDEFINED_CITIES.find(
        (c) => c.name.toLowerCase() === lower || c.id.toLowerCase() === lower || (c.nameEn && c.nameEn.toLowerCase() === lower)
      );
      if (match && match.nameAr) {
        effectiveCityName = match.nameAr;
      }
    }
  }

  const now = new Date();
  const nowParts = getLocationDateParts(now, timeZone, utcOffsetSeconds);
  const isFriday = prayer.isFriday ?? (new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day)).getUTCDay() === 5);
  const nextPrayerKey = prayer.nextPrayer || 'dhuhr';
  const isNextDhuhr = nextPrayerKey === 'dhuhr' || nextPrayerKey === 'joumoua' || nextPrayerKey === 'jumuah';
  const nextPrayerName = language === 'ar'
    ? ((isNextDhuhr && isFriday) ? 'الجمعة' : (prayer.nextPrayerNameAr || 'الفجر'))
    : language === 'en'
      ? ((isNextDhuhr && isFriday) ? "Jumu'ah" : (prayer.nextPrayerNameEn || prayer.nextPrayerName || 'Fajr'))
      : ((isNextDhuhr && isFriday) ? "Joumou'a" : (prayer.nextPrayerName || 'Fajr'));
  const nextPrayerNameAr = (isNextDhuhr && isFriday)
    ? 'الجمعة'
    : (prayer.nextPrayerNameAr || '');
  const rawCountdown = prayer.timeRemainingStr || '';
  const prefix = language === 'ar' ? 'خلال' : language === 'en' ? 'in' : 'dans';
  const cleanCountdown = rawCountdown.replace(/^(dans|in|خلال|بعد)\s+/i, '').trim();
  const nextPrayerCountdown = cleanCountdown
    ? language === 'ar'
      ? `خلال ${toArabicDigits(cleanCountdown)}`
      : `${prefix} ${cleanCountdown}`
    : '';
  const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
  const locationNow = timeZone
    ? now
    : new Date(now.getTime() + utcOffsetSeconds * 1000);
  const dateTimeZone = timeZone ?? 'UTC';
  const gregorianRaw = locationNow.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: dateTimeZone,
  });
  const gregorianStr = language === 'ar' ? toArabicDigits(gregorianRaw) : gregorianRaw;


  const hijriBadge =
    language === 'ar'
      ? 'تقويم أم القرى · KACST'
      : language === 'en'
        ? 'Umm Al-Qura · KACST'
        : 'Oumm al-Qura · KACST';

  const isSunrise = nextPrayerKey === 'sunrise' || nextPrayerKey === 'chourouq';
  const isMidnight = nextPrayerKey === 'middleOfTheNight' || nextPrayerKey === 'middleofthenight';
  const isTahajjud = nextPrayerKey === 'lastThirdOfTheNight' || nextPrayerKey === 'lastthirdofthenight';
  const nextPrayerHeader = isSunrise || isMidnight
    ? ''
    : isTahajjud
      ? (language === 'ar' ? 'الثلث الأخير' : language === 'en' ? 'TAHAJJUD' : 'DERNIER TIERS')
      : (language === 'ar' ? 'الصلاة القادمة' : language === 'en' ? 'NEXT PRAYER' : 'PROCHAINE PRIÈRE');

  const dhuhrLabel = isFriday
    ? (language === 'ar' ? 'الجمعة' : language === 'en' ? "Jumu'ah" : "Joumou'a")
    : (language === 'ar' ? 'الظهر' : language === 'en' ? 'Dhuhr' : 'Dhouhr');

  const prayerLabels = {
    fajr: language === 'ar' ? 'الفجر' : language === 'en' ? 'Fajr' : 'Fajr',
    sunrise: language === 'ar' ? 'الشروق' : language === 'en' ? 'Sunrise' : 'Chourouq',
    dhuhr: dhuhrLabel,
    asr: language === 'ar' ? 'العصر' : language === 'en' ? 'Asr' : 'Asr',
    maghrib: language === 'ar' ? 'المغرب' : language === 'en' ? 'Maghrib' : 'Maghrib',
    isha: language === 'ar' ? 'العشاء' : language === 'en' ? 'Isha' : 'Icha',
    middleOfTheNight: language === 'ar' ? 'منتصف الليل' : language === 'en' ? 'Midnight' : 'Milieu de la nuit',
    lastThirdOfTheNight: language === 'ar' ? 'الثلث الأخير' : language === 'en' ? 'Last 3rd' : 'Dernier tiers',
  };

  // Weather strings
  const weatherAvailable = Boolean(weather && !weather.isSimulated);
  const weatherTemp = weatherAvailable && weather
    ? (language === 'ar' ? toArabicDigits(formatTemperature(weather.tempC, temperatureUnit)) : formatTemperature(weather.tempC, temperatureUnit))
    : '—°';
  const unavailableWeatherLabel = language === 'ar' ? 'بيانات الطقس غير متاحة' : language === 'en' ? 'Weather data unavailable' : 'Données météo indisponibles';
  const weatherCondition = weatherAvailable && weather
    ? `${getWeatherConditionDesc(weather.description || weather.conditionCode, language, weather.isDay)}${weather.isStale ? ` · ${language === 'ar' ? 'بيانات قديمة' : language === 'en' ? 'Outdated data' : 'Données anciennes'}` : ''}`
    : unavailableWeatherLabel;
  const weatherFeelsLike = weatherAvailable && weather
    ? language === 'ar'
      ? `المحسوسة ${toArabicDigits(formatTemperature(weather.feelsLikeC, temperatureUnit))}`
      : language === 'en'
        ? `Feels like ${formatTemperature(weather.feelsLikeC, temperatureUnit)}`
        : `Ressenti ${formatTemperature(weather.feelsLikeC, temperatureUnit)}`
    : '';

  // Calcul tendance du jour (min/max) "Auj. °min/°max"
  let minTemp: number | undefined;
  let maxTemp: number | undefined;

  if (weatherAvailable && weather?.daily && weather.daily.length > 0) {
    minTemp = Math.round(weather.daily[0].minTempC);
    maxTemp = Math.round(weather.daily[0].maxTempC);
  } else if (weatherAvailable && weather?.hourly && weather.hourly.length > 0) {
    const hourlyTemps = weather.hourly
      .map(h => h.tempC)
      .filter((t): t is number => typeof t === 'number' && !isNaN(t));
    if (hourlyTemps.length > 0) {
      minTemp = Math.round(Math.min(...hourlyTemps));
      maxTemp = Math.round(Math.max(...hourlyTemps));
    }
  }

  if (minTemp == null && weatherAvailable && weather?.tempC != null) {
    minTemp = Math.round(weather.tempC - 3);
    maxTemp = Math.round(weather.tempC + 4);
  }

  const weatherTodayMinMax = weatherAvailable && minTemp != null && maxTemp != null
    ? language === 'ar'
      ? `اليوم ${toArabicDigits(formatTemperature(minTemp, temperatureUnit))} / ${toArabicDigits(formatTemperature(maxTemp, temperatureUnit))}`
      : language === 'en'
        ? `Today ${formatTemperature(minTemp, temperatureUnit)} / ${formatTemperature(maxTemp, temperatureUnit)}`
        : `Auj. ${formatTemperature(minTemp, temperatureUnit)} / ${formatTemperature(maxTemp, temperatureUnit)}`
    : undefined;
  const visKm = weatherAvailable && weather?.visibilityM != null
    ? Math.round(weather.visibilityM / 1000)
    : -1;
  const visStr = visKm >= 0
    ? language === 'ar' ? `👁️ ${toArabicDigits(visKm)} كم` : `👁️ ${visKm} km`
    : '';

  const weatherMetrics = weatherAvailable && weather
    ? language === 'ar'
      ? `💧 ${toArabicDigits(Math.round(weather.humidity))}٪  •  💨 ${toArabicDigits(Math.round(weather.windKph))} كم/س  •  ${visStr}`
      : `💧 ${Math.round(weather.humidity)}%  •  💨 ${Math.round(weather.windKph)} km/h  •  ${visStr}`
    : '';


  // Point de rosée, Température du sol (0 cm) & Couverture nuageuse
  const dewVal = weatherAvailable && weather?.dewPointC != null ? Math.round(convertTemperature(weather.dewPointC, temperatureUnit)) : null;
  const soilVal = weatherAvailable && weather?.soilTemp0cmC != null ? Math.round(convertTemperature(weather.soilTemp0cmC, temperatureUnit)) : null;
  const cloudVal = weatherAvailable && weather?.cloudCoverPct != null && weather.cloudCoverPct >= 0 ? Math.round(weather.cloudCoverPct) : null;

  let dewComfortShort = '';
  if (dewVal != null) {
    if (dewVal < 10) dewComfortShort = language === 'ar' ? 'منعش' : language === 'en' ? 'Fresh' : 'Frais';
    else if (dewVal <= 15) dewComfortShort = language === 'ar' ? 'مثالي' : language === 'en' ? 'Ideal' : 'Idéal';
    else if (dewVal <= 19) dewComfortShort = language === 'ar' ? 'رطب' : language === 'en' ? 'Humid' : 'Moiteur';
    else if (dewVal <= 23) dewComfortShort = language === 'ar' ? 'ثقيل' : language === 'en' ? 'Heavy' : 'Lourd';
    else dewComfortShort = language === 'ar' ? 'خانق' : language === 'en' ? 'Oppressive' : 'Étouff.';
  }

  const weatherDewPointStr = dewVal != null
    ? language === 'ar'
      ? `💧 ندى ${toArabicDigits(dewVal)}°${temperatureUnit}`
      : language === 'en'
        ? `💧 Dew ${dewVal}°${temperatureUnit}`
        : `💧 Rosée ${dewVal}°${temperatureUnit}`
    : language === 'ar'
      ? `💧 ندى --°`
      : language === 'en'
        ? `💧 Dew --°`
        : `💧 Rosée --°`;

  const weatherSoilTempStr = soilVal != null
    ? language === 'ar'
      ? `🌡️ تربة ${toArabicDigits(soilVal)}°${temperatureUnit}`
      : language === 'en'
        ? `🌡️ Soil ${soilVal}°${temperatureUnit}`
        : `🌡️ Sol ${soilVal}°${temperatureUnit}`
    : language === 'ar'
      ? `🌡️ تربة --°`
      : language === 'en'
        ? `🌡️ Soil --°`
        : `🌡️ Sol --°`;

  const weatherCloudCoverStr = cloudVal != null
    ? language === 'ar'
      ? `☁️ غيوم ${toArabicDigits(cloudVal)}٪`
      : language === 'en'
        ? `☁️ Clouds ${cloudVal}%`
        : `☁️ Nuages ${cloudVal}%`
    : language === 'ar'
      ? `☁️ غيوم --٪`
      : language === 'en'
        ? `☁️ Clouds --%`
        : `☁️ Nuages --%`;

  // Weather icon mapping
  let weatherIcon = 'clear_day';
  if (weatherAvailable && weather) {
    const c = weather.conditionCode ?? 800;
    const isDay = weather.isDay ?? true;
    if (c >= 200 && c < 300) weatherIcon = 'thunderstorm';
    else if (c >= 300 && c < 400) weatherIcon = 'drizzle';
    else if (c >= 500 && c < 600) weatherIcon = 'rain';
    else if (c >= 600 && c < 700) weatherIcon = 'snow';
    else if (c === 741 || c === 701 || c === 711) weatherIcon = 'fog';
    else if (c === 751 || c === 761 || (weather.dustUgM3 ?? 0) > 60) weatherIcon = 'dust';
    else if (c === 800) weatherIcon = isDay ? 'clear_day' : 'clear_night';
    else if (c === 801 || c === 802) weatherIcon = isDay ? 'partly_cloudy_day' : 'partly_cloudy_night';
    else if (c >= 803) weatherIcon = 'overcast';
    else weatherIcon = isDay ? 'clear_day' : 'clear_night';
  }

  // Combined Gregorian + Hijri Dates for widget header
  const gregShortRaw = locationNow.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: dateTimeZone,
  });
  const gregShort = language === 'ar' ? toArabicDigits(gregShortRaw) : gregShortRaw;
  const hijriShort = language === 'ar'
    ? `${toArabicDigits(hijri.day)} ${hijri.monthNameAr} ${toArabicDigits(hijri.year)}`
    : `${hijri.day} ${hijri.monthName} ${hijri.year}`;
  const widgetDates = language === 'ar'
    ? `${hijriShort}  •  ${gregShort}`
    : `${gregShort}  •  ${hijriShort}`;

  // Ephemeris strings
  const rawSunTimes = ephemeris?.sunriseTime && ephemeris?.sunsetTime
    ? `${ephemeris.sunriseTime}  •  ${ephemeris.sunsetTime}`
    : `${prayer.sunrise}  •  ${prayer.maghrib}`;
  const sunTimes = language === 'ar' ? toArabicDigits(rawSunTimes) : rawSunTimes;
  const ephemSun = `☀️ ${sunTimes}`;
  const ephemSunClean = sunTimes;


  // ephemeris.moonFraction is already in percent (0..100)
  const rawMoonPct = ephemeris?.moonFraction != null
    ? ephemeris.moonFraction
    : (Astronomy.Illumination(Astronomy.Body.Moon, now).phase_fraction * 100);
  const numStr = rawMoonPct >= 99.95
    ? '100'
    : (rawMoonPct >= 99.0 || (rawMoonPct > 0 && rawMoonPct < 1.0))
      ? rawMoonPct.toFixed(1)
      : Math.round(rawMoonPct).toString();
  const formattedMoonPct = language === 'en' ? numStr : numStr.replace('.', ',');

  const moonClean = language === 'ar'
    ? `${toArabicDigits(formattedMoonPct)}% مضاء`
    : language === 'en'
      ? `${formattedMoonPct}% illuminated`
      : `${formattedMoonPct}% illuminée`;
  const ephemMoon = `🌙 ${moonClean}`;
  const ephemMoonClean = moonClean;

  const ephemSunriseTime = ephemeris?.sunriseTime || prayer.sunrise;
  const ephemSunsetTime = ephemeris?.sunsetTime || prayer.maghrib;
  const moonPhaseName = ephemeris
    ? getMoonPhaseName(ephemeris.moonPhaseCode, language)
    : (language === 'ar' ? 'هلال متناقص' : language === 'en' ? 'Waning Crescent' : 'Dernier croissant');

  const moonIllumStr = language === 'ar'
    ? `${toArabicDigits(formattedMoonPct)}٪ مضاءة`
    : `${formattedMoonPct}% illuminée`;

  let targetMoonAngle = 290;
  if (ephemeris?.phaseAngle != null) {
    targetMoonAngle = ephemeris.phaseAngle;
  } else if (ephemeris?.moonAgeDays != null) {
    targetMoonAngle = (ephemeris.moonAgeDays / 29.5305882) * 360;
  }
  const normMoonAngle = ((targetMoonAngle % 360) + 360) % 360;
  const moonFrameIndex = (Math.round((normMoonAngle / 360) * 236) % 236) + 1;
  const moonParallacticAngle = ephemeris?.parallacticAngle ?? 0;
  const moonPhaseAngle = ephemeris?.phaseAngle ?? 290;
  const moonFraction = Math.max(0, Math.min(1, rawMoonPct / 100));

  // Titre et libellé du cycle : phase réelle en cours (ex: "DERNIER CROISSANT")
  const currentPhaseTitle = ephemeris
    ? getMoonPhaseName(ephemeris.moonPhaseCode, language)
    : (language === 'ar' ? 'هلال متناقص' : language === 'en' ? 'Waning Crescent' : 'Dernier croissant');

  const moonCycleTitle = language === 'ar' ? currentPhaseTitle : currentPhaseTitle.toUpperCase();

  const nextBadgeLabel = language === 'ar'
    ? 'القادم'
    : language === 'en'
      ? 'Next'
      : 'Prochain';

  // Progression angulaire vers le prochain quartier majeur (0% à 100%)
  const normAngle = ((moonPhaseAngle % 360) + 360) % 360;
  const startAngle = Math.floor(normAngle / 90) * 90;
  const rawProg = ((normAngle - startAngle) / 90) * 100;
  const quarterProgress = Math.min(100, Math.max(0, Math.round(rawProg)));

  // 4 prochaines phases majeures du cycle lunaire avec images NASA et défilement continu
  const QUARTER_TO_CODE = ['NEW_MOON', 'FIRST_QUARTER', 'FULL_MOON', 'LAST_QUARTER'] as const;
  const QUARTER_TO_FRAME: Record<string, number> = {
    NEW_MOON: 1,
    FIRST_QUARTER: 60,
    FULL_MOON: 119,
    LAST_QUARTER: 178,
  };

  let nextTargetFraction = 0;
  const upcomingMoonPhases: Array<{
    quarter: number;
    code: string;
    label: string;
    dateStr: string;
    timeStr: string;
    frameIndex: number;
    isNext: boolean;
  }> = [];

  try {
    let mq = Astronomy.SearchMoonQuarter(now);
    for (let i = 0; i < 4; i++) {
      if (!mq || !mq.time?.date) break;
      const qCode = QUARTER_TO_CODE[mq.quarter] ?? 'FULL_MOON';
      const qDate = mq.time.date;

      if (i === 0) {
        nextTargetFraction = getPhaseTargetFraction(qCode);
      }

      let label = 'Quartier';
      if (language === 'ar') {
        if (qCode === 'NEW_MOON') label = 'محاق';
        else if (qCode === 'FIRST_QUARTER') label = 'تربيع أول';
        else if (qCode === 'FULL_MOON') label = 'بدر';
        else if (qCode === 'LAST_QUARTER') label = 'تربيع أخير';
      } else if (language === 'en') {
        if (qCode === 'NEW_MOON') label = 'New Moon';
        else if (qCode === 'FIRST_QUARTER') label = 'First Quarter';
        else if (qCode === 'FULL_MOON') label = 'Full Moon';
        else if (qCode === 'LAST_QUARTER') label = 'Last Quarter';
      } else {
        if (qCode === 'NEW_MOON') label = 'Nouvelle lune';
        else if (qCode === 'FIRST_QUARTER') label = 'Premier quartier';
        else if (qCode === 'FULL_MOON') label = 'Pleine lune';
        else if (qCode === 'LAST_QUARTER') label = 'Dernier quartier';
      }

      const eventOffsetMin = utcOffsetSecondsAt(timeZone, qDate.getTime(), utcOffsetSeconds) / 60;
      const d = new Date(qDate.getTime() + eventOffsetMin * 60000);
      const dayOfWeek = d.getUTCDay();
      const dateNum = d.getUTCDate();
      const monthIdx = d.getUTCMonth();
      const hours = d.getUTCHours();
      const minutes = d.getUTCMinutes();
      const hh = String(hours).padStart(2, '0');
      const mm = String(minutes).padStart(2, '0');

      let dateStr = '';
      let timeStr = '';
      if (language === 'ar') {
        const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        dateStr = `${dayNames[dayOfWeek]} ${toArabicDigits(dateNum)} ${monthNames[monthIdx]}`;
        timeStr = `${toArabicDigits(hh)}:${toArabicDigits(mm)}`;
      } else if (language === 'en') {
        const dayNames = ['Sun.', 'Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.'];
        const monthNames = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];
        dateStr = `${dayNames[dayOfWeek]} ${dateNum} ${monthNames[monthIdx]}`;
        timeStr = `${hh}:${mm}`;
      } else {
        const dayNames = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
        const monthNames = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
        dateStr = `${dayNames[dayOfWeek]} ${dateNum} ${monthNames[monthIdx]}`;
        timeStr = `${hh}:${mm}`;
      }

      upcomingMoonPhases.push({
        quarter: mq.quarter,
        code: qCode,
        label,
        dateStr,
        timeStr,
        frameIndex: QUARTER_TO_FRAME[qCode] ?? 1,
        isNext: i === 0,
      });
      mq = Astronomy.NextMoonQuarter(mq);
    }
  } catch (e) {
    // fallback
  }

  const moonProgressCurrent = language === 'ar'
    ? `${toArabicDigits(formattedMoonPct)}٪`
    : `${formattedMoonPct}%`;
  const moonProgressTarget = language === 'ar'
    ? `${toArabicDigits(nextTargetFraction)}٪`
    : `${nextTargetFraction}%`;

  const ephemSky = ephemeris?.skyConditions
    ? `${ephemeris.skyConditions.label} (${ephemeris.horizonRefractionArcmin.toFixed(0)}')`
    : undefined;

  // Bilingual next prayer
  const nextPrayerNameBilingual = nextPrayerNameAr && language !== 'ar'
    ? `${nextPrayerName}  ${nextPrayerNameAr}`
    : nextPrayerName;

  // Previous prayer & progress
  const prevIsDhuhr = prayer.previousPrayerName === 'Dhouhr' || prayer.previousPrayerName === 'Dhuhr' || prayer.previousPrayerName === "Joumou'a";
  const prevPrayerName = language === 'ar'
    ? ((prevIsDhuhr && isFriday) ? 'الجمعة' : (prayer.previousPrayerNameAr || 'العشاء'))
    : language === 'en'
      ? ((prevIsDhuhr && isFriday) ? "Jumu'ah" : (prayer.previousPrayerName || 'Isha'))
      : ((prevIsDhuhr && isFriday) ? "Joumou'a" : (prayer.previousPrayerName || 'Icha'));
  const prevTimeFormatted = prayer.previousPrayerTime
    ? (language === 'ar' ? toArabicDigits(prayer.previousPrayerTime) : prayer.previousPrayerTime)
    : '';
  const prevPrayerSummary = prevTimeFormatted
    ? `${prevPrayerName} · ${prevTimeFormatted}`
    : prevPrayerName;

  const progressPercent = typeof prayer.progressPercent === 'number' ? prayer.progressPercent : 50;
  const progressPercentText = language === 'ar'
    ? `${toArabicDigits(progressPercent)}٪ منقضٍ`
    : language === 'en'
      ? `${progressPercent}% elapsed`
      : `${progressPercent}% écoulé`;


  // Éphéméride & télémétrie céleste exacte (alignée sur DynamicBanner)
  let astronomyTelemetry: any = null;
  if (typeof latitude === 'number' && typeof longitude === 'number') {
    try {
      const geoSunAlt = getSunAltitude(now, latitude, longitude);
      const apparentSunAlt = getApparentAltitude(
        geoSunAlt,
        weather?.surfacePressureHpa ?? DEFAULT_ATMOSPHERE.pressureHpa,
        weather?.tempC ?? DEFAULT_ATMOSPHERE.tempC
      );
      const skyBodies = computeSkyBodies(now, latitude, longitude);
      const extinction = calculateAtmosphericExtinction(
        apparentSunAlt,
        weather?.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
        weather?.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3
      );
      astronomyTelemetry = {
        sunAlt: Math.round(apparentSunAlt * 10) / 10,
        moonAlt: Math.round(skyBodies.moon.alt * 10) / 10,
        moonFraction: Math.round(skyBodies.moon.illuminatedFraction * 100) / 100,
        moonRotationDeg: Math.round(skyBodies.moon.rotationDeg),
        moonNormalizedX: Math.round((skyBodies.moon.x / 1470) * 1000) / 1000,
        moonNormalizedY: Math.round((skyBodies.moon.y / 500) * 1000) / 1000,
        sunNormalizedX: Math.round((skyBodies.sun.x / 1470) * 1000) / 1000,
        sunNormalizedY: Math.round((skyBodies.sun.y / 500) * 1000) / 1000,
        cloudCoverPct: weather?.cloudCoverPct ?? 0,
        dustUgM3: weather?.dustUgM3 ?? 0,
        sunsetWarmth: Math.round(extinction.sunsetWarmthFactor * 100) / 100,
        isNight: apparentSunAlt < -6,
        isTwilight: apparentSunAlt >= -6 && apparentSunAlt < 1,
        isDay: apparentSunAlt >= 1,
      };
    } catch (e) {
      console.warn('[syncPrayerWidget] Astronomy calculation error:', e);
    }
  }

  // Exact DynamicBanner vector SVG mirror
  let bannerSvgXml = '';
  let bannerIsNight = false;
  let bannerSkyTop = '';
  try {
    const bannerState = computeDynamicBannerState(
      getHomeBannerXml(homeBanner),
      now,
      latitude,
      longitude,
      weather,
      null,
      null,
      null,
      // viewBox couvrant 100% de tous les formats de widgets (Dashboard vy ≈ -122, Céleste 4x4 vy ≈ -168, tablettes)
      // sans aucun interstice ni bande sombre au zénith (couverture nuageuse continue)
      -220,
      720
    );
    bannerSvgXml = bannerState.xml;
    bannerIsNight = bannerState.isNight;
    bannerSkyTop = bannerState.skyTop;
  } catch (e) {
    console.warn('[syncPrayerWidget] Banner SVG generation error:', e);
  }

  const effectiveLat = latitude ?? DEFAULT_LOCATION.lat;
  const effectiveLon = longitude ?? DEFAULT_LOCATION.lon;
  let tidesData: ReturnType<typeof calculateTides> | null = null;
  try {
    tidesData = calculateTides(
      effectiveLat,
      effectiveLon,
      now,
      language,
      timeZone ?? weather?.timezone,
      weather?.utcOffsetSeconds ?? utcOffsetSeconds
    );
  } catch (e) {
    console.warn('[syncPrayerWidget] Tides calculation error:', e);
  }

  const payload = {
    tides: tidesData ? {
      nextType: tidesData.nextEvent?.type ?? 'high',
      nextTypeLabel: tidesData.nextEvent?.typeLabel ?? (language === 'ar' ? 'المدّ' : language === 'en' ? 'High tide' : 'Marée haute'),
      nextTimeFormatted: language === 'ar' ? toArabicDigits(tidesData.nextEvent?.timeFormatted ?? '—') : (tidesData.nextEvent?.timeFormatted ?? '—'),
      nextDayLabel: tidesData.nextEvent?.dayLabel ?? (language === 'ar' ? 'اليوم' : language === 'en' ? 'Today' : 'Auj.'),
      nextCountdownText: language === 'ar' ? toArabicDigits(tidesData.nextEvent?.countdownText ?? '—') : (tidesData.nextEvent?.countdownText ?? '—'),
      coefficient: tidesData.coefficient,
      state: tidesData.state,
      stateLabel: tidesData.stateLabel,
      type: tidesData.type,
      typeLabel: tidesData.typeLabel,
    } : null,
    tideNextType: tidesData?.nextEvent?.type ?? 'high',
    tideNextTypeLabel: tidesData?.nextEvent?.typeLabel ?? (language === 'ar' ? 'المدّ' : language === 'en' ? 'High tide' : 'Marée haute'),
    tideNextTime: language === 'ar' ? toArabicDigits(tidesData?.nextEvent?.timeFormatted ?? '—') : (tidesData?.nextEvent?.timeFormatted ?? '—'),
    tideNextDay: tidesData?.nextEvent?.dayLabel ?? (language === 'ar' ? 'اليوم' : language === 'en' ? 'Today' : 'Auj.'),
    tideNextCountdown: language === 'ar' ? toArabicDigits(tidesData?.nextEvent?.countdownText ?? '—') : (tidesData?.nextEvent?.countdownText ?? '—'),
    tideCoefficient: tidesData?.coefficient ?? 63,
    tideStateLabel: tidesData?.stateLabel ?? (language === 'ar' ? 'صاعد' : language === 'en' ? 'Rising' : 'Montante'),
    tideTypeLabel: tidesData?.typeLabel ?? (language === 'ar' ? 'متوسط' : language === 'en' ? 'Intermediate' : 'Intermédiaire'),
    language,
    cityName: effectiveCityName,
    hijriBadge,
    nextPrayerHeader,
    prayerLabels,
    bannerSvgXml,
    bannerIsNight,
    bannerSkyTop,
    astronomy: astronomyTelemetry,
    hijriDate: language === 'ar' ? toArabicDigits(hijri.formatted) : hijri.formatted,

    hijriDay: language === 'ar' ? toArabicDigits(hijri.day) : String(hijri.day),
    hijriMonthYear:
      language === 'ar'
        ? `${hijri.monthNameAr} ${toArabicDigits(hijri.year)}`
        : `${hijri.monthName} ${hijri.year}`,
    gregorianDate: gregorianStr,
    widgetDates,
    nextPrayerKey,
    nextPrayerName,
    nextPrayerNameAr: prayer.nextPrayerNameAr || '',
    nextPrayerCountdown,
    nextPrayerNameBilingual,
    previousPrayerSummary: prevPrayerSummary,
    progressPercent,
    progressPercentText,
    weatherTemp,
    weatherCondition,
    weatherFeelsLike,
    weatherTodayMinMax,
    weatherMinTemp: weatherAvailable && minTemp != null ? Math.round(convertTemperature(minTemp, temperatureUnit)) : -1,
    weatherMaxTemp: weatherAvailable && maxTemp != null ? Math.round(convertTemperature(maxTemp, temperatureUnit)) : -1,
    weatherAvailable,
    weatherIsStale: Boolean(weatherAvailable && weather?.isStale),
    weatherMetrics,
    weatherHumidity: weatherAvailable && weather ? Math.round(weather.humidity) : -1,
    weatherWind: weatherAvailable && weather ? Math.round(weather.windKph) : -1,
    weatherVisibility: visKm,
    weatherPressure: weatherAvailable && weather ? Math.round(weather.surfacePressureHpa) : -1,
    weatherPrecip: weatherAvailable && weather ? Math.round(weather.precipitationProbabilityPct) : -1,
    weatherDewPoint: dewVal,
    weatherSoilTemp: soilVal,
    weatherCloudCover: cloudVal,
    weatherDewPointStr,
    weatherSoilTempStr,
    weatherCloudCoverStr,
    weatherIcon,
    weatherCode: weatherAvailable && weather ? weather.conditionCode : -1,
    isDay: weather?.isDay ?? true,
    ephemSun,
    ephemSunClean,
    ephemSunriseTime,
    ephemSunsetTime,
    ephemMoon,
    ephemMoonClean,
    moonPhaseName,
    moonIllumStr,
    moonFrameIndex,
    moonParallacticAngle,
    moonPhaseAngle,
    moonFraction,
    moonCycleTitle,
    nextBadgeLabel,
    moonProgressCurrent,
    moonProgressTarget,
    moonProgressPct: quarterProgress,
    upcomingMoonPhases,
    ephemSky,
    ongoingNotification,
    isDark,
    goldTheme,
    isFriday,
    verseOfTheDay: getVerseOfTheDay(now),
    times: {
      fajr: prayer.fajr,
      sunrise: prayer.sunrise,
      dhuhr: prayer.dhuhr,
      asr: prayer.asr,
      maghrib: prayer.maghrib,
      isha: prayer.isha,
      middleOfTheNight: prayer.middleOfTheNight,
      lastThirdOfTheNight: prayer.lastThirdOfTheNight,
    },
    widgetSettings: widgetSettings || {
      prayerWidget: { theme: 'auto', opacity: 100 },
      prayerWidgetSmall: { theme: 'auto', opacity: 100 },
      prayerWidgetHijriSquare: { theme: 'auto', opacity: 100 },
      prayerWidgetHijri: { theme: 'auto', opacity: 100 },
      prayerWidgetFull: { theme: 'auto', opacity: 100 },
      prayerWidgetVerse: { theme: 'auto', opacity: 100 },
      prayerWidgetCelestial: { theme: 'auto', opacity: 100 },
      prayerWidgetDashboard: { theme: 'auto', opacity: 100 },
    },
  };

  try {
    await mod.setData(JSON.stringify(payload));
  } catch (e) {
    console.warn('[syncPrayerWidget] Error pushing data to native widget:', e);
  }
}
