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


// Lucifer: the final boss. Entrance, two layers of one bar, each Phase I and Phase II attack, the clones, the transformation, the death.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const prep = m => { p.hp = p.mhp = 400; p.inv = 0; p.hs = 0; p.stun = 0; p.brn = 0; p.chill = 0; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null; p.pcd = 0;
    m.x = 330; m.f = -1; m.rec = 9999; m.cmb = []; m.mv = 0; m.stagger = 0; m.ent = 0; m.tf = 0; m.ghost = 0; m.al = 1; m.cl = null; m.fu = 0; m.blCd = 99999; m.clCd = 99999; m.hy = m.ph === 2 ? LC_HOV2 : LC_HOV1; m.y = G - m.hy;
    pj = []; hazards = []; portals = []; en = en.filter(o => o === m); st = 'play'; hitstop = 0; lucFlash = 0; return m; };
  const fresh = () => { diff = 'normal'; load(90, 1, 0); return prep(en.find(e => e.boss)); };
  const fresh2 = () => { const m = fresh(); m.ph = 2; m.form = 2; m.hp = Math.floor(m.mh * 0.45); m.hy = LC_HOV2; m.y = G - m.hy; return m; };
  const go = (m, name) => { m.rec = 0; m.cmb = [name]; };
  const keep = () => { p.inv = 99; p.hp = 400; };

  // ---- spawn, health, entrance ----
  diff = 'normal'; load(90, 1, 0);
  let m = en.find(e => e.boss);
  ok(m && m.luc && m.bi === 17 && m.ph === 1 && m.form === 1, 'Circle 9 trial 10 must be the bespoke Lucifer');
  for (const d of ['easy', 'normal', 'hard', 'extreme']) {
    diff = d; load(90, 1, 0); const l = en.find(e => e.boss).mh;
    ok(l === Math.round(Math.round((330 + 8 * 115) * DIFFS[d].bossHp)), 'Lucifer health is unchanged on ' + d + ': ' + l);
  }
  diff = 'normal'; load(90, 1, 0); m = en.find(e => e.boss);
  ok(m.ent && m.ghost && m.am === 'sit', 'he starts seated on his throne');
  let mh0 = m.hp; hit(m, 99, 0); ok(m.hp === mh0, 'cannot be hurt during the entrance');
  run(100); ok(m.ent && m.eph === 0, 'he waits on the throne until Dante is near');
  p.x = m.x - LC_SPOT + 20; const seen = {};
  for (let f = 0; f < 900 && m.ent; f++) { st = 'play'; p.inv = 99; step(); seen[m.am] = 1; }
  ok(!m.ent && !m.ghost && seen.stand && seen.spread && seen.spreadHold, 'he stands up, spreads his wings, then fights');
  ok(m.y < G - 10, 'Phase I flies ' + m.y + ' hy=' + m.hy + ' eph=' + m.eph + ' am=' + m.am);
  console.log('Entrance -> ok');
  for (const F of [0, 1]) for (const [name, tab] of Object.entries(LC_P)) for (let i = 0; i < tab.length; i++) ok(mkLuc(F, name, i).cv, 'pose ' + F + name + i);
  draw(); console.log('Poses build and draw -> ok');

  // ---- Attack 1: Triple Light Beams ----
  m = fresh(); go(m, 'beams'); const beams = new Set();
  for (let f = 0; f < 220; f++) { st = 'play'; keep(); step(); for (const o of pj) if (o.pk === 'lbeam') beams.add(o); }
  ok(beams.size === 3, 'three light beams: ' + beams.size);
  m = fresh(); p.x = 200; lcBeam(m); let o = pj.find(b => b.pk === 'lbeam');
  ok(o && o.np && o.nr && o.vx < 0 && o.dm >= m.dm * 0.7, 'beam: high damage, unparryable, jump-only, toward Dante');
  o.x = 215; p.parry = 10; run(8, () => { p.parry = 10; }); ok(p.hp < 400, 'a parry does not stop a beam');
  m = fresh(); p.x = 200; lcBeam(m); pj[0].x = 215; run(8, () => { p.inv = 0; p.roll = 5; }); ok(p.hp < 400, 'a roll does not clear a beam');
  m = fresh(); p.x = 200; lcBeam(m); pj[0].x = 215; run(10, () => { p.y = G - 40; p.vy = 0; }); ok(p.hp === 400, 'jumping clears a beam');
  console.log('Attack 1 Triple Light Beams -> ok');

  // ---- Attack 2: Flaming Sword Slash ----
  m = fresh(); p.x = 285; go(m, 'sword'); run(120, () => { p.inv = 0; }); ok(p.hp < 400 - m.dm * 0.8, 'the slash hits hard: ' + (400 - p.hp));
  ok(p.brn > 150 && p.brn <= 240, 'the slash sets Dante burning for 4 s: ' + p.brn);
  m = fresh(); p.x = 285; go(m, 'sword'); for (let f = 0; f < 120 && !(m.stagger > 0); f++) { st = 'play'; p.parry = 10; p.inv = 0; step(); } ok(m.stagger > 0 && p.hp === 400, 'a parried slash staggers him');
  m = fresh(); p.x = 285; go(m, 'sword'); run(120, keep); ok(p.hp === 400 && !(p.brn > 0), 'a dodged slash does nothing');
  console.log('Attack 2 Flaming Sword -> ok');

  // ---- Attack 3: Divine Descent ----
  m = fresh(); p.x = 200; go(m, 'descent'); let hi = 0, col = null;
  for (let f = 0; f < 110 && !col; f++) { st = 'play'; keep(); step(); hi = Math.max(hi, m.hy); col = pj.find(b => b.pk === 'lcol'); }
  ok(col && hi > 60 && Math.abs(m.x - p.x) < 40, 'he flies above Dante and marks the floor');
  m = fresh(); p.x = 200; go(m, 'descent'); run(130, () => { p.inv = 0; }); ok(p.hp < 400 - m.dm, 'the beam does high damage if Dante stays: ' + (400 - p.hp));
  m = fresh(); p.x = 200; go(m, 'descent'); run(130, () => { p.inv = 0; const c = pj.find(b => b.pk === 'lcol'); if (c && c.dl <= 16) p.x = 330; }); ok(p.hp === 400, 'stepping away after the lock dodges the beam');
  run(80, keep); ok(m.hy < 40 && !m.mv, 'he settles back down');
  console.log('Attack 3 Divine Descent -> ok');

  // ---- Attack 4: Sword Rain ----
  m = fresh(); p.x = 200; go(m, 'rain'); let sw = [];
  for (let f = 0; f < 120 && !sw.length; f++) { st = 'play'; keep(); step(); sw = pj.filter(b => b.pk === 'lsword'); }
  ok(sw.length > 10 && sw.every(b => b.col && b.np && b.dl > 60), 'swords all over the arena with a slow wind-up: ' + sw.length);
  const gap = m.gap, gc = (gap[0] + gap[1]) / 2, xs = sw.map(b => b.x).join();
  ok(!sw.some(b => b.x > gap[0] && b.x < gap[1]) && gap[1] - gap[0] <= 72, 'a narrow gap is left in the formation');
  p.x = gc; run(20, keep); ok(xs === pj.filter(b => b.pk === 'lsword').map(b => b.x).join(), 'the swords do not track Dante');
  run(130, () => { p.inv = 0; p.x = gc; p.y = G; }); ok(p.hp === 400, 'the gap is safe');
  m = fresh(); p.x = 200; go(m, 'rain'); sw = [];
  for (let f = 0; f < 120 && !sw.length; f++) { st = 'play'; keep(); step(); sw = pj.filter(b => b.pk === 'lsword'); }
  const bad = sw[(sw.length / 2) | 0].x; p.x = bad; run(130, () => { p.inv = 0; p.x = bad; p.y = G; }); ok(p.hp < 400 - m.dm * 1.5, 'a sword hits for very high damage: ' + (400 - p.hp));
  console.log('Attack 4 Sword Rain -> ok');

  // ---- Special: Blinding Light ----
  m = fresh(); p.x = 250; go(m, 'blind'); let stunAt = -1, sawSword = 0, hp1 = 0;
  for (let f = 0; f < 400; f++) { st = 'play'; p.inv = 0; if (p.stun <= 0 && stunAt < 0) p.hp = 400; step(); if (p.stun > 0 && stunAt < 0) { stunAt = f; hp1 = p.hp; } if (m.mv === 'sword') sawSword = 1; }
  ok(stunAt >= 0 && sawSword, 'the flash stuns Dante and he follows up with a sword attack');
  ok(p.hp < hp1 - m.dm * 0.8, 'the follow-up lands on the stunned Dante: ' + (hp1 - p.hp));
  m = fresh(); p.x = 250; go(m, 'blind'); run(100, () => { p.parry = 10; p.hp = 400; }); ok(!(p.stun > 0), 'a well-timed parry stops the flash');
  m = fresh(); p.x = 250; go(m, 'blind'); run(100, keep); ok(!(p.stun > 0), 'rolling / invulnerability stops the flash');
  console.log('Special Blinding Light -> ok');

  // ---- Transformation ----
  m = fresh(); mh0 = m.mh; go(m, 'beams'); run(20); hit(m, 1e7, 0);
  ok(!m.dead && m.hp === Math.floor(m.mh * 0.5), 'layer one ends exactly at half health');
  const asp1 = (run(1), m.asp); run(2); ok(m.tf && m.ghost, 'the transformation begins');
  hp1 = m.hp; hit(m, 50, 0); ok(m.hp === hp1, 'he is untouchable during the transformation');
  let flames = 0; for (let f = 0; f < 260 && m.tf; f++) { st = 'play'; keep(); step(); if (fx.some(q => q.c === LC_C.blue)) flames++; }
  ok(m.ph === 2 && m.form === 2 && !m.tf && !m.ghost && flames > 20 && !pj.some(b => b.lc), 'blue flames, then the True Fallen: ' + flames);
  run(3, keep); ok(m.asp < asp1 * 0.8, 'Phase II is much faster: ' + m.asp + ' vs ' + asp1);
  ok(m.mh === mh0, 'one health bar');
  console.log('Transformation -> ok');

  // ---- Phase II attacks ----
  m = fresh2(); p.x = 200; go(m, 'fire'); const fb = new Set(), fbs = [];
  for (let f = 0; f < 160; f++) { st = 'play'; keep(); step(); for (const q of pj) if (q.pk === 'lfire' && !fb.has(q)) { fb.add(q); fbs.push(q); } }
  ok(fbs.length >= 8 && fbs.every(q => q.bn === 300 && q.fz > 0), 'blue fireballs: ' + fbs.length + ', each burning for 5 s and chilling');
  ok(Math.max(...fbs.map(q => q.vx)) - Math.min(...fbs.map(q => q.vx)) > 3, 'the fireballs scatter');
  m = fresh2(); pj.push({ x: 200, y: G - 20, vx: 0, vy: 0, dm: 20, l: 50, rw: 7, pk: 'lfire', lc: 1, bn: 300, fz: 180 }); run(3);
  ok(p.hp < 400 && p.brn > 280 && p.chill > 100, 'a fireball burns (5 s) and chills: ' + p.brn + ' / ' + p.chill);
  m = fresh2(); p.x = 285; go(m, 'combo4'); let hits = 0, last = 400, ch = 0;
  for (let f = 0; f < 260; f++) { st = 'play'; p.inv = 0; step(); if (p.hp < last - m.dm * 0.3) { hits++; if (p.brn > 0 && p.chill > 0) ch++; } last = p.hp; if (p.hp < 150) p.hp = 400, last = 400; if (!m.mv && hits) break; }
  ok(hits === 4 && ch === 4 && 400 - last >= 0, 'four slashes, each burning and chilling: ' + hits + '/' + ch);
  m = fresh2(); p.x = 285; go(m, 'combo4'); for (let f = 0; f < 160 && !(m.stagger > 0); f++) { st = 'play'; p.parry = 10; p.inv = 0; step(); } ok(m.stagger > 0 && p.hp === 400, 'a slash can be parried');
  m = fresh2(); p.x = 200; go(m, 'wave'); let wv = null;
  for (let f = 0; f < 120 && !wv; f++) { st = 'play'; keep(); step(); wv = pj.find(q => q.pk === 'lwave'); }
  ok(wv && !wv.np && wv.dm > m.dm, 'the slash releases a wave');
  m = fresh2(); pj.push({ x: 200, y: G - 22, vx: -6, vy: 0, dm: 40, l: 50, rw: 14, pk: 'lwave', lc: 1, bn: 300, dir: -1 }); run(3); ok(p.hp < 400 && p.brn > 250, 'the wave hurts and burns');
  m = fresh2(); pj.push({ x: 205, y: G - 22, vx: -6, vy: 0, dm: 40, l: 50, rw: 14, pk: 'lwave', lc: 1, bn: 300, dir: -1 }); run(3, () => { p.parry = 10; }); ok(p.hp === 400 && pj.some(q => q.ref), 'the wave can be parried');
  m = fresh2(); p.x = 200; go(m, 'impact'); let hiI = 0, near = 0;
  for (let f = 0; f < 90; f++) { st = 'play'; p.inv = 0; step(); hiI = Math.max(hiI, m.hy); if (m.hy > 100 && Math.abs(m.x - p.x) < 40) near = 1; if (m.mi === 4) break; }
  ok(hiI > 100 && near, 'he teleports above Dante');
  m = fresh2(); p.x = 200; go(m, 'impact'); run(120, () => { p.inv = 0; }); ok(p.hp < 400 - m.dm * 2, 'the slam itself: extremely high damage: ' + (400 - p.hp));
  m = fresh2(); p.x = 200; go(m, 'impact'); for (let f = 0; f < 90 && !(m.stagger > 0); f++) { st = 'play'; p.parry = 10; p.inv = 0; step(); } ok(m.stagger > 0 && p.hp === 400, 'the slam can be parried');
  m = fresh2(); p.x = 200; lcSlam(m); const sk = pj.filter(q => q.pk === 'lshock'); ok(sk.length === 2 && sk.every(q => q.np && q.nr && q.st > 0), 'the slam sends a stunning shockwave both ways');
  m = fresh2(); pj.push({ x: 200, y: G - 4, vx: 0, vy: 0, dm: 20, l: 50, rw: 14, pk: 'lshock', np: 1, nr: 1, lc: 1, st: 66 }); run(3); ok(p.stun > 0, 'the shockwave stuns');
  m = fresh2(); pj.push({ x: 200, y: G - 4, vx: 0, vy: 0, dm: 20, l: 50, rw: 14, pk: 'lshock', np: 1, nr: 1, lc: 1, st: 66 }); run(6, () => { p.y = G - 40; p.vy = 0; }); ok(p.hp === 400, 'jumping clears the shockwave');
  console.log('Phase II attacks -> ok');

  // ---- Special: Cloning ----
  m = fresh2(); p.x = 200; go(m, 'clone'); let tele = 0, x0 = m.x;
  for (let f = 0; f < 80 && !m.cl; f++) { st = 'play'; keep(); step(); if (m.al < 0.5) tele = 1; }
  ok(tele && m.cl, 'he vanishes and reappears with clones');
  let cls = en.filter(q => q.lcl); ok(cls.length === 2 && new Set([m.x, ...cls.map(q => q.x)]).size === 3, 'two clones beside him');
  const tx0 = [m, ...cls].map(q => q.tx).join(); let swapped = 0;
  for (let f = 0; f < 200; f++) { st = 'play'; keep(); step(); if ([m, ...cls].map(q => q.tx).join() !== tx0) swapped = 1; }
  ok(swapped && m.cl, 'they swap places');
  cls = en.filter(q => q.lcl && !q.dead); p.x = cls[0].x - 14; p.hp = 400; p.inv = 0; hit(cls[0], 99, 0);
  ok(cls[0].dead && p.hp < 400 - m.dm * 0.6 && p.brn > 150 && m.cl && m.cl.who.length === 2, 'a clone dies in one hit and explodes, damaging and burning: ' + (400 - p.hp) + ' / ' + p.brn);
  p.hp = 400; p.inv = 0; p.x = 40; hit(m, 20, 0); run(2); ok(!m.cl && en.filter(q => q.lcl && !q.dead).length === 0 && p.hp === 400, 'hitting the real one removes the clones without an explosion');
  m = fresh2(); p.x = 200; go(m, 'clone'); for (let f = 0; f < 80 && !m.cl; f++) { st = 'play'; keep(); step(); }
  cls = en.filter(q => q.lcl && !q.dead); hit(cls[0], 99, 0); run(400, keep); ok(!m.cl || m.cl.who.length >= 2, 'the shuffle keeps running after a clone is destroyed (no crash)');
  m = fresh2(); p.x = 200; go(m, 'clone'); run(120, keep); ok(m.cl, 'clone phase on'); run(520, keep); ok(!m.cl && !en.some(q => q.lcl && !q.dead), 'unfound clones fade away');
  console.log('Special Cloning -> ok');

  // ---- AI variety ----
  for (const ph of [1, 2]) {
    diff = 'normal'; load(90, 1, 0); m = prep(en.find(e => e.boss)); m.rec = 0; m.blCd = 300; m.clCd = 300; m.hp = m.mh * (ph === 2 ? 0.45 : 1); if (ph === 2) { m.ph = 2; m.form = 2; m.hy = LC_HOV2; }
    const used = new Set(); en = [m];
    for (let f = 0; f < 9000; f++) { st = 'play'; p.hp = p.mhp = 400; p.inv = 99; p.x = 200; p.y = G; m.hp = Math.max(m.hp, m.mh * (ph === 2 ? 0.45 : 0.6)); step(); if (m.mv) used.add(m.mv); en = en.filter(q => !q.dead); }
    const want = ph === 1 ? ['beams', 'sword', 'descent', 'rain', 'blind'] : ['fire', 'combo4', 'wave', 'impact', 'clone'];
    ok(want.every(k => used.has(k)), 'AI uses every attack in phase ' + ph + ': ' + [...used]);
    ok(Number.isFinite(m.x) && Number.isFinite(m.y) && m.x > 0 && m.x < LW, 'position stays sane');
  }
  console.log('AI variety -> ok');

  // ---- Death ----
  m = fresh2(); hit(m, 1e7, 0); ok(m.dead && lucDead.length === 1 && !en.some(q => q.luc && !q.dead), 'Lucifer dies');
  for (let f = 0; f < 560; f++) { st = 'play'; p.inv = 99; step(); if (f % 15 === 0) draw(); }
  ok(lucDead.length === 0 || lucDead[0].t > LC_DIE.fall, 'the death plays out');
  m = fresh(); go(m, 'rain'); run(60); hit(m, 1e7, 0); ok(!m.dead && m.hp > 0, 'a huge blow in Phase I leads to the transformation, not death');
  console.log('Death -> ok');
  console.log('LUCIFER TESTS PASSED');
}`, ctx);
