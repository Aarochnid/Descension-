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

// Geryon, Fraud 5. Checks the entrance, flight, every attack's parry/dodge/jump rule, poison, stagger per difficulty, the wing gust limits and the death.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const resetP = () => { p.hp = p.mhp = 400; p.inv = 0; p.hs = 0; p.stun = 0; p.x = 200; p.y = G; p.vx = 0; p.vy = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.grab = null; p.psn = 0; p.brn = 0; pj = []; st = 'play'; };
  const spawn = (d = 'normal', ready = 1) => { diff = d; load(75, 1, 0); const g = en.find(e => e.boss); resetP(); if (ready) { g.ent = 0; g.ghost = 0; g.eph = 1; g.x = 330; g.f = -1; g.alt = GER_FLY; g.y = G - g.alt; g.rec = 9999; g.cmb = []; g.mv = 0; g.stagger = 0; } return g; };
  const start = (g, mv) => { g.rec = 0; g.cmb = [mv]; };

  // ---- spawn and entrance ----
  let g = spawn('normal', 0);
  if (g.bi !== 14 || !g.ger || g.bossName !== 'Geryon') throw new Error('Fraud 5 must be Geryon (bi ' + g.bi + ')');
  if (!g.ent || !g.ghost || !(g.alt > 40)) throw new Error('Geryon must start in the air and untouchable');
  const x0 = g.x, hp0 = g.hp; let sawFly = 0, sawRoar = 0, hurtIn = 0;
  for (let f = 0; f < 400 && g.ent; f++) { st = 'play'; step(); if (g.am === 'fly') sawFly = 1; if (g.am === 'roar') sawRoar = 1; if (p.hp < p.mhp) hurtIn = 1; }
  if (g.ent || !sawFly || !sawRoar) throw new Error('entrance must fly in then roar (fly ' + sawFly + ', roar ' + sawRoar + ')');
  if (Math.abs(g.x - p.x) > 260 || Math.abs(g.x - p.x) < 80) throw new Error('he must stop in front of the player, got ' + (g.x - p.x).toFixed(0));
  if (!(g.alt > GER_FLY - 8) || hurtIn || g.hp !== hp0) throw new Error('entrance must keep him up, harmless and unhurt');
  console.log('Entrance -> ok (flies in from x ' + x0.toFixed(0) + ', stops ' + Math.abs(g.x - p.x).toFixed(0) + ' px from Dante)');

  // ---- poses build and draw ----
  for (const [name, tab] of Object.entries(GER_P)) for (let i = 0; i < tab.length; i++) { const s = mkGer(name, i); if (!s || !s.cv) throw new Error('pose ' + name + i); }
  g = spawn(); draw(); g.mv = 'claw'; g.am = 'claw'; draw();
  console.log('Geryon poses build and draw -> ok');

  // ---- melee cannot reach him in the air; he takes damage when grounded ----
  g = spawn(); p.x = g.x - 30; p.f = 1; p.hitDone = 0; let h0 = g.hp; resolveAttack(false);
  if (g.hp !== h0) throw new Error('a flying Geryon must not take melee damage');
  g.alt = 0; g.y = G; p.hitDone = 0; resolveAttack(false); if (!(g.hp < h0)) throw new Error('a grounded Geryon must take damage');
  console.log('Flight: melee immune in the air, hittable on the floor -> ok');

  // ---- attack 1: poisoned scorpion tail ----
  const sting = (setup) => { g = spawn(); g.x = 300; g.f = -1; p.x = 240; g.mv = 'sting'; g.mi = 0; g.mt = 0; gerStingStart(g); setup && setup(); gerStingDive(g); g.x = g.lx; g.alt = g.ay; g.y = G - g.alt; gerStingHit(g); return g; };
  sting(); if (!(p.hp < 400) || p.psn !== GER_PSN) throw new Error('sting must hurt and poison for 6.7 s (psn ' + p.psn + ')');
  if (GER_PSN !== 402) throw new Error('6.7 s is 402 frames');
  const stingDmg = 400 - p.hp; if (!(stingDmg >= g.dm * 1.2)) throw new Error('sting must be high damage (' + stingDmg + ' vs dm ' + g.dm + ')');
  resetP(); sting(() => { p.parry = 8; }); if (p.hp !== 400 || !(g.stagger > 0) || p.psn) throw new Error('parried sting must stagger and not poison');
  resetP(); sting(() => { p.inv = 10; p.roll = 10; }); if (p.hp !== 400 || p.psn) throw new Error('a roll must dodge the sting');
  resetP(); sting(() => { p.y = G - 40; }); if (p.hp !== 400) throw new Error('a jump must dodge the sting');
  resetP(); sting(() => { p.x = 60; }); if (p.hp !== 400) throw new Error('the sting must not reach far');
  console.log('Sting -> ok (' + stingDmg + ' dmg, poison 402 f, parry staggers, roll and jump dodge)');
  // full AI path: slow telegraph, marker, rapid strike, lands where marked
  g = spawn(); p.x = 240; g.x = 330; start(g, 'sting'); let wuF = 0, hitF = -1, marked = 0, f0 = -1;
  for (let f = 0; f < 200 && hitF < 0; f++) { st = 'play'; if (g.mv === 'sting' && f0 < 0) f0 = f; if (g.wu > 0) wuF++; if (g.mv === 'sting' && g.mi === 1 && g.mt > 16) marked = 1; step(); if (p.hp < 400) hitF = f - f0; }
  if (hitF < 0) throw new Error('standing still must get stung'); if (wuF < 55 || !marked || hitF < 60) throw new Error('sting must have a slow telegraph (warn frames ' + wuF + ', hit after ' + hitF + ')');
  console.log('Sting telegraph -> ok (' + wuF + ' warning frames, hit ' + hitF + ' frames after it began)');
  // dodging by moving away during the wind-up works (the mark follows until it locks, then he strikes the mark)
  g = spawn(); p.x = 240; g.x = 330; resetP(); p.x = 240; start(g, 'sting'); let dod = 1;
  for (let f = 0; f < 200; f++) { st = 'play'; if (g.mv === 'sting' && g.mi === 2) p.x = Math.max(40, g.tx - 120); step(); if (p.hp < 400) dod = 0; if (g.mv === 0 && f > 20 && g.rec > 0) break; }
  if (!dod) throw new Error('leaving the marked spot must avoid the sting');
  console.log('Sting avoidable by leaving the mark -> ok');

  // ---- poison runs 6.7 s ----
  resetP(); p.psn = GER_PSN; p.psnD = 2; let pf = 0; run(500, () => { if (p.psn > 0) pf++; en.forEach(x => x.rec = 9999); });
  if (pf !== 402 || p.psn !== 0 || !(p.hp < 400)) throw new Error('poison must last 402 frames (got ' + pf + ')');
  console.log('Poison -> ok (' + (pf / 60).toFixed(1) + ' s, ' + (400 - p.hp) + ' total damage)');

  // ---- attack 2: triple claw ----
  g = spawn(); resetP(); p.x = 250; g.x = 330; start(g, 'claw'); let landed = 0, strikes = 0, wus = 0, last = 400, wasWu = 0, minAlt = 999, firstHit = -1, ff = 0;
  for (let f = 0; f < 400 && !(g.mv === 0 && f > 30); f++) {
    st = 'play'; step(); ff++; minAlt = Math.min(minAlt, g.alt);
    const w = g.mv === 'claw' && g.wu > 0; if (w && !wasWu) wus++; wasWu = w;
    if (p.hp < last) { strikes++; last = p.hp; if (firstHit < 0) firstHit = ff; p.inv = 0; p.hs = 0; p.vx = 0; p.x = 250; }
  }
  if (minAlt > 1) throw new Error('claw must land him (min alt ' + minAlt + ')');
  if (strikes !== 3) throw new Error('standing in range must take exactly 3 claws, got ' + strikes);
  if (wus !== 4) throw new Error('every claw (and the landing) must be telegraphed, got ' + wus + ' warnings');
  console.log('Claw -> ok (lands, 3 strikes, ' + wus + ' telegraphs)');
  // timing of each strike: wind-up at least 22 frames
  for (const i of [2, 5, 8]) if (GER_M.claw.fr[i] < 22 || GER_M.claw.fr[i + 1] > 6) throw new Error('claw ' + i + ' must be slow wind-up, fast strike');
  const claw = (n, setup) => { g = spawn(); resetP(); g.alt = 0; g.y = G; g.x = 300; g.f = -1; p.x = 250; setup && setup(); g.mv = 'claw'; g.mi = 3; g.mt = 0; gerClawHit(g, n); return g; };
  claw(1); if (!(p.hp < 400 - g.dm)) throw new Error('claw must be high damage');
  claw(1, () => { p.parry = 8; }); if (p.hp !== 400 || !(g.stagger > 0)) throw new Error('parried claw must stagger');
  claw(2, () => { p.inv = 10; p.roll = 10; }); if (p.hp !== 400) throw new Error('a roll must dodge the claw');
  claw(3, () => { p.x = 60; }); if (p.hp !== 400) throw new Error('claws must not reach far');
  console.log('Claw rules -> ok (parry staggers, roll dodges, short reach)');
  // after the claws he takes off again and flies
  g = spawn(); resetP(); p.x = 250; p.hp = p.mhp = 1e6; g.x = 330; start(g, 'claw'); let was = 0, altEnd = -1; for (let f = 0; f < 600 && altEnd < 0; f++) { st = 'play'; p.hp = p.mhp; step(); if (g.mv === 'claw') was = 1; else if (was) altEnd = g.alt; }
  if (!(altEnd > GER_FLY - 15)) throw new Error('he must take off after the claws (alt ' + altEnd + ')');
  console.log('Claw -> take-off -> ok');

  // ---- attack 3: ground slam (jump only) ----
  const slam = (setup, frames = 220) => {
    g = spawn(); resetP(); g.x = 200; g.f = 1; p.x = 420; g.mv = 'slam'; g.mi = 3; g.mt = 0; g.alt = gerTip('slam', 2)[1] * GER_K; g.y = G - g.alt; gerSlamHit(g);
    if (pj.filter(o => o.pk === 'gwave').length !== 2) throw new Error('the slam must send a wave each way');
    let hurtAt = -1, launched = 0; const hp = p.hp;
    for (let f = 0; f < frames; f++) { st = 'play'; setup && setup(f); step(); if (p.hp < hp && hurtAt < 0) { hurtAt = f; if (p.vy < -5) launched = 1; } if (hurtAt >= 0) break; }
    return { hurt: hurtAt >= 0, launched };
  };
  let r = slam(); if (!r.hurt) throw new Error('standing on the floor must get hit by the wave'); if (!r.launched) throw new Error('the wave must launch Dante');
  r = slam(() => { p.parry = 8; }); if (!r.hurt) throw new Error('a parry must NOT stop the wave');
  r = slam(() => { if (p.x > 330) { p.roll = 10; p.inv = 10; } }); if (!r.hurt) throw new Error('a roll must NOT stop the wave');
  r = slam(f => { p.y = G - 45; p.vy = 0; }); if (r.hurt) throw new Error('jumping must clear the wave');
  console.log('Slam wave -> ok (hits, launches, parry and roll fail, a jump clears it)');
  // wave reaches the whole arena
  g = spawn(); resetP(); g.x = 200; g.f = 1; gerSlamHit(g); let far = 0, minX = 1e9, maxX = -1e9; for (let f = 0; f < 300; f++) { st = 'play'; p.y = G - 60; p.vy = 0; step(); for (const o of pj) if (o.pk === 'gwave') { minX = Math.min(minX, o.x); maxX = Math.max(maxX, o.x); } }
  if (!(maxX > LW - 60 && minX < 60)) throw new Error('the shockwave must cross the whole arena (' + minX.toFixed(0) + '..' + maxX.toFixed(0) + ' of ' + LW + ')');
  console.log('Slam wave crosses the arena -> ok');
  // direct tail contact
  g = spawn(); resetP(); g.x = 200; g.f = 1; p.x = gerSlamX(g); gerSlamHit(g); if (!(400 - p.hp >= g.dm * 1.4)) throw new Error('direct tail contact must be high damage'); if (p.vy > -5) throw new Error('tail contact must launch');
  resetP(); p.x = gerSlamX(g); p.parry = 8; p.roll = 8; p.inv = 8; gerSlamHit(g); if (p.hp === 400) throw new Error('parry and roll must not stop the tail');
  resetP(); p.x = gerSlamX(g); p.y = G - 30; gerSlamHit(g); if (p.hp !== 400) throw new Error('jumping must clear the tail');
  console.log('Slam tail contact -> ok');
  // full AI telegraph
  g = spawn(); resetP(); p.x = 480; g.x = 330; g.f = 1; start(g, 'slam'); let swu = 0, sHit = -1, sf0 = -1;
  for (let f = 0; f < 250 && sHit < 0; f++) { st = 'play'; if (g.mv === 'slam' && sf0 < 0) sf0 = f; if (g.wu > 0) swu++; step(); if (pj.some(o => o.pk === 'gwave') || p.hp < 400) sHit = f - sf0; }
  if (sHit < 0 || swu < 55) throw new Error('slam must have a slow telegraph (warn ' + swu + ', wave at ' + sHit + ')');
  console.log('Slam telegraph -> ok (' + swu + ' warning frames, wave ' + sHit + ' frames after start)');

  // ---- stagger: falls, lands, 3 s on Normal, scaled by difficulty ----
  const staggerLen = (d) => {
    g = spawn(d); resetP(); p.hp = p.mhp = 1e6; g.x = 330; g.mv = 'sting'; g.mi = 1; g.mt = 5; staggerBoss(g, g.dm);
    let fall = 0, down = 0, sawFall = 0, sawStag = 0, early = 0;
    for (let f = 0; f < 800; f++) {
      st = 'play'; step();
      if (g.stagger > 0) { if (g.alt > 0) { fall++; sawFall |= g.am === 'fall'; if (g.stagger !== g.gs) early = 1; } else { down++; if (g.am === 'stag') sawStag = 1; } } else break;
    }
    if (early) throw new Error('the stagger timer must not run while he falls');
    if (!sawFall || !sawStag) throw new Error('stagger must show fall and stagger poses');
    return { fall, down };
  };
  const sl = {}; for (const d of ['easy', 'normal', 'hard', 'extreme']) sl[d] = staggerLen(d);
  if (sl.normal.down < 178 || sl.normal.down > 182) throw new Error('Normal stagger must be 3.0 s (got ' + sl.normal.down + ' frames on the floor)');
  if (!(sl.easy.down > sl.normal.down && sl.normal.down > sl.hard.down && sl.hard.down > sl.extreme.down)) throw new Error('stagger must shrink with difficulty ' + JSON.stringify(sl));
  if (sl.extreme.down < 100) throw new Error('higher difficulties must only slightly reduce the stagger');
  if (!(sl.normal.fall > 5 && sl.normal.fall < 60)) throw new Error('he must fall to the floor (' + sl.normal.fall + ')');
  console.log('Stagger -> ok (floor time easy ' + sl.easy.down + ', normal ' + sl.normal.down + ' = ' + (sl.normal.down / 60).toFixed(2) + ' s, hard ' + sl.hard.down + ', extreme ' + sl.extreme.down + '; fall ' + sl.normal.fall + ' f)');
  // staggered: hittable for x1.5, wakes up and takes off, no attack during stagger
  g = spawn(); resetP(); g.x = 330; staggerBoss(g, g.dm); run(40, () => { }); p.x = g.x - 30; p.f = 1; p.hitDone = 0; h0 = g.hp; if (g.alt > 0) throw new Error('should be down by now');
  resolveAttack(false); if (!(g.hp < h0)) throw new Error('a staggered Geryon must take damage');
  g.rec = 0; run(260, () => { p.hp = p.mhp = 1e6; }); if (!(g.alt > GER_FLY - 12)) throw new Error('he must take off after the stagger (alt ' + g.alt + ')');
  console.log('Stagger recovery -> ok (damage while down, takes off after)');
  // generic parry from hurt() (close range) must not double-stagger or shorten it
  g = spawn(); resetP(); g.x = 300; g.f = -1; p.x = 250; g.mv = 'claw'; g.alt = 0; g.y = G; g.mi = 3; g.mt = 0; p.parry = 8; gerClawHit(g, 1); run(80); let dn = 0; for (let f = 0; f < 400; f++) { st = 'play'; step(); if (g.stagger > 0) dn++; else break; }
  if (dn + 80 < 170) throw new Error('a close parry must still give the full stagger (' + dn + ')');
  console.log('Close-range parry stagger -> ok');

  // ---- wing gust: low health only, cooldown, never spammed ----
  const soak = (d, secs, hpFrac, pHp = 1e7) => {
    g = spawn(d, 0); resetP(); p.hp = p.mhp = pHp; g.hp = g.mh * hpFrac; const seen = {}, gusts = [], seq = []; let prev = 0, push = 0, pushBefore = 0, lastStag = -999, maxAlt = 0, bad = '';
    for (let f = 0; f < secs * 60; f++) {
      st = 'play'; p.hp = p.mhp; g.hp = Math.max(g.hp, g.mh * hpFrac * 0.999);
      const was = g.mv, px0 = p.x; step();
      if (g.stagger > 0) lastStag = f;
      if (g.mv && g.mv !== prev && g.mv !== 'rise') { seen[g.mv] = (seen[g.mv] || 0) + 1; seq.push(g.mv); if (g.mv === 'gust') { gusts.push(f); if (f - lastStag < 150) bad = 'gust right after a stagger'; pushBefore = Math.abs(p.x - g.x); } }
      if (g.mv === 'gust' && g.mi === 1) push = Math.max(push, Math.abs(p.x - g.x) - pushBefore);
      prev = g.mv || 0; maxAlt = Math.max(maxAlt, g.alt);
      if (f % 400 === 0) draw();
      if (g.alt < -0.01 || g.alt > GER_FLY + 20 || isNaN(g.x) || isNaN(g.y)) bad = 'bad position ' + g.alt + ' ' + g.x;
      // let the soak player wander near him so the gust condition can come up
      if (f % 90 === 0 && !p.grab) p.x = Math.max(40, Math.min(LW - 40, g.x + (R() < 0.5 ? -1 : 1) * 120));
      p.vx = 0;
    }
    if (bad) throw new Error(bad);
    return { seen, gusts, push, seq };
  };
  let s1 = soak('normal', 120, 1.0); if (s1.gusts.length) throw new Error('no gust above 40% health');
  let s2 = soak('normal', 240, 0.3);
  if (!s2.gusts.length) throw new Error('at low health he must use the gust (seen ' + JSON.stringify(s2.seen) + ')');
  for (let i = 1; i < s2.gusts.length; i++) if (s2.gusts[i] - s2.gusts[i - 1] < GER_GUST_CD) throw new Error('gust cooldown violated: ' + (s2.gusts[i] - s2.gusts[i - 1]) + ' frames');
  let consec = 0; for (let i = 1; i < s2.seq.length; i++) if (s2.seq[i] === 'gust' && s2.seq[i - 1] === 'gust') consec++;
  if (consec) throw new Error('gust must never repeat back to back');
  // two other attacks between any two gusts
  let sinceGust = 99; for (const m of s2.seq) { if (m === 'gust') { if (sinceGust < 2) throw new Error('fewer than two attacks between gusts'); sinceGust = 0; } else if (m !== 'rise') sinceGust++; }
  if (!(s2.push > 60)) throw new Error('the gust must push Dante away (push ' + s2.push + ')');
  console.log('Gust -> ok (none above 40% hp; ' + s2.gusts.length + ' in 240 s at low health, gaps ' + s2.gusts.slice(1).map((v, i) => ((v - s2.gusts[i]) / 60).toFixed(1) + 's').join(', ') + '; pushes ' + s2.push.toFixed(0) + ' px)');
  // in the gust he does no damage and it ends
  g = spawn(); resetP(); p.x = 260; g.x = 330; g.rg = 1; g.rec = 0; g.cmb = ['gust']; g.gN = 5; run(200, () => { if (p.hp < 400) throw new Error('the gust itself must not damage'); });
  if (g.mv === 'gust') throw new Error('the gust must end');
  console.log('Gust is harmless and ends -> ok');

  // ---- full soak on every difficulty: all attacks used, no stuck states ----
  for (const d of ['easy', 'normal', 'hard', 'extreme']) {
    const s = soak(d, 300, 0.35);
    for (const k of ['sting', 'claw', 'slam']) if (!s.seen[k]) throw new Error(d + ': move never used ' + k + ' ' + JSON.stringify(s.seen));
    console.log('AI soak ' + d + ' -> ok (' + JSON.stringify(s.seen) + ')');
  }
  // 100% health soak with a parrying dummy: forced staggers cycle cleanly
  g = spawn('normal', 0); resetP(); p.hp = p.mhp = 1e7; let stags = 0, wasS = 0;
  for (let f = 0; f < 60 * 120; f++) { st = 'play'; p.hp = p.mhp; if (g.mv === 'sting' && g.mi >= 1) { p.x = g.tx; p.parry = 10; } if (g.mv === 'claw' && g.mi >= 2) { p.x = g.x + g.f * 50; p.parry = 10; } if (g.stagger > 0) p.parry = 0; step(); if (g.stagger > 0 && !wasS) stags++; wasS = g.stagger > 0 ? 1 : 0; }
  if (g.alt < -0.01 || g.alt > GER_FLY + 20) throw new Error('altitude out of range after staggers ' + g.alt);
  if (stags < 5) throw new Error('forced parries must stagger him repeatedly (' + stags + ')');
  console.log('Stagger cycles -> ok (' + stags + ' parry staggers survived)');

  // ---- death ----
  g = spawn(); resetP(); g.hp = 1; hit(g, 9999, false);
  if (!g.dead || !gerDead.length) throw new Error('death must leave a corpse effect');
  let landedF = -1; for (let f = 0; f < 400; f++) { st = 'play'; step(); if (f % 15 === 0) draw(); if (landedF < 0 && gerDead[0] && gerDead[0].alt <= 0) landedF = f; }
  if (landedF < 5) throw new Error('he must fall from the air before dying on the ground (' + landedF + ')'); if (gerDead[0].alt !== 0) throw new Error('corpse must rest on the floor');
  g = spawn(); resetP(); g.alt = 0; g.y = G; g.hp = 1; hit(g, 9999, false); if (!g.dead) throw new Error('grounded kill'); draw();
  g = spawn(); g.mv = 'slam'; g.hp = 1; hit(g, 9999, false); if (pj.some(o => o.ge === g)) throw new Error('his waves must vanish with him');
  console.log('Death -> ok (falls ' + landedF + ' frames, then lies on the floor)');
  console.log('ALL GERYON TESTS PASSED');
}`, ctx);
