import { MOON_DIFFUSE_TEXTURE, MOON_NORMAL_TEXTURE } from './moonGlobeTextures';
import { SupportedLanguage } from './i18n/translations';

export interface RealisticMoonPayload {
  phaseAngleDeg: number;       // Phase angle physique psi (0° = Pleine Lune, 180° = Nouvelle Lune)
  brightLimbAngleDeg: number;  // Angle du limbe éclairé q par rapport au Nord céleste (degrés)
  zenithLimbAngleDeg: number;  // Angle zénithal chi = q - eta (degrés)
  clockRotationDeg?: number;   // Angle de rotation horaire à l'écran (360 - chi) % 360
  parallacticAngleDeg: number; // Angle parallactique eta (degrés)
  axisPositionAngleDeg: number;// Inclinaison de l'axe lunaire (degrés)
  moonFraction: number;        // Fraction éclairée (0.0 à 1.0)
  librationElonDeg: number;    // Libration en longitude (degrés)
  librationElatDeg: number;    // Libration en latitude (degrés)
  distanceKm?: number;         // Distance Terre-Lune en km
  diamDeg?: number;            // Diamètre angulaire apparent (degrés)
}

export interface RealisticMoonHtmlOptions {
  payload: RealisticMoonPayload;
  language?: SupportedLanguage;
  size?: number;
}

export function buildRealisticMoonGlobeHtml({
  payload,
  language = 'fr',
  size = 280,
}: RealisticMoonHtmlOptions): string {
  const payloadJson = JSON.stringify(payload);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    overflow: hidden; background: #000000;
    display: flex; align-items: center; justify-content: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  #container {
    position: relative;
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    background: #000000;
  }
  canvas#glcanvas {
    width: 100%; height: 100%;
    display: block;
    background: #000000;
    touch-action: none;
  }
  /* Halo atmosphérique lunaire radial très discret */
  .halo {
    position: absolute;
    width: 94%; height: 94%;
    border-radius: 50%;
    pointer-events: none;
    background: radial-gradient(circle, rgba(220, 235, 255, 0.0) 60%, rgba(200, 225, 255, 0.06) 78%, rgba(180, 210, 255, 0.02) 88%, transparent 95%);
    z-index: 1;
  }
  /* Indicateur de chargement discret */
  #loader {
    position: absolute;
    width: 24px; height: 24px;
    border: 2px solid rgba(212, 182, 114, 0.25);
    border-top-color: #D4B672;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    z-index: 5;
    pointer-events: none;
    transition: opacity 0.3s;
  }
  #loader.hidden { opacity: 0; display: none; }
  @keyframes spin { 100% { transform: rotate(360deg); } }
</style>
</head>
<body>
<div id="container">
  <div class="halo"></div>
  <canvas id="glcanvas"></canvas>
  <div id="loader"></div>
</div>

