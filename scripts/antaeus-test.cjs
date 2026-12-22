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

// Antaeus: Treachery 5. Checks the entrance, each attack's rules from the design, Tough Skin, the death, and that every pose builds.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const prep = m => { p.hp = p.mhp = 400; p.inv = 0; p.hs = 0; p.stun = 0; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null; p.pcd = 0;
    m.x = 330; m.y = G; m.vy = 0; m.f = -1; m.rec = 9999; m.cmb = []; m.mv = 0; m.stagger = 0; m.stgCd = 0; m.ent = 0; m.ghost = 0; m.fz = null; m.tn = 0;
    pj = []; hazards = []; portals = []; en = en.filter(o => o === m); st = 'play'; hitstop = 0; return m; };
  const fresh = () => { diff = 'normal'; load(85, 1, 0); return prep(en.find(e => e.boss)); };
  const go = (m, name) => { m.rec = 0; m.cmb = [name]; };

  // ---- spawn, health, entrance ----
  diff = 'normal'; load(85, 1, 0);
  let m = en.find(e => e.boss);
  ok(m && m.ant && m.bi === 16 && m.bossName === 'Antaeus', 'Treachery 5 must be the bespoke Antaeus');
  for (const d of ['easy', 'normal', 'hard', 'extreme']) {
    diff = d; load(85, 1, 0); const a = en.find(e => e.boss).mh; load(90, 1, 0); const l = en.find(e => e.boss).mh;
    ok(a > l, 'Antaeus must have more health than Lucifer on ' + d + ': ' + a + ' vs ' + l);
    for (let b = 1; b < 18; b++) if (b !== 16) { load(b < 9 ? (b >> 1) * 10 + (b & 1 ? 10 : 5) : 5, 1, 0); }
  }
  diff = 'normal'; load(85, 1, 0); m = en.find(e => e.boss);
  ok(m.ent && m.ghost && m.am === 'sleep', 'he starts asleep');
  let mh0 = m.hp; hit(m, 99, 0); ok(m.hp === mh0, 'cannot be hurt while asleep');
  run(100); ok(m.ent && m.eph === 0, 'he sleeps until Dante is near');
  p.x = m.x - ANT_SPOT + 20; const seen = {}; let sh0 = 0;
  for (let f = 0; f < 900 && m.ent; f++) { st = 'play'; p.inv = 99; step(); seen[m.am] = 1; sh0 = Math.max(sh0, sh); }
  ok(!m.ent && !m.ghost && seen.rise && seen.roar && sh0 > 10, 'he rises, roars, shaking the ground, then fights');
  console.log('Entrance -> ok');
  for (const [name, tab] of Object.entries(AN_P)) for (let i = 0; i < tab.length; i++) ok(mkAnt(name, i).cv, 'pose ' + name + i);
  draw(); console.log('Poses build and draw -> ok');

  // ---- Tough Skin ----
  m = fresh(); mh0 = m.hp; hit(m, 100, 0);
  const raw = Math.round(100 * DIFFS[diff].dmgOut * (1 + boonCount('fury') * 0.18)); ok(mh0 - m.hp < raw && mh0 - m.hp === Math.max(1, Math.round(raw * ANT_DR)), 'reduced damage: ' + (mh0 - m.hp));
  m = fresh(); staggerBoss(m, m.dm); const s1 = m.stagger; ok(s1 > 0 && s1 <= Math.round(DIFFS[diff].parryStagger * 60 * 1.3 * ANT_STAG) + 1, 'stagger is shortened: ' + s1);
  m.stagger = 0; staggerBoss(m, m.dm); ok(!(m.stagger > 0), 'a second stagger is resisted for a while');
  m = fresh(); m.sp0 = m.sp; ok(m.sp < 0.78 * DIFFS[diff].bossSpeed, 'slower than other bosses');
  console.log('Tough Skin -> ok');

  // ---- Attack 1: Groundbreaker ----
  m = fresh(); p.x = 330 - ANT_FIST - 200; antBreak(m);
  ok(pj.filter(o => o.pk === 'awave').length === 1, 'exactly ONE shockwave');
  m = fresh(); p.x = 150; antBreak(m); let w = pj.find(o => o.pk === 'awave');
  ok(w.np && w.nr && w.vx < 0, 'shockwave: unparryable, roll does not clear it, travels toward Dante');
  p.x = 120; p.parry = 10; w.x = 125; run(12, () => { p.parry = 10; }); ok(p.hp < 400, 'a parry does not stop the shockwave');
  m = fresh(); p.x = 150; antBreak(m); p.hp = 400; p.inv = 0; pj.find(o => o.pk === 'awave').x = 150; p.inv = 0; run(12, () => { p.inv = 0; p.roll = 5; }); ok(p.hp < 400, 'a roll does not clear it');
  m = fresh(); p.x = 150; antBreak(m); p.hp = 400; w = pj.find(o => o.pk === 'awave'); w.x = 140; p.y = G - 40; run(12, () => { p.y = G - 40; p.vy = 0; }); ok(p.hp === 400, 'jumping clears the shockwave');
  m = fresh(); p.x = m.x - ANT_FIST * m.f * -1 + 0; p.x = m.x + m.f * ANT_FIST; const hp1 = p.hp; antBreak(m);
  ok(p.hp < hp1 - m.dm * 2 && p.stun > 0, 'direct fist contact: extremely high damage and a stun');
  m = fresh(); p.x = m.x + m.f * ANT_FIST; p.parry = 10; antBreak(m); ok(m.stagger > 0 && m.stagger < 60 * 2, 'a parried fist staggers him, briefly');
  m = fresh(); p.x = 150; go(m, 'breaker'); let shards = 0, longest = 0, mvT = 0;
  for (let f = 0; f < 900; f++) { st = 'play'; p.inv = 99; p.hp = 400; step(); shards = Math.max(shards, pj.filter(o => o.pk === 'adebris').length); if (m.mv === 'breaker' && m.mi === 4) { mvT++; ok(m.mt === 0 || m.am === 'stuck', 'stays in the attack position'); } if (!m.mv && mvT) break; }
  ok(mvT === ANT_DEBRIS && shards > 3, 'he stays down 8 s (' + mvT + ') while ice falls (' + shards + ')');
  m = fresh(); pj.push({ x: 200, y: 150, vx: 0, vy: 5, dm: 20, l: 200, rw: 11, np: 1, rn: 1, dl: 0, pk: 'adebris', seed: 1 }); p.x = 200; p.y = G; p.parry = 10; run(10, () => { p.parry = 10; });
  ok(p.hp < 400 && !pj.some(o => o.ref), 'falling ice hurts and cannot be parried');
  console.log('Attack 1 Groundbreaker -> ok');

  // ---- Attack 2: Crushing Grip ----
  m = fresh(); m.x = 330; p.x = 250; go(m, 'grip'); let held = 0; for (let f = 0; f < 300 && !held; f++) { st = 'play'; step(); held = p.grab && p.grab.ant ? 1 : 0; }
  ok(held, 'the lunge grabs Dante');
  const hpA = p.hp; let atkT = 0; for (let f = 0; f < 240; f++) { st = 'play'; step(); }
  ok(p.hp < hpA && p.grab && m.mv === 'grip', 'continuous damage while held, and he does nothing else'); const d1 = hpA - p.hp;
  for (let f = 0; f < 240; f++) { st = 'play'; step(); } const d2 = hpA - p.hp - d1; ok(d2 > d1, 'the longer he holds, the more it hurts: ' + d1 + ' then ' + d2);
  for (let f = 0; f < 200 && p.grab; f++) { st = 'play'; p.hp = 400; if (f % 3 === 0) { P[SET.keys.atk || DEF_KEYS.atk] = 1; } step(); }
  ok(!p.grab && m.mv === 0 && !(m.stagger > 0), 'mashing attack frees Dante; he recovers but is not staggered');
  ok(m.rec >= 60, 'he briefly recovers before resuming');
  m = fresh(); p.x = 250; p.inv = 99; go(m, 'grip'); run(200, () => { p.inv = 99; }); ok(!p.grab, 'a roll dodges the grab');
  m = fresh(); p.x = 250; go(m, 'grip'); for (let f = 0; f < 200; f++) { st = 'play'; p.parry = 10; p.pcd = 0; step(); if (p.grab) break; } ok(p.grab, 'a parry does not stop the grab');
  console.log('Attack 2 Crushing Grip -> ok');

  // ---- Attack 3: Frozen Earth ----
  m = fresh(); p.x = 150; go(m, 'frozen'); let sawZone = 0, spikesAt = -1, markFirst = 0;
  for (let f = 0; f < 400; f++) { st = 'play'; p.inv = 99; step(); if (m.fz) sawZone = 1; const sp2 = pj.filter(o => o.pk === 'ispike'); if (sp2.length && spikesAt < 0) { spikesAt = f; markFirst = sawZone; ok(sp2.every(o => o.dl > 20 && o.np && o.col), 'spikes are delayed and unparryable'); } }
  ok(sawZone && markFirst, 'the affected area is shown before the spikes appear');
  m = fresh(); p.x = 150; go(m, 'frozen'); let hurtAt = -1; const zoneX = () => m.fz && m.fz.x;
  for (let f = 0; f < 400 && hurtAt < 0; f++) { st = 'play'; p.hp = 400; p.parry = 10; p.pcd = 0; p.x = 150; step(); if (p.hp < 400) hurtAt = f; } ok(hurtAt > 0, 'standing in it hurts, and a parry does not help');
  ok(400 - p.hp >= m.dm * 1.4, 'high damage');
  m = fresh(); p.x = 150; go(m, 'frozen'); let moved = 0; for (let f = 0; f < 400; f++) { st = 'play'; p.hp = 400; if (m.fz && m.fz.lock) p.x = 40; step(); if (p.hp < 400) moved = 1; } ok(!moved, 'leaving the marked area avoids it');
  m = fresh(); p.x = 150; go(m, 'frozen'); let rolled = 0; for (let f = 0; f < 400; f++) { st = 'play'; p.hp = 400; p.x = 150; if (pj.some(o => o.pk === 'ispike' && o.dl < 3)) p.inv = 30; step(); if (p.hp < 400) rolled = 1; } ok(!rolled, 'a roll dodges it');
  console.log('Attack 3 Frozen Earth -> ok');

  // ---- Attack 4: Glacial Boulder ----
  m = fresh(); p.x = 150; go(m, 'boulder'); let b = null; for (let f = 0; f < 400 && !b; f++) { st = 'play'; p.inv = 99; step(); b = pj.find(o => o.pk === 'aboulder'); }
  ok(b && !b.np, 'he throws a boulder that can be parried');
  m = fresh(); p.x = 150; go(m, 'boulder'); let did = 0, sawPause = 0; for (let f = 0; f < 600; f++) { st = 'play'; p.hp = 400; const bb = pj.find(o => o.pk === 'aboulder'); if (bb && Math.abs(bb.x - p.x) < 40 && !did) { p.parry = 10; did = 1; } step(); if (did && m.mv === 'boulder' && m.mi === 5) sawPause = 1; if (did && !pj.some(o => o.pk === 'aboulder')) break; }
  ok(did && p.hp === 400 && !pj.some(o => o.pk === 'aboulder' || o.ref), 'a parry shatters the boulder (not reflected)'); ok(!(m.stagger > 0) && m.hp === m.mh, 'the parry does not stagger him or hurt him');
  m = fresh(); p.x = 150; go(m, 'boulder'); for (let f = 0; f < 500; f++) { st = 'play'; step(); } ok(p.hp < 400 - m.dm * 1.4, 'an unparried boulder deals high damage: ' + (400 - p.hp));
  console.log('Attack 4 Glacial Boulder -> ok');

  // ---- AI variety, enrage, every difficulty ----
  for (const d of ['easy', 'normal', 'hard', 'extreme']) {
    diff = d; load(85, 1, 0); m = prep(en.find(e => e.boss)); const used = {}; m.rec = 0; m.hp = m.mh * 0.3;
    for (let f = 0; f < 60 * 240; f++) { st = 'play'; p.hp = p.mhp = 9999; p.inv = 99; if (!m.mv && !p.grab) p.x = Math.max(60, Math.min(LW - 60, m.x + 100 * m.f)); step(); if (m.mv) used[m.mv] = 1; if (m.dead) break; }
    ok(used.breaker && used.grip && used.frozen && used.boulder, 'AI uses all four attacks on ' + d + ': ' + Object.keys(used));
  }
  m = fresh(); m.hp = m.mh * 0.3; m.rg = 0; run(2); ok(m.rg && m.sp < 0.78 * 1.2 * 0.62 * 1.1, 'enraged: only slightly faster');
  console.log('AI variety, enrage, difficulties -> ok');

  // ---- Death: weakens, kneels, kneels a while, dies ----
  m = fresh(); kill(m); ok(m.dead && antDead.length === 1, 'death animation starts');
  const z = antDead[0]; let kneeled = 0; for (let f = 0; f < 400; f++) { st = 'play'; step(); if (z.t > AN_D1 + 20 && z.t < AN_D3) kneeled++; draw(); }
  ok(kneeled > 120 && z.t > AN_D4, 'he drops to his knees and stays there before falling');
  console.log('Death -> ok');
}`, ctx);
console.log('ANTAEUS TESTS PASSED');
