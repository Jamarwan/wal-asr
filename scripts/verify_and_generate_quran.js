const fs = require('fs');
const path = require('path');

const surahsDir = 'c:/Users/AI_SSE/Downloads/Mihrab-main/Mihrab-main/assets/quran/surahs';
const frPath = 'c:/Users/AI_SSE/Downloads/Mihrab-main/Mihrab-main/assets/quran/translations/fr.hamidullah.json';
const targetDir = 'c:/Users/AI_SSE/wal-asr/assets/quran/surahs';

console.log('Reading fr.hamidullah.json...');
const frData = JSON.parse(fs.readFileSync(frPath, 'utf8'));

let totalAyahs = 0;
let errors = [];

// Ensure target dir exists
fs.mkdirSync(targetDir, { recursive: true });

for (let i = 1; i <= 114; i++) {
  const pad = String(i).padStart(3, '0');
  const surahFile = path.join(surahsDir, pad + '.json');
  if (!fs.existsSync(surahFile)) {
    errors.push('Missing surah file: ' + pad);
    continue;
  }
  const surahData = JSON.parse(fs.readFileSync(surahFile, 'utf8'));
  const frSurah = frData[String(i)];
  if (!frSurah) {
    errors.push('Missing French translation for surah: ' + i);
    continue;
  }
  
  const arCount = surahData.arabic.length;
  const frCount = Object.keys(frSurah).length;
  const enCount = surahData.translation ? surahData.translation.length : 0;
  
  if (arCount !== frCount) {
    errors.push('Mismatch in surah ' + i + ': arabic=' + arCount + ', french=' + frCount);
  }
  if (enCount !== arCount) {
    errors.push('Mismatch in surah ' + i + ': arabic=' + arCount + ', english=' + enCount);
  }
  
  // Build French translation array in strict 1..N order
  const frTranslationArray = [];
  for (let a = 1; a <= arCount; a++) {
    const verseText = frSurah[String(a)];
    if (!verseText) {
      errors.push('Missing French ayah ' + i + ':' + a);
    }
    frTranslationArray.push(verseText || '');
  }

  // Preserve English translation as translationEn
  const enTranslationArray = surahData.translation || [];

  // Construct target surah JSON
  // Arabic text is preserved 100% UNTOUCHED
  const targetSurahObj = {
    number: i,
    arabic: surahData.arabic,
    translation: frTranslationArray,      // Default: French Hamidullah
    translationEn: enTranslationArray,    // Option 2: English Sahih International
  };

  const targetFile = path.join(targetDir, pad + '.json');
  fs.writeFileSync(targetFile, JSON.stringify(targetSurahObj), 'utf8');

  totalAyahs += arCount;
}

console.log('Total Ayahs verified and written:', totalAyahs);
console.log('Total errors:', errors.length);
if (errors.length > 0) {
  console.log('Errors:', errors);
} else {
  console.log('SUCCESS: All 114 surahs generated with 100% integrity!');
}
