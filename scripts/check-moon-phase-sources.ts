/**
 * check-moon-phase-sources.ts — compare les TROIS sources d'angle de phase utilisées par l'interface :
 *   1. Astronomy.MoonPhase(date)                 (référence : 0° = nouvelle lune, 90° = 1er quartier, 180° = pleine lune)
 *   2. calculateEphemeris(...).phaseAngle         (utilisé par activeEphem)
 *   3. getMoonAstronomicalData(...).phaseAngle    (utilisé par `moon.phaseAngle` dans MoonDetailView → MoonNasaImage)
 *
 * Si l'une diffère de la référence, ou tombe du « mauvais côté » de 180° (croissante ⇄ décroissante),
 * la photo est choisie / inclinée à l'envers : c'est exactement le symptôme d'un croissant « mal incliné ».
 *
 * Usage (racine du projet) :  npx tsx scripts/check-moon-phase-sources.ts
 */
import * as Astronomy from 'astronomy-engine';
import { calculateEphemeris } from '../src/lib/ephemeris';
import { getMoonAstronomicalData } from '../src/lib/astronomyMetrics';

const diff = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
const PLACES = [
  { name: 'Dakar', lat: 14.6937, lon: -17.4441 },
  { name: 'La Mecque', lat: 21.4225, lon: 39.8262 },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
];
const DATES = [
  '2026-10-12T19:00:00Z', '2026-10-06T05:30:00Z', '2026-10-18T18:00:00Z',
  '2026-10-26T01:00:00Z', '2026-03-19T18:30:00Z', '2026-06-28T20:00:00Z', new Date().toISOString(),
].map((s) => new Date(s));

let bad = 0;
console.log('lieu        date (UTC)        MoonPhase   ephemeris   astronomyMetrics   verdict');
for (const p of PLACES) {
  for (const d of DATES) {
    const ref = Astronomy.MoonPhase(d);
    const eph = calculateEphemeris(p.lat, p.lon, d, undefined, 0).phaseAngle;
    let met = NaN;
    try {
      met = Number((getMoonAstronomicalData(p.lat, p.lon, d, 0) as any).phaseAngle);
    } catch (e) {
      console.log('getMoonAstronomicalData a échoué :', (e as Error).message);
    }
    const problems: string[] = [];
    if (diff(eph, ref) > 0.5 || (eph < 180) !== (ref < 180)) problems.push('ephemeris');
    if (!Number.isFinite(met) || diff(met, ref) > 0.5 || (met < 180) !== (ref < 180)) problems.push('astronomyMetrics');
    if (problems.length) bad++;
    console.log(
      `${p.name.padEnd(11)} ${d.toISOString().slice(0, 16)}  ${ref.toFixed(1).padStart(8)}°  ${eph.toFixed(1).padStart(8)}°  ${met.toFixed(1).padStart(14)}°   ${problems.length ? '⚠ ' + problems.join(', ') : 'OK'}`
    );
  }
}
console.log(bad ? `\n${bad} cas incohérents : la source signalée n'utilise pas la convention MoonPhase (0° = nouvelle lune).` : '\nLes trois sources sont cohérentes.');
process.exit(bad ? 1 : 0);
