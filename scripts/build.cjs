const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const src = p => fs.readFileSync(path.join(root, 'src', p), 'utf8');

const artDir = path.join(root, 'src', 'assets', 'ui');
const art = fs.existsSync(artDir) ? fs.readdirSync(artDir).filter(f => f.endsWith('.png')).sort()
  .map(f => `.ib-${f.slice(0, -4)} { background-image: url(data:image/png;base64,${fs.readFileSync(path.join(artDir, f)).toString('base64')}); }`).join('\n') : '';
// The typeface of the titles, src/assets/fonts/cinzel.woff2. Its licence asks that its notice travels with every copy, so it stands beside it in the page.
const fontFile = path.join(root, 'src', 'assets', 'fonts', 'cinzel.woff2');
const font = fs.existsSync(fontFile) ? `/* Cinzel: Copyright 2020 The Cinzel Project Authors (https://github.com/NDISCOVER/Cinzel). Licensed under the SIL Open Font License, Version 1.1: https://openfontlicense.org */
@font-face { font-family: 'Cinzel'; font-style: normal; font-weight: 400 900; font-display: block; src: url(data:font/woff2;base64,${fs.readFileSync(fontFile).toString('base64')}) format('woff2'); }\n` : '';
const css = font + (src('styles.css').trim() + '\n/* Button art: src/assets/ui/*.png */\n' + art);
// Main-menu background: src/assets/menu/storm_NN.webp, played in order at MENU_BG_MS per frame (from the 36-frame menu_storm_breathing.gif, 80 ms each)
const menuDir = path.join(root, 'src', 'assets', 'menu');
const menuFrames = fs.existsSync(menuDir) ? fs.readdirSync(menuDir).filter(f => f.endsWith('.webp')).sort()
  .map(f => 'data:image/webp;base64,' + fs.readFileSync(path.join(menuDir, f)).toString('base64')) : [];
const menuJs = `const MENU_BG_MS = 80;\nconst MENU_BG = ${JSON.stringify(menuFrames)};\n`;
const jsFiles = require('./sources.cjs');
const scripts = `// --- menu background frames ---\n${menuJs}` + jsFiles.map(f => `// --- ${f} ---\n${src(f)}`).join('\n');

// All files share one scope in the page: a name used twice would leave it blank, so such a script is not written out at all.
const { Script } = require('node:vm');
try { new Script(scripts, { filename: 'scripts' }); }
catch (e) {
  const at = Number((e.stack.match(/scripts:(\d+)/) || [])[1]) || 0, L = scripts.split('\n'); let file = '', from = 0;
  for (let i = 0; i < at; i++) { const m = L[i].match(/^\/\/ --- (.+) ---/); if (m) { file = m[1]; from = i; } }
  console.error(`Nothing was built. ${e.message} (${file}:${at - from - 1})`); process.exit(1);
}

// A function written twice is no error to the parser: the later one would silently replace the earlier one.
const madeIn = {};
for (const f of jsFiles) for (const [, name] of src(f).matchAll(/^(?:async )?function\*? ?(\w+)/gm)) {
  if (madeIn[name]) { console.error(`Nothing was built. The function ${name} is written twice (${madeIn[name]} and ${f})`); process.exit(1); }
  madeIn[name] = f;
}

let html = src('template.html');
html = html.split('{{STYLES}}').join(css);
html = html.split('{{SCRIPTS}}').join(scripts);
html = html.replace('{{CONNECT}}', require('./connect.cjs')(src('saves.js')));   // the one address the page may talk to, if there is one

fs.writeFileSync(path.join(root, 'index.html'), html);
fs.mkdirSync(path.join(root, 'www'), { recursive: true });
fs.writeFileSync(path.join(root, 'www', 'index.html'), html);
console.log(`Built index.html and www/index.html (${html.length} bytes)`);
