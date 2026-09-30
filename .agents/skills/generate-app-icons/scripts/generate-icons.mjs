import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Détection automatique de la racine du projet Wal-Asr
// ---------------------------------------------------------------------------
function findProjectRoot(startDir) {
  let current = startDir;

  while (true) {
    const packageJson = path.join(current, 'package.json');

    if (fs.existsSync(packageJson)) {
      return current;
    }

    const parent = path.dirname(current);

    if (parent === current) {
      throw new Error(
        `Impossible de trouver la racine du projet (package.json introuvable à partir de ${startDir})`
      );
    }

    current = parent;
  }
}

const rootDir = findProjectRoot(__dirname);

if (hasFlag('--verbose')) {
  console.log(`Projet racine : ${rootDir}`);
}

const projectAssetsDir = path.join(rootDir, 'assets');
const brandingDir = path.join(projectAssetsDir, 'walasr_branding');
const projectResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const projectSrcAssetsDir = path.join(rootDir, 'src', 'assets');
const projectIosDir = path.join(projectAssetsDir, 'ios', 'AppIcon.appiconset');
const projectWindowsDir = path.join(projectAssetsDir, 'windows');

// ---------------------------------------------------------------------------
// Arguments CLI
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
function getArg(flag, defaultValue = null) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : defaultValue;
}
const hasFlag = (flag) => args.includes(flag);

const isAll = hasFlag('--all');
const isDeploy = hasFlag('--deploy') || isAll;
const isGenerate = !hasFlag('--deploy') || isAll; // --deploy seul = synchronisation sans régénération
const withLegacyShim = !hasFlag('--no-legacy-shim');
const bgColor = getArg('--bg-color', '#0F4D44');
const notifDefaultId = getArg('--notif-default'); // ex: "01" ou "02"

const sourceDir = path.resolve(getArg('--source-dir', path.join(brandingDir, 'SVG')));
const targetDir = path.resolve(getArg('--target-dir', brandingDir));

// Arborescence de staging (walasr_branding par défaut)
const stage = {
  svg: path.join(targetDir, 'SVG'),
  png: path.join(targetDir, 'PNG'),
  android: path.join(targetDir, 'android'),
  ios: path.join(targetDir, 'ios/AppIcon.appiconset'),
  windows: path.join(targetDir, 'windows'),
  srcAssets: path.join(targetDir, 'src_assets'),
  notif: path.join(targetDir, 'notification-icons'),
};

console.log('=================================================================');
console.log("       Wal-Asr — Générateur & Synchroniseur d'icônes multi-plateformes");
console.log('=================================================================');
console.log(`Étapes      : ${[isGenerate ? 'GÉNÉRATION (staging)' : null, isDeploy ? 'DÉPLOIEMENT (projet)' : null].filter(Boolean).join(' + ')}`);
console.log(`Source SVG  : ${sourceDir}`);
console.log(`Staging     : ${targetDir}`);
console.log(`Projet      : assets/, android/app/src/main/res/, src/assets/`);
console.log(`Couleur fond: ${bgColor}\n`);

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

const DENSITIES = [
  { folder: 'mipmap-mdpi', iconSize: 48, foregroundSize: 108 },
  { folder: 'mipmap-hdpi', iconSize: 72, foregroundSize: 162 },
  { folder: 'mipmap-xhdpi', iconSize: 96, foregroundSize: 216 },
  { folder: 'mipmap-xxhdpi', iconSize: 144, foregroundSize: 324 },
  { folder: 'mipmap-xxxhdpi', iconSize: 192, foregroundSize: 432 },
];

const SPLASH_DENSITIES = [
  { folder: 'drawable-mdpi', size: 160 },
  { folder: 'drawable-hdpi', size: 240 },
  { folder: 'drawable-xhdpi', size: 320 },
  { folder: 'drawable-xxhdpi', size: 480 },
  { folder: 'drawable-xxxhdpi', size: 640 },
];

const NOTIFICATION_DENSITIES = [
  { folder: 'drawable-mdpi', size: 24 },
  { folder: 'drawable-hdpi', size: 36 },
  { folder: 'drawable-xhdpi', size: 48 },
  { folder: 'drawable-xxhdpi', size: 72 },
  { folder: 'drawable-xxxhdpi', size: 96 },
];

