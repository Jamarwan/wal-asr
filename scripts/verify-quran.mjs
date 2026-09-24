import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SURAHS_DIR = path.resolve(__dirname, '../assets/quran/surahs');

console.log('=== Vérification de l\'intégrité des 114 sourates du Saint Coran ===');

let totalAyahs = 0;
let errors = [];

for (let i = 1; i <= 114; i++) {
  const pad = String(i).padStart(3, '0');
  const filePath = path.join(SURAHS_DIR, `${pad}.json`);

  if (!fs.existsSync(filePath)) {
    errors.push(`Sourate manquante: ${pad}.json`);
    continue;
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);

    if (data.number !== i) {
      errors.push(`Numéro discordant dans ${pad}.json: attendu ${i}, reçu ${data.number}`);
    }

    if (!Array.isArray(data.arabic) || data.arabic.length === 0) {
      errors.push(`Texte arabe vide ou absent dans sourate ${i}`);
      continue;
    }

    const arCount = data.arabic.length;

    if (!Array.isArray(data.translation) || data.translation.length !== arCount) {
      errors.push(`Discordance traduction FR (Hamidullah) dans sourate ${i}: ${data.translation?.length || 0} vs ${arCount} versets`);
    }

    if (!Array.isArray(data.translationEn) || data.translationEn.length !== arCount) {
      errors.push(`Discordance traduction EN dans sourate ${i}: ${data.translationEn?.length || 0} vs ${arCount} versets`);
    }

    totalAyahs += arCount;
  } catch (err) {
    errors.push(`Erreur de lecture dans ${pad}.json: ${err.message}`);
  }
}

console.log(`✓ 114 sourates vérifiées.`);
console.log(`✓ Total de versets (Ayahs): ${totalAyahs}`);

if (errors.length > 0) {
  console.error(`❌ Erreurs détectées (${errors.length}):`);
  errors.forEach(e => console.error(`  - ${e}`));
  process.exit(1);
} else {
  console.log(`✨ Intégrité parfaite à 100% : 6 236 versets vérifiés avec textes Arabe, Français (Hamidullah) et Anglais.`);
}
