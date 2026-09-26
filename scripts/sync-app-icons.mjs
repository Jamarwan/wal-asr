import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root of wal-asr project
const rootDir = path.resolve(__dirname, '..');
const assetsDir = path.join(rootDir, 'assets');
const resDir = path.join(rootDir, 'android/app/src/main/res');
const srcAssetsDir = path.join(rootDir, 'src/assets');

const SOURCE_ICON_PNG = path.join(assetsDir, '01_mihrab.png');
const SOURCE_ICON_SVG = path.join(assetsDir, '01_mihrab.svg');
const SOURCE_FOREGROUND_PNG = path.join(assetsDir, '01_mihrab_foreground.png');
const SOURCE_FOREGROUND_SVG = path.join(assetsDir, '01_mihrab_foreground.svg');
const SOURCE_NOTIFICATION_SVG = path.join(assetsDir, '01_mihrab-notification.svg');
const SOURCE_FAVICON_SVG = path.join(assetsDir, 'favicon.svg');

const DENSITIES = [
  { folder: 'mipmap-mdpi', iconSize: 48, foregroundSize: 108 },
  { folder: 'mipmap-hdpi', iconSize: 72, foregroundSize: 162 },
  { folder: 'mipmap-xhdpi', iconSize: 96, foregroundSize: 216 },
  { folder: 'mipmap-xxhdpi', iconSize: 144, foregroundSize: 324 },
  { folder: 'mipmap-xxxhdpi', iconSize: 192, foregroundSize: 432 },
];

const NOTIFICATION_DENSITIES = [
  { folder: 'drawable-mdpi', size: 24 },
  { folder: 'drawable-hdpi', size: 36 },
  { folder: 'drawable-xhdpi', size: 48 },
  { folder: 'drawable-xxhdpi', size: 72 },
  { folder: 'drawable-xxxhdpi', size: 96 },
];

/**
 * Pour Sharp/librsvg (génération PNG/WebP) :
 * mix-blend-mode dans style="..." car librsvg ignore l'attribut XML direct.
 */
function inlineSvgStyles(svgContent) {
  return _inlineSvgImpl(svgContent, false);
}

