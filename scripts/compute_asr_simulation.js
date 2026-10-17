const fs = require('fs');
const Astronomy = require('astronomy-engine');

const cities = [
  { name: 'La Mecque', country: 'Arabie Saoudite', lat: 21.4225, lon: 39.8262, tz: 3 },
  { name: 'Médine', country: 'Arabie Saoudite', lat: 24.4686, lon: 39.6142, tz: 3 },
  { name: 'Dakar', country: 'Sénégal', lat: 14.7167, lon: -17.4677, tz: 0 },
  { name: 'Le Caire', country: 'Égypte', lat: 30.0444, lon: 31.2357, tz: 3 },
  { name: 'Casablanca', country: 'Maroc', lat: 33.5731, lon: -7.5898, tz: 1 },
  { name: 'Istanbul', country: 'Turquie', lat: 41.0082, lon: 28.9784, tz: 3 },
  { name: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522, tz: 2 },
  { name: 'Londres', country: 'Royaume-Uni', lat: 51.5074, lon: -0.1278, tz: 1 },
  { name: 'New York', country: 'États-Unis', lat: 40.7128, lon: -74.0060, tz: -4 },
  { name: 'Jakarta', country: 'Indonésie', lat: -6.2088, lon: 106.8456, tz: 7 }
];

const seasons = [
  { id: 'autumn', label: 'Automne (17 Octobre)', date: '2026-10-17T00:00:00Z' },
  { id: 'summer', label: 'Solstice d’Été (21 Juin / Période Ta’āmud)', date: '2026-06-21T00:00:00Z' },
  { id: 'winter', label: 'Solstice d’Hiver (21 Décembre)', date: '2026-12-21T00:00:00Z' }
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

const reportData = [];

for (const season of seasons) {
  const seasonData = { id: season.id, label: season.label, rows: [] };
  const baseDate = new Date(season.date);

  for (const c of cities) {
    const obs = new Astronomy.Observer(c.lat, c.lon, 50);
    const transit = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, baseDate);
    const eq = Astronomy.Equator(Astronomy.Body.Sun, transit.time.date, obs, true, true);
    const horNoon = Astronomy.Horizon(transit.time.date, obs, eq.ra, eq.dec, 'normal');
    const hNoon = horNoon.altitude;
    const shadowNoon = 1 / Math.tan(hNoon * Math.PI / 180);

    // Sunset
    const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, transit.time.date, 1);
    const sunsetStr = sunset ? formatTime(sunset.date, c.tz) : '--:--';

    // Ratios
    const targetAltShafi = Math.atan(1 / (shadowNoon + 1.0)) * 180 / Math.PI;
    const targetAltNew14 = Math.atan(1 / (shadowNoon + 1.404)) * 180 / Math.PI;
    const targetAltMed15 = Math.atan(1 / (shadowNoon + 1.50)) * 180 / Math.PI;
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
      return formatTime(new Date((t0 + t1) / 2), c.tz);
    };

    seasonData.rows.push({
      city: c.name,
      country: c.country,
      hNoon: hNoon.toFixed(1) + '°',
      sNoon: shadowNoon.toFixed(2) + ' m',
      noonTime: formatTime(transit.time.date, c.tz),
      shafiTime: findTimeForAlt(targetAltShafi),
      newRule14Time: findTimeForAlt(targetAltNew14),
      median15Time: findTimeForAlt(targetAltMed15),
      hanafiTime: findTimeForAlt(targetAltHanafi),
      sunsetTime: sunsetStr
    });
  }

  reportData.push(seasonData);
}

fs.writeFileSync('scripts/asr_simulation_data.json', JSON.stringify(reportData, null, 2), 'utf-8');
console.log('Données astronomiques calculées et enregistrées avec succès dans scripts/asr_simulation_data.json');
