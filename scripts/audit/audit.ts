/* eslint-disable */
/**
 * Audit global Wal-Asr : cohérence calculs ⇄ notifications ⇄ natif ⇄ configuration.
 *
 * Lancer depuis la RACINE du projet :
 *   npx tsx --tsconfig scripts/audit/tsconfig.json scripts/audit/audit.ts [--online] [--tsc] [--gradle] [--no-sources]
 *
 * Écrit : audit-report.md, audit-report.json et audit-sources.txt (à joindre à la conversation).
 */
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { pathToFileURL } from 'url';

// Enregistre les extensions d'actifs multimédias pour éviter l'erreur "Invalid or unexpected token" dans Node.js
for (const ext of ['.mp3', '.wav', '.ogg', '.m4a', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']) {
  if (typeof require !== 'undefined' && (require as any).extensions) {
    (require as any).extensions[ext] = (module: any) => { module.exports = 1; };
  }
}

// ───────────────────────── Configuration ─────────────────────────
const ARGS = process.argv.slice(2);
const FLAG = (n: string) => ARGS.includes('--' + n);
const ROOT = path.resolve((ARGS.find((a) => a.startsWith('--root=')) || '').slice(7) || process.cwd());
const P = (...p: string[]) => path.join(ROOT, ...p);

const CFG = {
  manifest: 'android/app/src/main/AndroidManifest.xml',
  notifications: 'src/notifications/prayerNotifications.ts',
  prayerService: 'src/lib/prayerService.ts',
  physics: 'src/lib/astronomyPhysics.ts',
  ephemeris: 'src/lib/ephemeris.ts',
  settings: 'src/lib/settingsService.ts',
  adhanPlayer: 'src/lib/adhanPlayer.ts',
  banner: 'src/components/DynamicBanner.tsx',
  appTsx: 'App.tsx',
  indexJs: 'index.js',
  appJson: 'app.json',
  kotlinAdhan: 'android/app/src/main/java/com/walasr/app/adhan',
  kotlinWidget: 'android/app/src/main/java/com/walasr/app/widget',
  crescent: 'src/lib/crescentVisibility.ts',
  res: 'android/app/src/main/res',
  raw: 'android/app/src/main/res/raw',
};

// ───────────────────────── Rapport ─────────────────────────
type Status = 'pass' | 'warn' | 'fail' | 'skip';
type Res = { section: string; id: string; title: string; status: Status; detail: string };
const results: Res[] = [];
const ok = (detail = '') => ({ status: 'pass' as Status, detail });
const warn = (detail: string) => ({ status: 'warn' as Status, detail });
const bad = (detail: string) => ({ status: 'fail' as Status, detail });
const skip = (detail: string) => ({ status: 'skip' as Status, detail });
const ICON: Record<Status, string> = { pass: '[OK]', warn: '[!!]', fail: '[KO]', skip: '[--]' };

async function check(section: string, id: string, title: string, fn: () => any) {
  let status: Status = 'pass';
  let detail = '';
  try {
    const r = await fn();
    if (r) { status = r.status; detail = r.detail || ''; }
  } catch (e: any) {
    status = 'fail';
    detail = 'Exception : ' + String(e && e.stack ? e.stack : e).split('\n').slice(0, 3).join(' | ');
  }
  results.push({ section, id, title, status, detail });
  console.log(`${ICON[status]} ${id} ${title}${detail ? ' — ' + detail.split('\n')[0].slice(0, 160) : ''}`);
}

const read = (rel: string): string | null => {
  try { return fs.readFileSync(P(rel), 'utf8'); } catch { return null; }
};
const exists = (rel: string) => fs.existsSync(P(rel));
const listFiles = (rel: string, re: RegExp): string[] => {
  try { return fs.readdirSync(P(rel)).filter((f) => re.test(f)).map((f) => path.join(rel, f)); } catch { return []; }
};
function walk(dir: string, re: RegExp, out: string[] = []): string[] {
  let entries: fs.Dirent[] = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, re, out); else if (re.test(e.name)) out.push(full);
  }
  return out;
}

async function load(rel: string): Promise<any> {
  const full = P(rel);
  if (!fs.existsSync(full)) throw new Error('fichier introuvable : ' + rel);
  try {
    return await import(pathToFileURL(full).href);
  } catch (e: any) {
    throw new Error(`import de ${rel} impossible : ${String(e && e.message ? e.message : e).split('\n')[0]} ` +
      `(si un module natif manque, ajoute-le dans scripts/audit/tsconfig.json → paths → ./mocks/universal.cjs)`);
  }
}

// ───────────────────────── Environnement simulé ─────────────────────────
const G: any = globalThis;
const A: any = (G.__audit = G.__audit || {});
A.reset = () => {
  A.triggers = new Map(); A.channels = new Map(); A.storage = new Map();
  A.created = 0; A.cancelled = 0; A.nativeSchedule = null; A.nativeCalls = []; A.displayed = [];
};
A.reset(); A.os = 'android'; A.nativeAvailable = true; A.alarm = 1;

const RealDate = Date;
let FIXED: number | null = null;
class FakeDate extends RealDate {
  constructor(...a: any[]) {
    if (a.length === 0 && FIXED !== null) super(FIXED as number); else super(...(a as [any]));
  }
  static now() { return FIXED !== null ? FIXED : RealDate.now(); }
}
function setNow(ms: number | null) { FIXED = ms; G.Date = ms === null ? RealDate : (FakeDate as any); }

function tzOffsetMin(tz: string, at: Date): number {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p: any = {};
  for (const x of f.formatToParts(at)) p[x.type] = x.value;
  const asUtc = RealDate.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}
function hhmmIn(tz: string, d: Date): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
}
const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
function minDiff(a: string, b: string) { let d = toMin(a) - toMin(b); if (d > 720) d -= 1440; if (d < -720) d += 1440; return d; }

/** Applique le fuseau au processus et vérifie qu'il a bien été pris en compte (sinon false). */
function setProcessTz(tz: string): boolean {
  process.env.TZ = tz;
  const jan = new RealDate(2026, 0, 15, 12), jul = new RealDate(2026, 6, 15, 12);
  return -jan.getTimezoneOffset() === tzOffsetMin(tz, jan) && -jul.getTimezoneOffset() === tzOffsetMin(tz, jul);
}

