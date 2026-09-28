import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root directories
const rootDir = path.resolve(__dirname, '..');
const assetsDir = path.join(rootDir, 'assets');
const resDir = path.join(rootDir, 'android/app/src/main/res');
const srcAssetsDir = path.join(rootDir, 'src/assets');
const windowsAssetsDir = path.join(assetsDir, 'windows');
const iosAppIconDir = path.join(assetsDir, 'ios/AppIcon.appiconset');

// Source files
const SOURCE_ICON_SVG = path.join(assetsDir, '01_mihrab.svg');
const SOURCE_FOREGROUND_SVG = path.join(assetsDir, '01_mihrab_foreground.svg');
const SOURCE_NOTIFICATION_SVG = path.join(assetsDir, '01_mihrab-notification.svg');

const BG_COLOR = '#0F4D44';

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
  // iPad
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

/**
 * Encode multiple PNG buffers into a standard Windows .ICO file
 */
function createIco(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;

  for (let i = 0; i < count; i++) {
    const size = sizes[i];
    const buf = pngBuffers[i];
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // color count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(buf.length, 8); // image size
    entry.writeUInt32LE(offset, 12); // image offset
    dirEntries.push(entry);
    offset += buf.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers]);
}

/**
 * Inlining CSS styles for Sharp/librsvg
 */
function inlineSvgStyles(svgContent) {
  return _inlineSvgImpl(svgContent, false);
}

/**
 * Inlining CSS styles for react-native-svg (SvgXml)
 */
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

