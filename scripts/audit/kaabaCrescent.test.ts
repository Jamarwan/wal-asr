import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCrescentVisibility,
  calculateKaabaCrescentVisibility,
  generateCrescentReportText,
  assessKaabaWeather,
  KAABA_WEATHER_MAX_AGE_MS,
} from '../../src/lib/crescentVisibility';
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION } from '../../src/lib/compass/qiblaMath';

const DATE = new Date(Date.UTC(2026, 2, 18, 12, 0, 0));

const reportBase = (result: ReturnType<typeof calculateKaabaCrescentVisibility>, lang: string, extra = {}) => ({
  locationName: 'Ste Kaaba',
  lat: 48.85,
  lon: 2.35,
  elevationM: 35,
  timezoneLabel: 'UTC+1',
  date: DATE,
  hijriDay: 29,
  hijriMonthName: 'Ramadan',
  hijriYear: 1447,
  result,
  lang,
  ...extra,
});

test('Kaaba visibility uses unified coordinates and 277 m elevation', () => {
  const r = calculateKaabaCrescentVisibility(DATE, 'fr');
  assert.equal(r.observerLat, KAABA_LAT);
  assert.equal(r.observerLon, KAABA_LNG);
  assert.equal(r.observerElevationM, 277);
  assert.equal(KAABA_ELEVATION, 277);
});

test('Kaaba result equals generic call with Kaaba site (reproducible)', () => {
  const a = calculateKaabaCrescentVisibility(DATE, 'en');
  const b = calculateCrescentVisibility(KAABA_LAT, KAABA_LNG, DATE, 'en', undefined, KAABA_ELEVATION);
  assert.equal(a.rawAltitude, b.rawAltitude);
  assert.equal(a.sunsetDate.getTime(), b.sunsetDate.getTime());
});

test('local mode default elevation unchanged (10 m)', () => {
  const r = calculateCrescentVisibility(14.69, -17.44, DATE, 'fr');
  assert.equal(r.observerElevationM, 10);
});

test('no Makkah weather -> no atmospheric adjustment', () => {
  const r = calculateKaabaCrescentVisibility(DATE, 'fr');
  assert.equal(r.atmosphereApplied, false);
  assert.equal(r.atmosphericExtinctionNote, undefined);
});

test('Makkah weather provided -> flagged as applied', () => {
  const r = calculateKaabaCrescentVisibility(DATE, 'fr', { aod550: 0.2, dustUgM3: 10, visibilityM: 20000 });
  assert.equal(r.atmosphereApplied, true);
});

for (const lang of ['fr', 'en', 'ar']) {
  test(`Kaaba report [${lang}] forces Kaaba-only data and provenance`, () => {
    const r = calculateKaabaCrescentVisibility(DATE, lang);
    const txt = generateCrescentReportText(reportBase(r, lang, { mode: 'kaaba', weatherSource: 'none' }));
    assert.ok(txt.includes('277'), 'elevation 277');
    assert.ok(txt.includes('21.4225241'), 'Kaaba lat in provenance');
    assert.ok(!txt.includes('48°'), 'no local latitude leaked');
    assert.ok(!/(35m|35 m|م)/.test(txt.replace(/277/g, '')) || !txt.includes('35m'), 'no local elevation');
    assert.ok(txt.includes(DATE.toISOString()), 'computation instant');
    assert.ok(txt.includes('UTC+3'), 'Kaaba timezone');
  });
}

test('Kaaba report does not overclaim and marks weather unavailable', () => {
  const r = calculateKaabaCrescentVisibility(DATE, 'fr');
  const txt = generateCrescentReportText(reportBase(r, 'fr', { mode: 'kaaba', weatherSource: 'none' }));
  assert.ok(txt.includes('indisponible'));
  assert.ok(!/absolue/i.test(txt));
  assert.ok(txt.includes('non une observation confirmée'));
});

test('Kaaba report with Makkah weather states it was applied', () => {
  const r = calculateKaabaCrescentVisibility(DATE, 'en', { aod550: 0.1, visibilityM: 20000, dustUgM3: 5 });
  const txt = generateCrescentReportText(reportBase(r, 'en', { mode: 'kaaba', weatherSource: 'makkah' }));
  assert.ok(txt.includes('Makkah weather applied'));
});

test('Known date: eve of 1 Ramadan 1445 (9 Mar 2024) - conjunction after sunset at Makkah', () => {
  const r = calculateKaabaCrescentVisibility(new Date('2024-03-09T15:00:00Z'), 'en');
  assert.equal(r.criterionKey, 'not_new_crescent');
  assert.equal(r.isVisible, false);
  assert.ok(r.ageHours < 0);
  assert.equal(r.odehV, null);
});

test('Known date: 10 Mar 2024 - elongation below Danjon limit, not visible', () => {
  const r = calculateKaabaCrescentVisibility(new Date('2024-03-10T15:00:00Z'), 'en');
  assert.equal(r.danjonPassed, false);
  assert.equal(r.isVisible, false);
  assert.ok(r.rawElongation < 7);
});

test('Known date: 9 Apr 2024 (eve of Eid 1445) - Odeh zone A, visible', () => {
  const r = calculateKaabaCrescentVisibility(new Date('2024-04-09T15:00:00Z'), 'en');
  assert.equal(r.odehZone, 'A');
  assert.equal(r.isVisible, true);
  assert.ok(r.odehV !== null && r.odehV >= 5.65);
  assert.ok(r.ageHours > 20 && r.ageHours < 23);
  // Coucher du Soleil à La Mecque ≈ 18:38 AST (15:38 UTC)
  assert.equal(r.sunsetDate.getUTCHours(), 15);
});

test('Weather assessment: fresh real weather is applied with its age', () => {
  const now = 1_000_000_000_000;
  const a = assessKaabaWeather({ fetchedAt: now - 10 * 60000, aerosolOpticalDepth: 0.2, dustUgM3: 5, visibilityM: 20000 }, now);
  assert.equal(a.status, 'fresh');
  assert.equal(a.ageMinutes, 10);
  assert.equal(a.atmosphere?.aod550, 0.2);
});

test('Weather assessment: older than 2 h is stale and not applied', () => {
  const now = 1_000_000_000_000;
  const a = assessKaabaWeather({ fetchedAt: now - KAABA_WEATHER_MAX_AGE_MS - 60000, aerosolOpticalDepth: 0.9 }, now);
  assert.equal(a.status, 'stale');
  assert.equal(a.atmosphere, undefined);
});

test('Weather assessment: missing, simulated or undated weather is unavailable', () => {
  assert.equal(assessKaabaWeather(null).status, 'unavailable');
  assert.equal(assessKaabaWeather({ isSimulated: true, fetchedAt: Date.now() }).status, 'unavailable');
  assert.equal(assessKaabaWeather({ aerosolOpticalDepth: 0.1 }).status, 'unavailable');
});

test('Report mentions stale Makkah weather and that nothing was applied', () => {
  const r = calculateKaabaCrescentVisibility(DATE, 'en');
  const txt = generateCrescentReportText(reportBase(r, 'en', { mode: 'kaaba', weatherSource: 'stale' }));
  assert.ok(txt.includes('too old'));
  assert.ok(!txt.includes('Makkah weather applied'));
});

test('Local report is unchanged (no provenance block, original coordinates)', () => {
  const r = calculateCrescentVisibility(48.85, 2.35, DATE, 'fr');
  const txt = generateCrescentReportText(reportBase(r, 'fr', { locationName: 'Paris' }));
  assert.ok(txt.includes('Alt. 35m'));
  assert.ok(!txt.includes('PROVENANCE'));
});
