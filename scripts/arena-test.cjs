// The guardians' own ground (src/arena.js) and how five of them leave (src/ends.js): every arena turns when the fight does, what it does then is announced
// and fair, all of it stops when the guardian falls, and nothing is carried into the next trial.
const { vm, ctx } = require('./harness.cjs');

vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const press = a => tk(SET.keys[a] || DEF_KEYS[a], 1), free = a => tk(SET.keys[a] || DEF_KEYS[a], 0);
  const pic = () => { drawTicks = 1; draw(); };
  function fresh(l) { mode = 'descent'; load(l, 1, 0); for (const k in K) delete K[k]; for (const k in P) delete P[k]; hitstop = 0; trans = 0; st = 'play'; }
  // n steps with the guardian held still and Dante out of danger, so that only the arena acts
  function hold(n, f, inv = 9) { for (let i = 0; i < n; i++) { st = 'play'; p.hp = Math.max(p.hp, 1); if (inv) p.inv = inv; hitstop = 0; for (const e of en) { e.cd = 999; e.stagger = 40; } pj = []; step(); if (f && f(i) === false) return i; } return n; }
  const guard = () => en.filter(e => e.boss && !e.dead);
  const half = () => { for (const e of guard()) { e.hp = Math.floor(e.mh * 0.5); } };
  const KIND = ['fall', 'calm', 'burn', 'fall', 'flood', 'burn', 'fall', 'gild', 'flood', 'flood', 'burn', 'stone', 'fall', 'flood', 'plunge', 'burn', 'fall', 'freeze'];

  // ---------- eighteen arenas ----------
  ok(ARENA.length === 18, 'eighteen arenas'); ok(new Set(ARENA.map(q => q.say)).size === 18, 'each with its own line');
  for (let k = 0; k < 18; k++) {
    const l = (k + 1) * 5, q = ARENA[k]; fresh(l);
    ok(arn && arn.bi === k && arn.q === q, l + ': the arena is there'); ok(q.turn[KIND[k]], l + ': it turns by ' + KIND[k]);
    p.x = 60; hold(40); pic(); ok(!arn.t && !arn.e && !arn.falls.length, l + ': it keeps still until the fight turns');
    ok(arenaPace() === 1 && !arenaIce(), l + ': and does nothing to Dante');
    if (l === 30) { ok(!arenaTurned(), 'Cerberus has not even come yet'); arenaTurn(); } else half();
    st = 'play'; hitstop = 0; step(); hitstop = 0; step(); ok(arn.t > 0, l + ': at half health it turns');
    const seen = msg; let water = 0, stones = 0;
    if (l === 30) spawnBoss(5, LW - 60, 500);
    for (let r = 0; r < 12; r++) { hold(20); stones = Math.max(stones, arn.falls.length); pic(); }
    ok(arn.k === 1 && arn.e > 0.9, l + ': after four seconds it has changed: ' + arn.k + ' ' + arn.e.toFixed(2)); ok(wAmb && wAmb !== WC[ci].amb, l + ': and the light with it');
    if (q.turn.fall) ok(stones > 0, l + ': stones come down');
    ok((arenaPace() < 1) === !!q.turn.flood, l + ': only water slows him');
    // the guardian falls: everything calms down
    for (const e of guard()) { e.dead = 1; } en = en.filter(e => !e.boss); for (let r = 0; r < 14; r++) { st = 'play'; hitstop = 0; p.inv = 9; for (let i = 0; i < 20; i++) { hitstop = 0; en = []; portals = []; qm = 0; cerPend = null; step(); } pic(); }
    ok(arn.e === 0 && !arn.falls.length && arenaPace() === 1 && !arenaIce(), l + ': it is calm again: ' + arn.e);
    fresh(l + 1 > 90 ? 1 : l + 1); ok(!arn && wAmb === null && wWeather === null && !exits.length, l + ': nothing of it in the next trial'); pic();
  }
  fresh(4); hold(60); pic(); ok(!arn, 'an ordinary trial has no arena'); for (const l of [15, 25, 60, 85]) { fresh(l - 1); hazards.push({ type: 'vents', x: 200, w: 36, t: 0 }); load(l, 0, 0); ok(!hazards.length, l + ': no trap of the trial before stays in the arena'); }
  startBossRush(3); hold(5); pic(); ok(arn && arn.bi === 3, 'the Boss Rush is fought in the same places');
  for (const lite of [0, 1]) { SET.light = lite; fresh(90); half(); hold(200); pic(); } SET.light = 1;

  // ---------- water, ice ----------
  const speed = () => { press('right'); hold(20); const v = p.vx; free('right'); return v; };
  fresh(45); p.x = 60; const dry = speed(); arenaTurn(); hold(200); p.x = 60; p.rn = 0; const wet = speed(); ok(wet < dry * 0.88 && wet > dry * 0.8, 'wading costs about a seventh: ' + dry + ' ' + wet);
  p.brn = 100; hold(2); ok(p.brn === 0, 'the Styx puts a burning man out'); fresh(70); arenaTurn(); hold(200); p.brn = 100; hold(2); ok(p.brn > 0, 'Phlegethon does not');
  fresh(50); arenaTurn(); hold(200); p.x = 100; p.dc = 0; press('roll'); hold(3); ok(Math.abs(p.vx) > 5, 'a roll is as fast as ever'); free('roll');
  const slide = turn => { fresh(90); en = []; portals = []; spawnBoss(17, LW - 30, 900); if (turn) { arenaTurn(); hold(200); } p.x = 100; press('right'); hold(30); free('right'); const x = p.x; hold(60); return p.x - x; };
  { const a = slide(0), b = slide(1); ok(b > a * 2 && b < 70, 'the frozen floor slides: ' + a.toFixed(1) + ' and ' + b.toFixed(1)); }

  // ---------- what falls is announced, hurts whoever stands under it, and never decides the fight ----------
  for (const l of [5, 20, 35, 65, 85]) {
    fresh(l); p.x = 150; const e = guard()[0]; e.x = LW - 40; arenaTurn(); hold(60); arn.falls = []; arn.next = 1; p.vx = 0; hold(1); ok(arn.falls.length === 1, 'a stone is on its way');
    const o = arn.falls[0]; ok(Math.abs(o.x - p.x) <= 36, 'it is meant for him'); p.x = o.x; p.hp = p.mhp; p.inv = 0; let t = 0;
    hold(130, () => { t++; p.x = o.x; p.vx = 0; arn.next = 999; e.hurtT = 0; return p.hp === p.mhp && arn.falls.includes(o); }, 0);
    ok(t > FALL_WARN && t < FALL_WARN + 30, l + ': he has a second to get away: ' + t); ok(p.hp < p.mhp && p.hp > p.mhp * 0.6, l + ': it hurts, no more: ' + (p.mhp - p.hp)); ok(arn.rub.length === 1, 'and lies there afterwards');
    p.x = 60; e.ent = 0; const drop = () => { arn.falls = [{ x: e.x, t: FALL_WARN, y: G - 12, vy: 4, a: 2, k: arn.q.turn.fall }]; hold(3, () => { e.y = G; arn.next = 999; }); };
    const h0 = e.hp; drop(); ok(h0 - e.hp > 0 && h0 - e.hp <= e.mh * 0.03, l + ': the guardian is not spared: ' + (h0 - e.hp)); e.hp = 1; drop(); ok(e.hp === 1 && !e.dead, l + ': but the last blow is left to Dante');
  }

  // ---------- burning walls ----------
  for (const l of [15, 30, 55, 80]) {
    fresh(l); en = en.filter(e => e.boss); cerPend = null; portals = []; if (!en.length) spawnBoss(5, LW / 2, 900); for (const e of en) e.x = LW / 2; arenaTurn(); hold(200);
    const at = x => { p.hp = p.mhp; let h = 0; for (let i = 0; i < 90; i++) { hold(1, 0, 0); p.x = x; p.y = G; p.vx = 0; p.vy = 0; h = Math.max(h, p.mhp - p.hp); } return h; };
    ok(at(12) > 0 && at(LW - 12) > 0, l + ': both walls burn'); ok(at(60) === 0 && at(LW / 2) === 0, l + ': the rest of the floor does not');
    p.inv = 0; p.x = 12; p.y = G - 60; p.vy = 0; const hp = p.hp = p.mhp; stepEdges(); ok(p.hp === hp, l + ': above it he is safe');
    for (const e of en) e.dead = 1; en = []; for (let i = 0; i < 240; i++) { hitstop = 0; p.inv = 9; st = 'play'; qm = 0; p.x = 80; step(); } ok(at(LW - 38) === 0, l + ': the way out is clear');
  }

  // ---------- the endings ----------
  const EX = { hom: 5, vir: 10, cle: 15, mid: 40, arg1: 45, arg2: 50, arg3: 70 };
  for (const [k, l] of Object.entries(EX)) for (const side of [-1, 1]) {
    fresh(l); let e = guard()[0]; e.x = side < 0 ? 40 : LW - 60; e.f = side; p.x = LW / 2;
    if (k === 'mid') { midInit(e, 2); e.form = 2; } if (k === 'arg3') { e.bi = 9; delete e.nes; argInit(e, 3); }
    if (side > 0) e.y = G - 50; pj = [{ x: 100, y: 100, vx: 1, vy: 0, dm: 5, l: 200, rw: 5 }]; if (k === 'arg3') p.grab = { e, t: 10, coil: 1 };
    e.hp = 0; kill(e); ok(exits.length === 1 && exits[0].k === k, l + ': ' + k + ' leaves in his own way: ' + (exits[0] || {}).k); ok(!pj.length, 'and nothing he threw still flies'); if (k === 'arg3') ok(!p.grab, 'and he lets go of Dante');
    const z = exits[0]; let n = 0, near = 1e9; dr = [];
    while (exits.length && n < 1700) { st = 'play'; hitstop = 0; p.inv = 9; if (k === 'vir') { p.x = Math.max(60, Math.min(LW - 60, p.x + side)); const [a, b] = wispAt(z); if (z.t === 203) near = Math.hypot(a - p.x, b - (p.y - 24)); } step(); if (n < 340 ? n % 4 === 0 : n % 60 === 0) pic(); n++; }
    ok(!exits.length && n >= EXIT_T[k] - 2 && n <= EXIT_T[k] + 2, k + ' comes to an end: ' + n); if (k === 'vir') ok(near < 14, 'the light finds Dante while he walks: ' + near.toFixed(1)); ok(st === 'play' && p.hp > 0, 'the game goes on');
  }
  ok(VERSE_X.length === VERSE.length && VERSE_X.w < 260 && VERSE_X.every((x, i) => !i || x > VERSE_X[i - 1]), 'the verse fits on the screen: ' + VERSE_X.w.toFixed(0));
  for (const l of [20, 25, 35, 55, 60, 65, 75, 85]) { fresh(l); const e = guard()[0]; e.hp = 0; kill(e); hold(20); pic(); ok(!exits.length, l + ': the others keep the endings they had'); }
  fresh(5); { const e = guard()[0]; kill(e); hold(30); fresh(6); ok(!exits.length, 'an ending is not carried into the next trial'); }
  fresh(5); { const e = guard()[0]; kill(e); en = []; for (let i = 0; i < 90; i++) { hitstop = 0; st = 'play'; qm = 0; p.inv = 9; step(); } ok(gate, 'the gate does not wait for the ending'); }
  console.log('PASS arena');
}`, ctx, { filename: 'arena-test' });
