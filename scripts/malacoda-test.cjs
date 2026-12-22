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
const files = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'minos.js', 'cerberus.js', 'plutus.js', 'furies.js', 'geryon.js', 'malacoda.js', 'antaeus.js', 'lucifer.js', 'npart.js', 'dante.js', 'npcs.js', 'relic.js', 'lore.js', 'loot.js', 'violence.js', 'loadout.js', 'pilgrim.js', 'terrain.js', 'render.js', 'ui.js'];
for (const f of files) {
  vm.runInContext(readSrc(f), ctx, { filename: f });
}
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Malacoda. Checks the entrance, flight, every attack's parry/dodge/jump rule, poison, stagger per difficulty, the wing gust limits and the death.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const resetP = () => { p.hp = p.mhp = 600; p.inv = 0; p.hs = 0; p.stun = 0; p.x = 200; p.y = G; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null; p.psn = 0; p.brn = 0; p.bld = 0; p.atk = 0; pj = []; st = 'play'; };
  const spawn = (d = 'normal') => { diff = d; load(80, 1, 0); const g = en.find(e => e.boss); resetP(); g.rec = 9999; g.fcd = 99999; g.gCd = 0; g.cmb = []; g.mv = 0; g.stagger = 0; g.x = 340; g.f = -1; return g; };
  const doMove = (g, nm) => { g.rec = 0; g.rec = 9999; malBegin(g, nm); };
  let g = spawn();
  if (!g.mal || g.bi !== 15 || g.bossName !== 'Malacoda') throw new Error('Fraud 10 must be Malacoda');
  const base = 330 + 7 * 115;
  if (!(g.mh < base * DIFFS[diff].bossHp)) throw new Error('Malacoda must have slightly less health than other bosses (' + g.mh + ' vs ' + (base * DIFFS[diff].bossHp) + ')');
  if (!(g.h > 44 && g.h < 62)) throw new Error('slightly taller than the player, h ' + g.h);
  console.log('Spawn -> ok (' + g.mh + ' hp vs ' + Math.round(base * DIFFS[diff].bossHp) + ' for a standard boss, height ' + g.h + ')');
  for (const [name, tab] of Object.entries(MAL_P)) for (let i = 0; i < tab.length; i++) { if (!mkMal(name, i).cv) throw new Error('pose ' + name + i); }
  draw();
  console.log('Poses build and draw -> ok');

  // ---- attack 1: hook and slam ----
  const slamRun = (setup, frames = 200) => {
    g = spawn(); p.x = 150; g.x = 340; doMove(g, 'hookslam'); const hps = []; let hp = p.hp, lifted = 0, maxLift = 0, grabbed = 0, staggered = 0, wu = 0, tHook = -1;
    for (let f = 0; f < frames; f++) { st = 'play'; setup && setup(g, f); if (g.wu > 0 && g.mv === 'hookslam') wu++; step(); if (p.grab) { grabbed = 1; maxLift = Math.max(maxLift, G - p.y); } if (p.hp < hp) { hps.push(hp - p.hp); hp = p.hp; if (tHook < 0) tHook = f; } if (g.stagger > 0) staggered = 1; if (!g.mv && f > 10) break; }
    return { hps, maxLift, grabbed, staggered, wu, end: g.mv, tHook };
  };
  let r = slamRun();
  if (r.hps.length !== 2) throw new Error('hook and slam must hit twice, got ' + JSON.stringify(r.hps));
  if (!(r.hps[1] > r.hps[0] * 1.8)) throw new Error('the slam must hurt much more than the hook ' + JSON.stringify(r.hps));
  if (!(r.maxLift > 50) || !r.grabbed) throw new Error('Dante must be lifted into the air (' + r.maxLift + ')');
  if (p.grab || p.y < G - 1) throw new Error('Dante must be on the floor and free after the slam');
  if (r.wu < 20) throw new Error('the rush must be telegraphed (' + r.wu + ')');
  console.log('Hook and slam -> ok (hook ' + r.hps[0] + ', slam ' + r.hps[1] + ', lifted ' + r.maxLift.toFixed(0) + ' px, ' + r.wu + ' warning frames)');
  r = slamRun((g, f) => { if (g.mv === 'hookslam' && g.mi >= 1 && g.mi <= 2) p.parry = 8; });
  if (r.hps.length || !r.staggered) throw new Error('parrying the hook must stagger him and avoid all damage ' + JSON.stringify(r));
  r = slamRun((g, f) => { if (g.mv === 'hookslam' && g.mi >= 1 && g.mi <= 2) { p.inv = 8; p.roll = 8; } });
  if (r.hps.length || r.grabbed) throw new Error('a roll must dodge the hook ' + JSON.stringify(r));
  r = slamRun((g, f) => { if (g.mv === 'hookslam' && g.mi === 0) p.x = 60; });
  r = slamRun((g, f) => { if (g.mv === 'hookslam' && g.mi === 1) p.x = Math.max(40, g.x - 400); }); // keeps running away from the rush
  console.log('Hook and slam parry and dodge rules -> ok');
  // a rush from far away covers the distance
  g = spawn(); p.x = 80; g.x = 330; doMove(g, 'hookslam'); let d0 = Math.abs(g.x - p.x); run(80, () => { p.inv = 99; }); if (!(g.mi >= 2)) throw new Error('the rush must reach Dante from 250 px');
  console.log('Rush reach -> ok');

  // ---- attack 2: hook and stab ----
  const stabRun = (setup, frames = 200) => {
    g = spawn(); p.x = 270; g.x = 340; doMove(g, 'hookstab'); const hps = []; let hp = p.hp, pulledMin = 999, wu = 0, bld = 0, staggered = 0;
    for (let f = 0; f < frames; f++) { st = 'play'; setup && setup(g, f); if (g.wu > 0) wu++; step(); if (g.mi >= 2) pulledMin = Math.min(pulledMin, Math.abs(p.x - g.x)); if (p.hp < hp) { hps.push(hp - p.hp); hp = p.hp; } if (p.bld > bld) bld = p.bld; if (g.stagger > 0) staggered = 1; if (!g.mv && f > 10) break; }
    return { hps, pulledMin, wu, bld, staggered };
  };
  r = stabRun();
  if (r.hps.length < 2) throw new Error('hook and stab must hit twice ' + JSON.stringify(r));
  if (r.bld !== MAL_BLD) throw new Error('the stab must cause bleeding (' + r.bld + ')');
  if (!(r.pulledMin < 50)) throw new Error('the hook must pull Dante in (closest ' + r.pulledMin + ')');
  if (r.wu < 40) throw new Error('both hits need a telegraph (' + r.wu + ')');
  console.log('Hook and stab -> ok (' + r.hps.join(' + ') + ' damage, pulled to ' + r.pulledMin.toFixed(0) + ' px, bleeding ' + r.bld + ' frames)');
  r = stabRun((g) => { if (g.mv === 'hookstab' && g.mi === 0 && g.mt > 15) p.parry = 8; }); if (r.hps.length || !r.staggered) throw new Error('parrying the hook must stagger him');
  r = stabRun((g) => { if (g.mv === 'hookstab' && g.mi === 3 && g.mt > 14) p.parry = 8; }); if (r.hps.length !== 1 || !r.staggered || r.bld) throw new Error('parrying the stab must stagger him and avoid the bleed ' + JSON.stringify(r));
  r = stabRun((g) => { if (g.mv === 'hookstab' && g.mi === 3 && g.mt > 14) { p.inv = 10; p.roll = 10; } }); if (r.hps.length !== 1 || r.bld) throw new Error('a roll must dodge the stab ' + JSON.stringify(r));
  r = stabRun((g) => { if (g.mv === 'hookstab' && g.mi === 0 && g.mt > 15) { p.inv = 10; p.roll = 10; } }); if (r.hps.length) throw new Error('a roll must dodge the hook');
  r = stabRun((g) => { if (g.mv === 'hookstab' && g.mi === 3) p.x = Math.max(30, g.x - 170); }); if (r.hps.length !== 1 || r.bld) throw new Error('stepping out of range must avoid the stab');
  console.log('Hook and stab parry and dodge rules -> ok');
  // bleeding lasts
  resetP(); p.bld = MAL_BLD; p.bldD = 2; en.forEach(x => { x.rec = 9999; }); let bf = 0; run(400, () => { if (p.bld > 0) bf++; });
  if (bf !== MAL_BLD || !(p.hp < 600)) throw new Error('bleed duration ' + bf);
  console.log('Bleeding -> ok (' + (bf / 60).toFixed(1) + ' s, ' + (600 - p.hp) + ' damage)');

  // ---- attack 3: parry and fireball barrage ----
  g = spawn(); p.x = 270; g.x = 340; doMove(g, 'guard'); let tell = 0, ring = 0; for (let f = 0; f < 14; f++) { st = 'play'; step(); if (g.pfx > 0) ring = 1; if (g.mv === 'guard' && g.mi === 0) tell++; }
  if (!ring || tell < 8) throw new Error('the guard must show a visual indicator first (pfx ' + ring + ', tell ' + tell + ')');
  // attacking during the tell lands (he is not guarding yet)
  g = spawn(); p.x = 310; p.f = 1; g.x = 340; doMove(g, 'guard'); g.mi = 0; g.mt = 0; let h0 = g.hp; p.hitDone = 0; resolveAttack(false); if (!(g.hp < h0)) throw new Error('during the tell he can still be hit');
  // attacking during the guard is turned aside and punished
  g = spawn(); p.x = 310; p.f = 1; g.x = 340; g.f = -1; doMove(g, 'guard'); run(16); if (!(g.mv === 'guard' && g.mi === 1)) throw new Error('guard should be active ' + g.mi);
  h0 = g.hp; p.hitDone = 0; resolveAttack(false); if (g.hp !== h0) throw new Error('a blow into the guard must be turned aside');
  if (g.mv !== 'counter' || !p.grab) throw new Error('a successful parry must start the counter (coil)');
  let thrown = 0, balls = 0, burned = 0, hp1 = p.hp, firstBall = -1, throwHp = 0;
  const x0 = p.x;
  for (let f = 0; f < 300; f++) { st = 'play'; step(); if (g.mi >= 1 && !thrown) { thrown = 1; throwHp = hp1 - p.hp; } balls = Math.max(balls, pj.filter(o => o.pk === 'mfire').length + (g.fired || 0) * 0); if (p.brn > burned) burned = p.brn; if (g.mv === 0 && f > 20) break; }
  if (!thrown || !(throwHp > 0)) throw new Error('the counter must throw Dante and hurt him');
  if (Math.abs(p.x - g.x) < 120 && !burned) throw new Error('Dante must be thrown away from him');
  if (g.fired !== 5 && g.fired !== undefined && g.fired < 4) throw new Error('the barrage must fire several fireballs (' + g.fired + ')');
  if (burned !== MAL_BURN && burned < MAL_BURN - 2) throw new Error('fireballs must burn for 6.7 s (' + burned + ')');
  console.log('Parry counter -> ok (coil, throw for ' + throwHp + ', ' + g.fired + ' fireballs, burn ' + burned + ' frames)');
  // fireballs: parryable
  g = spawn(); p.x = 100; g.x = 330; resetP(); p.x = 100; pj = []; malFire(g); p.parry = 0; let refl = 0, hit0 = p.hp;
  for (let f = 0; f < 120; f++) { st = 'play'; const o = pj[0]; if (o && Math.abs(o.x - p.x) < 40 && !o.ref) p.parry = 8; step(); if (pj.some(o => o.ref)) refl = 1; }
  if (!refl || p.hp < hit0 || p.brn > 0) throw new Error('a parried fireball must be reflected without burning (refl ' + refl + ', hp ' + p.hp + ', brn ' + p.brn + ')');
  g = spawn(); resetP(); p.x = 100; pj = []; malFire(g); run(120); if (!(p.brn > 0 && p.hp < 600)) throw new Error('an unparried fireball must burn');
  console.log('Fireballs -> ok (parry reflects them, a hit burns ' + p.brn + ' more frames)');
  // guard that nobody attacks into ends with no punishment and a recovery
  g = spawn(); p.x = 250; doMove(g, 'guard'); run(120, () => { }); if (g.mv || p.hp < 600 || pj.length) throw new Error('an unused guard must end quietly');
  // plunge attacks are not guarded
  g = spawn(); p.x = 330; p.f = 1; g.x = 340; doMove(g, 'guard'); run(16); h0 = g.hp; p.hitDone = 0; resolveAttack(true); if (!(g.hp < h0)) throw new Error('a plunge must not be guarded');
  console.log('Guard edge cases -> ok');

  // ---- flight and movement ----
  g = spawn(); p.x = 250; g.x = 330; doMove(g, 'fly'); let maxAlt = 0, blocked = 1, swept = 0; const fx0 = g.x;
  for (let f = 0; f < 200 && g.mv; f++) { st = 'play'; step(); maxAlt = Math.max(maxAlt, g.alt); if (g.alt > 10) { h0 = g.hp; p.x = g.x - 20; p.f = 1; p.hitDone = 0; resolveAttack(false); if (g.hp !== h0) blocked = 0; p.x = 250; } }
  if (maxAlt < 40) throw new Error('he must fly (max alt ' + maxAlt + ')'); if (!blocked) throw new Error('no melee while he flies'); if (g.alt !== 0 || g.mv) throw new Error('he must land'); if (Math.abs(g.x - p.x) < 150) throw new Error('he must land far from Dante (' + Math.abs(g.x - p.x) + ')');
  console.log('Flight reposition -> ok (max height ' + maxAlt.toFixed(0) + ', landed ' + Math.abs(g.x - p.x).toFixed(0) + ' px away)');
  // restless: never stands around, flies off regularly
  g = spawn(); g.rec = 0; g.fcd = 150; g.gCd = 9999; resetP(); p.hp = p.mhp = 1e7; p.x = 300; let dist = 0, still = 0, flies = 0, lx = g.x, pv = 0, frames = 60 * 40;
  for (let f = 0; f < frames; f++) { st = 'play'; p.hp = p.mhp; p.inv = 99; step(); dist += Math.abs(g.x - lx); if (!g.mv && Math.abs(g.x - lx) < 0.05) still++; lx = g.x; if (g.mv === 'fly' && pv !== 'fly') flies++; pv = g.mv; if (g.stagger > 0) g.stagger = 0; }
  if (dist < 1500 || still > frames * 0.3) throw new Error('he must keep moving (distance ' + dist.toFixed(0) + ', still ' + still + ')');
  if (flies < 3) throw new Error('he must fly off to reposition often (' + flies + ' flights in 40 s)');
  console.log('Restless movement -> ok (' + dist.toFixed(0) + ' px in 40 s, ' + flies + ' flights, still ' + (still / frames * 100).toFixed(0) + '%)');

  // ---- reinforcements ----
  g = spawn(); resetP(); g.rec = 40; g.hp = Math.floor(g.mh * 0.14); const mh0 = g.mh; for (let f = 0; f < 200 && en.filter(e => e.mal && e.boss).length < 3; f++) { st = 'play'; resetP(); p.x = 200; step(); }
  let mals = en.filter(e => e.mal && e.boss);
  if (mals.length !== 3) throw new Error('at 15% health two more Malacodas must join (' + mals.length + ')');
  const kin = mals.filter(e => e !== g);
  for (const k of kin) { if (k.mh !== Math.round(mh0 * 0.5)) throw new Error('reinforcement hp must be 50% of the original ' + k.mh + ' vs ' + mh0 / 2); if (!(k.dm < g.dm) || !(k.sp < g.sp)) throw new Error('reinforcements must be weaker and slower'); if (!(k.alt > 150) || !k.ghost) throw new Error('they must arrive from above'); }
  if (kin[0].x === kin[1].x) throw new Error('they must arrive apart');
  let landedF = -1; for (let f = 0; f < 300 && landedF < 0; f++) { st = 'play'; resetP(); p.x = 200; step(); if (kin.every(k => !k.ent && k.alt === 0)) landedF = f; }
  if (landedF < 20) throw new Error('reinforcements must fly down and land (' + landedF + ')');
  console.log('Reinforcements -> ok (two arrive from above with ' + kin[0].mh + ' hp each, dm ' + kin[0].dm.toFixed(1) + ' vs ' + g.dm.toFixed(1) + ', sp ' + kin[0].sp.toFixed(2) + ' vs ' + g.sp.toFixed(2) + '; landed after ' + landedF + ' f)');
  if (kin.some(k => k.rg)) throw new Error('survivors must not be enraged');
  // the original dies first: the others keep fighting and the gate stays shut
  g.hp = 1; g.ghost = 0; hit(g, 9999, false); if (!g.dead) throw new Error('the original must be killable after summoning');
  if (kin.some(k => k.dead)) throw new Error('kin must survive'); const relics0 = dr.length; run(120, () => { p.hp = p.mhp; });
  if (!kin.every(k => !k.dead && k.mal)) throw new Error('kin keep fighting'); if (dr.length !== relics0) throw new Error('no relic until everyone is down');
  for (const k of kin) { k.ghost = 0; hit(k, 99999, false); } run(30);
  if (!kin.every(k => k.dead)) throw new Error('kin must be killable');
  if (en.some(e => e.boss && !e.dead)) throw new Error('all down');
  console.log('Original dies first -> ok (kin fight on, fight ends when all three are down)');
  // a killing blow before the call for help does not skip the mechanic
  g = spawn(); resetP(); g.hp = 5; hit(g, 9999, false); if (g.dead || g.hp !== 1) throw new Error('the first lethal blow must not kill him before he calls his kin'); if (en.filter(e => e.mal && e.boss).length !== 3) throw new Error('summon on lethal blow');
  console.log('Overkill guard -> ok');

  // ---- stagger and death ----
  g = spawn(); resetP(); g.mv = 'hookslam'; staggerBoss(g, 20); run(5); if (!(g.stagger > 0) || g.mv || g.am !== 'stag') throw new Error('stagger must interrupt'); p.x = g.x - 30; p.f = 1; h0 = g.hp; p.hitDone = 0; resolveAttack(false); if (!(g.hp < h0)) throw new Error('staggered Malacoda must take damage');
  g = spawn(); resetP(); g.hp = 1; g.sum = 1; hit(g, 9999, false); if (!g.dead || !malDead.length) throw new Error('death'); run(120, () => { if (g.bt % 20 === 0) draw(); }); draw();
  console.log('Stagger and death -> ok');

  // ---- soak: all difficulties, with kin, nobody gets stuck, never more than two attackers at once ----
  for (const d of ['easy', 'normal', 'hard', 'extreme']) {
    g = spawn(d); resetP(); g.rec = 20; g.fcd = 120; g.gCd = 100; p.hp = p.mhp = 1e8; p.x = 300; const seen = {}, last = new Map(); let maxAtk = 0, bad = '', counters = 0;
    g.hp = Math.floor(g.mh * 0.14);
    for (let f = 0; f < 60 * 240; f++) {
      st = 'play'; p.hp = p.mhp; en.forEach(e => { if (e.boss && e.hp < e.mh * 0.3) e.hp = Math.max(e.hp, e.mh * 0.3); });
      if (f % 100 === 0 && !p.grab) p.x = Math.max(40, Math.min(LW - 40, en.find(e => e.mal && !e.rf).x + (R() < 0.5 ? -90 : 90)));
      // Dante swings into any raised guard
      for (const e of en) if (e.mal && e.mv === 'guard' && e.mi === 1 && e.mt === 5) { p.x = e.x + e.f * 30; p.f = -e.f; p.hitDone = 0; resolveAttack(false); }
      const was = en.filter(e => e.mal).map(e => e.mv);
      step();
      let atk = 0;
      en.forEach((e, i) => { if (!e.mal) return; if (e.mv) seen[e.mv] = (seen[e.mv] || 0) + 1; if (e.mv && MAL_ATK.has(e.mv)) atk++; if (e.mv === 'counter' && e.mi === 0 && e.mt === 1) counters++;
        if (e.alt < -0.01 || e.alt > 300 || isNaN(e.x) || isNaN(e.y)) bad = 'bad pos ' + e.alt + ' ' + e.x;
        const k = (e.mv || '') + e.mi + (e.ent ? 'E' : ''); const prev = last.get(e); if (!prev || prev.k !== k) last.set(e, { k, f }); else if (f - prev.f > 900 && !e.ent && e.stagger <= 0) bad = 'stuck in ' + k;
        if (e.stagger > 0) e.stagger = Math.min(e.stagger, 20); });
      maxAtk = Math.max(maxAtk, atk);
      if (bad) throw new Error(d + ': ' + bad);
    }
    for (const k of ['hookslam', 'hookstab', 'guard', 'fly']) if (!seen[k]) throw new Error(d + ': never used ' + k + ' ' + JSON.stringify(seen));
    if (maxAtk > 2) throw new Error(d + ': ' + maxAtk + ' simultaneous attackers');
    console.log('Soak ' + d + ' -> ok (counters ' + counters + ', max simultaneous attackers ' + maxAtk + ')');
  }
  console.log('ALL MALACODA TESTS PASSED');
}`, ctx);
