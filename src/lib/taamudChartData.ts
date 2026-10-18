import * as Astronomy from 'astronomy-engine';

/** Courbe de la hauteur du Soleil sur une journée locale, et repères (lever, coucher, instant du Ta'āmud). */
export interface AltitudeDay {
  /** Décalage UTC (minutes) du lieu : l'axe des heures est l'heure murale de ce fuseau. */
  offsetMinutes: number;
  /** Minuit local du jour de l'événement (ms UTC). */
  dayStartUtcMs: number;
  /** Hauteur apparente du centre du Soleil, toutes les `stepMinutes`, de 0 à 1440 min depuis minuit local. */
  samples: { minute: number; alt: number }[];
  sunriseMinute: number | null;
  sunsetMinute: number | null;
  /** Minute locale (0..1440) de l'instant du Ta'āmud. */
  eventMinute: number;
  /** Hauteur apparente du Soleil à l'instant du Ta'āmud. */
  eventAlt: number;
  /** Hauteur maximale de la journée (échantillons + instant du Ta'āmud). */
  maxAlt: number;
}

/**
 * Calcule la courbe de hauteur solaire minute par minute (ou par palier stepMinutes)
 * sur la journée locale de l'événement de Ta'āmud.
 *
 * @param eventUtc   instant du Ta'āmud (passage au zénith de la Kaaba)
 * @param lat        latitude de l'observateur
 * @param lon        longitude de l'observateur
 * @param elevationM altitude en mètres de l'observateur
 * @param offsetMinutes décalage UTC du lieu observé (La Mecque : +180 min)
 * @param stepMinutes pas d'échantillonnage en minutes (défaut : 10)
 */
export function computeAltitudeDay(
  eventUtc: Date,
  lat: number,
  lon: number,
  elevationM: number = 0,
  offsetMinutes: number = 180,
  stepMinutes: number = 10
): AltitudeDay {
  const obs = new Astronomy.Observer(lat, lon, elevationM);
  const shifted = new Date(eventUtc.getTime() + offsetMinutes * 60000);
  const dayStartUtcMs =
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - offsetMinutes * 60000;

  const altAt = (t: Date): number => {
    const eq = Astronomy.Equator(Astronomy.Body.Sun, t, obs, true, true);
    return Astronomy.Horizon(t, obs, eq.ra, eq.dec, 'normal').altitude;
  };

  const samples: { minute: number; alt: number }[] = [];
  let maxAlt = -90;
  for (let m = 0; m <= 1440; m += stepMinutes) {
    const alt = altAt(new Date(dayStartUtcMs + m * 60000));
    samples.push({ minute: m, alt });
    if (alt > maxAlt) maxAlt = alt;
  }

  const toMinute = (d: Date | null | undefined): number | null => {
    if (!d) return null;
    const m = (d.getTime() - dayStartUtcMs) / 60000;
    return m >= 0 && m <= 1440 ? m : null;
  };
  const start = new Date(dayStartUtcMs);
  let sunriseMinute: number | null = null;
  let sunsetMinute: number | null = null;
  try {
    sunriseMinute = toMinute(Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, start, 1)?.date);
    sunsetMinute = toMinute(Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, start, 1)?.date);
  } catch {
    // jour polaire : pas de lever / coucher
  }

  const eventMinute = (eventUtc.getTime() - dayStartUtcMs) / 60000;
  const eventAlt = altAt(eventUtc);
  if (eventAlt > maxAlt) maxAlt = eventAlt;

  return { offsetMinutes, dayStartUtcMs, samples, sunriseMinute, sunsetMinute, eventMinute, eventAlt, maxAlt };
}

/** « HH:MM » à partir d'une minute locale (0..1440). */
export function formatMinuteOfDay(minute: number): string {
  const m = Math.round(((minute % 1440) + 1440) % 1440);
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${hh < 10 ? '0' : ''}${hh}:${mm < 10 ? '0' : ''}${mm}`;
}
