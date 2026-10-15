/**
 * check-moon-orientation.ts — vérifie l'orientation du croissant dans le ciel local.
 *
 * Compare calculateMoonLimbOrientation() (formules de Meeus ch. 48 : q − η) à une méthode INDÉPENDANTE :
 * vecteurs Lune / Soleil dans le repère horizontal local (Est, Nord, Zénith), projetés sur l'écran
 * (haut = zénith, droite = azimut croissant quand on regarde la Lune).
 *
 * Usage (racine du projet) :  npx tsx scripts/check-moon-orientation.ts
 * Sortie : un tableau + code retour 1 si un écart dépasse 1°.
 */
import * as Astronomy from 'astronomy-engine';
import { calculateMoonLimbOrientation } from '../src/lib/astronomyPhysics';
import { getMoonView } from '../src/lib/moonDisplay';

const D = Math.PI / 180;
type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mod360 = (x: number) => ((x % 360) + 360) % 360;
const diff180 = (a: number, b: number) => ((a - b + 540) % 360) - 180;

function direction(body: Astronomy.Body, date: Date, obs: Astronomy.Observer) {
  const eq = Astronomy.Equator(body, date, obs, true, true);
  const hor = Astronomy.Horizon(date, obs, eq.ra, eq.dec, undefined); // hauteur géométrique, sans réfraction
  const az = hor.azimuth * D;
  const alt = hor.altitude * D;
  const v: V3 = [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)]; // (Est, Nord, Haut)
  return { v, az, alt, altDeg: hor.altitude };
}

/** Angle HORAIRE (0..360) depuis le haut de l'écran vers la direction du Soleil, vu depuis la Lune. */
function vectorRotation(date: Date, lat: number, lon: number) {
  const obs = new Astronomy.Observer(lat, lon, 0);
  const m = direction(Astronomy.Body.Moon, date, obs);
  const s = direction(Astronomy.Body.Sun, date, obs);
  const up: V3 = [-Math.sin(m.alt) * Math.sin(m.az), -Math.sin(m.alt) * Math.cos(m.az), Math.cos(m.alt)];
  const right: V3 = [Math.cos(m.az), -Math.sin(m.az), 0];
  const d = dot(s.v, m.v);
  const sp: V3 = [s.v[0] - d * m.v[0], s.v[1] - d * m.v[1], s.v[2] - d * m.v[2]];
  return { rot: mod360(Math.atan2(dot(sp, right), dot(sp, up)) / D), moonAlt: m.altDeg };
}

const PLACES = [
  { name: 'Dakar', lat: 14.6937, lon: -17.4441 },
  { name: 'La Mecque', lat: 21.4225, lon: 39.8262 },
  { name: 'Paris', lat: 48.8566, lon: 2.3522 },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
  { name: 'Reykjavik', lat: 64.1466, lon: -21.9426 },
];
const DATES = [
  '2026-10-12T19:00:00Z', '2026-10-06T05:30:00Z', '2026-10-18T18:00:00Z', '2026-10-26T01:00:00Z',
  '2026-03-19T18:30:00Z', '2026-06-28T20:00:00Z', new Date().toISOString(),
].map((s) => new Date(s));

let worst = 0;
console.log('lieu         date (UTC)        alt Lune  fraction  rotation(formules)  rotation(vecteurs)  écart   frame  rot. photo');
for (const p of PLACES) {
  for (const d of DATES) {
    const lib = calculateMoonLimbOrientation(d, p.lat, p.lon);
    const vec = vectorRotation(d, p.lat, p.lon);
    const err = Math.abs(diff180(lib.rotationDeg, vec.rot));
    worst = Math.max(worst, err);
    const view = getMoonView(d, p.lat, p.lon);
    console.log(
      `${p.name.padEnd(12)} ${d.toISOString().slice(0, 16)}  ${vec.moonAlt.toFixed(1).padStart(6)}°  ${(view.fraction * 100).toFixed(1).padStart(6)}%  ` +
      `${lib.rotationDeg.toFixed(1).padStart(14)}°  ${vec.rot.toFixed(1).padStart(17)}°  ${err.toFixed(2).padStart(5)}°  ${String(view.frameNumber).padStart(5)}  ${view.rotationDeg.toFixed(1).padStart(8)}°  ${err > 1 ? '⚠' : ''}`
    );
  }
}
console.log(`\nÉcart maximal formules ⇄ vecteurs : ${worst.toFixed(3)}°  →  ${worst <= 1 ? 'OK : la physique est juste, le défaut est dans l\'affichage' : 'ÉCART : la fonction calculateMoonLimbOrientation (ou ses entrées) est fausse'}`);
console.log('Lecture : rotation = angle HORAIRE du côté éclairé depuis le haut de l\'écran (0° = éclairé en haut, 90° = à droite, 180° = en bas, 270° = à gauche).');
process.exit(worst <= 1 ? 0 : 1);
