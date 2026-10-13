import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

// ---------------------------------------------------------------------------
// Détection automatique de la racine du projet Wal-Asr
// ---------------------------------------------------------------------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function findProjectRoot(startDir) {
  let current = startDir;
  while (true) {
    const pkg = path.join(current, 'package.json');
    if (fs.existsSync(pkg)) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return process.cwd();
    }
    current = parent;
  }
}

const ROOT_DIR = findProjectRoot(__dirname);

// ---------------------------------------------------------------------------
// Analyse des arguments CLI
// Options disponibles :
//   --light         : Génère le mode Clair (par défaut)
//   --dark          : Génère le mode Sombre
//   --all           : Génère les deux modes (Light et Dark)
//   --no-deploy     : Sauvegarde dans assets/walasr_branding sans toucher à Android
//   --deploy-mode   : En cas de --all, quel mode déployer vers Android (défaut : light)
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const isDarkRequested = args.includes('--dark');
const isLightRequested = args.includes('--light');
const isAllRequested = args.includes('--all');
const noDeploy = args.includes('--no-deploy');

let deployMode = 'light';
const deployModeIdx = args.indexOf('--deploy-mode');
if (deployModeIdx !== -1 && args[deployModeIdx + 1]) {
  deployMode = args[deployModeIdx + 1].toLowerCase();
} else if (isDarkRequested && !isLightRequested && !isAllRequested) {
  deployMode = 'dark';
}

// ---------------------------------------------------------------------------
// Dossiers cibles
// ---------------------------------------------------------------------------
const BRANDING_SVG_DIR = path.join(ROOT_DIR, 'assets', 'walasr_branding', 'SVG', 'widgets');
const BRANDING_PNG_DIR = path.join(ROOT_DIR, 'assets', 'walasr_branding', 'PNG', 'widgets');
const ANDROID_DRAWABLE_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'drawable-nodpi');

for (const dir of [
  BRANDING_SVG_DIR,
  BRANDING_PNG_DIR,
  path.join(BRANDING_SVG_DIR, 'light'),
  path.join(BRANDING_SVG_DIR, 'dark'),
  path.join(BRANDING_PNG_DIR, 'light'),
  path.join(BRANDING_PNG_DIR, 'dark'),
  ANDROID_DRAWABLE_DIR,
]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Chargement des polices officielles Wal-Asr (Base64)
// ---------------------------------------------------------------------------
const fontDir = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'font');
const outfitBold = fs.readFileSync(path.join(fontDir, 'outfit_bold.ttf')).toString('base64');
const outfitMedium = fs.readFileSync(path.join(fontDir, 'outfit_medium.ttf')).toString('base64');
const outfitRegular = fs.readFileSync(path.join(fontDir, 'outfit_regular.ttf')).toString('base64');
const outfitBlack = fs.readFileSync(path.join(fontDir, 'outfit_black.ttf')).toString('base64');
const kfgqpcHafs = fs.readFileSync(path.join(fontDir, 'kfgqpchafs.ttf')).toString('base64');

// Définitions partagées (polices, dégradés d'or, filtres, ombres)
const commonDefs = `
  <defs>
    <style>
      @font-face {
        font-family: 'Outfit';
        font-weight: 400;
        src: url('data:font/truetype;charset=utf-8;base64,${outfitRegular}') format('truetype');
      }
      @font-face {
        font-family: 'Outfit';
        font-weight: 500;
        src: url('data:font/truetype;charset=utf-8;base64,${outfitMedium}') format('truetype');
      }
      @font-face {
        font-family: 'Outfit';
        font-weight: 700;
        src: url('data:font/truetype;charset=utf-8;base64,${outfitBold}') format('truetype');
      }
      @font-face {
        font-family: 'Outfit';
        font-weight: 900;
        src: url('data:font/truetype;charset=utf-8;base64,${outfitBlack}') format('truetype');
      }
      @font-face {
        font-family: 'KFGQPC';
        src: url('data:font/truetype;charset=utf-8;base64,${kfgqpcHafs}') format('truetype');
      }
    </style>
    <!-- Wal-Asr Official 7-Stops Gold Metallic Gradient (315°) -->
    <linearGradient id="goldGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#835E24"/>
      <stop offset="17%" stop-color="#B89758"/>
      <stop offset="35%" stop-color="#F8E8AC"/>
      <stop offset="52%" stop-color="#C8A86B"/>
      <stop offset="70%" stop-color="#ECC880"/>
      <stop offset="87%" stop-color="#98753B"/>
      <stop offset="100%" stop-color="#7A541E"/>
    </linearGradient>
    <linearGradient id="goldPillGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#CFAE68"/>
      <stop offset="50%" stop-color="#F8E8AC"/>
      <stop offset="100%" stop-color="#98753B"/>
    </linearGradient>
    <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0F4D44"/>
      <stop offset="100%" stop-color="#46A081"/>
    </linearGradient>
    <linearGradient id="petroleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00798E"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>
    <!-- Ciel Diurne / Plein Jour Wal-Asr (Light Mode) -->
    <linearGradient id="daySky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1565C0"/>
      <stop offset="45%" stop-color="#2196F3"/>
      <stop offset="85%" stop-color="#64B5F6"/>
      <stop offset="100%" stop-color="#B3E5FC"/>
    </linearGradient>
    <!-- Ciel Crépuscule / Coucher de Soleil Doré (Dark Mode) -->
    <linearGradient id="duskSky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0F2044"/>
      <stop offset="45%" stop-color="#8B2E0A"/>
      <stop offset="85%" stop-color="#FF8C00"/>
      <stop offset="100%" stop-color="#FCE4A0"/>
    </linearGradient>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.25"/>
    </filter>
  </defs>
`;

