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

// The Furies: Heresy 5 (Megaera) and Heresy 10 (Tisiphone & Alecto). Checks every attack's rules, flight, statuses, Alecto's guard and the deaths.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const resetP = () => { p.hp = p.mhp = 300; p.inv = 0; p.hs = 0; p.stun = 0; p.x = 200; p.y = G; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null; p.psn = 0; p.brn = 0; pj = []; st = 'play'; };
  const meg = () => { diff = 'normal'; load(55, 1, 0); const m = en.find(e => e.boss); resetP(); m.x = 300; m.f = -1; m.rec = 9999; m.cmb = []; m.mv = 0; m.stagger = 0; m.alt = 6; m.y = G - 6; return m; };
  const pair = () => { diff = 'normal'; load(60, 1, 0); resetP(); const t = en.find(e => e.fur === 2), a = en.find(e => e.fur === 3); for (const e of [t, a]) { e.rec = 9999; e.cmb = []; e.mv = 0; e.stagger = 0; } return [t, a]; };

  let m = meg();
  if (m.bi !== 10 || m.fur !== 1 || m.bossName !== 'Megaera') throw new Error('Heresy 5 must be Megaera (bi ' + m.bi + ', fur ' + m.fur + ', ' + m.bossName + ')');
  let [t, a] = pair();
  if (!t || !a || t.bossName !== 'Tisiphone' || a.bossName !== 'Alecto' || t.bi !== 11) throw new Error('Heresy 10 must be Tisiphone and Alecto');
  if (!(t.alt > 60)) throw new Error('Tisiphone must start in the air');
  console.log('Furies spawn -> ok');

  for (const sk of [1, 2, 3]) for (const [name, tab] of Object.entries(FU_P)) for (let i = 0; i < tab.length; i++) { const s = mkFur(sk, name, i); if (!s || !s.cv) throw new Error('pose ' + sk + name + i); }
  mkFur(2, 'kneel', 0, 1);
  m = meg(); draw(); [t, a] = pair(); draw();
  console.log('Fury poses build and draw -> ok');

  // ---- bite ----
  const bite = (sk, setup) => { const e = sk === 1 ? meg() : pair()[sk - 2]; if (sk > 1) { e.x = 300; e.f = -1; e.alt = sk === 3 ? 0 : 6; e.y = G - e.alt; } p.x = 260; setup && setup(e); e.mv = 'bite'; furBite(e); return e; };
  let e = bite(1); if (!(p.hp < 300) || p.brn > 0) throw new Error('Megaera bite must hurt without burning');
  e = bite(1, () => { p.parry = 8; }); if (p.hp !== 300 || !(e.stagger > 0)) throw new Error('parried bite must stagger Megaera');
  bite(1, () => { p.inv = 10; }); if (p.hp !== 300) throw new Error('roll must dodge the bite');
  bite(1, () => { p.x = 80; }); if (p.hp !== 300) throw new Error('bite must not reach far');
  bite(2); if (!(p.hp < 300 && p.brn > 0)) throw new Error('Tisiphone bite must burn');
  bite(3); if (!(p.hp < 300 && p.brn > 0)) throw new Error('Alecto bite must burn');
  console.log('Bite -> ok (hurts, parry staggers, dodge, burn on Tisiphone/Alecto)');

  // full AI path with telegraph
  m = meg(); p.x = 240; m.rec = 0; m.cmb = ['bite']; let hurtAt = -1, sawWu = 0;
  run(120, i => { if (m.wu > 0) sawWu = 1; if (p.hp < 300 && hurtAt < 0) hurtAt = i; });
  if (!sawWu || hurtAt < 20) throw new Error('bite must be telegraphed (wu ' + sawWu + ', hit at ' + hurtAt + ')');
  console.log('Bite telegraph -> ok (hit at frame ' + hurtAt + ')');

  // ---- volley ----
  m = meg(); p.x = 150; furVolley(m);
  const bolts = pj.filter(o => o.pk === 'fbolt');
  if (bolts.length !== 8) throw new Error('volley must throw 8 bolts, got ' + bolts.length);
  const vys = bolts.map(o => Math.atan2(o.vy, o.vx)); if (Math.max(...vys) - Math.min(...vys) < 0.5) throw new Error('bolts must spread');
  run(80); if (!(p.hp < 300)) throw new Error('standing in the volley must hurt');
  m = meg(); p.x = 150; furVolley(m); let reflected = 0; run(60, () => { p.parry = 10; if (pj.some(o => o.ref)) reflected = 1; });
  if (!reflected) throw new Error('parry must reflect the bolts');
  [t, a] = pair(); t.x = 320; t.f = -1; p.x = 200; furVolley(t); run(80); if (!(p.brn > 0)) throw new Error('Tisiphone fire bolts must burn');
  console.log('Volley -> ok (8 spreading bolts, reflect, fire burns)');

  // ---- carry: dodge only, mash to escape, fail = thrown down ----
  const carryAt = (setup) => { m = meg(); p.x = 290; setup && setup(); m.mv = 'carry'; m.mi = 3; m.mt = 0; furCarry(m); return !!(p.grab && p.grab.fur); };
  if (!carryAt()) throw new Error('swoop must catch Dante in range');
  if (carryAt(() => { p.inv = 10; })) throw new Error('roll must dodge the carry');
  if (!carryAt(() => { p.parry = 8; })) throw new Error('parry must NOT stop the carry');
  if (carryAt(() => { p.x = 60; })) throw new Error('carry must not reach far');
  m = meg(); p.x = 150; m.rec = 0; m.cmb = ['carry']; let caught = 0, minY = G, escaped = 0;
  for (let f = 0; f < 600; f++) { st = 'play'; if (p.grab && p.grab.fur) { caught = 1; minY = Math.min(minY, p.y); if (f % 5 === 0) P[SET.keys.atk] = 1; } step(); if (caught && !p.grab) { escaped = 1; break; } }
  if (!caught) throw new Error('full carry never caught Dante');
  if (!(minY < G - 40)) throw new Error('Dante must be lifted into the air (' + minY + ')');
  if (!escaped) throw new Error('mashing must break free');
  m = meg(); p.x = 290; m.mv = 'carry'; m.mi = 3; m.mt = 0; furCarry(m); let hp0 = p.hp, thrown = 0;
  for (let f = 0; f < 400; f++) { st = 'play'; step(); if (!p.grab) { thrown = 1; break; } }
  if (!thrown || !(p.hp < hp0 - 20)) throw new Error('failing to escape must hurt and drop Dante (hp ' + p.hp + ')');
  console.log('Carry -> ok (dodge only, lifted to y ' + minY.toFixed(0) + ', mash escapes, failure throws)');

  // ---- Megaera flight at half health; melee immune; two parried bolts ground her ----
  m = meg(); m.hp = m.mh * 0.45; m.rec = 30; run(120);
  if (!m.flyOn || !(m.alt > 60)) throw new Error('Megaera must fly below half health (alt ' + m.alt + ')');
  m.mv = 0; m.rec = 9999; const mh0 = m.hp; p.x = m.x - 20; p.f = 1; p.hitDone = 0; resolveAttack(false); if (m.hp !== mh0) throw new Error('flying Megaera must not take melee damage');
  pj = []; for (let i = 0; i < 2; i++) pj.push({ x: m.x - 40, y: m.y - 30, vx: 2, vy: 0, dm: 5, l: 100, rw: 7, pk: 'fbolt', sk: 1, fu: m, ref: 1 });
  st = 'play'; step();
  if (!(m.stagger > 0) || !(m.down > 0)) throw new Error('two parried bolts must ground and stagger her');
  run(80, () => { m.rec = 9999; }); if (m.alt > 1) throw new Error('a grounded Megaera must fall to the floor (alt ' + m.alt + ')');
  console.log('Flight -> ok (takes off at half health, melee immune, 2 parries ground her)');

  // ---- Alecto: poison stab and wing guard ----
  [t, a] = pair(); t.dead = 1; en = en.filter(x => !x.dead); a.x = 300; a.f = -1; p.x = 255; a.mv = 'pierce'; a.mi = 0; a.mt = 0; furPierce(a);
  if (!(p.hp < 300 && p.psn === 240)) throw new Error('pierce must hurt and poison for 4 s (psn ' + p.psn + ')');
  resetP(); a.mv = 'pierce'; p.x = 255; p.parry = 8; furPierce(a); if (p.hp !== 300 || !(a.stagger > 0)) throw new Error('parried pierce must stagger Alecto');
  resetP(); a.stagger = 0; a.mv = 0; a.grd = 100; a.rec = 9999; p.x = a.x - 25; p.f = 1; const ah = a.hp; let blocks = 0;
  for (let i = 0; i < 8 && !(a.stagger > 0); i++) { p.hitDone = 0; p.combo = 0; resolveAttack(false); blocks++; }
  if (a.hp !== ah) throw new Error('Alecto must block while not attacking');
  if (!(a.stagger > 0)) throw new Error('draining the guard bar must stagger Alecto');
  p.hitDone = 0; resolveAttack(false); if (!(a.hp < ah)) throw new Error('a staggered Alecto must take damage');
  a.stagger = 0; a.mv = 'pierce'; a.mi = 0; a.mt = 0; const ah2 = a.hp; p.hitDone = 0; resolveAttack(false); if (!(a.hp < ah2)) throw new Error('Alecto cannot block while attacking');
  console.log('Alecto -> ok (poison 4 s, parry, guard bar breaks after ' + blocks + ' blocks)');

  // ---- statuses tick ----
  resetP(); p.brn = 180; p.brnD = 3; run(200, () => { en.forEach(x => x.rec = 9999); }); if (!(p.hp < 300) || p.brn !== 0) throw new Error('burning must tick and expire');
  console.log('Burning -> ok');

  // ---- deaths ----
  for (const sk of [1, 2, 3]) {
    const x = sk === 1 ? meg() : pair()[sk - 2];
    if (sk > 1) for (const o of en) o.rec = 9999;
    x.hp = 1; p.x = x.x - 20; p.f = 1; x.mv = 'bite'; x.mi = 0; x.mt = 0; x.alt = 0; x.y = G; hit(x, 50, false);
    if (!x.dead || !furDead.length) throw new Error('death ' + sk + ' must leave a corpse effect');
    let drew = 0; for (let f = 0; f < 400 && furDead.length; f++) { st = 'play'; step(); if (f % 20 === 0) { draw(); drew++; } }
    if (furDead.length) throw new Error('death effect ' + sk + ' must finish');
  }
  [t, a] = pair(); t.hp = 1; t.alt = 0; t.y = G; hit(t, 50, false); if (!a.rg) throw new Error('the surviving sister must enrage');
  console.log('Deaths -> ok (ash, ignite + crumble, collapse + melt; survivor enrages)');

  // ---- long AI soak: no errors, every move used ----
  for (const lv of [55, 60]) {
    diff = 'normal'; load(lv, 1, 0); resetP(); p.hp = p.mhp = 1e7; const seen = new Set();
    for (let f = 0; f < 60 * 200; f++) {
      st = 'play'; p.hp = p.mhp; if (p.grab && f % 4 === 0) P[SET.keys.atk] = 1;
      for (const x of en) { if (x.mv) seen.add(x.fur + x.mv); if (x.fur === 1 && f === 6000) x.hp = x.mh * 0.4; x.hp = Math.max(x.hp, 1); }
      step(); if (f % 300 === 0) draw();
    }
    const need = lv === 55 ? ['1bite', '1carry', '1volley'] : ['2volley', '3pierce', '3bite'];
    for (const k of need) if (!seen.has(k)) throw new Error('move never used: ' + k + ' (seen ' + [...seen] + ')');
    console.log('AI soak Heresy ' + (lv === 55 ? 5 : 10) + ' -> ok (' + [...seen].join(', ') + ')');
  }
  console.log('ALL FURIES TESTS PASSED');
}`, ctx);
