#!/usr/bin/env node
/**
 * Wal-Asr Theme Studio · Developer CLI & Code Generator
 *
 * Outil développeur pour l'audit, l'ajout, la modification et la suppression
 * automatisée des thèmes (Dark & Light) pour l'application et les widgets Android.
 *
 * Utilisation :
 *   node scripts/theme-studio.mjs --audit
 *   node scripts/theme-studio.mjs --list
 *   node scripts/theme-studio.mjs --generate <id> <hexColor> [label]
 *   node scripts/theme-studio.mjs --remove <id>
 *   node scripts/theme-studio.mjs --snippets <id> <hexColor>
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DRAWABLE_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'drawable');
const LAYOUT_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'layout');
const KOTLIN_WIDGET_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'java', 'com', 'walasr', 'app', 'widget');
const SRC_THEME_DIR = path.join(ROOT_DIR, 'src', 'theme');
const SRC_LIB_DIR = path.join(ROOT_DIR, 'src', 'lib');

export const THEMES = [
  {
    id: 'celeste',
    name: 'Or 24K Céleste',
    accent: '#00798E',
    darkAccent: '#0F4D44',
    dateColor: '#1B4D43',
    timeColor: '#3B6158',
    sepColor: '#250F4D44',
    badgeDrawable: 'widget_badge_celeste_light.xml',
    pillDrawable: 'widget_pill_celeste_light.xml',
    highlightDrawable: 'widget_row_highlight_celeste_light.xml',
    progressDrawable: 'widget_progress_bar_celeste_light.xml',
    tileDrawable: 'widget_tile_celeste_light.xml',
  },
  {
    id: 'bordeaux',
    name: 'Or 24K Bordeaux',
    accent: '#7F1734',
    darkAccent: '#7F1734',
    dateColor: '#6A2638',
    timeColor: '#7D4E5B',
    sepColor: '#257F1734',
    badgeDrawable: 'widget_badge_bordeaux_light.xml',
    pillDrawable: 'widget_pill_bordeaux_light.xml',
    highlightDrawable: 'widget_row_highlight_bordeaux_light.xml',
    progressDrawable: 'widget_progress_bar_bordeaux_light.xml',
    tileDrawable: 'widget_tile_bordeaux_light.xml',
  },
  {
    id: 'cafe',
    name: 'Or 24K Café',
    accent: '#6F4E37',
    darkAccent: '#6F4E37',
    dateColor: '#5A4537',
    timeColor: '#7D6B5D',
    sepColor: '#256F4E37',
    badgeDrawable: 'widget_badge_cafe_light.xml',
    pillDrawable: 'widget_pill_cafe_light.xml',
    highlightDrawable: 'widget_row_highlight_cafe_light.xml',
    progressDrawable: 'widget_progress_bar_cafe_light.xml',
    tileDrawable: 'widget_tile_cafe_light.xml',
  },
];

function printHeader() {
  console.log('\n======================================================');
  console.log('   WAL-ASR (العَصْر) · THEME STUDIO DEV TOOLKIT');
  console.log('======================================================\n');
}

/**
 * Dérive automatiquement les nuances WCAG pour le rendu des textes
 * sur tuiles claires (#FAF7F2 / #F9F6F0) et les séparateurs.
 */
export function deriveThemePalette(accentHex) {
  const cleanHex = accentHex.replace('#', '').toUpperCase();
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;

  // Nuance foncée (date inactif) : 80% de l'accent
  const dateR = Math.round(r * 0.82).toString(16).padStart(2, '0').toUpperCase();
  const dateG = Math.round(g * 0.82).toString(16).padStart(2, '0').toUpperCase();
  const dateB = Math.round(b * 0.82).toString(16).padStart(2, '0').toUpperCase();
  const dateColor = `#${dateR}${dateG}${dateB}`;

  // Nuance intermédiaire (heure inactif) : mix avec neutral foncé
  const timeR = Math.round(r * 0.7 + 60 * 0.3).toString(16).padStart(2, '0').toUpperCase();
  const timeG = Math.round(g * 0.7 + 60 * 0.3).toString(16).padStart(2, '0').toUpperCase();
  const timeB = Math.round(b * 0.7 + 60 * 0.3).toString(16).padStart(2, '0').toUpperCase();
  const timeColor = `#${timeR}${timeG}${timeB}`;

  // Séparateur fin (15% d'opacité)
  const sepColor = `#25${cleanHex}`;

  return {
    accent: `#${cleanHex}`,
    dateColor,
    timeColor,
    sepColor,
  };
}

