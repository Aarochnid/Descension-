// Dante's movement and swordsmanship: the turn, the skid, the in-between drawings (src/dante.js, src/render.js), the perfect parry, the finisher,
// the launcher, the dash cut and the charged strike (src/moves.js), and two relics worn together (src/relic.js). Everything goes through the real keys.
const { vm, ctx } = require('./harness.cjs');

vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const almost = (a, b, m, d = 1e-6) => ok(Math.abs(a - b) <= d, m + ': ' + a + ' is not ' + b);
  const press = a => tk(SET.keys[a] || DEF_KEYS[a], 1), free = a => tk(SET.keys[a] || DEF_KEYS[a], 0);
  function field(l, x = 700) {   // an empty, flat stretch of trial l
    load(l, 1, 0); en = []; pj = []; portals = []; hazards = []; dr = []; props = []; pits = []; ledges = []; LAND = null; qm = 1; sw = 1e6; gate = 0;
    for (const k in K) delete K[k]; for (const k in P) delete P[k];
    p.x = x; p.y = G; p.f = 1; p.inv = 0; p.hp = p.mhp; hitstop = 0; trans = 0; st = 'play'; windForce = 0;
  }
  function put(t, x, v = 0, el = 0) { const e = sp(t, x, v, el); e.hot = 1; e.cd = 9999; e.f = Math.sign(p.x - x) || -1; return e; }
  function go(n, f) { for (let i = 0; i < n; i++) { st = 'play'; qm = 1; for (const e of en) if (!e.boss) e.cd = Math.max(e.cd, 999); step(); if (f && f(i) === false) return i; } return n; }
  const world = (n, f) => { for (let i = 0, t; i < n;) { t = p.pAge; go(1); if (p.pAge !== t) i++; if (f) f(); } };   // n steps that were not swallowed by a hit-pause or slow motion

  // ---------- running, turning, stopping ----------
  field(4); press('right'); go(40); ok(p.rn > 25 && p.vx > 2.9, 'he runs');
  const legs = p.ph, x0 = p.x; go(5); almost((p.ph - legs + 1) % 1, (p.x - x0) / 78 % 1, 'the legs keep pace with the ground', 1e-3);
  free('right'); press('left'); go(1); ok(p.vx < -2 && p.f === -1, 'a turn never delays the controls'); ok(p.trn > 0, 'and it is drawn as a turn');
  const seen = new Set(); for (let i = 0; i < 9; i++) { drawTicks = 1; draw(); go(1); seen.add(p.trn); } ok(p.trn === 0 && seen.size >= 8, 'the turn is over in 8 steps');
  go(30); free('left'); const xs = p.x; go(1); ok(p.skd > 0, 'out of a run he skids'); go(20); ok(p.skd === 0 && Math.abs(p.vx) < 0.05, 'and stands');
  ok(xs - p.x > 6 && xs - p.x < 15, 'a skid is short: ' + (xs - p.x).toFixed(1) + ' px');
  field(4); press('right'); go(6); free('right'); go(1); ok(!(p.skd > 0), 'a short step does not skid');
  for (let k = 0; k < 24; k++) { field(4, 500); pits = [[640, 700]]; press('right'); while (p.x < 612 + k) go(1); free('right'); go(30); ok(p.y === G && !pitAt(p.x), 'a skid stops at the edge of a pit (' + k + ')'); }
  for (let k = 0; k < 24; k++) { field(4, 500); const L = { x: 480, w: 160, y: G - 50, k: 'ledge' }; ledges = [L]; p.y = L.y; p.onL = L; go(2); if (!p.onL) break; press('right'); while (p.x < 612 + k && p.onL) go(1); free('right'); const on = !!p.onL; go(30); ok(!on || p.y === L.y, 'nor does he skid off a ledge (' + k + ')'); }

  // ---------- the drawings ----------
  {
    const count = {}, note = () => { const [s, f, v] = dtNow(), q = dtSprite(s, f, v, 0); ok(q.cv && q.hand.every(Number.isFinite) && Number.isFinite(q.lean) && q.top < -20, 'drawing ' + s + ' ' + f); (count[s + v] = count[s + v] || new Set()).add(f); };
    field(4); for (let i = 0; i < 70; i++) { tm++; note(); }
    press('right'); go(26, note); go(90, note); free('right'); go(1); go(24, note);
    for (let i = 0; i < 6; i++) { press('jump'); go(50, note); free('jump'); go(4, note); }
    for (const [a, n] of [['atk', 40], ['roll', 40], ['parry', 30]]) for (let i = 0; i < 3; i++) { press(a); go(1); note(); free(a); go(n / 3 | 0, note); }
    p.hs = 8; go(8, note);
    const n = s => count[s] ? count[s].size : 0;
    ok(n('idle') === 16, 'breathing: 16 drawings, not ' + n('idle')); ok(n('run') === 24, 'running: 24, not ' + n('run')); ok(n('walk') >= 6, 'the first steps: ' + n('walk'));
    ok(n('atkh') >= 10 && n('atkv') >= 10, 'each strike: at least 10, not ' + n('atkh') + ' and ' + n('atkv')); ok(n('jump') >= 9, 'a jump: at least 9, not ' + n('jump')); ok(n('skid') >= 4 && n('dash') >= 7, 'the skid and the roll');
    // whole numbers still give the drawings the menus use, and neighbours differ by little
    for (const [s, m] of [['walk', 8], ['run', 8], ['idle', 4], ['jump', 3], ['dash', 4]]) for (let f = 0; f < m; f += 0.25) { const a = dtPose(s, f, '', 0), b = dtPose(s, f + 0.25, '', 0); ok(Math.hypot(a.hand[0] - b.hand[0], a.hand[1] - b.hand[1]) < 3.2 && Math.abs(a.lean - b.lean) < 0.2, s + ' has no jump at ' + f); }
    ok(dtSprite('run', 3, '', 0) === dtSprite('run', 3, '', 0), 'drawings are kept, not repainted');
  }

  // ---------- the perfect parry ----------
  field(24); { const e = put('brute', 742); press('parry'); go(2); ok(p.parry > 0, 'the parry is up'); const hp = p.hp; hurt(20, -1);
    ok(p.hp === hp && p.ctr > 0 && p.slo > 0, 'a parry in the last instant is perfect'); ok(e.open > 60, 'and leaves the foe open');
    go(8); const t0 = p.pAge; go(18); ok(p.pAge - t0 <= 8, 'the world slows: ' + (p.pAge - t0) + ' steps in 18'); free('parry');
    SWD.hr = 0; const h0 = e.hp; press('atk'); go(1); ok(p.slo === 0, 'acting ends the slow motion'); go(12); free('atk'); ok(e.hp < h0 - SWD.d * 3 || e.dead, 'the counter cannot miss, and it is critical'); ok(!p.ctr, 'there is one counter');
    const h1 = e.hp; go(30); press('atk'); go(14); free('atk'); ok(e.hp === h1, 'the next blow is an ordinary one again'); swRecalc(); }
  field(24); { put('brute', 742); press('parry'); go(8); hurt(20, -1); ok(p.hp === p.mhp && !p.ctr && !p.slo, 'a parry thrown early is only a parry'); free('parry'); }
  for (const [d, n] of [['easy', 6], ['normal', 5], ['hard', 4], ['extreme', 3]]) { diff = d; for (const age of [n - 1, n]) { field(24); put('brute', 742); press('parry'); go(1 + age); hurt(5, -1); ok(!!p.ctr === (age < n), d + ': ' + age + ' steps after the press'); free('parry'); } } diff = 'normal';
  field(24); press('parry'); go(1); hurt(5, 0); ok(p.ctr > 0 && !p.slo, 'a reflected shot gives the counter without slowing the world'); free('parry');

  // ---------- the finisher ----------
  field(24); { const e = put('imp', 735); go(1); press('use'); go(1); free('use'); ok(!p.fin && !finTarget(), 'a foe that still stands firm cannot be finished'); }
  for (const [t, v, x] of [['imp', 0, 738], ['wraith', 1, 662], ['brute', 1, 745], ['hound', 0, 740], ['minotaur', 0, 748]]) {
    field(54); const e = put(t, x, v); openFoe(e, 90); go(1); ok(finTarget() === e, t + ' can be finished');
    const n0 = STATS.fins || 0; press('use'); go(1); free('use'); ok(p.fin && p.f === Math.sign(x - 700), 'Dante turns to it');
    p.inv = 0; const hp = p.hp; p.hp = hp - 40; go(24, () => { hurt(999, 1); drawTicks = 1; draw(); }); ok(p.hp >= hp - 40, 'nobody reaches him while it lasts');
    world(30); ok(!p.fin && !p.pose, 'it ends'); ok(e.dead && !en.includes(e), t + ' falls'); ok(p.hp > hp - 40 && STATS.fins === n0 + 1, 'and gives a little health back');
  }
  field(24); { const e = put('brute', 742, 0, 1); openFoe(e, 90); const h = e.hp; press('use'); go(1); free('use'); world(60); ok(!e.dead && e.hp < h * 0.6, 'an elite is wounded, not ended: ' + (e.hp / h).toFixed(2)); ok(!finTarget(), 'and stands again'); }
  for (const l of [15, 45, 90]) {
    load(l, 1, 0); for (const k in K) delete K[k]; go(3); const b = en.find(e => e.boss); if (!b) continue; en = [b]; b.x = LW - 220; b.y = G; b.hid = 0; b.ghost = 0; p.x = b.x - 90; p.y = G; cancelBossMove(b); b.stagger = 120; hitstop = 0;
    go(1); ok(finTarget() === b, 'a staggered guardian (' + l + ') can be leapt upon'); const h = b.hp; let up = 0; press('use'); go(1); free('use'); ok(p.fin && p.fin.k === 'drive', 'he leaps');
    world(56, () => { up = Math.max(up, G - p.y); drawTicks = 1; draw(); }); const lost = (h - b.hp) / b.mh; ok(up > 40, 'onto its shoulders'); ok(!p.fin && p.y === G, 'and is down again'); ok(lost > 0.03 && lost < 0.2, 'it costs a guardian ' + (lost * 100).toFixed(1) + '% of its health');
    b.stagger = 60; p.x = b.x - 60; ok(!finTarget(), 'only once in a stagger'); b.stagger = 0; b.finD = 1; stepMoves(1); ok(!b.finD, 'and again in the next');
  }

  // ---------- the dash cut ----------
  field(24); { const a = put('imp', 760), b = put('brute', 790, 1); SWD.hr = 0; const ha = a.hp, hb = b.hp; let hits = 0; const was = a.hp; press('roll'); go(4); free('roll'); ok(p.roll > 0, 'he rolls'); press('atk'); go(1); free('atk'); ok(p.dcut > 0 && !p.roll, 'an attack in a roll is a dash cut');
    p.inv = 0; go(1); const w = [a.hp, b.hp]; world(16, () => { drawTicks = 1; draw(); }); ok(a.hp < ha && b.hp < hb, 'it cuts everything in the way'); ok(p.x > 775, 'and carries him through: ' + p.x.toFixed(0)); const h2 = a.hp + b.hp; world(20); ok(a.hp + b.hp === h2, 'each foe once'); swRecalc(); }
  field(24, 60); { press('roll'); go(1); press('atk'); go(1); ok(!p.dcut, 'not in the very first instant of the roll'); free('atk'); free('roll'); }

  // ---------- the charged strike ----------
  field(54); { const e = put('brute', 752, 1); SWD.hr = 1; e.hp = e.mh = 5000; e.poise = e.mpoise = 5000; press('atk'); world(8); const plain = (5000 - e.hp) / (fx.some(f => /^CRIT/.test(f.t)) ? 2 : 1); e.x = 752; world(40); ok(p.chT >= CHARGE_T, 'the blade is ready'); drawTicks = 1; draw(); const h = e.hp; e.x = 752; p.x = 700; free('atk'); world(10); const big = h - e.hp; e.x = 752;
    ok(big > plain * 1.9, 'a charged strike is worth several blows: ' + big + ' against ' + plain); ok(e.open > 40 && finTarget() === e, 'and leaves the strongest foe open'); ok(decals.some(d => d.k === 'crack'), 'the ground cracks'); swRecalc(); }
  field(54); { const e = put('imp', 752); press('atk'); world(24); ok(p.chT > 0 && p.chT < CHARGE_T, 'still gathering'); const h = e.hp; free('atk'); world(20); ok(e.hp === h && !p.hvy, 'let go too early, and nothing happens'); }
  field(54); { press('atk'); world(50); press('roll'); go(1); ok(!p.chT, 'a roll breaks the charge'); free('roll'); free('atk'); world(20); ok(!p.hvy, 'and no strike follows'); }

  // ---------- the launcher ----------
  for (const held of [1, 0]) { field(24); const e = put('imp', 735); e.hp = e.mh = 900; SWD.hr = 1; let foe = 0, me = 0; press('up'); press('atk'); go(1); free('up'); if (!held) { go(2); free('atk'); } world(26, () => { foe = Math.max(foe, G - e.y); me = Math.max(me, G - p.y); }); free('atk'); swRecalc();
    ok(foe > 30, 'the foe is thrown up: ' + foe.toFixed(0)); ok(held ? me > 30 : me < 1, held ? 'Dante follows while the button is held: ' + me.toFixed(0) : 'and stays below when it is not'); }

  // ---------- two relics ----------
  ok(Object.keys(PAIR).length === 15, 'fifteen pairs'); swReset(); field(24);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== j) {
    const a = RELIC_IDS[i], b = RELIC_IDS[j]; SWS.own = RELIC_IDS.slice(); SWS.used = []; SWS.rel = null; SWS.rel2 = null; swRecalc();
    ok(!swPair(b), 'a second relic needs a first'); ok(swSwitch(a) && swPair(b), a + ' and ' + b); ok(!swPair(a), 'not the same one twice');
    const q = swPairing(); ok(q && q.n && q.t && q.c && (q.hit || q.kill || q.swing || q.bleed || q.dot), a + '+' + b + ' has a power'); ok(SWD.rk === 'sword_' + a, 'the first gives the sword its look');
    const A = RELIC[a].mod, B = RELIC[b].mod, sum = (A.hr || 0) + (B.hr < 0 ? B.hr / 2 : B.hr || 0); almost(SWD.hr, pct1(80 + sum) / 100, a + '+' + b + ': Hit Rate', 0.0011);
    swSave(); SWS = {}; swLoad(); ok(SWS.rel === a && SWS.rel2 === b, 'both are saved'); ok(swTabHTML(true).includes(q.n), 'and named at Virgil');
    for (const t of ['imp', 'brute']) { const e = put(t, 730); e.hp = e.mh = 400; e.bn = 100; e.bld = 100; e.acd = 100; e.gld = 30; for (let k = 0; k < 60; k++) { p.extM = 1.5; p.atk = 6; blow(e, 1, false, { sure: 1 }); if (q.bleed) q.bleed(e); } for (let k = 0; k < 40; k++) stepMoves(1); kill(e); drawTicks = 1; draw(); en = []; lightBlades = []; dr = []; }
  }
  { SWS.rel = 'midas'; SWS.rel2 = 'lucifer'; swSwitch('lucifer'); ok(SWS.rel === 'lucifer' && SWS.rel2 === 'midas', 'the two can change places'); ok(swSwitch(null) && !SWS.rel && !SWS.rel2, 'and be put away'); almost(SWD.d, SW_BASE.d, 'plain steel again'); }
  { SWS.own = RELIC_IDS.slice(); SWS.used = RELIC_IDS.slice(); p.gd = 0; SWS.rel = 'midas'; ok(!swPair('lucifer') && !SWS.rel2, 'a change that cannot be paid for does not happen'); p.gd = 500; invAdd('s_blood', 9); const g = p.gd; ok(swPair('lucifer') && p.gd === g - SW_SWITCH.gold, 'and one that can is paid'); }
  swReset();

  // ---------- each new thing leaves nothing behind in the next trial ----------
  field(24); { const e = put('brute', 740); openFoe(e, 90); press('use'); go(6); free('use'); load(25, 1, 0); ok(!p.fin && !p.pose && !p.dcut && !p.chT && !p.ctr && !p.slo, 'a new trial starts clean'); draw(); }
  console.log('PASS moves');
}`, ctx, { filename: 'moves-test' });
