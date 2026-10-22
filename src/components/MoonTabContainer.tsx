import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { CalendarCard } from './CalendarCard';
import { YunusVerseCard } from './YunusVerseCard';
import { MoonDetailView } from './MoonDetailView';
import { AppSettings } from '../lib/settingsService';
import { EphemerisData } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { CurrentWeather } from '../lib/weatherService';
import { calculateMoonLimbOrientation } from '../lib/astronomyPhysics';

interface MoonTabContainerProps {
  now: Date;
  settings: AppSettings;
  activeLat: number;
  activeLon: number;
  activeCityName: string;
  ephem: EphemerisData;
  prayer: PrayerSummary;
  weather: CurrentWeather;
  onOpenQuranToAyah?: (surah: number, ayah: number) => void;
  onPlayAyah?: (surah: number, ayah: number) => void;
}

export function MoonTabContainer({
  now,
  settings,
  activeLat,
  activeLon,
  activeCityName,
  ephem,
  prayer,
  weather,
  onOpenQuranToAyah,
  onPlayAyah,
}: MoonTabContainerProps) {
  const { theme, isDark } = useTheme();
  const [isReady, setIsReady] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(1)).current;
  const textTranslateY = useRef(new Animated.Value(0)).current;

  const isRTL = settings.language === 'ar';

  // Calcul en direct de l'orientation du limbe pour le flux de télémétrie
  const limbChiDeg = useMemo(() => {
    try {
      const orient = calculateMoonLimbOrientation(now, activeLat, activeLon);
      return orient.zenithLimbAngleDeg;
    } catch {
      return 0;
    }
  }, [now.getTime(), activeLat, activeLon]);

  // Étapes de calculs réels astronomiques affichées dynamiquement sur une ligne
  const steps = useMemo(() => {
    const isAr = settings.language === 'ar';
    const isEn = settings.language === 'en';
    const phaseAngle = ephem?.phaseAngle ?? 0;
    const phaseName = ephem?.moonPhase ?? '';
    const fractionPct = ephem?.moonFraction != null ? ephem.moonFraction : 0;
    const ageDays = ephem?.moonAgeDays ?? 0;
    const rise = ephem?.moonriseTime ?? '—';
    const set = ephem?.moonsetTime ?? '—';
    const chiStr = limbChiDeg.toFixed(1);

    if (isAr) {
      return [
        `📍 الإحداثيات: ${activeLat.toFixed(2)}°, ${activeLon.toFixed(2)}° (${activeCityName})`,
        `🌙 الاستطالة: ${phaseAngle.toFixed(1)}° · ${phaseName}`,
        `✨ الإضاءة: ${fractionPct}٪ · العمر: ${ageDays.toFixed(1)} يوم`,
        `📐 زاوية سمت الحافة: χ = ${chiStr}° (Meeus)`,
        `⏱️ شروق ${rise} · غروب ${set}`,
        `🕋 تقويم أم القرى المعتمد ومواقيت الصلاة`,
      ];
    }
    if (isEn) {
      return [
        `📍 Coords: ${activeLat.toFixed(2)}°, ${activeLon.toFixed(2)}° (${activeCityName})`,
        `🌙 Elongation: ${phaseAngle.toFixed(1)}° · ${phaseName}`,
        `✨ Illumination: ${fractionPct}% · Age: ${ageDays.toFixed(1)}d`,
        `📐 Zenith limb angle: χ = ${chiStr}° (Meeus)`,
        `⏱️ Rise: ${rise} · Set: ${set}`,
        `🕋 Umm al-Qura perpetual calendar aligned`,
      ];
    }
    return [
      `📍 Coordonnées : ${activeLat.toFixed(2)}°, ${activeLon.toFixed(2)}° (${activeCityName})`,
      `🌙 Élongation : ${phaseAngle.toFixed(1)}° · ${phaseName}`,
      `✨ Illumination : ${fractionPct}% · Âge : ${ageDays.toFixed(1)} j`,
      `📐 Limbe zénithal : χ = ${chiStr}° (Meeus)`,
      `⏱️ Éphémérides : Lever ${rise} · Coucher ${set}`,
      `🕋 Calendrier perpétuel Umm al-Qura synchronisé`,
    ];
  }, [settings.language, activeLat, activeLon, activeCityName, ephem, limbChiDeg]);

  // Défilement animé des calculs sur une ligne en temps réel
  useEffect(() => {
    if (isReady) return;

    let current = 0;
    const stepInterval = setInterval(() => {
      // Transition fluide : sortie vers le haut
      Animated.timing(textOpacity, {
        toValue: 0,
        duration: 90,
        useNativeDriver: true,
      }).start(() => {
        current = (current + 1) % steps.length;
        setStepIndex(current);
        textTranslateY.setValue(6);

        // Entrée depuis le bas
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 140,
            useNativeDriver: true,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 140,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 280);

    // Révélation fluide du contenu complet une fois les calculs parcourus
    const readyTimer = setTimeout(() => {
      setIsReady(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }).start();
    }, 1150);

    return () => {
      clearInterval(stepInterval);
      clearTimeout(readyTimer);
    };
  }, [isReady, steps, fadeAnim, textOpacity, textTranslateY]);

  if (!isReady) {
    return (
      <View style={styles.loaderWrapper}>
        {/* Conteneur épuré sans bordure, aligné avec les autres cartes */}
        <View
          style={[
            styles.loaderCard,
            {
              backgroundColor: isDark ? 'rgba(15, 21, 24, 0.75)' : 'rgba(250, 246, 240, 0.9)',
            },
          ]}
        >
          {/* Titre principal */}
          <Text style={[styles.loaderTitle, { color: theme.textPrimary }]}>
            {isRTL
              ? 'جارٍ حساب الإحداثيات الفلكية...'
              : settings.language === 'en'
                ? 'Calculating astronomical data...'
                : 'Calculs astronomiques en cours...'}
          </Text>

          {/* Sous-titre */}
          <Text style={[styles.loaderSubtitle, { color: theme.textSecondary }]}>
            {isRTL
              ? 'تهيئة مسار القمر ومراحل الهلال والتقويم الفلكي بدقة...'
              : settings.language === 'en'
                ? 'Aligning lunar ephemeris, trajectory arc and perpetual calendar...'
                : 'Alignement des éphémérides lunaires, trajectoire céleste et calendrier perpétuel...'}
          </Text>

          {/* Défilement des calculs en temps réel sur une seule ligne */}
          <View
            style={[
              styles.tickerPill,
              {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.08)' : 'rgba(207, 174, 104, 0.12)',
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <ActivityIndicator size="small" color="#CFAE68" />
            <View style={styles.tickerTextWrap}>
              <Animated.View
                style={{
                  opacity: textOpacity,
                  transform: [{ translateY: textTranslateY }],
                }}
              >
                <Text
                  style={[styles.tickerText, { textAlign: isRTL ? 'right' : 'left' }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {steps[stepIndex] ?? ''}
                </Text>
              </Animated.View>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <CalendarCard
        initialDate={now}
        language={settings.language}
        onSelectDate={() => { }}
        style={{ marginTop: 0 }}
      />
      <YunusVerseCard
        language={settings.language}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />
      <MoonDetailView
        lat={activeLat}
        lon={activeLon}
        cityName={activeCityName}
        ephem={ephem}
        prayer={prayer}
        language={settings.language}
        temperatureUnit={settings.temperatureUnit}
        hijriAdjustment={settings.hijriAdjustment}
        timezone={
          settings.locationMode === 'city'
            ? settings.selectedCity.timezone
            : settings.selectedCity?.timezone || undefined
        }
        utcOffsetSeconds={weather?.utcOffsetSeconds}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  loaderWrapper: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 40,
  },
  loaderCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 0,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  loaderTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 17,
    textAlign: 'center',
    marginBottom: 6,
  },
  loaderSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
    maxWidth: 320,
  },
  tickerPill: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 0,
  },
  tickerTextWrap: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  tickerText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#CFAE68',
    letterSpacing: 0.3,
  },
});