const IOS_ICON_SPECS = [
  { name: 'AppIcon-20@2x.png', size: 40, idiom: 'iphone', scale: '2x', ptSize: '20x20' },
  { name: 'AppIcon-20@3x.png', size: 60, idiom: 'iphone', scale: '3x', ptSize: '20x20' },
  { name: 'AppIcon-29@2x.png', size: 58, idiom: 'iphone', scale: '2x', ptSize: '29x29' },
  { name: 'AppIcon-29@3x.png', size: 87, idiom: 'iphone', scale: '3x', ptSize: '29x29' },
  { name: 'AppIcon-40@2x.png', size: 80, idiom: 'iphone', scale: '2x', ptSize: '40x40' },
  { name: 'AppIcon-40@3x.png', size: 120, idiom: 'iphone', scale: '3x', ptSize: '40x40' },
  { name: 'AppIcon-60@2x.png', size: 120, idiom: 'iphone', scale: '2x', ptSize: '60x60' },
  { name: 'AppIcon-60@3x.png', size: 180, idiom: 'iphone', scale: '3x', ptSize: '60x60' },
  { name: 'AppIcon-1024.png', size: 1024, idiom: 'ios-marketing', scale: '1x', ptSize: '1024x1024' },
  { name: 'AppIcon-iPad-20.png', size: 20, idiom: 'ipad', scale: '1x', ptSize: '20x20' },
  { name: 'AppIcon-iPad-20@2x.png', size: 40, idiom: 'ipad', scale: '2x', ptSize: '20x20' },
  { name: 'AppIcon-iPad-29.png', size: 29, idiom: 'ipad', scale: '1x', ptSize: '29x29' },
  { name: 'AppIcon-iPad-29@2x.png', size: 58, idiom: 'ipad', scale: '2x', ptSize: '29x29' },
  { name: 'AppIcon-iPad-40.png', size: 40, idiom: 'ipad', scale: '1x', ptSize: '40x40' },
  { name: 'AppIcon-iPad-40@2x.png', size: 80, idiom: 'ipad', scale: '2x', ptSize: '40x40' },
  { name: 'AppIcon-iPad-76.png', size: 76, idiom: 'ipad', scale: '1x', ptSize: '76x76' },
  { name: 'AppIcon-iPad-76@2x.png', size: 152, idiom: 'ipad', scale: '2x', ptSize: '76x76' },
  { name: 'AppIcon-iPad-83.5@2x.png', size: 167, idiom: 'ipad', scale: '2x', ptSize: '83.5x83.5' },
];

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
function writeFile(dir, name, data) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), data);
}

function createIco(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;

  for (let i = 0; i < count; i++) {
    const size = sizes[i];
    const buf = pngBuffers[i];
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buf.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += buf.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers]);
}

// Rasterise un SVG en PNG carré (fond transparent)
function svgToPng(svgBuf, size) {
  return sharp(svgBuf)
    .resize(size, size, { fit: 'contain', background: TRANSPARENT })
    .png()
    .toBuffer();
}

async function svgToIco(svgBuf) {
  const pngs = await Promise.all(ICO_SIZES.map((s) => svgToPng(svgBuf, s)));
  return createIco(pngs, ICO_SIZES);
}

// Centre l'arche (déjà découpée) à `ratio` de la hauteur du canvas.
// Retourne l'instance sharp (non consommée) pour permettre .png() / .webp().
async function composeArch(trimmedBuf, archW, archH, canvas, ratio, background = TRANSPARENT) {
  const h = Math.round(canvas * ratio);
  const w = Math.round(h * (archW / archH));
  const resized = await sharp(trimmedBuf)
    .resize(w, h, { fit: 'contain', background: TRANSPARENT })
    .toBuffer();
  return sharp({ create: { width: canvas, height: canvas, channels: 4, background } }).composite([
    { input: resized, left: Math.round((canvas - w) / 2), top: Math.round((canvas - h) / 2) },
  ]);
}

