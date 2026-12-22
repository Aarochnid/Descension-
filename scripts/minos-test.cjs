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


// Minos: Lust 10 guardian. Checks each attack's rules (parry / dodge / grab / stun), the 10 falling stones, GUILTY (resist or fail, no damage, no parry, 10 s), and the marble shatter.
vm.runInContext(`{
  const fresh = () => { diff = 'normal'; load(20, 1, 0); const m = en.find(e => e.boss); p.hp = p.mhp = 300; p.inv = 0; p.hs = 0; p.guilty = 0; p.stun = 0; p.x = 200; p.y = G; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null; m.x = 300; m.f = -1; m.rec = 9999; m.cmb = []; m.mv = 0; m.stagger = 0; m.gCd = 1e6; pj = []; st = 'play'; return m; };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const startMove = (m, name) => { m.rec = 0; m.cmb = [name]; m.gCd = 1e6; };

  let m = fresh();
  if (m.bi !== 3 || !m.min) throw new Error('Lust 10 is not the bespoke Minos (bi=' + m.bi + ')');
  if (m.bossName !== 'Minos') throw new Error('name should be Minos, got ' + m.bossName);
  if (!(m.mh > 0) || !isFinite(m.mh)) throw new Error('Minos max HP corrupted');
  console.log('Minos spawns as Lust 10 boss -> ok');

  // every pose frame builds (sprites, hammer, shatter source)
  for (const [name, tab] of Object.entries(MN_P)) for (let i = 0; i < tab.length; i++) { const s = mkMin(name, i); if (!s || !s.cv) throw new Error('pose ' + name + i + ' failed'); }
  draw();
  console.log('Minos poses build and draw -> ok');

  // ---- Attack 1: hammer slam ----
  const slam = (setup) => { m = fresh(); p.hp = 300; setup(); minSlam(m, 1.3, 1.2); return p.hp; };
  if (!(slam(() => { p.x = 300 - MN_IX; }) < 300)) throw new Error('slam must hurt Dante standing under the hammer');
  if (slam(() => { p.x = 60; }) !== 300) throw new Error('slam must not reach far away');
  if (slam(() => { p.x = 300 - MN_IX; p.inv = 10; }) !== 300) throw new Error('a roll (i-frames) must dodge the slam');
  if (slam(() => { p.x = 300 - MN_IX; p.y = G - 70; }) !== 300) throw new Error('jumping must dodge the slam');
  const hpP = slam(() => { p.x = 300 - MN_IX; p.parry = 8; m.mv = 'slam'; });
  if (hpP !== 300 || !(m.stagger > 0)) throw new Error('parrying the slam must negate it and stagger Minos');
  console.log('Attack 1 slam -> ok (hurts, parry staggers, roll/jump/distance dodge)');

  // full AI path: slam telegraph -> impact
  m = fresh(); startMove(m, 'slam'); p.x = 300 - MN_IX; let hurtAt = -1, sawWu = 0;
  run(160, i => { if (m.wu > 0) sawWu = 1; if (p.hp < 300 && hurtAt < 0) hurtAt = i; });
  if (!sawWu) throw new Error('slam must show a wind-up marker');
  if (hurtAt < 25) throw new Error('slam hit too early to react to: frame ' + hurtAt);
  console.log('Attack 1 telegraph -> ok (hit at frame ' + hurtAt + ')');

  // ---- Attack 4: punch ----
  m = fresh(); p.x = 300 - 50; p.hp = 300; minPunch(m);
  if (!(p.hp < 300)) throw new Error('punch must hurt in range');
  if (!(p.hs >= 16 && p.vx < -4)) throw new Error('a punch must knock Dante back (vx ' + p.vx + ', hs ' + p.hs + ')');
  m = fresh(); p.x = 300 - 50; p.parry = 8; m.mv = 'punch'; minPunch(m);
  if (p.hp !== 300 || !(m.stagger > 0)) throw new Error('parried punch must be negated and stagger Minos');
  m = fresh(); p.x = 300 - 50; p.inv = 8; minPunch(m); if (p.hp !== 300) throw new Error('roll must dodge the punch');
  m = fresh(); p.x = 100; minPunch(m); if (p.hp !== 300) throw new Error('punch must not reach 200 px');
  console.log('Attack 4 punch -> ok (knockback, parry, dodge)');

  // ---- Attack 2: grab (dodge only) -> slam -> hammer smash (parryable) ----
  const grabAt = (setup) => { m = fresh(); p.hp = 300; setup(); m.mv = 'grapple'; m.mi = 2; m.mt = 0; m.cmb = ['x']; minGrab(m); return !!(p.grab && p.grab.min); };
  if (!grabAt(() => { p.x = 300 - 70; })) throw new Error('a grounded Dante in range must be grabbed');
  if (grabAt(() => { p.x = 300 - 70; p.inv = 10; })) throw new Error('a roll must dodge the grab');
  if (grabAt(() => { p.x = 300 - 70; p.y = G - 60; })) throw new Error('a jump must dodge the grab');
  if (grabAt(() => { p.x = 60; })) throw new Error('the grab must not reach across the arena');
  if (!grabAt(() => { p.x = 300 - 70; p.parry = 8; })) throw new Error('a parry window must NOT stop the grab');
  if (m.mi === 6) throw new Error('a connected grab must not skip to recovery');
  m = fresh(); p.x = 40; m.mv = 'grapple'; m.mi = 2; minGrab(m); if (m.mi !== 6 || !m.whiff) throw new Error('a missed grab must go to recovery');
  console.log('Attack 2 grab -> ok (hits, only roll/jump/distance dodge, parry window ignored)');

  m = fresh(); p.x = 300 - 80; startMove(m, 'grapple'); p.hp = 300;
  let held = 0, slammed = 0, smashParried = 0, hpAfterSlam = 0, minY = G, ctrlAt = -1, slamF = -1;
  for (let f = 0; f < 400; f++) {
    st = 'play';
    if (p.grab && p.grab.min) { held = 1; minY = Math.min(minY, p.y); }
    const hp0 = p.hp; step();
    if (held && !p.grab && !slammed) { slammed = 1; slamF = f; hpAfterSlam = p.hp; }
    if (slammed && ctrlAt < 0 && p.hs <= 0) ctrlAt = f;
    if (slammed && m.mi === 5) break;
    if (slammed && f > slamF + 8) { /* player recovers */ }
    if (m.mv !== 'grapple' && !held) break;
  }
  if (!held) throw new Error('full grapple never caught Dante');
  if (!(minY < G - 40)) throw new Error('Dante must be lifted off the floor (min y ' + minY + ')');
  if (!slammed || !(hpAfterSlam < 300)) throw new Error('Dante must be slammed into the floor and hurt');
  console.log('Attack 2 lift + ground slam -> ok (lifted to y ' + minY.toFixed(0) + ', hp ' + hpAfterSlam.toFixed(0) + ')');

  // the smash: parryable, with Dante free to act before it lands
  m = fresh(); p.x = 300 - 80; startMove(m, 'grapple'); let parried = 0, controlBefore = -1, smashF = -1;
  for (let f = 0; f < 500; f++) {
    st = 'play';
    if (m.mi === 5 && smashF < 0) smashF = f;
    if (slamF >= 0 || (p.hs <= 0 && m.mi === 4 && controlBefore < 0)) { controlBefore = controlBefore < 0 ? f : controlBefore; }
    if (m.mi === 4 && p.hs <= 0 && !p.grab && m.mt > 30 && !p.parry) p.parry = 10; // parry just before the smash
    const hpb = p.hp; step();
    if (m.stagger > 0) { parried = 1; break; }
  }
  if (controlBefore < 0) throw new Error('Dante must regain control before the smash');
  if (!parried) throw new Error('the hammer smash after the grab must be parryable');
  console.log('Attack 2 smash -> ok (control returns, parry staggers)');
  m = fresh(); p.x = 300 - MN_IX; p.hp = 300; m.mv = 'grapple'; minSlam(m, 1.45, 1.4); if (!(p.hp < 300)) throw new Error('unparried smash must hurt');

  // ---- Attack 3: quake ----
  m = fresh(); p.x = 200; minQuake(m);
  const stones = pj.filter(o => o.pk === 'mdebris');
  if (stones.length !== 10) throw new Error('quake must drop exactly 10 stones, got ' + stones.length);
  if (!stones.every(o => o.np && o.stun > 0)) throw new Error('stones cannot be parried and must stun');
  if (!stones.some(o => Math.abs(o.x - p.x) < 20)) throw new Error('some stones must be aimed at Dante');
  if (!stones.every(o => o.dl > 0)) throw new Error('every stone must be telegraphed (marker delay)');
  // standing still: stunned, then protected
  p.hp = 300; let stunSeen = 0, hits = 0, lastHp = 300, maxStun = 0;
  run(260, () => { if (p.hp < lastHp) { hits++; lastHp = p.hp; } if (p.stun > maxStun) maxStun = p.stun; if (p.stun > 0) stunSeen++; });
  if (!hits) throw new Error('standing under the stones must hurt');
  if (!(maxStun >= 50 && maxStun <= 60)) throw new Error('a stone hit must stun for about 0.9 s, got ' + maxStun);
  if (pj.some(o => o.pk === 'mdebris')) throw new Error('stones must clear after landing');
  console.log('Attack 3 quake -> ok (10 stones, marked, stun ' + maxStun + ' frames, ' + hits + ' hits taken)');
  // stunned Dante cannot act
  m = fresh(); p.hp = 300; minStun(54); p.parry = 0;
  let acted = 0; run(40, () => { P[SET.keys.atk] = 1; P[SET.keys.parry] = 1; }); if (p.atk > 0 || p.parry > 0) acted = 1;
  if (acted) throw new Error('a stunned Dante must not attack or parry');
  // dodge: moving away from marked spots avoids damage
  m = fresh(); p.hp = 300; p.x = 200; minQuake(m); pj = pj.filter(o => o.pk === 'mdebris').map(o => { o.x = 420 + (o.x % 20); return o; });
  run(260); if (p.hp !== 300) throw new Error('standing clear of the marked stones must avoid damage');
  // parry does not reflect stones
  m = fresh(); p.hp = 300; p.x = 200; pj = [{ x: 200, y: 100, vx: 0, vy: 5, dm: 5, l: 100, rw: 12, np: 1, rn: 1, dl: 0, pk: 'mdebris', stun: 54, seed: 3 }]; p.parry = 10; run(30);
  if (pj.some(o => o.ref)) throw new Error('stones must not be reflectable');
  console.log('Attack 3 -> ok (stun locks actions, dodge works, no reflect)');

  // ---- GUILTY ----
  m = fresh(); m.mv = 'judge'; m.mi = 1; m.mt = 0; m.cmb = []; minJudge(m);
  if (!(p.grab && p.grab.judge)) throw new Error('judgement must bind Dante');
  // resisted: mash attack
  let resisted = 0;
  for (let f = 0; f < 200; f++) { st = 'play'; if (f % 6 === 0) P[SET.keys.atk] = 1; step(); if (!p.grab) { resisted = 1; break; } }
  if (!resisted || p.guilty > 0) throw new Error('mashing attack must resist the judgement (guilty ' + p.guilty + ')');
  if (m.stagger > 0) throw new Error('resisting must not stagger Minos');
  console.log('GUILTY resisted by mashing -> ok');
  // failed: no input
  m = fresh(); m.mv = 'judge'; m.mi = 1; m.mt = 0; m.cmb = []; minJudge(m);
  let failF = -1; for (let f = 0; f < 260; f++) { st = 'play'; step(); if (!p.grab) { failF = f; break; } }
  if (!(p.guilty > 0 && p.guilty <= 600 && p.guilty > 590)) throw new Error('failing must make Dante guilty for 10 s, got ' + p.guilty);
  if (p.hp < p.mhp) throw new Error('GUILTY itself must not deal damage');
  console.log('GUILTY failed -> ok (guilty ' + p.guilty + ' frames after ' + failF + ')');
  // guilty: no damage
  m.stagger = 0; m.mv = 0; const mhp = m.hp; p.x = m.x - 30; p.f = 1; p.w = FIST; p.cd = 0; p.hs = 0; p.grab = null; p.inv = 0;
  for (let i = 0; i < 4; i++) { p.cd = 0; p.hitDone = 0; resolveAttack(false); }
  if (m.hp !== mhp) throw new Error('guilty Dante must not damage Minos');
  p.hitDone = 0; resolveAttack(true); if (m.hp !== mhp) throw new Error('guilty plunge must not damage Minos');
  m.bn = 100; for (let i = 0; i < 90; i++) { st = 'play'; step(); } if (m.hp !== mhp) throw new Error('burn must not damage a Minos judging Dante');
  // guilty: no parry
  p.parry = 0; P[SET.keys.parry] = 1; st = 'play'; step(); if (p.parry > 0) throw new Error('guilty Dante must not be able to parry');
  m.rec = 9999; p.inv = 0; p.parry = 0; p.x = m.x - MN_IX; p.hp = 300; P[SET.keys.parry] = 1; st = 'play'; step(); minSlam(m, 1.3, 1.2); if (!(p.hp < 300)) throw new Error('guilty Dante is hit by the slam (no parry)');
  console.log('GUILTY effect -> ok (no damage, no burn, no parry)');
  // expires after 10 s, then damage works again
  let g0 = p.guilty; run(g0 + 2, () => { m.rec = 9999; p.hp = p.mhp = 300; p.inv = 0; });
  if (p.guilty !== 0) throw new Error('guilty must expire');
  p.x = m.x - 30; p.f = 1; p.hs = 0; p.hitDone = 0; resolveAttack(false); if (!(m.hp < mhp)) throw new Error('after Guilty expires Dante must be able to hurt Minos again');
  console.log('GUILTY expires after 10 s -> ok');

  // ---- scheduling: judge is cast, does not stack, plus every attack appears ----
  m = fresh(); m.gCd = 0; p.hp = p.mhp = 1e6;
  const seen = new Set();
  for (let f = 0; f < 60 * 240; f++) {
    st = 'play'; m.rec = Math.min(m.rec, 30); if (m.mv) seen.add(m.mv); if (p.grab && p.grab.judge) { p.grab.prog = 100; }
    p.x = 180 + (f % 120); p.inv = 0; if (p.hp < 9e5) p.hp = 1e6; step();
    if (m.dead) break;
  }
  for (const mv of ['slam', 'punch', 'grapple', 'quake', 'judge']) if (!seen.has(mv)) throw new Error('Minos never used ' + mv);
  console.log('Minos AI uses all five moves -> ok');

  // enraged
  m = fresh(); m.hp = m.mh * 0.3; hit(m, 1, 0); hitstop = 0; step(); if (!m.rg) throw new Error('Minos must enrage below 40%');
  console.log('Minos enrage -> ok');

  // ---- killable at any max HP, and shatter ----
  for (const mhp of [1001, 777, 5]) {
    m = fresh(); m.mh = mhp; m.hp = mhp; p.hp = p.mhp = 1e6; let g = 0;
    while (!m.dead && m.hp > 0 && g++ < 600) { m.stagger = 0; hit(m, g % 7 === 0 ? 900 : 1, 0); for (let k = 0; k < 3; k++) { st = 'play'; step(); } }
    if (!(m.hp <= 0 || m.dead)) throw new Error('Minos is unkillable at max HP ' + mhp);
  }
  m = fresh(); p.hp = p.mhp = 300; shat = []; hit(m, 99999, 0);
  if (!m.dead) throw new Error('Minos must die');
  if (shat.length !== 1) throw new Error('death must start the marble shatter');
  if (hitstop < 30) throw new Error('death should freeze the world while the statue cracks');
  let burstF = -1; for (let f = 0; f < 120; f++) { st = 'play'; step(); if (shat[0] && shat[0].burst && burstF < 0) burstF = f; draw(); }
  if (burstF < 0) throw new Error('the statue must burst into shards');
  if (adUnlock !== 1) throw new Error('killing Minos must still unlock Air Dash');
  for (let f = 0; f < 400; f++) { st = 'play'; step(); draw(); }
  if (shat.length) throw new Error('shards should fade away');
  console.log('Minos death shatter -> ok (bursts at step ' + burstF + ', Air Dash unlocked)');

  // boss rush entry and bestiary strings
  startBossRush(3); if (!en.find(e => e.min)) throw new Error('boss rush slot 4 must be Minos'); 
  console.log('Minos boss rush -> ok');
}`, ctx);

console.log('MINOS TESTS PASSED');