/**
 * Pour react-native-svg (SvgXml) :
 * mix-blend-mode comme attribut XML direct car SvgXml ne parse pas le CSS style.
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
    const selectors = ruleMatch[1].split(',').map(s => s.trim());
    const declarations = ruleMatch[2].split(';').map(d => d.trim()).filter(Boolean);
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
  console.log('=== Synchronisation complète des icônes pour Wal-asr ===\n');

  if (!fs.existsSync(SOURCE_ICON_PNG)) {
    throw new Error(`Fichier source introuvable: ${SOURCE_ICON_PNG}`);
  }
  if (!fs.existsSync(SOURCE_ICON_SVG)) {
    throw new Error(`Fichier source SVG introuvable: ${SOURCE_ICON_SVG}`);
  }
  if (!fs.existsSync(SOURCE_FOREGROUND_PNG)) {
    throw new Error(`Fichier foreground PNG source introuvable: ${SOURCE_FOREGROUND_PNG}`);
  }
  if (!fs.existsSync(SOURCE_FOREGROUND_SVG)) {
    throw new Error(`Fichier foreground SVG source introuvable: ${SOURCE_FOREGROUND_SVG}`);
  }
  if (!fs.existsSync(SOURCE_NOTIFICATION_SVG)) {
    throw new Error(`Fichier notification SVG source introuvable: ${SOURCE_NOTIFICATION_SVG}`);
  }

  // 1. Synchronisation et inlining des SVG dans assets/ et src/assets/mihrabSvg.ts
  console.log('--- 1. Synchronisation vectorielle SVG (Privilège SVG pour Splash Screen) ---');
  
  // A. Fichiers SVG sources déjà dans assets/
  console.log(`✓ Fichiers SVG sources trouvés`);

  // B. Génération des versions inlinées pour react-native-svg
  const rawIconSvg = fs.readFileSync(SOURCE_ICON_SVG, 'utf8');
  // Dériver le foreground SVG directement de 01_mihrab.svg (sans rect de fond, avec viewBox 3:4 centré et marge de respiration)
  const rawFgSvg = rawIconSvg
    .replace(/<rect[^>]+>/, '')
    .replace(/viewBox="0 0 1024 1024"/, 'viewBox="197 92 630 840"');
  fs.writeFileSync(SOURCE_FOREGROUND_SVG, rawFgSvg, 'utf8');

  // Pour les fichiers .svg inlinés (utilisés par Sharp/librsvg pour génération PNG)
  const inlinedIconSvgForSharp = inlineSvgStyles(rawIconSvg);
  const inlinedFgSvgForSharp = inlineSvgStyles(rawFgSvg);

  // Pour mihrabSvg.ts (utilisé par react-native-svg / SvgXml dans l'app)
  const inlinedIconSvgForApp = inlineSvgStylesForApp(rawIconSvg);
  const inlinedFgSvgForApp = inlineSvgStylesForApp(rawFgSvg);

  const destIconInlinedSvg = path.join(assetsDir, '01_mihrab_inlined.svg');
  const destFgInlinedSvg = path.join(assetsDir, '01_mihrab_foreground_inlined.svg');
  fs.writeFileSync(destIconInlinedSvg, inlinedIconSvgForSharp, 'utf8');
  fs.writeFileSync(destFgInlinedSvg, inlinedFgSvgForSharp, 'utf8');
  console.log(`✓ Généré ${destIconInlinedSvg} (Sharp)`);
  console.log(`✓ Généré ${destFgInlinedSvg} (Sharp)`);

  // C. Génération de src/assets/mihrabSvg.ts
  if (!fs.existsSync(srcAssetsDir)) {
    fs.mkdirSync(srcAssetsDir, { recursive: true });
  }
  const mihrabSvgTsContent = `// Auto-generated by scripts/sync-app-icons.mjs
export const MIHRAB_SVG_INLINED = ${JSON.stringify(inlinedIconSvgForApp)};
export const MIHRAB_FOREGROUND_SVG_INLINED = ${JSON.stringify(inlinedFgSvgForApp)};
`;
  fs.writeFileSync(path.join(srcAssetsDir, 'mihrabSvg.ts'), mihrabSvgTsContent, 'utf8');
  console.log(`✓ Mis à jour ${path.join(srcAssetsDir, 'mihrabSvg.ts')} (react-native-svg)`);
  // 2. Génération des assets racine Expo (assets/)
  console.log('\n--- 2. Génération des assets racine Expo (assets/) ---');
  const sourceIconBuf = fs.readFileSync(SOURCE_ICON_PNG);
  const expoIconPath = path.join(assetsDir, '01_mihrab.png');
  await sharp(sourceIconBuf)
    .resize(1024, 1024, { fit: 'contain' })
    .png()
    .toFile(expoIconPath);
  console.log(`✓ Généré ${expoIconPath} (1024x1024)`);

  // Découpe précise de l'arche du foreground (340x453 px)
  const trimmedFgArchBuf = await sharp(SOURCE_FOREGROUND_PNG)
    .extract({ left: 342, top: 285, width: 340, height: 453 })
    .png()
    .toBuffer();

  const expoAdaptivePath = path.join(assetsDir, 'adaptive-icon.png');
  const adaptiveTargetH = Math.round(1024 * 0.45); // 461px (équilibré à 45% de la zone utile)
  const adaptiveTargetW = Math.round(adaptiveTargetH * (340 / 453));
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
    .toFile(expoAdaptivePath);
  console.log(`✓ Généré ${expoAdaptivePath} (1024x1024 avec arche équilibrée 45%)`);

  // Génération de mihrab_splash.png (1024x1024 avec fond #0F4D44 et foreground centré à 48% pour masque circulaire Android 12)
  const splashPath = path.join(assetsDir, 'mihrab_splash.png');
  const splashH = Math.round(1024 * 0.48);
  const splashW = Math.round(splashH * (340 / 453));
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
      background: '#0F4D44',
    },
  })
    .composite([{ input: splashFgBuf, left: splashX, top: splashY }])
    .png()
    .toFile(splashPath);
  console.log(`✓ Généré ${splashPath} (1024x1024 fond #0F4D44)`);

  const expoNotifPath = path.join(assetsDir, 'notification-icon.png');
  await sharp(Buffer.from(fs.readFileSync(SOURCE_NOTIFICATION_SVG, 'utf8')))
    .resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(expoNotifPath);
  console.log(`✓ Généré ${expoNotifPath} (192x192 depuis SVG)`);

  // 3. Génération des icônes Android mipmap (standard, ronde, adaptative)
  console.log('\n--- 3. Génération des icônes Android mipmap (res/mipmap-*) ---');
  for (const density of DENSITIES) {
    const targetDir = path.join(resDir, density.folder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // A. ic_launcher.webp (standard icon)
    const launcherWebp = path.join(targetDir, 'ic_launcher.webp');
    await sharp(sourceIconBuf)
      .resize(density.iconSize, density.iconSize, { fit: 'contain' })
      .webp({ quality: 100, lossless: true })
      .toFile(launcherWebp);

    const oldLauncherPng = path.join(targetDir, 'ic_launcher.png');
    if (fs.existsSync(oldLauncherPng)) {
      fs.unlinkSync(oldLauncherPng);
    }
    console.log(`✓ Généré ${launcherWebp} (${density.iconSize}x${density.iconSize})`);

    // B. ic_launcher_round.webp (circular icon)
    const roundWebp = path.join(targetDir, 'ic_launcher_round.webp');
    const radius = density.iconSize / 2;
    const circleSvg = Buffer.from(
      `<svg width="${density.iconSize}" height="${density.iconSize}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#ffffff"/></svg>`
    );
    await sharp(sourceIconBuf)
      .resize(density.iconSize, density.iconSize, { fit: 'cover' })
      .composite([{ input: circleSvg, blend: 'dest-in' }])
      .webp({ quality: 100, lossless: true })
      .toFile(roundWebp);

    const oldRoundPng = path.join(targetDir, 'ic_launcher_round.png');
    if (fs.existsSync(oldRoundPng)) {
      fs.unlinkSync(oldRoundPng);
    }
    console.log(`✓ Généré ${roundWebp} (${density.iconSize}x${density.iconSize})`);

    // C. ic_launcher_foreground.webp (adaptive icon foreground centré à 45% de la zone utile pour un équilibre parfait)
    const foregroundWebp = path.join(targetDir, 'ic_launcher_foreground.webp');
    const fgTargetH = Math.round(density.foregroundSize * 0.45);
    const fgTargetW = Math.round(fgTargetH * (340 / 453));
    const fgInnerBuf = await sharp(trimmedFgArchBuf)
      .resize(fgTargetW, fgTargetH, { fit: 'contain' })
      .toBuffer();

    const fgX = Math.round((density.foregroundSize - fgTargetW) / 2);
    const fgY = Math.round((density.foregroundSize - fgTargetH) / 2);

    await sharp({
      create: {
        width: density.foregroundSize,
        height: density.foregroundSize,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: fgInnerBuf, left: fgX, top: fgY }])
      .webp({ quality: 100, lossless: true })
      .toFile(foregroundWebp);

    const oldFgPng = path.join(targetDir, 'ic_launcher_foreground.png');
    if (fs.existsSync(oldFgPng)) {
      fs.unlinkSync(oldFgPng);
    }
    console.log(`✓ Généré ${foregroundWebp} (${density.foregroundSize}x${density.foregroundSize})`);
  }

  // 3b. Génération des splashscreen_logo.png (res/drawable-*)
  console.log('\n--- 3b. Génération des splashscreen_logo Android (res/drawable-*) ---');
  const SPLASH_DENSITIES = [
    { folder: 'drawable-mdpi', size: 160 },
    { folder: 'drawable-hdpi', size: 240 },
    { folder: 'drawable-xhdpi', size: 320 },
    { folder: 'drawable-xxhdpi', size: 480 },
    { folder: 'drawable-xxxhdpi', size: 640 },
  ];
  for (const density of SPLASH_DENSITIES) {
    const targetDir = path.join(resDir, density.folder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    const splashLogoPath = path.join(targetDir, 'splashscreen_logo.png');
    // Taille à 48% pour s'inscrire à 100% dans le masque circulaire Android 12+ (diamètre 66%) sans rognage
    const targetH = Math.round(density.size * 0.48);
    const targetW = Math.round(targetH * (340 / 453));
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
      .toFile(splashLogoPath);
    console.log(`✓ Généré ${splashLogoPath} (${density.size}x${density.size})`);
  }

  // 4. Configuration des icônes adaptatives XML Android 8.0+ (mipmap-anydpi-v26)
  console.log('\n--- 4. Configuration Android Adaptive Icons (mipmap-anydpi-v26) ---');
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
  console.log(`✓ Généré ${path.join(anydpiDir, 'ic_launcher.xml')}`);
  console.log(`✓ Généré ${path.join(anydpiDir, 'ic_launcher_round.xml')}`);

  // 5. Synchronisation de colors.xml pour iconBackground
  const valuesDir = path.join(resDir, 'values');
  const colorsXmlPath = path.join(valuesDir, 'colors.xml');
  if (fs.existsSync(colorsXmlPath)) {
    let colorsXml = fs.readFileSync(colorsXmlPath, 'utf8');
    if (!colorsXml.includes('name="iconBackground"')) {
      colorsXml = colorsXml.replace(
        '</resources>',
        '  <color name="iconBackground">#0F4D44</color>\n</resources>'
      );
      fs.writeFileSync(colorsXmlPath, colorsXml, 'utf8');
      console.log(`✓ Ajouté <color name="iconBackground">#0F4D44</color> dans ${colorsXmlPath}`);
    } else {
      colorsXml = colorsXml.replace(
        /<color name="iconBackground">.*?<\/color>/,
        '<color name="iconBackground">#0F4D44</color>'
      );
      fs.writeFileSync(colorsXmlPath, colorsXml, 'utf8');
      console.log(`✓ Mis à jour iconBackground = #0F4D44 dans ${colorsXmlPath}`);
    }
  }

  // 6. Génération des icônes de notification (drawable-*)
  console.log('\n--- 5. Génération des icônes de notification Android (res/drawable-*) ---');
  for (const density of NOTIFICATION_DENSITIES) {
    const targetDir = path.join(resDir, density.folder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const notifPath = path.join(targetDir, 'notification_icon.png');
    await sharp(Buffer.from(fs.readFileSync(SOURCE_NOTIFICATION_SVG, 'utf8')))
      .resize(density.size, density.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(notifPath);
    console.log(`✓ Généré ${notifPath} (${density.size}x${density.size} depuis SVG)`);
  }

  // 7. Génération du jeu complet d'icônes iOS (assets/ios/AppIcon.appiconset + Contents.json)
  console.log('\n--- 6. Génération des icônes iOS (assets/ios/AppIcon.appiconset) ---');
  const iosAppIconDir = path.join(assetsDir, 'ios/AppIcon.appiconset');
  fs.mkdirSync(iosAppIconDir, { recursive: true });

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

  for (const item of IOS_ICON_SPECS) {
    const outPath = path.join(iosAppIconDir, item.name);
    await sharp(sourceIconBuf)
      .resize(item.size, item.size, { fit: 'contain' })
      .png()
      .toFile(outPath);
  }
  console.log(`✓ Généré ${IOS_ICON_SPECS.length} icônes iOS dans ${iosAppIconDir}`);

  // Générer le Contents.json Xcode
  const contentsJson = {
    images: IOS_ICON_SPECS.map(item => ({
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
  console.log(`✓ Généré ${path.join(iosAppIconDir, 'Contents.json')}`);

  console.log('\n=== Synchronisation des icônes et SVG terminée avec succès à 100% (Android + iOS) ! ===\n');
}

syncIcons().catch((err) => {
  console.error('Erreur lors de la synchronisation des icônes:', err);
  process.exit(1);
});
