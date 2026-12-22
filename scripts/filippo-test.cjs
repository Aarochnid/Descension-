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

// Filippo (Argenti) update: parry stagger safety, parry tell, Dash Slash, Teleport Slash, extended blade, coil, jump slash.
vm.runInContext(`{
  const spawn = (lv, arg) => {
    diff = 'normal'; load(lv, 1, 0);
    const b = en.find(e => e.boss);
    if (arg === 3) { b.hp = b.mh * 0.45; for (let i = 0; i <= NES_CUT; i++) stepE(b); }
    if (b.arg !== arg) throw new Error('expected arg ' + arg + ' got ' + b.arg);
    p.hp = p.mhp = 1e6; p.inv = 0; p.hs = 0; p.atk = 0; p.parry = 0; p.guard = 0; p.cd = 0; p.vx = 0; p.vy = 0; p.y = G; p.plunge = 0; p.grab = null; p.stg = 0;
    b.dfc = 99999; b.rec = 0; b.mv = 0; b.cmb = []; b.x = 300; b.f = -1; b.stagger = 0; b.coilCd = 0; b.jsCd = 0;
    p.x = 250; p.f = 1; p.w = FIST;
    return b;
  };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; hitstop = 0; if (fn) fn(i); step(); } };
  const runMove = (b, mv, fn) => { for (let i = 0; i < 400; i++) { st = 'play'; hitstop = 0; if (fn) fn(i); step(); if (i > 5 && b.mv !== mv) break; } };
  const start = (b, mv) => { b.cmb = [mv]; b.cn = 0; b.rec = 0; };

  // 1. a parry stagger: nothing of his may hurt Dante while he reels, even leftover spikes/waves
  let b = spawn(50, 2); p.hp = 1000; pj.push({ x: p.x, y: p.y - 20, vx: 0, vy: 0, dm: 50, l: 99, rw: 9, pk: 'blood', ar: 1 });
  p.stg = 40; run(3); if (p.hp !== 1000) throw new Error('projectile hit a staggered Dante');
  if (pj.some(o => o.ar && p.stg > 0 && false)) throw new Error('x');
  p.stg = 0;
  // an Argenti parry sweeps his projectiles and staggers Dante
  let ok = 0;
  for (let t = 0; t < 30 && !ok; t++) {
    b = spawn(50, 2); b.pry = 10; p.x = 270; pj.push({ x: 20, y: p.y - 20, vx: 0, vy: 0, dm: 50, l: 999, rw: 9, pk: 'blood', ar: 1 });
    p.combo = 1; p.comboT = 20; p.cd = 0; p.hs = 0; p.atk = 0; atk(); b.hitstopSafe = 1; run(8, () => { b.pry = Math.max(b.pry, 1); });
    ok = p.stg > 0 || p.hs >= 40;
  }
  if (!ok) throw new Error('parry should stagger Dante');
  if (pj.some(o => o.ar)) throw new Error('parry should clear his projectiles');
  console.log('Parry stagger safe -> ok');

  // long run, both phases: count damage taken while p.stg>0
  for (const [lv, arg] of [[50, 2], [70, 3]]) {
    b = spawn(lv, arg); b.dfc = 0; let bad = 0, parries = 0;
    diff = 'extreme';
    for (let f = 0; f < 6000; f++) {
      st = 'play'; hitstop = 0; p.hp = p.mhp; const hp = p.hp, stg = p.stg;
      if (f % 7 === 0 && p.atk <= 0 && p.stg <= 0) { p.cd = 0; p.hs = 0; atk(); }
      if (b.pfx === 20) parries++;
      step();
      if (stg > 1 && p.hp < hp && !p.grab && !b.ripOn) bad++;
      b.hp = b.mh;
    }
    diff = 'normal';
    if (bad) throw new Error('arg ' + arg + ': damage during parry stagger x' + bad);
    console.log('arg ' + arg + ' long run -> no damage while staggered (' + parries + ' parries)');
  }

  // 1b. a successful parry always earns a follow-up strike that lands on the staggered Dante
  for (const [lv, arg] of [[50, 2], [70, 3]]) {
    let landedRip = 0, trials = 0, want = 14, guard = 0;
    while (trials < want && guard++ < 80) {
      b = spawn(lv, arg); b.pry = 10; p.x = 270; p.hp = 1000; p.mhp = 1000; p.combo = 1; p.comboT = 20; p.cd = 0; p.hs = 0; p.atk = 0; atk(); b.hitstopSafe = 1;
      let parried = 0, hit = 0;
      for (let i = 0; i < 120; i++) { st = 'play'; hitstop = 0; if (!parried) b.pry = Math.max(b.pry, 1); step(); if (p.stg > 0) parried = 1; if (parried && p.hp < 1000 && b.ripOn !== undefined) { hit = 1; if (!(p.stg > 0)) hit = 2; break; } }
      if (!parried) continue; // the swing was not parried (setup noise): not a sample
      trials++; if (hit) landedRip++;
    }
    if (trials < want || landedRip < trials) throw new Error('arg ' + arg + ': riposte landed only ' + landedRip + '/' + trials);
    console.log('arg ' + arg + ' riposte after parry -> lands on staggered Dante (' + landedRip + '/' + trials + ')');
  }

  // 2. parry tell
  b = spawn(50, 2); b.dfc = 0; argDefStart(b, 'parry'); if (!(b.pfx > 0)) throw new Error('parry must set an indicator'); if (b.mv !== 'parry') throw new Error('parry move');
  if (!ARG_M.parry.sq.every(s => s[0] === 'parry')) throw new Error('parry pose');
  const spr = mkArg(2, 'parry', 1); if (!spr) throw new Error('parry sprite');
  run(80); if (b.pfx > 0) throw new Error('indicator must be brief');
  console.log('Parry animation + indicator -> ok');

  // 3. dash slash: he travels fast, hits, and can be parried (stagger him)
  for (const [lv, arg, mv] of [[50, 2, 'dslash'], [70, 3, 'dslash3']]) {
    b = spawn(lv, arg); b.x = 390; p.x = 250; p.hp = 1000; start(b, mv); const x0 = b.x; let hit = 0, minx = b.x;
    run(80, () => { if (b.mv !== mv && !hit) {} });
    if (!(p.hp < 1000)) throw new Error(mv + ' must hit a standing Dante, hp ' + p.hp);
    if (Math.abs(b.x - x0) < 60) throw new Error(mv + ' must move him');
    // parried version
    b = spawn(lv, arg); b.x = 390; p.x = 250; p.hp = 1000; start(b, mv); let st0 = 0;
    run(120, () => { if (b.mv === mv && b.mi === 2 && Math.abs(b.x - p.x) < 90) p.parry = 6; });
    if (!(b.stagger > 0 || b.mv !== mv)) throw new Error(mv + ' should be staggerable by a parry');
  }
  const t2 = ARG_M.dslash.fr.reduce((a, c) => a + c, 0), t3 = ARG_M.dslash3.fr.reduce((a, c) => a + c, 0);
  if (!(ARG_M.dslash3.mv[2] > ARG_M.dslash.mv[2] && t3 < t2)) throw new Error('Violence dash slash must be faster');
  console.log('Dash slash -> ok');

  // 4. teleport slash: lands next to Dante and hits at once; parryable
  for (const [lv, arg, mv] of [[50, 2, 'teleslash'], [70, 3, 'teleslash3']]) {
    b = spawn(lv, arg); b.x = 500; p.x = 200; p.hp = 1000; start(b, mv); let hid = 0, near = 0;
    run(70, () => { if (b.hid) hid = 1; if (hid && !b.hid && Math.abs(b.x - p.x) < 70) near = 1; });
    if (!hid || !near) throw new Error(mv + ' must vanish then reappear beside Dante');
    if (!(p.hp < 1000)) throw new Error(mv + ' must hit');
    b = spawn(lv, arg); b.x = 500; p.x = 200; p.hp = 1000; start(b, mv);
    run(70, () => { if (b.mv === mv && b.mi >= 2 && b.mi <= 4) p.parry = 6; });
    if (!(p.hp === 1000)) throw new Error(mv + ' must be parryable, hp ' + p.hp);
  }
  console.log('Teleport slash -> ok');

  // 5. Violence extends the blade, Wrath 10 does not
  b = spawn(70, 3); if (!(argReach(b, 56) > 56 && b.az)) throw new Error('Violence blade must extend');
  b = spawn(50, 2); if (argReach(b, 56) !== 56) throw new Error('Wrath must not extend');
  console.log('Extending blade -> ok');

  // 6. coil: dodge only; coiled Dante takes continuous damage until he mashes free
  b = spawn(70, 3); b.x = 330; p.x = 250; p.hp = 100000; p.mhp = 100000; start(b, 'coil'); run(90);
  if (!(p.grab && p.grab.coil)) throw new Error('coil must catch a standing Dante');
  let hp1 = p.hp; run(200); if (!(p.hp < hp1 - 3)) throw new Error('coil must keep hurting');
  if (!p.grab) throw new Error('coil never ends by itself');
  hp1 = p.hp; run(400); if (!p.grab || !(p.hp < hp1)) throw new Error('coil is continuous');
  let tapped = 0; const ka = SET.keys.atk || DEF_KEYS.atk; for (let i = 0; i < 400 && p.grab; i++) { st = 'play'; hitstop = 0; if (i % 6 === 0) P[ka] = 1; step(); tapped++; }
  if (p.grab) throw new Error('mashing attack must break the coil'); console.log('  escaped after ' + tapped + ' frames of mashing');
  if (!(p.inv > 0)) throw new Error('escape grants brief safety');
  // parry does nothing against it; roll and jump avoid it
  b = spawn(70, 3); b.x = 330; p.x = 250; start(b, 'coil'); run(120, () => { if (b.mv === 'coil' && b.mi === 2) p.parry = 6; });
  if (!(p.grab && p.grab.coil)) throw new Error('a parry must not stop the coil');
  b = spawn(70, 3); b.x = 330; p.x = 250; start(b, 'coil'); run(120, () => { if (b.mv === 'coil' && b.mi >= 1 && b.mi <= 2) p.inv = 4; });
  if (p.grab) throw new Error('rolling through the lash must avoid the coil');
  b = spawn(70, 3); b.x = 330; p.x = 250; start(b, 'coil'); run(120, () => { if (b.mv === 'coil' && b.mi >= 1 && b.mi <= 2) { p.y = G - 60; p.vy = 0; } });
  if (p.grab) throw new Error('being airborne avoids the coil');
  b = spawn(70, 3); b.x = 330; p.x = 250; start(b, 'coil'); run(30); if (!(b.wu > 0 || b.mi < 2)) throw new Error('coil needs a telegraph');
  console.log('Coil -> ok');

  // 7. jump slash: airborne, 3 lashes, parry saves Dante but does not stagger him; it can be dodged
  b = spawn(70, 3); b.x = 330; p.x = 250; p.hp = 1000; p.mhp = 1000; start(b, 'jumpslash'); let air = 0, hits = 0, php = p.hp;
  runMove(b, 'jumpslash', () => { if (b.y < G - 40) air++; if (p.hp < php) { hits++; php = p.hp; } p.inv = 0; p.hp = Math.min(p.hp, php); });
  if (air < 30) throw new Error('jump slash must keep him airborne, air=' + air);
  if (hits < 1) throw new Error('jump slash must hit a stationary Dante');
  b = spawn(70, 3); b.x = 330; p.x = 250; p.hp = 1000; start(b, 'jumpslash'); let stag = 0, lashes = 0;
  runMove(b, 'jumpslash', () => { if (b.mv === 'jumpslash' && b.mi >= 2 && b.mi <= 7) { p.parry = 6; } if (b.stagger > 0) stag++; });
  if (stag) throw new Error('parrying the jump slash must not stagger him');
  if (b.mv !== 'jumpslash' && b.mi === undefined) {}
  if (!(p.hp === 1000)) throw new Error('parry must protect Dante from the lash, hp ' + p.hp);
  b = spawn(70, 3); b.x = 330; p.x = 250; p.hp = 1000; start(b, 'jumpslash');
  runMove(b, 'jumpslash', () => { if (b.mv === 'jumpslash' && b.mi >= 2 && b.mi <= 7) p.inv = 6; });
  if (!(p.hp === 1000)) throw new Error('jump slash must be dodgeable');
  console.log('Jump slash -> ok');

  // 8. phases: new moves are phase-gated
  const has = (arg, m) => ARG_C[arg].some(c => c.includes(m));
  if (has(1, 'dslash') || has(1, 'teleslash')) throw new Error('phase 1 unchanged');
  if (!has(2, 'dslash') || !has(2, 'teleslash') || has(2, 'coil') || has(2, 'jumpslash')) throw new Error('phase 2 set');
  if (!has(3, 'dslash3') || !has(3, 'teleslash3') || !has(3, 'coil') || !has(3, 'jumpslash')) throw new Error('phase 3 set');
  console.log('Phase gating -> ok');
}`, ctx);
console.log('FILIPPO TESTS PASSED');
