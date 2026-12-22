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

// Plutus: Greed 5. Checks the throne entrance, every attack's parry / dodge rules, the 0.67 s kick stun, the once-per-fight shockwave + Brute summon with 5%/s regeneration,
// the death collapse, and that every pose frame builds and draws.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const prep = m => { p.hp = p.mhp = 300; p.inv = 0; p.hs = 0; p.stun = 0; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null;
    m.x = 320; m.y = G; m.vy = 0; m.f = -1; m.rec = 9999; m.cmb = []; m.mv = 0; m.stagger = 0; m.ent = 0; m.ghost = 0; m.kCd = 0; m.dmk = null;
    pj = []; hazards = []; portals = []; en = en.filter(o => o === m); st = 'play'; hitstop = 0; return m; };
  const fresh = () => { diff = 'normal'; load(35, 1, 0); return prep(en.find(e => e.boss)); };
  const startMove = (m, name) => { m.rec = 0; m.cmb = [name]; };

  // ---- spawn + entrance ----
  diff = 'normal'; load(35, 1, 0);
  let m = en.find(e => e.boss);
  ok(m && m.plu && m.bi === 6, 'Greed 5 must be the bespoke Plutus');
  ok(m.bossName === 'Plutus', 'name: ' + m.bossName);
  ok(m.ent && m.ghost && m.am === 'sit' && pluThr && pluThr.x === m.x, 'he must begin seated on his throne');
  let hp0 = p.hp, mh0 = m.hp; hit(m, 50, 0);
  ok(m.hp === mh0, 'he cannot be damaged while seated');
  run(120); ok(m.ent && m.eph === 0 && m.am === 'sit', 'he stays seated until Dante comes near');
  p.x = m.x - PL_SPOT + 10; let seen = {}, up = 0, lowSit = -1;
  for (let f = 0; f < 400 && m.ent; f++) { st = 'play'; p.inv = 99; step(); seen[m.am] = 1; if (m.am === 'stand' && m.af === 7) up = 1; }
  ok(!m.ent && !m.ghost && seen.spot && seen.stand && up, 'he must notice Dante, slowly stand, and start the fight');
  ok(p.hp === hp0, 'the entrance must not damage Dante');
  ok(PL_P.stand[0].sit > 0.9 && PL_P.stand[7].sit < 0.05, 'the stand-up animation must go from seated to upright');
  console.log('Entrance -> ok (seated, spots Dante, stands, no damage)');

  // every pose frame builds and draws, plus the throne and the corpse
  for (const [name, tab] of Object.entries(PL_P)) for (let i = 0; i < tab.length; i++) ok(mkPlu(name, i).cv, 'pose ' + name + i);
  draw();
  console.log('Plutus poses build and draw -> ok');

  // ---- Attack 1: Golden Rain (dodge only) ----
  m = fresh(); pluRain(m);
  ok(pj.length === 14 && pj.every(o => o.pk === 'pcoin' && o.np && o.rn), 'rain drops 14 unparryable coins');
  m.rg = 1; pj = []; pluRain(m); ok(pj.length === 18, 'enraged: 18 coins');
  m = fresh(); p.x = 250; pluRain(m); run(160, () => { p.parry = 10; m.rec = 9999; });
  ok(p.hp < 300 && !pj.some(o => o.ref), 'a parry must NOT stop the coins, and they never reflect');
  m = fresh(); p.x = 250; pluRain(m); run(160, () => { p.inv = 99; m.rec = 9999; }); ok(p.hp === 300, 'a roll dodges the rain');
  m = fresh(); p.x = 250; pluRain(m); const aimed = pj.filter((o, i) => i % 3 === 0).every(o => Math.abs(o.x - p.x) < 30); ok(aimed, 'a third of the coins are aimed at Dante');
  m = fresh(); startMove(m, 'rain'); p.x = 250; let sawWu = 0, first = -1; run(140, i => { m.rec = 0; if (m.wu > 0) sawWu = 1; if (m.mi >= 1 && first < 0) first = i; p.inv = 99; });
  ok(sawWu && first >= 20, 'the rain must be telegraphed (cast at frame ' + first + ')');
  console.log('Attack 1 Golden Rain -> ok (dodge only, marked, aimed)');

  // ---- Attack 2: Heavy Descent (dodge only) ----
  m = fresh(); startMove(m, 'descent'); p.x = m.x - 150; let peak = G, marker = 0, locked = 0, landed = 0;
  run(260, () => { peak = Math.min(peak, m.y); if (m.dmk) marker = 1; if (m.dmk && m.dmk.lock) locked = 1; if (m.mv === 'descent' && m.mi >= 5) landed = 1; p.parry = 10; if (landed) m.rec = 9999; });
  ok(peak <= G - PL_FLY + 1 && marker && locked && landed, 'he must fly up out of sight, track and lock a marker, and land');
  ok(p.hp < 300, 'a parry must NOT stop the descent');
  const crash = setup => { m = fresh(); p.x = m.x + 30; setup(); pluCrash(m); return p.hp; };
  ok(crash(() => {}) < 300, 'landing on Dante must hurt');
  ok(300 - crash(() => {}) >= 1.5 * m.dm, 'the landing is a heavy hit');
  ok(crash(() => { p.inv = 10; }) === 300, 'a roll must dodge the landing');
  ok(crash(() => { p.y = G - 60; }) === 300, 'a jump must dodge the landing');
  ok(crash(() => { p.x = m.x + 200; }) === 300, 'distance must dodge the landing');
  m = fresh(); startMove(m, 'descent'); p.x = m.x - 150; let ghostUp = 0, hpAir = 1; run(120, () => { if (m.y < G - 60) { const b = m.hp; hit(m, 99, 0); if (m.ghost && m.hp === b) ghostUp = 1; else hpAir = 0; } });
  ok(ghostUp && hpAir, 'he cannot be hit while airborne');
  m = fresh(); startMove(m, 'descent'); p.x = 100; let trackX = []; run(110, () => { if (m.dmk && !m.dmk.lock) trackX.push(m.dmk.x); });
  ok(trackX.length > 10 && Math.abs(trackX[trackX.length - 1] - p.x) < Math.abs(trackX[0] - p.x), 'the marker must track Dante');
  console.log('Attack 2 Heavy Descent -> ok (peak ' + (G - peak).toFixed(0) + ' px, dodge only)');

  // ---- Attack 3: Brutal Kick (parry or dodge, 0.67 s stun) ----
  ok(PL_STUN === 40, 'stun is 40 frames (0.67 s)');
  const kick = setup => { m = fresh(); p.x = m.x - 60; setup(); m.mv = 'kick'; m.mi = 1; m.mt = 0; pluKick(m); return p.hp; };
  ok(kick(() => {}) < 300 && p.hs >= 40 && p.stun === 40, 'a kick must hurt and stun for 40 frames (hs ' + p.hs + ')');
  let st0 = p.stun; run(52, () => { m.rec = 9999; p.inv = 99; }); ok(st0 === 40 && p.stun === 0 && p.hs === 0, 'the stun must last 40 frames and wear off (stun ' + p.stun + ', hs ' + p.hs + ')');
  ok(kick(() => { p.parry = 8; }) === 300 && m.stagger > 0 && !(p.stun > 0), 'a parried kick must be negated, stagger him, and not stun');
  ok(kick(() => { p.inv = 10; }) === 300 && !(p.stun > 0), 'a roll must dodge the kick');
  ok(kick(() => { p.x = m.x - 300; }) === 300, 'the kick must not reach across the arena');
  ok(kick(() => { p.x = m.x + 90; }) === 300, 'the kick does not hit behind him');
  m = fresh(); startMove(m, 'kick'); p.x = m.x - 150; let hitAt = -1, kw = 0; run(200, i => { m.rec = 0; if (m.wu > 0) kw = 1; if (p.hp < 300 && hitAt < 0) hitAt = i; });
  ok(kw && hitAt > 25, 'he must walk to Dante and the kick must be telegraphed (hit at ' + hitAt + ')');
  m = fresh(); p.x = m.x - 40; m.rec = 20; m.kCd = 0; run(40, () => { }); ok(m.mv === 'kick' || p.hp < 300 || m.kCd > 0, 'staying too close must draw a kick');
  m = fresh(); p.x = m.x - 50; m.kCd = 0; m.rec = 0; m.cmb = []; ok(pluPick(m, 50)[0] === 'kick', 'too close -> kick');
  console.log('Attack 3 Brutal Kick -> ok (parry staggers, dodge works, 0.67 s stun)');

  // ---- Shockwave & Brute Summon: once per fight, critical health, push + brutes, 5%/s regen ----
  m = fresh(); m.hp = m.mh * 0.5; m.rec = 0; m.cmb = []; ok(pluPick(m, 200)[0] !== 'shock', 'no summon above critical health');
  m.hp = m.mh * 0.2; m.cmb = []; ok(pluPick(m, 200)[0] === 'shock' && m.sumDone, 'critical health must call the shockwave');
  m.cmb = []; ok(pluPick(m, 200)[0] !== 'shock', 'the summon is once per fight');
  m = fresh(); m.hp = m.mh * 0.2; m.rec = 0; m.cmb = []; p.x = m.x - 150; let pushed = 0, startX = p.x;
  run(160, i => { m.rec = i < 3 ? 0 : 9999; if (Math.abs(p.vx) > 4) pushed = 1; p.inv = 99; });
  ok(pushed && p.x < startX, 'the shockwave must push Dante away (x ' + p.x.toFixed(0) + ')');
  let brutes = en.filter(o => o.minion === 'plutus'); ok(brutes.length === PL_BRUTES && brutes.every(o => o.t === 'brute' && o.hot), PL_BRUTES + ' Brutes must rise');
  ok(!(p.hp < 300), 'the shockwave only pushes');
  m = fresh(); m.sumDone = 1; m.hp = m.mh * 0.2; const h0 = m.hp; run(60, () => { m.rec = 9999; p.inv = 99; }); ok(m.hp === h0, 'no regeneration without Brutes');
  portals.push({ x: 400, t: 1, ty: 'brute', vi: 0, mn: 'plutus' }); run(2, () => { m.rec = 9999; p.inv = 99; });
  m.hp = m.mh * 0.2; const h1 = m.hp; run(60, () => { m.rec = 9999; p.inv = 99; for (const o of en) if (o.minion) { o.hp = o.mh; o.x = 600; o.cd = 99; } });
  ok(Math.abs((m.hp - h1) - m.mh * 0.05) < m.mh * 0.002, 'he must regenerate 5% of max health per second (got ' + ((m.hp - h1) / m.mh * 100).toFixed(2) + '%)');
  const bx = en.find(o => o.minion === 'plutus'); const drops = dr.length; bx.hp = 1; hit(bx, 9999, 0); ok(dr.length === drops, 'Brutes drop no loot');
  run(1); const h2 = m.hp; for (const o of en) if (o.minion) { o.dead = 1; } run(60, () => { m.rec = 9999; p.inv = 99; }); ok(m.hp === h2, 'regeneration stops when the Brutes are gone');
  m = fresh(); m.hp = m.mh * 0.2; m.sumDone = 1; m.hp = m.mh * 0.2; pluShock(m); m.sumGo = 0;
  m = fresh(); m.sumGo = 1; m.sumDone = 1; startMove(m, 'shock'); m.mv = 'shock'; m.mi = 0; m.mt = 0; m.stagger = 30; m.stagger = 0; pluCancel(m);
  ok(!m.sumDone, 'a summon that is interrupted before it lands is retried');
  console.log('Shockwave & Brute Summon -> ok (once, push, 3 Brutes, +5%/s while they live, no loot)');

  // ---- Death: the back gives way; Brutes die with him ----
  m = fresh(); m.hp = m.mh * 0.2; m.sumDone = 1; portals.push({ x: 300, t: 99, ty: 'brute', vi: 0, mn: 'plutus' }); const b2 = sp('brute', 400, 0, 0); b2.minion = 'plutus';
  hit(m, 99999, 0);
  ok(m.dead && pluDead.length === 1, 'death must leave a collapsing Plutus');
  ok(b2.dead && !portals.some(pt => pt.mn === 'plutus'), 'his Brutes must die with him');
  run(PL_LAID + 100, i => { if (i % 15 === 0) draw(); });
  const z = pluDead[0]; ok(z.done && z.coins.length === 20 && z.crown && z.crown.rest, 'he must lie still, coins spilled and the crown rolled off');
  ok(gate === 1, 'trial clears as normal');
  console.log('Death -> ok (buckles, falls on his back, coins spill, Brutes die)');

  // ---- Enraged, difficulty, boss rush ----
  m = fresh(); m.rec = 0; m.hp = m.mh * 0.3; run(3, () => { m.rec = 9999; }); ok(m.rg === 1, 'he enrages below 40%');
  for (const d of ['easy', 'normal', 'hard', 'extreme']) { diff = d; load(35, 1, 0); const b = en.find(e => e.plu); ok(b && b.hp === b.mh && b.mh > 0, 'spawns on ' + d); }
  m = fresh(); let seenMoves = new Set(); for (let g = 0; g < 4000; g++) { st = 'play'; p.inv = 99; p.hp = 300; p.x = 150 + (g % 700 < 350 ? 0 : 170); if (m.rec > 30) m.rec = 30; step(); if (m.mv) seenMoves.add(m.mv); }
  ok(['rain', 'descent', 'kick'].every(k => seenMoves.has(k)), 'the AI must use all three attacks (' + [...seenMoves] + ')');
  startBossRush(6); ok(en.find(e => e.plu), 'boss rush slot 7 is Plutus');
  console.log('Enrage, difficulties, AI variety, boss rush -> ok');
}`, ctx);

console.log('PLUTUS TESTS PASSED');
