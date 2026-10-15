import * as Astronomy from 'astronomy-engine';
import { SupportedLanguage } from './i18n/translations';

/**
 * Sous-point solaire (latitude/longitude géographiques où le Soleil est au zénith).
 * GHA = GAST − RA (vrai équinoxe de la date), longitude = −GHA.
 */
export function getSunSubpoint(date: Date = new Date()): { lat: number; lon: number } {
  try {
    const obs = new Astronomy.Observer(0, 0, 0);
    const eq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
    const gast = Astronomy.SiderealTime(date);
    const ghaDeg = (gast - eq.ra) * 15;
    const ghaNorm = (((ghaDeg % 360) + 540) % 360) - 180;
    return { lat: eq.dec, lon: -ghaNorm };
  } catch {
    return { lat: 0, lon: 0 };
  }
}

/** Script injectable pour mettre à jour la position du Soleil dans la WebView. */
export function buildSunUpdateScript(date: Date = new Date()): string {
  const s = getSunSubpoint(date);
  return `window.setSun && window.setSun(${s.lat.toFixed(4)}, ${s.lon.toFixed(4)}); true;`;
}

/** Script injectable pour recentrer la caméra du globe sur une longitude cible (ex: Kaaba). */
export function buildCenterLonScript(lon: number): string {
  return `window.setCenterLon && window.setCenterLon(${lon.toFixed(4)}); true;`;
}

interface GlobeHtmlOptions {
  /** Longitude à placer face à la caméra au chargement */
  lon: number;
  /** Variante compacte (carte) ou plein écran */
  compact?: boolean;
  /** Date initiale pour le Soleil au chargement (par défaut new Date()) */
  date?: Date;
  /** Langue de l'interface (fr, en, ar) */
  language?: SupportedLanguage;
}

export function buildEarthGlobeHtml({ lon, compact = true, date = new Date(), language = 'fr' }: GlobeHtmlOptions): string {
  const sun = getSunSubpoint(date);
  const hudTop = compact ? 10 : 14;
  const hudFont = compact ? 9 : 10;

  const hudLoading = language === 'ar' ? 'جاري تحميل صور NASA…' : language === 'en' ? 'LOADING NASA IMAGERY…' : 'CHARGEMENT IMAGERIE NASA…';
  const hudBlueMarble = language === 'ar' ? 'بلو ماربل · جاري تحميل صور الأقمار…' : language === 'en' ? 'BLUE MARBLE · LOADING SATELLITE PASSES…' : 'BLUE MARBLE · CHARGEMENT PASSAGES SATELLITE…';
  const hudViirs = language === 'ar' ? 'NASA VIIRS · دمج يومي' : language === 'en' ? 'NASA VIIRS · composite D−2→D0' : 'NASA VIIRS · mosaïque J−2→J0';
  const hudUnavailable = language === 'ar' ? 'صور ناسا غير متوفرة · بلو ماربل' : language === 'en' ? 'NASA IMAGE UNAVAILABLE · BLUE MARBLE' : 'IMAGE NASA INDISPONIBLE · BLUE MARBLE';
  const hudOffline = language === 'ar' ? 'غير متصل' : language === 'en' ? 'OFFLINE' : 'HORS LIGNE';
  const hudErrorPrefix = language === 'ar' ? 'خطأ : ' : language === 'en' ? 'ERROR: ' : 'ERREUR : ';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { width:100%; height:100%; margin:0; padding:0; overflow:hidden; background:#03080A;
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; touch-action:none; }
  #c { position:absolute; top:0; left:0; right:0; bottom:0; }
  #hud { position:absolute; top:${hudTop}px; right:${hudTop}px; background:rgba(15,77,68,0.85);
    border:1px solid rgba(207,174,104,0.5); padding:4px 8px; border-radius:8px; color:#F2E7D2;
    font-size:${hudFont}px; font-weight:700; letter-spacing:0.4px; pointer-events:none; z-index:10;
    display:flex; align-items:center; gap:5px; }
  #dot { width:6px; height:6px; border-radius:50%; background:#FBBF24; box-shadow:0 0 6px #FBBF24; }