// Ajoute ou met à jour uniquement iconBackground (ne jamais écraser colors.xml)
function upsertIconBackground(colorsXmlPath, color) {
  fs.mkdirSync(path.dirname(colorsXmlPath), { recursive: true });
  if (!fs.existsSync(colorsXmlPath)) {
    fs.writeFileSync(
      colorsXmlPath,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="iconBackground">${color}</color>\n</resources>\n`,
      'utf8'
    );
    return;
  }
  let xml = fs.readFileSync(colorsXmlPath, 'utf8');
  if (xml.includes('name="iconBackground"')) {
    xml = xml.replace(/<color name="iconBackground">.*?<\/color>/, `<color name="iconBackground">${color}</color>`);
  } else {
    xml = xml.replace('</resources>', `  <color name="iconBackground">${color}</color>\n</resources>`);
  }
  fs.writeFileSync(colorsXmlPath, xml, 'utf8');
}

function readIconBackground(colorsXmlPath) {
  if (!fs.existsSync(colorsXmlPath)) return null;
  const m = fs.readFileSync(colorsXmlPath, 'utf8').match(/<color name="iconBackground">(.*?)<\/color>/);
  return m ? m[1] : null;
}

// ---------------------------------------------------------------------------
// Inlining SVG (react-native-svg ne gère pas <style> ni les classes)
// ---------------------------------------------------------------------------
function inlineSvgStyles(svgContent) {
  return _inlineSvgImpl(svgContent, false);
}

function inlineSvgStylesForApp(svgContent) {
  return _inlineSvgImpl(svgContent, true);
}

function _inlineSvgImpl(svgContent, forAppSvg) {
  const styleMatch = svgContent.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  if (!styleMatch) return svgContent;
  const css = styleMatch[1];

  const classStyles = {};
  const ruleRegex = /([^{]+)\{([^}]+)\}/g;
  let ruleMatch;
  while ((ruleMatch = ruleRegex.exec(css)) !== null) {
    const selectors = ruleMatch[1].split(',').map((s) => s.trim());
    const declarations = ruleMatch[2].split(';').map((d) => d.trim()).filter(Boolean);
    const props = {};
    for (const decl of declarations) {
      const colonIdx = decl.indexOf(':');
      if (colonIdx > 0) {
        const prop = decl.slice(0, colonIdx).trim();
        const val = decl.slice(colonIdx + 1).trim();
        if (prop && val) props[prop] = val;
      }
    }
    for (const sel of selectors) {
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        classStyles[cls] = { ...(classStyles[cls] || {}), ...props };
      }
    }
  }

  let inlined = svgContent.replace(/<style[^>]*>[\s\S]*?<\/style>/i, '');

  inlined = inlined.replace(/<([a-zA-Z0-9]+)([^>]*?)class="([^"]+)"([^>]*?)>/g, (match, tag, before, classNames, after) => {
    const classes = classNames.split(/\s+/).filter(Boolean);
    const mergedProps = {};
    for (const cls of classes) {
      if (classStyles[cls]) Object.assign(mergedProps, classStyles[cls]);
    }
    const xmlAttrs = [];
    const styleAttrs = [];
    for (const [k, v] of Object.entries(mergedProps)) {
      const isBlend = k === 'mix-blend-mode' || k === 'isolation';
      if (!forAppSvg && isBlend) {
        styleAttrs.push(`${k}: ${v}`);
      } else {
        xmlAttrs.push(`${k}="${v}"`);
      }
    }
    if (styleAttrs.length > 0) {
      xmlAttrs.push(`style="${styleAttrs.join('; ')};"`);
    }
    const attrString = xmlAttrs.join(' ');
    const combined = [before.trim(), attrString, after.trim()].filter(Boolean).join(' ');
    return `<${tag} ${combined}>`.replace(/\s+/g, ' ');
  });

  return inlined;
}

// ---------------------------------------------------------------------------
// Détection des sources
// ---------------------------------------------------------------------------
const SOURCE_ICON_SVG = path.join(sourceDir, '01_walasr.svg');
const SOURCE_FOREGROUND_SVG = path.join(sourceDir, '01_walasr_foreground.svg');
const SOURCE_FAVICON_SVG = path.join(sourceDir, 'favicon.svg');

// Toutes les notifications NN_walasr-notification.svg (01, 02, ...)
function findNotificationVariants() {
  if (!fs.existsSync(sourceDir)) return [];
  return fs
    .readdirSync(sourceDir)
    .map((f) => f.match(/^(\d+)_walasr-notification\.svg$/))
    .filter(Boolean)
    .map((m) => ({ id: m[1], file: path.join(sourceDir, m[0]) }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

// ---------------------------------------------------------------------------
// Notifications (une série complète par variante)
// ---------------------------------------------------------------------------
async function generateNotificationVariant(variant, isDefault) {
  const { id } = variant;
  const svgBuf = fs.readFileSync(variant.file);

  const [p192, p96, p256, p48, ico] = await Promise.all([
    svgToPng(svgBuf, 192),
    svgToPng(svgBuf, 96),
    svgToPng(svgBuf, 256),
    svgToPng(svgBuf, 48),
    svgToIco(svgBuf),
  ]);

  // notification-icons/ : toutes les variantes, suffixées
  writeFile(stage.notif, `walasr-notification-${id}-192.png`, p192);
  writeFile(stage.notif, `walasr-notification-${id}-96.png`, p96);
  writeFile(stage.notif, `walasr-notification-${id}.ico`, ico);

  // windows/ : toutes les variantes, suffixées
  writeFile(stage.windows, `notification_icon_${id}.png`, p256);
  writeFile(stage.windows, `notification_icon_${id}_48.png`, p48);
  writeFile(stage.windows, `notification-icon-${id}.ico`, ico);

  // android drawables : notification_icon_v{id}.png (un nom de ressource ne peut pas commencer par un chiffre)
  for (const d of NOTIFICATION_DENSITIES) {
    const dir = path.join(stage.android, d.folder);
    const png = await svgToPng(svgBuf, d.size);
    writeFile(dir, `notification_icon_v${id}.png`, png);
    if (isDefault) writeFile(dir, 'notification_icon.png', png);
  }

  // Variante par défaut : noms attendus par Expo / Android / Windows
  if (isDefault) {
    writeFile(stage.png, 'notification-icon.png', p192);
    writeFile(stage.png, 'walasr-notification-icon.png', p96);
    writeFile(stage.png, 'notification-icon.ico', ico);
    writeFile(stage.windows, 'notification-icon.ico', ico);
    writeFile(stage.windows, 'notification_icon.png', p256);
    writeFile(stage.windows, 'notification_icon_48.png', p48);
  }

  console.log(`✓ Notification ${id}${isDefault ? ' (PAR DÉFAUT)' : ''} : PNG 192/96/256/48, ICO, drawables Android (notification_icon_v${id}.png)`);
}

// ---------------------------------------------------------------------------
// GÉNÉRATION → walasr_branding
// ---------------------------------------------------------------------------
async function generate() {
  if (!fs.existsSync(SOURCE_ICON_SVG)) {
    console.error(`❌ Fichier source icône introuvable : ${SOURCE_ICON_SVG}`);
    process.exit(1);
  }
  if (!fs.existsSync(SOURCE_FOREGROUND_SVG)) {
    console.error(`❌ Fichier source foreground introuvable : ${SOURCE_FOREGROUND_SVG}`);
    process.exit(1);
  }

  const notifVariants = findNotificationVariants();
  let defaultVariant = null;
  if (notifVariants.length > 0) {
    defaultVariant = notifDefaultId
      ? notifVariants.find((v) => v.id === notifDefaultId)
      : notifVariants[0];
    if (!defaultVariant) {
      console.error(`❌ --notif-default ${notifDefaultId} introuvable. Variantes détectées : ${notifVariants.map((v) => v.id).join(', ')}`);
      process.exit(1);
    }
  }

  console.log(`Icône source   : ${path.basename(SOURCE_ICON_SVG)}`);
  console.log(`Foreground src : ${path.basename(SOURCE_FOREGROUND_SVG)}`);
  console.log(`Favicon src    : ${fs.existsSync(SOURCE_FAVICON_SVG) ? 'favicon.svg' : '01_walasr.svg (favicon.svg absent)'}`);
  console.log(`Notifications  : ${notifVariants.length ? notifVariants.map((v) => path.basename(v.file)).join(', ') : 'aucune'}`);
  if (defaultVariant) console.log(`Notif par défaut : ${defaultVariant.id}`);
  console.log('');

  const rawIconSvg = fs.readFileSync(SOURCE_ICON_SVG, 'utf8');
  const rawFgSvg = fs.readFileSync(SOURCE_FOREGROUND_SVG, 'utf8');
  const rawFaviconSvg = fs.existsSync(SOURCE_FAVICON_SVG) ? fs.readFileSync(SOURCE_FAVICON_SVG, 'utf8') : rawIconSvg;

  for (const dir of Object.values(stage)) fs.mkdirSync(dir, { recursive: true });

  // 1. Inlining SVG
  console.log('--- 1. Inlining vectoriel SVG ---');
  const inlinedIconSvgSharp = inlineSvgStyles(rawIconSvg);
  const inlinedFgSvgSharp = inlineSvgStyles(rawFgSvg);
  const inlinedIconSvgApp = inlineSvgStylesForApp(rawIconSvg);
  const inlinedFgSvgApp = inlineSvgStylesForApp(rawFgSvg);

  writeFile(stage.svg, '01_walasr_inlined.svg', inlinedIconSvgSharp);
  writeFile(stage.svg, '01_walasr_foreground_inlined.svg', inlinedFgSvgSharp);
  console.log('✓ 01_walasr_inlined.svg');
  console.log('✓ 01_walasr_foreground_inlined.svg');

  // 2. Masters PNG 1024x1024
  console.log('\n--- 2. Masters PNG 1024x1024 ---');
  const iconPngBuffer = await svgToPng(Buffer.from(rawIconSvg), 1024);
  writeFile(stage.png, '01_walasr.png', iconPngBuffer);
  console.log('✓ 01_walasr.png (1024x1024)');

  const fgPngBuffer = await svgToPng(Buffer.from(rawFgSvg), 1024);
  writeFile(stage.png, '01_walasr_foreground.png', fgPngBuffer);
  console.log('✓ 01_walasr_foreground.png (1024x1024)');

  // Trim exact de l'arche (aucune coordonnée codée en dur)
  const trimmed = await sharp(fgPngBuffer).trim().toBuffer({ resolveWithObject: true });
  const trimmedArchBuf = trimmed.data;
  const archW = trimmed.info.width;
  const archH = trimmed.info.height;
  console.log(`✓ Arche découpée : ${archW}x${archH} px (trim automatique)`);

  // 3. adaptive-icon.png
  console.log('\n--- 3. adaptive-icon.png (Expo / Android) ---');
  const adaptive = await composeArch(trimmedArchBuf, archW, archH, 1024, 0.45);
  await adaptive.png().toFile(path.join(stage.png, 'adaptive-icon.png'));
  console.log('✓ adaptive-icon.png (1024x1024, arche à 45%)');

  // 4. walasr_splash.png
  console.log('\n--- 4. walasr_splash.png (Expo Splash Screen) ---');
  const splash = await composeArch(trimmedArchBuf, archW, archH, 1024, 0.48, bgColor);
  await splash.png().toFile(path.join(stage.png, 'walasr_splash.png'));
  console.log(`✓ walasr_splash.png (1024x1024, fond ${bgColor}, arche à 48%)`);

  // 5. Favicons (depuis favicon.svg si présent)
  console.log('\n--- 5. Favicons ---');
  const faviconBuf = Buffer.from(rawFaviconSvg);
  writeFile(stage.png, 'favicon.png', await svgToPng(faviconBuf, 192));
  writeFile(stage.png, 'favicon.ico', await svgToIco(faviconBuf));
  if (path.resolve(SOURCE_FAVICON_SVG) !== path.join(stage.svg, 'favicon.svg')) {
    writeFile(stage.svg, 'favicon.svg', rawFaviconSvg);
  }
  console.log('✓ favicon.png (192px), favicon.ico (16→256), favicon.svg');

  // 6. Windows (icône d'application)
  console.log('\n--- 6. Windows (icon.ico) ---');
  writeFile(stage.windows, 'icon.ico', await svgToIco(Buffer.from(rawIconSvg)));
  console.log('✓ windows/icon.ico');

  // 7. Notifications : toutes les variantes
  console.log('\n--- 7. Notifications (toutes variantes) ---');
  if (notifVariants.length === 0) {
    console.log('⚠ Aucun fichier NN_walasr-notification.svg trouvé, étape ignorée.');
  }
  for (const variant of notifVariants) {
    await generateNotificationVariant(variant, variant === defaultVariant);
  }

  // 8. Android
  console.log('\n--- 8. Android (res/mipmap-* et res/drawable-*) ---');
  for (const d of DENSITIES) {
    const dDir = path.join(stage.android, d.folder);
    fs.mkdirSync(dDir, { recursive: true });

    // ic_launcher.png
    await sharp(iconPngBuffer)
      .resize(d.iconSize, d.iconSize, { fit: 'contain' })
      .png()
      .toFile(path.join(dDir, 'ic_launcher.png'));

    // ic_launcher_round.png
    const radius = d.iconSize / 2;
    const circleSvg = Buffer.from(
      `<svg width="${d.iconSize}" height="${d.iconSize}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#ffffff"/></svg>`
    );
    await sharp(iconPngBuffer)
      .resize(d.iconSize, d.iconSize, { fit: 'cover' })
      .composite([{ input: circleSvg, blend: 'dest-in' }])
      .png()
      .toFile(path.join(dDir, 'ic_launcher_round.png'));

    // ic_launcher_foreground.webp uniquement (.png + .webp = ressource en double côté Android)
    const fg = await composeArch(trimmedArchBuf, archW, archH, d.foregroundSize, 0.45);
    await fg.webp({ quality: 100, lossless: true }).toFile(path.join(dDir, 'ic_launcher_foreground.webp'));
    const legacyFgPng = path.join(dDir, 'ic_launcher_foreground.png');
    if (fs.existsSync(legacyFgPng)) fs.unlinkSync(legacyFgPng);

    console.log(`✓ ${d.folder} : standard, round, foreground.webp`);
  }

  for (const d of SPLASH_DENSITIES) {
    const dDir = path.join(stage.android, d.folder);
    fs.mkdirSync(dDir, { recursive: true });
    const logo = await composeArch(trimmedArchBuf, archW, archH, d.size, 0.48);
    await logo.png().toFile(path.join(dDir, 'splashscreen_logo.png'));
  }
  console.log('✓ drawable-* / splashscreen_logo.png (toutes densités)');

  // Adaptive XML
  const anydpiDir = path.join(stage.android, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/iconBackground"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

  upsertIconBackground(path.join(stage.android, 'values/colors.xml'), bgColor);
  console.log(`✓ mipmap-anydpi-v26 XML et values/colors.xml (iconBackground = ${bgColor})`);

  // 9. iOS (icônes opaques : Apple refuse la transparence, on aplatit sur bgColor)
  console.log('\n--- 9. iOS (AppIcon.appiconset) ---');
  for (const item of IOS_ICON_SPECS) {
    await sharp(iconPngBuffer)
      .resize(item.size, item.size, { fit: 'contain' })
      .flatten({ background: bgColor })
      .png()
      .toFile(path.join(stage.ios, item.name));
  }
  const contentsJson = {
    images: IOS_ICON_SPECS.map((item) => ({
      filename: item.name,
      idiom: item.idiom,
      scale: item.scale,
      size: item.ptSize,
    })),
    info: { author: 'xcode', version: 1 },
  };
  fs.writeFileSync(path.join(stage.ios, 'Contents.json'), JSON.stringify(contentsJson, null, 2), 'utf8');
  console.log(`✓ ${IOS_ICON_SPECS.length} icônes iOS + Contents.json`);

  // 10. TypeScript react-native-svg
  console.log('\n--- 10. TypeScript react-native-svg (walasrSvg.ts) ---');
  const svgTsContent = `// Auto-generated by generate-app-icons — ne pas modifier manuellement
// Source : ${path.basename(SOURCE_ICON_SVG)}
export const WALASR_SVG_INLINED = ${JSON.stringify(inlinedIconSvgApp)};
export const WALASR_FOREGROUND_SVG_INLINED = ${JSON.stringify(inlinedFgSvgApp)};
`;
  fs.writeFileSync(path.join(stage.srcAssets, 'walasrSvg.ts'), svgTsContent, 'utf8');
  if (withLegacyShim) {
    const legacyContent = `// Auto-generated compatibility shim — utiliser walasrSvg.ts directement
export { WALASR_SVG_INLINED as MIHRAB_SVG_INLINED, WALASR_FOREGROUND_SVG_INLINED as MIHRAB_FOREGROUND_SVG_INLINED } from './walasrSvg';
`;
    fs.writeFileSync(path.join(stage.srcAssets, 'mihrabSvg.ts'), legacyContent, 'utf8');
    console.log('✓ walasrSvg.ts + shim de compatibilité mihrabSvg.ts');
  } else {
    console.log('✓ walasrSvg.ts');
  }

  console.log(`\n✅ Génération terminée dans : ${targetDir}`);
}

// ---------------------------------------------------------------------------
// DÉPLOIEMENT walasr_branding → projet (assets/, android/, src/)
// ---------------------------------------------------------------------------
function deploy() {
  console.log('\n--- DÉPLOIEMENT : walasr_branding → projet ---');

  if (!fs.existsSync(path.join(stage.png, 'adaptive-icon.png'))) {
    console.error(`❌ Staging vide ou incomplet : ${stage.png}`);
    console.error('   Lancez d\'abord la génération (sans --deploy), ou utilisez --all.');
    process.exit(1);
  }

  const copyDir = (from, to, filter) => {
    if (!fs.existsSync(from)) return;
    fs.mkdirSync(to, { recursive: true });
    fs.cpSync(from, to, { recursive: true, force: true, filter });
  };

  // 1. PNG / ICO Expo & Web → assets/ (fichiers à la racine de PNG/ uniquement)
  let count = 0;
  for (const entry of fs.readdirSync(stage.png, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    fs.copyFileSync(path.join(stage.png, entry.name), path.join(projectAssetsDir, entry.name));
    count++;
  }
  console.log(`✓ ${count} fichiers PNG/ICO → assets/`);

  // SVG runtime utilisés directement par l'application
  const runtimeSvgFiles = [
    '01_walasr_inlined.svg',
    '01_walasr_foreground_inlined.svg',
    'favicon.svg',
  ];

  let svgCount = 0;

  for (const file of runtimeSvgFiles) {
    const source = path.join(stage.svg, file);

    if (!fs.existsSync(source)) continue;

    fs.copyFileSync(
      source,
      path.join(projectAssetsDir, file)
    );

    svgCount++;
  }

  console.log(`✓ ${svgCount} SVG runtime → assets/`);

  // 2. iOS → assets/ios/AppIcon.appiconset
  copyDir(stage.ios, projectIosDir);
  console.log('✓ iOS → assets/ios/AppIcon.appiconset');

  // 3. Windows → assets/windows
  copyDir(stage.windows, projectWindowsDir);
  console.log('✓ Windows → assets/windows');

  // 4. Android → res (sans écraser values/colors.xml : fusion ciblée d'iconBackground)
  const stageColors = path.join('values', 'colors.xml');
  copyDir(stage.android, projectResDir, (src) => path.relative(stage.android, src) !== stageColors);
  const color = readIconBackground(path.join(stage.android, 'values/colors.xml')) || bgColor;
  upsertIconBackground(path.join(projectResDir, 'values/colors.xml'), color);

  for (const entry of fs.readdirSync(projectResDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('mipmap-')) continue;
    const dir = path.join(projectResDir, entry.name);
    const webp = path.join(dir, 'ic_launcher_foreground.webp');
    const png = path.join(dir, 'ic_launcher_foreground.png');
    if (fs.existsSync(webp) && fs.existsSync(png)) fs.unlinkSync(png);
  }
  console.log(`✓ Android → res/ (iconBackground = ${color})`);

  // 5. TypeScript → src/assets
  copyDir(stage.srcAssets, projectSrcAssetsDir);
  console.log('✓ walasrSvg.ts → src/assets');

  console.log('\n✅ Déploiement terminé.');
}

// ---------------------------------------------------------------------------
async function main() {
  if (isGenerate) await generate();
  if (isDeploy) deploy();
  console.log('\n=================================================================');
  console.log('✅ Opération terminée avec succès !');
  console.log('=================================================================\n');
}

main().catch((err) => {
  console.error('❌ Erreur :', err);
  process.exit(1);
});
