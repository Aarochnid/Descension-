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

// Argenti's dodge and parry. Checks: phase I never defends; dodge/parry negate damage; the reaction window matters; Violence reads faster and better;
// and the anti-spam guarantees (once per swing, only from neutral, cooldowns, tiredness, no stuck guard, he can always be hit, no unavoidable riposte).
vm.runInContext(`{
  const spawn = (lv, arg) => {
    diff = 'normal'; load(lv, 1, 0);
    const b = en.find(e => e.boss);
    if (arg === 3) { b.hp = b.mh * 0.45; for (let i = 0; i <= NES_CUT; i++) stepE(b); }
    if (b.arg !== arg) throw new Error('expected arg ' + arg + ' got ' + b.arg);
    p.hp = p.mhp = 1e6; p.inv = 0; p.hs = 0; p.atk = 0; p.parry = 0; p.guard = 0; p.cd = 0; p.vx = 0; p.vy = 0; p.y = G; p.plunge = 0;
    b.dfc = 0; b.rec = 30; b.mv = 0; b.cmb = []; b.x = 300; b.f = -1; b.stagger = 0;
    p.x = 270; p.f = 1; p.w = FIST;
    return b;
  };
  const swing = () => { p.cd = 0; p.hs = 0; p.atk = 0; atk(); };
  const near = b => { const s = Math.sign(b.x - p.x) || 1; p.x = Math.max(20, Math.min(LW - 20, b.x - s * 30)); p.f = s; };

  // ---- Phase I (Unknown Inhabitant) never defends ----
  let b = spawn(45, 1), landed = 0, swings = 0;
  for (let f = 0; f < 2400; f++) {
    st = 'play'; p.hp = p.mhp = 1e6; p.inv = 0; near(b);
    if (f % 9 === 0 && p.atk <= 0) { swing(); swings++; }
    const hp0 = b.hp; step(); if (b.hp < hp0) landed++;
    b.hp = b.mh;
    if (b.pry > 0 || b.dgi > 0 || b.mv === 'parry' || b.mv === 'dodge' || b.mv === 'vanish') throw new Error('Phase I must not defend');
  }
  if (landed < swings * 0.6) throw new Error('Phase I should be hit by most swings (' + landed + '/' + swings + ')');
  console.log('Phase I never defends -> ok (' + landed + '/' + swings + ' swings landed)');

  // ---- forced mechanics ----
  b = spawn(50, 2); b.dfc = 99999; b.pry = 10; let hp0 = b.hp; p.combo = 1; p.comboT = 20; swing(); b.hitstopSafe = 1;
  for (let i = 0; i < 8; i++) { st = 'play'; hitstop = 0; step(); b.pry = Math.max(b.pry, 1); }
  if (b.hp !== hp0) throw new Error('a parried swing must not damage Argenti');
  if (!(p.hs >= 40)) throw new Error('a parried Dante must be staggered for about 1 second, hs=' + p.hs);
  if (p.combo !== 0) throw new Error('a parry resets Dante\\'s combo');
  b = spawn(50, 2); b.dfc = 99999; b.dgi = 12; hp0 = b.hp; swing(); for (let i = 0; i < 8; i++) { st = 'play'; hitstop = 0; step(); b.dgi = Math.max(b.dgi, 1); }
  if (b.hp !== hp0) throw new Error('a dodged swing must not damage Argenti');
  // a plunge cannot be parried
  b = spawn(50, 2); b.dfc = 99999; b.pry = 30; hp0 = b.hp; p.y = G - 30; p.x = b.x; p.plunge = 1; p.vy = 9.8; p.atkDir = 'down'; p.hitDone = 0; resolveAttack(true);
  if (!(b.hp < hp0)) throw new Error('parry stance must not stop a plunge');
  console.log('Forced parry / dodge / plunge -> ok');

  // ---- reaction window: fast reactions beat the swing, slow ones are too late ----
  const trial = (arg, delay) => {
    let prev = JSON.stringify(ARG_DEF[arg].delay), blocked = 0, n = 0;
    ARG_DEF[arg].delay = delay;
    const chance = ARG_DEF[arg].chance; ARG_DEF[arg].chance = 1; ARG_DEF_K.normal = 1.5;
    for (let t = 0; t < 40; t++) {
      b = spawn(arg === 2 ? 50 : 70, arg); b.dfc = 0; b.seen = p.aid | 0;
      const hp1 = b.hp; swing(); n++;
      for (let i = 0; i < 12; i++) { st = 'play'; hitstop = 0; step(); }
      if (b.hp === hp1) blocked++;
    }
    ARG_DEF[arg].delay = JSON.parse(prev); ARG_DEF[arg].chance = chance; ARG_DEF_K.normal = 1;
    return blocked / n;
  };
  const fast = trial(2, [0, 0]), slow = trial(2, [8, 0]);
  if (fast < 0.75) throw new Error('an instant reaction must beat the swing, got ' + fast);
  if (slow > 0.1) throw new Error('a reaction after the hit lands must be too late, got ' + slow);
  console.log('Reaction window -> ok (instant ' + fast + ', too late ' + slow + ')');

  // ---- anti-spam: Dante swings as fast as he can, Argenti at his most reactive ----
  const stress = (arg, lv, force) => {
    b = spawn(lv, arg);
    const D = ARG_DEF[arg], save = { chance: D.chance, delay: D.delay };
    if (force) { D.chance = 0.95; D.delay = [0, 0]; ARG_DEF_K.normal = 1.2; }
    const starts = [], perSwing = new Map(); let guardRun = 0, maxGuardRun = 0, landed = 0, swings = 0, maxTired = 0;
    const origStart = argDefStart;
    argDefStart = function (e, k) { const was = e.mv; origStart(e, k); if (!was && e.mv && ARG_M[e.mv].def) { starts.push(frameNo); perSwing.set(p.aid, (perSwing.get(p.aid) || 0) + 1); if (e.mv !== 'parry' && e.mv !== 'dodge' && e.mv !== 'vanish') throw new Error('bad defensive move ' + e.mv); } };
    let frameNo = 0, lastParry = -999, minGap = 999, hpBefore = 0;
    const origHit = argHit;
    argHit = function (e, r, m, both) { const h = p.hp; origHit(e, r, m, both); if (p.hp < h && lastParry > 0) { if (!e.ripOn) minGap = Math.min(minGap, frameNo - lastParry); lastParry = -999; } };
    for (frameNo = 0; frameNo < 6000; frameNo++) {
      st = 'play'; p.hp = p.mhp = 1e6; hitstop = 0; near(b);
      if (p.grab) { if (frameNo % 6 === 0) P[SET.keys.atk || DEF_KEYS.atk] = 1; }  // coiled: mash free like a player would
      else if (frameNo % 8 === 0 && p.atk <= 0 && p.cd <= 0 && p.hs <= 0 && b.y >= G - 20) { swing(); swings++; } // (a hovering jump slash is out of reach of ground swings)
      const bh = b.hp, ph = p.hp, hsBefore = p.hs; step();
      if (b.hp < bh) landed++;
      if (b.hp < b.mh * 0.5) b.hp = b.mh;
      if (p.hs > hsBefore + 30 && b.arg) lastParry = frameNo;                       // Dante was just parried
      
      guardRun = (b.pry > 0 || b.mv === 'parry') ? guardRun + 1 : 0; maxGuardRun = Math.max(maxGuardRun, guardRun);
      maxTired = Math.max(maxTired, b.tire);
      if (b.dead) throw new Error('boss died');
      if (!Number.isFinite(b.x) || b.x < 0 || b.x > LW) throw new Error('bad position ' + b.x);
    }
    argDefStart = origStart; argHit = origHit; D.chance = save.chance; D.delay = save.delay; ARG_DEF_K.normal = 1;
    // calm down: nothing may be left stuck on
    for (let f = 0; f < 240; f++) { st = 'play'; p.x = 20; p.atk = 0; p.hp = p.mhp = 1e6; hitstop = 0; step(); }
    if (b.pry > 0 || b.dgi > 0 || b.rqT >= 0) throw new Error('defence left stuck on: pry ' + b.pry + ' dgi ' + b.dgi + ' rq ' + b.rqT);
    const cycle = D.lock * (D.lim - 1) + D.tired, maxStarts = Math.ceil(6000 / cycle) * D.lim + D.lim;
    if (starts.length > maxStarts) throw new Error('arg ' + arg + ': ' + starts.length + ' defences in 6000 frames exceeds the cap ' + maxStarts);
    const worst = Math.max(0, ...perSwing.values());
    if (worst > 1) throw new Error('arg ' + arg + ': defended one swing ' + worst + ' times');
    if (maxGuardRun > D.stance + 40) throw new Error('arg ' + arg + ': guard stayed up ' + maxGuardRun + ' frames');
    if (!(maxTired > 0) && force) throw new Error('arg ' + arg + ': never tired even when forced');
    if (landed / swings < 0.2) throw new Error('arg ' + arg + ': only ' + landed + '/' + swings + ' swings landed; Argenti is too hard to hit');
    if (minGap < 70) throw new Error('arg ' + arg + ': Dante was hit ' + minGap + ' frames after being parried (must be avoidable)');
    return { starts: starts.length, cap: maxStarts, swings, landed: landed, hitRate: Math.round(landed / swings * 100) + '%', maxGuardRun, minGapAfterParry: minGap };
  };
  for (const [arg, lv] of [[2, 50], [3, 70]]) {
    console.log('Argenti arg ' + arg + ' normal  ->', JSON.stringify(stress(arg, lv, false)));
    console.log('Argenti arg ' + arg + ' worst   ->', JSON.stringify(stress(arg, lv, true)));
  }

  // ---- Violence reads Dante better and faster than Wrath 10 ----
  const rate = arg => { let blocked = 0, n = 0; for (let t = 0; t < 400; t++) { b = spawn(arg === 2 ? 50 : 70, arg); b.dfc = 0; b.seen = p.aid | 0; const h = b.hp; swing(); n++; for (let i = 0; i < 12; i++) { st = 'play'; hitstop = 0; step(); } if (b.hp === h) blocked++; } return blocked / n; };
  const r2 = rate(2), r3 = rate(3);
  if (!(r3 > r2 + 0.15)) throw new Error('Violence should defend far more swings than Wrath 10 (' + r3 + ' vs ' + r2 + ')');
  if (!(ARG_DEF[3].delay[0] + ARG_DEF[3].delay[1] <= 3 && ARG_DEF[2].delay[0] >= 3)) throw new Error('Violence must react faster');
  if (!(ARG_DEF[3].cdP < ARG_DEF[2].cdP && ARG_DEF[3].stance <= ARG_DEF[2].stance)) throw new Error('Violence should be quicker and more nimble');
  console.log('Violence reads better -> ok (blocks ' + Math.round(r3 * 100) + '% of first swings vs ' + Math.round(r2 * 100) + '% in Wrath 10)');

  // ---- takeover resets the defence ----
  b = spawn(70, 3); if (b.dfc < 30 && b.rqT !== -1) throw new Error('takeover must start with a grace period');
}`, ctx);
console.log('ARGENTI DEFENSE TESTS PASSED');
