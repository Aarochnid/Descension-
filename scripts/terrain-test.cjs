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
    moveTo() {}, lineTo() {}, rect() {}, clip() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {},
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
const files = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'minos.js', 'cerberus.js', 'plutus.js', 'furies.js', 'violence.js', 'loadout.js', 'pilgrim.js', 'terrain.js', 'render.js', 'ui.js'];
for (const f of files) {
  vm.runInContext(readSrc(f), ctx, { filename: f });
}

// Terrain: one-way ledges, drop-through, relic caches, enemies hopping up (src/terrain.js)
vm.runInContext(`{
  const hold = (a, on) => { for (const c of actCodes(a)) { if (on) K[c] = 1; else delete K[c]; } };
  const tap = a => { for (const c of actCodes(a)) P[c] = 1; };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; paused = 0; if (fn) fn(i); step(); } };
  diff = 'normal'; mode = 'descent'; kitReset();
  load(12, 1, 0);
  if (!ledges.length) throw new Error('a normal trial has ledges');
  if (!ledges.every(L => L.y === G - LEDGE_LOW || L.y === G - LEDGE_HIGH)) throw new Error('ledge heights');
  load(15, 1, 0); if (ledges.length) throw new Error('boss arenas have no ledges');
  load(1, 1, 0); if (ledges.length) throw new Error('trial 1 stays flat');
  console.log('Generation -> ok');

  load(12, 1, 0); en = []; portals = []; qm = 0; p.hp = p.mhp = 9999; p.inv = 0;
  const L = { x: 200, w: 100, y: G - LEDGE_LOW }; ledges = [L];
  // jump up through it from below and land on top
  p.x = 250; p.y = G; p.vy = 0; p.onL = null;
  hitstop = 0; hold('jump', 1); tap('jump'); run(1); for (const k in P) delete P[k]; run(20); hold('jump', 0);
  run(30);
  if (p.onL !== L || p.y !== L.y) throw new Error('jumping up lands on the ledge (y ' + p.y + ', ledge ' + L.y + ')');
  run(20); if (p.onL !== L || p.y !== L.y) throw new Error('Dante stands on the ledge');
  // walk off the edge
  hold('right', 1); run(60); hold('right', 0); run(30);
  if (p.onL || p.y !== G) throw new Error('walking off the edge falls to the floor (y ' + p.y + ')');
  // drop through with down + jump
  p.x = 250; p.y = L.y; p.vy = 0; p.onL = L; run(2);
  hold('down', 1); tap('jump'); run(1); for (const k in P) delete P[k]; run(30); hold('down', 0);
  if (p.onL || p.y !== G) throw new Error('down + jump drops through (y ' + p.y + ')');
  console.log('Land from above, walk off, drop through -> ok');

  // relic cache on a high ledge
  const H = { x: 400, w: 90, y: G - LEDGE_HIGH, loot: { g: 10, heal: 5, taken: 0 } }; ledges = [L, H];
  const gd = p.gd; p.x = 445; p.y = H.y - 20; p.vy = 0; run(10);
  if (!H.loot.taken || p.gd <= gd) throw new Error('standing on the cache takes it');
  console.log('Relic cache -> ok');

  // enemies: land on ledges and hop up after Dante
  load(12, 1, 0); en = []; portals = []; qm = 0; p.hp = p.mhp = 9999; ledges = [L];
  p.x = 250; p.y = L.y; p.vy = 0; p.onL = L;
  sp('imp', 270, 0); const imp = en[en.length - 1]; imp.cd = 0; en = [imp];
  let up = 0; run(240, () => { p.x = 250; p.y = L.y; p.vy = 0; p.onL = L; p.inv = 999; if (imp.y === L.y) up = 1; });
  if (!up) throw new Error('an imp hops up onto the ledge after Dante');
  console.log('Enemy hops up -> ok');
  // cursed door
  load(12, 1, 0); en = []; portals = []; qm = 0; cerPend = null; p.hp = p.mhp = 9999; ledges = []; run(3);
  if (!cdoor) throw new Error('a cursed door rises when the gate opens');
  p.x = cdoor.x; p.y = G; p.vy = 0; run(2); tap('use'); run(1); for (const k in P) delete P[k];
  for (let i = 0; i < 60 && lv === 12; i++) run(1);
  if (lv !== 13 || !curse) throw new Error('the cursed door leads to a cursed trial 13 (lv ' + lv + ', curse ' + curse + ')');
  if (!ledges.filter(L => L.y === G - LEDGE_HIGH).every(L => L.loot)) throw new Error('every high ledge holds a cache in a cursed trial');
  load(14, 1, 0); if (curse) throw new Error('the curse lasts one trial');
  en = []; portals = []; qm = 0; cerPend = null; run(3); if (cdoor) throw new Error('no cursed door before a boss trial');
  console.log('Cursed door -> ok');
  // sentries
  let perched = 0, shotDown = 0;
  for (let t = 0; t < 12 && !perched; t++) { load(22 + (t % 3), 1, 0); perched = en.filter(e => e.perch).length; }
  if (!perched) throw new Error('sentry imps perch on bare high ledges');
  const s0 = en.find(e => e.perch); en = [s0]; portals = []; qm = 0; p.x = s0.x + 120; p.y = G; p.inv = 999; p.hp = p.mhp = 9999;
  run(200, () => { p.x = s0.x + 120; for (const o of pj) if (o.vy > 0.3) shotDown = 1; });
  if (!shotDown || s0.y !== s0.perch.y) throw new Error('a sentry holds its ledge and fires down at Dante');
  console.log('Sentries -> ok');
  // timed door
  load(13, 1, 0); if (!tdoor || !(tdoor.t > 600)) throw new Error('normal trials start a timed door');
  en = []; portals = []; qm = 0; cerPend = null; ledges = []; cdoor = null; const g0 = p.gd; run(3); p.x = LW - 30; run(2);
  if (!(p.gd > g0) || !tdoor.done) throw new Error('a fast exit pays the timed door');
  load(14, 1, 0); tdoor.t = 0; en = []; portals = []; qm = 0; cerPend = null; const g1 = p.gd; run(3); p.x = LW - 30; run(2);
  if (p.gd !== g1) throw new Error('a closed timed door pays nothing');
  load(15, 1, 0); if (tdoor) throw new Error('no timed door in boss arenas');
  console.log('Timed door -> ok');
  console.log('TERRAIN TESTS PASSED');
}`, ctx);
