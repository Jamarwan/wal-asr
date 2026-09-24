const fs = require('fs');
const path = require('path');

const quranDir = 'c:/Users/AI_SSE/wal-asr/src/quran';
fs.mkdirSync(quranDir, { recursive: true });

// 1. Generate surahLoaders.ts
let loadersContent = '// Static loader map for all 114 Surahs\n';
loadersContent += 'export const SURAH_LOADERS: Record<number, () => any> = {\n';
for (let i = 1; i <= 114; i++) {
  const pad = String(i).padStart(3, '0');
  loadersContent += '  ' + i + ": () => require('../../assets/quran/surahs/" + pad + ".json'),\n";
}
loadersContent += '};\n';

fs.writeFileSync(path.join(quranDir, 'surahLoaders.ts'), loadersContent, 'utf8');
console.log('Generated surahLoaders.ts');

// 2. Generate surahsCatalog.ts with comprehensive metadata (French, English, Arabic, Transliteration, Ayah count, Revelation place, Juz)
const frenchNames = [
  "L'Ouverture", "La Vache", "La Famille d'Imran", "Les Femmes", "La Table servie",
  "Les Bestiaux", "Les Murailles", "Le Butin", "Le Repentir", "Jonas",
  "Houd", "Joseph", "Le Tonnerre", "Abraham", "Al-Hijr",
  "Les Abeilles", "Le Voyage nocturne", "La Caverne", "Marie", "Ta-Ha",
  "Les Prophètes", "Le Pèlerinage", "Les Croyants", "La Lumière", "Le Discernement",
  "Les Poètes", "Les Fourmis", "Le Récit", "L'Araignée", "Les Romains",
  "Luqman", "La Prosternation", "Les Coalisés", "Saba", "Le Créateur",
  "Ya-Sin", "Les Rangées", "Sad", "Les Groupes", "Le Pardonneur",
  "Les Versets détaillés", "La Consultation", "L'Ornement", "La Fumée", "L'Agenouillée",
  "Al-Ahqaf", "Muhammad", "La Victoire éclatante", "Les Appartements", "Qaf",
  "Qui éparpillent", "Le Mont", "L'Étoile", "La Lune", "Le Tout Miséricordieux",
  "L'Événement", "Le Fer", "La Discussion", "L'Exode", "L'Éprouvée",
  "Le Rang", "Le Vendredi", "Les Hypocrites", "La Grande Perte", "Le Divorce",
  "L'Interdiction", "La Royauté", "La Plume", "L'Inévitable", "Les Voies d'ascension",
  "Noé", "Les Djinns", "L'Enveloppé", "Le Revêtu d'un manteau", "La Résurrection",
  "L'Homme", "Les Envoyés", "La Nouvelle", "Les Anges qui arrachent", "Il s'est renfrogné",
  "L'Obscurcissement", "La Rupture", "Les Fraudeurs", "La Déchirure", "Les Constellations",
  "L'Astre nocturne", "Le Très-Haut", "L'Enveloppante", "L'Aube", "La Cité",
  "Le Soleil", "La Nuit", "Le Jour montant", "L'Ouverture", "Le Figuier",
  "L'Adhérence", "La Destinée", "La Preuve", "La Secousse", "Les Coursiers",
  "Le Fracas", "La Course aux richesses", "Le Temps", "Les Calomniateurs", "L'Éléphant",
  "Quraïsh", "L'Ustensile", "L'Abondance", "Les Infidèles", "Les Secours",
  "Les Fibres", "Le Monothéisme pur", "L'Aube naissante", "Les Hommes"
];

// Read SURAHS from Mihrab
const mihrabQuranPath = 'c:/Users/AI_SSE/Downloads/Mihrab-main/Mihrab-main/src/quran/quran.ts';
const mihrabQuran = fs.readFileSync(mihrabQuranPath, 'utf8');

// Parse SURAHS array from Mihrab
const surahsMatch = mihrabQuran.match(/export const SURAHS: ReadonlyArray<SurahIndex> = \[([\s\S]*?)\] as const;/);
if (!surahsMatch) {
  throw new Error('Failed to find SURAHS in Mihrab quran.ts');
}

const rawSurahsStr = surahsMatch[1];
// Parse each item
const surahRegex = /\{\s*number:\s*(\d+),\s*romanized:\s*'([^']+)',\s*arabic:\s*'([^']+)',\s*english:\s*'([^']+)',\s*ayahCount:\s*(\d+),\s*type:\s*'([^']+)',\s*juz:\s*(\d+)\s*\}/g;

let items = [];
let match;
while ((match = surahRegex.exec(rawSurahsStr)) !== null) {
  const num = parseInt(match[1], 10);
  items.push({
    number: num,
    romanized: match[2],
    arabic: match[3],
    english: match[4],
    french: frenchNames[num - 1] || match[4],
    ayahCount: parseInt(match[5], 10),
    type: match[6],
    juz: parseInt(match[7], 10),
  });
}

if (items.length !== 114) {
  throw new Error('Parsed ' + items.length + ' surahs, expected 114');
}

let catalogContent = `export interface SurahMeta {
  number: number;
  romanized: string;
  arabic: string;
  english: string;
  french: string;
  ayahCount: number;
  type: 'meccan' | 'medinan';
  juz: number;
}

export const SURAHS_CATALOG: readonly SurahMeta[] = ${JSON.stringify(items, null, 2)} as const;

export function getSurahMeta(number: number): SurahMeta | undefined {
  return SURAHS_CATALOG.find(s => s.number === number);
}
`;

fs.writeFileSync(path.join(quranDir, 'surahsCatalog.ts'), catalogContent, 'utf8');
console.log('Generated surahsCatalog.ts with 114 surahs');
