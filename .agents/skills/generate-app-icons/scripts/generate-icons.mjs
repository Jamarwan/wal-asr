import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root of wal-asr project
const rootDir = path.resolve(__dirname, '../../..');
const defaultSourceDir = path.join(rootDir, 'assets/Nouvelles icones');
const projectAssetsDir = path.join(rootDir, 'assets');
const projectResDir = path.join(rootDir, 'android/app/src/main/res');
const projectSrcAssetsDir = path.join(rootDir, 'src/assets');

// Parse CLI args
const args = process.argv.slice(2);
function getArg(flag, defaultValue = null) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : defaultValue;
}
const hasFlag = (flag) => args.includes(flag);

const isDeploy = hasFlag('--deploy');
const customSourceDir = getArg('--source-dir');
const customTargetDir = getArg('--target-dir');
const bgColor = getArg('--bg-color', '#0F4D44');

const sourceDir = customSourceDir ? path.resolve(customSourceDir) : defaultSourceDir;
const targetDir = customTargetDir
  ? path.resolve(customTargetDir)
  : (isDeploy ? null : sourceDir);

console.log('=================================================================');
console.log('       Wal-Asr — Générateur & Synchroniseur d\'icônes multi-plateformes');
console.log('=================================================================');
console.log(`Mode        : ${isDeploy ? 'DÉPLOIEMENT DIRECT DANS LE PROJET' : 'ISOLÉ / PRÉVISUALISATION'}`);
console.log(`Source      : ${sourceDir}`);
console.log(`Destination : ${isDeploy ? 'Projet Wal-Asr (assets/, android/, src/)' : targetDir}`);
console.log(`Couleur fond: ${bgColor}\n`);

// Support both new (01_walasr) and legacy (01_mihrab) naming
const SOURCE_ICON_SVG = fs.existsSync(path.join(sourceDir, '01_walasr.svg'))
  ? path.join(sourceDir, '01_walasr.svg')
  : path.join(sourceDir, '01_mihrab.svg');
const SOURCE_FOREGROUND_SVG = fs.existsSync(path.join(sourceDir, '01_walasr_foreground.svg'))
  ? path.join(sourceDir, '01_walasr_foreground.svg')
  : path.join(sourceDir, '01_mihrab_foreground.svg');

// Notification SVG: prefer new walasr name, then old mihrab name, then project assets
const SOURCE_NOTIFICATION_SVG =
  fs.existsSync(path.join(sourceDir, 'walasr-notification-source.svg'))
    ? path.join(sourceDir, 'walasr-notification-source.svg')
    : fs.existsSync(path.join(sourceDir, '01_mihrab-notification.svg'))
      ? path.join(sourceDir, '01_mihrab-notification.svg')
      : fs.existsSync(path.join(projectAssetsDir, '01_mihrab-notification.svg'))
        ? path.join(projectAssetsDir, '01_mihrab-notification.svg')
        : null;

// Detect which naming convention is in use
const isNewNaming = path.basename(SOURCE_ICON_SVG) === '01_walasr.svg';
const iconBaseName = isNewNaming ? '01_walasr' : '01_mihrab';
const tsFileName = isNewNaming ? 'walasrSvg.ts' : 'mihrabSvg.ts';
const svgConstPrefix = isNewNaming ? 'WALASR' : 'MIHRAB';

console.log(`Icône source   : ${path.basename(SOURCE_ICON_SVG)} (${isNewNaming ? 'nouvelle charte' : 'ancienne charte'})`);
console.log(`Foreground src : ${path.basename(SOURCE_FOREGROUND_SVG)}`);
console.log(`Notif SVG      : ${SOURCE_NOTIFICATION_SVG ? path.basename(SOURCE_NOTIFICATION_SVG) : 'aucune'}\n`);