// =========================================================================
// 1. WIDGET MEDIUM (Horaires 5 Prières + Chourouq 4x2) - 800 x 400 px
// =========================================================================
function generateMediumSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const headerPillBg = isLight ? '#00798E' : '#0F4D44';
  const heroStripBg = isLight ? '#00798E' : '#0F4D44';
  const heroStripBorder = isLight ? '#006375' : '#165B50';
  const heroSubColor = isLight ? '#E0F2FE' : '#A7F3D0';
  const inactiveCellBg = isLight ? '#EDE8DF' : '#25282F';
  const activeCellBg = isLight ? '#00798E' : '#0F4D44';
  const activeCellStroke = '#46A081';
  const textTimeInactive = isLight ? '#1A1814' : '#F2E7D2';
  const textNameInactive = isLight ? '#64748B' : '#8E887E';
  const textArabicInactive = isLight ? '#8E887E' : '#64748B';

  return `<svg width="800" height="400" viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <rect x="16" y="16" width="768" height="368" rx="26" ry="26" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <g transform="translate(40, 34)">
    <rect width="140" height="34" rx="17" fill="${headerPillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="70" y="22" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#F2E7D2" text-anchor="middle">Dakar  ↻</text>
  </g>
  <g transform="translate(420, 34)">
    <rect width="340" height="34" rx="17" fill="${headerPillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="170" y="22" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="#F2E7D2" text-anchor="middle">jeu. 8 oct. • 27 Rabia ath-Thani 1448</text>
  </g>

  <rect x="40" y="80" width="720" height="52" rx="14" ry="14" fill="${heroStripBg}" stroke="${heroStripBorder}" stroke-width="1.2"/>
  <text x="62" y="113" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="${heroSubColor}" letter-spacing="0.8">PROCHAINE PRIÈRE</text>
  <text x="238" y="113" font-family="'Outfit', sans-serif" font-size="16" fill="${heroSubColor}"> · </text>
  <text x="258" y="114" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="#F2E7D2">Dhouhr</text>
  <text x="736" y="114" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="#F2E7D2" text-anchor="end">dans 01:24</text>

  <g transform="translate(40, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Fajr</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTimeInactive}" text-anchor="middle">05:53</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">الفجر</text>
  </g>
  <g transform="translate(161, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="${textNameInactive}" text-anchor="middle">Chourouq</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTimeInactive}" text-anchor="middle">07:40</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="19" fill="${textArabicInactive}" text-anchor="middle">الشروق</text>
  </g>
  <g transform="translate(282, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="${activeCellBg}" stroke="${activeCellStroke}" stroke-width="2"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="700" font-size="18" fill="#A7F3D0" text-anchor="middle">Dhouhr</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="900" font-size="27" fill="#F2E7D2" text-anchor="middle">13:43</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="21" fill="#A7F3D0" text-anchor="middle">الظهر</text>
  </g>
  <g transform="translate(403, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Asr</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTimeInactive}" text-anchor="middle">17:05</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">العصر</text>
  </g>
  <g transform="translate(524, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Maghrib</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTimeInactive}" text-anchor="middle">19:42</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">المغرب</text>
  </g>
  <g transform="translate(645, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Icha</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTimeInactive}" text-anchor="middle">20:56</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">العشاء</text>
  </g>
</svg>`;
}

// =========================================================================
// 2. WIDGET FULL (Dashboard Météo + 5 Prières & Chourouq 4x4) - 800 x 800 px
// =========================================================================
function generateFullSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const pillBg = isLight ? '#00798E' : '#0F4D44';
  const textTemp = isLight ? '#1A1814' : '#F2E7D2';
  const textWeatherLabel = isLight ? '#0284C7' : '#38BDF8';
  const textSecondary = isLight ? '#64748B' : '#8E887E';
  const weatherPillBg = isLight ? '#EDE8DF' : '#25282F';
  const textMetric = isLight ? '#1A1814' : '#C5BEB3';
  const dividerStroke = isLight ? '#E2D9CC' : '#2E323B';
  const prayerHeroName = isLight ? '#1A1814' : '#F2E7D2';
  const prayerHeroAccent = isLight ? '#00798E' : '#46A081';
  const countdownAccent = isLight ? '#B45309' : '#CFAE68';
  const inactiveCellBg = isLight ? '#EDE8DF' : '#25282F';
  const activeCellBg = isLight ? '#00798E' : '#0F4D44';

  return `<svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <rect x="16" y="16" width="768" height="768" rx="28" ry="28" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <g transform="translate(42, 42)">
    <rect width="180" height="36" rx="18" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="90" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#F2E7D2" text-anchor="middle">Grand Yoff  ↻</text>
  </g>
  <g transform="translate(488, 42)">
    <rect width="270" height="36" rx="18" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="135" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="#F2E7D2" text-anchor="middle">sam. 3 oct. • 22 Rabia 1448</text>
  </g>

  <!-- Weather Section (Icône Lottie agrandie 78dp) -->
  <text x="44" y="170" font-family="'Outfit', sans-serif" font-weight="900" font-size="76" fill="${textTemp}">28°</text>
  <text x="210" y="138" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="${textWeatherLabel}">Ciel dégagé</text>
  <text x="210" y="172" font-family="'Outfit', sans-serif" font-weight="500" font-size="19" fill="${textSecondary}">Ressenti 33°</text>

  <g transform="translate(685, 142)">
    <circle cx="0" cy="0" r="38" fill="#F59E0B" opacity="0.22"/>
    <circle cx="0" cy="0" r="28" fill="#FBBF24"/>
    <g stroke="#FBBF24" stroke-width="3.5" stroke-linecap="round">
      <line x1="0" y1="-38" x2="0" y2="-46"/>
      <line x1="0" y1="38" x2="0" y2="46"/>
      <line x1="-38" y1="0" x2="-46" y2="0"/>
      <line x1="38" y1="0" x2="46" y2="0"/>
      <line x1="-27" y1="-27" x2="-33" y2="-33"/>
      <line x1="27" y1="27" x2="33" y2="33"/>
      <line x1="-27" y1="27" x2="-33" y2="33"/>
      <line x1="27" y1="-27" x2="33" y2="-33"/>
    </g>
  </g>

  <!-- Weather Metrics Row 1 -->
  <g transform="translate(42, 210)">
    <g transform="translate(0, 0)"><rect width="138" height="38" rx="10" fill="${weatherPillBg}"/><text x="69" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">💧 82%</text></g>
    <g transform="translate(144, 0)"><rect width="138" height="38" rx="10" fill="${weatherPillBg}"/><text x="69" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">💨 12 km/h</text></g>
    <g transform="translate(288, 0)"><rect width="138" height="38" rx="10" fill="${weatherPillBg}"/><text x="69" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">👁 23 km</text></g>
    <g transform="translate(432, 0)"><rect width="142" height="38" rx="10" fill="${weatherPillBg}"/><text x="71" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">⏲ 1010 hPa</text></g>
    <g transform="translate(580, 0)"><rect width="136" height="38" rx="10" fill="${weatherPillBg}"/><text x="68" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">☂ 5%</text></g>
  </g>

  <!-- Weather Metrics Row 2 -->
  <g transform="translate(42, 260)">
    <g transform="translate(0, 0)"><rect width="234" height="38" rx="10" fill="${weatherPillBg}"/><text x="117" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">💧 Rosée 24°</text></g>
    <g transform="translate(242, 0)"><rect width="234" height="38" rx="10" fill="${weatherPillBg}"/><text x="117" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">🌡️ Sol 26°</text></g>
    <g transform="translate(484, 0)"><rect width="232" height="38" rx="10" fill="${weatherPillBg}"/><text x="116" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textMetric}" text-anchor="middle">☁️ Nuages 85%</text></g>
  </g>

  <line x1="42" y1="322" x2="758" y2="322" stroke="${dividerStroke}" stroke-width="1.2"/>

  <!-- Next Prayer Section -->
  <text x="44" y="360" font-family="'Outfit', sans-serif" font-weight="700" font-size="17" fill="${textSecondary}" letter-spacing="0.8">PROCHAINE PRIÈRE</text>
  <text x="756" y="360" font-family="'Outfit', sans-serif" font-weight="700" font-size="20" fill="${countdownAccent}" text-anchor="end">dans 3 h 55 min</text>

  <text x="44" y="420" font-family="'Outfit', sans-serif" font-weight="900" font-size="44" fill="${prayerHeroName}">Fajr</text>
  <text x="156" y="418" font-family="'KFGQPC', serif" font-size="36" fill="${prayerHeroAccent}">الفجر</text>
  <text x="756" y="422" font-family="'Outfit', sans-serif" font-weight="900" font-size="46" fill="${prayerHeroAccent}" text-anchor="end">05:49</text>

  <!-- Progress Bar -->
  <rect x="42" y="445" width="716" height="8" rx="4" fill="${weatherPillBg}"/>
  <rect x="42" y="445" width="430" height="8" rx="4" fill="${isLight ? 'url(#petroleGrad)' : 'url(#emeraldGrad)'}"/>

  <text x="44" y="482" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textSecondary}">Prière passée : Icha · 21:03</text>
  <text x="756" y="482" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textSecondary}" text-anchor="end">60% écoulé</text>

  <line x1="42" y1="510" x2="758" y2="510" stroke="${dividerStroke}" stroke-width="1.2"/>

  <!-- 6 Prayer Columns Grid -->
  <g transform="translate(42, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="${activeCellBg}" stroke="#46A081" stroke-width="2"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="700" font-size="18" fill="#A7F3D0" text-anchor="middle">Fajr</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="900" font-size="26" fill="#F2E7D2" text-anchor="middle">05:49</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="21" fill="#A7F3D0" text-anchor="middle">الفجر</text>
  </g>
  <g transform="translate(162, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="${textSecondary}" text-anchor="middle">Chourouq</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTemp}" text-anchor="middle">07:05</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="19" fill="${textSecondary}" text-anchor="middle">الشروق</text>
  </g>
  <g transform="translate(282, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textSecondary}" text-anchor="middle">Dhouhr</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTemp}" text-anchor="middle">13:12</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="${textSecondary}" text-anchor="middle">الظهر</text>
  </g>
  <g transform="translate(402, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textSecondary}" text-anchor="middle">Asr</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTemp}" text-anchor="middle">16:32</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="${textSecondary}" text-anchor="middle">العصر</text>
  </g>
  <g transform="translate(522, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textSecondary}" text-anchor="middle">Maghrib</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTemp}" text-anchor="middle">19:15</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="${textSecondary}" text-anchor="middle">المغرب</text>
  </g>
  <g transform="translate(642, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="${inactiveCellBg}"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textSecondary}" text-anchor="middle">Icha</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="${textTemp}" text-anchor="middle">20:28</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="${textSecondary}" text-anchor="middle">العشاء</text>
  </g>
</svg>`;
}

