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

// Homer: Limbo 5 guardian. Checks the staff combo (parry / roll), lightning (dodge only, 1 s stun), fireballs (parry), wraith summons and the sprite.
vm.runInContext(`
  const fresh = () => { load(5, 1, 0); const h = en.find(e => e.boss); p.hp = p.mhp = 200; p.inv = 0; p.x = 200; p.y = G; h.x = 270; h.f = -1; h.rec = 999; h.cmb = []; h.mv = 0; pj = []; portals = []; st = 'play'; return h; };

  // ---- identity ----
  let h = fresh();
  if (h.bi !== 0 || !h.hom) throw new Error('Limbo 5 is not the bespoke Homer (bi=' + h.bi + ', hom=' + h.hom + ')');
  if (h.bossName !== 'Homer') throw new Error('boss is not called Homer: ' + h.bossName);
  if (!(h.mh > 0) || !isFinite(h.mh)) throw new Error('Homer max HP corrupted');

  // ---- killable at any max HP ----
  for (const mhp of [1001, 777, 5]) {
    h = fresh(); h.mh = mhp; h.hp = mhp; p.hp = p.mhp = 1e6;
    let guard = 0;
    while (!h.dead && h.hp > 0 && guard++ < 600) { h.stagger = 0; hit(h, guard % 7 === 0 ? 900 : 1, 0); for (let k = 0; k < 3; k++) { st = 'play'; step(); } }
    if (!(h.hp <= 0 || h.dead)) throw new Error('Homer is unkillable at max HP ' + mhp);
  }
  console.log('Homer killable -> ok');

  // ---- Attack 1: three-hit staff combo ----
  const staffRun = (label, setup) => {
    h = fresh(); p.x = 215; p.hp = p.mhp = 300; h.x = 270; h.f = -1; h.rec = 0; h.cmb = ['staff'];
    const hits = []; let last = p.hp, parried = false;
    for (let f = 0; f < 140; f++) {
      setup(f, h); st = 'play'; const before = p.hp; step();
      if (p.hp < before) hits.push(f);
      if (h.stagger > 0) parried = true;
    }
    return { hits, parried };
  };
  let r = staffRun('stand', (f, hh) => { p.x = 215; p.inv = p.inv > 4 ? p.inv : 0; });
  if (r.hits.length !== 3) throw new Error('standing still must take all 3 staff hits, got ' + r.hits.length);
  console.log('Homer staff combo lands 3 hits -> ok');
  // a parry on the first strike stops the combo and staggers him
  h = fresh(); p.x = 215; h.rec = 0; h.cmb = ['staff']; let parriedAt = -1, hpP = p.hp;
  for (let f = 0; f < 80 && parriedAt < 0; f++) { st = 'play'; if (h.mv === 'staff' && h.mi === 1 || (h.mv === 'staff' && h.mi === 0 && h.mt >= HOM_M.staff.fr[0] - 3)) p.parry = 6; step(); if (h.stagger > 0) parriedAt = f; }
  if (parriedAt < 0) throw new Error('parrying the staff must stagger Homer');
  if (p.hp < hpP) throw new Error('a parried staff blow must not hurt');
  if (h.mv || h.cmb.length) throw new Error('a parry must end the combo');
  console.log('Homer staff parry staggers -> ok');
  // rolling through the first blow avoids it (i-frames)
  h = fresh(); p.x = 215; h.rec = 0; h.cmb = ['staff']; hpP = p.hp; let sawHit1 = false;
  for (let f = 0; f < 60; f++) { st = 'play'; if (h.mv === 'staff' && h.mi === 0 && h.mt === HOM_M.staff.fr[0] - 6 && !p.roll) { p.inv = 16; p.roll = 14; } step(); if (h.mv === 'staff' && h.mi === 2) break; }
  if (p.hp < hpP) throw new Error('a well-timed roll must dodge the first blow');
  // standing out of reach avoids it
  h = fresh(); p.x = 60; h.x = 270; h.rec = 0; h.cmb = ['staff']; h.apT = 999; hpP = p.hp;
  h.f = -1; for (let f = 0; f < 140; f++) { st = 'play'; p.x = 60; p.inv = 0; h.x = Math.max(h.x, 200); step(); }
  if (p.hp < hpP) throw new Error('staying out of reach must avoid the staff');
  // jumping over a blow works too
  h = fresh(); p.x = 215; h.rec = 0; h.cmb = ['staff']; hpP = p.hp;
  for (let f = 0; f < 60; f++) { st = 'play'; if (h.mv === 'staff' && h.mi === 0 && h.mt === HOM_M.staff.fr[0] - 8) { p.vy = -8.7; K[SET.keys.jump] = 1; } step(); if (h.mv === 'staff' && h.mi >= 2) break; }
  K[SET.keys.jump] = 0;
  if (p.hp < hpP) throw new Error('jumping must clear the first blow');
  console.log('Homer staff dodge (roll / reach / jump) -> ok');

  // ---- Attack 2: lightning. Marker, then a strike that cannot be parried, stuns for 1 s, and can be rolled or walked away from ----
  h = fresh(); h.rg = 0; homBolt(h, 0);
  let bolt = pj.find(o => o.pk === 'hbolt');
  if (!bolt || !bolt.np || !bolt.col || bolt.dl <= 0) throw new Error('lightning needs a delayed, unparryable strike');
  if (bolt.stun !== 60) throw new Error('lightning must stun for 1 second (60 frames), got ' + bolt.stun);
  h = fresh(); h.rg = 1; pj = []; homBolt(h, 0); homBolt(h, 1); homBolt(h, 2);
  if (pj.filter(o => o.pk === 'hbolt').length !== 2) throw new Error('enraged Homer must call two strikes (and only two)');
  const boltRun = (setup) => {
    h = fresh(); pj = []; p.x = 200; p.hp = p.mhp = 200; p.inv = 0; p.roll = 0; p.hs = 0; p.shock = 0; h.rg = 0; homBolt(h, 0);
    let stunFrames = 0, hurtAt = -1, lastShock = 0; // hit-stop freezes the sim for a few frames; count simulated frames only
    for (let f = 0; f < 140; f++) { setup(f); st = 'play'; step(); if (p.hp < 200 && hurtAt < 0) hurtAt = f; if (p.shock > 0 && p.hs > 0 && p.shock !== lastShock) stunFrames++; lastShock = p.shock; }
    return { hurtAt, stunFrames };
  };
  r = boltRun(() => {});
  if (r.hurtAt < 0) throw new Error('standing under lightning must hurt');
  if (r.stunFrames < 55 || r.stunFrames > 62) throw new Error('electrocution must last about 1 second, got ' + r.stunFrames + ' frames');
  r = boltRun(() => { p.parry = 6; });
  if (r.hurtAt < 0) throw new Error('lightning must ignore the parry window');
  r = boltRun(f => { p.x += 2.9; if (p.x > LW - 40) p.x = LW - 40; });
  if (r.hurtAt >= 0) throw new Error('running away from the marker must dodge lightning');
  // a roll timed on the strike dodges it
  r = (() => {
    h = fresh(); pj = []; p.x = 200; p.hp = p.mhp = 200; p.inv = 0; p.roll = 0; p.hs = 0; p.shock = 0; homBolt(h, 0);
    const b = pj[0]; let got = -1;
    for (let f = 0; f < 140; f++) { st = 'play'; if (b.dl === 4 && !p.roll) { p.roll = 14; p.inv = 16; } step(); if (p.hp < 200 && got < 0) got = f; }
    return got;
  })();
  if (r >= 0) throw new Error('rolling through the strike must dodge it');
  // while stunned Dante can neither act nor move, and gets his control back after
  h = fresh(); pj = []; p.x = 200; p.hp = p.mhp = 200; p.inv = 0; homBolt(h, 0);
  let x0 = null, acted = false, back = -1;
  for (let f = 0; f < 200; f++) {
    st = 'play'; step();
    if (p.shock > 0 && x0 === null) x0 = p.x;
    if (p.shock > 0) { P['KeyJ'] = 1; P[SET.keys.atk] = 1; P[SET.keys.roll] = 1; P[SET.keys.right] = 1; if (p.atk > 0 || p.roll > 0 || Math.abs(p.x - x0) > 3) acted = true; }
    if (x0 !== null && p.shock <= 0 && back < 0) back = f;
  }
  if (x0 === null) throw new Error('the strike never electrocuted Dante');
  if (acted) throw new Error('Dante acted while electrocuted');
  if (p.hs > 0) throw new Error('stun outlasted the electrocution');
  console.log('Homer lightning -> ok (marker, unparryable, 1 s stun, dodgeable)');

  // ---- Attack 3: fireballs. Parry reflects them ----
  h = fresh(); h.rec = 0; homFire(h, 0);
  const fb = pj.find(o => o.pk === 'flame');
  if (!fb || fb.col || fb.np || fb.gv) throw new Error('a fireball must be a plain, parryable projectile');
  h = fresh(); pj = []; p.x = 160; const ball = { x: 175, y: G - 30, vx: -3, vy: 0, dm: 12, l: 200, rw: 9, pk: 'flame', hm: 1 }; pj.push(ball);
  let hp1 = p.hp, refl = false;
  for (let f = 0; f < 40 && !refl; f++) { p.inv = 0; p.parry = 6; st = 'play'; step(); refl = !!ball.ref; }
  if (!refl) throw new Error('fireballs must be parryable');
  if (p.hp < hp1) throw new Error('a parried fireball must not hurt');
  h = fresh(); pj = []; p.x = 160; p.hp = p.mhp = 200; pj.push({ x: 175, y: G - 30, vx: -3, vy: 0, dm: 12, l: 200, rw: 9, pk: 'flame', hm: 1 });
  for (let f = 0; f < 40 && p.hp === 200; f++) { p.inv = 0; p.parry = 0; st = 'play'; step(); }
  if (p.hp >= 200) throw new Error('an unparried fireball must hurt');
  console.log('Homer fireballs -> ok');
  // the cast throws exactly three
  h = fresh(); h.rec = 0; h.cmb = ['fire']; p.x = 60; let thrown = 0, seenIds = new Set();
  for (let f = 0; f < 400; f++) { p.hp = p.mhp = 1e6; p.inv = 99; p.x = 60; st = 'play'; step(); for (const o of pj) if (o.pk === 'flame' && !seenIds.has(o)) { seenIds.add(o); thrown++; } if (!h.mv && f > 10) break; }
  if (thrown !== 3) throw new Error('the fire cast must throw 3 fireballs, got ' + thrown);

  // ---- Summon: projectile wraiths, capped, never leaving loot, vanishing with Homer ----
  h = fresh(); h.rec = 0; h.sumCd = 0; h.cmb = []; p.x = 100;
  let sawWraith = false, maxKids = 0, summoned = 0;
  for (let f = 0; f < 600; f++) { p.hp = p.mhp = 1e6; p.inv = 99; p.x = 100; st = 'play'; step(); maxKids = Math.max(maxKids, en.filter(o => o.minion === 'homer').length); if (h.mv === 'summon') summoned++; }
  const kids = en.filter(o => o.minion === 'homer');
  if (!kids.length) throw new Error('Homer never summoned a wraith');
  if (!kids.every(o => o.t === 'wraith' && o.vi === 1)) throw new Error('summons must be projectile-throwing Rime Shade wraiths');
  if (maxKids > 2) throw new Error('Homer must not field more than 2 wraiths before rage, got ' + maxKids);
  // they actually shoot
  h.rec = 9999; h.cmb = []; let shots = 0, seen2 = new Set(); const dr0 = dr.length;
  for (let f = 0; f < 600; f++) { p.hp = p.mhp = 1e6; p.inv = 99; p.x = 140; st = 'play'; step(); for (const o of pj) if (o.pk === 'ice' && !seen2.has(o)) { seen2.add(o); shots++; } }
  if (shots < 1) throw new Error('summoned wraiths never fired a projectile');
  // killing one drops nothing, and killing Homer removes the rest
  const kid = en.find(o => o.minion === 'homer'); const drN = dr.length; kill(kid);
  if (dr.length !== drN) throw new Error('a summoned wraith must not drop loot');
  h.stagger = 0; hit(h, 99999, 0);
  for (let f = 0; f < 5; f++) { st = 'play'; step(); }
  if (en.some(o => o.minion === 'homer' && !o.dead)) throw new Error('Homer’s wraiths must vanish when he dies');
  if (pj.some(o => o.hm)) throw new Error('Homer’s projectiles must vanish when he dies');
  console.log('Homer summon -> ok (' + kids.length + ' wraiths, ' + shots + ' shots seen)');

  // ---- Full simulation: every move is used, nothing goes NaN, stagger cancels everything, the arena is respected ----
  function simulate(label, frames, hpFrac) {
    h = fresh(); h.rec = 20; h.sumCd = 200; if (hpFrac) { h.hp = h.mh * hpFrac; }
    const seen = new Set(); let dmg = 0, shocks = 0, wasShock = false;
    for (let f = 0; f < frames; f++) {
      p.hp = p.mhp = 1e6; if (!p.shock) p.inv = 0; st = 'play';
      const t = f / 240;
      if (!p.shock) p.x = Math.max(40, Math.min(LW - 40, h.x + Math.sin(t) * 150 + (f % 900 < 450 ? -40 : 40)));
      if (f % 700 === 650 && h.mv) staggerBoss(h, 10);
      const before = p.hp; step();
      if (h.mv) seen.add(h.mv);
      if (p.hp < before) dmg += before - p.hp;
      if (p.shock > 0 && !wasShock) shocks++; wasShock = p.shock > 0;
      if (!Number.isFinite(h.x) || h.x < 0 || h.x > LW) throw new Error(label + ': bad Homer position ' + h.x);
      if (h.stagger > 0 && h.mv) throw new Error(label + ': move still active while staggered');
      if (f % 15 === 0) draw();
      for (const o of pj) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(label + ': projectile NaN');
      for (const o of en) if (!Number.isFinite(o.x)) throw new Error(label + ': enemy NaN');
      h.hp = Math.max(h.hp, h.mh * 0.3);
      if (hpFrac) h.hp = Math.min(h.hp, h.mh * hpFrac);
      if (h.dead) throw new Error(label + ': boss died unexpectedly');
    }
    return { moves: [...seen].sort().join(','), seen, dmg: Math.round(dmg), shocks };
  }
  const rA = simulate('Homer', 20000, 0);
  for (const m of ['staff', 'bolt', 'fire', 'summon']) if (!rA.seen.has(m)) throw new Error('Homer never used ' + m);
  if (rA.dmg <= 0) throw new Error('Homer never damaged Dante');
  const rC = simulate('Homer enraged', 14000, 0.35);
  if (!rC.seen.has('bolt') || !rC.seen.has('staff')) throw new Error('enraged Homer lost moves');
  globalThis.__homResults = { normal: { moves: rA.moves, dmg: rA.dmg, shocks: rA.shocks }, enraged: { moves: rC.moves, dmg: rC.dmg, shocks: rC.shocks } };

  // ---- Boss Rush entry works and draws ----
  startBossRush(0); for (let f = 0; f < 60; f++) { st = 'play'; step(); draw(); }
  if (!en.find(e => e.boss && e.hom)) throw new Error('Boss Rush must start with the bespoke Homer');
`, ctx);
const hres = vm.runInContext('__homResults', ctx);
for (const k of Object.keys(hres)) console.log('Homer', k, '->', JSON.stringify(hres[k]));

