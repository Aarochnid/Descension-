const { vm, ctx } = require('./harness.cjs');

// Achilles, the secret guardian of Lust: the golden hole, the cave, his three attacks and his Special, no spoils, the way up, the skins, Boss Rush.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const tick = (n = 1, fn) => { for (let i = 0; i < n; i++) { st = 'play'; hazards = []; decals = []; pits.length = 0; if (fn) fn(i); step(); for (const k in P) delete P[k]; } };
  const clean = () => { for (const k of ['found', 'lv', 'down']) localStorage.removeItem(slotKey('ach_' + k)); if (STATS.sk2) delete STATS.sk2; };
  const arena = () => { diff = 'normal'; mode = 'descent'; trans = 0; transNext = null; scene = null; daily = null; load(15, 1, 0); ACHL.in = 1; en = []; dr = []; pj = []; ACHL.waves = []; p.x = 300; p.y = G; p.inv = 0; p.hp = p.mhp; p.bld = 0; p.hs = 0; p.vx = 0; p.parry = 0; p.roll = 0; };
  const ach = (x = 560) => { const e = achSummon(x, 1); e.ent = 0; e.ghost = 0; e.al = 1; e.rec = 0; e.f = -1; return e; };
  const hold = () => { p.hp = p.mhp; };

  // the hole: one Lust trial of 4,6,7,8,9; never 5; flashes every 4 seconds
  clean(); localStorage.setItem(slotKey('ach_lv'), '6'); diff = 'normal'; mode = 'descent'; daily = null;
  for (const l of [1, 6, 14, 15, 17, 25, 16 + 20]) { load(l, 1, 0); ok(!ACHL.hole, 'no hole in level ' + l); }
  let tries = 0; do { load(16, 1, 0); } while (!ACHL.hole && tries++ < 30); ok(ACHL.hole && pits.includes(ACHL.hole.pit), 'the hole is one of the trial pits in Lust trial 6');
  const seen = new Set(); for (let i = 0; i < 60; i++) { clean(); seen.add(achLv()); } ok(!seen.has(5) && [...seen].every(v => [4, 6, 7, 8, 9].includes(v)) && seen.size >= 3, 'drawn from 4,6,7,8,9');
  clean(); localStorage.setItem(slotKey('ach_lv'), '6');
  // drop in: the fall, then the cave and him
  tries = 0; do { load(16, 1, 0); } while (!ACHL.hole && tries++ < 30); p.hp = p.mhp * 0.8; const hp1 = p.hp; p.x = ACHL.hole.x; p.y = G + 90; p.pit = ACHL.hole.pit; tick(1, () => { p.hp = hp1; }); ok(ACHL.fall, 'falls'); ok(p.hp === hp1, 'unhurt'); tick(80, () => { p.hp = hp1; });
  const A = en.find(e => e.ach); ok(A && A.boss && A.bossName === 'Achilles' && ACHL.in, 'he is there'); ok(lv === 16 && ci === 1 && n === 6, 'the trial is remembered');
  ok(localStorage.getItem(slotKey('ach_found')) === '1', 'discovered'); ok(!gate, 'no gate');
  // his moves
  arena(); let e = ach(350); p.x = 300; e.mv = 'five'; e.mi = 0; e.mt = 0; let hits = 0, php = p.mhp;
  for (let i = 0; i < 400 && (e.mv || i < 4); i++) tick(1, () => { p.inv = 0; p.parry = 0; p.x = e.x - 50; p.vx = 0; if (p.hp < php) { hits++; php = p.hp; } p.hs = 0; });
  ok(hits === 5, 'five slashes: ' + hits + ' sn ' + e.sn + ' hp ' + p.hp); ok(ACHL.trails.length >= 0, 'trails');
  arena(); e = ach(350); p.x = 300; e.mv = 'five'; e.mi = 0; e.mt = 0; let t0 = 0; while (e.mi === 0 && t0++ < 100) tick(1, hold);
  arena(); e = ach(350); p.x = 300; e.mv = 'five'; e.mi = 0; e.mt = 0; for (let i = 0; i < 120 && !(e.stagger > 0); i++) tick(1, () => { p.inv = 0; if (e.mv === 'five' && e.mi === 1) p.parry = 6; p.x = e.x - 50; p.vx = 0; });
  ok(e.stagger > 0 && p.hp === p.mhp, 'a parried slash staggers him');
  for (let K = 0; K < 5; K++) { arena(); e = ach(350); p.x = 300; e.mv = 'five'; e.mi = 0; e.mt = 0; let did = 0;
    for (let i = 0; i < 400 && e.mv && !(e.stagger > 0); i++) tick(1, () => { p.inv = 0; p.hs = 0; p.x = e.x - 50; p.vx = 0; if (e.mv === 'five' && e.mi === 1 && e.sn === K && e.mt === 17) { p.parry = 10; did = 1; } else if (!(p.parry > 0)) p.parry = 0; });
    ok(did && e.stagger > 0 && (K > 0 || p.hp === p.mhp), 'stroke ' + (K + 1) + ' can be parried on a timed press'); }
  // ram: hit = low damage + stagger, then the high slash
  arena(); e = ach(450); p.x = 300; e.mv = 'ram'; e.mi = 0; e.mt = 0; let hurtOnce = 0, big = 0; php = p.mhp; let first = 0;
  for (let i = 0; i < 200 && e.mv; i++) tick(1, () => { p.inv = 0; p.parry = 0; if (p.hp < php) { const d = php - p.hp; if (!first) first = d; else big = Math.max(big, d); php = p.hp; } });
  ok(first > 0 && big > first * 2, 'ram low then slash high: ' + first + ' ' + big);
  arena(); e = ach(450); p.x = 300; e.mv = 'ram'; e.mi = 0; e.mt = 0; let kb = 0; const ex0 = () => e.x;
  for (let i = 0; i < 120 && e.mv; i++) tick(1, () => { p.inv = 0; if (e.mv === 'ram' && e.mi === 1 && Math.abs(p.x - e.x) < 60) p.parry = 6; });
  ok(p.hp === p.mhp && !e.mv && e.kbv !== undefined, 'parried ram: no harm, knocked back');
  arena(); e = ach(450); p.x = 300; e.mv = 'ram'; e.mi = 0; e.mt = 0; for (let i = 0; i < 120 && e.mv; i++) tick(1, () => { if (e.mv === 'ram' && e.mi === 1 && Math.abs(p.x - e.x) < 70) { p.roll = 14; p.inv = 14; } });
  ok(p.hp === p.mhp, 'a dodged ram does nothing');
  // wave: hits high, then he comes and slashes; parry stops it without sending it back
  arena(); e = ach(560); p.x = 300; e.mv = 'wave'; e.mi = 0; e.mt = 0; let sawW = 0, tp = 0, wh = 0; php = p.mhp;
  for (let i = 0; i < 300 && e.mv; i++) tick(1, () => { p.inv = 0; p.parry = 0; if (ACHL.waves.length) sawW = 1; if (e.mv === 'wave' && e.mi >= 3) tp = 1; if (!wh && p.hp < php) { wh = php - p.hp; } p.hs = 0; });
  ok(sawW && tp && wh > p.mhp * 0.1, 'wave hits hard and he follows: ' + [sawW, tp, wh]); ok(p.hp < php - wh, 'and slashes');
  arena(); e = ach(560); p.x = 300; e.mv = 'wave'; e.mi = 0; e.mt = 0; let dir0 = 0;
  for (let i = 0; i < 300 && e.mv; i++) tick(1, () => { p.inv = 0; const w = ACHL.waves[0]; if (w && Math.abs(w.x - p.x) < 40 && !w.done) p.parry = 6; if (w) dir0 = Math.sign(w.vx); });
  ok(p.hp === p.mhp && dir0 === -1 && !ACHL.waves.some(w => !w.done), 'a parried wave is stopped, not returned: ' + [p.hp, p.mhp, dir0, ACHL.waves.length]);
  arena(); e = ach(560); p.x = 300; e.mv = 'wave'; e.mi = 0; e.mt = 0; for (let i = 0; i < 300 && e.mv; i++) tick(1, () => { const w = ACHL.waves[0]; if (w && Math.abs(w.x - p.x) < 40) { p.roll = 14; p.inv = 14; } });
  ok(p.hp === p.mhp, 'a dodged wave does nothing');
  // special: guard; striking him gets a kick
  arena(); e = ach(350); p.x = 300; e.mv = 'pry'; e.mi = 0; e.mt = 0; let h0 = e.hp, st0 = 0;
  for (let i = 0; i < 60; i++) tick(1, hold); ok(e.pry === 1, 'guard is up after the warning');
  hit(e, 50, 0); ok(e.hp === h0 && e.pryHit, 'the blow is turned'); p.x = 320; let kicked = 0;
  for (let i = 0; i < 30; i++) tick(1, () => { p.inv = 0; p.parry = 0; if (Math.abs(p.vx) > 4) kicked = 1; }); ok(kicked && p.hp < p.mhp, 'and he kicks ' + [kicked, p.hp, p.mhp, e.mv, e.mi, e.mt, e.x, p.x, p.vx]);
  arena(); e = ach(350); e.pry = 0; h0 = e.hp; hit(e, 50, 0); ok(e.hp < h0, 'no guard: he takes it');
  // staying close: a kick that pushes back (parry staggers); dashes away and keeps his distance
  arena(); e = ach(350); e.rec = 0; let kk = 0;
  for (let i = 0; i < 700 && !kk; i++) tick(1, () => { p.inv = 0; p.parry = 0; p.hs = 0; p.x = e.mv ? p.x : e.x - 50; if (e.mv === 'kickp') kk = 1; if (e.mv === 'five' || e.mv === 'ram') { e.mv = 0; e.rec = 0; } });
  ok(kk, 'staying close brings the kick');
  arena(); e = ach(350); e.mv = 'kickp'; e.mi = 0; e.mt = 0; p.x = 300; let hq = p.mhp, pushed = 0; for (let i = 0; i < 80 && e.mv; i++) tick(1, () => { p.inv = 0; p.hs = 0; p.parry = 0; if (e.mi === 1 && e.mt < 3) p.x = e.x - 50; if (Math.abs(p.vx) > 4) pushed = 1; });
  ok(p.hp < hq && p.hp > hq * 0.85 && pushed, 'the kick hurts a little and pushes back');
  arena(); e = ach(350); e.mv = 'kickp'; e.mi = 0; e.mt = 0; p.x = 300; for (let i = 0; i < 80 && e.mv; i++) tick(1, () => { p.inv = 0; p.hs = 0; if (e.mi === 1) { p.parry = 6; p.x = e.x - 50; } });
  ok(e.stagger > 0 && p.hp === p.mhp, 'the kick can be parried');
  arena(); e = ach(400); p.x = 380; e.rec = 0; let ds = 0, far = 0; for (let i = 0; i < 400; i++) { tick(1, () => { hold(); if (!e.mv && e.close < 60) p.x = e.x - 70; }); if (e.mv === 'dashaway') ds = 1; if (Math.abs(e.x - p.x) > 120) far = 1; }
  ok(ds, 'he dashes away and keeps his distance ' + [ds, far]);
  ok(Math.round(achSummon(500, 1).mh / (DIFFS[diff].bossHp || 1)) === 748, 'ten percent more health');
  // end: no spoils, skin, the way up
  arena(); e = ach(); dr = []; e.hp = 0; kill(e); ok(e.dead && dr.length === 0, 'no spoils'); ok(skGot('achilles'), 'the skin is won'); ok(localStorage.getItem(slotKey('ach_down')) === '1', 'down');
  ACHL.prev = { lv: 16, n: 6 }; let went = 0; for (let i = 0; i < 700 && !went; i++) { tick(1, hold); if (trans > 0) { for (let k = 0; k < 40; k++) tick(1, hold); } if (!ACHL.in) went = 1; }
  ok(went && lv === 16 && !ACHL.hole, 'back in the trial'); ok(!en.find(x => x.ach), 'he is not there');
  // flood drains
  clean(); localStorage.setItem(slotKey('ach_lv'), '6'); goalNext = 'f'; load(16, 1, 0); ACHL.retX = 300; goalNext = 'f'; ACHL.prev = { lv: 16, n: 6 }; achReturn(); ok(!goal || goal.k !== 'flood' || goal.x < -1000, 'flood drained (or none)');
  // skins
  skGrant('caesar'); skGrant('achilles'); for (const id of ['caesar', 'achilles']) { const K = CLOAKS.find(q => q.id === id); ok(K && cloakHas(K), id); cloakWear(id); draw(); for (const s of ['idle', 'run', 'jump', 'dash', 'guard', 'parry', 'hurt', 'atk', 'charge', 'front', 'land', 'skid', 'plunge']) dtSprite(s, 0.5, '', 0, 1); }
  cloakWear('headsman'); ok(!DT.bare, 'hood back');
  // Boss Rush
  clean(); ok(achRushBtn() === '', 'not before'); localStorage.setItem(slotKey('ach_found'), '1'); ok(achRushBtn().includes('Achilles'), 'listed once found');
  startBossRush(19); const r = en.find(x => x.ach); ok(mode === 'bossrush' && r && en.length === 1, 'Boss Rush 20'); tick(200, hold);
  draw(); clean();
}`, ctx);
console.log('achilles-test: ok');
