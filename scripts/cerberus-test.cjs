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

// Cerberus: Gluttony 5 (Phase I) and Gluttony 10 (Phase II). Checks the entrances, every attack's parry / dodge rules, poison, imps, acid pools,
// the devour mash, the 20% feed and its interrupt, the trial 10 mid-arena arrival, both rotting deaths, and that every pose frame builds.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const finishEntrance = m => { let g = 0; while (m.ent && g++ < 400) { st = 'play'; step(); } ok(!m.ent && !m.ghost, 'entrance never finished'); };
  const prep = m => { p.hp = p.mhp = 300; p.inv = 0; p.hs = 0; p.psn = 0; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null;
    m.x = 320; m.y = G; m.vy = 0; m.f = -1; m.rec = 9999; m.cmb = []; m.mv = 0; m.stagger = 0; m.hCd = 1e6; m.fCd = 1e6; m.dCd = 0; m.tn = 0; m.ent = 0; m.ghost = 0;
    pj = []; hazards = []; portals = []; en = en.filter(o => o === m); st = 'play'; hitstop = 0; return m; };
  const fresh1 = () => { diff = 'normal'; load(25, 1, 0); return prep(en.find(e => e.boss)); };
  const fresh2 = () => { diff = 'normal'; load(30, 1, 0); p.x = cerPend.x; cerTick(); return prep(en.find(e => e.boss)); };
  const startMove = (m, name) => { m.rec = 0; m.cmb = [name]; };

  // ---- Phase I spawn + entrance ----
  diff = 'normal'; load(25, 1, 0);
  let m = en.find(e => e.boss);
  ok(m && m.cer === 1 && m.bi === 4, 'Gluttony 5 must be the bespoke Cerberus Phase I');
  ok(m.bossName === 'Cerberus · Phase I', 'name: ' + m.bossName);
  ok(m.ent && m.ghost && m.x > LW, 'Phase I must start off-screen, mid-entrance');
  let lowest = G, hp0 = p.hp, mh0 = m.hp; hit(m, 50, 0);
  ok(m.hp === mh0, 'he cannot be damaged during his entrance');
  let roared = 0, landedNear = 0;
  for (let f = 0; f < 300 && m.ent; f++) { st = 'play'; step(); lowest = Math.min(lowest, m.y); if (m.am === 'roar') roared = 1; if (m.y === G && Math.abs(m.x - p.x) < 260) landedNear = 1; }
  ok(!m.ent && roared && landedNear && lowest < G - 60, 'Phase I must leap in, land near Dante and roar');
  ok(p.hp === hp0, 'the entrance must not damage Dante');
  console.log('Phase I entrance -> ok (leaps in, lands, roars, no damage)');

  // every pose frame builds, both phases, plus the bone pile
  for (const ph of [1, 2]) for (const [name, tab] of Object.entries(CB_P)) for (let i = 0; i < tab.length; i++) ok(mkCer(ph, name, i).cv, 'pose ' + ph + name + i);
  ok(mkCerBones().cv, 'bones');
  draw();
  console.log('Cerberus poses build and draw -> ok');

  // ---- Attack 1: lunge bite + poison ----
  const bite = setup => { m = fresh1(); setup(); cerBite(m); return p.hp; };
  ok(bite(() => { p.x = m.x - 70; }) < 300 && p.psn === 240, 'bite must hurt and poison for 4 s (psn ' + p.psn + ')');
  let hpB = p.hp; run(240, () => { m.rec = 9999; });
  ok(p.psn === 0 && p.hp < hpB, 'poison must tick damage and last 240 frames');
  ok(hpB - p.hp === 8 * p.psnD, 'poison deals 8 ticks of ' + p.psnD + ', lost ' + (hpB - p.hp));
  ok(bite(() => { p.x = m.x - 70; p.parry = 8; m.mv = 'bite'; }) === 300 && m.stagger > 0 && !(p.psn > 0), 'a parried bite must be negated, stagger him, and not poison');
  ok(bite(() => { p.x = m.x - 70; p.inv = 10; }) === 300, 'a roll must dodge the bite');
  ok(bite(() => { p.x = 30; }) === 300, 'the bite must not reach across the arena');
  m = fresh1(); startMove(m, 'bite'); p.x = m.x - 110; let sawWu = 0, hitAt = -1;
  run(140, i => { if (m.wu > 0) sawWu = 1; if (p.hp < 300 && hitAt < 0) hitAt = i; });
  ok(sawWu && hitAt >= 25, 'bite must be telegraphed (hit at ' + hitAt + ')');
  console.log('Attack 1 bite -> ok (poison ' + (8 * p.psnD) + ' over 4 s, parry staggers, dodge works, hit at frame ' + hitAt + ')');

  // ---- Attack 2: leap slam (dodge only) ----
  m = fresh1(); startMove(m, 'leap'); p.x = m.x - 180; let peak = G, landed = 0;
  run(200, () => { peak = Math.min(peak, m.y); if (m.mv === 'leap' && m.mi >= 3) landed = 1; p.parry = 10; });
  ok(peak < G - 60 && landed, 'leap must go high and land');
  ok(p.hp < 300, 'a parry must NOT stop the leap slam');
  const land = setup => { m = fresh1(); p.x = m.x + 30; setup(); cerLand(m); return p.hp; };
  ok(land(() => {}) < 300, 'landing on Dante must hurt');
  ok(land(() => { p.inv = 10; }) === 300, 'a roll must dodge the landing');
  ok(land(() => { p.y = G - 60; }) === 300, 'a jump must dodge the landing');
  ok(land(() => { p.x = m.x + 200; }) === 300, 'distance must dodge the landing');
  console.log('Attack 2 leap -> ok (peak ' + (G - peak).toFixed(0) + ' px, dodge only)');

  // ---- Attack 3: acid spit (dodge only, no reflect) ----
  m = fresh1(); cerSpit(m);
  ok(pj.length === 3 && pj.every(o => o.pk === 'cacid' && o.np), 'three heads, three unparryable globs');
  m.rg = 1; pj = []; cerSpit(m); ok(pj.length === 6, 'enraged: two globs per head');
  m = fresh1(); p.x = m.x - 150; cerSpit(m); run(80, () => { p.parry = 10; });
  ok(p.hp < 300 && !pj.some(o => o.ref), 'spit must hurt through a parry and never reflect');
  m = fresh1(); p.x = m.x - 150; cerSpit(m); for (const o of pj) o.vx += -3; run(80);
  ok(p.hp === 300, 'moving clear dodges the spit');
  console.log('Attack 3 spit -> ok');

  // ---- Howl: imps, cap, cleared on death ----
  m = fresh1(); cerHowl(m); ok(portals.filter(pt => pt.mn === 'cerberus').length === 2, 'howl calls 2 imps');
  run(50, () => { m.rec = 9999; });
  const imps = en.filter(o => o.minion === 'cerberus');
  ok(imps.length === 2 && imps.every(o => o.t === 'imp' && o.hot), 'imps must arrive aggressive');
  m.rg = 1; cerHowl(m); cerHowl(m); cerHowl(m); ok(cerKids() <= 4, 'at most 4 imps (' + cerKids() + ')');
  const drops = dr.length, kills = STATS.kills; hit(imps[0], 9999, 0); ok(dr.length === drops && STATS.kills === kills, 'imps drop no loot');
  hit(m, 99999, 0); ok(m.dead && cerKids() === 0 && !en.some(o => o.minion === 'cerberus' && !o.dead), 'his imps die with him');
  console.log('Howl -> ok (2 imps, 3 enraged, cap 4, no loot, die with him)');

  // ---- Phase I death: collapse and rot, carcass stays, gate opens ----
  m = fresh1(); hit(m, 99999, 0);
  ok(m.dead && cerDead.length === 1 && cerDead[0].ph === 1, 'death must leave a Phase I corpse');
  run(400, i => { if (i % 20 === 0) draw(); });
  ok(cerDead[0].done && cerDead.length === 1, 'the rot must run to completion and the carcass stay');
  ok(cerDeadSprites(cerDead[0]).length === 1, 'fully rotted carcass is one sprite');
  ok(gate === 1, 'trial clears as normal');
  console.log('Phase I death -> ok');

  // ---- Trial 10: no Cerberus until mid-arena, then he arrives from behind ----
  diff = 'normal'; load(30, 1, 0);
  ok(!en.some(e => e.boss) && cerPend && cerPend.x === LW / 2, 'trial 10 must start without Cerberus');
  ok(en.length >= 5, 'trial 10 opens with normal enemies (' + en.length + ')');
  en = []; run(5); ok(!gate, 'the gate stays shut until Cerberus has come and gone');
  p.x = cerPend.x - 20; run(1); ok(!en.some(e => e.boss), 'no arrival before the midpoint');
  p.x = cerPend.x; p.f = 1; p.inv = 0; hp0 = p.hp; run(1);
  m = en.find(e => e.boss);
  ok(m && m.cer === 2 && m.bi === 5 && m.bossName === 'Cerberus · Phase II', 'Phase II must arrive at the midpoint');
  ok(m.x < p.x - 200, 'he must arrive from behind, off-screen (x ' + m.x.toFixed(0) + ', Dante ' + p.x + ')');
  finishEntrance(m); ok(p.hp === hp0 && m.x < p.x, 'the arrival must not damage Dante');
  console.log('Trial 10 mid-arena arrival from behind -> ok');

  // ---- Phase II attack 1: tail bite and drag ----
  m = fresh2(); startMove(m, 'tail'); p.x = m.x - 150;
  let dragged = 0, hpStrike = -1, minDist = 999;
  run(160, () => { if (p.grab && p.grab.drag) { dragged = 1; if (hpStrike < 0) hpStrike = p.hp; minDist = Math.min(minDist, Math.abs(p.x - m.x)); } });
  ok(dragged && hpStrike < 300, 'the tail strike must bite and grab');
  ok(minDist < 110 && p.hp < hpStrike && !p.grab, 'Dante must be dragged to the heads and bitten again (dist ' + minDist.toFixed(0) + ')');
  m = fresh2(); p.x = m.x - 150; p.parry = 8; m.mv = 'tail'; m.mi = 1; m.mt = 0; m.cmb = []; cerTail(m);
  ok(p.hp === 300 && !p.grab && m.stagger > 0, 'a parried tail strike must be negated and stagger him');
  m = fresh2(); p.x = m.x - 150; p.inv = 10; m.mv = 'tail'; m.mi = 1; cerTail(m); ok(p.hp === 300 && !p.grab && m.mi === 4, 'a roll dodges the tail');
  console.log('Phase II attack 1 tail -> ok (drag + second bite, parry, dodge)');

  // ---- Phase II attack 2: acid vomit pools ----
  m = fresh2(); startMove(m, 'vomit'); p.x = m.x - 100; let began = 0; run(140, () => { if (m.mv) began = 1; else if (began) m.rec = 9999; p.inv = 99; });
  const pools = hazards.filter(h => h.type === 'cacid'); ok(pools.length === 5, 'vomit leaves 5 pools, got ' + pools.length);
  p.x = pools[2].x; p.hp = 300; p.inv = 0; run(90, () => { m.rec = 9999; }); ok(p.hp < 300, 'standing in acid must hurt');
  p.x = 40; const hpOut = p.hp; run(60, () => { m.rec = 9999; }); ok(p.hp === hpOut, 'outside the pools Dante is safe');
  run(CB_POOL, () => { m.rec = 9999; p.x = 40; }); ok(!hazards.some(h => h.type === 'cacid'), 'pools must vanish after 10 s');
  m = fresh2(); hazards.push({ type: 'cacid', x: 200, w: 30, t: 0, life: CB_POOL }); let life = 0; run(700, i => { m.rec = 9999; p.x = 40; if (hazards.length) life = i + 1; });
  ok(life === CB_POOL, 'a pool lasts exactly 600 frames (' + life + ')');
  console.log('Phase II attack 2 vomit -> ok (5 pools, damage, vanish at 10 s)');

  // ---- Phase II attack 3: devour (dodge only, mash or die) ----
  const devour = setup => { m = fresh2(); setup(); m.mv = 'devour'; m.mi = 2; m.mt = 0; m.cmb = []; cerDevour(m); return !!(p.grab && p.grab.dev); };
  ok(devour(() => { p.x = m.x - 70; }), 'devour must catch a grounded Dante in reach');
  ok(devour(() => { p.x = m.x - 70; p.parry = 8; }), 'a parry must NOT stop the devour');
  ok(!devour(() => { p.x = m.x - 70; p.inv = 10; }), 'a roll dodges the devour');
  ok(!devour(() => { p.x = m.x - 70; p.y = G - 60; }), 'a jump dodges the devour');
  ok(!devour(() => { p.x = 40; }), 'distance dodges the devour');
  devour(() => { p.x = m.x - 70; }); let freed = 0;
  for (let f = 0; f < 220; f++) { st = 'play'; if (f % 6 === 0) P[SET.keys.atk] = 1; step(); if (!p.grab) { freed = 1; break; } }
  ok(freed && st === 'play' && p.hp > 0 && !(m.stagger > 0) && m.rec > 0, 'mashing must free Dante; he recoils but is not staggered');
  devour(() => { p.x = m.x - 70; });
  for (let f = 0; f < 260 && st === 'play'; f++) step();
  ok(st === 'dead' && p.hp === 0, 'failing to escape must kill Dante');
  console.log('Phase II attack 3 devour -> ok (dodge only, mash frees, failure kills)');

  // ---- Healing: 20% of max health, interruptible ----
  m = fresh2(); p.x = 40; m.hp = Math.round(m.mh * 0.5); let before = m.hp; startMove(m, 'feed');
  let fed = 0; run(220, () => { if (m.mv === 'feed') fed = 1; else if (fed) m.rec = 9999; p.x = 40; });
  ok(m.hp - before === Math.round(m.mh * 0.2), 'feeding must heal exactly 20% (got ' + (m.hp - before) + ' of ' + m.mh + ')');
  m = fresh2(); p.x = 40; m.hp = Math.round(m.mh * 0.5); startMove(m, 'feed'); run(40, () => { p.x = 40; }); before = m.hp;
  hit(m, 1, 0); run(200, () => { m.rec = Math.min(m.rec, 9999); p.x = 40; if (m.mv && m.mv !== 'feed') m.mv = 0; });
  ok(m.hp <= before && m.mv !== 'feed' && ACH.cerberus_int !== undefined, 'a hit must interrupt the feed');
  m = fresh2(); m.hp = m.mh * 0.5; m.fCd = 0; m.feasts = 2; ok(cerPick(m, 100)[0] !== 'feed', 'at most two feasts');
  console.log('Healing -> ok (+20%, interrupt, 2-feast limit)');

  // ---- AI uses every move in each phase ----
  for (const [ph, moves] of [[1, ['bite', 'leap', 'spit', 'howl']], [2, ['tail', 'vomit', 'devour', 'feed']]]) {
    m = ph === 1 ? fresh1() : fresh2(); m.rec = 0; m.hCd = 0; m.fCd = 0; p.hp = p.mhp = 1e6;
    const seen = new Set();
    for (let f = 0; f < 60 * 240 && seen.size < moves.length; f++) {
      st = 'play'; m.rec = Math.min(m.rec, 30); if (m.mv) seen.add(m.mv);
      if (p.grab && p.grab.dev) p.grab.prog = 100;
      if (ph === 2 && m.hp > m.mh * 0.7 && m.feasts < 2) m.hp = m.mh * 0.7;
      if (!p.grab) p.x = Math.max(30, Math.min(LW - 30, m.x + m.f * (60 + (f % 240)))); p.inv = 0; p.psn = 0; if (p.hp < 9e5) p.hp = 1e6;
      step();
      en = en.filter(o => o === m || !o.minion || f % 300);
    }
    for (const mv of moves) ok(seen.has(mv), 'Phase ' + ph + ' never used ' + mv + ' (saw ' + [...seen] + ', mv ' + m.mv + ' mi ' + m.mi + ' ent ' + m.ent + ' dead ' + m.dead + ' st ' + st + ' x ' + m.x + ' y ' + m.y + ')');
  }
  console.log('AI uses all moves in both phases -> ok');

  m = fresh2(); m.hp = m.mh * 0.3; hit(m, 1, 0); hitstop = 0; step(); ok(m.rg, 'Cerberus must enrage below 40%');
  console.log('Enrage -> ok');

  // ---- Phase II death: rots down to bones that stay ----
  m = fresh2(); hit(m, 99999, 0);
  ok(m.dead && cerDead.length === 1 && cerDead[0].ph === 2, 'death must leave a Phase II corpse');
  run(360, i => { if (i % 20 === 0) draw(); });
  const last = cerDeadSprites(cerDead[0]);
  ok(cerDead[0].done && last.some(([s, a]) => s === mkCerBones() && a >= 1) && last.every(([s, a]) => s === mkCerBones() || a <= 0.01), 'he must rot down to bones only');
  ok(cerDead[0].chunks.length > 0, 'flesh must slough off in chunks');
  console.log('Phase II death -> ok (rots to bones)');

  // boss rush slots
  startBossRush(4); ok(en.find(e => e.cer === 1), 'boss rush slot 5 is Cerberus I');
  startBossRush(5); ok(cerPend && !en.some(e => e.boss), 'boss rush slot 6 opens like trial 10'); p.x = cerPend.x; run(1); ok(en.find(e => e.cer === 2), 'and Cerberus II arrives');
  console.log('Boss rush -> ok');
}`, ctx);

console.log('CERBERUS TESTS PASSED');
