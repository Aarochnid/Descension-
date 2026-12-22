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

// Circle VII bosses: the Minotaur (trial 65) and Nessus (trial 70), with Argenti's entrance.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; paused = 0; if (fn) fn(i); step(); if (st === 'dead') break; } };
  const bossAt = (lv0, keepHp) => { diff = 'normal'; kitReset(); load(lv0, 1, 0); pj = []; p.hp = p.mhp = 99999; p.x = 160; p.y = G; p.vy = 0; p.inv = 0; p.f = 1; st = 'play'; paused = 0; const b = en.find(e => e.boss); b.rec = 9999; b.cmb = []; return b; };
  const force = (b, mv) => { b.rec = 0; b.cmb = [mv]; b.apT = 999; };
  const hpLoss = fn => { const h = p.hp; fn(); return h - p.hp; };

  for (const ps of Object.keys(MNT_P)) for (let f = 0; f < 4; f++) if (!mkMnt(ps, f).cv) throw new Error('minotaur sprite ' + ps);
  for (const ps of Object.keys(NES_P)) for (let f = 0; f < 4; f++) if (!mkNes(ps, f).cv) throw new Error('nessus sprite ' + ps);
  if (!mkNesTorso().cv) throw new Error('torso sprite');
  console.log('Sprites -> ok');

  let b = bossAt(65);
  if (!b.mnt || b.bossName !== 'The Minotaur') throw new Error('trial 65 must be the Minotaur (' + b.bossName + ')');
  if (!(b.h > 70)) throw new Error('the Minotaur is a large boss');

  // gore: dodge only (a parry does not stop it)
  b = bossAt(65); b.x = 420; force(b, 'gore');
  run(200, () => { if (b.mv === 'gore' && b.mi === 1 && Math.abs(p.x - b.x) < 60) p.parry = 8; });
  if (!b.goreHit) throw new Error('gore must hit through a parry');
  b = bossAt(65); b.x = 420; force(b, 'gore');
  run(200, () => { if (b.mv === 'gore' && b.mi === 1 && Math.abs(p.x - b.x) < 50 && !p.roll) { p.roll = 20; p.inv = 20; } });
  if (b.goreHit) throw new Error('a roll must dodge the gore');
  console.log('Gore: unparryable, dodged by a roll -> ok');

  // smash: parried -> no spikes; not parried -> two delayed spikes
  b = bossAt(65); b.x = 220; force(b, 'smash');
  run(80, () => { if (b.mv === 'smash' && b.mi === 0 && b.mt > 25) { p.parry = 10; p.inv = 0; } });
  if (pj.some(o => o.pk === 'mspike')) throw new Error('a parried smash must raise no spikes');
  if (!(b.stagger > 0)) throw new Error('a parried smash staggers');
  b = bossAt(65); b.x = 220; force(b, 'smash'); let spikes = 0;
  run(90, () => { spikes = Math.max(spikes, pj.filter(o => o.pk === 'mspike').length + (b.sp1 === 0 && b.mv !== 'smash' ? 0 : 0)); });
  const made = []; b = bossAt(65); b.x = 220; force(b, 'smash'); run(100, () => { for (const o of pj) if (o.pk === 'mspike' && !made.includes(o)) made.push(o); });
  if (made.length !== 2) throw new Error('an unparried smash raises 2 spikes (' + made.length + ')');
  if (!made.every(o => o.np)) throw new Error('spikes are dodge only');
  console.log('Smash: parry cancels spikes, else 2 delayed spikes -> ok');

  // leap: grounded and near -> launched + follow-up; jumping -> neither
  b = bossAt(65); b.x = 300; force(b, 'leap'); let air = 0; const d1 = hpLoss(() => run(160, () => { if (p.y < G - 30) air = 1; p.parry = 0; }));
  if (!air) throw new Error('the landing must throw Dante into the air');
  if (!(d1 > b.dm * 1.5)) throw new Error('the follow-up swing must land heavy damage (' + d1 + ')');
  b = bossAt(65); b.x = 300; force(b, 'leap'); let launched = 0;
  const d2 = hpLoss(() => run(160, () => { if (b.mv === 'leap' && b.mi === 1 && b.jt > 36 && p.y >= G) { p.vy = -7; p.y = G - 1; } if (b.launched) launched = 1; }));
  if (launched || d2 > 0) throw new Error('jumping at the landing avoids the launch and the follow-up (' + d2 + ')');
  console.log('Leap: launch + guaranteed swing, jump avoids both -> ok');

  b = bossAt(65); b.hp = b.mh * 0.4; b.rec = 0; b.cmb = ['smash']; run(2); if (!(b.asp < 1)) throw new Error('below half health he is faster');
  b = bossAt(65); b.hp = 1; hit(b, 50, false); run(60); if (!vioDead.some(z => z.k === 'mnt')) throw new Error('the Minotaur must collapse');
  console.log('Low-health speed and collapse -> ok');

  // Nessus
  b = bossAt(70);
  if (!b.nes || b.bossName !== 'Nessus') throw new Error('trial 70 must be Nessus (' + b.bossName + ')');
  b.x = 420; force(b, 'volley'); let shots = 0; run(150, () => { shots = Math.max(shots, pj.filter(o => o.ne).length); p.x = 60; });
  const vol = []; b = bossAt(70); b.x = 420; force(b, 'volley'); run(150, () => { p.x = 40; p.inv = 999; for (const o of pj) if (o.ne && !vol.includes(o)) vol.push(o); });
  if (vol.length !== 9) throw new Error('volley = 3 arrows x 3 (' + vol.length + ')');
  diff = 'extreme'; const vx = nesSpeed(); diff = 'normal'; if (!(vx > nesSpeed())) throw new Error('arrows are faster on harder difficulties');
  const rain = [], sky = []; b = bossAt(70); b.x = 420; force(b, 'rain'); run(150, () => { p.inv = 999; for (const o of pj) { if (o.rainA && !rain.includes(o)) rain.push(o); if (o.sky && !sky.includes(o)) sky.push(o); } });
  if (sky.length !== 20 || rain.length !== 20) throw new Error('rain = 4 up x 5, then 20 down (' + sky.length + ', ' + rain.length + ')');
  if (!rain.every(o => o.np)) throw new Error('falling arrows cannot be parried');
  b = bossAt(70); b.x = 420; p.x = 300; force(b, 'kick'); let behind = 0; const dk = hpLoss(() => run(120, () => { if (b.mv === 'kick' && b.mi >= 2 && (p.x - b.x) * b.f < 0) behind = 1; }));
  if (!behind) throw new Error('Nessus must end up past Dante, kicking backwards');
  if (!(dk > 0)) throw new Error('the kick must hit');
  b = bossAt(70); b.x = 230; p.x = 160; force(b, 'slam'); let stunned = 0; run(80, () => { p.parry = 0; if (p.stun > 0) stunned = 1; });
  if (!stunned) throw new Error('a bow slam hit stuns');
  console.log('Nessus: volley 3x3, rain 20 (no parry), kick from behind, stunning slam -> ok');

  // Argenti's entrance at half health
  b = bossAt(70); b.x = 400; b.rec = 9999; b.hp = b.mh * 0.49; run(30);
  if (!(b.cutT > 0) || !b.ghost) throw new Error('the entrance must start at half health');
  run(60);
  if (b.nes || !b.arg || b.form !== 3 || b.bossName.indexOf('Argenti') < 0) throw new Error('Argenti must take over (phase III)');
  const cut = vioDead.find(z => z.k === 'nesCut'); if (!cut) throw new Error('Nessus must collapse in two pieces');
  run(120); if (!(cut.ty >= G - 6)) throw new Error('the torso must land apart from the body');
  if (Math.abs(cut.tx - cut.x) < 10) throw new Error('the torso lies apart (dist ' + Math.abs(cut.tx - cut.x) + ')');
  console.log('Argenti decapitates Nessus and takes over -> ok');
  console.log('VIOLENCE TESTS PASSED');
}`, ctx);
