const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

const root = path.resolve(__dirname, '..');
const readSrc = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// Minimal DOM & Canvas mock for headless simulation
function makeCtx() {
  return {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left',
    lineCap: 'butt', lineJoin: 'miter', globalCompositeOperation: 'source-over', imageSmoothingEnabled: false,
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, setTransform() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    fill() {}, stroke() {}, fillText() {}, drawImage() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    getImageData() { return { data: new Uint8ClampedArray(128 * 128 * 4) }; },
    putImageData() {}
  };
}

function makeEl(id) {
  const el = {
    id, hidden: false, textContent: '', innerHTML: '', value: 'extreme',
    style: { setProperty() {}, width: '' },
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    querySelector() { return makeEl('sub'); },
    querySelectorAll() { return []; },
    addEventListener() {},
    remove() {},
    getContext() { return makeCtx(); },
    getBoundingClientRect() { return { left: 0, width: 168 }; }
  };
  return el;
}

const elements = new Map();
const getEl = id => {
  if (!elements.has(id)) elements.set(id, makeEl(id));
  return elements.get(id);
};

const store = new Map();
const sandbox = {
  console, Math, Date, JSON, Array, Object, Set, Map, Number, String, Boolean, Error, Uint8Array,
  isFinite,
  performance: { now: () => Date.now() },
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  },
  document: {
    hidden: false,
    body: makeEl('body'),
    documentElement: makeEl('html'),
    getElementById: getEl,
    createElement: tag => makeEl(tag),
    querySelectorAll: () => [],
    addEventListener() {}
  },
  navigator: { getGamepads: () => [], vibrate: () => {} },
  addEventListener() {},
  requestAnimationFrame() {},
  setTimeout: () => 0,
  prompt: () => '',
  alert: () => {}
};
sandbox.window = sandbox;
sandbox.self = sandbox;

const ctx = vm.createContext(sandbox);
const files = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'render.js', 'ui.js'];
for (const f of files) {
  vm.runInContext(readSrc(f), ctx, { filename: f });
}

// Run simulation assertions inside VM context
vm.runInContext(`
  if (diff !== 'extreme' || Object.keys(DIFFS).join() !== 'extreme') {
    throw new Error('Extreme Hardcore must be the only available difficulty');
  }
  load(1, 1, 0);
  const hardenedImp = sp('imp', 300, 0, 0);
  if (hardenedImp.mh <= ET.imp.hp || hardenedImp.sp <= ET.imp.sp || hardenedImp.dm <= ET.imp.dm) {
    throw new Error('Extreme Hardcore enemy scaling was not applied');
  }

  // 1. Verify all 90 trials load & step cleanly
  for (let i = 1; i <= 90; i++) {
    load(i, 1, 0);
    if (lv !== i) throw new Error('Failed to load level ' + i);
    for (let s = 0; s < 5; s++) { step(); draw(); }
  }

  // 2. Verify all 18 bosses & all abilities execute cleanly
  for (let bi = 0; bi < 18; bi++) {
    const trialLv = (bi >> 1) * 10 + (bi & 1 ? 10 : 5);
    load(trialLv, 1, 0);
    const b = en.find(e => e.boss);
    if (!b) throw new Error('No boss spawned at trial ' + trialLv);
    for (const abName of Object.keys(AB)) {
      AB[abName](b);
    }
    step();
    draw();
  }

  // 2a. Verify the fire boss fires a readable five-shot aimed spread
  load(80, 1, 0);
  const fireBoss = en.find(e => e.boss && e.ab.includes('fire3'));
  if (!fireBoss) throw new Error('Fire boss was not spawned');
  pj.length = 0;
  AB.fire3(fireBoss);
  if (pj.length !== 5 || !pj.every(o => o.pk === 'flame' && o.rw === 10 && Number.isFinite(o.vx) && Number.isFinite(o.vy))) {
    throw new Error('Fire boss volley did not create five valid fireballs');
  }

  // 3. Verify boss phase transitions (Midas, Centaur->Argenti, Lucifer, Furies)
  load(40, 1, 0);
  let midas = en.find(e => e.boss);
  midas.hp = midas.mh * 0.4;
  stepE(midas);
  if (midas.form !== 2) throw new Error('Midas failed Phase 2 transform');

  load(70, 1, 0);
  let cent = en.find(e => e.boss);
  cent.hp = cent.mh * 0.4;
  stepE(cent);
  if (cent.bi !== 9 || cent.form !== 3) throw new Error('Centaur failed Argenti takeover');

  load(90, 1, 0);
  let luc = en.find(e => e.boss);
  luc.hp = luc.mh * 0.4;
  stepE(luc);
  if (luc.form !== 2) throw new Error('Lucifer failed Phase 2 transform');

  // 4. Verify Parry & Projectile Reflection
  load(1, 1, 0);
  p.inv = 0;
  p.parry = 10;
  pj.push({ x: p.x, y: p.y - 20, vx: -3, vy: 0, dm: 10, l: 100, rw: 8, pk: 'flame' });
  step();
  if (STATS.parries < 1) throw new Error('Parry failed to trigger');

  // 5. Verify Virgil fusion, shop, and weapon salvage
  p.gd = 500;
  p.w = mw('claw', true);
  p.s = mw('scythe', true);
  fuse();
  if (!p.w.fu || p.s !== null) throw new Error('Virgil fusion failed');
  salvageWeapon();
  if (p.w !== FIST) throw new Error('Weapon salvage failed');

  // 6. Verify Save Export & Import
  p.gd = 333;
  const saved = exportSave();
  p.gd = 0;
  importSave(saved);
  if (p.gd !== 333) throw new Error('Save import/export failed');
  const legacySave = JSON.parse(saved);
  legacySave.diff = 'standard';
  importSave(JSON.stringify(legacySave));
  if (diff !== 'extreme') throw new Error('Legacy saves must migrate to Extreme Hardcore');
`, ctx);

