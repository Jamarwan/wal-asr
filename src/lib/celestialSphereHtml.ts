import {
  SPHERE_TEXTURE_HUMAN,
  SPHERE_TEXTURE_MOON,
  SPHERE_TEXTURE_SUN,
} from './celestialSphereAssets';
import { PLANET_TEXTURES } from './celestialPlanetAssets';
import { CONSTELLATIONS_DATA } from './constellationData';
import { THREE_MIN_JS } from './threeMinSource';
import { SupportedLanguage } from './i18n/translations';
import {
  CelestialSpherePayload,
  CelestialSphereSettings,
  DEFAULT_CELESTIAL_SETTINGS,
} from './celestialSphereService';
import { MOON_FRAME_FRACTION, MOON_FRAME_WAXING, MOON_FRAME_LIMB_CW } from './moonFrameData';

interface SphereHtmlOptions {
  payload: CelestialSpherePayload;
  compact?: boolean;
  language?: SupportedLanguage;
  settings?: CelestialSphereSettings;
  viewMode?: 'local' | 'kaaba';
  initialCameraMode?: 'external' | 'observer';
  targetAz?: number | null;
  targetAlt?: number | null;
}

export function buildCelestialSphereHtml({
  payload,
  compact = true,
  language = 'fr',
  settings = DEFAULT_CELESTIAL_SETTINGS,
  viewMode = 'local',
  initialCameraMode = 'external',
  targetAz = null,
  targetAlt = null,
}: SphereHtmlOptions): string {
  const cardinalN = language === 'ar' ? 'ش' : 'N';
  const cardinalS = language === 'ar' ? 'ج' : 'S';
  const cardinalE = language === 'ar' ? 'ق' : 'E';
  const cardinalW = language === 'ar' ? 'غ' : language === 'en' ? 'W' : 'O';
  const labelZenith = language === 'ar' ? 'السمت' : language === 'en' ? 'Zenith' : 'Zénith';
  const labelNadir = language === 'ar' ? 'النظير' : 'Nadir';
  const hudBadgeText =
    viewMode === 'kaaba'
      ? (language === 'ar' ? 'سماء الكعبة 3D' : language === 'en' ? '3D SPHERE • KAABA' : 'SPHÈRE 3D • KAABA')
      : (language === 'ar' ? 'القبة المحلية 3D' : language === 'en' ? '3D LOCAL SPHERE' : 'SPHÈRE LOCALE 3D');

  const initialPayloadJson = JSON.stringify({
    observerLat: payload.observerLat,
    observerLon: payload.observerLon,
    lstHours: payload.lstHours,
    stars: payload.stars,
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
      phaseFraction: payload.moon.phaseFraction,
      phaseAngle: payload.moon.phaseAngle,
      brightLimbAngleDeg: payload.moon.brightLimbAngleDeg,
      zenithLimbAngleDeg: payload.moon.zenithLimbAngleDeg,
      frameNumber: payload.moon.frameNumber,
      rotationDeg: payload.moon.rotationDeg,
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
  const constellationsJson = JSON.stringify(CONSTELLATIONS_DATA);

  // Table des 236 photos NASA : fraction éclairée, côté (croissante/décroissante) et angle propre du limbe
  // (mesurés par scripts/measure-moon-frames.py). Le choix de la photo et sa rotation sont faits dans la page.
  const moonFramesJson = JSON.stringify({
    fraction: MOON_FRAME_FRACTION.map((v) => Number(v.toFixed(4))),
    waxing: MOON_FRAME_WAXING,
    limb: MOON_FRAME_LIMB_CW.map((v) => Number(v.toFixed(2))),
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<script>
${THREE_MIN_JS}
</script>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    width: 100%; height: 100%; margin: 0; padding: 0; overflow: hidden;
    background: transparent;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  #canvas-container {
    position: absolute; top: 0; left: 0; right: 0; bottom: 0;
    width: 100%; height: 100%;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    overflow: hidden;
  }
  canvas {
    display: block;
    width: 100% !important;
    height: 100% !important;
    touch-action: none;
  }
</style>
</head>
<body>
<div id="canvas-container"></div>

<script>
window.onerror = function(msg, url, line, col, err) {
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'error',
      message: String(msg),
      line: line,
      col: col
    }));
  }
};
(function() {
  var container = document.getElementById('canvas-container');
  var W = container.clientWidth || window.innerWidth || 320;
  var H = container.clientHeight || window.innerHeight || 320;
  if (!W || W <= 0) W = 320;
  if (!H || H <= 0) H = 320;
  var viewW = W;
  var viewH = H;

  var scene = new THREE.Scene();
  var cameraFov = 45;
  var camera = new THREE.PerspectiveCamera(cameraFov, W / H, 0.1, 1000);

  var horizonR = 9.0;
  var boundingRadius = (horizonR + 1.25) * 1.22; // Cadrage optimal : axe Zénith / Nadir entièrement visible sans coupure

  // Cache des textures de libellés : les textes ne sont dessinés qu'UNE fois (avant : un canvas + une texture
  // GPU par libellé et par seconde, jamais libérés).
  var labelTexCache = {};
  function getLabelTexture(text, color, fontSize) {
    var key = text + '|' + (color || '') + '|' + (fontSize || 84);
    if (labelTexCache[key]) return labelTexCache[key];
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.font = 'bold ' + (fontSize || 84) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#F2E7D2';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.98)';
    ctx.shadowBlur = 12;
    ctx.fillText(text, 128, 64);
    var t = new THREE.CanvasTexture(c);
    labelTexCache[key] = t;
    return t;
  }

  // Vide un groupe dynamique en libérant matériaux et géométries (les textures partagées restent en cache).
  function clearGroup(group) {
    while (group.children.length > 0) {
      var child = group.children[0];
      group.remove(child);
      if (child.material && child.material.dispose) child.material.dispose();
      if (child.geometry && child.geometry.dispose) child.geometry.dispose();
    }
  }

  function calculateTargetDistance(w, h) {
    if (!w || !h || w <= 0 || h <= 0) { w = 320; h = 320; }
    var aspect = w / h;
    var extFov = 45.0; // Cadrage de référence du globe toujours basé sur FOV 45°
    var halfFovRad = (extFov * Math.PI) / 360.0;
    var tanHalfFov = Math.tan(halfFovRad);
    var distV = boundingRadius / tanHalfFov;
    var distH = boundingRadius / (aspect * tanHalfFov);
    return Math.max(distV, distH) * 1.25; // Sphère entière parfaitement cadrée avec Zénith et Nadir visibles
  }

  var targetDist = calculateTargetDistance(W, H);
  var elevAngle = (20 * Math.PI) / 180; // Élévation à 20° au-dessus de l'horizon
  camera.position.set(0, targetDist * Math.sin(elevAngle), targetDist * Math.cos(elevAngle));
  camera.lookAt(0, 0, 0);

  var renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(W, H);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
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

  // 1b. Voûte céleste équatoriale tournante en temps réel (Constellations & Étoiles)
  var celestialVaultGroup = new THREE.Group();
  worldGroup.add(celestialVaultGroup);

  var constellationsGroup = new THREE.Group();
  constellationsGroup.visible = false;
  celestialVaultGroup.add(constellationsGroup);

  function eqToVault3D(raH, decDeg, r) {
    var decRad = (decDeg * Math.PI) / 180;
    var raRad = (raH * 2 * Math.PI) / 24;
    return new THREE.Vector3(
      r * Math.cos(decRad) * Math.sin(raRad),
      r * Math.sin(decRad),
      r * Math.cos(decRad) * Math.cos(raRad)
    );
  }

  // Construction ultra-rapide des 88 constellations (LineSegments & Points géométriques purs)
  var CONSTELLATIONS = ${constellationsJson};
  var constLineMat = new THREE.LineBasicMaterial({
    color: 0x93C5FD,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });

  // Texture circulaire douce pour étoiles discrètes des constellations
  var dotCanvas = document.createElement('canvas');
  dotCanvas.width = 32;
  dotCanvas.height = 32;
  var dCtx = dotCanvas.getContext('2d');
  var dGrad = dCtx.createRadialGradient(16, 16, 2, 16, 16, 13);
  dGrad.addColorStop(0, '#FFFFFF');
  dGrad.addColorStop(0.75, '#FFFFFF');
  dGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  dCtx.fillStyle = dGrad;
  dCtx.beginPath();
  dCtx.arc(16, 16, 13, 0, Math.PI * 2);
  dCtx.fill();
  var constDotTex = new THREE.CanvasTexture(dotCanvas);

  var constPoints = [];
  var constVertexPoints = [];
  CONSTELLATIONS.forEach(function(c) {
    if (!c.lines) return;
    var totalRa = 0, totalDec = 0, ptCount = 0;
    c.lines.forEach(function(lineStrip) {
      for (var i = 0; i < lineStrip.length - 1; i++) {
        var ptA = eqToVault3D(lineStrip[i][0], lineStrip[i][1], horizonR * 0.98);
        var ptB = eqToVault3D(lineStrip[i+1][0], lineStrip[i+1][1], horizonR * 0.98);
        constPoints.push(ptA, ptB);
        constVertexPoints.push(ptA);
      }
      if (lineStrip.length > 0) {
        constVertexPoints.push(eqToVault3D(lineStrip[lineStrip.length - 1][0], lineStrip[lineStrip.length - 1][1], horizonR * 0.98));
      }
      lineStrip.forEach(function(pt) {
        totalRa += pt[0];
        totalDec += pt[1];
        ptCount++;
      });
    });

    // Label du nom de la constellation (e.g. "Orion")
    if (c.name && ptCount > 0) {
      var avgRa = totalRa / ptCount;
      var avgDec = totalDec / ptCount;
      var cPos = eqToVault3D(avgRa, avgDec, horizonR * 0.96);
      var cNameText = ('${language}' === 'fr' ? (c.nameFr || c.name) : c.name);
      var cLabel = makeTextSprite(cNameText, '#EAB308', 36, 1.6, 0.8);
      cLabel.position.copy(cPos);
      constellationsGroup.add(cLabel);
    }
  });

  if (constPoints.length > 0) {
    var linesGeo = new THREE.BufferGeometry().setFromPoints(constPoints);
    var allConstLines = new THREE.LineSegments(linesGeo, constLineMat);
    constellationsGroup.add(allConstLines);
  }

  if (constVertexPoints.length > 0) {
    var ptsGeo = new THREE.BufferGeometry().setFromPoints(constVertexPoints);
    var ptsMat = new THREE.PointsMaterial({
      map: constDotTex,
      size: 0.12,
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    constellationsGroup.add(new THREE.Points(ptsGeo, ptsMat));
  }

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

  // Dôme du sol sous l'horizon (hémisphère inférieur Y <= 0)
  var groundDomeGeo = new THREE.SphereGeometry(horizonR * 0.995, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  var groundDomeMat = new THREE.MeshBasicMaterial({
    color: 0x111E26,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  var groundDome = new THREE.Mesh(groundDomeGeo, groundDomeMat);
  worldGroup.add(groundDome);

  // Ligne d'horizon bicolore : Arc Nord Rouge (270° -> 0° -> 90°), Arc Sud Bleu (90° -> 180° -> 270°)
  var northArcPts = [];
  for (var a = 270; a <= 450; a += 3) {
    var rad = (a % 360) * Math.PI / 180;
    northArcPts.push(new THREE.Vector3(horizonR * Math.sin(rad), 0.02, -horizonR * Math.cos(rad)));
  }
  var northArcGeo = new THREE.BufferGeometry().setFromPoints(northArcPts);
  var northArcMat = new THREE.LineBasicMaterial({ color: 0xEF4444, linewidth: 2.0 });
  var northArcLine = new THREE.Line(northArcGeo, northArcMat);
  worldGroup.add(northArcLine);

  var southArcPts = [];
  for (var a = 90; a <= 270; a += 3) {
    var rad = a * Math.PI / 180;
    southArcPts.push(new THREE.Vector3(horizonR * Math.sin(rad), 0.02, -horizonR * Math.cos(rad)));
  }
  var southArcGeo = new THREE.BufferGeometry().setFromPoints(southArcPts);
  var southArcMat = new THREE.LineBasicMaterial({ color: 0x3B82F6, linewidth: 2.0 });
  var southArcLine = new THREE.Line(southArcGeo, southArcMat);
  worldGroup.add(southArcLine);

  // Anneau d'horizon discret
  var ringGeo = new THREE.RingGeometry(horizonR - 0.04, horizonR + 0.04, 96);
  ringGeo.rotateX(-Math.PI / 2);
  var ringMat = new THREE.MeshBasicMaterial({ color: 0x64748B, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
  worldGroup.add(new THREE.Mesh(ringGeo, ringMat));

  // Flèches cardinales sur le disque (plus longues et nettes, uniquement en vue extérieure)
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

  // Textes cardinaux et pôles (Sprites Canvas haute définition ; texture mise en cache par texte)
  function makeTextSprite(text, color, fontSize, scaleW, scaleH, depthTest) {
    var t = getLabelTexture(text, color, fontSize);
    var m = new THREE.SpriteMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      depthTest: depthTest !== false
    });
    var s = new THREE.Sprite(m);
    s.scale.set(scaleW || 3.8, scaleH || 1.9, 1);
    return s;
  }

  var labelN = makeTextSprite('${cardinalN}', '#EF4444', 68, 3.2, 1.6);
  labelN.position.set(0, 0.35, -horizonR * 0.98);
  worldGroup.add(labelN);

  var labelS = makeTextSprite('${cardinalS}', '#3B82F6', 68, 3.2, 1.6);
  labelS.position.set(0, 0.35, horizonR * 0.98);
  worldGroup.add(labelS);

  var labelE = makeTextSprite('${cardinalE}', '#FACC15', 68, 3.2, 1.6);
  labelE.position.set(horizonR * 0.98, 0.35, 0);
  worldGroup.add(labelE);

  var labelW = makeTextSprite('${cardinalW}', '#FACC15', 68, 3.2, 1.6);
  labelW.position.set(-horizonR * 0.98, 0.35, 0);
  worldGroup.add(labelW);

  // Axe Zénith / Nadir
  var zenGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -horizonR * 1.02, 0), new THREE.Vector3(0, horizonR * 1.02, 0)]);
  var zenMat = new THREE.LineBasicMaterial({ color: 0xE2E8F0, transparent: true, opacity: 0.65 });
  worldGroup.add(new THREE.Line(zenGeo, zenMat));

  // Zénith et Nadir : rendu éclatant, haute netteté, sans occlusion par le dôme du sol (depthTest: false)
  var zenithSprite = makeTextSprite('${labelZenith}', '#F8FAFC', 56, 3.8, 1.9, false);
  zenithSprite.position.set(0, horizonR + 0.90, 0);
  worldGroup.add(zenithSprite);

  var nadirSprite = makeTextSprite('${labelNadir}', '#F8FAFC', 56, 3.8, 1.9, false);
  nadirSprite.position.set(0, -horizonR - 0.90, 0);
  worldGroup.add(nadirSprite);

  // 5. Soleil (Sprite, Rayon vecteur, Trajectoire circulaire 24h)
  var sunTex = loader.load('${SPHERE_TEXTURE_SUN}');
  var sunMat = new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, depthTest: false });
  var sunSprite = new THREE.Sprite(sunMat);
  sunSprite.renderOrder = 20;
  sunSprite.scale.set(1.5, 1.5, 1);
  worldGroup.add(sunSprite);

  var sunRayMat = new THREE.LineBasicMaterial({ color: 0xFBBF24, transparent: true, opacity: 0.9 });
  var sunRayLine = new THREE.Line(new THREE.BufferGeometry(), sunRayMat);
  worldGroup.add(sunRayLine);

  var sunArcMat = new THREE.LineBasicMaterial({ color: 0xFBBF24, transparent: true, opacity: 0.95 });
  var sunArcLine = new THREE.LineLoop(new THREE.BufferGeometry(), sunArcMat);
  sunArcLine.visible = ${!!settings.showPaths};
  worldGroup.add(sunArcLine);

  // 6. Lune (Sprite de repli, Rayon vecteur, Trajectoire circulaire 24h)
  var moonTex = loader.load('${SPHERE_TEXTURE_MOON}');
  var moonMat = new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, depthTest: false });
  var moonSprite = new THREE.Sprite(moonMat);
  moonSprite.renderOrder = 20;
  moonSprite.scale.set(1.3, 1.3, 1);
  worldGroup.add(moonSprite);

  // ───────────────────────────────────────────────────────────────────────────
  // 6b. LUNE À LA VRAIE PHASE, CÔTÉ ÉCLAIRÉ TOUJOURS TOURNÉ VERS LE SOLEIL
  //
  // Photographie NASA SVS 4310 sur un billboard (carré toujours face à la caméra), en vue observateur ET en vue
  // extérieure. L'orientation n'est PAS calculée une fois pour toutes : à chaque image, on projette à l'écran
  // la Lune et un point voisin dans la direction du Soleil, et on tourne la photo pour que son limbe éclairé
  // pointe exactement dans cette direction écran. Elle reste donc juste quelles que soient les manipulations :
  // rotation du globe au doigt, changement de mode, zoom / champ de vision, boussole, pas de temps, redimensionnement.
  // (L'ancien angle « zénith en haut de l'écran » n'était exact que Lune au centre et caméra sans inclinaison.)
  // ───────────────────────────────────────────────────────────────────────────
  var MOON_FRAMES_DATA = ${moonFramesJson};
  var moonNasaLoader = new THREE.TextureLoader();
  var currentMoonNasaFrame = -1;
  var moonNasaTexture = null;
  var moonTexLimbRad = 0.0;        // angle propre du limbe éclairé de la photo CHARGÉE (rad, horaire depuis le haut)
  var moonNasaFailures = 0;
  var moonPosLocal = new THREE.Vector3(0, 1, 0);
  var sunPosLocal = new THREE.Vector3(0, -1, 0);
  var hasMoonSunPositions = false;

  // Choix de la photo : fraction éclairée la plus proche parmi les photos du même côté (croissante / décroissante)
  function pickMoonFrameJs(phaseAngle) {
    var a = ((phaseAngle % 360) + 360) % 360;
    var waxing = a < 180;
    var f = (1 - Math.cos(a * Math.PI / 180)) / 2;
    var best = -1, bestD = 1e9;
    for (var i = 0; i < MOON_FRAMES_DATA.fraction.length; i++) {
      if (MOON_FRAMES_DATA.waxing[i] !== waxing) continue;
      var d = Math.abs(MOON_FRAMES_DATA.fraction[i] - f);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best < 0) best = 0;
    return best + 1;
  }

  function loadMoonNasaFrame(frameNum) {
    if (typeof frameNum !== 'number' || !isFinite(frameNum)) return;
    if (moonNasaFailures >= 3) return; // fichiers absents (ex. iOS) : on garde l'icône de repli
    var validFrame = Math.min(236, Math.max(1, Math.round(frameNum)));
    if (validFrame === currentMoonNasaFrame) return;
    currentMoonNasaFrame = validFrame;
    var pad = ('000' + validFrame).slice(-4);
    var url = 'file:///android_asset/moonPhases/moon.' + pad + '.jpg';
    moonNasaLoader.load(url, function(tex) {
      if (validFrame !== currentMoonNasaFrame) { tex.dispose(); return; } // réponse périmée
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      var old = moonNasaTexture;
      moonNasaTexture = tex;
      // L'angle du limbe est celui de la photo réellement affichée (pas de décalage pendant le chargement)
      moonTexLimbRad = (MOON_FRAMES_DATA.limb[validFrame - 1] || 90) * Math.PI / 180.0;
      moonObsUniforms.uMoonNasaMap.value = tex;
      if (old) old.dispose();
      refreshMoonVisibility();
    }, undefined, function() {
      moonNasaFailures += 1;
      currentMoonNasaFrame = -1;
    });
  }

  function setMoonPhase(phaseAngle) {
    if (typeof phaseAngle !== 'number' || !isFinite(phaseAngle)) return;
    loadMoonNasaFrame(pickMoonFrameJs(phaseAngle));
  }

  var moonObsVertexShader = [
    'uniform float uSize;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  vec4 mvPosition = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
    '  mvPosition.xy += position.xy * uSize;',
    '  gl_Position = projectionMatrix * mvPosition;',
    '}'
  ].join('\\n');

  var moonObsFragmentShader = [
    'uniform sampler2D uMoonNasaMap;',
    'uniform float uRotationRad;',
    'uniform float uBrightness;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec2 p = vUv * 2.0 - 1.0;',
    '  float r2 = dot(p, p);',
    '  if (r2 > 1.0) discard;',
    '',
    '  // uRotationRad = rotation HORAIRE à appliquer à la photo (rad). Le point q de la photo affiché en p',
    '  // est p tourné dans le sens ANTI-horaire de cet angle.',
    '  float cosR = cos(uRotationRad);',
    '  float sinR = sin(uRotationRad);',
    '  vec2 q = vec2(p.x * cosR - p.y * sinR, p.x * sinR + p.y * cosR);',
    '',
    '  // Photo NASA : disque de 660 px dans 720 px = rayon 0.4583. v vers le HAUT (flipY par défaut de three.js) :',
    '  // l\\'ancien « 0.5 - q.y » retournait la photo verticalement (mers à l\\'envers).',
    '  vec2 texUv = vec2(0.5 + q.x * 0.4583, 0.5 + q.y * 0.4583);',
    '  vec4 nasaPhoto = texture2D(uMoonNasaMap, texUv);',
    '',
    '  // Découpe circulaire adoucie sans aliasing',
    '  float edgeAlpha = smoothstep(1.0, 0.985, r2);',
    '  vec3 finalColor = nasaPhoto.rgb * uBrightness;',
    '  gl_FragColor = vec4(finalColor, edgeAlpha);',
    '}'
  ].join('\\n');

  var moonObsUniforms = {
    uMoonNasaMap: { value: moonTex },
    uRotationRad: { value: 0.0 },
    uBrightness: { value: 1.15 },
    uSize: { value: 0.72 },
  };

  var moonObsShaderMat = new THREE.ShaderMaterial({
    vertexShader: moonObsVertexShader,
    fragmentShader: moonObsFragmentShader,
    uniforms: moonObsUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });

  var moonObsGeom = new THREE.PlaneGeometry(1.8, 1.8);
  var moonObserverMesh = new THREE.Mesh(moonObsGeom, moonObsShaderMat);
  moonObserverMesh.renderOrder = 22;
  moonObserverMesh.visible = false; // affiché dès que la photo est chargée ; sinon l'icône de repli reste visible
  worldGroup.add(moonObserverMesh);

  // La photo NASA remplace l'icône dès qu'elle est chargée (vue observateur : 1.8 ; vue extérieure : 1.3 comme l'icône)
  function refreshMoonVisibility() {
    var ready = !!moonNasaTexture;
    moonObserverMesh.visible = ready;
    moonSprite.visible = !ready;
    moonObsUniforms.uSize.value = (currentCameraMode === 'observer') ? 1.0 : (1.3 / 1.8);
  }

  // Orientation temps réel : direction ÉCRAN de la Lune vers le Soleil
  var _vm = new THREE.Vector3();
  var _vs = new THREE.Vector3();
  var _vt = new THREE.Vector3();
  var _vp0 = new THREE.Vector3();
  var _vp1 = new THREE.Vector3();
  function updateMoonLitDirection() {
    if (!hasMoonSunPositions || !moonObserverMesh.visible) return;
    if (currentCameraMode === 'observer') {
      // Vue observateur (caméra au centre de la sphère céleste) :
      // La direction du Soleil dans le ciel suit le grand cercle de la voûte céleste.
      // C'est la tangente à la sphère céleste au point de la Lune, orientée vers le Soleil.
      _vm.copy(moonPosLocal).normalize();
      _vs.copy(sunPosLocal).normalize();
      _vt.copy(_vs).addScaledVector(_vm, -_vs.dot(_vm));
      if (_vt.lengthSq() < 1e-10) return;
      _vt.normalize();
    } else {
      // Vue extérieure (globe 3D vu de l'extérieur) :
      // La caméra observe l'ensemble en perspective 3D.
      // La lumière solaire arrive en ligne droite 3D dans l'espace du Soleil vers la Lune.
      // (La tangente sphérique vue de l'extérieur s'incurverait selon la perspective du globe).
      _vt.copy(sunPosLocal).sub(moonPosLocal);
      if (_vt.lengthSq() < 1e-10) return;
      _vt.normalize();
    }
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    _vp0.copy(moonPosLocal);
    _vp1.copy(moonPosLocal).addScaledVector(_vt, 0.6);
    worldGroup.localToWorld(_vp0);
    worldGroup.localToWorld(_vp1);
    _vp0.project(camera);
    _vp1.project(camera);
    var dx = (_vp1.x - _vp0.x) * (viewW / 2);
    var dy = (_vp1.y - _vp0.y) * (viewH / 2);
    if (Math.abs(dx) + Math.abs(dy) < 1e-6) return;
    var screenAngle = Math.atan2(dx, dy); // horaire depuis le haut de l'écran
    // La photo est tournée pour que son limbe propre (moonTexLimbRad) pointe vers screenAngle
    moonObsUniforms.uRotationRad.value = screenAngle - moonTexLimbRad;
  }

  var moonRayMat = new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.9 });
  var moonRayLine = new THREE.Line(new THREE.BufferGeometry(), moonRayMat);
  worldGroup.add(moonRayLine);

  var moonArcMat = new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.95 });
  var moonArcLine = new THREE.LineLoop(new THREE.BufferGeometry(), moonArcMat);
  moonArcLine.visible = ${!!settings.showPaths};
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

  // 9. Planètes réelles (Sprites avec textures authentiques)
  var rawPlanetTextures = ${planetTexturesJson};
  var planetTextureMap = {};
  for (var pKey in rawPlanetTextures) {
    planetTextureMap[pKey] = loader.load(rawPlanetTextures[pKey]);
  }
  var planetsGroup = new THREE.Group();
  worldGroup.add(planetsGroup);

  // 10. Grille alt-azimutale avec graduations horizontales et verticales
  var gridGroup = new THREE.Group();
  worldGroup.add(gridGroup);

  // Matériaux épurés ardoise/gris
  var gridMajorMat = new THREE.LineBasicMaterial({
    color: 0x94A3B8,
    transparent: true,
    opacity: 0.35,
    depthWrite: false
  });

  var gridMinorMat = new THREE.LineBasicMaterial({
    color: 0x64748B,
    transparent: true,
    opacity: 0.20,
    depthWrite: false
  });

  function toArabicDigitsJs(str) {
    var digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(str).replace(/[0-9]/g, function(d) { return digits[Number(d)]; });
  }

  // Fonction générateur de texte sprite jaune pour graduations
  function makeGradSprite(text, fontSize, isBold, color, scaleW, scaleH) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.font = (isBold ? 'bold ' : '600 ') + (fontSize || 52) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.lineWidth = 6;
    ctx.strokeText(text, 128, 64);
    ctx.fillStyle = color || '#FACC15'; // Jaune d'or
    ctx.fillText(text, 128, 64);
    var t = new THREE.CanvasTexture(c);
    var m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
    var s = new THREE.Sprite(m);
    s.scale.set(scaleW || 2.4, scaleH || 1.2, 1);
    return s;
  }

  // Graduations horizontales d'altitude : parallèles tous les 10° (10°, 20°, 30°, 40°, 50°, 60°, 70°, 80°)
  var altParallelLevels = [10, 20, 30, 40, 50, 60, 70, 80, -10, -20, -30, -40, -50, -60, -70, -80];
  var altKeyAzimuths = [0, 45, 90, 135, 180, 225, 270, 315]; // Répétition des étiquettes d'altitude autour de la sphère

  altParallelLevels.forEach(function(deg) {
    var altRad = deg * Math.PI / 180;
    var rRing = horizonR * Math.cos(altRad);
    var yRing = horizonR * Math.sin(altRad);
    var isMajor = (Math.abs(deg) === 30 || Math.abs(deg) === 60);

    // Cercle horizontal d'altitude
    var pts = [];
    for (var a = 0; a <= 72; a++) {
      var angle = a * Math.PI * 2 / 72;
      pts.push(new THREE.Vector3(rRing * Math.sin(angle), yRing, -rRing * Math.cos(angle)));
    }
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    gridGroup.add(new THREE.LineLoop(geo, isMajor ? gridMajorMat : gridMinorMat));

    // Nombres d'altitudes en jaune (10, 20, 30, 40...) au-dessus de l'horizon
    if (deg > 0 && deg <= 80) {
      var altTxt = String(deg);
      if ('${language}' === 'ar') altTxt = toArabicDigitsJs(altTxt);

      altKeyAzimuths.forEach(function(azDeg) {
        var azRad = azDeg * Math.PI / 180;
        var spr = makeGradSprite(altTxt, 52, true, '#FACC15', 1.8, 0.9);
        spr.position.set(
          rRing * Math.sin(azRad),
          yRing + 0.30,
          -rRing * Math.cos(azRad)
        );
        gridGroup.add(spr);
      });
    }
  });

  // Graduations verticales d'azimut : méridiens tous les 10° du Nadir au Zénith
  for (var az = 0; az < 360; az += 10) {
    var azRad = az * Math.PI / 180;
    var sinAz = Math.sin(azRad);
    var cosAz = Math.cos(azRad);
    var isMajorAz = (az % 30 === 0);

    var meridianPts = [];
    for (var alt = -90; alt <= 90; alt += 5) {
      var aRad = alt * Math.PI / 180;
      var rA = horizonR * Math.cos(aRad);
      var yA = horizonR * Math.sin(aRad);
      meridianPts.push(new THREE.Vector3(rA * sinAz, yA, -rA * cosAz));
    }
    var mGeo = new THREE.BufferGeometry().setFromPoints(meridianPts);
    gridGroup.add(new THREE.Line(mGeo, isMajorAz ? gridMajorMat : gridMinorMat));

    // Graduations azimutales (degrés) le long de l'horizon (les 4 cardinaux sont gérés par labelN, labelE, labelS, labelW)
    if (az !== 0 && az !== 90 && az !== 180 && az !== 270) {
      var labelHoriz = String(az);
      if ('${language}' === 'ar') labelHoriz = toArabicDigitsJs(labelHoriz);
      var sprH = makeGradSprite(labelHoriz, 48, false, '#FACC15', 1.8, 0.9);
      sprH.position.set(
        (horizonR * 0.98) * sinAz,
        0.30,
        -(horizonR * 0.98) * cosAz
      );
      gridGroup.add(sprH);
    }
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
      labelN.material.dispose();
      labelN = makeTextSprite('${cardinalN}', '#3B82F6', 68, 3.2, 1.6);
      labelN.position.set(0, 0.35, -horizonR * 0.98);
      worldGroup.add(labelN);

      worldGroup.remove(labelS);
      labelS.material.dispose();
      labelS = makeTextSprite('${cardinalS}', '#EF4444', 68, 3.2, 1.6);
      labelS.position.set(0, 0.35, horizonR * 0.98);
      worldGroup.add(labelS);
    } else {
      northArrowMat.color.setHex(0xEF4444);
      southArrowMat.color.setHex(0x3B82F6);
      worldGroup.remove(labelN);
      labelN.material.dispose();
      labelN = makeTextSprite('${cardinalN}', '#EF4444', 68, 3.2, 1.6);
      labelN.position.set(0, 0.35, -horizonR * 0.98);
      worldGroup.add(labelN);

      worldGroup.remove(labelS);
      labelS.material.dispose();
      labelS = makeTextSprite('${cardinalS}', '#3B82F6', 68, 3.2, 1.6);
      labelS.position.set(0, 0.35, horizonR * 0.98);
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
    if (typeof s.showConstellations !== 'undefined') constellationsGroup.visible = !!s.showConstellations;
    if (typeof s.redArrowPointsSouth !== 'undefined') updateCardinalArrows(!!s.redArrowPointsSouth);
  };

  window.setPlanetsVisible = function(v) { planetsGroup.visible = !!v; };
  window.setGridVisible = function(v) { gridGroup.visible = !!v; };
  window.setStarsVisible = function(v) { starsGroup.visible = !!v; };
  window.setConstellationsVisible = function(v) { constellationsGroup.visible = !!v; };

  // Mise à jour des positions
  window.updateCelestialSphere = function(data) {
    if (!data) return;
    if (typeof data.targetAz === 'number' && !isNaN(data.targetAz)) {
      currentTargetAz = data.targetAz;
    }
    if (typeof data.targetAlt === 'number' && !isNaN(data.targetAlt)) {
      currentTargetAlt = data.targetAlt;
    }
    if (data.sun || data.moon) updateDefaultTarget(data.sun, data.moon);

    // Voûte céleste (temps sidéral local et latitude)
    if (data.observerLat !== undefined && data.lstHours !== undefined) {
      var latRad = (data.observerLat * Math.PI) / 180;
      var lstRad = (data.lstHours * 2 * Math.PI) / 24;
      celestialVaultGroup.rotation.order = 'XYZ';
      celestialVaultGroup.rotation.y = -lstRad;
      celestialVaultGroup.rotation.x = latRad - (Math.PI / 2);
      celestialVaultGroup.rotation.z = 0;
    }

    // Soleil
    var pSun = null;
    if (data.sun) {
      pSun = to3D(data.sun.alt, data.sun.az);
      sunSprite.position.copy(pSun);
      sunPosLocal.copy(pSun);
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
      moonObserverMesh.position.copy(pMoon);
      moonPosLocal.copy(pMoon);
      moonRayLine.geometry.dispose();
      moonRayLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.95, 0),
        pMoon
      ]);

      // Phase : choix de la photo NASA ; l'orientation vers le Soleil est calculée à chaque image (updateMoonLitDirection)
      if (typeof data.moon.phaseAngle === 'number') {
        setMoonPhase(data.moon.phaseAngle);
      }
    }
    if (data.sun || data.moon) {
      hasMoonSunPositions = true;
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

    // Planètes avec textures réalistes et noms localisés
    clearGroup(planetsGroup);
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
          var pMat2 = new THREE.MeshBasicMaterial({ color: p.color || 0xFFFFFF });
          pObj = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), pMat2);
        }
        pObj.position.copy(pos);
        planetsGroup.add(pObj);

        // Label du nom de la planète (taille fine, positionné au-dessus sans chevauchement)
        if (p.name) {
          var pLabel = makeTextSprite(p.name, p.color || '#F2E7D2', 36, 1.5, 0.75);
          var pLabelPos = to3D(p.alt + 5.5, p.az);
          pLabel.position.copy(pLabelPos);
          planetsGroup.add(pLabel);
        }
      });
    }

    // Étoiles authentiques (BRIGHT_STARS) avec spectres optiques et labels
    clearGroup(starsGroup);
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

        // Label du nom de l'étoile (taille fine et discrète, au-dessus de l'étoile)
        if (s.name) {
          var sLabel = makeTextSprite(s.name, '#CBD5E1', 32, 1.3, 0.65);
          var sLabelPos = to3D(s.alt + 4.5, s.az);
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

  // Mode de vue caméra ('external' = sphère 3D globale, 'observer' = point de vue bonhomme au centre)
  var currentCameraMode = '${initialCameraMode || "external"}';
  var currentTargetAz = ${typeof targetAz === 'number' ? targetAz : 'null'};
  var currentTargetAlt = ${typeof targetAlt === 'number' ? targetAlt : 'null'};

  var defaultTargetAz = null;
  var defaultTargetAlt = null;
  function updateDefaultTarget(sun, moon) {
    if (!sun) return;
    if (sun.alt > -6) {
      defaultTargetAz = sun.az;
      defaultTargetAlt = sun.alt;
    } else if (moon) {
      defaultTargetAz = moon.az;
      defaultTargetAlt = moon.alt;
    } else {
      defaultTargetAz = sun.az;
      defaultTargetAlt = sun.alt;
    }
  }
  if (initData) {
    updateDefaultTarget(initData.sun, initData.moon);
  }

  function getEffectiveTarget() {
    var az = (typeof currentTargetAz === 'number') ? currentTargetAz : defaultTargetAz;
    var alt = (typeof currentTargetAlt === 'number') ? currentTargetAlt : defaultTargetAlt;
    return { az: az, alt: alt };
  }

  var isUserZoomed = false;
  var effInit = getEffectiveTarget();
  var obsYaw = effInit.az !== null ? (((effInit.az || 0) % 360) * Math.PI / 180) : 0;
  var obsPitch = effInit.alt !== null ? Math.max(-1.55, Math.min(1.55, (effInit.alt || 0) * Math.PI / 180)) : 0.10;
  var extDist = targetDist;

  // Si un événement ou astre initial est ciblé, orienter d'emblée la sphère externe
  if (effInit.az !== null) {
    worldGroup.rotation.y = (((effInit.az || 0) % 360) * Math.PI / 180) + Math.PI;
    worldGroup.rotation.x = 0;
  }

  function setCameraMode(mode, targetAz, targetAlt) {
    currentCameraMode = mode || 'external';
    isUserZoomed = false;
    velX = 0;
    velY = 0;
    targetWorldRotY = null;
    targetWorldRotX = null;
    targetObsYaw = null;
    targetObsPitch = null;

    if (typeof targetAz === 'number' && !isNaN(targetAz)) {
      currentTargetAz = targetAz;
    }
    if (typeof targetAlt === 'number' && !isNaN(targetAlt)) {
      currentTargetAlt = targetAlt;
    }

    var eff = getEffectiveTarget();

    if (currentCameraMode === 'observer') {
      camera.fov = 85; // Grand-angle immersif pour avoir l'événement et l'horizon entièrement visibles
      camera.updateProjectionMatrix();
      humanSprite.visible = false;
      northArrowMesh.visible = false;
      southArrowMesh.visible = false;
      worldGroup.rotation.x = 0;
      worldGroup.rotation.y = 0;
      camera.position.set(0, 0, 0);

      // Orienter immédiatement le regard observateur vers l'astre ou l'événement
      if (eff.az !== null) {
        var radAz = (((eff.az || 0) % 360) + 360) % 360 * Math.PI / 180;
        var radAlt = (typeof eff.alt === 'number' ? eff.alt : 0) * Math.PI / 180;
        obsYaw = radAz;
        obsPitch = Math.max(-1.55, Math.min(1.55, radAlt));
        targetObsYaw = null;
        targetObsPitch = null;
        camera.lookAt(
          Math.sin(obsYaw) * Math.cos(obsPitch),
          Math.sin(obsPitch),
          -Math.cos(obsYaw) * Math.cos(obsPitch)
        );
      }
    } else {
      camera.fov = 45;
      camera.updateProjectionMatrix();
      humanSprite.visible = true;
      northArrowMesh.visible = true;
      southArrowMesh.visible = true;
      extDist = targetDist;
      camera.position.set(0, targetDist * Math.sin(elevAngle), targetDist * Math.cos(elevAngle));
      camera.lookAt(0, 0, 0);

      // Orienter la sphère externe face caméra vers l'astre ou l'événement sans saut
      if (eff.az !== null) {
        var radAz = (((eff.az || 0) % 360) + 360) % 360 * Math.PI / 180;
        worldGroup.rotation.y = radAz + Math.PI;
        worldGroup.rotation.x = 0;
        targetWorldRotX = null;
        targetWorldRotY = null;
      }
    }
    // Lune : photo NASA (si chargée) ou icône de repli, à la taille du mode
    refreshMoonVisibility();
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'cameraModeChange',
        mode: currentCameraMode
      }));
    }
  }

  window.clearTarget = function() {
    currentTargetAz = null;
    currentTargetAlt = null;
    var eff = getEffectiveTarget();
    if (eff.az !== null) {
      var radAz = ((eff.az || 0) % 360) * Math.PI / 180;
      var radAlt = ((eff.alt || 0) % 360) * Math.PI / 180;
      targetObsYaw = radAz;
      targetObsPitch = Math.max(-1.55, Math.min(1.55, radAlt));
      targetWorldRotY = radAz + Math.PI;
      targetWorldRotX = 0;
    }
  };

  function toggleCameraMode() {
    setCameraMode(currentCameraMode === 'observer' ? 'external' : 'observer');
  }

  window.setCameraMode = setCameraMode;
  window.toggleCameraMode = toggleCameraMode;

  // Initialisation immédiate et déterministe de la caméra
  setCameraMode(currentCameraMode, currentTargetAz, currentTargetAlt);

  // Zoom unifié (+1 = zoom avant, -1 = zoom arrière) — Plage étendue puissante (Zoom In & Out)
  window.zoomCelestial = function(delta) {
    isUserZoomed = true;
    if (currentCameraMode === 'observer') {
      var factor = delta > 0 ? 0.70 : 1.40;
      var nextFov = camera.fov * factor;
      camera.fov = Math.max(2.0, Math.min(150.0, nextFov)); // Zoom téléobjectif puissant (2°) jusqu'à ultra grand-angle panoramique (150°)
      camera.updateProjectionMatrix();
    } else {
      var factor = delta > 0 ? 0.70 : 1.40;
      extDist = Math.max(targetDist * 0.05, Math.min(targetDist * 6.0, extDist * factor)); // Vue rapprochée macro (0.05x) à vue cosmique profonde (6.0x)
    }
  };

  var targetObsYaw = null;
  var targetObsPitch = null;
  var targetWorldRotY = null;
  var targetWorldRotX = null;

  // Calage instantané de la caméra au niveau de l'horizon en vue observateur avec grand angle
  window.lookAtHorizon = function() {
    velX = 0;
    velY = 0;
    targetWorldRotX = 0;

    if (currentCameraMode !== 'observer') {
      setCameraMode('observer');
    }

    // Vue panoramique naturelle sur l'horizon
    camera.fov = Math.max(camera.fov, 85);
    camera.updateProjectionMatrix();

    // Altitude 0.0 : regard parfaitement horizontal vers la ligne d'horizon
    targetObsPitch = 0.0;
    obsPitch = 0.0;
    targetObsYaw = null;

    camera.lookAt(
      Math.sin(obsYaw) * Math.cos(obsPitch),
      Math.sin(obsPitch),
      -Math.cos(obsYaw) * Math.cos(obsPitch)
    );
  };

  window.lookAtCardinal = function(dir) {
    var d = (dir || 'N').toUpperCase();
    if (d === 'O') d = 'W';

    velX = 0;
    velY = 0;

    if (currentCameraMode === 'observer') {
      targetObsPitch = 0.10; // Regard au niveau de l'horizon
      if (d === 'N') targetObsYaw = 0;
      else if (d === 'E') targetObsYaw = Math.PI / 2;
      else if (d === 'S') targetObsYaw = Math.PI;
      else if (d === 'W') targetObsYaw = -Math.PI / 2;
    } else {
      targetWorldRotX = 0;
      if (d === 'N') targetWorldRotY = 0;
      else if (d === 'E') targetWorldRotY = Math.PI / 2;
      else if (d === 'S') targetWorldRotY = Math.PI;
      else if (d === 'W') targetWorldRotY = -Math.PI / 2;
    }
  };

  window.lookAtAzimuth = function(azDeg, altDeg) {
    if (typeof azDeg !== 'number' || isNaN(azDeg)) return;
    currentTargetAz = azDeg;
    currentTargetAlt = typeof altDeg === 'number' ? altDeg : 0;
    var radAz = (((azDeg || 0) % 360) + 360) % 360 * Math.PI / 180;
    var radAlt = (typeof altDeg === 'number' ? altDeg : 0) * Math.PI / 180;

    velX = 0;
    velY = 0;

    targetObsPitch = Math.max(-1.55, Math.min(1.55, radAlt));
    targetObsYaw = radAz;

    targetWorldRotX = 0;
    targetWorldRotY = radAz + Math.PI;

    if (currentCameraMode === 'observer') {
      obsYaw = radAz;
      obsPitch = targetObsPitch;
      targetObsYaw = null;
      targetObsPitch = null;
      camera.fov = Math.max(camera.fov, 85); // Grand angle pour voir l'événement et l'horizon complètement
      camera.updateProjectionMatrix();
      camera.lookAt(
        Math.sin(obsYaw) * Math.cos(obsPitch),
        Math.sin(obsPitch),
        -Math.cos(obsYaw) * Math.cos(obsPitch)
      );
    }
  };

  // Réinitialisation de la vue et de l'orientation du bonhomme vers la Lune et le Soleil
  window.resetToCelestialTarget = function(azDeg, altDeg) {
    isUserZoomed = false;
    extDist = targetDist;
    velX = 0;
    velY = 0;

    var effAz = typeof azDeg === 'number' && !isNaN(azDeg) ? azDeg : (defaultTargetAz || 0);
    var effAlt = typeof altDeg === 'number' && !isNaN(altDeg) ? altDeg : (defaultTargetAlt || 0);

    var radAz = (((effAz || 0) % 360) + 360) % 360 * Math.PI / 180;
    var radAlt = (typeof effAlt === 'number' ? effAlt : 0) * Math.PI / 180;

    targetObsPitch = Math.max(-1.55, Math.min(1.55, radAlt));
    targetObsYaw = radAz;

    targetWorldRotX = 0;
    targetWorldRotY = radAz + Math.PI;

    if (currentCameraMode === 'observer') {
      obsYaw = radAz;
      obsPitch = targetObsPitch;
      targetObsYaw = null;
      targetObsPitch = null;
      camera.fov = 85;
      camera.updateProjectionMatrix();
      camera.lookAt(
        Math.sin(obsYaw) * Math.cos(obsPitch),
        Math.sin(obsPitch),
        -Math.cos(obsYaw) * Math.cos(obsPitch)
      );
    }
  };

  // Boussole céleste temps réel : oriente le regard ou la sphère selon le cap physique du smartphone
  window.setCompassHeading = function(headingDeg) {
    if (typeof headingDeg !== 'number' || isNaN(headingDeg)) return;
    var radHeading = (((headingDeg || 0) % 360) + 360) % 360 * Math.PI / 180;
    if (currentCameraMode === 'observer') {
      targetObsYaw = radHeading;
    } else {
      targetWorldRotY = -radHeading;
    }
  };

  // Contrôles tactiles (Rotation Orbitale / Regard Observateur et Zoom)
  var isDragging = false;
  var prevX = 0, prevY = 0;
  var velX = 0, velY = 0;
  var pinchDist = 0;
  var minRotX = -1.45;
  var maxRotX = 1.45;

  function onPointerDown(e) {
    targetObsYaw = null;
    targetObsPitch = null;
    targetWorldRotY = null;
    targetWorldRotX = null;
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
    if (e.cancelable) e.preventDefault();

    if (pinchDist > 0 && (!e.touches || e.touches.length !== 2)) {
      pinchDist = 0;
      if (e.touches && e.touches.length === 1) {
        prevX = e.touches[0].clientX;
        prevY = e.touches[0].clientY;
      }
      return;
    }

    if (e.touches && e.touches.length === 2) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinchDist > 0) {
        isUserZoomed = true;
        var factor = pinchDist / d;
        if (currentCameraMode === 'observer') {
          camera.fov = Math.max(2.0, Math.min(150.0, camera.fov * factor));
          camera.updateProjectionMatrix();
        } else {
          extDist = Math.max(targetDist * 0.05, Math.min(targetDist * 6.0, extDist * factor));
        }
      }
      pinchDist = d;
      return;
    }
    var t = e.touches ? e.touches[0] : e;
    var dx = t.clientX - prevX;
    var dy = t.clientY - prevY;

    if (currentCameraMode === 'observer') {
      obsYaw -= dx * 0.005;
      obsPitch = Math.max(-1.55, Math.min(1.55, obsPitch - dy * 0.004));
      velX = -dx * 0.005;
      velY = -dy * 0.004;
    } else {
      worldGroup.rotation.y += dx * 0.007;
      worldGroup.rotation.x = Math.max(minRotX, Math.min(maxRotX, worldGroup.rotation.x + dy * 0.006));
      velX = dx * 0.007;
      velY = dy * 0.006;
    }
    prevX = t.clientX;
    prevY = t.clientY;
  }

  function onPointerUp() { isDragging = false; pinchDist = 0; }

  window.addEventListener('touchstart', onPointerDown, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp, { passive: true });
  window.addEventListener('touchcancel', onPointerUp, { passive: true });
  window.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);

  var targetCamPos = new THREE.Vector3();

  // Boucle de rendu
  (function animate() {
    requestAnimationFrame(animate);

    if (currentCameraMode === 'observer') {
      worldGroup.rotation.x = 0;
      worldGroup.rotation.y = 0;
      camera.position.set(0, 0, 0);
      humanSprite.visible = false;
      northArrowMesh.visible = false;
      southArrowMesh.visible = false;

      if (targetObsYaw !== null) {
        var diffYaw = THREE.MathUtils.euclideanModulo(targetObsYaw - obsYaw + Math.PI, Math.PI * 2) - Math.PI;
        obsYaw += diffYaw * 0.15;
        if (Math.abs(diffYaw) < 0.005) { obsYaw = targetObsYaw; targetObsYaw = null; }
      }
      if (targetObsPitch !== null) {
        obsPitch = THREE.MathUtils.lerp(obsPitch, targetObsPitch, 0.15);
        if (Math.abs(obsPitch - targetObsPitch) < 0.005) { obsPitch = targetObsPitch; targetObsPitch = null; }
      }

      if (!isDragging && targetObsYaw === null && targetObsPitch === null) {
        obsYaw += velX;
        obsPitch = Math.max(-1.55, Math.min(1.55, obsPitch + velY));
        velX *= 0.92;
        velY *= 0.92;
      }

      var lookX = Math.sin(obsYaw) * Math.cos(obsPitch);
      var lookY = Math.sin(obsPitch);
      var lookZ = -Math.cos(obsYaw) * Math.cos(obsPitch);
      camera.lookAt(lookX, lookY, lookZ);
    } else {
      if (targetWorldRotY !== null) {
        var diffY = THREE.MathUtils.euclideanModulo(targetWorldRotY - worldGroup.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
        worldGroup.rotation.y += diffY * 0.15;
        if (Math.abs(diffY) < 0.005) { worldGroup.rotation.y = targetWorldRotY; targetWorldRotY = null; }
      }
      if (targetWorldRotX !== null) {
        worldGroup.rotation.x = THREE.MathUtils.lerp(worldGroup.rotation.x, targetWorldRotX, 0.15);
        if (Math.abs(worldGroup.rotation.x - targetWorldRotX) < 0.005) { worldGroup.rotation.x = targetWorldRotX; targetWorldRotX = null; }
      }

      if (!isDragging && targetWorldRotY === null && targetWorldRotX === null) {
        worldGroup.rotation.y += velX;
        worldGroup.rotation.x = Math.max(minRotX, Math.min(maxRotX, worldGroup.rotation.x + velY));
        if (worldGroup.rotation.x <= minRotX || worldGroup.rotation.x >= maxRotX) {
          velY = 0;
        }
        velX *= 0.94;
        velY *= 0.94;
      }

      targetCamPos.set(0, extDist * Math.sin(elevAngle), extDist * Math.cos(elevAngle));
      camera.position.lerp(targetCamPos, 0.15);
      humanSprite.visible = true;
      northArrowMesh.visible = true;
      southArrowMesh.visible = true;
      camera.lookAt(0, 0, 0);
    }

    // Caméra, globe et champ de vision sont à jour : orienter la Lune vers le Soleil dans CETTE vue
    updateMoonLitDirection();

    renderer.render(scene, camera);
  })();

  // Redimensionnement fluide et multi-passe
  function handleResize() {
    var w = container.clientWidth || window.innerWidth;
    var h = container.clientHeight || window.innerHeight;
    if (!w || !h || w <= 0 || h <= 0) return;
    viewW = w;
    viewH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(w, h);
    var newDist = calculateTargetDistance(w, h);
    targetDist = newDist;
    if (!isUserZoomed) {
      extDist = targetDist;
    } else {
      extDist = Math.max(targetDist * 0.05, Math.min(targetDist * 6.0, extDist));
    }
  }
  window.addEventListener('resize', handleResize);
  setTimeout(handleResize, 100);
  setTimeout(handleResize, 350);
})();
</script>
</body>
</html>`;
}
