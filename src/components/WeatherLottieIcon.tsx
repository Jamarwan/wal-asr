/**
 * WeatherLottieIcon — Icône météo animée Meteocons (style fill).
 *
 * Mappe le code de condition OWM (Open Weather Map) + isDay vers le fichier
 * Lottie fill correspondant de la bibliothèque @meteocons/lottie v0.1.0.
 *
 * Assets locaux dans packages/ui/assets/weather-lottie/.
 * Chargés via require() statiques (compatible Metro bundler + Expo).
 *
 * Usage:
 *   <WeatherLottieIcon conditionCode={800} isDay={true} size={48} />
 *   <WeatherLottieIcon conditionCode={500} isDay={false} size={28} loop={true} />
 */
import React from "react";
import { View, Platform } from "react-native";
import LottieView from "lottie-react-native";

// ── Assets Lottie (require statiques pour Metro) ───────────────────────────────

// Les require() doivent être statiques (pas de template literal) pour que
// Metro puisse les résoudre à la compilation.

/* eslint-disable @typescript-eslint/no-require-imports */
const ANIM = {
  // ── Dégagé (800) ──
  "clear-day":   require("../../assets/weather-lottie/clear-day.json"),
  "clear-night": require("../../assets/weather-lottie/clear-night.json"),
  // ── Éclaircies (801) ──
  "mostly-clear-day":   require("../../assets/weather-lottie/mostly-clear-day.json"),
  "mostly-clear-night": require("../../assets/weather-lottie/mostly-clear-night.json"),
  // ── Partiellement nuageux (802) ──
  "partly-cloudy-day":   require("../../assets/weather-lottie/partly-cloudy-day.json"),
  "partly-cloudy-night": require("../../assets/weather-lottie/partly-cloudy-night.json"),
  // ── Nuageux (803) ──
  "overcast": require("../../assets/weather-lottie/overcast.json"),
  // ── Très nuageux / Couvert (804) ──
  "overcast-day":   require("../../assets/weather-lottie/overcast-day.json"),
  "overcast-night": require("../../assets/weather-lottie/overcast-night.json"),
  // ── Bruine (300–321) ──
  "partly-cloudy-day-drizzle":   require("../../assets/weather-lottie/partly-cloudy-day-drizzle.json"),
  "partly-cloudy-night-drizzle": require("../../assets/weather-lottie/partly-cloudy-night-drizzle.json"),
  "drizzle": require("../../assets/weather-lottie/drizzle.json"),
  // ── Pluie légère/modérée (500–519) ──
  "partly-cloudy-day-rain":   require("../../assets/weather-lottie/partly-cloudy-day-rain.json"),
  "partly-cloudy-night-rain": require("../../assets/weather-lottie/partly-cloudy-night-rain.json"),
  "rain": require("../../assets/weather-lottie/rain.json"),
  // ── Forte pluie (502–504) ──
  "overcast-day-rain":   require("../../assets/weather-lottie/overcast-day-rain.json"),
  "overcast-night-rain": require("../../assets/weather-lottie/overcast-night-rain.json"),
  // ── Grésil / Verglas (611–613) ──
  "sleet": require("../../assets/weather-lottie/sleet.json"),
  // ── Neige (600–622) ──
  "snow": require("../../assets/weather-lottie/snow.json"),
  // ── Brouillard (701, 741) ──
  "fog-day":   require("../../assets/weather-lottie/fog-day.json"),
  "fog-night": require("../../assets/weather-lottie/fog-night.json"),
  "fog":       require("../../assets/weather-lottie/fog.json"),
  // ── Brume (721) ──
  "haze-day":   require("../../assets/weather-lottie/haze-day.json"),
  "haze-night": require("../../assets/weather-lottie/haze-night.json"),
  // ── Poussière / Sable / Harmattan (751, 761) ──
  "dust-day":   require("../../assets/weather-lottie/dust-day.json"),
  "dust-night": require("../../assets/weather-lottie/dust-night.json"),
  // ── Fumée (711) ──
  "smoke": require("../../assets/weather-lottie/smoke.json"),
  // ── Orages simples (200–211) ──
  "thunderstorms-day":   require("../../assets/weather-lottie/thunderstorms-day.json"),
  "thunderstorms-night": require("../../assets/weather-lottie/thunderstorms-night.json"),
  // ── Orages avec pluie (220–232) ──
  "thunderstorms-day-rain":   require("../../assets/weather-lottie/thunderstorms-day-rain.json"),
  "thunderstorms-night-rain": require("../../assets/weather-lottie/thunderstorms-night-rain.json"),
  // ── Orages extrêmes (212) ──
  "thunderstorms-extreme":       require("../../assets/weather-lottie/thunderstorms-extreme.json"),
  "thunderstorms-extreme-day":   require("../../assets/weather-lottie/thunderstorms-extreme-day.json"),
  "thunderstorms-extreme-night": require("../../assets/weather-lottie/thunderstorms-extreme-night.json"),
  // ── Fallback ──
  "not-available": require("../../assets/weather-lottie/not-available.json"),
} as const;
/* eslint-enable @typescript-eslint/no-require-imports */

type AnimKey = keyof typeof ANIM;

// ── Mapping conditionCode OWM + isDay → clé animation ─────────────────────────

