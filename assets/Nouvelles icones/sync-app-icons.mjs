import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { convertir } = require('../plugins/svgVersVectorDrawable.js');

const ICON_CONFIGS = [
  {
    name: 'client',
    appDir: 'apps/client',
    sourceIcon: 'apps/client/assets/icon.png',
    sourceAdaptive: 'apps/client/assets/adaptive-icon.png',
    sourceNotificationIcon: 'apps/client/assets/notification-icon.png',
  },
  {
    name: 'driver',
    appDir: 'apps/driver',
    sourceIcon: 'apps/driver/assets/icon.png',
    sourceAdaptive: 'apps/driver/assets/adaptive-icon.png',
    sourceNotificationIcon: 'apps/driver/assets/notification-icon.png',
  },
  {
    name: 'supplier',
    appDir: 'apps/supplier',
    sourceIcon: 'apps/supplier/assets/icon.png',
    sourceAdaptive: 'apps/supplier/assets/adaptive-icon.png',
    sourceNotificationIcon: 'apps/supplier/assets/notification-icon.png',
  },
];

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

async function syncIcons() {
  for (const config of ICON_CONFIGS) {
    console.log(`\n=== Generating Android icons for ${config.name} ===`);
    const resDir = path.join(config.appDir, 'android/app/src/main/res');

    if (!fs.existsSync(resDir)) {
      console.warn(`Resource dir does not exist: ${resDir}`);
      continue;
    }

    for (const density of DENSITIES) {
      const targetDir = path.join(resDir, density.folder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // 1. ic_launcher.webp (standard icon)
      const launcherPath = path.join(targetDir, 'ic_launcher.webp');
      await sharp(config.sourceIcon)
        .resize(density.iconSize, density.iconSize, { fit: 'contain' })
        .webp({ quality: 100, lossless: true })
        .toFile(launcherPath);
      console.log(`Generated ${launcherPath} (${density.iconSize}x${density.iconSize})`);

      // 2. ic_launcher_round.webp (circular icon)
      const roundPath = path.join(targetDir, 'ic_launcher_round.webp');
      // Create circular mask
      const radius = density.iconSize / 2;
      const circleSvg = Buffer.from(
        `<svg width="${density.iconSize}" height="${density.iconSize}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#ffffff"/></svg>`
      );
      await sharp(config.sourceIcon)
        .resize(density.iconSize, density.iconSize, { fit: 'cover' })
        .composite([{ input: circleSvg, blend: 'dest-in' }])
        .webp({ quality: 100, lossless: true })
        .toFile(roundPath);
      console.log(`Generated ${roundPath} (${density.iconSize}x${density.iconSize})`);

      // 3. ic_launcher_foreground.webp (adaptive icon foreground)
      const foregroundPath = path.join(targetDir, 'ic_launcher_foreground.webp');
      await sharp(config.sourceAdaptive)
        .resize(density.foregroundSize, density.foregroundSize, { fit: 'contain' })
        .webp({ quality: 100, lossless: true })
        .toFile(foregroundPath);
      console.log(`Generated ${foregroundPath} (${density.foregroundSize}x${density.foregroundSize})`);
    }

    // Generate notification icons (small icons for status bar / notifications)
    if (config.sourceNotificationIcon && fs.existsSync(config.sourceNotificationIcon)) {
      for (const density of NOTIFICATION_DENSITIES) {
        const targetDir = path.join(resDir, density.folder);
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }

        const notifPath = path.join(targetDir, 'notification_icon.png');
        await sharp(config.sourceNotificationIcon)
          .resize(density.size, density.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png()
          .toFile(notifPath);
        console.log(`Generated ${notifPath} (${density.size}x${density.size})`);

        if (config.name === 'driver') {
          const locNotifPath = path.join(targetDir, 'location_foreground_service_icon.png');
          await sharp(config.sourceNotificationIcon)
            .resize(density.size, density.size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .png()
            .toFile(locNotifPath);
          console.log(`Generated ${locNotifPath} (${density.size}x${density.size})`);
        }
      }
    }

    // Sync backgroundColor for adaptive icon from app.json
    const colorsXmlPath = path.join(resDir, 'values/colors.xml');
    const appJsonPath = path.join(config.appDir, 'app.json');
    if (fs.existsSync(colorsXmlPath) && fs.existsSync(appJsonPath)) {
      try {
        const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
        const bg = appJson.expo?.android?.adaptiveIcon?.backgroundColor;
        if (bg) {
          let colorsXml = fs.readFileSync(colorsXmlPath, 'utf8');
          colorsXml = colorsXml.replace(
            /<color name="iconBackground">.*?<\/color>/,
            `<color name="iconBackground">${bg}</color>`
          );
          fs.writeFileSync(colorsXmlPath, colorsXml, 'utf8');
          console.log(`Updated ${colorsXmlPath} with iconBackground = ${bg}`);
        }
      } catch (err) {
        console.warn(`Could not sync iconBackground for ${config.name}:`, err);
      }
    }

    // 4. Sync Splash vector drawables from splash-icon.svg and splash-icon-dark.svg
    const splashSvg = path.join(config.appDir, 'assets/splash-icon.svg');
    const splashDarkSvg = path.join(config.appDir, 'assets/splash-icon-dark.svg');

    if (fs.existsSync(splashSvg)) {
      try {
        const xml = convertir(fs.readFileSync(splashSvg, 'utf8'), 240);
        const drawableDir = path.join(resDir, 'drawable');
        fs.mkdirSync(drawableDir, { recursive: true });
        fs.writeFileSync(path.join(drawableDir, 'splashscreen_logo.xml'), xml, 'utf8');
        console.log(`Generated ${path.join(drawableDir, 'splashscreen_logo.xml')} from ${splashSvg}`);
      } catch (err) {
        console.warn(`Could not convert ${splashSvg}:`, err.message);
      }
    }

    if (fs.existsSync(splashDarkSvg)) {
      try {
        const xml = convertir(fs.readFileSync(splashDarkSvg, 'utf8'), 240);
        const drawableNightDir = path.join(resDir, 'drawable-night');
        fs.mkdirSync(drawableNightDir, { recursive: true });
        fs.writeFileSync(path.join(drawableNightDir, 'splashscreen_logo.xml'), xml, 'utf8');
        console.log(`Generated ${path.join(drawableNightDir, 'splashscreen_logo.xml')} from ${splashDarkSvg}`);
      } catch (err) {
        console.warn(`Could not convert ${splashDarkSvg}:`, err.message);
      }
    }
  }

  console.log('\nAll Android launcher icons and splash vector drawables successfully synchronized!');
}

syncIcons().catch((err) => {
  console.error(err);
  process.exit(1);
});