// =========================================================================
// 3. WIDGET SMALL (Prochaine Prière 2x2) - 400 x 400 px
// =========================================================================
function generateSmallSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const textSub = isLight ? '#64748B' : '#8E887E';
  const prayerNameColor = isLight ? '#00798E' : '#46A081';
  const timeColor = isLight ? '#1A1814' : '#F2E7D2';
  const badgeBg = isLight ? '#00798E' : '#0F4D44';
  const dateColor = isLight ? '#B45309' : '#F59E0B';

  return `<svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <rect x="14" y="14" width="372" height="372" rx="26" ry="26" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.2" filter="url(#shadow)"/>

  <text x="36" y="66" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="${textSub}">Wal-Asr • Dakar</text>
  <text x="36" y="120" font-family="'Outfit', sans-serif" font-weight="700" font-size="32" fill="${prayerNameColor}">Dhouhr</text>
  <text x="36" y="196" font-family="'Outfit', sans-serif" font-weight="900" font-size="56" fill="${timeColor}">13:43</text>

  <g transform="translate(36, 230)">
    <rect width="160" height="38" rx="12" fill="${badgeBg}" stroke="url(#goldPillGrad)" stroke-width="1"/>
    <text x="80" y="25" font-family="'Outfit', sans-serif" font-weight="700" font-size="17" fill="#F2E7D2" text-anchor="middle">dans 01:24</text>
  </g>

  <text x="36" y="328" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="${dateColor}">13 Rabia ath-Thani 1448</text>
</svg>`;
}

// =========================================================================
// 4. WIDGET HIJRI SQUARE (Date Hégirienne Carrée 2x2) - 400 x 400 px
// =========================================================================
function generateHijriSquareSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const goldTone = isLight ? '#B45309' : '#CFAE68';
  const dayNameColor = isLight ? '#1A1814' : '#F2E7D2';
  const monthColor = isLight ? '#64748B' : '#C5BEB3';

  return `<svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <rect x="14" y="14" width="372" height="372" rx="26" ry="26" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.2" filter="url(#shadow)"/>

  <g transform="translate(200, 75)">
    <path d="M-92,-10 A7,7 0 1,1 -84,-3 A5.5,5.5 0 0,0 -92,-10 Z" fill="none" stroke="${goldTone}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="-70" y="-3" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="${goldTone}" letter-spacing="0.5">LUNAIRE / HÉGIRIEN</text>
  </g>

  <text x="200" y="200" font-family="'Outfit', sans-serif" font-weight="700" font-size="108" fill="${goldTone}" text-anchor="middle">27</text>
  <text x="200" y="260" font-family="'Outfit', sans-serif" font-weight="700" font-size="28" fill="${dayNameColor}" text-anchor="middle">Al-Khamis</text>
  <text x="200" y="305" font-family="'Outfit', sans-serif" font-weight="500" font-size="22" fill="${monthColor}" text-anchor="middle">Rabia ath-Thani 1448</text>
</svg>`;
}

// =========================================================================
// 5. WIDGET BANNER NEXT PRAYER (Bandeau Prochaine Prière 4x1) - 800 x 200 px
// NOTE : AUCUNE CLOCHE (supprimée conformément à la demande utilisateur)
// =========================================================================
function generateHijriBannerSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const accentColor = isLight ? '#00798E' : '#46A081';
  const pillBg = isLight ? '#00798E' : '#0F4D44';

  return `<svg width="800" height="200" viewBox="0 0 800 200" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <rect x="14" y="14" width="772" height="172" rx="24" ry="24" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.2" filter="url(#shadow)"/>

  <g transform="translate(48, 62)">
    <line x1="0" y1="52" x2="48" y2="52" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
    <path d="M12,52 A12,12 0 0,1 36,52 Z" fill="#FBBF24"/>
    <line x1="24" y1="28" x2="24" y2="16" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="10" y1="36" x2="4" y2="30" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="38" y1="36" x2="44" y2="30" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>

    <text x="68" y="36" font-family="'Outfit', sans-serif" font-weight="800" font-size="32" fill="${accentColor}">Maghrib</text>
    <text x="68" y="66" font-family="'KFGQPC', serif" font-weight="700" font-size="24" fill="${accentColor}">المغرب</text>
  </g>

  <g transform="translate(325, 78)">
    <rect width="170" height="44" rx="22" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.4"/>
    <circle cx="28" cy="22" r="9" fill="none" stroke="#F2E7D2" stroke-width="1.8"/>
    <polyline points="28,17 28,22 32,24" fill="none" stroke="#F2E7D2" stroke-width="1.8" stroke-linecap="round"/>
    <text x="100" y="28" font-family="'Outfit', sans-serif" font-weight="700" font-size="18" fill="#F2E7D2" text-anchor="middle">dans 23 min</text>
  </g>

  <!-- Canonical Time : SANS CLOCHE -->
  <g transform="translate(685, 114)">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-weight="900" font-size="44" fill="${accentColor}" text-anchor="middle">18:54</text>
  </g>
</svg>`;
}