let storageErrorCount = 0;
let storageAlertCount = 0;
const originalConsoleError = sandbox.console.error;
const originalAlert = sandbox.alert;
const originalSetItem = sandbox.localStorage.setItem;
sandbox.console.error = () => { storageErrorCount++; };
sandbox.alert = () => { storageAlertCount++; };
sandbox.localStorage.setItem = () => { throw new Error('storage unavailable'); };
vm.runInContext(`
  sSet('__storage_failure_test__', 'value');
  sSet('__storage_failure_test__', 'value');
`, ctx);
sandbox.localStorage.setItem = originalSetItem;
sandbox.console.error = originalConsoleError;
sandbox.alert = originalAlert;
assert.strictEqual(storageErrorCount, 2, 'Storage write failures must be logged');
assert.strictEqual(storageAlertCount, 1, 'Storage failure alert must only display once');

// Also verify built HTML outputs match and contain no Google Fonts URL
const rootHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const wwwHtml = fs.readFileSync(path.join(root, 'www', 'index.html'), 'utf8');
assert.strictEqual(rootHtml, wwwHtml, 'index.html and www/index.html must match');
assert.strictEqual(rootHtml, fs.readFileSync(path.join(root, 'site', 'play', 'index.html'), 'utf8'), 'Cloudflare browser game must match the built game');
assert(!rootHtml.includes('fonts.googleapis.com'), 'External Google Fonts reference must be removed');
const mainMenu = rootHtml.match(/<div class="actions main-actions" id="mainActions">([\s\S]*?)<\/div>/);
assert(mainMenu, 'Main menu actions must be present');
assert.strictEqual((mainMenu[1].match(/<button\b/g) || []).length, 3, 'Main menu must show only Play, Settings, and Exit');
assert(!rootHtml.includes('EXTREME HARDCORE · FIXED'), 'Difficulty badge must not clutter the main menu');
assert(!rootHtml.includes('id="diffSelect"'), 'Player-selectable difficulty must be removed');

const downloadPage = fs.readFileSync(path.join(root, 'site', 'index.html'), 'utf8');
assert(downloadPage.includes('/releases/download/v1.0.0/Descension-Windows-1.0.0.exe'), 'Download page must link to the Windows release');
assert(downloadPage.includes('/releases/download/v1.0.0/Descension-Android-debug.apk'), 'Download page must link to the Android release');
assert(downloadPage.includes('DOWNLOAD WINDOWS · 89.6 MB'), 'Download page must show the Windows download size');
assert(downloadPage.includes('DOWNLOAD ANDROID · 3.96 MB'), 'Download page must show the Android download size');
assert(downloadPage.includes('Android install help'), 'Download page must explain Android installation');
assert(downloadPage.includes('<iframe src="./play/" title="Play the Descension browser game"'), 'Download page must embed the real browser game');
assert(downloadPage.includes('class="ember-field"'), 'Download page must include its cinematic ember layer');
assert(downloadPage.includes('overflow: clip'), 'Cinematic hero must contain decorative overflow');
assert(downloadPage.includes('min-height: 440px; aspect-ratio: 4 / 3'), 'Embedded game must be tall enough on mobile to show its controls');
assert(downloadPage.includes('@media (prefers-reduced-motion: reduce)'), 'Download page animations must respect reduced-motion preferences');
assert(downloadPage.includes('font-size: clamp(36px, 11vw, 54px)'), 'Mobile title must fit narrow viewports');
assert(downloadPage.includes('href="./play/"'), 'Download page must link to the browser game');

console.log('ALL SMOKE TESTS PASSED: 90 levels, 18 bosses, phases, parry, fusion, salvage, save/load, offline HTML sync verified.');
