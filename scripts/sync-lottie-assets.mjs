import fs from 'fs';
import path from 'path';

const srcDir = path.resolve('assets/weather-lottie');
const destDir = path.resolve('android/app/src/main/assets/weather-lottie');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

const files = fs.readdirSync(srcDir);
let count = 0;
for (const file of files) {
  if (file.endsWith('.json')) {
    fs.copyFileSync(path.join(srcDir, file), path.join(destDir, file));
    count++;
  }
}
console.log(`Copied ${count} lottie JSON files to ${destDir}`);

// Remove inline ic_weather_*.xml files from res/drawable
const drawableDir = path.resolve('android/app/src/main/res/drawable');
if (fs.existsSync(drawableDir)) {
  const dFiles = fs.readdirSync(drawableDir);
  let rCount = 0;
  for (const f of dFiles) {
    if (f.startsWith('ic_weather_') && f.endsWith('.xml')) {
      fs.unlinkSync(path.join(drawableDir, f));
      rCount++;
    }
  }
  console.log(`Removed ${rCount} ic_weather_*.xml files from ${drawableDir}`);
}