// =========================================================================
// 6. WIDGET VERSE (Verset du Jour 4x2) - 800 x 400 px
// =========================================================================
function generateVerseSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const pillBg = isLight ? '#00798E' : '#0F4D44';
  const themeGold = isLight ? '#B45309' : '#CFAE68';
  const textArabic = isLight ? '#1A1814' : '#F2E7D2';
  const textFrench = isLight ? '#475569' : '#C5BEB3';
  const textSub = isLight ? '#64748B' : '#8E887E';
  const dividerStroke = isLight ? '#E2D9CC' : '#2E323B';
  const btnSecBg = isLight ? '#EDE8DF' : '#25282F';
  const btnSecBorder = isLight ? '#CBD5E1' : '#3F4450';
  const btnSecIcon = isLight ? '#1A1814' : '#F2E7D2';

  return `<svg width="800" height="400" viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <rect x="16" y="16" width="768" height="368" rx="26" ry="26" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <g transform="translate(42, 38)">
    <rect width="200" height="34" rx="17" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="100" y="23" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#F2E7D2" text-anchor="middle" letter-spacing="0.8">✨ VERSET DU JOUR</text>
  </g>
  <text x="756" y="62" font-family="'Outfit', sans-serif" font-weight="700" font-size="19" fill="${themeGold}" text-anchor="end">Gratitude &amp; Rappel ›</text>

  <text x="400" y="148" font-family="'KFGQPC', serif" font-size="30" fill="${textArabic}" text-anchor="middle">فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ</text>

  <text x="400" y="196" font-family="'Outfit', sans-serif" font-weight="400" font-size="17" font-style="italic" fill="${textFrench}" text-anchor="middle">
    <tspan x="400" dy="0">« Souvenez-vous de Moi donc, Je vous récompenserai.</tspan>
    <tspan x="400" dy="24">Remerciez-Moi et ne soyez pas ingrats envers Moi. »</tspan>
  </text>

  <line x1="42" y1="265" x2="758" y2="265" stroke="${dividerStroke}" stroke-width="1.2"/>

  <text x="44" y="324" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="${themeGold}">Sourate Al-Baqarah</text>
  <text x="256" y="324" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="${textSub}"> · 2:152</text>

  <g transform="translate(615, 300)">
    <circle cx="22" cy="22" r="22" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <path d="M17,14 L30,22 L17,30 Z" fill="#F2E7D2"/>
  </g>
  <g transform="translate(675, 300)">
    <circle cx="22" cy="22" r="22" fill="${btnSecBg}" stroke="${btnSecBorder}" stroke-width="1"/>
    <path d="M12,28.5 A2.5,2.5 0 0,1 14.5,26 H28 V13 H14.5 A2.5,2.5 0 0,0 12,15.5 v13 z M12,28.5 A2.5,2.5 0 0,0 14.5,31 H28 v-2 H14.5 A2.5,2.5 0 0,1 12,28.5 z" fill="none" stroke="${btnSecIcon}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g transform="translate(735, 300)">
    <circle cx="22" cy="22" r="22" fill="${btnSecBg}" stroke="${btnSecBorder}" stroke-width="1"/>
    <path d="M26,14 a3,3 0 1,0 -2.83,4 l-6.34,3.7 a3,3 0 0,0 0,2.6 l6.34,3.7 A3,3 0 1,0 26,26 a3,3 0 0,0 -1.17,0.24 L18.49,22.54 a3,3 0 0,0 0,-3.08 l6.34,-3.7 A3,3 0 0,0 26,14 z" fill="none" stroke="${btnSecIcon}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
}

// =========================================================================
// 7. WIDGET CELESTIAL (Dashboard Céleste & 5 Prières + Chourouq 4x4) - 800 x 800 px
// =========================================================================
function generateCelestialSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const pillBg = isLight ? '#00798E' : '#0F4D44';
  const weatherPillBg = isLight ? '#EDE8DF' : '#25282F';
  const textMetric = isLight ? '#1A1814' : '#C5BEB3';
  const heroStripBg = isLight ? '#00798E' : '#0F4D44';
  const heroStripBorder = isLight ? '#006375' : '#165B50';
  const inactiveCellBg = isLight ? '#EDE8DF' : '#25282F';
  const activeCellBg = isLight ? '#00798E' : '#0F4D44';
  const textTimeInactive = isLight ? '#1A1814' : '#F2E7D2';
  const textNameInactive = isLight ? '#64748B' : '#8E887E';
  const textArabicInactive = isLight ? '#8E887E' : '#64748B';

  const skyGradId = isLight ? 'daySky' : 'duskSky';
  const sunOrStars = isLight
    ? `
      <!-- Soleil d'Or Plein Jour -->
      <g transform="translate(640, 145)">
        <circle cx="0" cy="0" r="28" fill="#FBBF24"/>
        <circle cx="0" cy="0" r="42" fill="#FBBF24" opacity="0.25"/>
        <g stroke="#FBBF24" stroke-width="3" stroke-linecap="round">
          <line x1="0" y1="-40" x2="0" y2="-48"/>
          <line x1="0" y1="40" x2="0" y2="48"/>
          <line x1="-40" y1="0" x2="-48" y2="0"/>
          <line x1="40" y1="0" x2="48" y2="0"/>
          <line x1="-28" y1="-28" x2="-34" y2="-34"/>
          <line x1="28" y1="28" x2="34" y2="34"/>
          <line x1="-28" y1="28" x2="-34" y2="34"/>
          <line x1="28" y1="-28" x2="34" y2="-34"/>
        </g>
      </g>`
    : `
      <!-- Étoiles Crépusculaires -->
      <g fill="#FFFFFF" opacity="0.75">
        <circle cx="80" cy="115" r="1.5"/><circle cx="170" cy="110" r="1.8"/>
        <circle cx="300" cy="120" r="1.4"/><circle cx="450" cy="115" r="2.0"/>
      </g>`;

  const dune1 = isLight ? '#B9864F' : '#B45309';
  const dune2 = isLight ? '#EEBE8B' : '#78350F';
  const dune3 = isLight ? '#FBD7B2' : '#451A03';

  return `<svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <defs>
    <clipPath id="celestialBannerClip">
      <rect x="40" y="86" width="720" height="230" rx="18" ry="18"/>
    </clipPath>
  </defs>

  <rect x="16" y="16" width="768" height="768" rx="28" ry="28" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <g transform="translate(42, 38)">
    <rect width="160" height="36" rx="18" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="80" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="16" fill="#F2E7D2" text-anchor="middle">Dakar  ↻</text>
  </g>
  <g transform="translate(378, 38)">
    <rect width="380" height="36" rx="18" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="190" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="#F2E7D2" text-anchor="middle">jeu. 8 oct. • 27 Rabia ath-Thani 1448</text>
  </g>

  <!-- Bannière Céleste Dynamique -->
  <g clip-path="url(#celestialBannerClip)">
    <rect x="40" y="86" width="720" height="230" fill="url(#${skyGradId})"/>
    ${sunOrStars}

    <path d="M40,195 Q220,165 440,195 T760,180 L760,320 L40,320 Z" fill="${dune1}"/>
    <g fill="#088575" stroke="url(#goldGrad)" stroke-width="1.2">
      <path d="M480,225 Q515,175 550,225 Z" fill="#00798E"/>
      <rect x="514" y="168" width="3" height="12" fill="#F8E8AC"/>
      <circle cx="515" cy="164" r="3" fill="#ECC880"/>
      <rect x="558" y="150" width="16" height="75" fill="#088575"/>
      <polygon points="555,150 566,122 577,150" fill="#088575"/>
      <rect x="563" y="168" width="6" height="10" rx="3" fill="#F8E8AC"/>
      <rect x="563" y="190" width="6" height="10" rx="3" fill="#F8E8AC"/>
    </g>
    <path d="M40,230 Q260,205 500,240 T760,225 L760,320 L40,320 Z" fill="${dune2}"/>
    <path d="M40,260 Q320,245 560,270 T760,255 L760,320 L40,320 Z" fill="${dune3}"/>

    <g transform="translate(60, 230)">
      <circle cx="22" cy="22" r="15" fill="#FBBF24"/>
      <path d="M20,32 A13,13 0 0,1 42,26 A11,11 0 0,1 54,35 A9,9 0 0,1 46,45 L16,45 A11,11 0 0,1 20,32 Z" fill="#FFFFFF" opacity="0.95"/>
    </g>
    <text x="135" y="284" font-family="'Outfit', sans-serif" font-weight="900" font-size="54" fill="#FFFFFF">30°</text>
    <text x="256" y="254" font-family="'Outfit', sans-serif" font-weight="700" font-size="18" fill="#FFFFFF">${isLight ? 'Ensoleillé' : 'Couvert'}</text>
    <text x="256" y="274" font-family="'Outfit', sans-serif" font-weight="500" font-size="14.5" fill="#F1F5F9">Ressenti 35°</text>
    <text x="256" y="294" font-family="'Outfit', sans-serif" font-weight="500" font-size="14.5" fill="#E2E8F0">Auj. 25° / 31°</text>
  </g>

  <!-- Métriques Atmosphériques : Ligne 1 -->
  <g transform="translate(42, 326)">
    <g transform="translate(0, 0)"><rect width="137" height="32" rx="9" fill="${weatherPillBg}"/><text x="68" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">💧 74%</text></g>
    <g transform="translate(144, 0)"><rect width="137" height="32" rx="9" fill="${weatherPillBg}"/><text x="68" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">💨 9 km/h</text></g>
    <g transform="translate(288, 0)"><rect width="137" height="32" rx="9" fill="${weatherPillBg}"/><text x="68" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">👁 21 km</text></g>
    <g transform="translate(432, 0)"><rect width="141" height="32" rx="9" fill="${weatherPillBg}"/><text x="70" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">⏲ 1010 hPa</text></g>
    <g transform="translate(579, 0)"><rect width="137" height="32" rx="9" fill="${weatherPillBg}"/><text x="68" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">☂ 20%</text></g>
  </g>

  <!-- Métriques Atmosphériques : Ligne 2 -->
  <g transform="translate(42, 364)">
    <g transform="translate(0, 0)"><rect width="233" height="32" rx="9" fill="${weatherPillBg}"/><text x="116" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">💧 Rosée 24°</text></g>
    <g transform="translate(241, 0)"><rect width="233" height="32" rx="9" fill="${weatherPillBg}"/><text x="116" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">🌡 Sol 32°</text></g>
    <g transform="translate(482, 0)"><rect width="234" height="32" rx="9" fill="${weatherPillBg}"/><text x="117" y="21" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">☁ Nuages 100%</text></g>
  </g>

  <!-- Prochaine Prière Strip (amincie) -->
  <g transform="translate(42, 404)">
    <rect width="716" height="44" rx="13" fill="${heroStripBg}" stroke="${heroStripBorder}" stroke-width="1.2"/>
    <text x="24" y="28" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="#E0F2FE" letter-spacing="0.8">PROCHAINE PRIÈRE</text>
    <text x="182" y="28" font-family="'Outfit', sans-serif" font-size="15" fill="#E0F2FE"> · </text>
    <text x="202" y="29" font-family="'Outfit', sans-serif" font-weight="900" font-size="21" fill="#F2E7D2">Asr</text>
    <text x="692" y="29" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#F2E7D2" text-anchor="end">dans 42 min</text>
  </g>

  <!-- Barre de progression -->
  <text x="44" y="468" font-family="'Outfit', sans-serif" font-weight="500" font-size="13.5" fill="${textNameInactive}">Dhouhr · 12:58</text>
  <rect x="170" y="461" width="460" height="6" rx="3" fill="${inactiveCellBg}"/>
  <rect x="170" y="461" width="360" height="6" rx="3" fill="${isLight ? 'url(#petroleGrad)' : 'url(#emeraldGrad)'}"/>
  <text x="758" y="468" font-family="'Outfit', sans-serif" font-weight="500" font-size="13.5" fill="${textNameInactive}" text-anchor="end">79% écoulé</text>

  <!-- 6 Horaires de prières -->
  <g transform="translate(42, 484)">
    <g transform="translate(0, 0)"><rect width="113" height="270" rx="16" fill="${inactiveCellBg}"/><text x="56.5" y="48" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Fajr</text><text x="56.5" y="140" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="${textTimeInactive}" text-anchor="middle">05:49</text><text x="56.5" y="222" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">الفجر</text></g>
    <g transform="translate(120, 0)"><rect width="113" height="270" rx="16" fill="${inactiveCellBg}"/><text x="56.5" y="48" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="${textNameInactive}" text-anchor="middle">Chourouq</text><text x="56.5" y="140" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="${textTimeInactive}" text-anchor="middle">07:00</text><text x="56.5" y="222" font-family="'KFGQPC', serif" font-size="19" fill="${textArabicInactive}" text-anchor="middle">الشروق</text></g>
    <g transform="translate(241, 0)"><rect width="113" height="270" rx="16" fill="${inactiveCellBg}"/><text x="56.5" y="48" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Dhouhr</text><text x="56.5" y="140" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="${textTimeInactive}" text-anchor="middle">12:58</text><text x="56.5" y="222" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">الظهر</text></g>
    <g transform="translate(362, 0)"><rect width="113" height="270" rx="16" fill="${activeCellBg}" stroke="#46A081" stroke-width="2"/><text x="56.5" y="48" font-family="'Outfit', sans-serif" font-weight="700" font-size="19" fill="#A7F3D0" text-anchor="middle">Asr</text><text x="56.5" y="140" font-family="'Outfit', sans-serif" font-weight="900" font-size="28" fill="#F2E7D2" text-anchor="middle">16:18</text><text x="56.5" y="222" font-family="'KFGQPC', serif" font-size="22" fill="#A7F3D0" text-anchor="middle">العصر</text></g>
    <g transform="translate(483, 0)"><rect width="113" height="270" rx="16" fill="${inactiveCellBg}"/><text x="56.5" y="48" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="${textNameInactive}" text-anchor="middle">Maghrib</text><text x="56.5" y="140" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="${textTimeInactive}" text-anchor="middle">18:54</text><text x="56.5" y="222" font-family="'KFGQPC', serif" font-size="20" fill="${textArabicInactive}" text-anchor="middle">المغرب</text></g>
    <g transform="translate(603, 0)"><rect width="113" height="270" rx="16" fill="${inactiveCellBg}"/><text x="56.5" y="48" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="${textNameInactive}" text-anchor="middle">Icha</text><text x="56.5" y="140" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="${textTimeInactive}" text-anchor="middle">20:01</text><text x="56.5" y="222" font-family="'KFGQPC', serif" font-size="21" fill="${textArabicInactive}" text-anchor="middle">العشاء</text></g>
  </g>
