const Astronomy = require('astronomy-engine');
const kaabaObserver = new Astronomy.Observer(21.422487, 39.826206, 304);

for (let y = 2024; y <= 2035; y++) {
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  
  // May (monthIndex 4)
  let bestMay = { d: 0, time: '', alt: 0, diff: 999 };
  for (let d = 26; d <= 29; d++) {
    const dayStart = new Date(Date.UTC(y, 4, d, 0, 0, 0));
    const tr = Astronomy.SearchHourAngle(Astronomy.Body.Sun, kaabaObserver, 0.0, dayStart, +1);
    const diff = Math.abs(tr.hor.altitude - 90);
    if (diff < bestMay.diff) {
      const astDate = new Date(tr.time.date.getTime() + 3 * 3600 * 1000);
      const h = String(astDate.getUTCHours()).padStart(2, '0');
      const m = String(astDate.getUTCMinutes()).padStart(2, '0');
      const s = String(astDate.getUTCSeconds()).padStart(2, '0');
      bestMay = { d, time: `${h}:${m}:${s}`, alt: tr.hor.altitude, diff };
    }
  }

  // July (monthIndex 6)
  let bestJul = { d: 0, time: '', alt: 0, diff: 999 };
  for (let d = 14; d <= 17; d++) {
    const dayStart = new Date(Date.UTC(y, 6, d, 0, 0, 0));
    const tr = Astronomy.SearchHourAngle(Astronomy.Body.Sun, kaabaObserver, 0.0, dayStart, +1);
    const diff = Math.abs(tr.hor.altitude - 90);
    if (diff < bestJul.diff) {
      const astDate = new Date(tr.time.date.getTime() + 3 * 3600 * 1000);
      const h = String(astDate.getUTCHours()).padStart(2, '0');
      const m = String(astDate.getUTCMinutes()).padStart(2, '0');
      const s = String(astDate.getUTCSeconds()).padStart(2, '0');
      bestJul = { d, time: `${h}:${m}:${s}`, alt: tr.hor.altitude, diff };
    }
  }

  console.log(`{ year: ${y}, isLeap: ${isLeap}, mayDay: ${bestMay.d}, mayTime: '${bestMay.time}', mayAlt: ${bestMay.alt.toFixed(2)}, julyDay: ${bestJul.d}, julyTime: '${bestJul.time}', julyAlt: ${bestJul.alt.toFixed(2)} },`);
}
