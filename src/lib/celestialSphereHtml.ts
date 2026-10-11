import {
  SPHERE_TEXTURE_HUMAN,
  SPHERE_TEXTURE_MOON,
  SPHERE_TEXTURE_SUN,
} from './celestialSphereAssets';
import { PLANET_TEXTURES } from './celestialPlanetAssets';
import { SupportedLanguage } from './i18n/translations';
import {
  CelestialSpherePayload,
  CelestialSphereSettings,
  DEFAULT_CELESTIAL_SETTINGS,
} from './celestialSphereService';

interface SphereHtmlOptions {
  payload: CelestialSpherePayload;
  compact?: boolean;
  language?: SupportedLanguage;
  settings?: CelestialSphereSettings;
  viewMode?: 'local' | 'kaaba';
}

export function buildCelestialSphereHtml({
  payload,
  compact = true,
  language = 'fr',
  settings = DEFAULT_CELESTIAL_SETTINGS,
  viewMode = 'local',
}: SphereHtmlOptions): string {
  const cardinalN = language === 'ar' ? 'ش' : 'N';
  const cardinalS = language === 'ar' ? 'ج' : 'S';
  const cardinalE = language === 'ar' ? 'ق' : 'E';
  const cardinalW = language === 'ar' ? 'غ' : language === 'en' ? 'W' : 'O';
  const labelZenith = language === 'ar' ? 'السمت' : 'Zénith';
  const labelNadir = language === 'ar' ? 'النظير' : 'Nadir';
  const hudBadgeText =
    viewMode === 'kaaba'
      ? (language === 'ar' ? 'سماء الكعبة 3D' : 'SPHÈRE 3D • KAABA')
      : (language === 'ar' ? 'القبة المحلية 3D' : 'SPHÈRE LOCALE 3D');

  const initialPayloadJson = JSON.stringify({
    sun: {
      alt: payload.sun.altitude,
      az: payload.sun.azimuth,
      altFormatted: payload.sun.altitudeDMS.formatted,
      azFormatted: payload.sun.azimuthDMS.formatted,
    },
    moon: {
      alt: payload.moon.altitude,
      az: payload.moon.azimuth,
      altFormatted: payload.moon.altitudeDMS.formatted,
      azFormatted: payload.moon.azimuthDMS.formatted,
      illum: payload.moon.illumPct || 50,
    },
    planets: payload.planets.map((p) => ({
      key: p.key,
      name: p.name,
      alt: p.altitude,
      az: p.azimuth,
      color: p.color,
    })),
    sunTrajectory: payload.sunTrajectory,
    moonTrajectory: payload.moonTrajectory,
    equatorTrajectory: payload.equatorTrajectory,
    eclipticTrajectory: payload.eclipticTrajectory,
  });

  const initialSettingsJson = JSON.stringify(settings);
  const planetTexturesJson = JSON.stringify(PLANET_TEXTURES);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    width: 100%; height: 100%; margin: 0; padding: 0; overflow: hidden;
    background: transparent;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    touch-action: none;
  }
  #canvas-container { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
  .hud-badge {
    position: absolute; top: ${compact ? 8 : 14}px; left: ${compact ? 8 : 14}px;
    background: rgba(15, 77, 68, 0.85); border: 1px solid rgba(207, 174, 104, 0.5);
    padding: 4px 8px; border-radius: 8px; color: #F2E7D2;
    font-size: ${compact ? 9 : 10}px; font-weight: 700; letter-spacing: 0.5px;
    pointer-events: none; z-index: 10; display: flex; align-items: center; gap: 5px;
  }
  .hud-dot { width: 6px; height: 6px; border-radius: 50%; background: #4ADE80; box-shadow: 0 0 6px #4ADE80; }
</style>
</head>
<body>
<div id="canvas-container"></div>
<div class="hud-badge"><div class="hud-dot"></div><span>${hudBadgeText}</span></div>

<script>
(function() {
  var container = document.getElementById('canvas-container');
  var W = container.clientWidth || window.innerWidth || 320;
  var H = container.clientHeight || window.innerHeight || 320;
  if (!W || W <= 0) W = 320;
  if (!H || H <= 0) H = 320;

  var scene = new THREE.Scene();
  var cameraFov = 45;
  var camera = new THREE.PerspectiveCamera(cameraFov, W / H, 0.1, 1000);

  var horizonR = 9.0;
  var boundingRadius = horizonR * 1.48; // Recul caméra optimal : intègre l'horizon et les lettres O/E sans rognage

  function calculateTargetDistance(w, h) {
    if (!w || !h || w <= 0 || h <= 0) { w = 320; h = 320; }
    var aspect = w / h;
    var halfFovRad = (camera.fov * Math.PI) / 360.0;
    var tanHalfFov = Math.tan(halfFovRad);
    var distV = boundingRadius / tanHalfFov;
    var distH = boundingRadius / (aspect * tanHalfFov);
    return Math.max(distV, distH) * 1.02;
  }

  var targetDist = calculateTargetDistance(W, H);
  var elevAngle = (20 * Math.PI) / 180; // Élévation à 20° au-dessus de l'horizon
  camera.position.set(0, targetDist * Math.sin(elevAngle), targetDist * Math.cos(elevAngle));
  camera.lookAt(0, 0.35, 0);

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // Éclairage
  scene.add(new THREE.AmbientLight(0xffffff, 0.95));
  var dirLight = new THREE.DirectionalLight(0xfffaed, 0.6);
  dirLight.position.set(5, 12, 10);
  scene.add(dirLight);

  // 1. Groupe pivot principal (pivotant avec le tactile)
  var worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Étoiles authentiques (BRIGHT_STARS avec spectres optiques et aigrettes de diffraction)
  var starsGroup = new THREE.Group();
  starsGroup.visible = false;
  worldGroup.add(starsGroup);

  var starTextureCache = {};
  function getStarTexture(color, glowColor, isSuper) {
    var cacheKey = (color || '#FFF') + '_' + (glowColor || '#FFF') + '_' + (isSuper ? '1' : '0');
    if (starTextureCache[cacheKey]) return starTextureCache[cacheKey];

    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var ctx = c.getContext('2d');
    var cx = 64, cy = 64;

    // Halo radial
    var grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, isSuper ? 48 : 36);
    grad.addColorStop(0, color || '#FFFFFF');
    grad.addColorStop(0.35, glowColor || 'rgba(96, 165, 250, 0.6)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, isSuper ? 48 : 36, 0, Math.PI * 2);
    ctx.fill();

    // Aigrettes de diffraction télescopique (diffraction spikes ✦)
    if (isSuper) {
      ctx.strokeStyle = color || '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = glowColor || '#60A5FA';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(cx - 42, cy); ctx.lineTo(cx + 42, cy);
      ctx.moveTo(cx, cy - 42); ctx.lineTo(cx, cy + 42);
      ctx.stroke();

      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy - 20); ctx.lineTo(cx + 20, cy + 20);
      ctx.moveTo(cx - 20, cy + 20); ctx.lineTo(cx + 20, cy - 20);
      ctx.stroke();
    }

    // Cœur stellaire hyper-lumineux
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, isSuper ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fill();

    var tex = new THREE.CanvasTexture(c);
    starTextureCache[cacheKey] = tex;
    return tex;
  }

  // 3. Observateur humain au centre (silhouette à Y=0)
  var loader = new THREE.TextureLoader();
  var humanTex = loader.load('${SPHERE_TEXTURE_HUMAN}');
  var humanMat = new THREE.SpriteMaterial({ map: humanTex, transparent: true });
  var humanSprite = new THREE.Sprite(humanMat);
  humanSprite.position.set(0, 0.95, 0);
  humanSprite.scale.set(1.1, 1.9, 1.0);
  worldGroup.add(humanSprite);

  // 4. Plan de l'Horizon Local (Y = 0)
  var discGeo = new THREE.CircleGeometry(horizonR, 64);
  discGeo.rotateX(-Math.PI / 2);
  var discMat = new THREE.MeshBasicMaterial({
    color: 0x0E242D,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  var horizonDisc = new THREE.Mesh(discGeo, discMat);
  worldGroup.add(horizonDisc);

  // Anneau d'horizon
  var ringGeo = new THREE.RingGeometry(horizonR - 0.05, horizonR + 0.05, 96);
  ringGeo.rotateX(-Math.PI / 2);
  var ringMat = new THREE.MeshBasicMaterial({ color: 0x94A3B8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
  worldGroup.add(new THREE.Mesh(ringGeo, ringMat));

  // Flèches cardinales sur le disque (plus longues et nettes)
  var northArrowGeo = new THREE.BufferGeometry();
  var northVerts = new Float32Array([
    0, 0.02, 0,
    -0.55, 0.02, -3.2,
    0.55, 0.02, -3.2,
    0, 0.02, -5.2,
    -0.90, 0.02, -3.2,
    0.90, 0.02, -3.2
  ]);
  northArrowGeo.setAttribute('position', new THREE.BufferAttribute(northVerts, 3));
  var northArrowMat = new THREE.MeshBasicMaterial({ color: 0xEF4444, side: THREE.DoubleSide });
  var northArrowMesh = new THREE.Mesh(northArrowGeo, northArrowMat);
  worldGroup.add(northArrowMesh);

  var southArrowGeo = new THREE.BufferGeometry();
  var southVerts = new Float32Array([
    0, 0.02, 0,
    -0.55, 0.02, 3.2,
    0.55, 0.02, 3.2,
    0, 0.02, 5.2,
    -0.90, 0.02, 3.2,
    0.90, 0.02, 3.2
  ]);
  southArrowGeo.setAttribute('position', new THREE.BufferAttribute(southVerts, 3));
  var southArrowMat = new THREE.MeshBasicMaterial({ color: 0x3B82F6, side: THREE.DoubleSide });
  var southArrowMesh = new THREE.Mesh(southArrowGeo, southArrowMat);
  worldGroup.add(southArrowMesh);

  // Lignes d'axes Nord-Sud et Est-Ouest
  var axisMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.5 });
  var nsGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.01, -horizonR), new THREE.Vector3(0, 0.01, horizonR)]);
  var ewGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-horizonR, 0.01, 0), new THREE.Vector3(horizonR, 0.01, 0)]);
  worldGroup.add(new THREE.Line(nsGeo, axisMat));
  worldGroup.add(new THREE.Line(ewGeo, axisMat));

  // Textes cardinaux (Sprites Canvas haute définition et grande taille)
  function makeTextSprite(text, color, fontSize, scaleW, scaleH) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.font = 'bold ' + (fontSize || 84) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#F2E7D2';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 10;
    ctx.fillText(text, 128, 64);
    var t = new THREE.CanvasTexture(c);
    var m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
    var s = new THREE.Sprite(m);
    s.scale.set(scaleW || 3.8, scaleH || 1.9, 1);
    return s;
  }

  var labelN = makeTextSprite('${cardinalN}', '#EF4444', 92, 4.2, 2.1);
  labelN.position.set(0, 0.35, -horizonR - 1.2);
  worldGroup.add(labelN);

  var labelS = makeTextSprite('${cardinalS}', '#3B82F6', 92, 4.2, 2.1);
  labelS.position.set(0, 0.35, horizonR + 1.2);
  worldGroup.add(labelS);

  var labelE = makeTextSprite('${cardinalE}', '#F2E7D2', 88, 4.2, 2.1);
  labelE.position.set(horizonR + 1.2, 0.35, 0);
  worldGroup.add(labelE);

  var labelW = makeTextSprite('${cardinalW}', '#F2E7D2', 88, 4.2, 2.1);
  labelW.position.set(-horizonR - 1.2, 0.35, 0);
  worldGroup.add(labelW);

  // Axe Zénith / Nadir
  var zenGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -horizonR * 1.05, 0), new THREE.Vector3(0, horizonR * 1.05, 0)]);
  var zenMat = new THREE.LineBasicMaterial({ color: 0xE2E8F0, transparent: true, opacity: 0.65 });
  worldGroup.add(new THREE.Line(zenGeo, zenMat));

  var zenithSprite = makeTextSprite('${labelZenith}', '#CBD5E1', 64, 4.5, 2.2);
  zenithSprite.position.set(0, horizonR + 0.9, 0);
  worldGroup.add(zenithSprite);

  var nadirSprite = makeTextSprite('${labelNadir}', '#64748B', 64, 4.5, 2.2);
  nadirSprite.position.set(0, -horizonR - 0.9, 0);
  worldGroup.add(nadirSprite);

  // 5. Soleil (Sprite, Rayon vecteur, Trajectoire circulaire 24h)
  var sunTex = loader.load('${SPHERE_TEXTURE_SUN}');
  var sunMat = new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false });
  var sunSprite = new THREE.Sprite(sunMat);
  sunSprite.scale.set(1.5, 1.5, 1);
  worldGroup.add(sunSprite);

  var sunRayMat = new THREE.LineBasicMaterial({ color: 0xFBBF24, transparent: true, opacity: 0.9 });
  var sunRayLine = new THREE.Line(new THREE.BufferGeometry(), sunRayMat);
  worldGroup.add(sunRayLine);

  var sunArcMat = new THREE.LineBasicMaterial({ color: 0xFBBF24, transparent: true, opacity: 0.95 });
  var sunArcLine = new THREE.LineLoop(new THREE.BufferGeometry(), sunArcMat);
  sunArcLine.visible = false;
  worldGroup.add(sunArcLine);

  // 6. Lune (Sprite, Rayon vecteur, Trajectoire circulaire 24h)
  var moonTex = loader.load('${SPHERE_TEXTURE_MOON}');
  var moonMat = new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false });
  var moonSprite = new THREE.Sprite(moonMat);
  moonSprite.scale.set(1.3, 1.3, 1);
  worldGroup.add(moonSprite);

  var moonRayMat = new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.9 });
  var moonRayLine = new THREE.Line(new THREE.BufferGeometry(), moonRayMat);
  worldGroup.add(moonRayLine);

  var moonArcMat = new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.95 });
  var moonArcLine = new THREE.LineLoop(new THREE.BufferGeometry(), moonArcMat);
  moonArcLine.visible = false;
  worldGroup.add(moonArcLine);

  // 7. Équateur céleste (Ligne 3D boucle fermée)
  var equatorMat = new THREE.LineBasicMaterial({ color: 0x60A5FA, transparent: true, opacity: 0.85 });
  var equatorLine = new THREE.LineLoop(new THREE.BufferGeometry(), equatorMat);
  equatorLine.visible = false;
  worldGroup.add(equatorLine);

  // 8. Écliptique (Ligne 3D boucle fermée)
  var eclipticMat = new THREE.LineBasicMaterial({ color: 0xF472B6, transparent: true, opacity: 0.85 });
  var eclipticLine = new THREE.LineLoop(new THREE.BufferGeometry(), eclipticMat);
  eclipticLine.visible = false;
  worldGroup.add(eclipticLine);

  // 9. Planètes réelles (Sprites avec textures authentiques de Daff Lune)
  var rawPlanetTextures = ${planetTexturesJson};
  var planetTextureMap = {};
  for (var pKey in rawPlanetTextures) {
    planetTextureMap[pKey] = loader.load(rawPlanetTextures[pKey]);
  }
  var planetsGroup = new THREE.Group();
  worldGroup.add(planetsGroup);

  // 10. Grille céleste discrète avec graduations d'altitudes (Coordonnées horizontales Alt / Az)
  var gridGroup = new THREE.Group();
  worldGroup.add(gridGroup);

  // Matériaux calibrés : opacité douce et fine pour une discrétion absolue
  var gridMainMat = new THREE.LineBasicMaterial({
    color: 0x38BDF8,
    transparent: true,
    opacity: 0.20,
    depthWrite: false
  });

  var gridSubMat = new THREE.LineBasicMaterial({
    color: 0x38BDF8,
    transparent: true,
    opacity: 0.10,
    depthWrite: false
  });

  var gridTickMat = new THREE.LineBasicMaterial({
    color: 0x7DD3FC,
    transparent: true,
    opacity: 0.40,
    depthWrite: false
  });

  function toArabicDigitsJs(str) {
    var digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(str).replace(/[0-9]/g, function(d) { return digits[Number(d)]; });
  }

  function makeAltGradSprite(text) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.font = 'bold 54px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Contour noir net et épais pour détacher le texte de tout fond
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.95)';
    ctx.lineWidth = 8;
    ctx.strokeText(text, 128, 64);
    // Texte blanc céleste brillant avec éclat lumineux
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(56, 189, 248, 0.8)';
    ctx.shadowBlur = 8;
    ctx.fillText(text, 128, 64);
    var t = new THREE.CanvasTexture(c);
    var m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
    var s = new THREE.Sprite(m);
    s.scale.set(3.2, 1.6, 1);
    return s;
  }

  // Anneaux parallèles d'altitude (+75° à -75°)
  var altLevels = [75, 60, 45, 30, 15, -15, -30, -45, -60, -75];
  // Niveaux affichant une étiquette textuelle (aérés pour éviter tout télescopage avec Zénith/Nadir)
  var labeledLevels = [60, 45, 30, 15, -15, -30, -45, -60];

  altLevels.forEach(function(deg) {
    var altRad = deg * Math.PI / 180;
    var rRing = horizonR * Math.cos(altRad);
    var yRing = horizonR * Math.sin(altRad);
    var isMajor = (Math.abs(deg) === 30 || Math.abs(deg) === 60);

    // Anneau circulaire
    var pts = [];
    for (var a = 0; a <= 72; a++) {
      var angle = a * Math.PI * 2 / 72;
      pts.push(new THREE.Vector3(rRing * Math.sin(angle), yRing, -rRing * Math.cos(angle)));
    }
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    gridGroup.add(new THREE.LineLoop(geo, isMajor ? gridMainMat : gridSubMat));

    // Graduations altitudes textuelles le long du méridien
    if (labeledLevels.indexOf(deg) !== -1) {
      var labelTxt = (deg > 0 ? '+' : '') + deg + '°';
      if ('${language}' === 'ar') labelTxt = toArabicDigitsJs(labelTxt);

      // Côté Sud (décalé à droite du méridien central pour une lisibilité parfaite)
      var sprS = makeAltGradSprite(labelTxt);
      sprS.position.set(1.1, yRing, rRing * 0.98);
      gridGroup.add(sprS);

      // Côté Nord (décalé à droite du méridien Nord lors de la rotation)
      var sprN = makeAltGradSprite(labelTxt);
      sprN.position.set(1.1, yRing, -rRing * 0.98);
      gridGroup.add(sprN);

      // Ticks horizontaux de graduation bien visibles sur le méridien
      var tickPts = [
        new THREE.Vector3(-0.45, yRing, rRing),
        new THREE.Vector3(0.45, yRing, rRing)
      ];
      var tickGeo = new THREE.BufferGeometry().setFromPoints(tickPts);
      gridGroup.add(new THREE.Line(tickGeo, gridTickMat));
    }
  });

  // Méridiens d'azimut verticaux du Zénith au Nadir (tous les 30°, opacité très discrète)
  for (var az = 0; az < 360; az += 30) {
    var azRad = az * Math.PI / 180;
    var sinAz = Math.sin(azRad);
    var cosAz = Math.cos(azRad);
    var meridianPts = [];
    for (var alt = -90; alt <= 90; alt += 5) {
      var aRad = alt * Math.PI / 180;
      var rA = horizonR * Math.cos(aRad);
      var yA = horizonR * Math.sin(aRad);
      meridianPts.push(new THREE.Vector3(rA * sinAz, yA, -rA * cosAz));
    }
    var mGeo = new THREE.BufferGeometry().setFromPoints(meridianPts);
    gridGroup.add(new THREE.Line(mGeo, gridSubMat));
  }
  gridGroup.visible = false;

  // Conversion Coordonnées Horizontales -> 3D
  function to3D(altDeg, azDeg, r) {
    r = r || horizonR;
    var phi = altDeg * Math.PI / 180;
    var theta = azDeg * Math.PI / 180;
    return new THREE.Vector3(
      r * Math.cos(phi) * Math.sin(theta),
      r * Math.sin(phi),
      -r * Math.cos(phi) * Math.cos(theta)
    );
  }

  // Orientation des flèches cardinales
  function updateCardinalArrows(redPointsSouth) {
    if (redPointsSouth) {
      northArrowMat.color.setHex(0x3B82F6);
      southArrowMat.color.setHex(0xEF4444);
      worldGroup.remove(labelN);
      labelN = makeTextSprite('${cardinalN}', '#3B82F6', 92, 4.2, 2.1);
      labelN.position.set(0, 0.35, -horizonR - 1.2);
      worldGroup.add(labelN);

      worldGroup.remove(labelS);
      labelS = makeTextSprite('${cardinalS}', '#EF4444', 92, 4.2, 2.1);
      labelS.position.set(0, 0.35, horizonR + 1.2);
      worldGroup.add(labelS);
    } else {
      northArrowMat.color.setHex(0xEF4444);
      southArrowMat.color.setHex(0x3B82F6);
      worldGroup.remove(labelN);
      labelN = makeTextSprite('${cardinalN}', '#EF4444', 92, 4.2, 2.1);
      labelN.position.set(0, 0.35, -horizonR - 1.2);
      worldGroup.add(labelN);

      worldGroup.remove(labelS);
      labelS = makeTextSprite('${cardinalS}', '#3B82F6', 92, 4.2, 2.1);
      labelS.position.set(0, 0.35, horizonR + 1.2);
      worldGroup.add(labelS);
    }
  }

  // Application des paramètres
  window.updateCelestialSettings = function(s) {
    if (!s) return;
    if (typeof s.showEquator !== 'undefined') equatorLine.visible = !!s.showEquator;
    if (typeof s.showEcliptic !== 'undefined') eclipticLine.visible = !!s.showEcliptic;
    if (typeof s.showRays !== 'undefined') {
      sunRayLine.visible = !!s.showRays;
      moonRayLine.visible = !!s.showRays;
    }
    if (typeof s.showPaths !== 'undefined') {
      sunArcLine.visible = !!s.showPaths;
      moonArcLine.visible = !!s.showPaths;
    }
    if (typeof s.showPlanets !== 'undefined') planetsGroup.visible = !!s.showPlanets;
    if (typeof s.showStars !== 'undefined') starsGroup.visible = !!s.showStars;
    if (typeof s.showGrid !== 'undefined') gridGroup.visible = !!s.showGrid;
    if (typeof s.redArrowPointsSouth !== 'undefined') updateCardinalArrows(!!s.redArrowPointsSouth);
  };

  window.setPlanetsVisible = function(v) { planetsGroup.visible = !!v; };
  window.setGridVisible = function(v) { gridGroup.visible = !!v; };
  window.setStarsVisible = function(v) { starsGroup.visible = !!v; };

  // Application immédiate des paramètres initiaux reçus de l'écran précédent
  var initSettings = ${JSON.stringify(settings)};
  if (initSettings) {
    updateCelestialSettings(initSettings);
  }

  // Mise à jour des positions
  window.updateCelestialSphere = function(data) {
    if (!data) return;

    // Soleil
    if (data.sun) {
      var pSun = to3D(data.sun.alt, data.sun.az);
      sunSprite.position.copy(pSun);
      sunRayLine.geometry.dispose();
      sunRayLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.95, 0),
        pSun
      ]);
    }

    // Lune
    if (data.moon) {
      var pMoon = to3D(data.moon.alt, data.moon.az);
      moonSprite.position.copy(pMoon);
      moonRayLine.geometry.dispose();
      moonRayLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.95, 0),
        pMoon
      ]);
    }

    // Trajectoire Soleil 24h
    if (data.sunTrajectory && data.sunTrajectory.length > 0) {
      var ptsS = data.sunTrajectory.map(function(pt) { return to3D(pt.alt, pt.az); });
      sunArcLine.geometry.dispose();
      sunArcLine.geometry = new THREE.BufferGeometry().setFromPoints(ptsS);
    }

    // Trajectoire Lune 24h
    if (data.moonTrajectory && data.moonTrajectory.length > 0) {
      var ptsM = data.moonTrajectory.map(function(pt) { return to3D(pt.alt, pt.az); });
      moonArcLine.geometry.dispose();
      moonArcLine.geometry = new THREE.BufferGeometry().setFromPoints(ptsM);
    }

    // Équateur
    if (data.equatorTrajectory && data.equatorTrajectory.length > 0) {
      var ptsEq = data.equatorTrajectory.map(function(pt) { return to3D(pt.alt, pt.az); });
      equatorLine.geometry.dispose();
      equatorLine.geometry = new THREE.BufferGeometry().setFromPoints(ptsEq);
    }

    // Écliptique
    if (data.eclipticTrajectory && data.eclipticTrajectory.length > 0) {
      var ptsEcl = data.eclipticTrajectory.map(function(pt) { return to3D(pt.alt, pt.az); });
      eclipticLine.geometry.dispose();
      eclipticLine.geometry = new THREE.BufferGeometry().setFromPoints(ptsEcl);
    }

    // Planètes avec vraies textures Daff Lune et noms localisés
    while(planetsGroup.children.length > 0) {
      planetsGroup.remove(planetsGroup.children[0]);
    }
    if (data.planets) {
      data.planets.forEach(function(p) {
        var pos = to3D(p.alt, p.az);
        var tex = planetTextureMap[p.key];
        var pObj;
        if (tex) {
          var pMat = new THREE.SpriteMaterial({ map: tex, transparent: true });
          pObj = new THREE.Sprite(pMat);
          var pScale = (p.key === 'jupiter' || p.key === 'saturn') ? 1.05 : (p.key === 'venus' || p.key === 'mars') ? 0.8 : 0.65;
          pObj.scale.set(pScale, pScale, 1);
        } else {
          var pMat = new THREE.MeshBasicMaterial({ color: p.color || 0xFFFFFF });
          pObj = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), pMat);
        }
        pObj.position.copy(pos);
        planetsGroup.add(pObj);

        // Label du nom de la planète
        if (p.name) {
          var pLabel = makeTextSprite(p.name, p.color || '#F2E7D2', 62, 3.2, 1.6);
          var pLabelPos = to3D(p.alt + 2.4, p.az);
          pLabel.position.copy(pLabelPos);
          planetsGroup.add(pLabel);
        }
      });
    }

    // Étoiles authentiques (BRIGHT_STARS) avec spectres optiques et labels
    while(starsGroup.children.length > 0) {
      starsGroup.remove(starsGroup.children[0]);
    }
    if (data.stars) {
      data.stars.forEach(function(s) {
        var pos = to3D(s.alt, s.az);
        var tex = getStarTexture(s.color, s.glowColor, s.isSuper);
        var sMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
        var sObj = new THREE.Sprite(sMat);
        var sScale = s.isSuper ? 1.35 : Math.max(0.68, 1.15 - (s.mag || 1) * 0.22);
        sObj.scale.set(sScale, sScale, 1);
        sObj.position.copy(pos);
        starsGroup.add(sObj);

        // Label du nom de l'étoile
        if (s.name) {
          var sLabel = makeTextSprite(s.name, '#E2E8F0', 58, 2.8, 1.4);
          var sLabelPos = to3D(s.alt + 2.1, s.az);
          sLabel.position.copy(sLabelPos);
          starsGroup.add(sLabel);
        }
      });
    }
  };

  // Initialisation
  var initData = ${initialPayloadJson};
  window.updateCelestialSphere(initData);
  var initSettings = ${initialSettingsJson};
  window.updateCelestialSettings(initSettings);

  // Contrôles tactiles (Rotation Orbitale avec inertie et Zoom à 2 doigts)
  var isDragging = false;
  var prevX = 0, prevY = 0;
  var velX = 0, velY = 0;
  var pinchDist = 0;
  var minRotX = -elevAngle; // Bloqué net dès que l'horizon est atteint (regard rasoir horizontal)
  var maxRotX = 1.25;      // Bascule vers le bas pour vue zénithale / plongée d'en haut

  function onPointerDown(e) {
    isDragging = true;
    velX = 0; velY = 0;
    var t = e.touches ? e.touches[0] : e;
    prevX = t.clientX; prevY = t.clientY;
    if (e.touches && e.touches.length === 2) {
      pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
  }

  function onPointerMove(e) {
    if (!isDragging) return;
    if (e.touches && e.touches.length === 2) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinchDist > 0) {
        var factor = pinchDist / d;
        camera.position.multiplyScalar(factor);
        camera.position.clampLength(targetDist * 0.45, targetDist * 2.8);
      }
      pinchDist = d;
      return;
    }
    var t = e.touches ? e.touches[0] : e;
    var dx = t.clientX - prevX;
    var dy = t.clientY - prevY;
    worldGroup.rotation.y += dx * 0.007;
    worldGroup.rotation.x = Math.max(minRotX, Math.min(maxRotX, worldGroup.rotation.x + dy * 0.005));
    velX = dx * 0.007; velY = dy * 0.005;
    prevX = t.clientX; prevY = t.clientY;
  }

  function onPointerUp() { isDragging = false; pinchDist = 0; }

  window.addEventListener('touchstart', onPointerDown, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('touchend', onPointerUp, { passive: true });
  window.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);

  // Boucle de rendu
  (function animate() {
    requestAnimationFrame(animate);
    if (!isDragging) {
      worldGroup.rotation.y += velX;
      worldGroup.rotation.x = Math.max(minRotX, Math.min(maxRotX, worldGroup.rotation.x + velY));
      if (worldGroup.rotation.x <= minRotX || worldGroup.rotation.x >= maxRotX) {
        velY = 0;
      }
      velX *= 0.94; velY *= 0.94;
    }

    if (isNaN(camera.position.x) || isNaN(camera.position.y) || isNaN(camera.position.z)) {
      var w = container.clientWidth || window.innerWidth || 320;
      var h = container.clientHeight || window.innerHeight || 320;
      var tDist = calculateTargetDistance(w, h);
      camera.position.set(0, tDist * Math.sin(elevAngle), tDist * Math.cos(elevAngle));
    }

    camera.lookAt(0, 0.35, 0);
    renderer.render(scene, camera);
  })();

  // Redimensionnement fluide et multi-passe
  function handleResize() {
    var w = container.clientWidth || window.innerWidth;
    var h = container.clientHeight || window.innerHeight;
    if (!w || !h || w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    var newDist = calculateTargetDistance(w, h);
    var currentLen = camera.position.length();
    var factor = newDist / (currentLen || 1);
    camera.position.multiplyScalar(factor);
  }
  window.addEventListener('resize', handleResize);
  setTimeout(handleResize, 100);
  setTimeout(handleResize, 350);
})();
</script>
</body>
</html>`;
}