</svg>`;
}

// =========================================================================
// 8. WIDGET DASHBOARD (Dashboard Intégral Céleste, Météo & Lune 4x4) - 800 x 1000 px
// =========================================================================
function generateDashboardSvg(mode = 'light') {
  const isLight = mode === 'light';
  const cardBg = isLight ? '#FAF7F2' : '#1C1E22';
  const pillBg = isLight ? '#00798E' : '#0F4D44';
  const weatherPillBg = isLight ? '#EDE8DF' : '#25282F';
  const textMetric = isLight ? '#1A1814' : '#C5BEB3';
  const heroStripBg = isLight ? '#00798E' : '#0F4D44';
  const inactiveCellBg = isLight ? '#EDE8DF' : '#25282F';
  const activeCellBg = isLight ? '#00798E' : '#0F4D44';
  const textTimeInactive = isLight ? '#1A1814' : '#F2E7D2';
  const textNameInactive = isLight ? '#64748B' : '#8E887E';
  const textArabicInactive = isLight ? '#8E887E' : '#64748B';

  const moonCardBg = isLight ? '#EDE8DF' : '#22252C';
  const moonCardBorder = isLight ? '#DDD6CA' : '#2D313A';
  const moonTitleColor = isLight ? '#00798E' : '#8E887E';
  const moonPhaseName = isLight ? '#1A1814' : '#F2E7D2';

  const skyGradId = isLight ? 'daySky' : 'duskSky';
  const sunOrStars = isLight
    ? `
      <g transform="translate(640, 150)">
        <circle cx="0" cy="0" r="28" fill="#FBBF24"/>
        <circle cx="0" cy="0" r="42" fill="#FBBF24" opacity="0.25"/>
      </g>`
    : `
      <g fill="#FFFFFF" opacity="0.75">
        <circle cx="80" cy="115" r="1.5"/><circle cx="170" cy="110" r="1.8"/>
        <circle cx="300" cy="120" r="1.4"/><circle cx="450" cy="115" r="2.0"/>
      </g>`;

  const dune1 = isLight ? '#B9864F' : '#B45309';
  const dune2 = isLight ? '#EEBE8B' : '#78350F';
  const dune3 = isLight ? '#FBD7B2' : '#451A03';

  return `<svg width="800" height="1000" viewBox="0 0 800 1000" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <defs>
    <clipPath id="dashBannerClip">
      <rect x="40" y="90" width="720" height="260" rx="20" ry="20"/>
    </clipPath>
  </defs>

  <rect x="16" y="16" width="768" height="968" rx="28" ry="28" fill="${cardBg}" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <g transform="translate(42, 40)">
    <rect width="160" height="38" rx="19" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="80" y="25" font-family="'Outfit', sans-serif" font-weight="700" font-size="16" fill="#F2E7D2" text-anchor="middle">Dakar  ↻</text>
  </g>
  <g transform="translate(378, 40)">
    <rect width="380" height="38" rx="19" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="190" y="25" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="#F2E7D2" text-anchor="middle">jeu. 8 oct. • 27 Rabia ath-Thani 1448</text>
  </g>

  <g clip-path="url(#dashBannerClip)">
    <rect x="40" y="90" width="720" height="260" fill="url(#${skyGradId})"/>
    ${sunOrStars}

    <path d="M40,210 Q220,175 440,210 T760,190 L760,350 L40,350 Z" fill="${dune1}"/>
    <g fill="#088575" stroke="url(#goldGrad)" stroke-width="1.2">
      <path d="M480,245 Q515,190 550,245 Z" fill="#00798E"/>
      <rect x="514" y="180" width="3" height="12" fill="#F8E8AC"/>
      <circle cx="515" cy="176" r="3" fill="#ECC880"/>
      <rect x="558" y="160" width="16" height="85" fill="#088575"/>
      <polygon points="555,160 566,130 577,160" fill="#088575"/>
    </g>
    <path d="M40,260 Q260,230 500,270 T760,250 L760,350 L40,350 Z" fill="${dune2}"/>
    <path d="M40,300 Q320,285 560,315 T760,300 L760,350 L40,350 Z" fill="${dune3}"/>

    <g transform="translate(60, 260)">
      <circle cx="22" cy="22" r="15" fill="#FBBF24"/>
      <path d="M20,32 A13,13 0 0,1 42,26 A11,11 0 0,1 54,35 A9,9 0 0,1 46,45 L16,45 A11,11 0 0,1 20,32 Z" fill="#FFFFFF" opacity="0.95"/>
    </g>
    <text x="135" y="318" font-family="'Outfit', sans-serif" font-weight="900" font-size="58" fill="#FFFFFF">30°</text>
    <text x="256" y="284" font-family="'Outfit', sans-serif" font-weight="700" font-size="19" fill="#FFFFFF">${isLight ? 'Ensoleillé' : 'Couvert'}</text>
    <text x="256" y="306" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#F1F5F9">Ressenti 35°</text>
    <text x="256" y="328" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#E2E8F0">Auj. 25° / 31°</text>
  </g>

  <!-- Métriques Atmosphériques : Ligne 1 -->
  <g transform="translate(42, 362)">
    <g transform="translate(0, 0)"><rect width="137" height="34" rx="9" fill="${weatherPillBg}"/><text x="68" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">💧 74%</text></g>
    <g transform="translate(144, 0)"><rect width="137" height="34" rx="9" fill="${weatherPillBg}"/><text x="68" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">💨 9 km/h</text></g>
    <g transform="translate(288, 0)"><rect width="137" height="34" rx="9" fill="${weatherPillBg}"/><text x="68" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">👁 21 km</text></g>
    <g transform="translate(432, 0)"><rect width="141" height="34" rx="9" fill="${weatherPillBg}"/><text x="70" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">⏲ 1010 hPa</text></g>
    <g transform="translate(579, 0)"><rect width="137" height="34" rx="9" fill="${weatherPillBg}"/><text x="68" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">☂ 20%</text></g>
  </g>

  <!-- Métriques Atmosphériques : Ligne 2 -->
  <g transform="translate(42, 404)">
    <g transform="translate(0, 0)"><rect width="233" height="34" rx="9" fill="${weatherPillBg}"/><text x="116" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">💧 Rosée 24°</text></g>
    <g transform="translate(241, 0)"><rect width="233" height="34" rx="9" fill="${weatherPillBg}"/><text x="116" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">🌡 Sol 32°</text></g>
    <g transform="translate(482, 0)"><rect width="234" height="34" rx="9" fill="${weatherPillBg}"/><text x="117" y="22" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${textMetric}" text-anchor="middle">☁ Nuages 100%</text></g>
  </g>

  <!-- Prochaine Prière Strip -->
  <g transform="translate(42, 448)">
    <rect width="716" height="48" rx="14" fill="${heroStripBg}" stroke="#006375" stroke-width="1.2"/>
    <text x="24" y="31" font-family="'Outfit', sans-serif" font-weight="700" font-size="14" fill="#E0F2FE">PROCHAINE PRIÈRE</text>
    <text x="180" y="31" font-family="'Outfit', sans-serif" font-size="15" fill="#E0F2FE"> · </text>
    <text x="200" y="32" font-family="'Outfit', sans-serif" font-weight="900" font-size="21" fill="#F2E7D2">Asr</text>
    <text x="692" y="31" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#F2E7D2" text-anchor="end">dans 42 min</text>
  </g>

  <!-- Barre de progression -->
  <text x="44" y="516" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}">Dhouhr · 12:58</text>
  <rect x="165" y="509" width="465" height="6" rx="3" fill="${inactiveCellBg}"/>
  <rect x="165" y="509" width="365" height="6" rx="3" fill="${isLight ? 'url(#petroleGrad)' : 'url(#emeraldGrad)'}"/>
  <text x="758" y="516" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="end">79% écoulé</text>

  <!-- 6 Horaires de prières -->
  <g transform="translate(42, 532)">
    <g transform="translate(0, 0)"><rect width="113" height="170" rx="14" fill="${inactiveCellBg}"/><text x="56.5" y="36" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textNameInactive}" text-anchor="middle">Fajr</text><text x="56.5" y="96" font-family="'Outfit', sans-serif" font-weight="700" font-size="23" fill="${textTimeInactive}" text-anchor="middle">05:49</text><text x="56.5" y="146" font-family="'KFGQPC', serif" font-size="18" fill="${textArabicInactive}" text-anchor="middle">الفجر</text></g>
    <g transform="translate(120, 0)"><rect width="113" height="170" rx="14" fill="${inactiveCellBg}"/><text x="56.5" y="36" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textNameInactive}" text-anchor="middle">Chourouq</text><text x="56.5" y="96" font-family="'Outfit', sans-serif" font-weight="700" font-size="23" fill="${textTimeInactive}" text-anchor="middle">07:00</text><text x="56.5" y="146" font-family="'KFGQPC', serif" font-size="18" fill="${textArabicInactive}" text-anchor="middle">الشروق</text></g>
    <g transform="translate(241, 0)"><rect width="113" height="170" rx="14" fill="${inactiveCellBg}"/><text x="56.5" y="36" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textNameInactive}" text-anchor="middle">Dhouhr</text><text x="56.5" y="96" font-family="'Outfit', sans-serif" font-weight="700" font-size="23" fill="${textTimeInactive}" text-anchor="middle">12:58</text><text x="56.5" y="146" font-family="'KFGQPC', serif" font-size="18" fill="${textArabicInactive}" text-anchor="middle">الظهر</text></g>
    <g transform="translate(362, 0)"><rect width="113" height="170" rx="14" fill="${activeCellBg}" stroke="#46A081" stroke-width="1.8"/><text x="56.5" y="36" font-family="'Outfit', sans-serif" font-weight="700" font-size="16" fill="#A7F3D0" text-anchor="middle">Asr</text><text x="56.5" y="96" font-family="'Outfit', sans-serif" font-weight="900" font-size="25" fill="#F2E7D2" text-anchor="middle">16:18</text><text x="56.5" y="146" font-family="'KFGQPC', serif" font-size="19" fill="#A7F3D0" text-anchor="middle">العصر</text></g>
    <g transform="translate(483, 0)"><rect width="113" height="170" rx="14" fill="${inactiveCellBg}"/><text x="56.5" y="36" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textNameInactive}" text-anchor="middle">Maghrib</text><text x="56.5" y="96" font-family="'Outfit', sans-serif" font-weight="700" font-size="23" fill="${textTimeInactive}" text-anchor="middle">18:54</text><text x="56.5" y="146" font-family="'KFGQPC', serif" font-size="18" fill="${textArabicInactive}" text-anchor="middle">المغرب</text></g>
    <g transform="translate(603, 0)"><rect width="113" height="170" rx="14" fill="${inactiveCellBg}"/><text x="56.5" y="36" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="${textNameInactive}" text-anchor="middle">Icha</text><text x="56.5" y="96" font-family="'Outfit', sans-serif" font-weight="700" font-size="23" fill="${textTimeInactive}" text-anchor="middle">20:01</text><text x="56.5" y="146" font-family="'KFGQPC', serif" font-size="18" fill="${textArabicInactive}" text-anchor="middle">العشاء</text></g>
  </g>

  <!-- Carte Cycle Lunaire (Respect strict de la règle de contraste du skill walasr-theme-manager) -->
  <g transform="translate(42, 716)">
    <rect width="716" height="240" rx="18" fill="${moonCardBg}" stroke="${moonCardBorder}" stroke-width="1.2"/>
    <text x="24" y="36" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="${moonTitleColor}" letter-spacing="0.5">PHASES DU CYCLE</text>
    <rect x="580" y="16" width="110" height="30" rx="15" fill="${pillBg}" stroke="url(#goldPillGrad)" stroke-width="1"/>
    <text x="635" y="36" font-family="'Outfit', sans-serif" font-weight="700" font-size="13" fill="#F2E7D2" text-anchor="middle">Prochain</text>

    <text x="24" y="70" font-family="'Outfit', sans-serif" font-weight="700" font-size="13" fill="${textNameInactive}">5%</text>
    <rect x="60" y="62" width="580" height="6" rx="3" fill="${isLight ? '#DDD6CA' : '#1C1E22'}"/>
    <rect x="60" y="62" width="280" height="6" rx="3" fill="${isLight ? 'url(#petroleGrad)' : 'url(#emeraldGrad)'}"/>
    <text x="690" y="70" font-family="'Outfit', sans-serif" font-weight="700" font-size="13" fill="${textNameInactive}" text-anchor="end">0%</text>

    <g transform="translate(20, 95)">
      <g transform="translate(0, 0)">
        <circle cx="80" cy="30" r="24" fill="#0C0D10" stroke="#00798E" stroke-width="2"/>
        <text x="80" y="78" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="${isLight ? '#00798E' : '#A7F3D0'}" text-anchor="middle">Nouvelle lune</text>
        <text x="80" y="98" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">Sam. 10 oct.</text>
        <text x="80" y="116" font-family="'Outfit', sans-serif" font-weight="700" font-size="13" fill="#00798E" text-anchor="middle">15:50</text>
      </g>
      <g transform="translate(170, 0)">
        <circle cx="80" cy="30" r="24" fill="${isLight ? '#D1D5DB' : '#1C1E22'}"/>
        <path d="M80,6 A24,24 0 0,1 80,54 Z" fill="#E2E8F0"/>
        <text x="80" y="78" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${moonPhaseName}" text-anchor="middle">Premier quartier</text>
        <text x="80" y="98" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">Dim. 18 oct.</text>
        <text x="80" y="116" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">16:13</text>
      </g>
      <g transform="translate(340, 0)">
        <circle cx="80" cy="30" r="24" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
        <text x="80" y="78" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${moonPhaseName}" text-anchor="middle">Pleine lune</text>
        <text x="80" y="98" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">Lun. 26 oct.</text>
        <text x="80" y="116" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">04:12</text>
      </g>
      <g transform="translate(510, 0)">
        <circle cx="80" cy="30" r="24" fill="${isLight ? '#D1D5DB' : '#1C1E22'}"/>
        <path d="M80,6 A24,24 0 0,0 80,54 Z" fill="#E2E8F0"/>
        <text x="80" y="78" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="${moonPhaseName}" text-anchor="middle">Dernier quartier</text>
        <text x="80" y="98" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">Dim. 1 nov.</text>
        <text x="80" y="116" font-family="'Outfit', sans-serif" font-weight="500" font-size="13" fill="${textNameInactive}" text-anchor="middle">20:28</text>
      </g>
    </g>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// Catalogue des 8 widgets officiels Wal-Asr
