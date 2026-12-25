// What a trial asks (src/goals.js): the altar, the flood and the hunt can each be won, cannot be cheated, never lock the gate, and leave nothing behind.
// TEST_PART=a|b|c runs one part only: the altar, the flood, the hunt.
const { vm, ctx } = require('./harness.cjs');
ctx.PART = process.env.TEST_PART || 'abc';

vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const press = a => tk(SET.keys[a] || DEF_KEYS[a], 1), free = a => tk(SET.keys[a] || DEF_KEYS[a], 0);
  const pic = () => { drawTicks = 1; draw(); };
  function fresh(l, k, m = 'descent') { mode = m; goalNext = k || null; load(l, 1, 0); for (const q in K) delete K[q]; for (const q in P) delete P[q]; hitstop = 0; trans = 0; st = 'play'; }
  function go(n, f, inv = 9) { for (let i = 0; i < n; i++) { st = 'play'; if (inv) { p.inv = inv; p.hp = Math.max(p.hp, 1); } hitstop = 0; if (f && f(i) === false) return i; step(); } return n; }
  const stand = x => { p.x = x; p.y = G; p.vx = 0; p.vy = 0; p.pit = null; };

  if (PART.includes('a')) {
  // ---------- which trial asks for what ----------
  { const c = {}; for (let l = 1; l <= 90; l++) { const k = goalKind(l); ok(GOAL_NAME[k], l + ' has a goal'); if (l % 5) c[k] = (c[k] || 0) + 1; else ok(k === 'slay', 'guardians are simply fought'); }
    ok(c.slay + c.altar + c.flood + c.hunt === 72 && c.slay <= 40 && c.altar >= 9 && c.flood >= 9 && c.hunt >= 9, 'every kind is met often: ' + JSON.stringify(c)); ok(goalKind(1) === 'slay' && goalKind(2) === 'slay', 'the first two are plain'); }
  for (let i = 0; i < 9; i++) { const s = GOAL_PLAN[i]; ok(s.length === 8 && !/(.)\\1\\1/.test(s) && new Set(s).size === 4, 'circle ' + (i + 1) + ' asks for each kind: ' + s); }
  for (const l of [5, 10, 90]) { fresh(l); ok(!goal, 'no goal against a guardian'); }
  fresh(12); endlessStart(); ok(!goal && mode === 'endless', 'none in the Endless Grinding'); endlessFinish(2);

  // ---------- the altar ----------
  for (const l of [3, 14, 23, 37, 44, 52, 66, 78, 84]) for (const d of ['normal', 'extreme']) {
    diff = d; fresh(l, 'altar'); const g = goal; ok(g.k === 'altar', l + ': there is room for an altar'); ok(!pitAt(g.x - 50) && !pitAt(g.x + 50) && Math.abs(lift(g.x - 50) - lift(g.x + 50)) < 1, l + ': on level ground');
    ok(!en.some(e => !e.nm && !e.perch && Math.abs(e.x - g.x) < 60), l + ': nobody stands on it'); ok(qm === 0 && g.all > 2, l + ': all who are missing wait for it: ' + g.all); ok(!gate, 'the gate is shut'); pic();
    p.x = 40; go(120); ok(!g.lit && g.v === 0, l + ': it sleeps until he comes');
    const n0 = g.all; let most = 0, t = 0; stand(g.x);
    while (!g.done && t < 3000) { go(1); stand(g.x); t++; if (t % 90 === 0) pic(); most = Math.max(most, en.filter(e => e.hot).length); for (const e of en) if (e.hot && t % 150 === 0) kill(e); }
    ok(g.done && t > 600 && t < ALTAR_T + 60, l + ' ' + d + ': held for ' + (t / 60).toFixed(1) + ' s'); ok(g.out >= Math.min(n0, 1) && most < 16, l + ': they come in turns: ' + most); go(3); ok(gate === 1, 'and the gate opens'); go(40, () => pic());
  }
  diff = 'normal';
  { fresh(14, 'altar'); const g = goal; stand(g.x); go(300, () => { stand(g.x); en = []; portals = []; }); const c = g.c, v = g.v; ok(c === 1 && v > 0.34, 'a third is won: ' + v.toFixed(2));
    go(900, () => { stand(60); en = []; portals = []; }); ok(g.c === 1 && Math.abs(g.v - 1 / 3) < 0.05 && g.v >= 1 / 3 - 1e-9, 'away from it the light sinks, but not below the last bowl: ' + g.v.toFixed(3));
    p.y = G - 160; p.vy = 0; const w = g.v; g.on = 0; stepAltar(g); ok(g.on === 0, 'nobody holds it from the sky'); }
  { fresh(14, 'altar'); const g = goal; g.v = 0.99; g.c = 2; g.lit = 1; g.out = g.all; en = []; const a = sp('brute', g.x + 60, 0, 0), b = sp('imp', g.x - 50, 0, 0); a.hot = b.hot = 1; b.hp = 1; stand(g.x); p.hp = 50; go(30, () => stand(g.x)); ok(g.done && b.dead && !a.dead && a.hp < a.mh * 0.6 && a.st > 0, 'its light breaks them'); ok(p.hp > 50, 'and mends him'); }

  }
  if (PART.includes('b')) {
  // ---------- the flood ----------
  const intoPit = () => { let x = p.x, y = p.y, v = p.vy; while (y < G) { v += 0.5; y += v; x += 3; } return pitAt(x - 6) || pitAt(x + 4); };
  let dry = 0, runs = 0; va = 1;   // from the second circle on he can jump twice
  for (const l of [7, 14, 24, 36, 41, 58, 63, 72, 89]) {
    fresh(l, 'flood'); const g = goal; ok(g.done === 1 && qm === 0, l + ': the gate is open'); step(); ok(gate === 1, 'at once'); ok(dr.filter(d => d.g).length > 8, 'coins lie along the way');
    // he only runs, and jumps the pits: the flood must be slower than that
    let t = 0; en = en.filter(e => e.perch); press('right');
    while (p.x < LW - 60 && t < 3200) { st = 'play'; hitstop = 0; p.hp = p.mhp; const q = pits.find(q => q[0] - p.x > -4 && q[0] - p.x < 14); if (q && p.y >= G && !p.pit || p.vy > 1.5 && !p.djUsed && !p.pit && intoPit()) press('jump'); step(); if (p.vy >= 0) free('jump'); t++; if (t % 40 === 0) pic(); }
    free('right'); runs++; if (!g.wet) dry++; ok(p.x >= LW - 60, l + ': he gets out: ' + p.x + ' of ' + LW); ok(p.x - g.x < 1500, l + ': it stays close behind: ' + (p.x - g.x | 0));
  }
  ok(dry >= runs - 2, 'whoever runs stays dry: ' + dry + ' of ' + runs);
  { fresh(44, 'flood'); const g = goal; go(100, () => stand(60)); ok(g.x < -100 && !g.wet, 'it gives fair warning'); p.inv = 0; const h = p.hp = p.mhp; let t = 0; go(900, () => { t++; stand(60); return p.hp === h; }, 0); ok(g.wet && t > 100, 'whoever stays is caught: ' + t); ok(p.hp > h * 0.9, 'one wave does not kill: ' + (h - p.hp)); ok(goalPace() < 1, 'and he wades');
    const L = { x: 900, w: 120, y: G - LEDGE_HIGH }; ledges.push(L); pits = pits.filter(q => q[1] < 860 || q[0] > 1060); LAND = null; g.x = 1200; p.x = 950; p.y = L.y; p.vy = 0; p.onL = L; p.inv = 0; p.hp = h; go(60, () => { p.x = 950; en = []; }, 0); ok(p.hp === h, 'a high ledge is dry');
    en = []; pits = []; const e = sp('brute', 700, 0, 0); g.x = 1200; const c = p.gd, n = dr.length; go(60); ok(e.dead && dr.length <= n && p.gd <= c + 60, 'it takes its own, and what they carried'); pic(); }
  { fresh(44, 'flood'); go(3); goal.wet = 0; const c = p.gd; p.x = LW - 30; en = []; step(); ok(p.gd > c, 'dry feet are rewarded'); ok(trans > 0, 'and he is through'); }
  { fresh(44, 'flood'); en = []; LAND = new Float32Array(LAND ? LAND.length : Math.ceil(LW / 4) + 2).fill(0); raise(600, 40, 800, 40, 45); ok(floodDeep({ x: 900, h: 40 }, 700, G) < 0 && floodDeep({ x: 900, h: 40 }, 500, G) > 30, 'a hill stands out of it'); }

  }
  if (PART.includes('c')) {
  // ---------- the hunt ----------
  va = 1;
  for (let i = 0; i < 9; i++) for (const l of [i * 10 + 7, i * 10 + 3]) {
    fresh(l, 'hunt'); const g = goal, e = g.e; ok(g.k === 'hunt' && e && e.qry === QUARRY[i], l + ': one is marked'); ok(e.x < LW * 0.36, 'he is met early'); pic();
    p.x = Math.max(40, e.x - 60); go(40, () => { for (const o of en) o.cd = 60; }); pic(); ok(e.met, l + ': he is announced');
    for (const k of [1, 2]) {
      const x0 = e.x, others = en.length; e.st = e.stagger = 0; e.y = G; e.vy = 0; e.leap = null; e.hp = e.mh * (k === 1 ? 0.6 : 0.3); let t = 0; go(90, () => e.ran < k); go(1); ok(e.ran === k && e.flee, l + ': struck, he runs as soon as his feet touch the ground (' + k + ')'); const from = e.x;
      go(1300, () => { t++; p.x = Math.min(from, LW - 500); p.y = G; for (const o of en) if (o !== e) o.cd = 60; if (t % 50 === 0) pic(); return !!e.flee && !e.dead; }); ok(!e.dead && !e.flee && !pitAt(e.x), l + ': he gets away, over the pits as well: ' + e.x + ' ' + e.flee); ok(e.x > from + 150 || LW - 80 - p.x < 260, l + ': far away: ' + from + ' -> ' + e.x);
    }
    ok(!gate, 'the gate waits for him'); const left = en.length; e.hp = 1; p.x = e.x; hit(e, 50, false, 0, 0); go(3); ok(g.done && gate, l + ': he falls, and the gate opens'); ok(en.length > 0 || left <= 1, 'whoever else is left'); pic();
  }
  { fresh(18, 'hunt'); const e = goal.e; en = [e]; e.hp = 1; e.cause = 'pit'; kill(e); step(); ok(goal.done && gate, 'a fall into a pit counts'); }
  { fresh(18, 'hunt'); en = []; portals = []; qm = 0; step(); ok(gate, 'and the gate never stays shut on an empty trial'); }

  // ---------- nothing is left behind ----------
  for (const k of ['altar', 'flood', 'hunt']) { fresh(27, k); go(200); fresh(21); ok(goal.k === goalKind(21) && goal.t === 0 && trialT === 0, 'a new trial, a new goal'); fresh(25); ok(!goal, 'none for the guardian'); pic(); }
  { mode = 'run'; runStart(); const seen = []; for (const s of RUN_STAGES) { load(s, 1, 1); seen.push(goal ? goal.k : '-'); } ok(seen.includes('altar') && seen.includes('flood') && seen.includes('hunt'), 'the Pilgrimage has them too: ' + seen.join(' ')); runFinish(0); }
  }
  console.log('PASS goals (' + PART + ')');
}`, ctx, { filename: 'goals-test' });