// Every pose frame must build; every move points at real poses with a timing per frame; combos only use real moves.
vm.runInContext(`
  for (const k of Object.keys(HM_P)) {
    const n = HM_P[k].length;
    for (let i = 0; i < n; i++) { const s = mkHom(k, i); if (!s || !s.cv) throw new Error('mkHom ' + k + ' ' + i); const pt = hmPts(k, i); if (!pt.tip.every(Number.isFinite)) throw new Error('hmPts ' + k + ' ' + i); }
  }
  for (const [nm, m] of Object.entries(HOM_M)) {
    if (!HM_P[m.p]) throw new Error(nm + ' uses unknown pose ' + m.p);
    if (HM_P[m.p].length !== m.fr.length) throw new Error(nm + ': ' + m.fr.length + ' timing entries for ' + HM_P[m.p].length + ' pose frames');
    if (m.mv && m.mv.length !== m.fr.length) throw new Error(nm + ': movement table length');
    for (const i of Object.keys(m.ev || {})) if (+i >= m.fr.length) throw new Error(nm + ': event past the last frame');
  }
  for (const c of [...HOM_C, ...HOM_CR].flat()) if (!HOM_M[c]) throw new Error('combo uses unknown move ' + c);
`, ctx);
console.log('HOMER TESTS PASSED');
