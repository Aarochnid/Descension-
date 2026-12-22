const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const src = p => fs.readFileSync(path.join(root, 'src', p), 'utf8');

const artDir = path.join(root, 'src', 'assets', 'ui');
const art = fs.existsSync(artDir) ? fs.readdirSync(artDir).filter(f => f.endsWith('.png')).sort()
  .map(f => `.ib-${f.slice(0, -4)} { background-image: url(data:image/png;base64,${fs.readFileSync(path.join(artDir, f)).toString('base64')}); }`).join('\n') : '';
const css = (src('styles.css').trim() + '\n/* Button art: src/assets/ui/*.png */\n' + art);
// Main-menu background: src/assets/menu/storm_NN.webp, played in order at MENU_BG_MS per frame (from the 36-frame menu_storm_breathing.gif, 80 ms each)
const menuDir = path.join(root, 'src', 'assets', 'menu');
const menuFrames = fs.existsSync(menuDir) ? fs.readdirSync(menuDir).filter(f => f.endsWith('.webp')).sort()
  .map(f => 'data:image/webp;base64,' + fs.readFileSync(path.join(menuDir, f)).toString('base64')) : [];
const menuJs = `const MENU_BG_MS = 80;\nconst MENU_BG = ${JSON.stringify(menuFrames)};\n`;
const jsFiles = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'minos.js', 'cerberus.js', 'plutus.js', 'furies.js', 'geryon.js', 'malacoda.js', 'antaeus.js', 'lucifer.js', 'npart.js', 'dante.js', 'npcs.js', 'relic.js', 'lore.js', 'loot.js', 'violence.js', 'loadout.js', 'pilgrim.js', 'terrain.js', 'render.js', 'ui.js'];
const scripts = `// --- menu background frames ---\n${menuJs}` + jsFiles.map(f => `// --- ${f} ---\n${src(f)}`).join('\n');

let html = src('template.html');
html = html.split('{{STYLES}}').join(css);
html = html.split('{{SCRIPTS}}').join(scripts);

fs.writeFileSync(path.join(root, 'index.html'), html);
fs.mkdirSync(path.join(root, 'www'), { recursive: true });
fs.writeFileSync(path.join(root, 'www', 'index.html'), html);
console.log(`Built index.html and www/index.html (${html.length} bytes)`);
