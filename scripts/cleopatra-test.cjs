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

// Cleopatra: Lust 5 guardian. Checks every move, the parry/dodge rules, snare catch + slam, difficulty-scaled combo, and the seduction mash / instant kill.
vm.runInContext(`
  const keyAtk = SET.keys.atk || DEF_KEYS.atk;
  const fresh = () => { diff = 'normal'; load(15, 1, 0); const c = en.find(e => e.boss); p.hp = p.mhp = 200; p.inv = 0; p.x = 200; p.y = G; c.x = 290; c.f = -1; c.rec = 999; c.cmb = []; c.mv = 0; c.stagger = 0; c.sedCd = 1e6; pj = []; st = 'play'; p.grab = null; return c; };

  let c = fresh();
  if (c.bi !== 2 || !c.cle) throw new Error('Lust 5 is not the bespoke Cleopatra (bi=' + c.bi + ')');
  if (!(c.mh > 0) || !isFinite(c.mh)) throw new Error('Cleopatra max HP corrupted');

  for (const mhp of [1001, 1000, 777, 5]) {
    c = fresh(); c.mh = mhp; c.hp = mhp; p.hp = p.mhp = 1e6;
    let guard = 0;
    while (!c.dead && c.hp > 0 && guard++ < 600) { c.stagger = 0; hit(c, guard % 7 === 0 ? 900 : 1, 0); for (let k = 0; k < 3; k++) { st = 'play'; step(); } }
    if (!(c.hp <= 0 || c.dead)) throw new Error('Cleopatra is unkillable at max HP ' + mhp);
  }
  console.log('Cleopatra killable -> ok');

  // ---- Attack 1: whip crack. Hurts at mid range; parry negates and staggers her; a roll or distance dodges it ----
  const crack = (setup, reach = 104) => { c = fresh(); p.hp = 200; p.inv = 0; setup(); c.mv = 'whiplash'; c.cmb = ['x']; cleCrack(c, reach, 0.9, 0, -0.4, 0.3); return p.hp; };
  if (!(crack(() => { p.x = 200; c.x = 290; c.f = -1; }) < 200)) throw new Error('whip crack at 90 px must hurt (mid range)');
  if (!(crack(() => { p.x = 150; c.x = 290; c.f = -1; }) === 200)) throw new Error('whip crack must not reach 140 px');
  if (crack(() => { p.x = 200; p.parry = 8; c.x = 290; c.f = -1; }) !== 200) throw new Error('parry must negate the whip crack');
  if (!(c.stagger > 0)) throw new Error('parrying the crack should stagger her');
  if (crack(() => { p.x = 200; p.inv = 10; c.x = 290; c.f = -1; }) !== 200) throw new Error('a roll (i-frames) must dodge the crack');

  // ---- Attack 2: snare. Catch -> reel -> lift -> slam; parry / roll / jump dodge the lash ----
  const snareStart = (setup) => { c = fresh(); p.hp = 200; setup(); c.mv = 'snare'; c.mi = 0; c.mt = 0; c.cmb = ['x']; c.mi = 1; cleSnare(c); return c; };
  snareStart(() => { p.x = 200; c.x = 290; c.f = -1; });
  if (!(p.grab && p.grab.snare)) throw new Error('a grounded Dante in range must be caught by the snare');
  let slammed = 0, startHp = p.hp, minY = G;
  for (let f = 0; f < 120 && c.mv === 'snare'; f++) { st = 'play'; step(); if (p.grab) minY = Math.min(minY, p.y); }
  if (minY > G - 20) throw new Error('the snare must haul Dante off the ground (minY=' + minY + ')');
  if (p.grab) throw new Error('Dante still held after the slam');
  if (!(startHp - p.hp >= 20 * 1.2)) throw new Error('the slam must hurt hard: ' + (startHp - p.hp));
  snareStart(() => { p.x = 200; p.parry = 8; c.x = 290; c.f = -1; });
  if (p.grab) throw new Error('parry must stop the snare catch');
  if (!(c.stagger > 0)) throw new Error('parrying the snare should stagger her');
  snareStart(() => { p.x = 200; p.inv = 10; c.x = 290; c.f = -1; });
  if (p.grab) throw new Error('rolling (i-frames) must dodge the snare');
  if (c.mi !== 5) throw new Error('a missed snare must skip to recovery');
  snareStart(() => { p.x = 200; p.y = G - 60; c.x = 290; c.f = -1; });
  if (p.grab) throw new Error('jumping must dodge the snare');
  snareStart(() => { p.x = 120; c.x = 290; c.f = -1; });
  if (p.grab) throw new Error('the snare must not reach 170 px');
  // staggering her frees Dante
  snareStart(() => { p.x = 200; c.x = 290; c.f = -1; }); for (let f = 0; f < 10; f++) { st = 'play'; step(); }
  c.stagger = 40; st = 'play'; step();
  if (p.grab) throw new Error('a stagger must free Dante from the snare');

  // ---- Attack 3: four lashes, parry cannot stop them, speed scales with difficulty ----
  c = fresh(); p.hp = 200; p.x = 220; c.x = 290; c.f = -1; p.parry = 8; c.mv = 'whipcombo'; c.cmb = ['x'];
  cleCrack(c, 94, 0.5, 1, -0.3, 0.2); if (p.hp >= 200) throw new Error('combo lashes must ignore the parry window');
  const comboLen = d => { diff = d; c = fresh(); diff = d; c.mv = 'whipcombo'; c.mi = 0; c.mt = 0; c.cmb = ['x']; c.rec = 0; c.asp = 1; let n = 0, hits = 0; const mh = CLE_M.whipcombo; for (; n < 400 && c.mv; n++) { p.hp = 200; p.inv = 0; p.x = c.x + c.f * 70; st = 'play'; step(); if (p.hp < 200) hits++; } return { n, hits }; };
  const L = {}; for (const d of ['easy', 'normal', 'hard', 'extreme']) L[d] = comboLen(d); diff = 'normal';
  if (!(L.easy.n > L.normal.n && L.normal.n > L.hard.n && L.hard.n > L.extreme.n)) throw new Error('combo must get faster with difficulty: ' + JSON.stringify(L));
  if (L.normal.hits < 3) throw new Error('combo should land at least 3 hits on a stationary Dante: ' + JSON.stringify(L.normal));
  globalThis.__cleL = L;
  // a roll through the combo dodges it
  c = fresh(); p.hp = 200; p.inv = 14; p.x = 220; c.x = 290; c.f = -1; cleCrack(c, 94, 0.5, 1, 0, 0); if (p.hp < 200) throw new Error('i-frames must dodge combo lashes');

  // ---- Seduce: charm in range, mash to resist, otherwise instant death ----
  const charm = (dist) => { c = fresh(); p.hp = 200; p.x = 200; c.x = 200 + dist; c.f = -1; c.stagger = 0; c.mv = 'seduce'; c.mi = 1; c.mt = 0; c.cmb = ['x']; cleCharm(c); return !!p.grab; };
  if (!charm(150)) throw new Error('seduce must charm Dante within range');
  if (!p.grab.sed) throw new Error('the charm must be a seduction grab');
  if (charm(400)) throw new Error('seduce must not reach across the whole arena');
  const runCharm = taps => {
    charm(150); const f0 = 0; let f = 0;
    for (; f < 400 && p.grab; f++) { if (taps && f % 6 === 0) P[keyAtk] = 1; st = 'play'; step(); }
    return { frames: f, hp: p.hp, held: !!p.grab, st, stagger: c.stagger, mv: c.mv };
  };
  const esc = runCharm(true);
  if (esc.held || esc.hp <= 0 || esc.st === 'dead') throw new Error('mashing must resist the seduction: ' + JSON.stringify(esc));
  if (esc.stagger > 0) throw new Error('resisting is not a parry, so it must not stagger her');
  const dead = runCharm(false);
  if (dead.hp !== 0 || dead.st !== 'dead') throw new Error('failing to resist must kill instantly: ' + JSON.stringify(dead));
  if (dead.frames < 150) throw new Error('seduction kill came too fast: ' + dead.frames);
  // difficulty grabEase makes resisting easier on easy
  const mashFrames = d => { diff = d; charm(150); let f = 0; for (; f < 400 && p.grab; f++) { if (f % 7 === 0) P[keyAtk] = 1; st = 'play'; step(); } diff = 'normal'; return { f, alive: p.hp > 0 }; };
  if (!mashFrames('easy').alive) throw new Error('easy difficulty should let a steady masher resist');
  // staggering her mid-dance cancels it before the charm lands
  c = fresh(); c.rec = 0; c.cmb = ['seduce']; c.sedCd = 0; p.x = 160; c.x = 300;
  for (let f = 0; f < 60 && c.mv !== 'seduce'; f++) { p.inv = 0; st = 'play'; step(); }
  if (c.mv !== 'seduce') throw new Error('Cleopatra never started the dance');
  c.stagger = 40; st = 'play'; step(); if (c.mv || p.grab) throw new Error('a stagger must cancel the dance');

  // ---- Simulation: every move is used, nothing NaN, ends sane ----
  function simulate(label, frames) {
    c = fresh(); c.rec = 20; c.sedCd = 300; c.cmb = [];
    const seen = new Set(); let dmg = 0, charms = 0, snares = 0;
    for (let f = 0; f < frames; f++) {
      if (st === 'dead') st = 'play';
      p.hp = p.mhp = 1e6; if (!p.grab) p.inv = 0; st = 'play';
      if (!p.grab) p.x = Math.max(40, Math.min(LW - 40, c.x + Math.sin(f / 240) * 130 + (f % 900 < 450 ? -30 : 30)));
      if (p.grab && p.grab.sed && f % 6 === 0) P[keyAtk] = 1;
      if (f % 650 >= 600 && c.mv && c.mv !== 'snare' && !(c.stagger > 0) && !hitstop) { c.stagger = 60; c.hurtT = 8; }
      const before = p.hp; step();
      if (c.mv) seen.add(c.mv);
      if (p.grab && p.grab.sed) charms++; if (p.grab && p.grab.snare) snares++;
      if (p.hp < before) dmg += before - p.hp;
      if (!Number.isFinite(c.x) || c.x < 0 || c.x > LW) throw new Error(label + ': bad Cleopatra position ' + c.x);
      if (!(c.mh > 0)) throw new Error(label + ': max HP corrupted');
      if (c.stagger > 0 && c.mv) throw new Error(label + ': move active while staggered');
      if (f % 15 === 0) draw();
      for (const o of pj) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(label + ': projectile NaN');
      if (c.dead) throw new Error(label + ': boss died unexpectedly');
    }
    return { moves: [...seen].sort().join(','), seen, dmg: Math.round(dmg), charms, snares };
  }
  const rA = simulate('Cleopatra', 16000);
  for (const m of ['whiplash', 'snare', 'whipcombo', 'seduce']) if (!rA.seen.has(m)) throw new Error('Cleopatra never used ' + m);
  if (rA.dmg <= 0) throw new Error('Cleopatra never damaged Dante');
  if (rA.snares <= 0) throw new Error('the snare never caught Dante in simulation');
  c = fresh(); c.hp = c.mh * 0.3; const rB = simulate('Cleopatra enraged', 12000);
  globalThis.__cleResults = { normal: { moves: rA.moves, dmg: rA.dmg, charmFrames: rA.charms, snareFrames: rA.snares }, comboFrames: globalThis.__cleL, enraged: { moves: rB.moves } };
`, ctx);
const cres = vm.runInContext('__cleResults', ctx);
for (const k of Object.keys(cres)) console.log('Cleopatra', k, '->', JSON.stringify(cres[k]));

vm.runInContext(`
  for (const k of Object.keys(CL_P)) { const n = CL_P[k].length; for (let i = 0; i < n; i++) { const s = mkCle(k, i); if (!s || !s.cv) throw new Error('mkCle ' + k + ' ' + i); } }
  for (const [nm, m] of Object.entries(CLE_M)) {
    const poses = m.sq ? m.sq.map(q => q[0]) : [m.p];
    for (const q of poses) if (!CL_P[q]) throw new Error(nm + ' uses unknown pose ' + q);
    if (!m.sq && CL_P[m.p].length !== m.fr.length) throw new Error(nm + ': ' + m.fr.length + ' timings for ' + CL_P[m.p].length + ' frames');
  }
  for (const c of [...CLE_C, ...CLE_CR].flat()) if (!CLE_M[c]) throw new Error('combo uses unknown move ' + c);
`, ctx);
console.log('CLEOPATRA TESTS PASSED');