<script>
(function() {
  var payload = ${payloadJson};
  var canvas = document.getElementById('glcanvas');
  var container = document.getElementById('container');
  var loader = document.getElementById('loader');

  var gl = canvas.getContext('webgl', { alpha: false, antialias: true, premultipliedAlpha: false });
  if (!gl) {
    console.error('WebGL not supported');
    return;
  }

  var vsSource = [
    'attribute vec2 a_position;',
    'attribute vec2 a_texCoord;',
    'varying vec2 v_position;',
    'varying vec2 v_texCoord;',
    'void main() {',
    '    gl_Position = vec4(a_position, 0.0, 1.0);',
    '    v_position = a_position;',
    '    v_texCoord = a_texCoord;',
    '}'
  ].join('\\n');

  var fsSource = [
    'precision highp float;',
    'const float Q_PI = 3.1415926535897932384626433832795;',
    '#define PI_RADS (180.0 / Q_PI)',
    '#define DEG2RADS 0.017453292519943295',
    'uniform float u_w;',
    'uniform float u_h;',
    'uniform float u_up;',
    'uniform float u_br;',
    'uniform float u_mR;',
    'uniform float u_lA;',
    'uniform float u_ax;',
    'uniform float u_lmA;',
    'uniform float u_pA;',
    'uniform float u_bLbA;',
    'uniform float u_lLbA;',
    'uniform float u_rend[32];',
    'uniform sampler2D u_texture;',
    'uniform sampler2D u_texture2;',
    'varying vec2 v_texCoord;',
    '',
    'float f1(vec4 v1) {',
    '    float a = length(v1);',
    '    float m = v1.x / a;',
    '    float r = acos(clamp(m, -1.0, 1.0));',
    '    return r * PI_RADS;',
    '}',
    '',
    'float f2(vec4 v1) {',
    '    float a = length(v1);',
    '    float m = v1.y / a;',
    '    float r = acos(clamp(m, -1.0, 1.0));',
    '    return r * PI_RADS;',
    '}',
    '',
    'mat3 f3(float a1, float a2, float a3) {',
    '    float b1 = cos(a1); float sx = sin(a1);',
    '    float b2 = cos(a2); float sy = sin(a2);',
    '    float b3 = cos(a3); float sz = sin(a3);',
    '    mat3 t1 = mat3(b1,  0.0, sx,  0.0, 1.0, 0.0, -sx, 0.0, b1);',
    '    mat3 t2 = mat3(1.0, 0.0, 0.0, 0.0, b2,  sy,  0.0,-sy,  b2);',
    '    mat3 t3 = mat3(b3,  sz,  0.0,-sz,  b3,  0.0, 0.0, 0.0, 1.0);',
    '    return t3 * t1 * t2;',
    '}',
    '',
    'vec4 f4(vec3 a1, float a2, vec3 a3, vec3 a4) {',
    '    vec3 b1 = a1 - a3;',
    '    float c = dot(b1, b1) - a2;',
    '    if (c < 0.0) return vec4(-1.0, 0.0, 0.0, 0.0);',
    '    float b = dot(a4, b1);',
    '    float b2 = b * b - c; ',
    '    if (b2 < 0.0) return vec4(-1.0, 0.0, 0.0, 0.0);',
    '    b2 = sqrt(b2);',
    '    float t = b - b2;',
    '    if (t < 0.0001) t = b + b2;',
    '    if (t < 0.0001) return vec4(-1.0, 0.0, 0.0, 0.0);',
    '    vec3 b3 = a3 + a4 * t;',
    '    return vec4(t, b3);',
    '}',
    '',
    'void main() {',
    '    float a1 = u_w / u_h;',
    '    float a2 = u_up;',
    '    float a3 = v_texCoord.x;',
    '    float a4 = v_texCoord.y;',
    '    float a5 = a3 * 1.0 - 0.5;',
    '    float a6 = a4 / 1.0 - 0.5;',
    '    if (a2 > 0.0) a6 = a6 / a1;',
    '    else          a5 = a5 * a1;',
    '    vec3 a7 = vec3(a5, a6, -2.0);',
    '    vec3 a8 = vec3(0.0, 0.0, 1.0);',
    '    mat3 a9  = mat3(1.0);',
    '    mat3 a10 = mat3(1.0);',
    '    mat3 a11 = f3(0.0, 0.0, u_ax);',
    '    mat3 a12 = f3(-u_lLbA, -u_bLbA, 0.0);',
    '    mat3 a13 = f3(u_lA, 0.0, 0.0);',
    '    mat3 a14 = f3(0.0, 0.0, u_lmA);',
    '    vec3 a15 = normalize(vec3(0.0, 0.0, -1.0));',
    '    a15 = a15 * a13;',
    '    a15 = a15 * a14;',
    '    a15 = a15 * a10;',
    '    float a16 = u_mR;',
    '    vec3 a17 = vec3(0.0, 0.0, 0.75);',
    '    vec4 a18 = vec4(0.0, 0.0, 0.0, 1.0);',
    '    vec4 a19 = f4(a17, a16, a7, a8);',
    '    if (a19.x > 0.0) {',
    '        vec3 a20 = a19.yzw;',
    '        vec3 a21 = normalize(a17 - a20);',
    '        a21 = a21 * a12;',
    '        a21 = a21 * a11;',
    '        a21 = a21 * a9;',
    '        mat3 a22 = f3(0.0, 0.0, u_pA);',
    '        a21 = a21 * a22;',
    '        mat3 a23 = f3(0.0, 0.0, -u_pA);',
    '        a15 = a15 * a23;',
    '        float a24 = 0.5 - atan(a21.x, a21.z) / (2.0 * Q_PI);',
    '        float a25 = 0.5 + asin(clamp(a21.y, -1.0, 1.0)) / Q_PI;',
    '        vec2 a26 = vec2(a24, a25);',
    '        vec4 a27 = texture2D(u_texture, a26);',
    '        vec3 a28 = normalize(a20 - a17);',
    '        float a29 = dot(a28, a15);',
    '        a29 = max(a29, 0.06);',
    '        vec4 a30 = texture2D(u_texture2, a26);',
    '        vec4 a31 = normalize(a30);',
    '        float a32 = f1(a31);',
    '        float a33 = f2(a31);',
    '        a32 = (a32 - 71.6) * 1.5;',
    '        a33 = (a33 - 71.6) * 1.5;',
    '        float a34 = 1.0 - (u_rend[31] * 2.0);',
    '        a32 *= a34;',
    '        a33 *= a34;',
    '        mat3 a35 = f3(a32 * DEG2RADS, -a33 * DEG2RADS, 0.0);',
    '        vec3 a36 = a28 * a35;',
    '        float a37 = dot(normalize(a36), a15);',
    '        a29 = max(a37, 0.0);',
    '        a29 = pow(a29, 0.5);',
    '        a29 = max(a29, 0.06);',
    '        a29 = clamp(a29 * u_br, 0.0, 1.0);',
    '        a18 = vec4(a27.r * a29, a27.g * a29, a27.b * a29, 1.0);',
    '    }',
    '    gl_FragColor = a18;',
    '}'
  ].join('\\n');

  function createShader(gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  var vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
  var fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
  var program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.useProgram(program);

  // Géométrie d'un quad plein écran
  var vertices = new Float32Array([
    -1.0, -1.0,  0.0, 0.0,
     1.0, -1.0,  1.0, 0.0,
    -1.0,  1.0,  0.0, 1.0,
     1.0,  1.0,  1.0, 1.0
  ]);

  var vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  var aPos = gl.getAttribLocation(program, 'a_position');
  var aTex = gl.getAttribLocation(program, 'a_texCoord');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(aTex);
  gl.vertexAttribPointer(aTex, 2, gl.FLOAT, false, 16, 8);

  // Emplacements des Uniforms
  var uW = gl.getUniformLocation(program, 'u_w');
  var uH = gl.getUniformLocation(program, 'u_h');
  var uUp = gl.getUniformLocation(program, 'u_up');
  var uBr = gl.getUniformLocation(program, 'u_br');
  var uMR = gl.getUniformLocation(program, 'u_mR');
  var uLA = gl.getUniformLocation(program, 'u_lA');
  var uAx = gl.getUniformLocation(program, 'u_ax');
  var uLmA = gl.getUniformLocation(program, 'u_lmA');
  var uPA = gl.getUniformLocation(program, 'u_pA');
  var uBLbA = gl.getUniformLocation(program, 'u_bLbA');
  var uLLbA = gl.getUniformLocation(program, 'u_lLbA');
  var uRend = gl.getUniformLocation(program, 'u_rend');
  var uTex1 = gl.getUniformLocation(program, 'u_texture');
  var uTex2 = gl.getUniformLocation(program, 'u_texture2');

  var rendArray = new Float32Array(32);
  gl.uniform1fv(uRend, rendArray);
  gl.uniform1i(uTex1, 0);
  gl.uniform1i(uTex2, 1);

  function resize() {
    var rect = container.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    render();
  }

  function updateUniforms(data) {
    if (!data) return;
    var phaseRad = (typeof data.phaseAngleDeg === 'number' ? data.phaseAngleDeg : 156.4) * Math.PI / 180.0;
    var chiDeg = typeof data.zenithLimbAngleDeg === 'number' ? data.zenithLimbAngleDeg : 289.0;
    // Rotation exacte du vecteur lumière dans le plan du ciel local (limbe zénithal chi) :
    // Dans le shader, le vecteur lumineux initial pointe à 9h (180°). Pour pointer vers l'angle horaire exact (360 - chi),
    // la formule exacte démontrée pour tous les cadrans est sunAngleRad = (90.0 - chi) * PI / 180.
    var sunAngleRad = (((90.0 - chiDeg) % 360.0 + 360.0) % 360.0) * Math.PI / 180.0;

    // Orientation de l'axe lunaire dans le ciel (Angle parallactique eta - Position Angle P)
    var pDeg = typeof data.axisPositionAngleDeg === 'number' ? data.axisPositionAngleDeg : 17.9;
    var etaDeg = typeof data.parallacticAngleDeg === 'number' ? data.parallacticAngleDeg : 0.0;
    var netAxisRad = (etaDeg - pDeg) * Math.PI / 180.0;

    // Librations sélénographiques physiques exactes (en radians)
    var libElonRad = (typeof data.librationElonDeg === 'number' ? data.librationElonDeg : 4.15) * Math.PI / 180.0;
    var libElatRad = (typeof data.librationElatDeg === 'number' ? data.librationElatDeg : 6.44) * Math.PI / 180.0;

    gl.uniform1f(uW, canvas.width);
    gl.uniform1f(uH, canvas.height);
    gl.uniform1f(uUp, 1.0);
    gl.uniform1f(uBr, 1.08);
    gl.uniform1f(uMR, 0.2375); // Rayon au carré (0.487^2)
    gl.uniform1f(uLA, phaseRad);
    gl.uniform1f(uAx, netAxisRad);
    gl.uniform1f(uLmA, sunAngleRad);
    gl.uniform1f(uPA, 0.0);
    gl.uniform1f(uLLbA, libElonRad);
    gl.uniform1f(uBLbA, libElatRad);
  }

  function render() {
    updateUniforms(payload);
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // Chargement ultra-fiable des textures base64 en mémoire avec UNPACK_FLIP_Y_WEBGL = true
  var texturesLoaded = 0;
  function onTextureReady() {
    texturesLoaded++;
    if (texturesLoaded >= 2) {
      if (loader) loader.classList.add('hidden');
      render();
    }
  }

  function createGlTexture(dataUrl, unit) {
    var tex = gl.createTexture();
    var img = new Image();
    img.onload = function() {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      onTextureReady();
    };
    img.src = dataUrl;
    return tex;
  }

  createGlTexture('${MOON_DIFFUSE_TEXTURE}', 0);
  createGlTexture('${MOON_NORMAL_TEXTURE}', 1);

  // Écoute des mises à jour astronomiques légères en direct via React Native
  function handleMessage(event) {
    try {
      var msg = JSON.parse(event.data);
      if (msg.type === 'UPDATE_ASTRONOMY' && msg.payload) {
        payload = msg.payload;
        render();
      }
    } catch (e) {}
  }
  window.addEventListener('message', handleMessage);
  document.addEventListener('message', handleMessage);

  window.addEventListener('resize', resize);
  resize();
})();
</script>
</body>
</html>`;
}
