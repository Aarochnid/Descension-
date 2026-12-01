const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const src = p => fs.readFileSync(path.join(root, 'src', p), 'utf8');

const css = src('styles.css').trim();
const jsFiles = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'render.js', 'ui.js'];
const scripts = jsFiles.map(f => `// --- ${f} ---\n${src(f)}`).join('\n');

let html = src('template.html');
html = html.split('{{STYLES}}').join(css);
html = html.split('{{SCRIPTS}}').join(scripts);

fs.writeFileSync(path.join(root, 'index.html'), html);
fs.mkdirSync(path.join(root, 'www'), { recursive: true });
fs.writeFileSync(path.join(root, 'www', 'index.html'), html);
console.log(`Built index.html and www/index.html (${html.length} bytes)`);
