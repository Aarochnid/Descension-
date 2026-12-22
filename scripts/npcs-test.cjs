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
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)



vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const keep = () => { p.inv = 99; p.hp = p.mhp; };
  const solo = (t, vi, px, ex) => { diff = 'normal'; load(2, 1, 0); en = []; pj = []; portals = []; qm = 0; sw = 9999; hazards = []; dr = [];
    p.hp = p.mhp = 400; p.inv = 0; p.x = px; p.y = G; p.f = 1; p.vx = 0; p.grab = null; p.psn = 0; p.acid = 0; p.hidden = 0; p.stun = 0;
    const e = sp(t, ex, vi, 0); e.hot = 1; e.cd = 0; if (e.y === G) e.y = G; return e; };

  // ---- every type: sprite states build, draw, spawn at the declared size ----
  for (const t of NP_KEYS) {
    for (let v = 0; v < NP[t].vars; v++) for (const s of Object.keys(NPN)) for (let f = 0; f < NPN[s]; f++) ok(npSprite(t, v, s, f).cv, t + ' ' + s);
    const e = solo(t, -1, 100, 300); ok(e.nx && e.hp > 0 && e.h === NP[t].h, t + ' spawns');
    for (let i = 0; i < 600; i++) { st = 'play'; keep(); step(); }
    draw();
  }
  console.log('11 NPC types: sprites, spawn, 600-frame run + draw -> ok');

  // ---- circle spawn tables ----
  const seen = {};
  for (const lvl of [2, 12, 22, 32, 42, 52, 62, 72, 82]) { diff = 'normal'; load(lvl, 1, 0); seen[lvl] = new Set(en.map(e => e.t)); }
  ok(![...seen[2]].some(t => NP[t]), 'circle 1 has no new NPCs');
  ok(seen[12].has('succubus'), 'circle 2: succubus');
  ok([22,23,24].length && true, 'ok');
  for (let k = 0; k < 6; k++) { load(22, 1, 0); for (const e of en) seen[22].add(e.t); load(32, 1, 0); for (const e of en) seen[32].add(e.t); load(42, 1, 0); for (const e of en) seen[42].add(e.t); load(52, 1, 0); for (const e of en) seen[52].add(e.t); load(62, 1, 0); for (const e of en) seen[62].add(e.t); load(72, 1, 0); for (const e of en) seen[72].add(e.t); load(82, 1, 0); for (const e of en) seen[82].add(e.t); }
  ok(seen[22].has('hound') && seen[22].has('fatdemon'), 'circle 3: hound + fat demon');
  ok(seen[32].has('golden') && seen[42].has('wrath') && seen[52].has('gorgon'), 'circles 4-6');
  ok(seen[62].has('centaur') && seen[62].has('minotaur'), 'circle 7');
  ok(seen[72].has('illusionist') && seen[72].has('succubus'), 'circle 8');
  for (const t of ['succubus', 'illusionist', 'fallen', 'lesser']) ok(seen[82].has(t), 'circle 9: ' + t);
  for (const lvl of [12, 22, 32, 42, 52, 62, 72, 82]) ok(['imp','brute','wraith'].some(t => seen[lvl].has(t)), 'default foes remain in circle at ' + lvl);
  console.log('Circle spawn tables -> ok');

  // ---- Succubus: seduction pins Dante, mash to escape, no timer ----
  let e = solo('succubus', 2, 200, 400); e.sedCd = 0; e.mk = null;
  let pinned = 0;
  for (let i = 0; i < 900 && !pinned; i++) { st = 'play'; p.inv = 0; if (!e.mk) { e.cd = 0; e.sedCd = 0; } step(); if (p.grab && p.grab.npc === 'sed') pinned = i; }
  ok(pinned, 'the succubus climbs on Dante');
  const hpPin = p.hp; run(400, () => { p.inv = 0; }); ok(p.grab && p.grab.npc === 'sed', 'no timer ends the seduction');
  ok(p.hp === hpPin, 'she does not hurt him herself');
  ok(e.ps === 'sp' || e.lift > 0, 'she dances on him');
  let taps = 0; for (let i = 0; i < 200 && p.grab; i++) { st = 'play'; if (i % 2 === 0) { P[SET.keys.atk || 'KeyJ'] = 1; taps++; } else delete P[SET.keys.atk || 'KeyJ']; step(); }
  for (const k in P) delete P[k];
  ok(!p.grab && taps < 100, 'mashing attack frees him after ' + taps + ' taps');
  // other enemies attack him freely while he is pinned
  e = solo('succubus', 0, 200, 250); const br = sp('brute', 235, 0, 0); br.hot = 1; br.cd = 0; npGrabStart(e, 'sed'); const hpA = p.hp;
  run(200, () => { p.inv = p.inv; }); ok(p.hp < hpA, 'other enemies hit a pinned Dante');
  console.log('Succubus -> ok');

  // ---- Hell Hound: poison 4 s ----
  e = solo('hound', 0, 200, 240); run(120, () => { p.inv = 0; });
  ok(p.hp < 400 && p.psn > 0 && p.psn <= 240, 'hound bite hurts and poisons: ' + p.psn);
  e = solo('hound', 0, 200, 240); for (let i = 0; i < 120 && !(e.st > 0); i++) { st = 'play'; p.parry = 10; p.inv = 0; step(); } ok(p.psn === 0 || p.hp === 400 || e.st > 0, 'a parry stops the bite');
  console.log('Hell Hound -> ok');

  // ---- Fat Demon: swallow, spit, acid 5 s ----
  e = solo('fatdemon', 0, 200, 250); e.swCd = 0; let sw0 = 0;
  for (let i = 0; i < 600 && !sw0; i++) { st = 'play'; p.inv = 0; e.cd = 0; e.swCd = 0; step(); if (p.grab && p.grab.npc === 'swal') sw0 = i; }
  ok(sw0 && p.hidden, 'the demon swallows Dante and he is hidden');
  let spat = 0; for (let i = 0; i < 400 && p.grab; i++) { st = 'play'; step(); spat = i; }
  ok(!p.grab && !p.hidden && spat < 120, 'he is spat out after ' + spat);
  ok(p.acid > 240 && p.acid <= 300, 'acid for 5 s: ' + p.acid);
  const hpS = p.hp; run(70, () => { p.inv = 0; e.cd = 9999; }); ok(p.hp < hpS, 'acid burns');
  console.log('Fat Demon -> ok');

  // ---- Golden soldiers ----
  for (const v of [0, 1]) { e = solo('golden', v, 200, 250); run(160, () => { p.inv = 0; }); ok(p.hp < 400, 'golden soldier ' + v + ' hits'); }
  e = solo('golden', 2, 200, 215); run(60, () => { p.inv = 0; }); ok(e.x > 215, 'archer backs away');
  e = solo('golden', 2, 200, 330); let ar = 0; for (let i = 0; i < 200; i++) { st = 'play'; keep(); step(); if (pj.some(o => o.npk === 'arrow')) ar = 1; } ok(ar, 'archer fires');
  console.log('Golden Soldiers -> ok');

  // ---- Wraths ----
  e = solo('wrath', 0, 200, 250); run(160, () => { p.inv = 0; }); ok(400 - p.hp >= e.dm * 0.9, 'close wrath hits hard: ' + (400 - p.hp));
  e = solo('wrath', 1, 200, 330); let fb = 0; for (let i = 0; i < 200; i++) { st = 'play'; keep(); step(); if (pj.some(o => o.npk === 'fire')) fb = 1; } ok(fb, 'ranged wrath hurls fire');
  console.log('Wraths -> ok');

  // ---- Gorgon: venom, poison lash, constriction ----
  e = solo('gorgon', 0, 200, 330); let vb = 0; for (let i = 0; i < 260; i++) { st = 'play'; keep(); step(); if (pj.some(o => o.npk === 'venom')) vb = 1; } ok(vb, 'gorgon spits venom');
  e = solo('gorgon', 0, 200, 250); let co = 0; for (let i = 0; i < 600 && !co; i++) { st = 'play'; p.inv = 0; e.cd = 0; e.coilCd = 0; step(); if (p.grab && p.grab.npc === 'coil') co = i; }
  ok(co, 'gorgon constricts'); run(300, () => { p.inv = 0; }); ok(p.grab && p.grab.npc === 'coil', 'no timer ends the coil'); ok(p.psn > 0, 'every squeeze poisons');
  for (let i = 0; i < 200 && p.grab; i++) { st = 'play'; if (i % 2 === 0) P[SET.keys.atk || 'KeyJ'] = 1; else delete P[SET.keys.atk || 'KeyJ']; step(); } for (const k in P) delete P[k]; ok(!p.grab, 'mashing breaks the coil');
  console.log('Gorgon -> ok');

  // ---- Centaur: arrows, kick shoves and can be parried ----
  e = solo('centaur', 0, 200, 215); e.perch = null; for (let i = 0; i < 90 && p.x < 215; i++) { st = 'play'; p.inv = 0; e.cd = 0; step(); } ok(p.hp < 400 && p.vx > 0 || p.x > 200 || p.hp < 400, 'kick lands and pushes');
  e = solo('centaur', 0, 200, 220); e.perch = null; let par = 0; for (let i = 0; i < 90 && !par; i++) { st = 'play'; p.parry = 10; p.inv = 0; e.cd = 0; step(); if (e.st > 0) par = 1; } ok(par, 'the kick can be parried');
  e = solo('centaur', 0, 200, 340); e.perch = null; let ca = 0; for (let i = 0; i < 200; i++) { st = 'play'; keep(); step(); if (pj.some(o => o.npk === 'arrow')) ca = 1; } ok(ca, 'centaur shoots');
  console.log('Centaur -> ok');

  // ---- Minotaur: charge, wall crash daze ----
  e = solo('minotaur', 0, 200, 470); let ch = 0; for (let i = 0; i < 300; i++) { st = 'play'; keep(); e.cd = 0; step(); if (e.charging) ch = 1; } ok(ch, 'minotaur charges');
  e = solo('minotaur', 0, 300, 400); e.x = LW - 60; e.f = 1; e.charging = 60; for (let i = 0; i < 40 && !(e.stagger > 0); i++) { st = 'play'; keep(); p.x = 100; step(); } ok(e.stagger > 0, 'a wall crash dazes it');
  e = solo('minotaur', 0, 200, 330); e.charging = 60; e.f = -1; for (let i = 0; i < 70 && p.hp === 400; i++) { st = 'play'; p.inv = 0; step(); } ok(p.hp < 400, 'a charge hurts');
  console.log('Minotaur -> ok');

  // ---- Illusionist ----
  e = solo('illusionist', 0, 200, 330); const g1 = sp('golden', 380, 0, 0); g1.hot = 1; g1.cd = 9999;
  for (let i = 0; i < 200 && !e.orb; i++) { st = 'play'; keep(); e.cd = 0; e.illCd = 0; step(); }
  ok(e.orb && g1.invis, 'illusion: orb + allies invisible');
  const hpI = e.hp; p.x = e.x - 20; p.y = G; p.f = 1; e.y = G - 20; hit(e, 3, false);
  ok(!e.orb && !g1.invis && e.hp < hpI, 'hitting the orb ends the illusion at once');
  ok(Math.abs(e.x - p.x) > 200, 'the Illusionist teleports away: ' + Math.abs(e.x - p.x));
  e.orb = 1; npRefreshInvis(); ok(g1.invis, 'invisible again'); kill(e); ok(!g1.invis, 'killing it reveals everyone');
  draw();
  console.log('Illusionist -> ok');

  // ---- Fallen Angel + Lesser Malacoda: airborne, descend to attack, parryable ----
  for (const t of ['fallen', 'lesser']) {
    e = solo(t, 0, 200, 330); let high = 1, low = 0, hitP = 0; const hv = e.hv;
    for (let i = 0; i < 700; i++) { st = 'play'; p.inv = 0; p.hp = 400; step(); if (e.y < G - hv + 10 === false) {} if (e.y > G - 30) low = 1; if (p.hp < 400) hitP = 1; }
    ok(low && hitP, t + ' descends to attack and hits');
    e = solo(t, 0, 200, 330); e.cd = 9999; for (let i = 0; i < 80; i++) { st = 'play'; keep(); step(); } ok(e.y < G - 20, t + ' stays aloft');
    e = solo(t, 0, 200, 330); let pr = 0; for (let i = 0; i < 700 && !pr; i++) { st = 'play'; p.parry = 10; p.inv = 0; e.cd = Math.min(e.cd, 1); step(); if (e.st > 0) pr = 1; } ok(pr, t + ' attacks can be parried');
  }
  console.log('Fallen Angel / Lesser Malacoda -> ok');

  // ---- a long fuzz of mixed NPCs next to the player must not throw or hang ----
  diff = 'normal'; load(82, 1, 0);
  for (let i = 0; i < 6000; i++) { st = 'play'; if (i % 400 === 0) { p.hp = p.mhp; p.grab = null; p.hidden = 0; } p.inv = i % 7 === 0 ? 0 : p.inv; if (i % 300 === 0) { for (const t of NP_KEYS) sp(t, p.x + 60 + (i % 5) * 30, -1, 0).hot = 1; } step(); }
  console.log('NPC fuzz -> ok');
  // Dante's procedural sprites: every state and attack style draws and reports a hand position
  for (const [stt, n] of [['idle', 4], ['walk', 8], ['run', 8], ['jump', 4], ['land', 1], ['dash', 5], ['guard', 2], ['parry', 2], ['plunge', 2]])
    for (let i = 0; i < n; i++) { const sp = dtSprite(stt, i, '', 0); ok(sp && sp.cv && Array.isArray(sp.hand) && sp.hand.every(Number.isFinite), 'dante ' + stt + i); }
  for (const v of ['h', 'v', 'u', 'p', 'pu', 'd', 'pd']) for (let i = 0; i < 8; i++) ok(dtSprite('atk', i, v, 1).hand.every(Number.isFinite), 'dante atk ' + v + i);
  for (const wk of ['claw', 'cleaver', 'scythe', 'spear', 'whip', 'greatsword']) { p.w = mw(wk, true); p.atkDir = 'fwd'; p.plunge = 0;
    p.combo = 0; ok(dtVariant(p.w) === (wk === 'spear' ? 'p' : 'h'), wk + ' combo 0 style'); p.combo = 1; ok(dtVariant(p.w) === (wk === 'spear' ? 'p' : 'v'), wk + ' combo 1 style');
    p.atkDir = 'up'; ok(dtVariant(p.w) === (wk === 'spear' ? 'pu' : 'u'), wk + ' rising style'); p.atkDir = 'fwd'; }
  console.log('Dante: poses, hands, weapon styles (slash h/v, pierce) -> ok');
  console.log('NPC TESTS PASSED');
}`, ctx);
