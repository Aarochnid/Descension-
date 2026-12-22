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
    fill() {}, stroke() {}, fillText() {}, drawImage() {}, rect() {}, clip() {},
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
const files = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'minos.js', 'cerberus.js', 'plutus.js', 'furies.js', 'geryon.js', 'malacoda.js', 'antaeus.js', 'lucifer.js', 'npart.js', 'dante.js', 'npcs.js', 'relic.js', 'lore.js', 'loot.js', 'violence.js', 'loadout.js', 'pilgrim.js', 'terrain.js', 'render.js', 'ui.js'];
for (const f of files) {
  vm.runInContext(readSrc(f), ctx, { filename: f });
}



vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  diff = 'normal'; mode = 'descent'; load(1, 1, 0); st = 'play'; loreReload();
  ok(LORE.length > 30, 'lore entries loaded');
  ok(LORE.filter(loreHas).length === 2, 'only the premise and motive start unlocked');
  ok(!/Book of Life/.test(PRO.join(' ')) && /executioner/.test(PRO.join(' ')), 'the prologue summarises the new lore');
  ok(/lore unlocks in the Lore menu/.test(PRO.join(' ')), 'prologue points at the Lore menu');
  const html0 = loreHTML(); ok(/Defeat Homer/.test(html0) && !/blind poet/.test(html0), 'locked entries hide their text');
  kill(Object.assign(sp('brute', 300, 0, 0), { boss: 1, bi: 0 }));
  ok(loreHas(LORE.find(e => e.id === 'b0')) && /blind poet/.test(loreHTML()), 'Homer lore unlocks when he is defeated');
  ok(!loreHas(LORE.find(e => e.id === 'b17')), 'other bosses stay locked');
  const argSpoiler = LORE.find(e => e.id === 'b8').p.join(' '); ok(!/body under the bandages/.test(argSpoiler), 'the Unknown Inhabitant entry does not spoil Argenti');
  kill(Object.assign(sp('brute', 300, 0, 0), { boss: 1, bi: 9 })); ok(loreHas(LORE.find(e => e.id === 'rivalry')) && loreHas(LORE.find(e => e.id === 'motive2')), 'Argenti unlocks the rivalry');
  kill(Object.assign(sp('brute', 300, 0, 0), { boss: 1, bi: 17 })); ok(['ending', 'lake'].every(i => loreHas(LORE.find(e => e.id === i))), 'Lucifer unlocks the ending lore');
  const sc = sp('imp', 300, 0, 0); sc.t = 'succubus'; kill(sc); ok(loreHas(LORE.find(e => e.id === 'l_succubus')), 'lesser foes unlock on first kill');
  loreReload(); ok(loreHas(LORE.find(e => e.id === 'b0')), 'unlocks persist');
  console.log('LORE TESTS PASSED');
}`, ctx);
