import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
import {
  computeCelestialSphere,
  computeTwilightEvent,
  formatDMS,
  horizonOf,
} from '../../src/lib/celestialSphereService';
import { KAABA_COORDINATES } from '../../src/lib/compass/qiblaMath';

const DAKAR = { lat: 14.6937, lon: -17.4441 };
const obsDakar = new Astronomy.Observer(DAKAR.lat, DAKAR.lon, 0);
const T0 = new Date('2026-11-03T12:00:00Z');

describe('horizonOf', () => {
  // Balayage de l'angle horaire à déclinaison fixe : l'astre traverse l'horizon.
  const sweep = (dec: number) => {
    const out: Array<ReturnType<typeof horizonOf>> = [];
    for (let ra = 0; ra < 24; ra += 0.001) out.push(horizonOf(T0, obsDakar, ra, dec));
    return out;
  };

  it('est continue : aucun saut de hauteur entre deux pas de 0,015° (ancien saut ≈ 0,6° à −1°)', () => {
    for (const dec of [-20, 0, 20]) {
      const s = sweep(dec);
      for (let i = 1; i < s.length; i++) {
        // le pas en RA fait varier la hauteur géométrique de 0,015° au plus
        assert.ok(Math.abs(s[i].altitude - s[i - 1].altitude) < 0.05);
      }
    }
  });

  it('la hauteur apparente est toujours ≥ géométrique et ne dépasse pas la réfraction horizontale', () => {
    for (const p of sweep(0)) {
      assert.ok(p.altitude >= p.geomAlt - 1e-9);
      assert.ok(p.altitude - p.geomAlt < 0.7);
    }
  });

  it('sous −2° géométriques, aucune réfraction n\'est ajoutée', () => {
    const deep = sweep(0).filter((p) => p.geomAlt <= -2);
    assert.ok(deep.length > 0);
    for (const p of deep) assert.equal(p.altitude, p.geomAlt);
  });

  it('au-dessus de −0,5°, la réfraction est complète (≈ 0,5° à l\'horizon)', () => {
    const near = sweep(0).filter((p) => p.geomAlt >= -0.5 && p.geomAlt <= 0.1);
    assert.ok(near.length > 0);
    for (const p of near) assert.ok(p.altitude - p.geomAlt > 0.35);
  });
});

describe('formatDMS', () => {
  it('arrondit à la seconde avant découpage (pas de 60")', () => {
    const r = formatDMS(10.99999, false);
    assert.equal(r.formatted, `011°00'00"`);
    assert.deepEqual([r.deg, r.min, r.sec], [11, 0, 0]);
  });

  it('ne produit jamais « -00°00\'00" »', () => {
    assert.equal(formatDMS(-0.0001, true).formatted, `+00°00'00"`);
    assert.equal(formatDMS(0, true).formatted, `+00°00'00"`);
  });

  it('altitude négative, altitude positive et azimut', () => {
    assert.equal(formatDMS(-5.5, true).formatted, `-05°30'00"`);
    assert.equal(formatDMS(12.25, true).formatted, `+12°15'00"`);
    assert.equal(formatDMS(5.5, false).formatted, `005°30'00"`);
    assert.equal(formatDMS(359.9999, false).formatted, `360°00'00"`);
  });
});

describe('computeCelestialSphere', () => {
  it('mode Kaaba : positions finies (altitude de l\'observateur définie)', () => {
    const p = computeCelestialSphere(KAABA_COORDINATES.latitude, KAABA_COORDINATES.longitude, T0, 'fr');
    for (const v of [p.sun.altitude, p.sun.azimuth, p.moon.altitude, p.lstHours]) {
      assert.ok(Number.isFinite(v));
    }
    assert.ok(p.timeStr.includes('UTC+3'));
  });

  it('l\'heure n\'affiche jamais « 24: » à minuit (en-US)', () => {
    const p = computeCelestialSphere(DAKAR.lat, DAKAR.lon, new Date('2026-11-03T00:05:07Z'), 'en', 'UTC');
    assert.ok(p.timeStr.startsWith('00:05:07'));
  });

  it('les étoiles sont en coordonnées de la date (précession appliquée)', () => {
    // Sirius : J2000 ra 6,7525 h, dec −16,7161°. Sans précession, l'écart avec la position de la date serait nul.
    const p = computeCelestialSphere(DAKAR.lat, DAKAR.lon, T0, 'fr');
    const sirius = p.stars.find((s) => s.key === 'sirius');
    assert.ok(sirius, 'BRIGHT_STARS must contain the Sirius entry with key "sirius"');
    const j2000 = Astronomy.Horizon(T0, obsDakar, 6.7525, -16.7161, undefined);
    const delta = Math.hypot(
      sirius.altitude - j2000.altitude,
      (sirius.azimuth - j2000.azimuth) * Math.cos((j2000.altitude * Math.PI) / 180)
    );
    assert.ok(delta > 0.2); // ≈ 0,37° en 2026
    assert.ok(delta < 0.6);
  });
});

describe('computeTwilightEvent', () => {
  it('Dakar en plein jour : décompte avant le coucher et plage lever — coucher plausible', () => {
    const r = computeTwilightEvent(DAKAR.lat, DAKAR.lon, T0, 'fr', 'Africa/Dakar');
    assert.match(r.nextEventLabel, /^Coucher du soleil dans /);
    const m = r.nextEventTimeRange.match(/^(\d{2}):(\d{2}) — (\d{2}):(\d{2})$/);
    assert.ok(m);
    const sunrise = Number(m![1]) * 60 + Number(m![2]);
    const sunset = Number(m![3]) * 60 + Number(m![4]);
    assert.ok(sunrise > 6.5 * 60);
    assert.ok(sunrise < 8.5 * 60);
    assert.ok(sunset > 17.75 * 60);
    assert.ok(sunset < 19.75 * 60);
  });

  it('Kaaba : ne retombe pas sur « Ciel dégagé » (observateur valide)', () => {
    const r = computeTwilightEvent(KAABA_COORDINATES.latitude, KAABA_COORDINATES.longitude, T0, 'fr');
    assert.notEqual(r.nextEventLabel, 'Ciel dégagé');
    assert.match(r.nextEventTimeRange, /\d{2}:\d{2}/);
  });

  it('le décompte ne montre jamais « 0 min » juste avant le coucher', () => {
    const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obsDakar, -1, T0, 1)!.date;
    const almost = new Date(sunset.getTime() - 20 * 1000); // 20 s avant
    const r = computeTwilightEvent(DAKAR.lat, DAKAR.lon, almost, 'fr', 'Africa/Dakar');
    assert.equal(r.nextEventLabel, 'Coucher du soleil dans 1 min');
  });

  it('nuit complète : plage « coucher astronomique — aube astronomique » sans « --:-- »', () => {
    const night = new Date('2026-11-03T23:30:00Z');
    const r = computeTwilightEvent(DAKAR.lat, DAKAR.lon, night, 'fr', 'Africa/Dakar');
    assert.equal(r.nextEventLabel, 'Nuit astronomique complète');
    assert.match(r.nextEventTimeRange, /^\d{2}:\d{2} — \d{2}:\d{2}$/);
    assert.ok(!r.nextEventTimeRange.includes('--:--'));
  });
});