// ---------------------------------------------------------------------------
const widgets = [
  { key: 'medium', svgFile: '01_widget_preview_medium.svg', pngFile: 'widget_preview_medium.png', generate: generateMediumSvg },
  { key: 'full', svgFile: '02_widget_preview_full.svg', pngFile: 'widget_preview_full.png', generate: generateFullSvg },
  { key: 'small', svgFile: '03_widget_preview_small.svg', pngFile: 'widget_preview_small.png', generate: generateSmallSvg },
  { key: 'hijri_square', svgFile: '04_widget_preview_hijri_square.svg', pngFile: 'widget_preview_hijri_square.png', generate: generateHijriSquareSvg },
  { key: 'hijri', svgFile: '05_widget_preview_hijri.svg', pngFile: 'widget_preview_hijri.png', generate: generateHijriBannerSvg },
  { key: 'verse', svgFile: '06_widget_preview_verse.svg', pngFile: 'widget_preview_verse.png', generate: generateVerseSvg },
  { key: 'celestial', svgFile: '07_widget_preview_celestial.svg', pngFile: 'widget_preview_celestial.png', generate: generateCelestialSvg },
  { key: 'dashboard', svgFile: '08_widget_preview_dashboard.svg', pngFile: 'widget_preview_dashboard.png', generate: generateDashboardSvg },
];