function resolveAnimKey(conditionCode: number, isDay: boolean): AnimKey {
  // 200–232 : Orages
  if (conditionCode >= 200 && conditionCode <= 232) {
    if (conditionCode === 212) {
      return isDay ? "thunderstorms-extreme-day" : "thunderstorms-extreme-night";
    }
    // 210 = orage sec sans pluie (rare)
    if (conditionCode === 210) {
      return isDay ? "thunderstorms-day" : "thunderstorms-night";
    }
    // Tous les orages pluvieux (200..202, 211, 220..232) affichent l'orage animé avec la pluie qui tombe
    return isDay ? "thunderstorms-day-rain" : "thunderstorms-night-rain";
  }
  // 300–321 : Bruine / Faible pluie (fidèle à Google météo : nuage gris avec fines gouttes de pluie)
  if (conditionCode >= 300 && conditionCode <= 321) {
    return "drizzle";
  }
  // 500–531 : Pluie
  if (conditionCode >= 502 && conditionCode <= 504) {
    // Forte pluie
    return isDay ? "overcast-day-rain" : "overcast-night-rain";
  }
  if (conditionCode === 520 || conditionCode === 521) {
    // Averses avec éclaircies
    return isDay ? "partly-cloudy-day-rain" : "partly-cloudy-night-rain";
  }
  if (conditionCode >= 500 && conditionCode <= 531) {
    // Pluie standard / modérée (fidèle à Google météo : nuage gris avec pluie)
    return "rain";
  }
  // 600–622 : Neige & Grésil
  if (conditionCode === 611 || conditionCode === 612 || conditionCode === 613) {
    return "sleet";
  }
  if (conditionCode >= 600 && conditionCode <= 622) {
    return "snow";
  }
  // 7xx : Atmosphère
  if (conditionCode === 711) return "smoke";
  if (conditionCode === 721) return isDay ? "haze-day" : "haze-night";
  if (conditionCode === 741 || conditionCode === 701) {
    return isDay ? "fog-day" : "fog-night";
  }
  if (conditionCode === 751 || conditionCode === 761 || conditionCode === 762) {
    return isDay ? "dust-day" : "dust-night";
  }
  if (conditionCode >= 700 && conditionCode <= 799) {
    return isDay ? "fog-day" : "fog-night";
  }
  // 800 : Dégagé
  if (conditionCode === 800) return isDay ? "clear-day" : "clear-night";
  // 801 : Éclaircies
  if (conditionCode === 801) return isDay ? "mostly-clear-day" : "mostly-clear-night";
  // 802 : Partiellement nuageux
  if (conditionCode === 802) return isDay ? "partly-cloudy-day" : "partly-cloudy-night";
  // 803 : Nuageux
  if (conditionCode === 803) return "overcast";
  // 804 : Très nuageux / Couvert
  if (conditionCode === 804) return isDay ? "overcast-day" : "overcast-night";

  // Fallback
  return isDay ? "clear-day" : "clear-night";
}

// ── Coefficients de compensation optique ──────────────────────────────────────
/**
 * Dans la bibliothèque Meteocons, `clear-day` occupe ~112px sur 128px (88% du canvas),
 * alors que les animations combinées (nuage + soleil comme `mostly-clear-day`) n'occupent que 64 à 74px,
 * ce qui les rendait visuellement deux fois plus petites que le Soleil seul.
 * Cette table de calibration harmonise le diamètre visuel perçu de toutes les icônes météo.
 */
const OPTICAL_SCALE: Partial<Record<AnimKey, number>> = {
  "clear-day": 0.76,
  "mostly-clear-day": 1.03,
  "mostly-clear-night": 1.36,
  "partly-cloudy-day": 0.98,
  "partly-cloudy-night": 1.07,
  "partly-cloudy-day-rain": 0.87,
  "partly-cloudy-night-rain": 0.94,
  "partly-cloudy-day-drizzle": 0.88,
  "partly-cloudy-night-drizzle": 0.96,
  "overcast": 1.07,
  "overcast-day": 0.96,
  "overcast-night": 1.05,
  "overcast-day-rain": 0.84,
  "overcast-night-rain": 0.91,
  "rain": 0.96,
  "drizzle": 0.98,
  "sleet": 0.98,
  "snow": 0.98,
  "smoke": 0.92,
  "clear-night": 1.41,
  "fog": 0.97,
  "fog-day": 1.10,
  "fog-night": 1.46,
  "haze-day": 1.10,
  "haze-night": 1.46,
  "dust-day": 0.76,
  "dust-night": 0.97,
  "thunderstorms-day": 0.88,
  "thunderstorms-night": 0.95,
  "thunderstorms-day-rain": 0.87,
  "thunderstorms-night-rain": 0.94,
};

// ── Composant ─────────────────────────────────────────────────────────────────

export interface WeatherLottieIconProps {
  conditionCode: number;
  isDay: boolean;
  /** Taille en pixels (largeur = hauteur). Défaut : 48. */
  size?: number;
  /** true = boucle infinie (défaut). false = joue une seule fois. */
  loop?: boolean;
  /** Lance l'animation immédiatement. Défaut : true. */
  autoPlay?: boolean;
}

export function WeatherLottieIcon({
  conditionCode,
  isDay,
  size = 48,
  loop = true,
  autoPlay = true,
}: WeatherLottieIconProps) {
  const key = resolveAnimKey(conditionCode, isDay);
  const source = ANIM[key];
  const scale = OPTICAL_SCALE[key] ?? 1.0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
      <LottieView
        source={source}
        style={{
          width: size,
          height: size,
          ...(scale !== 1.0 ? { transform: [{ scale }] } : {}),
        }}
        autoPlay={autoPlay}
        loop={loop}
        resizeMode="contain"
        // HARDWARE accélère le rendu sur Android, AUTOMATIC sur iOS
        renderMode={Platform.OS === "android" ? "HARDWARE" : "AUTOMATIC"}
      />
    </View>
  );
}