</style>
</head>
<body>
<div id="c"></div>
<div id="hud"><div id="dot"></div><span id="hudText">${hudLoading}</span></div>
<script>
function hudError(msg) {
  var t = document.getElementById('hudText'), d = document.getElementById('dot');
  if (t) t.textContent = '${hudErrorPrefix}' + String(msg).slice(0, 60);
  if (d) { d.style.background = '#F87171'; d.style.boxShadow = '0 0 6px #F87171'; }
}
window.onerror = function (m) { hudError(m); };
if (typeof THREE === 'undefined') { hudError('three.js non chargé (réseau)'); }
(function () {
  var container = document.getElementById('c');
  var W = container.clientWidth || window.innerWidth;
  var H = container.clientHeight || window.innerHeight;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(${compact ? 40 : 45}, W / H, 0.1, 1000);
  // Distance calculée pour que le globe (+ halo) tienne dans la plus petite dimension de l'écran
  var zoom = 1;
  function fitDistance() {
    var vHalf = camera.fov * Math.PI / 360;
    var hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    return ${compact ? 1.28 : 1.22} / Math.sin(Math.min(vHalf, hHalf));
  }
  function applyZoom() { camera.position.z = fitDistance() * zoom; }
  applyZoom();

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // Repère terrestre : tout ce qui est géographique (texture + Soleil) y est attaché
  var earth = new THREE.Group();
  scene.add(earth);
  earth.rotation.y = (-(${lon.toFixed(4)}) - 90) * Math.PI / 180;
  earth.rotation.x = 0.16;

  // Texture initiale procédurale (évite tout écran noir)
  var cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024;
  var cx = cv.getContext('2d');
  cx.fillStyle = '#0d3b66'; cx.fillRect(0, 0, 2048, 1024);
  var tex = new THREE.CanvasTexture(cv);

  var mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 12, specular: new THREE.Color(0x1a2633) });
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), mat));

  // Halo atmosphérique
  var atm = new THREE.Mesh(
    new THREE.SphereGeometry(1.045, 48, 48),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying vec3 n; void main(){ float i = pow(0.6 - dot(n, vec3(0,0,1.0)), 2.0); gl_FragColor = vec4(0.25,0.55,0.95,1.0)*i*0.85; }',
      blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true, depthWrite: false
    })
  );
  scene.add(atm);

  // Éclairage : ambiante modérée (côté nuit lisible) + Soleil réel dans le repère terrestre
  scene.add(new THREE.AmbientLight(0x8aa0bb, 0.7));
  var sunLight = new THREE.DirectionalLight(0xfff6e8, 1.45);
  earth.add(sunLight);

  // Convention SphereGeometry : lon 0 → +X, lon +90°E → −Z, lat → +Y
  window.setSun = function (latDeg, lonDeg) {
    var la = latDeg * Math.PI / 180, lo = lonDeg * Math.PI / 180;
    sunLight.position.set(5 * Math.cos(la) * Math.cos(lo), 5 * Math.sin(la), -5 * Math.cos(la) * Math.sin(lo));
  };
  window.setSun(${sun.lat.toFixed(4)}, ${sun.lon.toFixed(4)});

  // ── Imagerie réelle ─────────────────────────────────────────────
  // Fond : Blue Marble (comble les trous entre orbites)
  // Dessus : NASA GIBS VIIRS SNPP True Color de la veille UTC (nuages et surface réels)
  function utcDate(offsetDays) {
    var d = new Date(Date.now() + offsetDays * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function load(url, timeoutMs) {
    return new Promise(function (res, rej) {
      var img = new Image();
      var timer = setTimeout(function () { img.src = ''; rej(new Error('timeout')); }, timeoutMs);
      img.crossOrigin = 'anonymous';
      img.onload = function () { clearTimeout(timer); res(img); };
      img.onerror = function () { clearTimeout(timer); rej(new Error('load')); };
      img.src = url;
    });
  }
  function setHud(text, color) {
    hudText.textContent = text;
    dot.style.background = color; dot.style.boxShadow = '0 0 6px ' + color;
  }
  function gibsUrl(date) {
    return 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0'
      + '&LAYERS=VIIRS_SNPP_CorrectedReflectance_TrueColor&CRS=EPSG:4326&BBOX=-90,-180,90,180'
      + '&WIDTH=2048&HEIGHT=1024&FORMAT=image/jpeg&TIME=' + date;
  }
  var hudText = document.getElementById('hudText');
  var dot = document.getElementById('dot');
  var loadedDate = null;

  var baseReady = null, baseImg = null;
  function loadBase() {
    if (!baseReady) {
      baseReady = load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg', 15000)
        .catch(function () {
          return load('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=BlueMarble_ShadedRelief_Bathymetry&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=2048&HEIGHT=1024&FORMAT=image/jpeg', 20000);
        })
        .then(function (bm) {
          baseImg = bm;
          cx.drawImage(bm, 0, 0, 2048, 1024);
          tex.needsUpdate = true;
          if (!loadedDate) setHud('${hudBlueMarble}', '#FBBF24');
          return true;
        })
        .catch(function () { return false; });
    }
    return baseReady;
  }

  function gibsLayerUrl(layer, date) {
    return 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0'
      + '&LAYERS=' + layer + '&CRS=EPSG:4326&BBOX=-90,-180,90,180'
      + '&WIDTH=2048&HEIGHT=1024&FORMAT=image/jpeg&TIME=' + date;
  }
  var SNPP = 'VIIRS_SNPP_CorrectedReflectance_TrueColor';
  var N20 = 'VIIRS_NOAA20_CorrectedReflectance_TrueColor';
  var TERRA = 'MODIS_Terra_CorrectedReflectance_TrueColor';
  var busy = false;

  // Empilement optimisé : un seul passage mémoire pour combiner Blue Marble, passages veille et prochains passages du jour
  function overlayStack(imgs) {
    var under = cx.getImageData(0, 0, 2048, 1024);
    var b = under.data;
    var tmp = document.createElement('canvas'); tmp.width = 2048; tmp.height = 1024;
    var tc = tmp.getContext('2d');
    var updated = false;
    for (var k = 0; k < imgs.length; k++) {
      var img = imgs[k];
      if (!img) continue;
      tc.clearRect(0, 0, 2048, 1024);
      tc.drawImage(img, 0, 0, 2048, 1024);
      var a = tc.getImageData(0, 0, 2048, 1024).data;
      for (var i = 0; i < a.length; i += 4) {
        // Seuil > 36 : élimine le bruit JPEG des zones non observées pour ne jamais écraser la couche dessous
        if (a[i] + a[i + 1] + a[i + 2] > 36) {
          b[i] = a[i]; b[i + 1] = a[i + 1]; b[i + 2] = a[i + 2];
          updated = true;
        }
      }
    }
    if (updated) {
      cx.putImageData(under, 0, 0);
      tex.needsUpdate = true;
    }
    return updated;
  }

  function refreshImagery() {
    if (busy) return;
    busy = true;
    var d0 = utcDate(0), d1 = utcDate(-1);
    // Empilement chronologique & multi-satellites haute performance :
    // 1. Base Blue Marble intégrale (instantanée)
    // 2. NOAA-20 J-1 (observation veille)
    // 3. SNPP J-1 (observation principale veille)
    // 4. NOAA-20 J0 & SNPP J0 (prochains passages du jour en temps quasi-réel)
    var stack = [
      { layer: N20, date: d1 },
      { layer: SNPP, date: d1 },
      { layer: N20, date: d0 },
      { layer: SNPP, date: d0 }
    ];
    var loads = stack.map(function (s) { return load(gibsLayerUrl(s.layer, s.date), 9000).catch(function () { return null; }); });
    loadBase().then(function (baseOk) {
      return Promise.all(loads).then(function (imgs) {
        var any = false;
        try {
          if (baseOk && baseImg) cx.drawImage(baseImg, 0, 0, 2048, 1024);
          any = overlayStack(imgs);
        } catch (err) { hudError(err && err.message ? err.message : err); }
        if (any) {
          loadedDate = d0;
          setHud('${hudViirs}', '#4ADE80');
        } else {
          setHud(baseOk ? '${hudUnavailable}' : '${hudOffline}', '#F87171');
        }
      });
    }).then(function () { busy = false; }, function () { busy = false; });
  }
  refreshImagery();
  setInterval(refreshImagery, 15 * 60 * 1000); // Intègre les prochains passages satellite toutes les 15 min

  // ── Rotation tactile ────────────────────────────────────────────
  var drag = false, px = 0, py = 0, vx = 0, vy = 0, pinch = 0;
  function down(e) {
    drag = true; vx = vy = 0; targetRotY = null;
    var t = e.touches ? e.touches[0] : e; px = t.clientX; py = t.clientY;
    if (e.touches && e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  }
  function move(e) {
    if (!drag) return;
    if (e.touches && e.touches.length === 2) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch > 0) { zoom = Math.max(0.45, Math.min(1.5, zoom * pinch / d)); applyZoom(); }
      pinch = d; return;
    }
    var t = e.touches ? e.touches[0] : e;
    var dx = t.clientX - px, dy = t.clientY - py;
    earth.rotation.y += dx * 0.008;
    earth.rotation.x = Math.max(-1.4, Math.min(1.4, earth.rotation.x + dy * 0.005));
    vx = dx * 0.008; vy = dy * 0.005; px = t.clientX; py = t.clientY;
  }
  function up() { drag = false; pinch = 0; }
  window.addEventListener('touchstart', down, { passive: true });
  window.addEventListener('touchmove', move, { passive: true });
  window.addEventListener('touchend', up, { passive: true });
  window.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);

  // Recentrage dynamique fluide sur une longitude (Vue Locale / Kaaba) avec interpolation sphérique à 60 fps
  var targetRotY = null;
  var targetRotX = 0.16;
  window.setCenterLon = function(targetLon) {
    var dest = (-targetLon - 90) * Math.PI / 180;
    var cur = earth.rotation.y;
    var twoPi = Math.PI * 2;
    var diff = ((dest - cur) % twoPi + twoPi * 1.5) % twoPi - Math.PI;
    targetRotY = cur + diff;
    targetRotX = 0.16;
    vx = 0; vy = 0;
  };

  (function loop() {
    requestAnimationFrame(loop);
    if (!drag) {
      if (targetRotY !== null) {
        earth.rotation.y += (targetRotY - earth.rotation.y) * 0.1;
        earth.rotation.x += (targetRotX - earth.rotation.x) * 0.1;
        if (Math.abs(targetRotY - earth.rotation.y) < 0.001) {
          earth.rotation.y = targetRotY;
          earth.rotation.x = targetRotX;
          targetRotY = null;
        }
      } else {
        earth.rotation.y += vx; earth.rotation.x = Math.max(-1.4, Math.min(1.4, earth.rotation.x + vy));
        vx *= 0.94; vy *= 0.94;
      }
    } else {
      targetRotY = null;
    }
    renderer.render(scene, camera);
  })();

  window.addEventListener('resize', function () {
    var w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); applyZoom();
  });
})();
</script>
</body>
</html>`;
}