async function generateMode(mode, shouldDeployToAndroid = false) {
  console.log(`\n🎨 === Traitement du Mode : ${mode.toUpperCase()} ===`);
  const modeSvgDir = path.join(BRANDING_SVG_DIR, mode);
  const modePngDir = path.join(BRANDING_PNG_DIR, mode);

  for (const w of widgets) {
    const svgContent = w.generate(mode);

    // 1. Sauvegarde dans assets/walasr_branding/SVG/widgets/<mode>/
    const modeSvgPath = path.join(modeSvgDir, w.svgFile);
    fs.writeFileSync(modeSvgPath, svgContent, 'utf-8');

    // Sauvegarde également à la racine SVG si c'est le mode déployé
    if (shouldDeployToAndroid) {
      fs.writeFileSync(path.join(BRANDING_SVG_DIR, w.svgFile), svgContent, 'utf-8');
    }

    // Rendu PNG via Sharp
    const pngBuffer = await sharp(Buffer.from(svgContent)).png().toBuffer();

    // 2. Sauvegarde dans assets/walasr_branding/PNG/widgets/<mode>/
    const modePngPath = path.join(modePngDir, w.pngFile);
    fs.writeFileSync(modePngPath, pngBuffer);

    // Sauvegarde également à la racine PNG si c'est le mode déployé
    if (shouldDeployToAndroid) {
      fs.writeFileSync(path.join(BRANDING_PNG_DIR, w.pngFile), pngBuffer);
    }

    // 3. Déploiement direct dans android/app/src/main/res/drawable-nodpi/
    if (shouldDeployToAndroid && !noDeploy) {
      const androidPath = path.join(ANDROID_DRAWABLE_DIR, w.pngFile);
      fs.writeFileSync(androidPath, pngBuffer);
      console.log(`  ✓ [${mode.toUpperCase()}] ${w.key.padEnd(12)} -> Déployé Android : ${androidPath} (${(pngBuffer.length / 1024).toFixed(1)} KB)`);
    } else {
      console.log(`  ✓ [${mode.toUpperCase()}] ${w.key.padEnd(12)} -> Sauvegardé branding (${(pngBuffer.length / 1024).toFixed(1)} KB)`);
    }
  }
}

async function main() {
  console.log('🚀 Wal-Asr Widget Previews Generator (Dual-Mode Engine)');
  console.log(`Racine du projet : ${ROOT_DIR}`);

  if (isAllRequested) {
    console.log(`Mode demandé : ALL (Génération Light ET Dark)`);
    console.log(`Mode déployé vers Android : ${deployMode.toUpperCase()}`);
    await generateMode('dark', deployMode === 'dark');
    await generateMode('light', deployMode === 'light');
  } else if (isDarkRequested) {
    await generateMode('dark', true);
  } else {
    // Par défaut : Light Mode
    await generateMode('light', true);
  }

  console.log('\n✨ Toutes les miniatures officielles Wal-Asr ont été traitées avec succès !');
}

main().catch(err => {
  console.error('Erreur fatale lors de la génération des miniatures :', err);
  process.exit(1);
});