async function syncIcons() {
  console.log('======================================================================');
  console.log('       Wal-Asr — Synchronisation complète des icônes de production');
  console.log('======================================================================\n');

  if (!fs.existsSync(SOURCE_ICON_SVG)) {
    throw new Error(`Fichier source introuvable: ${SOURCE_ICON_SVG}`);
  }
  if (!fs.existsSync(SOURCE_FOREGROUND_SVG)) {
    throw new Error(`Fichier source foreground introuvable: ${SOURCE_FOREGROUND_SVG}`);
  }
  if (!fs.existsSync(SOURCE_NOTIFICATION_SVG)) {
    throw new Error(`Fichier notification SVG introuvable: ${SOURCE_NOTIFICATION_SVG}`);
  }

  const rawIconSvg = fs.readFileSync(SOURCE_ICON_SVG, 'utf8');
  const rawFgSvg = fs.readFileSync(SOURCE_FOREGROUND_SVG, 'utf8');
  const rawNotifSvg = fs.readFileSync(SOURCE_NOTIFICATION_SVG, 'utf8');

  // 1. Inlining SVG
  console.log('--- 1. Inlining vectoriel SVG ---');
  const inlinedIconSvgForSharp = inlineSvgStyles(rawIconSvg);
  const inlinedFgSvgForSharp = inlineSvgStyles(rawFgSvg);
  const inlinedIconSvgForApp = inlineSvgStylesForApp(rawIconSvg);
  const inlinedFgSvgForApp = inlineSvgStylesForApp(rawFgSvg);

  fs.writeFileSync(path.join(assetsDir, '01_mihrab_inlined.svg'), inlinedIconSvgForSharp, 'utf8');
  fs.writeFileSync(path.join(assetsDir, '01_mihrab_foreground_inlined.svg'), inlinedFgSvgForSharp, 'utf8');
  console.log(`✓ assets/01_mihrab_inlined.svg`);
  console.log(`✓ assets/01_mihrab_foreground_inlined.svg`);

  // 2. TypeScript react-native-svg
  console.log('\n--- 2. Génération TypeScript SvgXml (src/assets/mihrabSvg.ts) ---');
  if (!fs.existsSync(srcAssetsDir)) {
    fs.mkdirSync(srcAssetsDir, { recursive: true });
  }
  const mihrabSvgTsContent = `// Auto-generated by scripts/sync-app-icons.mjs
export const MIHRAB_SVG_INLINED = ${JSON.stringify(inlinedIconSvgForApp)};
export const MIHRAB_FOREGROUND_SVG_INLINED = ${JSON.stringify(inlinedFgSvgForApp)};
`;
  fs.writeFileSync(path.join(srcAssetsDir, 'mihrabSvg.ts'), mihrabSvgTsContent, 'utf8');
  console.log(`✓ src/assets/mihrabSvg.ts`);

  // 3. Masters PNG 1024x1024
  console.log('\n--- 3. Génération des masters PNG racine (assets/) ---');
  const sourceIconBuf = await sharp(Buffer.from(rawIconSvg))
    .resize(1024, 1024, { fit: 'contain' })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(assetsDir, '01_mihrab.png'), sourceIconBuf);
  console.log(`✓ assets/01_mihrab.png (1024x1024)`);

  const sourceFgBuf = await sharp(Buffer.from(rawFgSvg))
    .resize(1024, 1024, { fit: 'contain' })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(assetsDir, '01_mihrab_foreground.png'), sourceFgBuf);
  console.log(`✓ assets/01_mihrab_foreground.png (1024x1024)`);

  // Auto-trim dynamique de l'arche du foreground
  const trimmedArchResult = await sharp(sourceFgBuf).trim().toBuffer({ resolveWithObject: true });
  const trimmedFgArchBuf = trimmedArchResult.data;
  const archW = trimmedArchResult.info.width;
  const archH = trimmedArchResult.info.height;
  console.log(`✓ Arche découpée : ${archW}x${archH} px (trim dynamique)`);
  fs.writeFileSync(path.join(assetsDir, '01_mihrab_arch.png'), trimmedFgArchBuf);
  console.log(`✓ assets/01_mihrab_arch.png (${archW}x${archH})`);

  // 4. Adaptive icon Expo
  console.log('\n--- 4. Génération adaptive-icon.png (Expo Android) ---');
  const adaptiveTargetH = Math.round(1024 * 0.45); // 45% = 461px
  const adaptiveTargetW = Math.round(adaptiveTargetH * (archW / archH));
  const innerBuf = await sharp(trimmedFgArchBuf)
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
    .composite([{ input: innerBuf, left: adaptiveX, top: adaptiveY }])
    .png()
    .toFile(path.join(assetsDir, 'adaptive-icon.png'));
  console.log(`✓ assets/adaptive-icon.png (1024x1024, arche ${adaptiveTargetW}x${adaptiveTargetH})`);

  // 5. mihrab_splash.png
  console.log('\n--- 5. Génération mihrab_splash.png (Expo Splash Screen) ---');
  const splashH = Math.round(1024 * 0.58); // 58% = 594px
  const splashW = Math.round(splashH * (archW / archH));
  const splashFgBuf = await sharp(trimmedFgArchBuf)
    .resize(splashW, splashH, { fit: 'contain' })
    .toBuffer();

  const splashX = Math.round((1024 - splashW) / 2);
  const splashY = Math.round((1024 - splashH) / 2);

  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: BG_COLOR,
    },
  })
    .composite([{ input: splashFgBuf, left: splashX, top: splashY }])
    .png()
    .toFile(path.join(assetsDir, 'mihrab_splash.png'));
  console.log(`✓ assets/mihrab_splash.png (1024x1024, fond ${BG_COLOR}, arche ${splashW}x${splashH})`);

  // 6. Notifications & Favicons
  console.log('\n--- 6. Notifications (Mobile & Windows) et Favicons ---');
  await sharp(Buffer.from(rawNotifSvg))
    .resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(assetsDir, 'notification-icon.png'));

  await sharp(Buffer.from(rawNotifSvg))
    .resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(assetsDir, '01_mihrab-notification-icon.png'));

  fs.writeFileSync(path.join(assetsDir, 'favicon.svg'), rawIconSvg, 'utf8');
  await sharp(sourceIconBuf)
    .resize(192, 192, { fit: 'contain' })
    .png()
    .toFile(path.join(assetsDir, 'favicon.png'));
  console.log(`✓ notification-icon.png, 01_mihrab-notification-icon.png, favicon.svg/png`);

  // 7. Support Icônes Windows (Toast notification, Tray, Favicon.ico)
  console.log('\n--- 7. Génération des icônes Windows (.ico et toast notification) ---');
  fs.mkdirSync(windowsAssetsDir, { recursive: true });

  const icoSizes = [16, 24, 32, 48, 64, 128, 256];

  // A. Favicon multi-résolution .ico
  const faviconPngs = await Promise.all(icoSizes.map((s) => sharp(sourceIconBuf).resize(s, s).png().toBuffer()));
  const faviconIcoBuf = createIco(faviconPngs, icoSizes);
  fs.writeFileSync(path.join(assetsDir, 'favicon.ico'), faviconIcoBuf);
  fs.writeFileSync(path.join(windowsAssetsDir, 'icon.ico'), faviconIcoBuf);
  console.log(`✓ assets/favicon.ico et assets/windows/icon.ico`);

  // B. Icône de notification Windows (silhouette blanche haute résolution + .ico)
  const notifIcoPngs = await Promise.all(
    icoSizes.map((s) =>
      sharp(Buffer.from(rawNotifSvg))
        .resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer()
    )
  );
  const notifIcoBuf = createIco(notifIcoPngs, icoSizes);
  fs.writeFileSync(path.join(assetsDir, 'notification-icon.ico'), notifIcoBuf);
  fs.writeFileSync(path.join(windowsAssetsDir, 'notification-icon.ico'), notifIcoBuf);

  // PNGs haute fidélité pour Windows Toast Notifications
  await sharp(Buffer.from(rawNotifSvg))
    .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(windowsAssetsDir, 'notification_icon.png'));

  await sharp(Buffer.from(rawNotifSvg))
    .resize(48, 48, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(windowsAssetsDir, 'notification_icon_48.png'));
  console.log(`✓ assets/notification-icon.ico et assets/windows/notification_icon*.png`);

  // 8. Icônes Android Mipmaps
  console.log('\n--- 8. Génération des icônes Android (res/mipmap-*) ---');
  for (const density of DENSITIES) {
    const targetDir = path.join(resDir, density.folder);
    fs.mkdirSync(targetDir, { recursive: true });

    // ic_launcher.png
    await sharp(sourceIconBuf)
      .resize(density.iconSize, density.iconSize, { fit: 'contain' })
      .png()
      .toFile(path.join(targetDir, 'ic_launcher.png'));

    // ic_launcher_round.png
    const radius = density.iconSize / 2;
    const circleSvg = Buffer.from(
      `<svg width="${density.iconSize}" height="${density.iconSize}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#ffffff"/></svg>`
    );
    await sharp(sourceIconBuf)
      .resize(density.iconSize, density.iconSize, { fit: 'cover' })
      .composite([{ input: circleSvg, blend: 'dest-in' }])
      .png()
      .toFile(path.join(targetDir, 'ic_launcher_round.png'));

    // ic_launcher_foreground.webp & .png
    const fgTargetH = Math.round(density.foregroundSize * 0.45);
    const fgTargetW = Math.round(fgTargetH * (archW / archH));
    const fgInnerBuf = await sharp(trimmedFgArchBuf)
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
    }).composite([{ input: fgInnerBuf, left: fgX, top: fgY }]);

    await fgCanvas.clone().webp({ quality: 100, lossless: true }).toFile(path.join(targetDir, 'ic_launcher_foreground.webp'));
    console.log(`✓ ${density.folder} : standard (${density.iconSize}px), round, foreground (${density.foregroundSize}px webp)`);
  }

  // 9. Splashscreen logo Android 12+
  console.log('\n--- 9. Génération des splashscreen_logo Android (res/drawable-*) ---');
  for (const density of SPLASH_DENSITIES) {
    const targetDir = path.join(resDir, density.folder);
    fs.mkdirSync(targetDir, { recursive: true });

    const targetH = Math.round(density.size * 0.55); // 55%
    const targetW = Math.round(targetH * (archW / archH));
    const resized = await sharp(trimmedFgArchBuf)
      .resize(targetW, targetH, { fit: 'contain' })
      .toBuffer();
    const posX = Math.round((density.size - targetW) / 2);
    const posY = Math.round((density.size - targetH) / 2);

    await sharp({
      create: {
        width: density.size,
        height: density.size,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: resized, left: posX, top: posY }])
      .png()
      .toFile(path.join(targetDir, 'splashscreen_logo.png'));
    console.log(`✓ ${density.folder}/splashscreen_logo.png (${density.size}x${density.size})`);
  }

  // 10. Icônes de notification Android
  console.log('\n--- 10. Génération des icônes de notification Android (res/drawable-*) ---');
  for (const density of NOTIFICATION_DENSITIES) {
    const targetDir = path.join(resDir, density.folder);
    fs.mkdirSync(targetDir, { recursive: true });

    await sharp(Buffer.from(rawNotifSvg))
      .resize(density.size, density.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(targetDir, 'notification_icon.png'));
    console.log(`✓ ${density.folder}/notification_icon.png (${density.size}x${density.size})`);
  }

  // 11. Configurations XML Android
  console.log('\n--- 11. Configuration Android Adaptive XML & Colors ---');
  const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/iconBackground"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

  const valuesDir = path.join(resDir, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  const colorsXmlPath = path.join(valuesDir, 'colors.xml');
  if (fs.existsSync(colorsXmlPath)) {
    let colorsXml = fs.readFileSync(colorsXmlPath, 'utf8');
    if (!colorsXml.includes('name="iconBackground"')) {
      colorsXml = colorsXml.replace('</resources>', `  <color name="iconBackground">${BG_COLOR}</color>\n</resources>`);
    } else {
      colorsXml = colorsXml.replace(/<color name="iconBackground">.*?<\/color>/, `<color name="iconBackground">${BG_COLOR}</color>`);
    }
    fs.writeFileSync(colorsXmlPath, colorsXml, 'utf8');
  }
  console.log(`✓ mipmap-anydpi-v26 XML et values/colors.xml (iconBackground = ${BG_COLOR})`);

  // 12. iOS AppIcon.appiconset
  console.log('\n--- 12. Génération des icônes iOS (assets/ios/AppIcon.appiconset) ---');
  fs.mkdirSync(iosAppIconDir, { recursive: true });
  for (const item of IOS_ICON_SPECS) {
    await sharp(sourceIconBuf)
      .resize(item.size, item.size, { fit: 'contain' })
      .png()
      .toFile(path.join(iosAppIconDir, item.name));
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
  fs.writeFileSync(path.join(iosAppIconDir, 'Contents.json'), JSON.stringify(contentsJson, null, 2), 'utf8');
  console.log(`✓ 18 icônes iOS + Contents.json`);

  console.log('\n======================================================================');
  console.log('✅ Synchronisation de toutes les icônes (Android, iOS, Windows, Expo) terminée !');
  console.log('======================================================================\n');
}

syncIcons().catch((err) => {
  console.error('❌ Erreur lors de la synchronisation des icônes :', err);
  process.exit(1);
});
