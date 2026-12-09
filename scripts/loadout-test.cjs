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

// Loadout: two skill slots with cooldowns, Ward, stat scrolls, skill offer after trial 5, save/load.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; paused = 0; if (fn) fn(i); step(); } };
  const fresh = () => { diff = 'normal'; kitReset(); load(1, 1, 0); en = []; pj = []; dr = []; p.hp = p.mhp = 999; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.cd = 0; st = 'play'; paused = 0; };
  const foe = (t, x) => { sp(t, x, 0, 0); const e = en[en.length - 1]; e.hp = e.mh = 999; e.cd = 9999; return e; };

  for (const id of Object.keys(SK)) {
    fresh(); kit.k = [id, null]; const e = foe('imp', 240);
    if (!useSkill(0)) throw new Error(id + ' must fire');
    if (!(kit.cd[0] > 0)) throw new Error(id + ' must start its cooldown');
    if (useSkill(0)) throw new Error(id + ' must not fire again during cooldown');
    if (id !== 'ward') { run(240); if (!(e.hp < 999)) throw new Error(id + ' must damage the foe (hp ' + e.hp + ')'); }
  }
  console.log('Six skills fire, hurt foes and respect cooldowns -> ok');

  fresh(); kit.k = [null, 'chains']; const ce = foe('brute', 330); useSkill(1); run(30);
  if (!(Math.abs(ce.x - p.x) < 40)) throw new Error('chains must drag the foe in (dist ' + Math.abs(ce.x - p.x) + ')');
  console.log('Chains of Dis drags the foe -> ok');

  fresh(); kit.k = ['ward', null]; useSkill(0); p.inv = 0; const hp0 = p.hp;
  hurt(20, 1); p.inv = 0; hurt(20, 1); p.inv = 0;
  if (p.ward !== 0) throw new Error('both ward charges must be spent (' + p.ward + ')');
  if (p.hp !== hp0) throw new Error('ward must block two hits');
  hurt(20, 1); if (!(p.hp < hp0)) throw new Error('third hit must land');
  console.log('Ward of Faith blocks 2 hits -> ok');

  fresh(); kit.sc.wrath = 0; let e = foe('imp', 222); hit(e, 10, false); const plain = 999 - e.hp;
  fresh(); kit.sc.wrath = 5; e = foe('imp', 222); hit(e, 10, false); const strong = 999 - e.hp;
  if (!(strong > plain)) throw new Error('wrath must raise weapon damage (' + plain + ' -> ' + strong + ')');
  fresh(); kit.sc.wrath = 5; e = foe('imp', 222); kitStrike(e, 10); if (999 - e.hp !== plain) throw new Error('wrath must not raise skill damage');
  console.log('Scroll of Wrath: weapon ' + plain + ' -> ' + strong + ', skills unchanged -> ok');

  fresh(); kit.sc.cunning = 9; kit.k = ['quake', null]; useSkill(0);
  if (kit.cd[0] !== Math.round(SK.quake.cd * 0.6)) throw new Error('cunning cooldown cut must cap at 40% (' + kit.cd[0] + ')');
  fresh(); const mh = p.mhp; applyScroll('faith'); if (p.mhp !== mh + 15) throw new Error('faith must add 15 max HP');
  load(1, 1, 0); if (p.mhp !== 100 + META.vit * 15 + 15) throw new Error('faith must persist into the next level');
  console.log('Cunning cap and Faith -> ok');

  diff = 'normal'; kitReset(); load(3, 1, 0);
  if (!dr.some(d => d.sc)) throw new Error('trial 3 must hold a scroll');
  kit.got.push(3); load(3, 1, 0); if (dr.some(d => d.sc)) throw new Error('a taken scroll must not come back');
  load(4, 1, 0); if (dr.some(d => d.sc)) throw new Error('trial 4 has no scroll');
  load(5, 1, 0); if (dr.some(d => d.sc)) throw new Error('boss trials have no scroll');
  console.log('Scrolls on trials 3 and 8 only, once per save -> ok');

  kitReset(); kit.k = ['frost', 'phantom']; kit.sc.cunning = 2; sav(); kit = kitNew(); kitLoad();
  if (kit.k[0] !== 'frost' || kit.k[1] !== 'phantom' || kit.sc.cunning !== 2) throw new Error('kit must save and load');
  console.log('Save/load -> ok');

  openSkillModal(6); if (modalMode !== 'skill') throw new Error('skill offer modal must open'); closeModal();
  console.log('LOADOUT TESTS PASSED');
}`, ctx);
