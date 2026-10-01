import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const svgPath = path.join(rootDir, 'assets/quran/masdjid.svg');
let content = fs.readFileSync(svgPath, 'utf8');

// 1. Remove all raster <image> elements and their parent <g> wrappers
// First remove any <image ... />
content = content.replace(/<g[^>]*mix-blend-mode[^>]*>[\s\S]*?<\/g>\s*<\/g>/gi, '');
content = content.replace(/<image\b[^>]*\/>/gi, '');
// Clean any empty <g> tags
content = content.replace(/<g[^>]*>\s*<\/g>/gi, '');

// 2. Parse CSS classes from <style>
const styleMatch = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
const classStyles = {};
if (styleMatch) {
  const css = styleMatch[1];
  const ruleRegex = /([^{]+)\{([^}]+)\}/g;
  let ruleMatch;
  while ((ruleMatch = ruleRegex.exec(css)) !== null) {
    const selectors = ruleMatch[1].split(',').map((s) => s.trim());
    const declarations = ruleMatch[2]
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean);
    const props = {};
    for (const decl of declarations) {
      const colonIdx = decl.indexOf(':');
      if (colonIdx > 0) {
        const prop = decl.slice(0, colonIdx).trim();
        let val = decl.slice(colonIdx + 1).trim();
        if (val === '0px') val = '0';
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
}

// 3. Resolve all linearGradients and radialGradients: inline <stop> tags from referenced master gradients
const gradDefs = {};
const gradRegex = /<(linearGradient|radialGradient)\s+([^>]*?)(\/>|>([\s\S]*?)<\/(?:linearGradient|radialGradient)>)/g;
let gm;
while ((gm = gradRegex.exec(content)) !== null) {
  const type = gm[1];
  const attrs = gm[2];
  const body = gm[4] || '';
  const idMatch = attrs.match(/id="([^"]+)"/);
  const hrefMatch = attrs.match(/(?:xlink:href|href)="#([^"]+)"/);
  if (idMatch) {
    gradDefs[idMatch[1]] = {
      id: idMatch[1],
      type,
      attrs,
      body,
      href: hrefMatch ? hrefMatch[1] : null,
      hasStops: body.includes('<stop')
    };
  }
}

function getStops(id, visited = new Set()) {
  if (visited.has(id)) return '';
  visited.add(id);
  const def = gradDefs[id];
  if (!def) return '';
  if (def.hasStops) return def.body;
  if (def.href) return getStops(def.href, visited);
  return '';
}

content = content.replace(
  /<(linearGradient|radialGradient)\s+([^>]*?)(\/>|>([\s\S]*?)<\/(?:linearGradient|radialGradient)>)/g,
  (match, type, attrs, closing, body) => {
    const idMatch = attrs.match(/id="([^"]+)"/);
    if (!idMatch) return match;
    const id = idMatch[1];
    const stops = getStops(id);
    const cleanAttrs = attrs.replace(/\s*(?:xlink:href|href)="[^"]*"/g, '').trim();
    if (stops) {
      return `<${type} ${cleanAttrs}>${stops}</${type}>`;
    }
    return match;
  }
);

// 4. Remove <style> tag
content = content.replace(/<style[^>]*>[\s\S]*?<\/style>/i, '');

// 5. Inline class attributes onto elements
content = content.replace(
  /<([a-zA-Z0-9]+)([^>]*?)class="([^"]+)"([^>]*?)>/g,
  (match, tag, before, classNames, after) => {
    const classes = classNames.split(/\s+/).filter(Boolean);
    const mergedProps = {};
    for (const cls of classes) {
      if (classStyles[cls]) Object.assign(mergedProps, classStyles[cls]);
    }
    const xmlAttrs = [];
    for (const [k, v] of Object.entries(mergedProps)) {
      xmlAttrs.push(`${k}="${v}"`);
    }
    const attrString = xmlAttrs.join(' ');
    const combined = [before.trim(), attrString, after.trim()]
      .filter(Boolean)
      .join(' ');
    return `<${tag} ${combined}>`.replace(/\s+/g, ' ');
  }
);

// Clean up any remaining xlink:href or image references
content = content.replace(/<image[^>]*>/gi, '');

// 6. Write to src/assets/masdjidSvg.ts
const outPath = path.join(rootDir, 'src/assets/masdjidSvg.ts');
fs.writeFileSync(outPath, `// Inlined masdjid.svg with fully resolved linear gradients for react-native-svg\nexport const MASDJID_SVG = ${JSON.stringify(content)};\n`, 'utf8');

// Generate an HTML visual test
const htmlTest = `<!DOCTYPE html>
<html>
<body style="background: #202b27; color: white; font-family: sans-serif; padding: 40px; display: flex; flex-direction: column; align-items: center; gap: 30px;">
  <h2>Visualisation Vectorielle Pure de la Kaaba (Gradients Inlinés, Sans Raster)</h2>
  
  <div style="display: flex; gap: 40px; align-items: center;">
    <div>
      <p>Taille 48x48 (sur fond clair, comme la bannière) :</p>
      <div style="background: rgba(15, 77, 68, 0.08); border: 1px solid #46a081; border-radius: 12px; padding: 12px; display: inline-flex;">
        <div style="width: 48px; height: 48px;">${content}</div>
      </div>
    </div>

    <div>
      <p>Taille 120x120 (Détails nets) :</p>
      <div style="background: rgba(15, 77, 68, 0.15); border: 1px solid #46a081; border-radius: 12px; padding: 20px; display: inline-flex;">
        <div style="width: 120px; height: 120px;">${content}</div>
      </div>
    </div>

    <div>
      <p>Taille 300x300 (Haute Définition - Calligraphie d'Or & Détails) :</p>
      <div style="background: rgba(15, 77, 68, 0.25); border: 1px solid #46a081; border-radius: 12px; padding: 20px; display: inline-flex;">
        <div style="width: 300px; height: 300px;">${content}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync(path.join(rootDir, 'scratch/test_kaaba_visual.html'), htmlTest, 'utf8');

console.log('✓ Successfully generated', outPath);
console.log('✓ New Length:', content.length);
console.log('✓ Total <stop> tags:', (content.match(/<stop/g) || []).length);
console.log('✓ Remaining <image> tags:', (content.match(/<image/g) || []).length);
console.log('✓ Remaining xlink:href:', (content.match(/xlink:href/g) || []).length);