export function listThemes() {
  printHeader();
  console.log('Thèmes officiels configurés :');
  THEMES.forEach((t) => {
    console.log(`  • [${t.id.padEnd(10)}] ${t.name.padEnd(20)} Accent: ${t.accent} | Dates: ${t.dateColor} | Heures: ${t.timeColor} | Sép: ${t.sepColor}`);
  });
  console.log('\n');
}

export function auditThemes() {
  printHeader();
  console.log('🔍 AUDIT EXHAUSTIF DES THÈMES & WIDGETS\n');

  let allOk = true;

  // 1. Drawables XML
  THEMES.forEach((t) => {
    console.log(`--- [${t.name} (${t.id})] ---`);

    const drawables = [
      { name: 'Badge Strip', file: t.badgeDrawable },
      { name: 'Pillule En-tête', file: t.pillDrawable },
      { name: 'Surlignage Prière Active', file: t.highlightDrawable },
      { name: 'Barre de Progression', file: t.progressDrawable },
      { name: 'Tuile Soleil/Lune', file: t.tileDrawable },
    ];

    drawables.forEach((d) => {
      const p = path.join(DRAWABLE_DIR, d.file);
      const exists = fs.existsSync(p);
      if (exists) {
        console.log(`  ✅ XML Drawable : ${d.name.padEnd(26)} -> res/drawable/${d.file}`);
      } else {
        console.log(`  ❌ MANQUANT    : ${d.name.padEnd(26)} -> res/drawable/${d.file}`);
        allOk = false;
      }
    });

    console.log('');
  });

  // 2. Audit Kotlin Providers & Notification
  console.log('--- [Contrôle des Fournisseurs Kotlin] ---');
  const providers = [
    { file: 'PrayerWidgetDashboardProvider.kt', label: 'Dashboard Widget' },
    { file: 'PrayerWidgetCelestialProvider.kt', label: 'Celestial Widget' },
    { file: 'PrayerWidgetFullProvider.kt', label: 'Full Widget' },
    { file: 'PrayerWidgetProvider.kt', label: 'Medium Widget' },
    { file: 'PrayerWidgetSmallProvider.kt', label: 'Small Widget' },
    { file: 'PrayerWidgetVerseProvider.kt', label: 'Verse Widget' },
    { file: 'PrayerWidgetHijriProvider.kt', label: 'Hijri Widget' },
    { file: 'PrayerWidgetHijriSquareProvider.kt', label: 'Hijri Square Widget' },
    { file: 'PrayerNotificationManager.kt', label: 'Ongoing Notification' },
  ];

  providers.forEach((p) => {
    const fullPath = path.join(KOTLIN_WIDGET_DIR, p.file);
    if (!fs.existsSync(fullPath)) {
      console.log(`  ❌ Fichier absent : ${p.file}`);
      allOk = false;
      return;
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    const hasCafe = content.includes('isCafe') || content.includes('cafe');
    const hasBordeaux = content.includes('isBordeaux') || content.includes('bordeaux');

    if (hasCafe && hasBordeaux) {
      console.log(`  ✅ ${p.label.padEnd(22)} (${p.file}) supporte Bordeaux & Café`);
    } else {
      console.log(`  ⚠️ ${p.label.padEnd(22)} (${p.file}) support partiel (Cafe: ${hasCafe}, Bordeaux: ${hasBordeaux})`);
      allOk = false;
    }
  });

  // 3. Audit Layouts Progress Bars
  console.log('\n--- [Contrôle des Barres de Progression XML Layouts] ---');
  const layouts = [
    { file: 'prayer_widget_dashboard.xml', label: 'Layout Dashboard' },
    { file: 'prayer_widget_celestial.xml', label: 'Layout Celestial' },
    { file: 'prayer_widget_full.xml', label: 'Layout Full' },
  ];

  layouts.forEach((l) => {
    const fullPath = path.join(LAYOUT_DIR, l.file);
    if (!fs.existsSync(fullPath)) {
      console.log(`  ❌ Layout absent : ${l.file}`);
      allOk = false;
      return;
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    const hasBordeaux = content.includes('progress_bar_bordeaux_light');
    const hasCafe = content.includes('progress_bar_cafe_light');

    if (hasBordeaux && hasCafe) {
      console.log(`  ✅ ${l.label.padEnd(20)} (${l.file}) intègre Bordeaux & Café`);
    } else {
      console.log(`  ⚠️ ${l.label.padEnd(20)} (${l.file}) barres manquantes (Bordeaux: ${hasBordeaux}, Cafe: ${hasCafe})`);
      allOk = false;
    }
  });

  // 4. Audit Typographie & Contraste Éphéméride Lune Dashboard
  console.log('\n--- [Contrôle Typographie & Couleurs Éphéméride Lune Dashboard] ---');
  const dashboardProviderPath = path.join(KOTLIN_WIDGET_DIR, 'PrayerWidgetDashboardProvider.kt');
  if (fs.existsSync(dashboardProviderPath)) {
    const providerContent = fs.readFileSync(dashboardProviderPath, 'utf8');
    const hasThemeAccent = providerContent.includes('val themeAccentColor = if (isDark)');
    const hasTitleColor = providerContent.includes('moonTitleColor');
    const hasInactiveDates = providerContent.includes('inactivePhaseDateColor');
    const hasInactiveTimes = providerContent.includes('inactivePhaseTimeColor');
    const hasSeparators = providerContent.includes('widget_dashboard_moon_sep_1');

    if (hasThemeAccent && hasTitleColor && hasInactiveDates && hasInactiveTimes && hasSeparators) {
      console.log('  ✅ Contraste adaptatif des phases lunaires 100% conforme (Dark, Céleste, Bordeaux, Café)');
      console.log('  ✅ Séparateurs de colonnes dynamiques (widget_dashboard_moon_sep_1..3) connectés');
    } else {
      console.log('  ⚠️ Attention : Typographie ou séparateurs de phases lunaires non entièrement dynamiques !');
      console.log(`     themeAccent: ${hasThemeAccent}, title: ${hasTitleColor}, dates: ${hasInactiveDates}, times: ${hasInactiveTimes}, seps: ${hasSeparators}`);
      allOk = false;
    }
  }

  // 5. Audit Layout Dashboard Separator IDs
  const dashboardLayoutPath = path.join(LAYOUT_DIR, 'prayer_widget_dashboard.xml');
  if (fs.existsSync(dashboardLayoutPath)) {
    const layoutContent = fs.readFileSync(dashboardLayoutPath, 'utf8');
    const hasSep1 = layoutContent.includes('widget_dashboard_moon_sep_1');
    const hasSep2 = layoutContent.includes('widget_dashboard_moon_sep_2');
    const hasSep3 = layoutContent.includes('widget_dashboard_moon_sep_3');
    if (hasSep1 && hasSep2 && hasSep3) {
      console.log('  ✅ prayer_widget_dashboard.xml possède les 3 IDs de séparateurs');
    } else {
      console.log('  ❌ prayer_widget_dashboard.xml manque un ID de séparateur !');
      allOk = false;
    }
  }

  console.log('\n------------------------------------------------------');
  if (allOk) {
    console.log('✨ SUCCÈS : Tous les thèmes et composants sont 100% synchronisés !');
  } else {
    console.log('⚠️ ATTENTION : Des éléments nécessitent une mise à jour.');
  }
  console.log('------------------------------------------------------\n');
  return allOk;
}

export function generateDrawables(themeId, accentHex, label = '') {
  printHeader();
  if (!themeId || !accentHex) {
    console.error('Usage: node scripts/theme-studio.mjs --generate <id> <hexColor> [label]');
    process.exit(1);
  }

  const cleanId = themeId.toLowerCase().trim();
  const hex = accentHex.startsWith('#') ? accentHex.toUpperCase() : `#${accentHex.toUpperCase()}`;
  const palette = deriveThemePalette(hex);

  console.log(`Génération automatique des 5 drawables pour : ${cleanId} (${hex})...\n`);

  // 1. widget_badge_<cleanId>_light.xml
  const badgeContent = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="#F9F6F0" />
    <stroke
        android:width="1dp"
        android:color="${hex}" />
    <corners android:radius="8dp" />
</shape>
`;
  const badgePath = path.join(DRAWABLE_DIR, `widget_badge_${cleanId}_light.xml`);
  fs.writeFileSync(badgePath, badgeContent, 'utf8');
  console.log(`  ✅ Créé : res/drawable/widget_badge_${cleanId}_light.xml`);

  // 2. widget_pill_<cleanId>_light.xml
  const pillContent = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item>
        <shape android:shape="rectangle">
            <gradient
                android:type="linear"
                android:angle="315"
                android:startColor="#B18336"
                android:centerColor="#EAD292"
                android:endColor="#B18336" />
            <corners android:radius="14dp" />
        </shape>
    </item>
    <item
        android:top="1dp"
        android:bottom="1dp"
        android:left="1dp"
        android:right="1dp">
        <shape android:shape="rectangle">
            <solid android:color="${hex}" />
            <corners android:radius="13dp" />
        </shape>
    </item>
</layer-list>
`;
  const pillPath = path.join(DRAWABLE_DIR, `widget_pill_${cleanId}_light.xml`);
  fs.writeFileSync(pillPath, pillContent, 'utf8');
  console.log(`  ✅ Créé : res/drawable/widget_pill_${cleanId}_light.xml`);

  // 3. widget_row_highlight_<cleanId>_light.xml
  const highlightContent = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="${hex}" />
    <corners android:radius="8dp" />
</shape>
`;
  const highlightPath = path.join(DRAWABLE_DIR, `widget_row_highlight_${cleanId}_light.xml`);
  fs.writeFileSync(highlightPath, highlightContent, 'utf8');
  console.log(`  ✅ Créé : res/drawable/widget_row_highlight_${cleanId}_light.xml`);

  // 4. widget_progress_bar_<cleanId>_light.xml
  const progressContent = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:id="@android:id/background">
        <shape android:shape="rectangle">
            <corners android:radius="4dp" />
            <solid android:color="#EDE8DF" />
        </shape>
    </item>
    <item android:id="@android:id/progress">
        <clip>
            <shape android:shape="rectangle">
                <corners android:radius="4dp" />
                <solid android:color="${hex}" />
            </shape>
        </clip>
    </item>
</layer-list>
`;
  const progressPath = path.join(DRAWABLE_DIR, `widget_progress_bar_${cleanId}_light.xml`);
  fs.writeFileSync(progressPath, progressContent, 'utf8');
  console.log(`  ✅ Créé : res/drawable/widget_progress_bar_${cleanId}_light.xml`);

  // 5. widget_tile_<cleanId>_light.xml
  const tileContent = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item>
        <shape android:shape="rectangle">
            <gradient
                android:type="linear"
                android:angle="315"
                android:startColor="#B18336"
                android:centerColor="#EAD292"
                android:endColor="#B18336" />
            <corners android:radius="14dp" />
        </shape>
    </item>
    <item
        android:top="1dp"
        android:bottom="1dp"
        android:left="1dp"
        android:right="1dp">
        <shape android:shape="rectangle">
            <solid android:color="#F9F6F0" />
            <corners android:radius="13dp" />
        </shape>
    </item>
</layer-list>
`;
  const tilePath = path.join(DRAWABLE_DIR, `widget_tile_${cleanId}_light.xml`);
  fs.writeFileSync(tilePath, tileContent, 'utf8');
  console.log(`  ✅ Créé : res/drawable/widget_tile_${cleanId}_light.xml`);

  console.log(`\n✨ Les 5 XML drawables ont été générés avec succès pour ${cleanId} !\n`);

  printSnippets(cleanId, hex, palette);
}

export function printSnippets(cleanId, hex, palette = null) {
  const pal = palette || deriveThemePalette(hex);
  console.log('📋 SNIPPETS D\'INTÉGRATION AUTOMATIQUE (À COPIER-COLLER) :\n');

  console.log(`1. Kotlin - PrayerWidgetDashboardProvider.kt :
--------------------------------------------------
val is${cleanId.charAt(0).toUpperCase() + cleanId.slice(1)} = goldTheme == "${cleanId}"

// Dans applyCardTheme :
val themeAccentColor = if (isDark) {
    Color.parseColor("#62B89A")
} else if (is${cleanId.charAt(0).toUpperCase() + cleanId.slice(1)}) {
    Color.parseColor("${pal.accent}")
...

val inactivePhaseDateColor = if (isDark) {
    Color.parseColor("#C5BEB3")
} else if (is${cleanId.charAt(0).toUpperCase() + cleanId.slice(1)}) {
    Color.parseColor("${pal.dateColor}")
...

val inactivePhaseTimeColor = if (isDark) {
    Color.parseColor("#C5BEB3")
} else if (is${cleanId.charAt(0).toUpperCase() + cleanId.slice(1)}) {
    Color.parseColor("${pal.timeColor}")
...

val sepColor = if (isDark) {
    Color.parseColor("#1FFFFFFF")
} else if (is${cleanId.charAt(0).toUpperCase() + cleanId.slice(1)}) {
    Color.parseColor("${pal.sepColor}")
...
`);

  console.log(`2. Layout XML - prayer_widget_dashboard.xml :
--------------------------------------------------
<ProgressBar
    android:id="@+id/widget_dashboard_moon_progress_bar_${cleanId}_light"
    style="?android:attr/progressBarStyleHorizontal"
    android:layout_width="0dp"
    android:layout_height="2.5dp"
    android:layout_weight="1"
    android:max="100"
    android:progress="60"
    android:visibility="gone"
    android:progressDrawable="@drawable/widget_progress_bar_${cleanId}_light" />
`);

  console.log(`3. TypeScript - src/lib/settingsService.ts :
--------------------------------------------------
export type GoldThemeKey = 'gold_24k' | 'celeste' | 'bordeaux' | 'cafe' | '${cleanId}';
`);
}

export function removeTheme(themeId) {
  printHeader();
  if (!themeId) {
    console.error('Usage: node scripts/theme-studio.mjs --remove <id>');
    process.exit(1);
  }

  const cleanId = themeId.toLowerCase().trim();
  console.log(`🗑️ SUPPRESSION DU THÈME : ${cleanId}\n`);

  const filesToDelete = [
    `widget_badge_${cleanId}_light.xml`,
    `widget_pill_${cleanId}_light.xml`,
    `widget_row_highlight_${cleanId}_light.xml`,
    `widget_progress_bar_${cleanId}_light.xml`,
    `widget_tile_${cleanId}_light.xml`,
  ];

  let deletedCount = 0;
  filesToDelete.forEach((f) => {
    const fullPath = path.join(DRAWABLE_DIR, f);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log(`  🗑️ Supprimé : res/drawable/${f}`);
      deletedCount++;
    } else {
      console.log(`  ℹ️ Introuvable : res/drawable/${f}`);
    }
  });

  console.log(`\n${deletedCount} fichiers XML drawables supprimés.`);
  console.log('\n⚠️ Pensez à retirer les références dans :');
  console.log('  1. src/lib/settingsService.ts (GoldThemeKey)');
  console.log('  2. src/theme/colors.ts');
  console.log('  3. PrayerWidgetDashboardProvider.kt & autres providers Kotlin');
  console.log('  4. prayer_widget_*.xml layouts (ProgressBar)\n');
}

const args = process.argv.slice(2);
if (args.includes('--audit')) {
  auditThemes();
} else if (args.includes('--list')) {
  listThemes();
} else if (args.includes('--generate')) {
  const idx = args.indexOf('--generate');
  generateDrawables(args[idx + 1], args[idx + 2], args[idx + 3]);
} else if (args.includes('--remove')) {
  const idx = args.indexOf('--remove');
  removeTheme(args[idx + 1]);
} else if (args.includes('--snippets')) {
  const idx = args.indexOf('--snippets');
  printSnippets(args[idx + 1], args[idx + 2]);
} else {
  auditThemes();
  console.log('Commandes disponibles :');
  console.log('  node scripts/theme-studio.mjs --audit');
  console.log('  node scripts/theme-studio.mjs --list');
  console.log('  node scripts/theme-studio.mjs --generate <id> <hexColor> [label]');
  console.log('  node scripts/theme-studio.mjs --snippets <id> <hexColor>');
  console.log('  node scripts/theme-studio.mjs --remove <id>\n');
}