if (!fs.existsSync(SOURCE_ICON_SVG)) {
  console.error(`❌ Fichier source icône introuvable : ${SOURCE_ICON_SVG}`);
  console.error(`   Attendu : 01_walasr.svg ou 01_mihrab.svg dans ${sourceDir}`);
  process.exit(1);
}
if (!fs.existsSync(SOURCE_FOREGROUND_SVG)) {
  console.error(`❌ Fichier source foreground introuvable : ${SOURCE_FOREGROUND_SVG}`);
  console.error(`   Attendu : 01_walasr_foreground.svg ou 01_mihrab_foreground.svg dans ${sourceDir}`);
  process.exit(1);
}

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

async function generate() {
  const rawIconSvg = fs.readFileSync(SOURCE_ICON_SVG, 'utf8');
  const rawFgSvg = fs.readFileSync(SOURCE_FOREGROUND_SVG, 'utf8');
  const rawNotifSvg = SOURCE_NOTIFICATION_SVG && fs.existsSync(SOURCE_NOTIFICATION_SVG)
    ? fs.readFileSync(SOURCE_NOTIFICATION_SVG, 'utf8')
    : null;

  // Définir les dossiers de sortie
  const outAssets = isDeploy ? projectAssetsDir : targetDir;
  const outRes = isDeploy ? projectResDir : path.join(targetDir, 'android');
  const outIos = isDeploy ? path.join(projectAssetsDir, 'ios/AppIcon.appiconset') : path.join(targetDir, 'ios/AppIcon.appiconset');
  const outSrc = isDeploy ? projectSrcAssetsDir : path.join(targetDir, 'src_assets');
  const outWindows = isDeploy ? path.join(projectAssetsDir, 'windows') : path.join(targetDir, 'windows');

  fs.mkdirSync(outAssets, { recursive: true });
  fs.mkdirSync(outRes, { recursive: true });
  fs.mkdirSync(outIos, { recursive: true });
  fs.mkdirSync(outSrc, { recursive: true });
  fs.mkdirSync(outWindows, { recursive: true });

  // 1. Inlining SVG
  console.log('--- 1. Inlining vectoriel SVG ---');
  const inlinedIconSvgSharp = inlineSvgStyles(rawIconSvg);
  const inlinedFgSvgSharp = inlineSvgStyles(rawFgSvg);
  const inlinedIconSvgApp = inlineSvgStylesForApp(rawIconSvg);
  const inlinedFgSvgApp = inlineSvgStylesForApp(rawFgSvg);

  fs.writeFileSync(path.join(outAssets, `${iconBaseName}_inlined.svg`), inlinedIconSvgSharp, 'utf8');
  fs.writeFileSync(path.join(outAssets, `${iconBaseName}_foreground_inlined.svg`), inlinedFgSvgSharp, 'utf8');
  console.log(`✓ ${iconBaseName}_inlined.svg`);
  console.log(`✓ ${iconBaseName}_foreground_inlined.svg`);

  // 2. Export PNG 1024x1024
  console.log('\n--- 2. Génération des masters PNG 1024x1024 ---');
  const iconPngBuffer = await sharp(Buffer.from(rawIconSvg))
    .resize(1024, 1024, { fit: 'contain' })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(outAssets, `${iconBaseName}.png`), iconPngBuffer);
  console.log(`✓ ${iconBaseName}.png (1024x1024)`);

  const fgPngBuffer = await sharp(Buffer.from(rawFgSvg))
    .resize(1024, 1024, { fit: 'contain' })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(outAssets, `${iconBaseName}_foreground.png`), fgPngBuffer);
  console.log(`✓ ${iconBaseName}_foreground.png (1024x1024)`);

  // Trim exact de l'arche
  const trimmedArchResult = await sharp(fgPngBuffer).trim().toBuffer({ resolveWithObject: true });
  const trimmedArchBuf = trimmedArchResult.data;
  const archW = trimmedArchResult.info.width;
  const archH = trimmedArchResult.info.height;
  console.log(`✓ Arche découpée : ${archW}x${archH} px (trim automatique)`);

  // 3. Adaptive Icon
  console.log('\n--- 3. Génération adaptive-icon.png (Expo / Android) ---');
  const adaptiveTargetH = Math.round(1024 * 0.45);
  const adaptiveTargetW = Math.round(adaptiveTargetH * (archW / archH));
  const adaptiveArchResized = await sharp(trimmedArchBuf)
    .resize(adaptiveTargetW, adaptiveTargetH, { fit: 'contain' })
    .toBuffer();
  const adaptiveX = Math.round((1024 - adaptiveTargetW) / 2);
  const adaptiveY = Math.round((1024 - adaptiveTargetH) / 2);

  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: adaptiveArchResized, left: adaptiveX, top: adaptiveY }])
    .png()
    .toFile(path.join(outAssets, 'adaptive-icon.png'));
  console.log(`✓ adaptive-icon.png (1024x1024, zone utile 45% = ${adaptiveTargetW}x${adaptiveTargetH})`);

  // 4. Splash screen PNG
  const splashOutName = isNewNaming ? 'walasr_splash.png' : 'mihrab_splash.png';
  console.log(`\n--- 4. Génération ${splashOutName} (Expo Splash Screen) ---`);
  const splashTargetH = Math.round(1024 * 0.48);
  const splashTargetW = Math.round(splashTargetH * (archW / archH));
  const splashArchResized = await sharp(trimmedArchBuf)
    .resize(splashTargetW, splashTargetH, { fit: 'contain' })
    .toBuffer();
  const splashX = Math.round((1024 - splashTargetW) / 2);
  const splashY = Math.round((1024 - splashTargetH) / 2);

  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: bgColor,
    },
  })
    .composite([{ input: splashArchResized, left: splashX, top: splashY }])
    .png()
    .toFile(path.join(outAssets, splashOutName));
  const splashSvgName = isNewNaming ? 'walasr_splash.png' : 'mihrab_splash.png';
  console.log(`✓ ${splashSvgName} (1024x1024, fond ${bgColor}, arche 48% = ${splashTargetW}x${splashTargetH})`);

  // 5. Notifications & Favicon
  console.log('\n--- 5. Notifications & Favicons ---');
  const notifIconBaseName = isNewNaming ? 'walasr-notification' : '01_mihrab-notification';
  if (rawNotifSvg) {
    const notifSvgBuf = Buffer.from(rawNotifSvg);
    await sharp(notifSvgBuf)
      .resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(outAssets, 'notification-icon.png'));

    await sharp(notifSvgBuf)
      .resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(outAssets, `${notifIconBaseName}-icon.png`));

    const destNotifSvg = path.join(outAssets, `${notifIconBaseName}.svg`);
    if (SOURCE_NOTIFICATION_SVG !== destNotifSvg) {
      fs.copyFileSync(SOURCE_NOTIFICATION_SVG, destNotifSvg);
    }
    console.log(`✓ notification-icon.png (192px), ${notifIconBaseName}-icon.png (96px), SVG`);
  }

  fs.writeFileSync(path.join(outAssets, 'favicon.svg'), rawIconSvg, 'utf8');
  await sharp(iconPngBuffer)
    .resize(192, 192, { fit: 'contain' })
    .png()
    .toFile(path.join(outAssets, 'favicon.png'));
  console.log(`✓ favicon.svg et favicon.png (192px)`);

  // 6. Support Windows (.ico et notifications)
  console.log('\n--- 6. Support Icônes Windows (.ico et toast notification) ---');
  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const faviconPngs = await Promise.all(icoSizes.map((s) => sharp(iconPngBuffer).resize(s, s).png().toBuffer()));
  const faviconIcoBuf = createIco(faviconPngs, icoSizes);
  fs.writeFileSync(path.join(outAssets, 'favicon.ico'), faviconIcoBuf);
  fs.writeFileSync(path.join(outWindows, 'icon.ico'), faviconIcoBuf);

  if (rawNotifSvg) {
    const notifIcoPngs = await Promise.all(
      icoSizes.map((s) =>
        sharp(Buffer.from(rawNotifSvg))
          .resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png()
          .toBuffer()
      )
    );
    const notifIcoBuf = createIco(notifIcoPngs, icoSizes);
    fs.writeFileSync(path.join(outAssets, 'notification-icon.ico'), notifIcoBuf);
    fs.writeFileSync(path.join(outWindows, 'notification-icon.ico'), notifIcoBuf);

    await sharp(Buffer.from(rawNotifSvg))
      .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(outWindows, 'notification_icon.png'));

    await sharp(Buffer.from(rawNotifSvg))
      .resize(48, 48, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(outWindows, 'notification_icon_48.png'));
    console.log(`✓ notification-icon.ico, favicon.ico et assets/windows/notification_icon*.png`);
  }

  // 7. Arborescence Android
  console.log('\n--- 7. Arborescence Android (res/mipmap-* et res/drawable-*) ---');
  for (const density of DENSITIES) {
    const dDir = path.join(outRes, density.folder);
    fs.mkdirSync(dDir, { recursive: true });

    // ic_launcher.png
    await sharp(iconPngBuffer)
      .resize(density.iconSize, density.iconSize, { fit: 'contain' })
      .png()
      .toFile(path.join(dDir, 'ic_launcher.png'));

    // ic_launcher_round.png
    const radius = density.iconSize / 2;
    const circleSvg = Buffer.from(
      `<svg width="${density.iconSize}" height="${density.iconSize}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#ffffff"/></svg>`
    );
    await sharp(iconPngBuffer)
      .resize(density.iconSize, density.iconSize, { fit: 'cover' })
      .composite([{ input: circleSvg, blend: 'dest-in' }])
      .png()
      .toFile(path.join(dDir, 'ic_launcher_round.png'));

    // ic_launcher_foreground.webp & .png
    const fgTargetH = Math.round(density.foregroundSize * 0.45);
    const fgTargetW = Math.round(fgTargetH * (archW / archH));
    const fgResized = await sharp(trimmedArchBuf)
      .resize(fgTargetW, fgTargetH, { fit: 'contain' })
      .toBuffer();
    const fgX = Math.round((density.foregroundSize - fgTargetW) / 2);
    const fgY = Math.round((density.foregroundSize - fgTargetH) / 2);

    const fgCanvas = sharp({
      create: {
        width: density.foregroundSize,
        height: density.foregroundSize,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    }).composite([{ input: fgResized, left: fgX, top: fgY }]);

    // ic_launcher_foreground — webp uniquement (Android traite .png et .webp comme la même ressource → doublon si les deux existent)
    await fgCanvas.clone().webp({ quality: 100, lossless: true }).toFile(path.join(dDir, 'ic_launcher_foreground.webp'));
    // Supprimer un éventuel .png résiduel d'une ancienne génération
    const legacyFgPng = path.join(dDir, 'ic_launcher_foreground.png');
    if (fs.existsSync(legacyFgPng)) fs.unlinkSync(legacyFgPng);
    console.log(`✓ ${density.folder} : standard, round, foreground.webp`);
  }

  // Splash drawables
  for (const splashDensity of SPLASH_DENSITIES) {
    const dDir = path.join(outRes, splashDensity.folder);
    fs.mkdirSync(dDir, { recursive: true });

    const targetH = Math.round(splashDensity.size * 0.48);
    const targetW = Math.round(targetH * (archW / archH));
    const resized = await sharp(trimmedArchBuf)
      .resize(targetW, targetH, { fit: 'contain' })
      .toBuffer();
    const posX = Math.round((splashDensity.size - targetW) / 2);
    const posY = Math.round((splashDensity.size - targetH) / 2);

    await sharp({
      create: {
        width: splashDensity.size,
        height: splashDensity.size,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: resized, left: posX, top: posY }])
      .png()
      .toFile(path.join(dDir, 'splashscreen_logo.png'));
  }
  console.log(`✓ Drawables splashscreen_logo.png pour toutes les densités`);

  // Notifications drawables
  if (rawNotifSvg) {
    const notifSvgBuf = Buffer.from(rawNotifSvg);
    for (const notifDensity of NOTIFICATION_DENSITIES) {
      const dDir = path.join(outRes, notifDensity.folder);
      fs.mkdirSync(dDir, { recursive: true });

      await sharp(notifSvgBuf)
        .resize(notifDensity.size, notifDensity.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(dDir, 'notification_icon.png'));
    }
    console.log(`✓ Drawables notification_icon.png pour toutes les densités`);
  }

  // Adaptive XML
  const anydpiDir = path.join(outRes, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/iconBackground"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

  // colors.xml — TOUJOURS merger si le fichier existe, jamais écraser (colorPrimary et autres couleurs doivent être préservées)
  const valuesDir = path.join(outRes, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  const colorsXmlPath = path.join(valuesDir, 'colors.xml');
  if (fs.existsSync(colorsXmlPath)) {
    // Merger : injecter ou mettre à jour uniquement iconBackground
    let existingColors = fs.readFileSync(colorsXmlPath, 'utf8');
    if (!existingColors.includes('name="iconBackground"')) {
      existingColors = existingColors.replace(
        '</resources>',
        `  <color name="iconBackground">${bgColor}</color>\n</resources>`
      );
    } else {
      existingColors = existingColors.replace(
        /<color name="iconBackground">.*?<\/color>/,
        `<color name="iconBackground">${bgColor}</color>`
      );
    }
    fs.writeFileSync(colorsXmlPath, existingColors, 'utf8');
  } else {
    // Nouveau fichier (dossier de sortie isolé vide) — écriture minimale
    fs.writeFileSync(
      colorsXmlPath,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="iconBackground">${bgColor}</color>\n</resources>\n`,
      'utf8'
    );
  }
  console.log(`✓ mipmap-anydpi-v26 XML et values/colors.xml (iconBackground = ${bgColor})`);


  // 8. iOS AppIcon.appiconset
  console.log('\n--- 8. Arborescence iOS (AppIcon.appiconset) ---');
  for (const item of IOS_ICON_SPECS) {
    await sharp(iconPngBuffer)
      .resize(item.size, item.size, { fit: 'contain' })
      .png()
      .toFile(path.join(outIos, item.name));
  }
  const contentsJson = {
    images: IOS_ICON_SPECS.map((item) => ({
      filename: item.name,
      idiom: item.idiom,
      scale: item.scale,
      size: item.ptSize,
    })),
    info: {
      author: 'xcode',
      version: 1,
    },
  };
  fs.writeFileSync(path.join(outIos, 'Contents.json'), JSON.stringify(contentsJson, null, 2), 'utf8');
  console.log(`✓ 18 icônes iOS + Contents.json`);

  // 9. TypeScript SVG constants (walasrSvg.ts or mihrabSvg.ts)
  console.log(`\n--- 9. Intégration TypeScript react-native-svg (${tsFileName}) ---`);
  const svgTsContent = `// Auto-generated by generate-app-icons — ne pas modifier manuellement
// Source : ${path.basename(SOURCE_ICON_SVG)}
export const ${svgConstPrefix}_SVG_INLINED = ${JSON.stringify(inlinedIconSvgApp)};
export const ${svgConstPrefix}_FOREGROUND_SVG_INLINED = ${JSON.stringify(inlinedFgSvgApp)};
`;
  fs.writeFileSync(path.join(outSrc, tsFileName), svgTsContent, 'utf8');
  // Also write the other name for compatibility if using new naming
  if (isNewNaming) {
    // Write legacy mihrabSvg.ts re-exporting from walasrSvg.ts for smooth migration
    const legacyContent = `// Auto-generated compatibility shim — utiliser walasrSvg.ts directement\nexport { WALASR_SVG_INLINED as MIHRAB_SVG_INLINED, WALASR_FOREGROUND_SVG_INLINED as MIHRAB_FOREGROUND_SVG_INLINED } from './walasrSvg';\n`;
    fs.writeFileSync(path.join(outSrc, 'mihrabSvg.ts'), legacyContent, 'utf8');
    console.log(`✓ ${tsFileName} + shim de compatibilité mihrabSvg.ts`);
  } else {
    console.log(`✓ ${tsFileName}`);
  }

  console.log('\n=================================================================');
  console.log('✅ Opération terminée avec succès à 100% !');
  console.log('=================================================================\n');
}

generate().catch((err) => {
  console.error('❌ Erreur lors de la génération :', err);
  process.exit(1);
});