const CITIES = [
  { name: 'Dakar', lat: 14.6937, lon: -17.4441, tz: 'Africa/Dakar' },
  { name: 'La Mecque', lat: 21.4225, lon: 39.8262, tz: 'Asia/Riyadh' },
  { name: 'Le Caire', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo' },
  { name: 'Istanbul', lat: 41.0082, lon: 28.9784, tz: 'Europe/Istanbul' },
  { name: 'Djakarta', lat: -6.2088, lon: 106.8456, tz: 'Asia/Jakarta' },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' },
  { name: 'Casablanca', lat: 33.5731, lon: -7.5898, tz: 'Africa/Casablanca' },
];
const DATES: Array<[number, number, number]> = [[2026, 3, 20], [2026, 6, 21], [2026, 9, 23], [2026, 12, 21]];
const METHODS = ['MuslimWorldLeague', 'Egyptian', 'UmmAlQura', 'NorthAmerica'];

const DEG = Math.PI / 180;
function sunAlt(Astronomy: any, t: Date, obs: any): number {
  const eq = Astronomy.Equator(Astronomy.Body.Sun, t, obs, true, true);
  return Astronomy.Horizon(t, obs, eq.ra, eq.dec, undefined).altitude;
}

// ═══════════════════════════ A. Statique ═══════════════════════════
async function sectionStatic() {
  const S = 'A. Configuration & natif';

  // Manifeste : on préfère le manifeste FUSIONNÉ d'un build (il contient ce qu'ajoutent Notifee et les libs).
  let manifestRel = CFG.manifest;
  const merged = walk(P('android/app/build/intermediates/merged_manifests'), /^AndroidManifest\.xml$/).sort();
  const mergedPath = merged.length ? merged[merged.length - 1] : null;
  const manifest = mergedPath ? fs.readFileSync(mergedPath, 'utf8') : read(manifestRel);
  const manifestSrc = mergedPath ? 'manifeste fusionné du build' : 'manifeste source (les permissions des bibliothèques ne sont pas visibles)';

  await check(S, 'A1', 'Permissions de notification / alarmes', () => {
    if (!manifest) return bad('AndroidManifest.xml introuvable');
    const has = (n: string) => new RegExp(`uses-permission[^>]*android:name="android\\.permission\\.${n}"`).test(manifest);
    const miss: string[] = [];
    if (!has('POST_NOTIFICATIONS')) miss.push('POST_NOTIFICATIONS (Android 13+ : sans elle, aucune notification)');
    if (!has('SCHEDULE_EXACT_ALARM') && !has('USE_EXACT_ALARM')) miss.push('SCHEDULE_EXACT_ALARM ou USE_EXACT_ALARM (alarmes à la minute)');
    if (!has('RECEIVE_BOOT_COMPLETED')) miss.push('RECEIVE_BOOT_COMPLETED (réarmement après redémarrage)');
    if (!has('WAKE_LOCK')) miss.push('WAKE_LOCK');
    return miss.length ? (mergedPath ? bad : warn)(`${manifestSrc} — absentes : ${miss.join(' ; ')}`) : ok(manifestSrc);
  });

  await check(S, 'A2', 'Réarmement des alarmes natives (redémarrage / heure / mise à jour)', () => {
    if (!manifest) return skip('pas de manifeste');
    const kt = walk(P(CFG.kotlinAdhan), /\.kt$/).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const acts = ['BOOT_COMPLETED', 'TIME_SET', 'TIMEZONE_CHANGED', 'MY_PACKAGE_REPLACED'];
    const inManifest = acts.filter((a) => manifest.includes(a));
    const inKotlin = acts.filter((a) => kt.includes(a));
    const miss = acts.filter((a) => !inManifest.includes(a) || !inKotlin.includes(a));
    return miss.length
      ? warn(`non gérés (manifeste ET Kotlin requis) : ${miss.join(', ')} → après un redémarrage ou un changement d'heure, l'adhan natif peut ne plus sonner`)
      : ok();
  });

  await check(S, 'A3', 'Service de lecture : type de service au premier plan', () => {
    if (!manifest) return skip('pas de manifeste');
    const m = manifest.match(/<service[^>]*AdhanPlayerService[^>]*>/s);
    if (!m) return warn('AdhanPlayerService non déclaré dans le manifeste');
    return /foregroundServiceType="[^"]*mediaPlayback/.test(m[0]) ? ok() : bad('foregroundServiceType="mediaPlayback" manquant (plantage possible sur Android 14+)');
  });

  await check(S, 'A4', 'app.json ⇄ manifeste (dérive des permissions)', () => {
    const aj = read(CFG.appJson); if (!aj || !manifest) return skip('app.json ou manifeste absent');
    let perms: string[] = [];
    try { perms = JSON.parse(aj).expo.android.permissions || []; } catch { return skip('app.json illisible'); }
    const miss = perms.filter((p) => !manifest.includes(p));
    return miss.length ? warn(`déclarées dans app.json mais absentes du manifeste (android/ est versionné : app.json n'est pas appliqué) : ${miss.join(', ')}`) : ok();
  });

  await check(S, 'A5', 'Ressources : icône de notification et sons', () => {
    const miss: string[] = [];
    const all = walk(P(CFG.res), /\.(png|xml|webp)$/);
    if (!all.some((f) => /notification_icon\.(png|xml|webp)$/.test(f))) miss.push('notification_icon (smallIcon)');
    if (!all.some((f) => /ic_launcher\.(png|xml|webp)$/.test(f))) miss.push('ic_launcher (largeIcon)');
    const ap = read(CFG.adhanPlayer) || '';
    let raws: string[] = [];
    const lit = ap.match(/BUNDLED_RAW_SOUNDS[^=]*=\s*\[([^\]]*)\]/s);
    if (lit) raws = raws.concat([...lit[1].matchAll(/['"](\w+)['"]/g)].map((m) => m[1]));
    const tbl = ap.match(/SOUND_KEY_TO_RAW[^=]*=\s*\{([\s\S]*?)\n\};/);
    if (tbl) raws = raws.concat([...tbl[1].matchAll(/:\s*['"](\w+)['"]/g)].map((m) => m[1]));
    raws = [...new Set(raws)];
    const files = new Set(listFiles(CFG.raw, /\.(mp3|ogg|wav|m4a)$/).map((f) => path.basename(f).replace(/\.[^.]+$/, '')));
    for (const r of raws) if (!files.has(r)) miss.push(`res/raw/${r}.* (listé dans BUNDLED_RAW_SOUNDS)`);
    const badNames = [...files].filter((f) => !/^[a-z0-9_]+$/.test(f));
    if (badNames.length) miss.push('noms invalides pour Android : ' + badNames.join(', '));
    if (!raws.length) miss.push('aucun nom de son lu dans adhanPlayer.ts (analyse impossible)');
    return miss.length ? bad('manquant : ' + miss.join(' ; ')) : ok(`${raws.length} sons déclarés, tous présents`);
  });

  await check(S, 'A6', 'Qualité audio des adhans (débit / durée estimés)', () => {
    const files = listFiles(CFG.raw, /\.mp3$/);
    if (!files.length) return skip('aucun mp3');
    const lows: string[] = []; const longs: string[] = [];
    for (const f of files) {
      const info = mp3Info(fs.readFileSync(P(f)));
      if (!info) continue;
      if (info.kbps < 32) lows.push(`${path.basename(f)} ${info.kbps} kbit/s`);
      if (info.seconds > 330) longs.push(`${path.basename(f)} ${Math.round(info.seconds)} s`);
    }
    const parts: string[] = [];
    if (lows.length) parts.push(`débit < 32 kbit/s (qualité téléphone) : ${lows.slice(0, 4).join(', ')}${lows.length > 4 ? '…' : ''}`);
    if (longs.length) parts.push(`> 5 min : ${longs.join(', ')} (vérifier l'arrêt automatique du service)`);
    return parts.length ? warn(parts.join(' ; ')) : ok(`${files.length} fichiers`);
  });

  await check(S, 'A7', 'Pont JS ⇄ Kotlin (méthodes appelées / exposées)', () => {
    const ts = read(CFG.adhanPlayer); const kt = walk(P(CFG.kotlinAdhan), /Module\.kt$/).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    if (!ts || !kt) return skip('adhanPlayer.ts ou AdhanPlayerModule.kt absent');
    const exposed = new Set([...kt.matchAll(/@ReactMethod(?:\([^)]*\))?\s*fun\s+(\w+)/g)].map((m) => m[1]));
    const v = ts.match(/(?:const|let|var)\s+(\w+)\s*(?::[^=]+)?=[^;]*\bNativeModules\.\w+/s);
    if (!v) return warn('variable du module natif introuvable dans adhanPlayer.ts');
    const called = new Set([...ts.matchAll(new RegExp(`\\b${v[1]}\\??\\.(\\w+)\\s*\\(`, 'g'))].map((m) => m[1]));
    const miss = [...called].filter((c) => !exposed.has(c));
    return miss.length ? bad(`appelées côté JS mais absentes du Kotlin (@ReactMethod) : ${miss.join(', ')}`) : ok(`${called.size} méthodes appelées, toutes exposées`);
  });

  await check(S, 'A8', 'Réglages : clés de notification ⇄ valeurs par défaut', () => {
    const st = read(CFG.settings); if (!st) return skip('settingsService.ts absent');
    const u = st.match(/export type NotificationPrayerKey\s*=([^;]+);/s);
    if (!u) return warn('type NotificationPrayerKey introuvable');
    const keys = [...u[1].matchAll(/['"](\w+)['"]/g)].map((m) => m[1]);
    const miss = keys.filter((k) => !new RegExp(`\\b${k}\\s*:`).test(st));
    return miss.length ? warn(`clés sans valeur par défaut apparente : ${miss.join(', ')}`) : ok(`${keys.length} clés : ${keys.join(', ')}`);
  });

  await check(S, 'A9', 'Enregistrement des évènements Notifee (index.js)', () => {
    const ix = read(CFG.indexJs); if (!ix) return skip('index.js absent');
    const m: string[] = [];
    if (!/onBackgroundEvent/.test(ix)) m.push('onBackgroundEvent');
    if (!/onForegroundEvent/.test(ix)) m.push('onForegroundEvent');
    return m.length ? bad('manquant : ' + m.join(', ')) : ok();
  });

  await check(S, 'A10', 'Widget Kotlin : identifiants non déclarés / seuils différents de l\'app', () => {
    const files = walk(P(CFG.kotlinWidget), /\.kt$/);
    if (!files.length) return skip('aucun fichier widget');
    const issues: string[] = [];
    for (const f of files) {
      const t = fs.readFileSync(f, 'utf8');
      if (/\bdividerColor\b/.test(t) && !/\b(val|var)\s+dividerColor\b/.test(t)) issues.push(`${path.basename(f)} : dividerColor utilisé sans déclaration`);
      const m = t.match(/isNight\s*=\s*\w+\s*<\s*(-?\d+(?:\.\d+)?)f?/);
      if (m) {
        const banner = read(CFG.banner) || '';
        const n = banner.match(/NIGHT_ALT\s*=\s*(-?\d+)/);
        if (n && Number(n[1]) !== Number(m[1])) issues.push(`${path.basename(f)} : nuit à ${m[1]}° alors que l'app utilise ${n[1]}°`);
      }
    }
    return issues.length ? bad(issues.join(' ; ')) : ok();
  });

  await check(S, 'A11', 'Widget : valeurs par défaut factices dans la mise en page', () => {
    const lay = walk(P(CFG.res, 'layout'), /widget.*\.xml$/);
    let n = 0;
    for (const f of lay) n += (fs.readFileSync(f, 'utf8').match(/android:text="[^"]*\d[^"]*"/g) || []).length;
    return n ? warn(`${n} textes avec chiffres en dur (ex. « 28° », « 13:43 ») : ils s'affichent si la mise à jour échoue → utiliser tools:text`) : ok();
  });

  await check(S, 'A12', 'Widget : hauteur du Soleil lue dans le payload (figée hors application)', () => {
    const files = walk(P(CFG.kotlinWidget), /Provider\.kt$/).filter((f) => /optDouble\("sunAlt"\)/.test(fs.readFileSync(f, 'utf8')));
    return files.length
      ? warn(`${files.map((f) => path.basename(f)).join(', ')} : sunAlt vient du dernier envoi de l'app → le ciel du widget ne suit pas le temps réel quand l'app est fermée (calculer la hauteur du Soleil en Kotlin à partir de latitude / longitude / heure)`)
      : ok();
  });

  await check(S, 'A13', 'Widget : murs blancs recolorés la nuit (rect ET path)', () => {
    const t = read(CFG.kotlinWidget + '/BannerWidgetRenderer.kt'); if (!t) return skip('BannerWidgetRenderer.kt absent');
    const rectOnly = /Regex\("""<rect[^"]*fill="#fff"/.test(t) && !/Regex\("""<path[^"]*fill="#fff"/.test(t);
    const stars = /opacity|STAR_D/i.test(t.slice(t.indexOf('fun recolorBaseSvg')));
    const parts: string[] = [];
    if (rectOnly) parts.push('seuls les <rect> blancs sont recolorés : le dôme et les arches (<path fill="#fff">) restent blancs la nuit');
    if (!stars) parts.push('les étoiles ne sont pas atténuées (ni par le jour ni par les nuages)');
    return parts.length ? warn(parts.join(' ; ') + ' — écart avec DynamicBanner.tsx') : ok();
  });

  await check(S, 'A14', 'Manifeste : actions système valides', () => {
    const m = read(CFG.manifest); if (!m) return skip('pas de manifeste');
    const bogus = m.includes('android.intent.action.TIME_CHANGED');
    return bogus ? warn('« android.intent.action.TIME_CHANGED » n\'existe pas : utiliser android.intent.action.TIME_SET (les widgets concernés ne reçoivent rien)') : ok();
  });

  await check(S, 'A15', 'MainApplication : modules natifs enregistrés', () => {
    const t = walk(P('android/app/src/main/java'), /MainApplication\.kt$/).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    if (!t) return skip('MainApplication.kt introuvable');
    const miss = ['AdhanPlayerPackage', 'PrayerWidgetPackage'].filter((n) => !t.includes(n));
    return miss.length ? bad(`non enregistré : ${miss.join(', ')} → NativeModules sera vide, repli sur l'ancien mode (sans alarmes natives)`) : ok();
  });

  await check(S, 'A16', 'iOS : sons compatibles avec les notifications', () => {
    const files = listFiles('src/assets/audio', /\.(mp3|wav|caf|aiff)$/);
    if (!files.length) return skip('aucun fichier src/assets/audio');
    const notifications = read('src/notifications/prayerNotifications.ts') || '';
    const iosSoundBlocks = [...notifications.matchAll(/ios:\s*\{([^}]*)\}/gs)];
    const usesSystemSound = iosSoundBlocks.length > 0 && iosSoundBlocks.every((match) =>
      /sound:\s*['"]default['"]/.test(match[1])
    );
    if (usesSystemSound) {
      return ok(`${files.length} fichiers conservés pour la lecture complète ; les notifications iOS utilisent la sonnerie système`);
    }
    const longs: string[] = [];
    for (const f of files) {
      if (!/\.mp3$/.test(f)) continue;
      const i = mp3Info(fs.readFileSync(P(f)));
      if (i && i.seconds > 30) longs.push(`${path.basename(f)} ${Math.round(i.seconds)} s`);
    }
    return longs.length ? warn(`${longs.length}/${files.length} fichiers > 30 s (iOS joue alors le son par défaut, pas l'adhan) : ${longs.slice(0, 3).join(', ')}…`) : ok(`${files.length} fichiers`);
  });

  await check(S, 'A17', 'Build : signature de la version release', () => {
    const g = read('android/app/build.gradle'); if (!g) return skip('build.gradle absent');
    const rel = g.match(/buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?signingConfig\s+signingConfigs\.(\w+)/);
    if (!rel || rel[1] !== 'release') return warn('la release doit utiliser une clé de publication externe, jamais la clé debug');
    const keys = ['WALASR_UPLOAD_STORE_FILE', 'WALASR_UPLOAD_STORE_PASSWORD', 'WALASR_UPLOAD_KEY_ALIAS', 'WALASR_UPLOAD_KEY_PASSWORD'];
    const configured = keys.every((key) => new RegExp(`\\b${key}\\b`).test(g));
    if (!configured) return warn('configuration de signature release incomplète');
    const missing = keys.filter((key) => !process.env[key]);
    return missing.length
      ? warn(`signature configurée sans clé disponible dans cet environnement ; définir localement : ${missing.join(', ')}`)
      : ok('clé de publication configurée dans l’environnement');
  });
}

function mp3Info(buf: Buffer): { kbps: number; seconds: number } | null {
  let i = 0;
  if (buf.slice(0, 3).toString() === 'ID3') i = 10 + (((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f));
  const end = Math.min(buf.length - 4, i + 100000);
  for (; i < end; i++) {
    if (buf[i] === 0xff && (buf[i + 1] & 0xe0) === 0xe0) {
      const ver = (buf[i + 1] >> 3) & 3, layer = (buf[i + 1] >> 1) & 3, br = (buf[i + 2] >> 4) & 15, sr = (buf[i + 2] >> 2) & 3;
      if (ver === 1 || layer !== 1 || br === 0 || br === 15 || sr === 3) continue;
      const t = ver === 3 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
      return { kbps: t[br], seconds: (buf.length * 8) / (t[br] * 1000) };
    }
  }
  return null;
}

// ═══════════════════════════ B. Horaires de prière vs astronomie ═══════════════════════════
async function sectionPrayerMath() {
  const S = 'B. Horaires de prière ⇄ astronomie';
  let prayer: any, Astronomy: any;
  try { prayer = await load(CFG.prayerService); Astronomy = await import('astronomy-engine'); Astronomy = Astronomy.default && Astronomy.Body ? Astronomy : (Astronomy.default || Astronomy); }
  catch (e: any) { await check(S, 'B0', 'Chargement prayerService + astronomy-engine', () => bad(e.message)); return; }

  await check(S, 'B1', 'Soleil / Maghrib / Fajr / Isha / Dhuhr / Asr cohérents avec la position réelle du Soleil', () => {
    const worst: Record<string, { v: number; ctx: string }> = {};
    const rec = (k: string, v: number, ctx: string) => { if (!worst[k] || Math.abs(v) > Math.abs(worst[k].v)) worst[k] = { v, ctx }; };
    const earlyDhuhrRounding: string[] = [];
    let n = 0;
    for (const c of CITIES) for (const [y, mo, d] of DATES) for (const method of METHODS) for (const madhab of ['shafi', 'hanafi']) {
      const params = prayer.getCalculationParameters(method, madhab);
      const sum = prayer.getPrayerTimesForLocation(c.lat, c.lon, new RealDate(y, mo - 1, d, 12), method, madhab);
      const T: any = {}; for (const p of sum.prayers) T[p.id] = p.date;
      const obs = new Astronomy.Observer(c.lat, c.lon, 0);
      const adj = (k: string) => (((params.adjustments || {})[k] || 0) + ((params.methodAdjustments || {})[k] || 0)) * 60000;
      const ctx = `${c.name} ${y}-${mo}-${d} ${method}/${madhab}`;
      rec('lever (°)', sunAlt(Astronomy, new RealDate(T.sunrise - adj('sunrise')), obs) + 0.833, ctx);
      if (!params.maghribAngle) rec('coucher (°)', sunAlt(Astronomy, new RealDate(T.maghrib - adj('maghrib')), obs) + 0.833, ctx);
      rec('Fajr (°)', sunAlt(Astronomy, new RealDate(T.fajr - adj('fajr')), obs) + (params.fajrAngle || 0), ctx);
      if (!params.ishaInterval) rec('Icha (°)', sunAlt(Astronomy, new RealDate(T.isha - adj('isha')), obs) + (params.ishaAngle || 0), ctx);
      const tr = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, new RealDate(T.dhuhr.getTime() - 12 * 3600000));
      rec('Dhuhr (min)', (T.dhuhr.getTime() - adj('dhuhr') - tr.time.date.getTime()) / 60000, ctx);
      if (T.dhuhr.getTime() + 1 < tr.time.date.getTime() + adj('dhuhr')) earlyDhuhrRounding.push(ctx);
      const ta = new RealDate(T.asr.getTime() - adj('asr'));
      const dec = Astronomy.Equator(Astronomy.Body.Sun, ta, obs, true, true).dec;
      const k = madhab === 'hanafi' ? 2 : 1;
      rec('Asr (°)', sunAlt(Astronomy, ta, obs) - Math.atan(1 / (k + Math.tan(Math.abs(c.lat - dec) * DEG))) / DEG, ctx);
      n++;
    }
    const TOL: Record<string, number> = { 'lever (°)': 0.35, 'coucher (°)': 0.35, 'Fajr (°)': 0.45, 'Icha (°)': 0.45, 'Dhuhr (min)': 1.5, 'Asr (°)': 0.55 };
    const bads = Object.entries(worst).filter(([k, w]) => Math.abs(w.v) > TOL[k]);
    const summary = Object.entries(worst).map(([k, w]) => `${k} max ${w.v.toFixed(2)}`).join(' ; ');
    return bads.length || earlyDhuhrRounding.length
      ? bad([
          ...bads.map(([k, w]) => `${k} ${w.v.toFixed(2)} (${w.ctx})`),
          ...(earlyDhuhrRounding.length ? [`arrondi Dhouhr antérieur au transit + marge (${earlyDhuhrRounding[0]})`] : []),
        ].join(' ; '))
      : ok(`${n} combinaisons ; écarts max : ${summary}`);
  });

  await check(S, 'B2', 'Qibla : gisement ⇄ formule du grand cercle', () => {
    const KAABA = { lat: 21.4225, lon: 39.8262 };
    const worst: string[] = []; let max = 0;
    for (const c of CITIES.filter((x) => x.name !== 'La Mecque')) {
      const sum = prayer.getPrayerTimesForLocation(c.lat, c.lon, new RealDate(2026, 5, 1, 12));
      const f1 = c.lat * DEG, f2 = KAABA.lat * DEG, dl = (KAABA.lon - c.lon) * DEG;
      const brg = (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / DEG + 360) % 360;
      const got = typeof sum.qiblaAngleExactDeg === 'number' ? sum.qiblaAngleExactDeg : sum.qiblaAngleDeg;
      let d = Math.abs(got - brg); if (d > 180) d = 360 - d;
      if (d > max) max = d;
      if (d > 0.6) worst.push(`${c.name} ${got.toFixed(1)}° vs ${brg.toFixed(1)}°`);
    }
    return worst.length ? bad(worst.join(' ; ')) : ok(`écart max ${max.toFixed(2)}°`);
  });

  await check(S, 'B3', 'Vendredi : Dhuhr devient Joumou\'a (nom + indicateur)', () => {
    const fri = prayer.getPrayerTimesForLocation(14.69, -17.44, new RealDate(2026, 9, 2, 12)); // vendredi
    const sat = prayer.getPrayerTimesForLocation(14.69, -17.44, new RealDate(2026, 9, 3, 12));
    if (typeof fri.isFriday !== 'boolean') return warn('isFriday absent : version de prayerService sans gestion du vendredi');
    const d1 = fri.prayers.find((p: any) => p.id === 'dhuhr'), d2 = sat.prayers.find((p: any) => p.id === 'dhuhr');
    const errs: string[] = [];
    if (!fri.isFriday) errs.push('2026-10-02 devrait être vendredi');
    if (sat.isFriday) errs.push('2026-10-03 ne devrait pas être vendredi');
    if (!/jou?mou?'?a|jumu/i.test(d1.name)) errs.push(`nom vendredi « ${d1.name} »`);
    if (/jou?mou?'?a|jumu/i.test(d2.name)) errs.push(`nom samedi « ${d2.name} »`);
    return errs.length ? bad(errs.join(' ; ')) : ok();
  });

  await check(S, 'B5', 'Position par défaut partagée entre réglages, météo et calculs', async () => {
    const st = await load(CFG.settings);
    const c = st.DEFAULT_SETTINGS && st.DEFAULT_SETTINGS.selectedCity;
    if (!c || !prayer.DEFAULT_LOCATION) return skip('DEFAULT_SETTINGS.selectedCity ou DEFAULT_LOCATION absent');
    const d = prayer.DEFAULT_LOCATION;
    const defaultLocation = await load('src/lib/defaultLocation.ts');
    const canonical = defaultLocation.DEFAULT_LOCATION;
    if (!canonical) return bad('src/lib/defaultLocation.ts n’exporte pas DEFAULT_LOCATION');
    const consumers = [
      'src/lib/prayerService.ts',
      'src/lib/weatherService.ts',
      'src/lib/ephemeris.ts',
      'src/lib/tidesService.ts',
      'src/components/DynamicBanner.tsx',
      'src/components/WeatherCard.tsx',
      'src/components/XEphemEarthTerminatorCard.tsx',
      'src/components/XEphemGlobalWeatherCard.tsx',
      'src/widget/syncPrayerWidget.ts',
    ];
    const unshared = consumers.filter((file) => !read(file)?.includes('DEFAULT_LOCATION'));
    if (unshared.length) return bad(`consommateurs sans source canonique : ${unshared.join(', ')}`);
    const coordinatesMatch =
      c.latitude === canonical.lat &&
      c.longitude === canonical.lon &&
      d.lat === canonical.lat &&
      d.lon === canonical.lon &&
      d.cityName === canonical.cityName;
    if (!coordinatesMatch) return bad('ville sélectionnée, calcul de prière et source canonique ont des coordonnées différentes');
    return ok(`${c.name} · réglages, météo, éphémérides, widgets et prière partagent la même position`);
  });

  if (FLAG('online')) {
    await check(S, 'B4', 'Horaires ⇄ API AlAdhan (en ligne, tolérance 2 min)', async () => {
      const ids: any = { MuslimWorldLeague: 3, Egyptian: 5, UmmAlQura: 4, NorthAmerica: 2 };
      const worst: string[] = []; let n = 0, max = 0;
      for (const c of CITIES.slice(0, 4)) for (const [y, mo, d] of [DATES[0], DATES[1]]) for (const method of ['MuslimWorldLeague', 'Egyptian']) {
        const url = `https://api.aladhan.com/v1/timings/${String(d).padStart(2, '0')}-${String(mo).padStart(2, '0')}-${y}?latitude=${c.lat}&longitude=${c.lon}&method=${ids[method]}&school=0&timezonestring=${encodeURIComponent(c.tz)}`;
        const r: any = await (globalThis as any).fetch(url).then((x: any) => x.json()).catch(() => null);
        if (!r || !r.data) continue;
        const sum = prayer.getPrayerTimesForLocation(c.lat, c.lon, new RealDate(y, mo - 1, d, 12), method, 'shafi');
        const names: any = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
        for (const p of sum.prayers) {
          const on = String(r.data.timings[names[p.id]]).slice(0, 5);
          const diff = Math.abs(minDiff(hhmmIn(c.tz, p.date), on));
          n++; if (diff > max) max = diff;
          if (diff > 2) worst.push(`${c.name} ${y}-${mo}-${d} ${method} ${p.id} ${diff} min`);
        }
        await new Promise((res) => setTimeout(res, 250));
      }
      if (!n) return skip('API injoignable');
      return worst.length ? bad(worst.slice(0, 5).join(' ; ')) : ok(`${n} horaires comparés, écart max ${max} min`);
    });
  } else {
    await check(S, 'B4', 'Horaires ⇄ API AlAdhan', () => skip('ajouter --online pour comparer à api.aladhan.com'));
  }
}

// ═══════════════════════════ C. Physique ═══════════════════════════
async function sectionPhysics() {
  const S = 'C. Physique & éphémérides';
  let ph: any; try { ph = await load(CFG.physics); } catch (e: any) { await check(S, 'C0', 'Chargement astronomyPhysics', () => bad(e.message)); return; }
  const has = (n: string) => typeof ph[n] === 'function';

  await check(S, 'C1', 'Réfraction : 34\' à l\'horizon, aller-retour vrai ⇄ apparent', () => {
    if (!has('getAtmosphericRefraction') || !has('getApparentAltitude') || !has('getTrueAltitude')) return skip('fonctions absentes');
    const r0 = ph.getAtmosphericRefraction(0, 1013.25, 15);
    const errs: string[] = [];
    if (r0 < 32.5 || r0 > 36) errs.push(`réfraction à 0° = ${r0.toFixed(1)}' (attendu ≈ 34')`);
    for (const h of [-1, 0, 1, 5, 30, 60]) {
      const back = ph.getTrueAltitude(ph.getApparentAltitude(h, 1013.25, 15), 1013.25, 15);
      if (Math.abs(back - h) > 0.02) errs.push(`aller-retour ${h}° → ${back.toFixed(3)}°`);
    }
    return errs.length ? bad(errs.join(' ; ')) : ok(`R(0°) = ${r0.toFixed(1)}'`);
  });

  await check(S, 'C2', 'Masse d\'air : 1 au zénith, ≈ 38 à l\'horizon, décroissante', () => {
    if (!has('calculateOpticalAirmass')) return skip('fonction absente');
    const f = ph.calculateOpticalAirmass; const errs: string[] = [];
    if (Math.abs(f(90) - 1) > 0.01) errs.push(`zénith ${f(90)}`);
    if (f(0) < 36 || f(0) > 40) errs.push(`horizon ${f(0).toFixed(1)}`);
    let prev = Infinity;
    for (let h = 0; h <= 90; h += 1) { const x = f(h); if (x > prev + 1e-9) { errs.push(`non monotone à ${h}°`); break; } prev = x; }
    return errs.length ? bad(errs.join(' ; ')) : ok();
  });

  await check(S, 'C3', 'Visibilité : monotone (poussière, humidité, pluie) et continue', () => {
    if (!has('calculatePhysicalVisibilityMeters')) return skip('fonction absente');
    const v = ph.calculatePhysicalVisibilityMeters; const errs: string[] = [];
    if (v(null, 0.15, 400, 70, 800) > v(null, 0.15, 20, 70, 800)) errs.push('plus de poussière donne plus de visibilité');
    if (v(null, 0.15, 20, 98, 800) > v(null, 0.15, 20, 40, 800)) errs.push('plus d\'humidité donne plus de visibilité');
    if (v(null, 0.15, 20, 70, 502) > v(null, 0.15, 20, 70, 800)) errs.push('la forte pluie augmente la visibilité');
    const a = v(null, 0.15, 199, 70, 800), b = v(null, 0.15, 201, 70, 800);
    if (Math.abs(a - b) > 0.2 * a) errs.push(`saut à 200 µg/m³ : ${a} → ${b}`);
    for (const x of [v(null, 0.05, 0, 10, 800), v(null, 3, 3000, 100, 761)]) if (x < 300 || x > 45000) errs.push(`hors bornes : ${x}`);
    return errs.length ? bad(errs.join(' ; ')) : ok();
  });

  await check(S, 'C4', 'Déclinaison magnétique : plages plausibles par ville', () => {
    if (!has('calculateMagneticDeclination')) return skip('fonction absente');
    const f = ph.calculateMagneticDeclination;
    const ranges: any[] = [['Dakar', 14.69, -17.44, -11, -4], ['Paris', 48.85, 2.35, -1, 4.5], ['New York', 40.71, -74.0, -15, -9], ['Riyad', 24.71, 46.68, 1, 7.5], ['Sydney', -33.87, 151.2, 10, 15]];
    const errs = ranges.filter(([, la, lo, a, b]) => { const d = f(la, lo); return !(d >= a && d <= b); }).map(([n, la, lo, a, b]) => `${n} ${f(la, lo)}° (attendu ${a}…${b})`);
    return errs.length ? bad(errs.join(' ; ')) : ok();
  });

  let eph: any, prayer: any;
  try { eph = await load(CFG.ephemeris); prayer = await load(CFG.prayerService); } catch (e: any) { await check(S, 'C5', 'Chargement ephemeris', () => bad(e.message)); return; }

  await check(S, 'C5', 'Éphémérides ⇄ prayerService : lever, midi solaire, aube astronomique (≤ 2,5 min)', () => {
    if (eph.calculateEphemeris.length > 0 && eph.calculateEphemeris.length < 5) return warn('calculateEphemeris sans paramètre de fuseau : comparaison faite dans le fuseau de la machine');
    const errs: string[] = []; let max = 0, n = 0;
    for (const c of CITIES.slice(0, 5)) for (const [y, mo, d] of DATES) {
      const day = new RealDate(y, mo - 1, d, 12);
      const off = tzOffsetMin(c.tz, day);
      const e = eph.calculateEphemeris(c.lat, c.lon, day, undefined, off);
      const s = prayer.getPrayerTimesForLocation(c.lat, c.lon, day, 'MuslimWorldLeague', 'shafi');
      const T: any = {}; for (const p of s.prayers) T[p.id] = p.date;
      const pairs: Array<[string, string, string, number]> = [
        ['lever', e.sunriseTime, hhmmIn(c.tz, T.sunrise), 2.5],
        ['midi', e.solarNoonTime, hhmmIn(c.tz, new RealDate(T.dhuhr.getTime() - 60000)), 2.5],
        ['aube astro.', e.astronomicalDawn, hhmmIn(c.tz, T.fajr), 2.5],
      ];
      for (const [k, a, b, tol] of pairs) {
        if (!a) continue;
        const diff = Math.abs(minDiff(a, b)); n++; if (diff > max) max = diff;
        if (diff > tol) errs.push(`${c.name} ${y}-${mo}-${d} ${k} ${a} vs ${b}`);
      }
    }
    return errs.length ? bad(errs.slice(0, 4).join(' ; ')) : ok(`${n} comparaisons, écart max ${max} min`);
  });

  await check(S, 'C6', 'isSunUp ⇄ heures de lever / coucher (cohérence ±3 min)', () => {
    if (typeof eph.isSunUp !== 'function') return skip('isSunUp absent');
    const errs: string[] = [];
    for (const c of CITIES.slice(0, 5)) for (const [y, mo, d] of DATES) {
      const s = prayer.getPrayerTimesForLocation(c.lat, c.lon, new RealDate(y, mo - 1, d, 12), 'MuslimWorldLeague', 'shafi');
      const T: any = {}; for (const p of s.prayers) T[p.id] = p.date;
      const r = T.sunrise.getTime(), m = T.maghrib.getTime();
      if (eph.isSunUp(c.lat, c.lon, new RealDate(r - 180000))) errs.push(`${c.name} ${y}-${mo}-${d} : levé 3 min AVANT le lever`);
      if (!eph.isSunUp(c.lat, c.lon, new RealDate(r + 180000))) errs.push(`${c.name} ${y}-${mo}-${d} : couché 3 min APRÈS le lever`);
      if (!eph.isSunUp(c.lat, c.lon, new RealDate(m - 180000))) errs.push(`${c.name} ${y}-${mo}-${d} : couché 3 min AVANT le coucher`);
      if (eph.isSunUp(c.lat, c.lon, new RealDate(m + 180000))) errs.push(`${c.name} ${y}-${mo}-${d} : levé 3 min APRÈS le coucher`);
    }
    return errs.length ? bad(errs.slice(0, 4).join(' ; ')) : ok();
  });

  await check(S, 'C7', 'Lune : fraction éclairée ⇄ angle de phase ⇄ code de phase', () => {
    const errs: string[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new RealDate(RealDate.UTC(2026, i, 10, 12));
      const e = eph.calculateEphemeris(14.69, -17.44, d, undefined, 0);
      const expected = ((1 - Math.cos(e.phaseAngle * DEG)) / 2) * 100;
      if (Math.abs(expected - e.moonFraction) > 3) errs.push(`${d.toISOString().slice(0, 10)} fraction ${e.moonFraction} vs ${expected.toFixed(1)}`);
      if (eph.getMoonPhaseCode(e.phaseAngle) !== e.moonPhaseCode) errs.push(`${d.toISOString().slice(0, 10)} code ${e.moonPhaseCode}`);
    }
    return errs.length ? bad(errs.slice(0, 4).join(' ; ')) : ok();
  });

  await check(S, 'C8', 'Visibilité du croissant : critères Odeh / Yallop (lag négatif et lag positif)', async () => {
    let crescMod: any;
    try { crescMod = await load(CFG.crescent); } catch (e: any) { return skip('crescentVisibility absent'); }
    const f = crescMod.calculateCrescentVisibility;
    if (typeof f !== 'function') return skip('calculateCrescentVisibility absent');
    const errs: string[] = [];

    // Cas 1 : 10/10/2026 10:40 UTC - Nouvelle lune pas encore née à La Mecque (lag -17 min, non visible)
    const m1 = f(21.4225, 39.8262, new RealDate('2026-10-10T10:40:00Z'), 'fr');
    if (m1.lagMinutes !== -17 || m1.criterionKey !== 'not_new_crescent' || m1.isVisible !== false) {
      errs.push(`La Mecque 10/10 : lag ${m1.lagMinutes}m, clé ${m1.criterionKey}, visible ${m1.isVisible}`);
    }

    // Cas 2 : 10/10/2026 10:40 UTC - Coucher de la Lune avant coucher du Soleil à Dakar (lag -9 min, non visible)
    const d1 = f(14.6937, -17.4441, new RealDate('2026-10-10T10:40:00Z'), 'fr');
    if (d1.lagMinutes !== -9 || d1.criterionKey !== 'moonset_before_sunset' || d1.isVisible !== false) {
      errs.push(`Dakar 10/10 : lag ${d1.lagMinutes}m, clé ${d1.criterionKey}, visible ${d1.isVisible}`);
    }

    // Cas 3 : 11/10/2026 18:00 UTC - Croissant visible le lendemain à Dakar (lag +31 min, zone B Odeh, visible)
    const d2 = f(14.6937, -17.4441, new RealDate('2026-10-11T18:00:00Z'), 'fr');
    if (d2.lagMinutes <= 0 || !d2.isVisible) {
      errs.push(`Dakar 11/10 : lag ${d2.lagMinutes}m, clé ${d2.criterionKey}, visible ${d2.isVisible}`);
    }

    return errs.length
      ? bad(errs.join(' ; '))
      : ok(`10/10 non visible (Mecque -17m, Dakar -9m) ; 11/10 visible (Dakar +${d2.lagMinutes}m, zone ${d2.odehZone})`);
  });
}

// ═══════════════════════════ E. Notifications simulées ═══════════════════════════
type Scenario = { name: string; os: 'android' | 'ios'; native: boolean; tz?: string; lat: number; lon: number; nowIso: string; remind: number; night: boolean; lang: 'fr' | 'en' | 'ar' };

function findDefaults(mod: any): any {
  for (const k of Object.keys(mod || {})) { const v = mod[k]; if (v && typeof v === 'object' && v.adhanAudio) return v; }
  for (const k of Object.keys(mod || {})) { if (/default.*settings/i.test(k) && typeof mod[k] === 'function') { try { const v = mod[k](); if (v && v.adhanAudio) return v; } catch {} } }
  return {};
}

function buildSettings(defaults: any, sc: Scenario, hijri: number) {
  const aa = defaults.adhanAudio || {};
  return {
    ...defaults,
    calculationMethod: 'MuslimWorldLeague', madhab: 'shafi', offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    highLatitudeRule: 'middleofthenight', polarCircleResolution: 'AqrabBalad', hijriAdjustment: hijri,
    adhanAudio: { ...aa, fajr: true, sunrise: true, dhuhr: true, asr: true, maghrib: true, isha: true, middleOfTheNight: sc.night, lastThirdOfTheNight: sc.night, preReminderMinutes: sc.remind, soundType: aa.soundType || 'makkah', fajrSoundType: aa.fajrSoundType || 'fajr_makkah' },
  };
}

/** Recalcule, indépendamment du service de notifications, ce qui DOIT être planifié. */
function expectedPlan(prayer: any, s: any, sc: Scenario, nowMs: number) {
  const now = new RealDate(nowMs);
  const horizonEnd = new RealDate(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59, 59, 999).getTime();
  const exp = new Map<string, { id: string; ms: number }>();
  const days = new Map<string, Set<string>>();
  for (let d = 0; d <= 7; d++) {
    const day = d === 0 ? now : new RealDate(now.getFullYear(), now.getMonth(), now.getDate() + d, 12);
    const sum = prayer.getPrayerTimesForLocation(sc.lat, sc.lon, day, s.calculationMethod, s.madhab, s.offsets, s.highLatitudeRule, s.polarCircleResolution);
    const items = sum.prayers.map((p: any) => ({ id: p.id, ms: p.date.getTime() }));
    if (sum.middleOfTheNightDate) items.push({ id: 'middleOfTheNight', ms: sum.middleOfTheNightDate.getTime() });
    if (sum.lastThirdOfTheNightDate) items.push({ id: 'lastThirdOfTheNight', ms: sum.lastThirdOfTheNightDate.getTime() });
    for (const it of items) {
      if (!s.adhanAudio[it.id]) continue;
      if (it.ms <= nowMs || it.ms > horizonEnd) continue;
      exp.set(`${it.id}@${it.ms}`, it);
      const dk = new RealDate(it.ms).toDateString();
      if (!days.has(dk)) days.set(dk, new Set());
      days.get(dk)!.add(it.id);
    }
  }
  return { exp, days, horizonEnd };
}

function verifyPlan(exp: Map<string, any>, s: any, sc: Scenario, nowMs: number, days: Map<string, Set<string>>): string[] {
  const v: string[] = [];
  const trig: any[] = [...A.triggers.values()];
  const parse = (id: string, re: RegExp) => { const m = id.match(re); return m ? { id: m[1], ms: Number(m[2]) } : null; };
  const actual = new Map<string, Set<string>>();
  const add = (k: string, src: string) => { if (!actual.has(k)) actual.set(k, new Set()); actual.get(k)!.add(src); };

  for (const t of trig) {
    const p = parse(t.n.id, /^wal_asr_prayer_(\w+?)_(\d{10,})$/);
    if (!p) continue;
    add(`${p.id}@${p.ms}`, 'notifee');
    if (t.t.timestamp !== p.ms) v.push(`${t.n.id} : timestamp du déclencheur ≠ identifiant`);
    if (t.n.android && t.n.android.timestamp !== undefined && t.n.android.timestamp !== p.ms) v.push(`${t.n.id} : horodatage affiché ≠ identifiant`);
    const to = t.n.android && t.n.android.timeoutAfter;
    if (to !== undefined && (to <= 0 || to > 12 * 3600000)) v.push(`${t.n.id} : timeoutAfter ${to}`);
  }
  const natives: any[] = Array.isArray(A.nativeSchedule) ? A.nativeSchedule : [];
  for (const nItem of natives) {
    const p = parse(String(nItem.id), /^prayer_(\w+?)_(\d{10,})$/);
    if (!p) continue;
    add(`${p.id}@${p.ms}`, 'native');
    if (nItem.at !== p.ms) v.push(`${nItem.id} : heure native ≠ identifiant`);
  }
  if (sc.os === 'ios' && natives.length) v.push('alarmes natives planifiées sur iOS');
  if (sc.os === 'android' && sc.native && natives.length === 0) v.push('aucune alarme native planifiée alors que le module natif est disponible (chemin natif non exercé)');
  if (sc.os === 'android' && !sc.native && natives.length) v.push('alarmes natives sans module natif');

  const reminderKeys = new Set<string>();
  for (const t of trig) { const p = parse(t.n.id, /^wal_asr_remind_(\w+?)_(\d{10,})$/); if (p) reminderKeys.add(`${p.id}@${p.ms}`); }

  const iosMaxAt = sc.os === 'ios' ? Math.max(0, ...trig.map((t: any) => t.t.timestamp)) : Infinity;
  const missing: string[] = [];
  for (const [k, it] of exp) {
    const src = actual.get(k);
    const rem = s.adhanAudio.preReminderMinutes > 0 && ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].includes(it.id) && it.ms - s.adhanAudio.preReminderMinutes * 60000 > nowMs;
    if (!src) { if (!(sc.os === 'ios' && it.ms > iosMaxAt)) missing.push(`${it.id} ${new RealDate(it.ms).toISOString()}`); }
    else if (src.size > 1) v.push(`alarme en DOUBLE (Notifee + natif) : ${it.id} ${new RealDate(it.ms).toISOString()}`);
    if (rem && !reminderKeys.has(`${it.id}@${it.ms - s.adhanAudio.preReminderMinutes * 60000}`) && !(sc.os === 'ios' && it.ms - s.adhanAudio.preReminderMinutes * 60000 > iosMaxAt)) {
      missing.push(`rappel ${it.id} ${new RealDate(it.ms).toISOString()}`);
    }
  }
  if (missing.length) v.push(`${missing.length} planifications manquantes (ex. ${missing.slice(0, 3).join(' ; ')})`);
  const extra = [...actual.keys()].filter((k) => !exp.has(k));
  if (extra.length) v.push(`${extra.length} planifications inattendues (ex. ${extra.slice(0, 3).join(' ; ')})`);
  const extraRem = [...reminderKeys].filter((k) => {
    const [id, ms] = k.split('@'); const prayerMs = Number(ms) + s.adhanAudio.preReminderMinutes * 60000;
    return !exp.has(`${id}@${prayerMs}`);
  });
  if (s.adhanAudio.preReminderMinutes > 0 && extraRem.length) v.push(`${extraRem.length} rappels sans prière correspondante`);
  if (s.adhanAudio.preReminderMinutes === 0 && reminderKeys.size) v.push('rappels planifiés alors que preReminderMinutes = 0');

  if (sc.os === 'ios' && trig.length > 60) v.push(`iOS : ${trig.length} notifications en attente (> 60)`);
  if (sc.os === 'android' && trig.length + natives.length > 450) v.push(`Android : ${trig.length + natives.length} alarmes (limite système 500)`);

  // Chaque jour complet doit contenir les 5 prières
  const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const dayKeys = [...days.keys()].sort((a, b) => new RealDate(a).getTime() - new RealDate(b).getTime());
  for (const dk of dayKeys.slice(1, -1)) {
    const miss = FIVE.filter((f) => !days.get(dk)!.has(f));
    if (miss.length) v.push(`jour ${dk} : prières absentes du plan (${miss.join(', ')})`);
  }
  if (dayKeys.length < 7) v.push(`horizon : seulement ${dayKeys.length} jour(s) planifié(s) sur 7`);

  // Contenu : « Ensuite » ne doit pas citer un évènement de nuit ; Joumou'a le vendredi
  let friday = 0, fridayOk = 0;
  for (const t of trig) {
    const p = parse(t.n.id, /^wal_asr_prayer_(\w+?)_(\d{10,})$/); if (!p) continue;
    const text = `${t.n.body || ''} ${(t.n.android && t.n.android.style && t.n.android.style.text) || ''}`;
    if (!/^(middleOfTheNight|lastThirdOfTheNight)$/.test(p.id) && /(Milieu de la nuit|Midnight|Tahajjud|منتصف الليل|التهجد)/.test(text)) v.push(`${t.n.id} : « Ensuite » cite un évènement de nuit`);
    if (p.id === 'dhuhr' && new RealDate(p.ms).getDay() === 5 && sc.lang === 'fr') { friday++; if (/jou?mou?'?a/i.test(t.n.title)) fridayOk++; }
  }
  if (friday && !fridayOk) v.push('vendredi : le titre de la notification reste « Dhouhr »');
  return v;
}

async function sectionNotifications() {
  const S = 'E. Notifications simulées (planification ⇄ calculs)';
  let notif: any, prayer: any, settingsMod: any, adhan: any;
  try {
    prayer = await load(CFG.prayerService); settingsMod = await load(CFG.settings);
    adhan = await load(CFG.adhanPlayer); notif = await load(CFG.notifications);
  } catch (e: any) { await check(S, 'E0', 'Chargement du service de notifications (avec mocks)', () => bad(e.message)); return; }
  const defaults = findDefaults(settingsMod);

  await check(S, 'E00', 'Faux module natif : AdhanPlayer.hasNativeScheduling() simulé', () => {
    A.os = 'android'; A.nativeAvailable = true;
    return adhan.AdhanPlayer && adhan.AdhanPlayer.hasNativeScheduling() === true
      ? ok()
      : bad('hasNativeScheduling() est faux avec le faux module natif : les scénarios « Android natif » ne testent pas le chemin natif (adapter scripts/audit/mocks/react-native.ts)');
  });

  const tzOk: Record<string, boolean> = {};
  const scenarios: Scenario[] = [
    { name: 'Dakar · Android natif', os: 'android', native: true, tz: 'Africa/Dakar', lat: 14.6937, lon: -17.4441, nowIso: '2026-10-03T10:00:00Z', remind: 10, night: true, lang: 'fr' },
    { name: 'Dakar · Android sans rappels', os: 'android', native: true, tz: 'Africa/Dakar', lat: 14.6937, lon: -17.4441, nowIso: '2026-10-03T10:00:00Z', remind: 0, night: false, lang: 'en' },
    { name: 'Dakar · Android ancien (sans natif)', os: 'android', native: false, tz: 'Africa/Dakar', lat: 14.6937, lon: -17.4441, nowIso: '2026-10-03T10:00:00Z', remind: 10, night: true, lang: 'ar' },
    { name: 'Dakar · iOS (plafond)', os: 'ios', native: false, tz: 'Africa/Dakar', lat: 14.6937, lon: -17.4441, nowIso: '2026-10-03T10:00:00Z', remind: 10, night: true, lang: 'fr' },
    { name: 'Paris · passage à l\'heure d\'été', os: 'android', native: true, tz: 'Europe/Paris', lat: 48.8566, lon: 2.3522, nowIso: '2027-03-26T20:00:00Z', remind: 10, night: true, lang: 'fr' },
    { name: 'Paris · retour à l\'heure d\'hiver', os: 'android', native: true, tz: 'Europe/Paris', lat: 48.8566, lon: 2.3522, nowIso: '2026-10-24T20:00:00Z', remind: 10, night: true, lang: 'fr' },
    { name: 'New York · fin de l\'heure d\'été', os: 'android', native: true, tz: 'America/New_York', lat: 40.7128, lon: -74.006, nowIso: '2026-10-31T20:00:00Z', remind: 10, night: false, lang: 'fr' },
    { name: 'Tokyo · fuseau +9', os: 'android', native: true, tz: 'Asia/Tokyo', lat: 35.6762, lon: 139.6503, nowIso: '2026-10-03T10:00:00Z', remind: 10, night: true, lang: 'fr' },
  ];

  const origTz = process.env.TZ;
  let idx = 0;
  for (const sc of scenarios) {
    idx++;
    await check(S, `E${idx}`, sc.name, async () => {
      if (sc.tz) {
        if (!(sc.tz in tzOk)) tzOk[sc.tz] = setProcessTz(sc.tz);
        if (!tzOk[sc.tz]) { setProcessTz(sc.tz); return skip(`fuseau ${sc.tz} non applicable dans ce processus (Windows ?) — relancer avec le fuseau voulu : $env:TZ='${sc.tz}'`); }
        setProcessTz(sc.tz);
      }
      A.reset(); A.os = sc.os; A.nativeAvailable = sc.native;
      if (sc.os === 'android' && !sc.native && adhan.AdhanPlayer && adhan.AdhanPlayer.hasNativeScheduling() === true) {
        return skip('module natif détecté à l\'import : scénario « sans natif » non simulable');
      }
      const nowMs = new RealDate(sc.nowIso).getTime();
      setNow(nowMs);
      try {
        const s = buildSettings(defaults, sc, idx);
        const today = prayer.getPrayerTimesForLocation(sc.lat, sc.lon, new Date(), s.calculationMethod, s.madhab, s.offsets, s.highLatitudeRule, s.polarCircleResolution);
        await notif.schedulePrayerNotifications({ prayers: today.prayers, cityName: sc.name, settings: s, language: sc.lang, latitude: sc.lat, longitude: sc.lon });
        const { exp, days } = expectedPlan(prayer, s, sc, nowMs);
        const viol = verifyPlan(exp, s, sc, nowMs, days);
        const nTrig = A.triggers.size, nNat = Array.isArray(A.nativeSchedule) ? A.nativeSchedule.length : 0;
        return viol.length ? bad(viol.slice(0, 4).join(' ; ')) : ok(`${exp.size} prières attendues → ${nTrig} déclencheurs Notifee + ${nNat} alarmes natives`);
      } finally { setNow(null); }
    });
  }

  // Complément d'horizon en arrière-plan : aucune annulation, seulement l'ajout du nouveau jour
  await check(S, 'E9', 'Complément d\'horizon (topup) : aucune annulation, plan final identique', async () => {
    if (typeof notif.replanFromStoredContext !== 'function') return skip('replanFromStoredContext absent (ancienne version)');
    const sc = scenarios[0];
    setProcessTz('Africa/Dakar');
    A.reset(); A.os = 'android'; A.nativeAvailable = true;
    const t0 = new RealDate(sc.nowIso).getTime();
    try {
      setNow(t0);
      const s = buildSettings(defaults, sc, 50);
      const today = prayer.getPrayerTimesForLocation(sc.lat, sc.lon, new Date(), s.calculationMethod, s.madhab, s.offsets, s.highLatitudeRule, s.polarCircleResolution);
      await notif.schedulePrayerNotifications({ prayers: today.prayers, cityName: 'Dakar', settings: s, language: 'fr', latitude: sc.lat, longitude: sc.lon });
      const before = A.triggers.size;
      const t1 = t0 + 24 * 3600000 + 5 * 60000;
      setNow(t1);
      for (const [id, x] of [...A.triggers]) if (x.t.timestamp <= t1) A.triggers.delete(id); // le système a déclenché ceux-là
      A.created = 0; A.cancelled = 0;
      await notif.replanFromStoredContext('topup');
      const { exp } = expectedPlan(prayer, s, sc, t1);
      const viol = verifyPlan(exp, s, sc, t1, new Map());
      const real = viol.filter((x) => !/jour .* : prières absentes|horizon/.test(x));
      if (A.cancelled !== 0) real.unshift(`${A.cancelled} annulations pendant un simple complément`);
      if (A.created > 14) real.unshift(`${A.created} créations (attendu ≈ un jour, ≤ 14)`);
      return real.length ? bad(real.slice(0, 4).join(' ; ')) : ok(`${before} déclencheurs avant ; ${A.created} créés, 0 annulé`);
    } finally { setNow(null); }
  });

  await check(S, 'E10', 'Fuseau du lieu : jour civil et passage DST indépendants du fuseau système', async () => {
    const timeZones = await load('src/lib/timeZoneUtils.ts');
    const celestialSphere = await load('src/lib/celestialSphereService.ts');
    const instant = new RealDate('2027-03-28T00:30:00Z');
    const paris = timeZones.getLocationDateParts(instant, 'Europe/Paris');
    const tokyo = timeZones.getLocationDateParts(instant, 'Asia/Tokyo');
    const newYorkInstant = new RealDate('2027-01-01T00:30:00Z');
    const newYorkCivilDate = celestialSphere.getCivilDateParts(newYorkInstant, 'America/New_York');
    const newYorkCivilNoon = celestialSphere.civilNoonUtc(newYorkInstant, 'America/New_York');
    const fractionalOffset = timeZones.utcOffsetSecondsAt(
      'Europe/Paris',
      new RealDate('2027-01-15T12:00:00.999Z').getTime()
    );
    const parisNoon = timeZones.getLocationCalendarDate(2027, 3, 28, 'Europe/Paris');
    const beforeDstNoon = new RealDate('2027-03-27T11:00:00Z');
    const nextParisNoon = timeZones.addLocationCalendarDays(beforeDstNoon, 1, 'Europe/Paris');
    const prayerWithUtcFallback = prayer.getPrayerTimesForLocation(
      48.8566,
      2.3522,
      instant,
      'MuslimWorldLeague',
      'shafi',
      undefined,
      'middleofthenight',
      'AqrabBalad',
      0,
      { language: 'fr' },
      'Europe/Paris'
    );
    const prayerWithDifferentFallback = prayer.getPrayerTimesForLocation(
      48.8566,
      2.3522,
      instant,
      'MuslimWorldLeague',
      'shafi',
      undefined,
      'middleofthenight',
      'AqrabBalad',
      720,
      { language: 'fr' },
      'Europe/Paris'
    );
    if (paris.hour !== 1 || paris.day !== 28 || tokyo.hour !== 9 || tokyo.day !== 28 || fractionalOffset !== 3600) {
      return bad(`Jour/heure local erroné : Paris=${JSON.stringify(paris)}, Tokyo=${JSON.stringify(tokyo)}`);
    }
    if (
      newYorkCivilDate.year !== 2026 ||
      newYorkCivilDate.month !== 12 ||
      newYorkCivilDate.day !== 31 ||
      newYorkCivilNoon.toISOString() !== '2026-12-31T12:00:00.000Z'
    ) {
      return bad(`Date civile incorrecte pour New York : ${JSON.stringify(newYorkCivilDate)} / ${newYorkCivilNoon.toISOString()}`);
    }
    if (parisNoon.toISOString() !== '2027-03-28T10:00:00.000Z' || nextParisNoon.toISOString() !== parisNoon.toISOString()) {
      return bad(`Midi civil DST incorrect : ${parisNoon.toISOString()} / ${nextParisNoon.toISOString()}`);
    }
    if (
      prayerWithUtcFallback.fajr !== prayerWithDifferentFallback.fajr ||
      prayerWithUtcFallback.sunrise !== prayerWithDifferentFallback.sunrise ||
      prayerWithUtcFallback.dhuhr !== prayerWithDifferentFallback.dhuhr
    ) {
      return bad('Les horaires de prière changent selon le décalage de secours malgré un fuseau IANA valide');
    }
    return ok('Paris/Tokyo : jours locaux et DST corrects ; minuit New York respecté ; horaires de prière stables');
  });

  if (origTz === undefined) delete process.env.TZ; else process.env.TZ = origTz;
}

// ═══════════════════════════ F. Outils externes ═══════════════════════════
async function sectionTools() {
  const S = 'F. Compilation';
  const run = (cmd: string, args: string[], cwd: string, timeout: number) =>
    spawnSync(cmd, args, { cwd, shell: true, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });

  if (FLAG('tsc')) {
    await check(S, 'F1', 'TypeScript : tsc --noEmit', () => {
      const r = run('npx', ['tsc', '--noEmit', '--pretty', 'false'], ROOT, 600000);
      const out = `${r.stdout || ''}${r.stderr || ''}`;
      const errs = out.split('\n').filter((l) => /error TS\d+/.test(l));
      if (errs.length) { fs.writeFileSync(P('audit-tsc.txt'), errs.join('\n')); return bad(`${errs.length} erreurs (détail : audit-tsc.txt) ; ex. ${errs[0].slice(0, 140)}`); }
      return r.status === 0 ? ok() : warn('tsc a échoué sans erreur TS lisible : ' + out.slice(0, 160));
    });
  } else await check(S, 'F1', 'TypeScript : tsc --noEmit', () => skip('ajouter --tsc'));

  if (FLAG('gradle')) {
    await check(S, 'F2', 'Kotlin : gradlew :app:compileDebugKotlin', () => {
      const wrapper = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
      const r = run(wrapper, [':app:compileDebugKotlin', '--console=plain'], P('android'), 1800000);
      const out = `${r.stdout || ''}${r.stderr || ''}`;
      const errs = out.split('\n').filter((l) => /^e: /.test(l));
      if (errs.length) { fs.writeFileSync(P('audit-kotlin.txt'), errs.join('\n')); return bad(`${errs.length} erreurs Kotlin (détail : audit-kotlin.txt) ; ex. ${errs[0].slice(0, 160)}`); }
      return r.status === 0 ? ok() : warn('gradle a échoué : ' + out.slice(-200).replace(/\s+/g, ' '));
    });
  } else await check(S, 'F2', 'Kotlin : compilation', () => skip('ajouter --gradle (plusieurs minutes)'));
}

// ═══════════════════════════ Sorties ═══════════════════════════
const MASKS: Array<[RegExp, string]> = [
  [/AIza[0-9A-Za-z_\-]{35}/g, '***GOOGLE_KEY***'],
  [/\b(sk|pk|rk)[-_][A-Za-z0-9_\-]{20,}/g, '***KEY***'],
  [/((?:api[_-]?key|secret|token|password|passwd|private[_-]?key)["']?\s*[:=]\s*["'])[^"']+(["'])/gi, '$1***$2'],
];
const mask = (t: string) => MASKS.reduce((acc, [re, rep]) => acc.replace(re, rep), t);

function writeSources() {
  const files: string[] = [
    CFG.manifest, 'package.json', CFG.appJson, CFG.indexJs, CFG.notifications, CFG.prayerService, CFG.adhanPlayer, CFG.settings,
    'android/app/src/main/res/values/styles.xml', 'android/app/src/main/res/values/colors.xml', 'android/app/build.gradle',
    ...walk(P(CFG.kotlinAdhan), /\.kt$/).map((f) => path.relative(ROOT, f)),
    ...walk(P(CFG.kotlinWidget), /\.kt$/).map((f) => path.relative(ROOT, f)),
    ...walk(P('plugins'), /\.(js|ts)$/).map((f) => path.relative(ROOT, f)),
  ];
  let out = '';
  for (const f of [...new Set(files)]) {
    const t = read(f); if (t === null) continue;
    out += `\n\n===== ${f} =====\n` + mask(t.length > 250000 ? t.slice(0, 250000) + '\n[... tronqué ...]' : t);
  }
  const app = read(CFG.appTsx);
  if (app) {
    const lines = app.split('\n');
    const idx = lines.findIndex((l) => /schedulePrayerNotifications\(/.test(l) && !/import/.test(l));
    const from = Math.max(0, (idx >= 0 ? idx : 640) - 60), to = Math.min(lines.length, (idx >= 0 ? idx : 640) + 70);
    out += `\n\n===== ${CFG.appTsx} (lignes ${from + 1}-${to}) =====\n` + mask(lines.slice(from, to).join('\n'));
  }
  fs.writeFileSync(P('audit-sources.txt'), out.trim() + '\n');
}

function writeReport() {
  const count = (s: Status) => results.filter((r) => r.status === s).length;
  const sections = [...new Set(results.map((r) => r.section))];
  let md = `# Audit Wal-Asr\n\nDate : ${new RealDate().toISOString()}\n\n` +
    `**Résumé : ${count('pass')} OK · ${count('warn')} avertissements · ${count('fail')} échecs · ${count('skip')} ignorés**\n`;
  for (const s of sections) {
    md += `\n## ${s}\n\n| | Id | Contrôle | Détail |\n|---|---|---|---|\n`;
    for (const r of results.filter((x) => x.section === s)) md += `| ${ICON[r.status]} | ${r.id} | ${r.title} | ${r.detail.replace(/\|/g, '/').replace(/\n/g, ' ')} |\n`;
  }
  fs.writeFileSync(P('audit-report.md'), md);
  fs.writeFileSync(P('audit-report.json'), JSON.stringify(results, null, 2));
}

async function main() {
  console.log(`Audit Wal-Asr — racine : ${ROOT}\n`);
  await sectionStatic();
  await sectionPrayerMath();
  await sectionPhysics();
  await sectionNotifications();
  await sectionTools();
  writeReport();
  if (!FLAG('no-sources')) writeSources();
  const c = (s: Status) => results.filter((r) => r.status === s).length;
  console.log(`\n=== ${c('pass')} OK · ${c('warn')} avertissements · ${c('fail')} échecs · ${c('skip')} ignorés ===`);
  console.log('Fichiers écrits : audit-report.md, audit-report.json' + (FLAG('no-sources') ? '' : ', audit-sources.txt') + ' — joins-les à la conversation.');
  process.exit(c('fail') > 0 ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
