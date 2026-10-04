import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// Resolve project root
const ROOT_DIR = process.cwd();

// Directories
const SVG_OUT_DIR = path.join(ROOT_DIR, 'assets', 'walasr_branding', 'SVG', 'widgets');
const PNG_OUT_DIR = path.join(ROOT_DIR, 'assets', 'walasr_branding', 'PNG', 'widgets');
const ANDROID_DRAWABLE_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'drawable-nodpi');

// Ensure output directories exist
for (const dir of [SVG_OUT_DIR, PNG_OUT_DIR, ANDROID_DRAWABLE_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Load fonts as base64 for self-contained SVGs & sharp rendering
const fontDir = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'font');
const outfitBold = fs.readFileSync(path.join(fontDir, 'outfit_bold.ttf')).toString('base64');
const outfitMedium = fs.readFileSync(path.join(fontDir, 'outfit_medium.ttf')).toString('base64');
const outfitRegular = fs.readFileSync(path.join(fontDir, 'outfit_regular.ttf')).toString('base64');
const outfitBlack = fs.readFileSync(path.join(fontDir, 'outfit_black.ttf')).toString('base64');
const kfgqpcHafs = fs.readFileSync(path.join(fontDir, 'kfgqpchafs.ttf')).toString('base64');

// Common font styles & gradients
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
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.35"/>
    </filter>
  </defs>
`;

// =========================================================================
// 1. WIDGET MEDIUM (Horaires 6 Prières 4x2) - 800 x 400 px
// =========================================================================
function generateMediumSvg() {
  return `<svg width="800" height="400" viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <!-- Card Background -->
  <rect x="16" y="16" width="768" height="368" rx="26" ry="26" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <!-- Top Header -->
  <text x="44" y="55" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="#8E887E">Wal-Asr • Dakar</text>
  <text x="720" y="55" font-family="'Outfit', sans-serif" font-weight="500" font-size="19" fill="#F59E0B" text-anchor="end">13 Rabia ath-Thani 1448</text>
  <text x="744" y="55" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="#8E887E">↻</text>

  <!-- Hero Next Prayer Strip -->
  <rect x="40" y="80" width="720" height="52" rx="14" ry="14" fill="#0F4D44" stroke="#165B50" stroke-width="1.2"/>
  <text x="62" y="113" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#A7F3D0" letter-spacing="0.8">PROCHAINE PRIÈRE</text>
  <text x="238" y="113" font-family="'Outfit', sans-serif" font-size="16" fill="#A7F3D0"> · </text>
  <text x="258" y="114" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="#F2E7D2">Dhouhr</text>
  <text x="736" y="114" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="#F2E7D2" text-anchor="end">dans 01:24</text>

  <!-- 6 Prayer Columns Grid -->
  <!-- Fajr -->
  <g transform="translate(40, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="#25282F"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Fajr</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">05:53</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">الفجر</text>
  </g>
  <!-- Chourouq -->
  <g transform="translate(161, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="#25282F"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="#8E887E" text-anchor="middle">Chourouq</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">07:40</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="19" fill="#64748B" text-anchor="middle">الشروق</text>
  </g>
  <!-- Dhouhr (ACTIVE HIGHLIGHT) -->
  <g transform="translate(282, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="#0F4D44" stroke="#46A081" stroke-width="2"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="700" font-size="18" fill="#A7F3D0" text-anchor="middle">Dhouhr</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="900" font-size="27" fill="#F2E7D2" text-anchor="middle">13:43</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="21" fill="#A7F3D0" text-anchor="middle">الظهر</text>
  </g>
  <!-- Asr -->
  <g transform="translate(403, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="#25282F"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Asr</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">17:05</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">العصر</text>
  </g>
  <!-- Maghrib -->
  <g transform="translate(524, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="#25282F"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Maghrib</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">19:42</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">المغرب</text>
  </g>
  <!-- Icha -->
  <g transform="translate(645, 150)">
    <rect width="115" height="210" rx="14" ry="14" fill="#25282F"/>
    <text x="57.5" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Icha</text>
    <text x="57.5" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">20:56</text>
    <text x="57.5" y="172" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">العشاء</text>
  </g>
</svg>`;
}

// =========================================================================
// 2. WIDGET FULL (Dashboard Complet 4x4) - 800 x 800 px
// =========================================================================
function generateFullSvg() {
  return `<svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <!-- Card Background -->
  <rect x="16" y="16" width="768" height="768" rx="28" ry="28" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <!-- Top Header Pills -->
  <!-- Left Pill: Grand Yoff ↻ -->
  <g transform="translate(42, 42)">
    <rect width="180" height="36" rx="18" fill="#0F4D44" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="90" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#F2E7D2" text-anchor="middle">Grand Yoff  ↻</text>
  </g>
  <!-- Right Pill: sam. 3 oct. • 22 Rabia 1448 -->
  <g transform="translate(488, 42)">
    <rect width="270" height="36" rx="18" fill="#0F4D44" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="135" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="14.5" fill="#F2E7D2" text-anchor="middle">sam. 3 oct. • 22 Rabia 1448</text>
  </g>

  <!-- Weather Section -->
  <text x="44" y="170" font-family="'Outfit', sans-serif" font-weight="900" font-size="76" fill="#F2E7D2">28°</text>
  <text x="210" y="138" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="#38BDF8">Ciel dégagé</text>
  <text x="210" y="172" font-family="'Outfit', sans-serif" font-weight="500" font-size="19" fill="#8E887E">Ressenti 33°</text>

  <!-- Stylized Sun / Weather Icon at Right -->
  <g transform="translate(680, 145)">
    <circle cx="0" cy="0" r="28" fill="#F59E0B" opacity="0.25"/>
    <circle cx="0" cy="0" r="20" fill="#FBBF24"/>
    <g stroke="#FBBF24" stroke-width="3" stroke-linecap="round">
      <line x1="0" y1="-28" x2="0" y2="-34"/>
      <line x1="0" y1="28" x2="0" y2="34"/>
      <line x1="-28" y1="0" x2="-34" y2="0"/>
      <line x1="28" y1="0" x2="34" y2="0"/>
      <line x1="-20" y1="-20" x2="-25" y2="-25"/>
      <line x1="20" y1="20" x2="25" y2="25"/>
      <line x1="-20" y1="20" x2="-25" y2="25"/>
      <line x1="20" y1="-20" x2="25" y2="-25"/>
    </g>
  </g>

  <!-- Weather Metrics Row 1 (5 pills) -->
  <g transform="translate(42, 210)">
    <g transform="translate(0, 0)">
      <rect width="138" height="38" rx="10" fill="#25282F"/>
      <text x="69" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">💧 82%</text>
    </g>
    <g transform="translate(144, 0)">
      <rect width="138" height="38" rx="10" fill="#25282F"/>
      <text x="69" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">💨 12 km/h</text>
    </g>
    <g transform="translate(288, 0)">
      <rect width="138" height="38" rx="10" fill="#25282F"/>
      <text x="69" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">👁 23 km</text>
    </g>
    <g transform="translate(432, 0)">
      <rect width="142" height="38" rx="10" fill="#25282F"/>
      <text x="71" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">⏲ 1010 hPa</text>
    </g>
    <g transform="translate(580, 0)">
      <rect width="136" height="38" rx="10" fill="#25282F"/>
      <text x="68" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">☂ 5%</text>
    </g>
  </g>

  <!-- Weather Metrics Row 2 (3 pills) -->
  <g transform="translate(42, 260)">
    <g transform="translate(0, 0)">
      <rect width="234" height="38" rx="10" fill="#25282F"/>
      <text x="117" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">💧 Rosée 24°</text>
    </g>
    <g transform="translate(242, 0)">
      <rect width="234" height="38" rx="10" fill="#25282F"/>
      <text x="117" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">🌡️ Sol 26°</text>
    </g>
    <g transform="translate(484, 0)">
      <rect width="232" height="38" rx="10" fill="#25282F"/>
      <text x="116" y="25" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#C5BEB3" text-anchor="middle">☁️ Nuages 85%</text>
    </g>
  </g>

  <!-- Thin Divider 1 -->
  <line x1="42" y1="322" x2="758" y2="322" stroke="#2E323B" stroke-width="1.2"/>

  <!-- Next Prayer Section -->
  <text x="44" y="360" font-family="'Outfit', sans-serif" font-weight="700" font-size="17" fill="#8E887E" letter-spacing="0.8">PROCHAINE PRIÈRE</text>
  <text x="756" y="360" font-family="'Outfit', sans-serif" font-weight="700" font-size="20" fill="#CFAE68" text-anchor="end">dans 3 h 55 min</text>

  <!-- Hero Prayer Line -->
  <text x="44" y="420" font-family="'Outfit', sans-serif" font-weight="900" font-size="44" fill="#F2E7D2">Fajr</text>
  <text x="156" y="418" font-family="'KFGQPC', serif" font-size="36" fill="#46A081">الفجر</text>
  <text x="756" y="422" font-family="'Outfit', sans-serif" font-weight="900" font-size="46" fill="#46A081" text-anchor="end">05:49</text>

  <!-- Progress Bar -->
  <rect x="42" y="445" width="716" height="8" rx="4" fill="#25282F"/>
  <rect x="42" y="445" width="430" height="8" rx="4" fill="url(#emeraldGrad)"/>

  <!-- Previous Prayer / Progress Text -->
  <text x="44" y="482" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#8E887E">Prière passée : Icha · 21:03</text>
  <text x="756" y="482" font-family="'Outfit', sans-serif" font-weight="500" font-size="15" fill="#8E887E" text-anchor="end">60% écoulé</text>

  <!-- Thin Divider 2 -->
  <line x1="42" y1="510" x2="758" y2="510" stroke="#2E323B" stroke-width="1.2"/>

  <!-- 6 Prayer Columns Grid (Bottom) -->
  <!-- Fajr (ACTIVE) -->
  <g transform="translate(42, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="#0F4D44" stroke="#46A081" stroke-width="2"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="700" font-size="18" fill="#A7F3D0" text-anchor="middle">Fajr</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="900" font-size="26" fill="#F2E7D2" text-anchor="middle">05:49</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="21" fill="#A7F3D0" text-anchor="middle">الفجر</text>
  </g>
  <!-- Chourouq -->
  <g transform="translate(162, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="#8E887E" text-anchor="middle">Chourouq</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">07:05</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="19" fill="#64748B" text-anchor="middle">الشروق</text>
  </g>
  <!-- Dhouhr -->
  <g transform="translate(282, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Dhouhr</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">13:12</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">الظهر</text>
  </g>
  <!-- Asr -->
  <g transform="translate(402, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Asr</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">16:32</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">العصر</text>
  </g>
  <!-- Maghrib -->
  <g transform="translate(522, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Maghrib</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">19:15</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">المغرب</text>
  </g>
  <!-- Icha -->
  <g transform="translate(642, 532)">
    <rect width="114" height="215" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="44" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Icha</text>
    <text x="57" y="112" font-family="'Outfit', sans-serif" font-weight="700" font-size="25" fill="#F2E7D2" text-anchor="middle">20:28</text>
    <text x="57" y="174" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">العشاء</text>
  </g>
</svg>`;
}

// =========================================================================
// 3. WIDGET SMALL (Prochaine Prière 2x2) - 400 x 400 px
// =========================================================================
function generateSmallSvg() {
  return `<svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <!-- Card Background -->
  <rect x="14" y="14" width="372" height="372" rx="26" ry="26" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.2" filter="url(#shadow)"/>

  <!-- Content -->
  <text x="36" y="66" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#8E887E">Wal-Asr • Dakar</text>
  <text x="36" y="120" font-family="'Outfit', sans-serif" font-weight="700" font-size="32" fill="#46A081">Dhouhr</text>
  <text x="36" y="196" font-family="'Outfit', sans-serif" font-weight="900" font-size="56" fill="#F2E7D2">13:43</text>

  <!-- Countdown Badge -->
  <g transform="translate(36, 230)">
    <rect width="160" height="38" rx="12" fill="#0F4D44" stroke="#165B50" stroke-width="1"/>
    <text x="80" y="25" font-family="'Outfit', sans-serif" font-weight="700" font-size="17" fill="#F2E7D2" text-anchor="middle">dans 01:24</text>
  </g>

  <!-- Hijri Date -->
  <text x="36" y="328" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#F59E0B">13 Rabia ath-Thani 1448</text>
</svg>`;
}

// =========================================================================
// 4. WIDGET HIJRI SQUARE (Date Hégirienne Carrée 2x2) - 400 x 400 px
// =========================================================================
function generateHijriSquareSvg() {
  return `<svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <!-- Card Background -->
  <rect x="14" y="14" width="372" height="372" rx="26" ry="26" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.2" filter="url(#shadow)"/>

  <!-- Badge Top -->
  <text x="200" y="70" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="#F59E0B" text-anchor="middle">Oumm al-Qura · KACST</text>

  <!-- Big Day Number -->
  <text x="200" y="195" font-family="'Outfit', sans-serif" font-weight="900" font-size="108" fill="#46A081" text-anchor="middle">16</text>

  <!-- Month & Year -->
  <text x="200" y="246" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="#F2E7D2" text-anchor="middle">Rabia ath-Thani 1448</text>

  <!-- Arabic Calligraphy Date -->
  <text x="200" y="288" font-family="'KFGQPC', serif" font-size="21" fill="#CFAE68" text-anchor="middle">١٦ ربيع الثاني ١٤٤٨ هـ</text>

  <!-- Gregorian Subtitle -->
  <text x="200" y="335" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="#8E887E" text-anchor="middle">dimanche 27 septembre 2026</text>
</svg>`;
}

// =========================================================================
// 5. WIDGET HIJRI BANNER (Bandeau Hégirien 4x1) - 800 x 200 px
// =========================================================================
function generateHijriBannerSvg() {
  return `<svg width="800" height="200" viewBox="0 0 800 200" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <!-- Card Background -->
  <rect x="14" y="14" width="772" height="172" rx="24" ry="24" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.2" filter="url(#shadow)"/>

  <!-- Big Day Number on Left -->
  <text x="64" y="130" font-family="'Outfit', sans-serif" font-weight="900" font-size="82" fill="#46A081">16</text>

  <!-- Middle Texts -->
  <text x="180" y="86" font-family="'Outfit', sans-serif" font-weight="700" font-size="28" fill="#F2E7D2">Rabia ath-Thani 1448</text>
  <text x="485" y="86" font-family="'KFGQPC', serif" font-size="23" fill="#CFAE68">١٦ ربيع الثاني ١٤٤٨</text>
  <text x="180" y="132" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="#8E887E">dimanche 27 septembre 2026</text>

  <!-- Right Badge -->
  <text x="745" y="112" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#F59E0B" text-anchor="end">Oumm al-Qura · KACST</text>
</svg>`;
}

// =========================================================================
// 6. WIDGET VERSE (Verset du Jour 4x2) - 800 x 400 px
// =========================================================================
function generateVerseSvg() {
  return `<svg width="800" height="400" viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <!-- Card Background -->
  <rect x="16" y="16" width="768" height="368" rx="26" ry="26" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <!-- Top Header -->
  <!-- Gold Pill: ✨ VERSET DU JOUR -->
  <g transform="translate(42, 38)">
    <rect width="200" height="34" rx="17" fill="#0F4D44" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="100" y="23" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#F2E7D2" text-anchor="middle" letter-spacing="0.8">✨ VERSET DU JOUR</text>
  </g>
  <!-- Spiritual Theme -->
  <text x="756" y="62" font-family="'Outfit', sans-serif" font-weight="700" font-size="19" fill="#CFAE68" text-anchor="end">Gratitude &amp; Rappel ›</text>

  <!-- Quran Arabic Calligraphy (KFGQPC Hafs) -->
  <text x="400" y="148" font-family="'KFGQPC', serif" font-size="30" fill="#F2E7D2" text-anchor="middle">فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ</text>

  <!-- French Translation (2 lines centered) -->
  <text x="400" y="196" font-family="'Outfit', sans-serif" font-weight="400" font-size="17" font-style="italic" fill="#C5BEB3" text-anchor="middle">
    <tspan x="400" dy="0">« Souvenez-vous de Moi donc, Je vous récompenserai.</tspan>
    <tspan x="400" dy="24">Remerciez-Moi et ne soyez pas ingrats envers Moi. »</tspan>
  </text>

  <!-- Thin Divider -->
  <line x1="42" y1="265" x2="758" y2="265" stroke="#2E323B" stroke-width="1.2"/>

  <!-- Footer Row -->
  <!-- Reference -->
  <text x="44" y="324" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="#CFAE68">Sourate Al-Baqarah</text>
  <text x="256" y="324" font-family="'Outfit', sans-serif" font-weight="500" font-size="20" fill="#8E887E"> · 2:152</text>

  <!-- 3 Native Buttons [ ▶ ]  [ 📖 ]  [ 🔗 ] -->
  <!-- 1. Play Audio (Emerald + Gold Border) -->
  <g transform="translate(615, 300)">
    <circle cx="22" cy="22" r="22" fill="#0F4D44" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <path d="M17,14 L30,22 L17,30 Z" fill="#F2E7D2"/>
  </g>
  <!-- 2. Quran Book -->
  <g transform="translate(675, 300)">
    <circle cx="22" cy="22" r="22" fill="#25282F" stroke="#3F4450" stroke-width="1"/>
    <path d="M12,28.5 A2.5,2.5 0 0,1 14.5,26 H28 V13 H14.5 A2.5,2.5 0 0,0 12,15.5 v13 z M12,28.5 A2.5,2.5 0 0,0 14.5,31 H28 v-2 H14.5 A2.5,2.5 0 0,1 12,28.5 z" fill="none" stroke="#F2E7D2" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <!-- 3. Share -->
  <g transform="translate(735, 300)">
    <circle cx="22" cy="22" r="22" fill="#25282F" stroke="#3F4450" stroke-width="1"/>
    <path d="M26,14 a3,3 0 1,0 -2.83,4 l-6.34,3.7 a3,3 0 0,0 0,2.6 l6.34,3.7 A3,3 0 1,0 26,26 a3,3 0 0,0 -1.17,0.24 L18.49,22.54 a3,3 0 0,0 0,-3.08 l6.34,-3.7 A3,3 0 0,0 26,14 z" fill="none" stroke="#F2E7D2" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
}

// =========================================================================
// 7. WIDGET CELESTIAL (Dashboard Céleste & 6 Prières 4x4) - 800 x 800 px
// =========================================================================
function generateCelestialSvg() {
  return `<svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
  ${commonDefs}
  <defs>
    <!-- Ciel crépusculaire flamboyant de la bannière dynamique -->
    <linearGradient id="celestialSky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0F2044"/>
      <stop offset="45%" stop-color="#8B2E0A"/>
      <stop offset="85%" stop-color="#FF8C00"/>
      <stop offset="100%" stop-color="#FCE4A0"/>
    </linearGradient>
    <clipPath id="bannerClip">
      <rect x="38" y="38" width="724" height="380" rx="20" ry="20"/>
    </clipPath>
  </defs>

  <!-- Card Background -->
  <rect x="16" y="16" width="768" height="768" rx="28" ry="28" fill="#1C1E22" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#shadow)"/>

  <!-- ========================================================= -->
  <!-- 1. BANNIÈRE CÉLESTE DYNAMIQUE EN HAUT                     -->
  <!-- ========================================================= -->
  <g clip-path="url(#bannerClip)">
    <!-- 1.1 Fond de ciel crépusculaire -->
    <rect x="38" y="38" width="724" height="380" fill="url(#celestialSky)"/>

    <!-- 1.2 Étoiles étincelantes dans le ciel supérieur -->
    <g fill="#FFFFFF" opacity="0.75">
      <circle cx="80" cy="75" r="1.5"/>
      <circle cx="160" cy="65" r="2.0"/>
      <circle cx="250" cy="85" r="1.2"/>
      <circle cx="340" cy="70" r="1.8"/>
      <circle cx="430" cy="60" r="2.2"/>
      <circle cx="530" cy="80" r="1.5"/>
      <circle cx="620" cy="65" r="2.0"/>
      <circle cx="700" cy="75" r="1.6"/>
      <circle cx="120" cy="115" r="1.4"/>
      <circle cx="210" cy="130" r="1.8"/>
      <circle cx="660" cy="120" r="1.5"/>
    </g>

    <!-- 1.3 Soleil rayonnant à l'horizon / coucher doré -->
    <g transform="translate(600, 210)">
      <circle cx="0" cy="0" r="60" fill="#FBBF24" opacity="0.30"/>
      <circle cx="0" cy="0" r="40" fill="#F59E0B" opacity="0.45"/>
      <circle cx="0" cy="0" r="25" fill="#FEF08A"/>
    </g>

    <!-- 1.4 Dunes distantes (Teinte ambre crépuscule) -->
    <path d="M38,280 Q180,240 380,270 T762,250 L762,418 L38,418 Z" fill="#B45309"/>

    <!-- 1.5 Silhouette de Mosquée & Minaret (à droite) -->
    <g fill="#78350F">
      <!-- Dôme -->
      <path d="M530,270 Q555,230 580,270 Z"/>
      <rect x="554" y="222" width="2" height="10"/>
      <!-- Minaret -->
      <rect x="500" y="210" width="10" height="60"/>
      <polygon points="498,210 505,190 512,210"/>
    </g>

    <!-- 1.6 Dunes intermédiaires (Ombre chaude saharienne) -->
    <path d="M38,320 Q220,280 460,330 T762,310 L762,418 L38,418 Z" fill="#78350F"/>

    <!-- 1.7 Dune avant-plan (Sol minéral) -->
    <path d="M38,370 Q300,345 540,380 T762,360 L762,418 L38,418 Z" fill="#451A03"/>

    <!-- 1.8 Scrim protecteur pour le texte -->
    <rect x="38" y="38" width="724" height="380" fill="black" opacity="0.22"/>
  </g>

  <!-- ========================================================= -->
  <!-- SURIMPRESSION TEXTUELLE DE LA BANNIÈRE                    -->
  <!-- ========================================================= -->
  <!-- En-tête : Pills gauche & droite -->
  <g transform="translate(54, 54)">
    <!-- Pill gauche : Grand Yoff ↻ (Bouton agrandi) -->
    <rect width="180" height="36" rx="18" fill="#0F4D44" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="80" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="15" fill="#F2E7D2" text-anchor="middle">Grand Yoff</text>
    <text x="145" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="17" fill="#F2E7D2">↻</text>

    <!-- Pill droite : Date grégorienne & hégirienne -->
    <rect x="432" width="260" height="36" rx="18" fill="#0F4D44" stroke="url(#goldPillGrad)" stroke-width="1.2"/>
    <text x="562" y="24" font-family="'Outfit', sans-serif" font-weight="700" font-size="14" fill="#F2E7D2" text-anchor="middle">sam. 3 oct. • 22 Rabia 1448</text>
  </g>

  <!-- Ligne Météo & Prochaine Prière -->
  <!-- Météo gauche : 28° Ciel dégagé / Ressenti 33° -->
  <text x="56" y="190" font-family="'Outfit', sans-serif" font-weight="900" font-size="58" fill="#F2E7D2">28°</text>
  <text x="175" y="166" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="#38BDF8">Ciel dégagé</text>
  <text x="175" y="196" font-family="'Outfit', sans-serif" font-weight="500" font-size="16" fill="#F1F5F9">Ressenti 33°</text>

  <!-- Prochaine Prière Hero (Capsule émeraude semi-transparente à droite) -->
  <g transform="translate(480, 126)">
    <rect width="266" height="88" rx="16" fill="#0F4D44" stroke="#165B50" stroke-width="1.5" opacity="0.92"/>
    <text x="24" y="28" font-family="'Outfit', sans-serif" font-weight="700" font-size="13" fill="#A7F3D0" letter-spacing="0.8">PROCHAINE PRIÈRE</text>
    <text x="24" y="58" font-family="'Outfit', sans-serif" font-weight="900" font-size="24" fill="#F2E7D2">Dhouhr</text>
    <text x="135" y="58" font-family="'Outfit', sans-serif" font-weight="700" font-size="22" fill="#46A081">13:43</text>
    <text x="24" y="78" font-family="'Outfit', sans-serif" font-weight="500" font-size="14" fill="#F2E7D2">dans 01:24</text>
  </g>

  <!-- Curseur de progression dynamique au bas de la bannière -->
  <rect x="56" y="396" width="688" height="6" rx="3" fill="#25282F"/>
  <rect x="56" y="396" width="412" height="6" rx="3" fill="url(#emeraldGrad)"/>

  <!-- Divider central -->
  <line x1="42" y1="438" x2="758" y2="438" stroke="#2E323B" stroke-width="1.2"/>

  <!-- ========================================================= -->
  <!-- 2. SECTION HORAIRES (5 Prières canoniques & Chourouq)       -->
  <!-- ========================================================= -->
  <!-- 1. Fajr -->
  <g transform="translate(42, 458)">
    <rect width="114" height="290" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="52" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#8E887E" text-anchor="middle">Fajr</text>
    <text x="57" y="145" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="#F2E7D2" text-anchor="middle">05:49</text>
    <text x="57" y="235" font-family="'KFGQPC', serif" font-size="21" fill="#64748B" text-anchor="middle">الفجر</text>
  </g>
  <!-- 2. Chourouq -->
  <g transform="translate(162, 458)">
    <rect width="114" height="290" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="52" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Chourouq</text>
    <text x="57" y="145" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="#F2E7D2" text-anchor="middle">07:05</text>
    <text x="57" y="235" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">الشروق</text>
  </g>
  <!-- 3. Dhouhr (ACTIVE HIGHLIGHT) -->
  <g transform="translate(282, 458)">
    <rect width="114" height="290" rx="14" ry="14" fill="#0F4D44" stroke="#46A081" stroke-width="2"/>
    <text x="57" y="52" font-family="'Outfit', sans-serif" font-weight="700" font-size="19" fill="#A7F3D0" text-anchor="middle">Dhouhr</text>
    <text x="57" y="145" font-family="'Outfit', sans-serif" font-weight="900" font-size="28" fill="#F2E7D2" text-anchor="middle">13:12</text>
    <text x="57" y="235" font-family="'KFGQPC', serif" font-size="22" fill="#A7F3D0" text-anchor="middle">الظهر</text>
  </g>
  <!-- 4. Asr -->
  <g transform="translate(402, 458)">
    <rect width="114" height="290" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="52" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#8E887E" text-anchor="middle">Asr</text>
    <text x="57" y="145" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="#F2E7D2" text-anchor="middle">16:32</text>
    <text x="57" y="235" font-family="'KFGQPC', serif" font-size="21" fill="#64748B" text-anchor="middle">العصر</text>
  </g>
  <!-- 5. Maghrib -->
  <g transform="translate(522, 458)">
    <rect width="114" height="290" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="52" font-family="'Outfit', sans-serif" font-weight="500" font-size="17" fill="#8E887E" text-anchor="middle">Maghrib</text>
    <text x="57" y="145" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="#F2E7D2" text-anchor="middle">19:15</text>
    <text x="57" y="235" font-family="'KFGQPC', serif" font-size="20" fill="#64748B" text-anchor="middle">المغرب</text>
  </g>
  <!-- 6. Icha -->
  <g transform="translate(642, 458)">
    <rect width="114" height="290" rx="14" ry="14" fill="#25282F"/>
    <text x="57" y="52" font-family="'Outfit', sans-serif" font-weight="500" font-size="18" fill="#8E887E" text-anchor="middle">Icha</text>
    <text x="57" y="145" font-family="'Outfit', sans-serif" font-weight="700" font-size="26" fill="#F2E7D2" text-anchor="middle">20:28</text>
    <text x="57" y="235" font-family="'KFGQPC', serif" font-size="21" fill="#64748B" text-anchor="middle">العشاء</text>
  </g>
</svg>`;
}

// Widget definition catalog
const widgets = [
  {
    key: 'medium',
    svgFile: '01_widget_preview_medium.svg',
    pngFile: 'widget_preview_medium.png',
    generate: generateMediumSvg,
  },
  {
    key: 'full',
    svgFile: '02_widget_preview_full.svg',
    pngFile: 'widget_preview_full.png',
    generate: generateFullSvg,
  },
  {
    key: 'small',
    svgFile: '03_widget_preview_small.svg',
    pngFile: 'widget_preview_small.png',
    generate: generateSmallSvg,
  },
  {
    key: 'hijri_square',
    svgFile: '04_widget_preview_hijri_square.svg',
    pngFile: 'widget_preview_hijri_square.png',
    generate: generateHijriSquareSvg,
  },
  {
    key: 'hijri',
    svgFile: '05_widget_preview_hijri.svg',
    pngFile: 'widget_preview_hijri.png',
    generate: generateHijriBannerSvg,
  },
  {
    key: 'verse',
    svgFile: '06_widget_preview_verse.svg',
    pngFile: 'widget_preview_verse.png',
    generate: generateVerseSvg,
  },
  {
    key: 'celestial',
    svgFile: '07_widget_preview_celestial.svg',
    pngFile: 'widget_preview_celestial.png',
    generate: generateCelestialSvg,
  },
];

async function main() {
  console.log('🚀 Generating official vector & PNG previews for the 6 Wal-Asr widgets...\n');

  for (const w of widgets) {
    const svgContent = w.generate();
    const svgPath = path.join(SVG_OUT_DIR, w.svgFile);
    fs.writeFileSync(svgPath, svgContent, 'utf-8');
    console.log(`[SVG] Generated: ${svgPath}`);

    // Render PNG via Sharp
    const pngBuffer = await sharp(Buffer.from(svgContent)).png().toBuffer();

    // 1. Save in assets/walasr_branding/PNG/widgets/
    const pngBrandingPath = path.join(PNG_OUT_DIR, w.pngFile);
    fs.writeFileSync(pngBrandingPath, pngBuffer);
    console.log(`[PNG] Saved to branding: ${pngBrandingPath}`);

    // 2. Deploy directly to android/app/src/main/res/drawable-nodpi/
    const androidPath = path.join(ANDROID_DRAWABLE_DIR, w.pngFile);
    fs.writeFileSync(androidPath, pngBuffer);
    console.log(`[ANDROID] Deployed to: ${androidPath} (${(pngBuffer.length / 1024).toFixed(1)} KB)\n`);
  }

  console.log('✅ All 6 widget miniatures generated and deployed successfully!');
}

main().catch(err => {
  console.error('Fatal error during preview generation:', err);
  process.exit(1);
});
