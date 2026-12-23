import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StatusBar,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WALASR_FOREGROUND_SVG_INLINED } from '../assets/walasrSvg';
import { inlineGradientHrefs } from '../assets/svgUtils';
import { CurrentWeather, TemperatureUnit, formatTemperature } from '../lib/weatherService';
import { EphemerisData } from '../lib/ephemeris';
import { getMoonPhaseName, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { MoonNasaImage } from './MoonNasaImage';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import { addLocationCalendarDays, getLocationDateParts } from '../lib/timeZoneUtils';
import { BatteryGauge } from './BatteryGauge';
import { getAodModule } from '../native/AodModule';

interface AlwaysOnDisplayModalProps {
  visible: boolean;
  onClose: () => void;
  prayer?: any;
  cityName?: string;
  hijri?: any;
  language?: SupportedLanguage;
  weather?: CurrentWeather | null;
  temperatureUnit?: TemperatureUnit;
  ephemeris?: EphemerisData | null;
  showSecondsDefault?: boolean;
  timeZone?: string;
  utcOffsetSeconds?: number;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Recopie les stops des dégradés (résout le bug xlink:href sous Android qui décolorait le croissant)
// et recadre parfaitement le médaillon circulaire à 100% sans bordures transparentes superflues
const AOD_ICON_XML = inlineGradientHrefs(WALASR_FOREGROUND_SVG_INLINED).replace(
  'viewBox="0 0 1024 1024"',
  'viewBox="196 196 632 632"'
);

const AOD_ICON_SIZE = Math.min(Math.round(SCREEN_WIDTH * 0.32), 124);

export function AlwaysOnDisplayModal({
  visible,
  onClose,
  prayer,
  cityName = 'Wal-Asr',
  hijri,
  language = 'fr',
  weather,
  temperatureUnit = 'C',
  ephemeris,
  showSecondsDefault = false,
  timeZone,
  utcOffsetSeconds = 0,
}: AlwaysOnDisplayModalProps) {
  const [now, setNow] = useState(new Date());
  const [showControls, setShowControls] = useState(false);
  const [dimLevel, setDimLevel] = useState<'normal' | 'night' | 'minimal'>('normal');
  const [showSeconds, setShowSeconds] = useState(showSecondsDefault);
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);

  // Niveau de batterie en temps réel (relevé chaque seconde, comme l'horloge)
  useEffect(() => {
    if (!visible) return;
    const aod = getAodModule();
    if (!aod || typeof aod.getBatteryStatus !== 'function') return;
    let cancelled = false;
    const read = () => {
      aod.getBatteryStatus()
        .then((s) => {
          if (!cancelled && s) {
            setBattery((prev) =>
              prev && prev.level === s.level && prev.charging === s.charging ? prev : s
            );
          }
        })
        .catch(() => {});
    };
    read();
    const id = setInterval(read, 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [visible]);

  // Anti-Burn-In Pixel Shifter (déplace subtilement le contenu de quelques pixels chaque minute)
  const [pixelShift, setPixelShift] = useState({ x: 0, y: 0 });

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const insets = useSafeAreaInsets();
  // Marge haute réelle : certains systèmes (MIUI, encoche) affichent la barre d'état malgré StatusBar hidden
  const controlsTop = Math.max(insets.top, StatusBar.currentHeight ?? 0, 24) + 16;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Gestion du Keep Awake (maintien de l'écran allumé pendant le mode AOD)
  useEffect(() => {
    if (visible) {
      activateKeepAwakeAsync('walasr-aod').catch(() => {});
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } else {
      deactivateKeepAwake('walasr-aod').catch(() => {});
    }
    return () => {
      deactivateKeepAwake('walasr-aod').catch(() => {});
    };
  }, [visible, fadeAnim]);

  // Horloge en direct (rafraîchissement chaque seconde pour l'heure et le décompte)
  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      const d = new Date();
      setNow(d);

      // Si la minute vient de changer, appliquer un déplacement anti-marquage (pixel shift)
      if (d.getSeconds() === 0) {
        const offsets = [-8, -5, -2, 0, 3, 6, 8];
        const nextX = offsets[Math.floor(Math.random() * offsets.length)];
        const nextY = offsets[Math.floor(Math.random() * offsets.length)];
        setPixelShift({ x: nextX, y: nextY });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [visible]);

  // Masquer automatiquement les contrôles après 4 secondes d'inactivité
  const revealControls = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 4500);
  }, []);

  const isRTL = language === 'ar';

  // Formatage de l'heure
  const localNow = getLocationDateParts(now, timeZone, utcOffsetSeconds);
  const hours = String(localNow.hour).padStart(2, '0');
  const minutes = String(localNow.minute).padStart(2, '0');
  const seconds = String(localNow.second).padStart(2, '0');

  const formattedHours = isRTL ? toArabicDigits(hours) : hours;
  const formattedMinutes = isRTL ? toArabicDigits(minutes) : minutes;
  const formattedSeconds = isRTL ? toArabicDigits(seconds) : seconds;

  // Prochaine prière & progression
  const nextPrayerItem = useMemo(() => {
    return prayer?.prayers?.find((p: any) => p.isNext) || null;
  }, [prayer]);

  const nextPrayerName = useMemo(() => {
    if (isRTL) {
      return prayer?.nextPrayerNameAr || nextPrayerItem?.nameAr || prayer?.nextPrayerName || '—';
    }
    if (language === 'en') {
      return prayer?.nextPrayerNameEn || nextPrayerItem?.nameEn || prayer?.nextPrayerName || '—';
    }
    return prayer?.nextPrayerNameLocalized || prayer?.nextPrayerName || nextPrayerItem?.name || '—';
  }, [prayer, nextPrayerItem, language, isRTL]);

  const nextPrayerTime = prayer?.nextPrayerTime || nextPrayerItem?.time || '--:--';

  // Cible de la prochaine prière pour calcul dynamique du décompte chaque seconde
  const targetPrayerDate = useMemo(() => {
    if (nextPrayerItem?.date) {
      const d = new Date(nextPrayerItem.date);
      // Si la date est antérieure à maintenant, c'est la prière de demain (ex: Fajr)
      if (prayer?.nextIsTomorrow || d.getTime() <= now.getTime() - 60000) {
        if (d.getTime() < now.getTime()) {
          return addLocationCalendarDays(d, 1, timeZone, utcOffsetSeconds);
        }
      }
      return d;
    }
    return null;
  }, [nextPrayerItem, prayer?.nextIsTomorrow, now, timeZone, utcOffsetSeconds]);

  const liveCountdown = useMemo(() => {
    if (!targetPrayerDate) {
      return prayer?.timeRemainingStr || '';
    }
    const diffMs = targetPrayerDate.getTime() - now.getTime();
    if (diffMs <= 0) {
      return isRTL ? 'حان الوقت' : language === 'en' ? 'Now' : 'Maintenant';
    }
    const totalSecs = Math.floor(diffMs / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;

    if (isRTL) {
      if (h > 0) {
        return `خلال ${toArabicDigits(h)} س و ${toArabicDigits(m)} د و ${toArabicDigits(s)} ث`;
      }
      return `خلال ${toArabicDigits(m)} د و ${toArabicDigits(s)} ث`;
    }
    if (language === 'en') {
      if (h > 0) {
        return `in ${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
      }
      return `in ${m}m ${String(s).padStart(2, '0')}s`;
    }
    if (h > 0) {
      return `dans ${h}h ${String(m).padStart(2, '0')}mn ${String(s).padStart(2, '0')}s`;
    }
    return `dans ${m}mn ${String(s).padStart(2, '0')}s`;
  }, [targetPrayerDate, now, language, isRTL, prayer?.timeRemainingStr]);

  // Dates
  const hijriStr = hijri?.formatted || '';
  const gregorianStr = useMemo(() => {
    try {
      const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
      const locationDate = timeZone ? now : new Date(now.getTime() + utcOffsetSeconds * 1000);
      return locationDate.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: timeZone ?? 'UTC',
      });
    } catch {
      return '';
    }
  }, [now, language, timeZone, utcOffsetSeconds]);

  // Météo minimale
  const weatherTemp = weather && !weather.isSimulated
    ? formatTemperature(weather.tempC, temperatureUnit)
    : '';
  const weatherTempLabel = isRTL
    ? toArabicDigits(weatherTemp).replace(/°C$/, '°م').replace(/°F$/, '°ف')
    : weatherTemp;

  // Niveaux d'opacité de l'écran (protection oculaire de nuit)
  const opacityMultiplier = dimLevel === 'minimal' ? 0.35 : dimLevel === 'night' ? 0.65 : 1.0;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar hidden={true} />
      <TouchableWithoutFeedback onPress={revealControls}>
        <View style={styles.container}>
          {/* Barre de contrôle supérieure (s'affiche au toucher, disparaît seule) */}
          {showControls && (
            <View style={[styles.topControlBar, { top: controlsTop }, isRTL && { flexDirection: 'row-reverse' }]}>
              <TouchableOpacity
                style={[styles.controlPill, isRTL && { flexDirection: 'row-reverse' }]}
                onPress={() => {
                  setDimLevel((prev) =>
                    prev === 'normal' ? 'night' : prev === 'night' ? 'minimal' : 'normal'
                  );
                  revealControls();
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={dimLevel === 'minimal' ? 'contrast' : dimLevel === 'night' ? 'moon' : 'sunny'}
                  size={15}
                  color="#F2E7D2"
                />
                <Text style={styles.controlPillText}>
                  {dimLevel === 'minimal'
                    ? language === 'ar' ? 'توفير الطاقة' : language === 'en' ? 'OLED saver' : 'Eco OLED'
                    : dimLevel === 'night'
                      ? language === 'ar' ? 'ليلي' : language === 'en' ? 'Night' : 'Nuit'
                      : language === 'ar' ? 'عادي' : language === 'en' ? 'Normal' : 'Normal'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.controlPill, isRTL && { flexDirection: 'row-reverse' }]}
                onPress={() => {
                  setShowSeconds((prev) => !prev);
                  revealControls();
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="time-outline" size={15} color="#F2E7D2" />
                <Text style={styles.controlPillText}>
                  {language === 'ar'
                    ? showSeconds ? 'الثواني: مفعّلة' : 'الثواني: معطّلة'
                    : language === 'en'
                      ? showSeconds ? 'Seconds: ON' : 'Seconds: OFF'
                      : showSeconds ? 'Sec : ON' : 'Sec : OFF'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.controlPill,
                  styles.closePill,
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle-outline" size={16} color="#F2E7D2" />
                <Text style={styles.controlPillText}>
                  {language === 'ar' ? 'خروج' : language === 'en' ? 'Close' : 'Quitter'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Contenu central avec protection anti-burn-in par déplacement de pixels */}
          <Animated.View
            style={[
              styles.contentWrapper,
              {
                opacity: opacityMultiplier,
                transform: [
                  { translateX: pixelShift.x },
                  { translateY: pixelShift.y },
                ],
              },
            ]}
          >
            {/* Logo emblème officiel Wal-Asr */}
            <View style={styles.brandIconContainer}>
              <SvgXml
                xml={AOD_ICON_XML}
                width={AOD_ICON_SIZE}
                height={AOD_ICON_SIZE}
              />
            </View>

            {/* Ville & Météo discrète */}
            <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={styles.cityName}>{cityName}</Text>
              {weatherTemp !== '' && (
                <View style={[styles.weatherBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                  {weather ? (
                    <WeatherLottieIcon
                      conditionCode={weather.conditionCode ?? 800}
                      isDay={weather.isDay}
                      size={22}
                      loop={true}
                      autoPlay={true}
                    />
                  ) : null}
                  <Text style={styles.weatherText}>{weatherTempLabel}</Text>
                </View>
              )}
              {battery && (
                <BatteryGauge
                  level={battery.level}
                  charging={battery.charging}
                  label={isRTL ? `${toArabicDigits(battery.level)} ٪` : undefined}
                />
              )}
            </View>

            {/* Horloge géante ultra-épurée */}
            <View style={styles.clockRow}>
              <Text style={styles.clockDigits}>{formattedHours}</Text>
              <Text style={styles.clockSeparator}>:</Text>
              <Text style={styles.clockDigits}>{formattedMinutes}</Text>
              {showSeconds && (
                <Text style={styles.clockSeconds}> {formattedSeconds}</Text>
              )}
            </View>

            {/* Dates : Hégirienne & Grégorienne */}
            <View style={styles.datesContainer}>
              {hijriStr !== '' && (
                <Text style={styles.hijriDateText}>{hijriStr}</Text>
              )}
              {gregorianStr !== '' && (
                <Text style={styles.gregorianDateText}>{gregorianStr}</Text>
              )}
            </View>

            {/* Séparateur or métallique fin */}
            <View style={styles.goldDivider} />

            {/* Prochaine Prière : Héros AOD */}
            {(!!prayer?.nextPrayer || !!nextPrayerItem) && (
              <View style={[styles.nextPrayerContainer, isRTL && { direction: 'rtl' }]}>
                <View style={[styles.nextPrayerHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={styles.nextPrayerLabel}>
                    {isRTL ? 'الصلاة القادمة' : language === 'en' ? 'NEXT PRAYER' : 'PROCHAINE PRIÈRE'}
                  </Text>
                  {!!liveCountdown && (
                    <Text style={styles.nextPrayerCountdown}>{liveCountdown}</Text>
                  )}
                </View>

                <View style={[styles.nextPrayerMainRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={styles.nextPrayerName}>{nextPrayerName}</Text>
                  <Text style={styles.nextPrayerTime}>
                    {isRTL ? toArabicDigits(nextPrayerTime) : nextPrayerTime}
                  </Text>
                </View>
              </View>
            )}

            {/* Phase Lunaire / Télémétrie Céleste discrète */}
            {!!ephemeris?.moonPhase && (
              <View style={[styles.moonTelemetryRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <MoonNasaImage
                  moonAgeDays={ephemeris.moonAgeDays}
                  parallacticAngle={ephemeris.parallacticAngle}
                  zenithLimbAngle={ephemeris.zenithLimbAngle}
                  moonRotationDeg={ephemeris.moonRotationDeg}
                  phaseAngle={ephemeris.phaseAngle}
                  moonFraction={ephemeris.moonFraction}
                  size={38}
                  isDark={true}
                  circle={true}
                  showHalo={true}
                />
                <Text style={styles.moonPhaseText}>
                  {getMoonPhaseName(ephemeris.moonPhaseCode, language)} • {isRTL ? `${toArabicDigits(Math.round(ephemeris.moonFraction || 0))}٪` : `${Math.round(ephemeris.moonFraction || 0)}%`}
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Indication discrète en bas de l'écran */}
          <Text style={styles.bottomHint}>
            {isRTL
              ? showControls ? 'المس الشاشة لإغلاق الإعدادات' : 'المس لعرض الخيارات • والعصر AOD'
              : language === 'en'
                ? showControls ? 'Tap to close settings' : 'Tap to show options • Wal-Asr AOD'
                : showControls ? 'Touchez l\'écran pour fermer les réglages' : 'Touchez pour afficher les options • Wal-Asr AOD'}
          </Text>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000', // Noir absolu 100% OLED (aucun rétroéclairage = 0% conso)
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  topControlBar: {
    position: 'absolute',
    top: Platform.OS === 'android' ? ((StatusBar.currentHeight ?? 24) + 12) : 48,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    gap: 10,
  },
  controlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 33, 40, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.3)',
    gap: 6,
  },
  closePill: {
    backgroundColor: 'rgba(15, 77, 68, 0.85)',
    borderColor: '#CFAE68',
  },
  controlPillText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
  },
  contentWrapper: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
  },
  brandIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 16,
  },
  cityName: {
    color: 'rgba(242, 231, 210, 0.65)',
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  weatherBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  weatherText: {
    color: 'rgba(203, 213, 225, 0.8)',
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginVertical: 4,
  },
  clockDigits: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_400Regular',
    fontSize: SCREEN_WIDTH < 380 ? 76 : 92,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  clockSeparator: {
    color: '#CFAE68',
    fontFamily: 'Outfit_400Regular',
    fontSize: SCREEN_WIDTH < 380 ? 70 : 86,
    includeFontPadding: false,
    marginHorizontal: 2,
    opacity: 0.85,
  },
  clockSeconds: {
    color: 'rgba(207, 174, 104, 0.85)',
    fontFamily: 'Outfit_500Medium',
    fontSize: 26,
    fontVariant: ['tabular-nums'],
    marginLeft: 4,
  },
  datesContainer: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
    gap: 4,
  },
  hijriDateText: {
    color: '#CFAE68',
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    letterSpacing: 0.4,
  },
  gregorianDateText: {
    color: 'rgba(242, 231, 210, 0.55)',
    fontFamily: 'Outfit_400Regular',
    fontSize: 12.5,
  },
  goldDivider: {
    width: 60,
    height: 1.5,
    backgroundColor: '#CFAE68',
    opacity: 0.35,
    marginVertical: 14,
    borderRadius: 1,
  },
  nextPrayerContainer: {
    width: '100%',
    backgroundColor: 'rgba(15, 20, 24, 0.85)',
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(207, 174, 104, 0.35)',
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginVertical: 6,
  },
  nextPrayerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nextPrayerLabel: {
    color: '#CFAE68',
    fontFamily: 'Outfit_700Bold',
    fontSize: 11,
    letterSpacing: 1.0,
  },
  nextPrayerCountdown: {
    color: '#62B89A',
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12.5,
  },
  nextPrayerMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  nextPrayerName: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 22,
  },
  nextPrayerTime: {
    color: '#CFAE68',
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
  moonTelemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    opacity: 0.95,
  },
  moonPhaseText: {
    color: 'rgba(242, 231, 210, 0.85)',
    fontFamily: 'Outfit_500Medium',
    fontSize: 13.5,
  },
  bottomHint: {
    position: 'absolute',
    bottom: 24,
    color: 'rgba(242, 231, 210, 0.35)',
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    textAlign: 'center',
  },
});
