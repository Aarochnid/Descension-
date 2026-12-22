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
const files = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'minos.js', 'cerberus.js', 'plutus.js', 'furies.js', 'geryon.js', 'malacoda.js', 'antaeus.js', 'lucifer.js', 'npart.js', 'dante.js', 'npcs.js', 'relic.js', 'lore.js', 'loot.js', 'violence.js', 'loadout.js', 'pilgrim.js', 'terrain.js', 'render.js', 'ui.js'];
for (const f of files) {
  vm.runInContext(readSrc(f), ctx, { filename: f });
}
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Midas simulation: both forms use all their moves; punches obey the parry rules; the grab can be escaped by mashing or crushes.
vm.runInContext(`
  const keyAtk = SET.keys.atk || DEF_KEYS.atk;
  const stepAll = () => { step(); };

  // ---- Midas must always be killable (odd/even max HP, huge hits, repeated hits) ----
  for (const mhp of [1001, 1000, 777, 5]) {
    load(40, 1, 0);
    const m = en.find(e => e.boss);
    m.mh = mhp; m.hp = mhp; p.hp = p.mhp = 1e6;
    let guard = 0;
    while (!m.dead && m.hp > 0 && guard++ < 400) {
      m.inv = 0; m.stagger = 0; hit(m, guard % 7 === 0 ? 900 : 1, 0);
      for (let k = 0; k < 3; k++) { st = 'play'; step(); }
    }
    if (!(m.hp <= 0 || m.dead)) throw new Error('Midas is unkillable at max HP ' + mhp + ' (hp=' + m.hp + ', mid=' + m.mid + ')');
    if (m.mid !== 2 && guard < 2) throw new Error('Midas skipped phase II');
  }
  console.log('Midas killable -> ok');

  // ---- Phase I ----
  load(40, 1, 0);
  let b = en.find(e => e.boss);
  if (b.bi !== 7 || b.mid !== 1) throw new Error('Greed 10 boss is not Midas phase I (bi=' + b.bi + ', mid=' + b.mid + ')');
  if (b.h <= 50 || b.h <= 42) throw new Error('Midas must be taller than Dante, h=' + b.h);
  if (!(b.mh > 0) || !isFinite(b.mh)) throw new Error('Midas max HP corrupted');

  function simulate(label, expectedMoves, frames, keepAlive) {
    const seen = new Set();
    let dmg = 0, grabbed = 0;
    for (let f = 0; f < frames; f++) {
      p.hp = p.mhp = 1e6; if (!p.grab) p.inv = 0; st = 'play';
      const t = f / 240;
      if (!p.grab) p.x = Math.max(40, Math.min(LW - 40, b.x + Math.sin(t) * 120 + (f % 900 < 450 ? -30 : 30)));
      if (f % 700 >= 650 && b.mv && !(b.stagger > 0) && !hitstop) { b.stagger = 60; b.hurtT = 8; }   // forced stagger (skip hit-stop freeze frames)
      const before = p.hp;
      step();
      if (b.mv) seen.add(b.mv);
      if (p.grab) grabbed++;
      if (p.hp < before) dmg += before - p.hp;
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || b.x < 0 || b.x > LW) throw new Error(label + ': bad boss position at frame ' + f);
      if (!(b.mh > 0) || !isFinite(b.hp / b.mh)) throw new Error(label + ': max HP corrupted (mh=' + b.mh + ')');
      if (b.stagger > 0 && b.mv) throw new Error(label + ': move still active while staggered');
      if (b.stagger > 0 && p.grab) throw new Error(label + ': player still held while Midas staggered');
      if (f % 15 === 0) draw();
      if (keepAlive(b)) b.hp = b.mh * keepAlive(b);
      for (const o of pj) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(label + ': projectile NaN');
      if (b.dead) throw new Error(label + ': boss died unexpectedly');
    }
    const missing = expectedMoves.filter(m => !seen.has(m));
    if (missing.length) throw new Error(label + ': moves never used: ' + missing.join(', '));
    if (dmg <= 0) throw new Error(label + ': never damaged Dante');
    return { moves: [...seen].sort().join(','), dmg: Math.round(dmg), grabbedFrames: grabbed };
  }

  const r1 = simulate('Midas I', ['goldthrow', 'punch4', 'slam'], 9000, bb => bb.hp < bb.mh * 0.55 ? 0.9 : 0);
  if (b.mid !== 1 || b.form !== 1) throw new Error('Midas changed form before half health');

  // ---- Punch parry rules (phase I: only punch 1 parries) ----
  load(40, 1, 0); b = en.find(e => e.boss);
  const setup = () => { p.hp = p.mhp = 100; p.inv = 0; p.x = 200; p.y = G; b.x = 170; b.f = 1; b.stagger = 0; b.mv = 'punch4'; b.mi = 1; b.mhit = 0; b.cmb = ['x']; p.grab = null; };
  setup(); p.parry = 8;
  MID_M.punch4.ev[1](b);
  if (p.hp !== 100) throw new Error('Parried first punch still hurt Dante');
  if (b.mv) throw new Error('Parrying the first punch did not interrupt the flurry');
  if (!(b.stagger > 0)) throw new Error('Parried punch did not leave Midas staggered');
  setup(); p.parry = 8;
  MID_M.punch4.ev[2](b);
  if (p.hp >= 100) throw new Error('Second punch must ignore the parry window');
  if (!b.mv) throw new Error('A non-parryable punch should not interrupt the flurry');
  if (p.inv > 5) throw new Error('Punch i-frames too long, later punches would never land: ' + p.inv);

  // ---- Gold chunk can be parried and reflected ----
  load(40, 1, 0); b = en.find(e => e.boss);
  p.x = 160; b.x = 300; b.f = -1; pj = [];
  midChunk(b, 0.8, 3.4, 0, G - 46);
  const chunk = pj[0];
  if (chunk.pk !== 'goldchunk') throw new Error('Gold throw did not create a goldchunk projectile');
  let reflected = false;
  for (let f = 0; f < 200 && !reflected; f++) {
    p.hp = p.mhp = 100; p.inv = 0; st = 'play';
    if (Math.abs(chunk.x - p.x) < 40) p.parry = 6;
    step();
    if (chunk.ref) reflected = true;
  }
  if (!reflected) throw new Error('Gold chunk could not be parried');

  // ---- Phase II ----
  load(40, 1, 0); b = en.find(e => e.boss);
  b.hp = b.mh * 0.49; step();
  if (b.mid !== 2 || b.form !== 2) throw new Error('Midas did not enter phase II at half health (mid=' + b.mid + ')');
  if (b.h <= 60) throw new Error('Phase II Midas should be tall, h=' + b.h);
  const mhBefore = b.mh;
  const r2 = simulate('Midas II', ['goldvolley', 'punch6', 'slam6', 'grab'], 14000, bb => bb.hp < bb.mh * 0.2 ? 0.45 : 0);
  if (b.mh !== mhBefore) throw new Error('Phase II changed max HP');
  if (r2.grabbedFrames <= 0) throw new Error('Midas never grabbed Dante');

  // phase II punches: first two parry, third does not
  load(40, 1, 0); b = en.find(e => e.boss); b.hp = b.mh * 0.49; step();
  const setup2 = () => { p.hp = p.mhp = 100; p.inv = 0; p.x = 200; p.y = G; b.x = 170; b.f = 1; b.stagger = 0; b.mv = 'punch6'; b.mi = 1; b.cmb = ['x']; p.grab = null; };
  setup2(); p.parry = 8; MID_M.punch6.ev[2](b);
  if (p.hp !== 100 || b.mv) throw new Error('Second phase II punch should be parryable and interrupt');
  setup2(); p.parry = 8; MID_M.punch6.ev[3](b);
  if (p.hp >= 100) throw new Error('Third phase II punch must ignore parry');

  // ---- Grab escape: mashing frees Dante, doing nothing gets him crushed ----
  function runGrab(taps) {
    load(40, 1, 0); b = en.find(e => e.boss); b.hp = b.mh * 0.49; step();
    b.stagger = 0; b.x = 200; b.f = 1; b.rec = 0; b.cmb = []; p.hp = p.mhp = 100; p.inv = 0; p.x = 230; p.y = G; b.mv = 'grab'; b.mi = 1; b.mt = 0;
    midGrab(b); b.mi = 2; b.mt = 0;
    if (!p.grab) throw new Error('midGrab failed to seize Dante');
    const hpStart = p.hp; let f = 0;
    for (; f < 400 && p.grab; f++) {
      if (taps && f % 6 === 0) P[keyAtk] = 1;
      st = 'play'; step();
      if (p.grab && b.mv !== 'grab') throw new Error('Midas lost his grab move while holding');
    }
    return { frames: f, hp: p.hp - hpStart, stagger: b.stagger, held: !!p.grab, mv: b.mv };
  }
  const esc = runGrab(true);
  if (esc.held || esc.hp < -20) throw new Error('Mashing did not free Dante cleanly: ' + JSON.stringify(esc));
  if (esc.stagger > 0) throw new Error('Escaping the grab is not a parry, so it must not stagger Midas');
  const crush = runGrab(false);
  if (crush.held || crush.hp > -100 || p.hp !== 0 || st !== 'dead' || !goldStat) throw new Error('Failing to resist must turn Dante to gold and kill him at once: ' + JSON.stringify(crush) + ' hp ' + p.hp + ' st ' + st);
  draw();
  if (crush.frames < 150) throw new Error('Crush came too fast: ' + crush.frames);

  globalThis.__midResults = { 'Phase I': r1, 'Phase II': r2, escape: esc, crush };
`, ctx);
const res = vm.runInContext('__midResults', ctx);
for (const k of Object.keys(res)) console.log('Midas', k, '->', JSON.stringify(res[k]));

// Every pose frame of both forms must build.
vm.runInContext(`
  for (const ph of [1, 2]) for (const k of Object.keys(MD_P[ph])) {
    const n = MD_P[ph][k].length;
    for (let i = 0; i < n; i++) { const s = mkMid(ph, k, i); if (!s || !s.cv) throw new Error('mkMid ' + ph + ' ' + k + ' ' + i); }
  }
  for (const m of Object.values(MID_M)) {
    const poses = m.sq ? m.sq.map(q => q[0]) : [m.p];
    for (const q of poses) if (!MD_P[1][q] && !MD_P[2][q]) throw new Error('unknown pose ' + q);
  }
  for (const c of MID_C.slice(1).flat(2)) if (!MID_M[c]) throw new Error('combo uses unknown move ' + c);
`, ctx);
console.log('MIDAS TESTS PASSED');
