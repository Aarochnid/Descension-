// Bands of foes: how many there are, that they wake together, take turns, flank and cover; foes with a name and their tricks; weight; how they fall.
const { vm, ctx } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const keep = () => { st = 'play'; p.inv = 99; p.hp = p.mhp; };
  const go = (n, fn) => { for (let i = 0; i < n; i++) { keep(); if (fn && fn(i)) return i; step(); } return n; };
  const flat = (l = 23) => { load(l, 1, 0); en = []; pj = []; portals = []; hazards = []; dr = []; props = []; pits = []; ledges = []; if (typeof raises !== 'undefined') raises = []; qm = 0; sw = 1e6; p.x = 700; p.y = G; p.vx = 0; bodies = []; };
  const put = (t, x, v = 0, el = 0) => { const e = sp(t, x, v, el); e.hot = 1; e.band = 1; e.part = partOf(e); return e; };
  mode = 'descent'; diff = 'normal';

  // ---- how many, and how they stand ----
  for (const l of [1, 2, 4, 13, 27, 38, 46, 58, 69, 77, 89]) for (let k = 0; k < 4; k++) {
    load(l, 1, 0);
    const all = en.length + (goal && goal.late ? goal.late.length : 0);   // an altar sends those who stand around it away until it is lit
    ok(all >= 2 && all <= 55, 'trial ' + l + ' holds ' + all + ' foes');
    ok(qm <= 11, 'a few more to come, not a crowd: ' + qm);
    const B = {}; for (const e of en) if (e.band && !e.perch) (B[e.band] = B[e.band] || []).push(e);
    for (const b in B) { const X0 = B[b].filter(e => !e.nm && !e.qry).map(e => e.x); if (!X0.length) continue; ok(Math.max(...X0) - Math.min(...X0) < 330, 'trial ' + l + ': a band stands together (' + Math.round(Math.max(...X0) - Math.min(...X0)) + ')'); ok(B[b].length <= 9, 'a band is small: ' + B[b].length); }
    if (l < 3) ok(en.every(e => e.t === 'imp'), 'the first trials hold imps only');
  }
  console.log('Few foes, in bands -> ok');

  // ---- they wake together ----
  flat(); const b1 = [put('imp', 1000), put('brute', 1040), put('wraith', 1080, 1)]; b1.forEach(e => { e.hot = 0; e.home = e.x; }); const lone = put('imp', 1250); lone.hot = 0; lone.band = 2;
  p.x = 400; go(60); ok(b1.every(e => !e.hot && Math.abs(e.x - e.home) < 40), 'asleep, they stroll about their place');
  p.x = 810; go(3); ok(b1.every(e => e.hot), 'one sees him and the whole band wakes'); ok(!lone.hot, 'another band sleeps on'); ok(b1.some(e => e.alert > 0), 'a mark shows that he was seen');
  hit(lone, 1, false); ok(lone.hot, 'a blow wakes a sleeper');
  console.log('Bands wake together -> ok');

  // ---- turns ----
  for (const [d, most] of [['easy', 1], ['normal', 2], ['extreme', 3]]) {
    diff = d; flat(); for (let i = 0; i < 6; i++) put(['imp', 'brute', 'hound', 'imp', 'golden', 'wrath'][i], 560 + i * 60); 
    let top = 0, blows = 0, sum = 0, wait = 0, near = 0; const was = new Map();
    go(1500, i => { for (const e of en) if (i > 200 && !(e.tok > 0) && !foeBusy(e) && e.y >= G && !e.leap && !(e.fol > 0) && e.part !== 'r') { wait++; if (Math.abs(e.x - p.x) < 30) near++; } const n = en.filter(e => e.part !== 'r' && foeBusy(e)).length; top = Math.max(top, n); sum += n; for (const e of en) { const b = foeBusy(e); if (b && !was.get(e)) blows++; was.set(e, b); } });
    ok(top <= most + 1, d + ': ' + top + ' strike at once'); ok(blows >= 6, d + ': they do attack (' + blows + ')');
    ok(wait > 500 && near < wait * 0.12, d + ': those who wait keep their distance (' + near + ' of ' + wait + ')');
  }
  diff = 'normal';
  console.log('They take turns -> ok');

  // ---- flank and cover ----
  flat(); for (let i = 0; i < 5; i++) put('imp', 760 + i * 24); let both = 0; go(700, () => { if (en.some(e => e.x < p.x - 20) && en.some(e => e.x > p.x + 20)) both++; }); ok(both > 200, 'light ones slip round his back: ' + both);
  flat(); const fr = put('brute', 860), ar = put('imp', 800, 3), ar2 = put('wraith', 830, 1); let cover = 0; go(600, i => { if (i > 200 && Math.abs(fr.x - p.x) < Math.abs(ar.x - p.x) && Math.abs(fr.x - p.x) < Math.abs(ar2.x - p.x)) cover++; }); ok(cover > 260, 'the big one stands in front of those who shoot: ' + cover);
  flat(); pits = [[800, 860]]; const gd = put('brute', 875), lt = put('imp', 900); let camp = 1e9; p.x = 740; go(240, i => { if (i > 160) camp = Math.min(camp, gd.x - 860); return 0; }); ok(camp > 40, 'a heavy foe leaves him room to land behind a pit: ' + Math.round(camp)); go(500, () => lt.x < 800 && lt.y >= G); ok(lt.x < 805 || lt.dead, 'a light one leaps over it');
  console.log('They flank, cover and leave room to land -> ok');

  // ---- foes with a name ----
  ok(NAMED.length === 18 && [0, 1, 2, 3, 4, 5, 6, 7, 8].every(c => NAMED.filter(q => q.c0 === c).length === 2), 'two for every circle');
  let met = 0; for (let k = 0; k < 160; k++) { load(23 + (k % 7), 1, 0); if (en.some(e => e.nm)) met++; } ok(met > 20 && met < 110, 'they are rare: ' + met + ' of 160 trials');
  const lord = (k, x = 780) => { const q = NAMED.find(q => q.k === k); flat(q.c0 * 10 + 6); const e = spawnNamed(x, q); en = [e]; e.x = x; e.hot = 1; return e; };
  for (const q of NAMED) { flat(q.c0 * 10 + 6); const e = spawnNamed(820, q); en.forEach(o => o.hot = 1); go(420, i => { if (i % 40 === 0) { drawTicks = 1; draw(); } }); ok(en.includes(e) || e.dead, q.n); ok(Number.isFinite(e.x) && Number.isFinite(e.hp), q.n + ' stays sound'); }
  let e = lord('rise'); kill(e); ok(!e.dead && e.lie > 0, 'the first death does not hold it'); hit(e, 99, false); ok(e.lie > 0 && e.hp === 1, 'nothing hurts it while it lies'); go(130); ok(e.hp > e.mh * 0.4 && !e.ghost, 'it rises with half its strength'); kill(e); ok(e.dead, 'the second death does');
  e = lord('rise'); e.cause = 'pit'; kill(e); ok(e.dead, 'a pit is final');
  e = lord('blink'); p.f = 1; e.x = 760; hit(e, 3, false); hit(e, 3, false); go(4); ok((e.x - p.x) * p.f < 0, 'struck twice, it is behind him');
  e = lord('rally'); const k1 = put('imp', 800); let hp = e.hp; hit(e, 40, false); const shielded = hp - e.hp; k1.dead = 1; en = [e]; e.x = 780; hp = e.hp; hit(e, 40, false); ok(shielded < (hp - e.hp) * 0.7, 'its people shield it'); const k2 = put('imp', 820); e.trk = 85; go(12, () => { e.wu = 0; e.cd = 60; e.mk = null; }); ok(k2.buff > 200, 'it drives them on');
  e = lord('feed'); const food = put('imp', 830); food.st = 400; e.hp = e.mh * 0.3; e.trk = 300; go(200, () => { e.cd = 60; e.tok = 0; return food.dead; }); ok(food.dead && e.hp > e.mh * 0.5, 'it devours its own and heals');
  e = lord('thief'); p.gd = 300; e.phw = 1e9; e.ak = 5; e.x = p.x + 40; stepNamed(e); ok(p.gd < 300 && e.purse > 0 && e.flee > 0, 'it takes coins and runs'); const purse = e.purse, f0 = Math.abs(e.x - p.x); e.ak = 0; go(60); ok(Math.abs(e.x - p.x) > f0 + 40, 'away from him'); dr = []; kill(e); ok(dr.reduce((a, d) => a + (d.g || 0), 0) > purse, 'and pays them back');
  e = lord('burn', 900); let fires = 0, most = 0; go(300, () => { const n = hazards.filter(h => h.type === 'pyre' && h.foe).length; if (n) fires++; most = Math.max(most, n); }); ok(fires > 60 && most < 7, 'the ground burns where it walks: ' + fires + ', ' + most);
  flat(46); const im = put('imp', 900); hazards.push({ type: 'pyre', x: 900, w: 34, t: 0, life: 130, foe: 1 }); let ih = im.hp; for (let i = 0; i < 60; i++) { im.x = 900; keep(); step(); } ok(im.hp === ih, 'it does not burn its own'); p.x = 900; p.hp = p.mhp; let burnt = 0; for (let i = 0; i < 40; i++) { st = 'play'; p.inv = 0; im.x = 1200; p.x = 900; const h0 = p.hp; step(); if (p.hp < h0) burnt = 1; } ok(burnt, 'but it burns him');
  e = lord('frost', 740); go(8); ok(p.chill > 0, 'the cold slows him');
  e = lord('thorn', 760); p.f = 1; e.f = -1; e.st = 0; hp = e.hp; hit(e, 50, false); const front = hp - e.hp; e.f = 1; hp = e.hp; hit(e, 50, false); ok(front < (hp - e.hp) * 0.4, 'blows from the front are turned: ' + front);
  e = lord('split'); hit(e, e.hp * 0.6, false); ok(en.filter(o => o.nm).length === 2, 'at half its strength it is two');
  e = lord('quake', 770); e.trk = 1; e.ak = 9; const p0 = pj.length; stepNamed(e); ok(pj.length > p0, 'its blows run along the ground'); go(60, () => { drawTicks = 1; draw(); });
  e = lord('blink'); const n0 = Object.keys(STATS.named || {}).length, s0 = META.souls; dr = []; kill(e); ok(dr.filter(d => d.g).length >= 9 && dr.filter(d => d.it).length >= 2, 'a sure reward'); ok(STATS.named[e.nm.n] >= 1 && META.souls > s0, 'and it is remembered');
  console.log('Foes with a name: 18, ten tricks, a sure reward -> ok');

  // ---- weight ----
  flat(); e = put('brute', 780); e.m = 'wu'; e.wu = 4; let q = foeStance(e); ok(q.r < -0.05 && q.sy < 1 && q.dx < 0, 'it gathers itself'); e.wu = 0; e.ak = 4; e.m = 'atk'; q = foeStance(e); ok(q.r > 0.1 && q.dx > 4, 'and throws itself into the blow'); e.ak = 0; e.fol = 16; q = foeStance(e); ok(q.r > 0.15, 'its weight carries it on'); e.fol = 0; e.hurtT = 8; e.st = 20; q = foeStance(e); ok(q.r < 0 && q.sx > 1, 'a blow throws it back'); e.hurtT = 0; e.st = 0; e.sq = 12; q = foeStance(e); ok(q.sy < 0.85, 'it lands heavily');
  e.sq = 0; e.y = G - 60; e.st = 30; e.vy = 0; go(40); ok(e.y === G, 'down again'); e = put('imp', 760); foeLeap(e, 640, 50); let sq = 0; go(60, () => { sq = Math.max(sq, e.sq || 0); }); ok(sq >= 11, 'a leap ends in a crouch');
  for (const t of ['imp', 'brute', 'wraith']) { const seen = new Set(), z = put(t, 760); for (let w = 18; w > 0; w--) { z.wu = w; z.m = 'wu'; tm++; seen.add(foeFrame(z, 0).join()); } z.wu = 0; for (let a = 10; a > 0; a--) { z.ak = a; z.m = 'atk'; seen.add(foeFrame(z, 0).join()); } z.ak = 0; for (let f = 16; f > 0; f--) { z.fol = f; z.m = 'idle'; seen.add(foeFrame(z, 0).join()); } ok(seen.size >= 14, t + ': a strike runs through ' + seen.size + ' drawings'); for (const k of seen) { const [m, f] = k.split(','); ok(mkE(t, m, +f, 0, 0).cv, k); } }
  ok(foeWeaponPic('brute', 1) && foeWeaponPic('wraith', 0) && !foeWeaponPic('imp', 0) && !foeWeaponPic('wraith', 2), 'weapons by themselves');
  console.log('Weight: wind-up, blow, follow-through, stumble, landing -> ok');

  // ---- how they fall ----
  const KINDS = ['imp', 'brute', 'wraith', ...NP_KEYS];
  const fell = (t, f) => { flat(63); const e = put(t, 760); if (f) f(e); bodies = []; kill(e); en = []; p.combo = 0; p.cut = 0; return bodies[0]; };
  for (const t of KINDS) for (const f of [0, e => { p.combo = 2; }, e => { e.bn = 60; }, e => { e.chill = 90; }, e => { e.gld = 50; }, e => { p.cut = 1; }]) {
    const b = fell(t, f); ok(b, t + ' leaves a body'); let far = 0;
    go(130, () => { drawTicks = 1; drawBodies(); for (const o of bodies) ok([o.x, o.y, o.r].every(Number.isFinite), t + ' ' + o.how); far = bodies.length; }); ok(!bodies.length, t + ' ' + b.how + ' is gone in the end');
  }
  ok(fell('imp').how === 'thrown' && fell('brute').how === 'fold' && fell('wraith').how === 'wisp', 'each kind in its own way');
  ok(fell('imp', e => { e.bn = 60; }).how === 'burn' && fell('brute', e => { e.chill = 90; }).how === 'ice' && fell('golden').how === 'gold', 'and as the blow would have it');
  flat(); for (let i = 0; i < 40; i++) { const e = put('brute', 600 + i * 4); kill(e); } ok(bodies.length <= 20, 'no heaps of them');
  console.log('Falls: thrown, folded, burnt, broken, cut, gone -> ok');

  // ---- whole trials, played by nobody ----
  for (const l of [8, 35, 66, 88]) { load(l, 1, 0); go(500, i => { p.x = Math.min(LW - 200, 60 + i * 5); if (pitAt(p.x)) p.x += 60; if (i % 60 === 0) { drawTicks = 1; draw(); } }); ok(en.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)), 'trial ' + l); }
  mode = 'endless'; endless = null; endlessStart(); for (let i = 0; i < 40 && trans > 0; i++) { st = 'play'; step(); } ok(en.length + qm <= 40, 'Endless waves are small too'); endless.wave = 9; endlessWave(); ok(en.length + qm <= 40 && en.length >= 5, 'wave 9: ' + en.length + ' + ' + qm); endless = null; mode = 'descent';
  console.log('FOES TESTS PASSED');
}`, ctx);
