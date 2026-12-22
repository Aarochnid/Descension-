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

// Virgil: Limbo 10 guardian. Checks every move fires, the parry / roll / jump rules, healing, teleporting, and the blue Echo.
vm.runInContext(`
  const keyAtk = SET.keys.atk || DEF_KEYS.atk;
  const fresh = () => { load(10, 1, 0); const v = en.find(e => e.boss); p.hp = p.mhp = 200; p.inv = 0; p.x = 200; p.y = G; v.x = 330; v.f = -1; v.rec = 999; v.cmb = []; v.mv = 0; pj = []; st = 'play'; return v; };

  // ---- identity ----
  let v = fresh();
  if (v.bi !== 1 || !v.vir) throw new Error('Limbo 10 is not the bespoke Virgil (bi=' + v.bi + ', vir=' + v.vir + ')');
  if (!(v.mh > 0) || !isFinite(v.mh)) throw new Error('Virgil max HP corrupted');
  if (v.healCd <= 0) throw new Error('Virgil must not heal the instant the fight starts');

  // ---- killable at any max HP, even while healing / teleporting ----
  for (const mhp of [1001, 1000, 777, 5]) {
    v = fresh(); v.mh = mhp; v.hp = mhp; p.hp = p.mhp = 1e6;
    let guard = 0;
    while (!v.dead && v.hp > 0 && guard++ < 600) {
      v.ghost = 0; v.stagger = 0; hit(v, guard % 7 === 0 ? 900 : 1, 0);
      for (let k = 0; k < 3; k++) { st = 'play'; step(); }
    }
    if (!(v.hp <= 0 || v.dead)) throw new Error('Virgil is unkillable at max HP ' + mhp + ' (hp=' + v.hp + ')');
  }
  console.log('Virgil killable -> ok');

  // ---- Attack 1: five slowing bolts. Parry reflects; a hit slows Dante ----
  v = fresh(); v.rec = 0; virBolts(v);
  const bolts = pj.filter(o => o.pk === 'vbolt');
  if (bolts.length !== 5) throw new Error('hexbolt must fire 5 bolts, got ' + bolts.length);
  if (!bolts.every(o => o.chill)) throw new Error('every bolt must slow');
  v = fresh(); p.x = 160; v.x = 300; v.f = -1; pj = [];
  pj.push({ x: 175, y: G - 30, vx: -2.7, vy: 0, dm: 9, l: 200, rw: 8, pk: 'vbolt', chill: 1 });
  p.chill = 0; let hp0 = p.hp;
  for (let f = 0; f < 40 && !p.chill; f++) { p.inv = 0; st = 'play'; step(); }
  if (!(p.chill > 0)) throw new Error('a bolt that lands must slow Dante');
  if (!(p.hp < hp0)) throw new Error('a bolt that lands must hurt');
  v = fresh(); p.x = 160; pj = []; const pb = { x: 175, y: G - 30, vx: -2.7, vy: 0, dm: 9, l: 200, rw: 8, pk: 'vbolt', chill: 1 }; pj.push(pb);
  p.chill = 0; hp0 = p.hp; let refl = false;
  for (let f = 0; f < 40 && !refl; f++) { p.inv = 0; p.parry = 6; st = 'play'; step(); refl = !!pb.ref; }
  if (!refl) throw new Error('bolts must be parryable');
  if (p.chill > 0 || p.hp < hp0) throw new Error('a parried bolt must not slow or hurt');

  // ---- Attack 2: shockwave. Goes both ways, jump-only, unparryable, rolling does not help ----
  v = fresh(); v.x = 300; v.f = -1; pj = []; virShock(v);
  const waves = pj.filter(o => o.pk === 'vwave');
  if (waves.length !== 2 || Math.sign(waves[0].vx) === Math.sign(waves[1].vx)) throw new Error('shockwave must travel both ways');
  if (!waves.every(o => o.np && o.nr)) throw new Error('shockwave must be unparryable and ignore roll i-frames');
  const waveRun = (label, setup) => {
    v = fresh(); pj = []; p.x = 200; p.hp = p.mhp = 200; p.inv = 0; p.roll = 0; p.parry = 0;
    pj.push({ x: 150, y: G - 4, vx: 2.5, vy: 0, dm: 16, l: 190, rw: 9, pk: 'vwave', np: 1, nr: 1 });
    for (let f = 0; f < 60; f++) { setup(f); st = 'play'; step(); if (p.hp < 200) return 'hit'; }
    return 'safe';
  };
  if (waveRun('stand', () => { p.x = 200; }) !== 'hit') throw new Error('standing still must take the shockwave');
  if (waveRun('parry', () => { p.parry = 6; p.x = 200; }) !== 'hit') throw new Error('the shockwave must ignore the parry window');
  if (waveRun('roll', f => { p.x = 200; if (f > 25 && f < 38) { p.roll = 6; p.inv = 10; } }) !== 'hit') throw new Error('rolling must not dodge the shockwave');
  if (waveRun('jump', f => { p.x = 200; if (f >= 8) p.y = G - 40; else p.y = G; }) !== 'safe') throw new Error('jumping must dodge the shockwave');

  // ---- Attack 3: light from above on Dante, after a visible delay; moving away dodges ----
  v = fresh(); pj = []; p.x = 210; virSmite(v, 0);
  const sm = pj.find(o => o.pk === 'vsmite');
  if (!sm || !sm.col || !(sm.dl >= 30)) throw new Error('smite must be a delayed column strike');
  if (Math.abs(sm.x - p.x) > 1) throw new Error('smite must target Dante');
  let sres = (() => { for (let f = 0; f < 80; f++) { p.inv = 0; st = 'play'; step(); if (p.hp < 200) return 'hit'; } return 'safe'; })();
  if (sres !== 'hit') throw new Error('standing in the smite must hurt');
  v = fresh(); pj = []; p.x = 210; virSmite(v, 0); p.hp = 200;
  sres = (() => { for (let f = 0; f < 80; f++) { p.inv = 0; p.x = 300; st = 'play'; step(); if (p.hp < 200) return 'hit'; } return 'safe'; })();
  if (sres !== 'safe') throw new Error('moving out of the smite must dodge it');
  v = fresh(); pj = []; v.rg = 0; virSmite(v, 2); if (pj.length) throw new Error('a third strike is for the enraged phase only');
  v.rg = 1; virSmite(v, 2); if (pj.length !== 1) throw new Error('enraged Virgil must add a third strike');

  // ---- Casting: heals exactly 10% of max HP, and a stagger breaks the channel ----
  v = fresh(); v.mh = 400; v.hp = 100; virHeal(v);
  if (v.hp !== 140) throw new Error('heal must restore 10% of max HP, got ' + (v.hp - 100));
  v.hp = 395; virHeal(v); if (v.hp !== 400) throw new Error('heal must not exceed max HP');
  v = fresh(); v.mh = 400; v.hp = 100; v.rec = 0; v.cmb = ['heal']; v.healCd = 0;
  for (let f = 0; f < 400 && v.mv !== 'heal'; f++) { p.x = 100; p.inv = 0; st = 'play'; step(); }
  if (v.mv !== 'heal') throw new Error('Virgil never began a heal');
  v.stagger = 40; st = 'play'; step();
  if (v.mv) throw new Error('a stagger must break the heal channel');
  if (v.hp > 100) throw new Error('a broken heal must not restore HP');
  // a full uninterrupted channel heals
  v = fresh(); v.mh = 400; v.hp = 100; v.rec = 0; v.cmb = ['heal']; v.healCd = 0; p.x = 40;
  for (let f = 0; f < 600 && v.hp <= 100; f++) { p.inv = 0; st = 'play'; step(); }
  if (v.hp !== 140) throw new Error('an uninterrupted channel must heal 10% (hp=' + v.hp + ')');

  // ---- Teleport: untargetable while gone, lands 120+ px from Dante inside the arena, then returns ----
  v = fresh(); v.mh = v.hp = 500; v.rec = 0; v.cmb = ['tele']; p.x = 300; v.x = 320;
  const x0 = v.x; let sawGhost = false, hpGhost = 0, targetedGhost = false;
  for (let f = 0; f < 100; f++) {
    p.inv = 0; p.hp = 200; p.x = 300; st = 'play'; step();
    if (v.ghost) { sawGhost = true; const hb = v.hp; hit(v, 50, 0); if (v.hp !== hb) targetedGhost = true; }
    if (!v.mv && f > 5) break;
  }
  if (!sawGhost) throw new Error('teleport never made Virgil untargetable');
  if (targetedGhost) throw new Error('a vanished Virgil must not take damage');
  if (v.ghost || v.al !== 1) throw new Error('Virgil must be solid and opaque after teleporting (ghost=' + v.ghost + ', al=' + v.al + ')');
  if (Math.abs(v.x - x0) < 30) throw new Error('teleport did not move Virgil');
  if (v.x < 40 || v.x > LW - 40) throw new Error('teleport left the arena: ' + v.x);
  if (Math.abs(v.x - p.x) < 100) throw new Error('teleport must land away from Dante, dist=' + Math.abs(v.x - p.x));

  // ---- Full simulation: every move is used, nothing goes NaN, ghost only during teleports, stagger cancels everything ----
  function simulate(label, frames, keepAlive) {
    v = fresh(); v.rec = 20; v.healCd = 0;
    const seen = new Set(); let dmg = 0, heals = 0, ghostFrames = 0, lastHp = v.hp;
    for (let f = 0; f < frames; f++) {
      p.hp = p.mhp = 1e6; p.inv = 0; st = 'play';
      const t = f / 240;
      p.x = Math.max(40, Math.min(LW - 40, v.x + Math.sin(t) * 150 + (f % 900 < 450 ? -40 : 40)));
      if (f % 650 === 600 && v.mv) { v.stagger = 60; v.hurtT = 8; }
      const before = p.hp; step();
      if (v.mv) seen.add(v.mv);
      if (p.hp < before) dmg += before - p.hp;
      if (v.ghost) { ghostFrames++; if (v.mv !== 'tele') throw new Error(label + ': ghost outside a teleport'); }
      if (v.hp > lastHp + 1 && v.mv === 'heal') heals++;
      lastHp = v.hp;
      if (!Number.isFinite(v.x) || v.x < 0 || v.x > LW) throw new Error(label + ': bad Virgil position ' + v.x);
      if (!(v.mh > 0) || !isFinite(v.hp / v.mh)) throw new Error(label + ': max HP corrupted');
      if (v.stagger > 0 && v.mv) throw new Error(label + ': move still active while staggered');
      if (v.al < 0 || v.al > 1) throw new Error(label + ': bad opacity ' + v.al);
      if (f % 15 === 0) draw();
      for (const o of pj) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(label + ': projectile NaN');
      const ka = keepAlive(v); if (ka) v.hp = Math.min(v.hp, v.mh * ka);
      if (v.dead) throw new Error(label + ': boss died unexpectedly');
    }
    return { moves: [...seen].sort().join(','), seen, dmg: Math.round(dmg), ghostFrames };
  }
  const rA = simulate('Virgil', 16000, bb => bb.hp < bb.mh * 0.7 ? 0 : 0);
  for (const m of ['hexbolt', 'staffslam', 'smite', 'tele']) if (!rA.seen.has(m)) throw new Error('Virgil never used ' + m);
  if (rA.dmg <= 0) throw new Error('Virgil never damaged Dante');
  const rB = (() => { v = fresh(); v.hp = v.mh * 0.5; return simulate('Virgil wounded', 16000, bb => 0.6); })();
  if (!rB.seen.has('heal')) throw new Error('wounded Virgil never healed');
  const rC = (() => { v = fresh(); v.hp = v.mh * 0.3; return simulate('Virgil enraged', 12000, bb => 0.35); })();
  globalThis.__virResults = { normal: { moves: rA.moves, dmg: rA.dmg, ghostFrames: rA.ghostFrames }, wounded: { moves: rB.moves }, enraged: { moves: rC.moves, dmg: rC.dmg } };

  // ---- Heal cadence: never twice within its cooldown ----
  v = fresh(); v.mh = 1000; v.hp = 300; v.rec = 0; v.healCd = 0; p.x = 40; let healsSeen = 0, lastHealHp = v.hp;
  for (let f = 0; f < 1200; f++) { p.inv = 0; p.hp = p.mhp = 1e6; st = 'play'; const h0 = v.hp; step(); if (v.hp - h0 === 100) healsSeen++; v.hp = Math.min(v.hp, 300 + healsSeen * 100); }
  if (healsSeen > 2) throw new Error('Virgil heals far too often: ' + healsSeen + ' in 20s');

  // ---- Virgil no longer appears randomly ----
  va = 1; vp = []; vp[1] = [3]; load(13, 1, 0);
  if (vg) throw new Error('Virgil must no longer appear randomly in later circles');
  for (let f = 0; f < 30; f++) { st = 'play'; step(); draw(); }
  console.log('No random Virgil -> ok');
`, ctx);
const vres = vm.runInContext('__virResults', ctx);
for (const k of Object.keys(vres)) console.log('Virgil', k, '->', JSON.stringify(vres[k]));

// Every pose frame of both variants must build; every move points at real poses; combos only use real moves.
vm.runInContext(`
  for (const vr of [0, 1]) for (const k of Object.keys(VR_P)) {
    const n = VR_P[k].length;
    for (let i = 0; i < n; i++) { const s = mkVir(vr, k, i); if (!s || !s.cv) throw new Error('mkVir ' + vr + ' ' + k + ' ' + i); }
  }
  for (const [nm, m] of Object.entries(VIR_M)) {
    if (!VR_P[m.p]) throw new Error(nm + ' uses unknown pose ' + m.p);
    if (VR_P[m.p].length !== m.fr.length) throw new Error(nm + ': ' + m.fr.length + ' timing entries for ' + VR_P[m.p].length + ' pose frames');
  }
  for (const c of [...VIR_C, ...VIR_CR].flat()) if (!VIR_M[c]) throw new Error('combo uses unknown move ' + c);
`, ctx);
console.log('VIRGIL TESTS PASSED');
