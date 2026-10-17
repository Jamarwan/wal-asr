const fs = require('fs');
const Astronomy = require('astronomy-engine');

const cities = [
  { name: 'La Mecque', country: 'Arabie Saoudite', lat: 21.4225, lon: 39.8262, tz: 3 },
  { name: 'Riyad', country: 'Arabie Saoudite', lat: 24.7136, lon: 46.6753, tz: 3 },
  { name: 'Le Caire', country: 'Égypte', lat: 30.0444, lon: 31.2357, tz: 3 },
  { name: 'Istanbul', country: 'Turquie', lat: 41.0082, lon: 28.9784, tz: 3 },
  { name: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522, tzSummer: 2, tzWinter: 1 },
  { name: 'Dakar', country: 'Sénégal', lat: 14.7167, lon: -17.4677, tz: 0 },
  { name: 'Tokyo', country: 'Japon', lat: 35.6762, lon: 139.6503, tz: 9 }
];

const periods = [
  { id: 'taamud', label: '28 Mai (Instant du Ta’āmud ash-Shams)', date: '2026-05-28T00:00:00Z', isSummerTime: true },
  { id: 'current', label: 'Aujourd’hui (17 Octobre)', date: '2026-10-17T00:00:00Z', isSummerTime: true },
  { id: 'winter', label: 'Solstice d’Hiver (21 Décembre)', date: '2026-12-21T00:00:00Z', isSummerTime: false }
];

function formatTime(date, tz) {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  let localHours = (utcHours + tz + 24) % 24;
  let hh = Math.floor(localHours);
  let mm = Math.round((localHours - hh) * 60);
  if (mm === 60) {
    mm = 0;
    hh = (hh + 1) % 24;
  }
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function getMinutesDiff(t1Str, t2Str) {
  const [h1, m1] = t1Str.split(':').map(Number);
  const [h2, m2] = t2Str.split(':').map(Number);
  return (h2 * 60 + m2) - (h1 * 60 + m1);
}

const reportData = [];

for (const period of periods) {
  const periodData = { id: period.id, label: period.label, rows: [] };
  const baseDate = new Date(period.date);

  for (const c of cities) {
    const tz = c.tz !== undefined ? c.tz : (period.isSummerTime ? c.tzSummer : c.tzWinter);
    const obs = new Astronomy.Observer(c.lat, c.lon, 50);
    const transit = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, baseDate);
    const eq = Astronomy.Equator(Astronomy.Body.Sun, transit.time.date, obs, true, true);
    const horNoon = Astronomy.Horizon(transit.time.date, obs, eq.ra, eq.dec, 'normal');
    const hNoon = horNoon.altitude;
    const shadowNoon = 1 / Math.tan(hNoon * Math.PI / 180);

    // Sunset
    const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, transit.time.date, 1);
    const sunsetStr = sunset ? formatTime(sunset.date, tz) : '--:--';

    // Ratios d'ombre
    const targetAltShafi = Math.atan(1 / (shadowNoon + 1.0)) * 180 / Math.PI;
    const targetAltNew14 = Math.atan(1 / (shadowNoon + 1.404)) * 180 / Math.PI;
    const targetAltHanafi = Math.atan(1 / (shadowNoon + 2.0)) * 180 / Math.PI;

    const findTimeForAlt = (targetAlt) => {
      let t0 = transit.time.date.getTime();
      let t1 = sunset ? sunset.date.getTime() : t0 + 6 * 3600 * 1000;
      for (let step = 0; step < 22; step++) {
        let tm = (t0 + t1) / 2;
        let d = new Date(tm);
        let eq_m = Astronomy.Equator(Astronomy.Body.Sun, d, obs, true, true);
        let hor_m = Astronomy.Horizon(d, obs, eq_m.ra, eq_m.dec, 'normal');
        if (hor_m.altitude > targetAlt) {
          t0 = tm;
        } else {
          t1 = tm;
        }
      }
      return formatTime(new Date((t0 + t1) / 2), tz);
    };

    const noonStr = formatTime(transit.time.date, tz);
    const shafiStr = findTimeForAlt(targetAltShafi);
    const newRuleStr = findTimeForAlt(targetAltNew14);
    const hanafiStr = findTimeForAlt(targetAltHanafi);
    const diffNewShafi = getMinutesDiff(shafiStr, newRuleStr);
    const diffHanafiShafi = getMinutesDiff(shafiStr, hanafiStr);

    periodData.rows.push({
      city: c.name,
      country: c.country,
      hNoon: hNoon.toFixed(1) + '°',
      sNoon: shadowNoon.toFixed(2) + ' m',
      noonTime: noonStr,
      shafiTime: shafiStr,
      newRuleTime: newRuleStr,
      diffNewMinutes: (diffNewShafi >= 0 ? '+' : '') + diffNewShafi + ' min',
      hanafiTime: hanafiStr,
      diffHanafiMinutes: (diffHanafiShafi >= 0 ? '+' : '') + diffHanafiShafi + ' min',
      sunsetTime: sunsetStr
    });
  }

  reportData.push(periodData);
}

fs.writeFileSync('scripts/asr_7cities_data.json', JSON.stringify(reportData, null, 2), 'utf-8');
console.log('Données astronomiques calculées pour les 7 villes de référence !');
