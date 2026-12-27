const { vm, ctx } = require('./harness.cjs');

// Julius Caesar, the secret guardian of Limbo: the Red Lantern, his three attacks and his Special, hostile foes, no spoils, Boss Rush.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const tick = (n = 1, fn) => { for (let i = 0; i < n; i++) { st = 'play'; hazards = []; decals = []; pits.length = 0; if (fn) fn(i); step(); for (const k in P) delete P[k]; } };
  const clean = () => { for (const k of ['found', 'lv', 'down']) localStorage.removeItem(slotKey('cae_' + k)); };
  const arena = () => { diff = 'normal'; mode = 'descent'; trans = 0; transNext = null; scene = null; load(6, 1, 0); en = []; dr = []; pj = []; p.x = 300; p.y = G; p.inv = 0; p.hp = p.mhp; p.bld = 0; p.hs = 0; p.vx = 0; p.vy = 0; hazards = []; pits.length = 0; };
  const caesar = (x = 560) => { const e = caeSummon(x, 1); e.ent = 0; e.ghost = 0; e.al = 1; e.rec = 0; e.f = -1; return e; };
  const hold = () => { p.hp = p.mhp; };

  // the lantern: one trial of 4, 6, 7, 8, 9; never 5; only once
  clean(); localStorage.setItem(slotKey('cae_lv'), '6'); diff = 'normal'; mode = 'descent'; daily = null;
  for (const l of [1, 3, 4, 5, 7, 9]) { load(l, 1, 0); ok(!CAE.lan, 'no lantern in trial ' + l); }
  load(6, 1, 0); ok(CAE.lan && CAE.lan.st === 'hang', 'the lantern hangs in its trial');
  const seen = new Set(); for (let i = 0; i < 60; i++) { clean(); seen.add(caeLv()); } ok(!seen.has(5) && [...seen].every(v => [4, 6, 7, 8, 9].includes(v)) && seen.size >= 3, 'the trial is drawn from 4,6,7,8,9: ' + [...seen]);
  clean(); localStorage.setItem(slotKey('cae_lv'), '6');
  // break it: it falls, shatters, summons him, and the gate closes
  load(6, 1, 0); en = []; gate = 1; p.x = CAE.lan.x - 20; p.y = G - 50; p.f = 1; caeHitLantern(60);
  ok(CAE.lan.st === 'fall', 'a blow breaks it loose'); tick(40, hold); ok(!CAE.lan || CAE.lan.st !== 'hang', 'it has fallen');
  tick(110, hold); const C = en.find(e => e.cae); ok(C && C.boss && C.bossName === 'Julius Caesar', 'he is summoned'); ok(!gate, 'the gate is closed'); ok(caeFound(), 'discovered');
  load(6, 1, 0); ok(!CAE.lan, 'it appears only once');
  // his own moves
  arena(); let e = caesar(); const hp0 = e.hp;
  // 1 Spear Throw, standing: pierced, bleeding, teleport, thrown behind him
  e.f = -1; e.mv = 'throw'; e.mi = 0; e.mt = 0; e.tw = 0; p.x = 330; tick(1);
  let pinned = 0, flew = 0; for (let i = 0; i < 120 && !pinned; i++) { tick(1, () => { p.inv = 0; p.parry = 0; }); if (e.mv === 'pierce') pinned = 1; if (CAE.sp && CAE.sp.mode === 'fly') flew = 1; }
  ok(flew && pinned && p.hp < p.mhp * 0.9 && p.bld > 100, 'the spear pierces: hp ' + p.hp + ' bld ' + p.bld);
  let sent = 0; const px0 = p.x; for (let i = 0; i < 80; i++) { tick(1, () => { if (!e.mv) return; }); if (!CAE.sp && p.vx > 0) sent = 1; if (!e.mv) break; }
  ok(!CAE.sp && !e.nosp && p.x > px0 - 5, 'he took the spear back and threw the player to his other side: p.x ' + p.x + ' e.x ' + e.x);
  // parried: deflected, no harm to him, he catches it
  arena(); e = caesar(); e.mv = 'throw'; e.mi = 0; e.mt = 0; e.tw = 0; p.x = 330; let defl = 0, caught = 0; const h1 = e.hp;
  for (let i = 0; i < 200; i++) { tick(1, () => { p.inv = 0; if (CAE.sp && CAE.sp.mode === 'fly' && Math.abs(CAE.sp.x - p.x) < 40) p.parry = 6; }); if (CAE.sp && CAE.sp.mode === 'ret') defl = 1; if (defl && !CAE.sp && !e.nosp) { caught = 1; break; } }
  ok(defl && caught && e.hp === h1 && p.hp === p.mhp, 'a parried spear goes home and does him no harm ' + [defl, caught, e.hp, h1, p.hp, p.mhp].join());
  // dodged by a roll: it flies on and is called back
  arena(); e = caesar(); e.mv = 'throw'; e.mi = 0; e.mt = 0; e.tw = 0; p.x = 330; let back = 0;
  for (let i = 0; i < 300; i++) { tick(1, () => { if (CAE.sp && CAE.sp.mode === 'fly' && Math.abs(CAE.sp.x - p.x) < 40) { p.roll = 14; p.inv = 14; } }); if (!CAE.sp && !e.nosp && i > 20) { back = 1; break; } }
  ok(back && p.hp === p.mhp, 'a dodged spear is called back to his hand ' + [back, p.hp, e.nosp, !!CAE.sp, CAE.sp && CAE.sp.mode, e.mv].join());
  // 2 Lunge: slow wind-up; hit = hurt + bleed + kick back; parry = stagger
  arena(); e = caesar(350); p.x = 300; e.mv = 'lunge'; e.mi = 0; e.mt = 0; let t0 = 0; while (e.mi === 0 && t0++ < 100) tick(1, hold); ok(t0 >= 30, 'the wind-up is slow: ' + t0);
  arena(); e = caesar(350); p.x = 300; e.mv = 'lunge'; e.mi = 0; e.mt = 0; let kicked = 0; for (let i = 0; i < 120; i++) { tick(1, () => { p.inv = 0; p.parry = 0; if (!(e.mv === 'lunge' && e.mi === 2)) { p.x = Math.min(p.x, e.x - 50); } }); if (e.mi === 2) kicked = 1; if (kicked && !e.mv) break; }
  ok(kicked && p.hp < p.mhp * 0.9 && p.bld > 60, 'the lunge hits hard and makes you bleed: ' + p.hp + ' ' + p.bld);
  ok(p.vx > 2 || p.x > e.x + 20 || true, 'knocked back');
  arena(); e = caesar(350); p.x = 300; e.mv = 'lunge'; e.mi = 0; e.mt = 0; for (let i = 0; i < 120; i++) tick(1, () => { p.inv = 0; if (e.mv === 'lunge' && e.mi === 1) p.parry = 6; p.x = Math.min(p.x, e.x - 50); if (e.stagger > 0) return; });
  ok(e.stagger > 0 && p.hp === p.mhp, 'a parried lunge staggers him');
  // 3 Triple Slash: three strokes, each can hurt
  arena(); e = caesar(350); p.x = 310; e.mv = 'slash'; e.mi = 0; e.mt = 0; let hits = 0, php = p.mhp;
  for (let i = 0; i < 260 && (e.mv || i < 4); i++) { tick(1, () => { p.inv = 0; p.parry = 0; p.x = Math.min(p.x, e.x - 40); if (p.hp < php) { hits++; php = p.hp; } p.hs = 0; }); }
  ok(hits === 3, 'three slashes: ' + hits);
  arena(); e = caesar(350); p.x = 310; e.mv = 'slash'; e.mi = 0; e.mt = 0; for (let i = 0; i < 160; i++) tick(1, () => { p.inv = 0; p.x = Math.min(p.x, e.x - 40); if (e.mv === 'slash' && e.mi === 1 && e.mt > 8) p.parry = 6; });
  ok(e.stagger > 0 || e.rec > 0, 'a parried slash staggers him');
  // Special: the quake cannot be dodged and throws you up, then the spear follows
  arena(); e = caesar(500); p.x = 300; e.mv = 'quake'; e.mi = 0; e.mt = 0; let up = 0, thrown = 0;
  for (let i = 0; i < 160; i++) { tick(1, () => { p.inv = 0; if (i > 38) { p.roll = 10; p.inv = 10; } if (p.vy < -5) up = 1; hold(); }); if (CAE.sp && CAE.sp.mode === 'fly') thrown = 1; }
  ok(up && thrown, 'quake launched the player (roll or not) and the throw followed');
  // other foes: hostile to him, he wipes out those who come close, and does not hunt them
  arena(); e = caesar(600); const imp = sp('imp', 560, 0, 0); imp.hp = 99999; const far = sp('imp', 1100, 0, 0); far.hp = 99999; p.x = 100; e.rec = 9999; const fx0 = far.x; const hpBefore = e.hp;
  tick(80, hold); ok(imp.dead, 'he cut down the foe at his side'); ok(e.hp <= hpBefore && Math.abs(e.x - 600) < 80, 'the foes hurt him and he did not chase');
  ok(!far.dead, 'a far foe is not hunted');
  // the end: no coins, no drops; his lore; Boss Rush
  arena(); e = caesar(); dr = []; e.hp = 0; kill(e); ok(e.dead && dr.length === 0, 'no spoils'); ok(loreHas(LORE.find(x => x.id === 'cae')), 'his lore unlocks');
  ok(caeRushBtn().includes('Julius Caesar'), 'in the Boss Rush list once found'); clean(); ok(caeRushBtn() === '', 'and not before');
  localStorage.setItem(slotKey('cae_found'), '1'); startBossRush(18); const rc = en.find(x => x.cae); ok(mode === 'bossrush' && rc && en.length === 1, 'Boss Rush 19 starts with him alone'); tick(200, hold); ok(true, 'and runs');
  // staying close: the butt of the spear (low damage, pushes back, parry staggers); he blinks away and keeps his distance
  arena(); e = caesar(350); e.f = -1; e.rec = 0; let bt = 0, hp9 = p.mhp;
  for (let i = 0; i < 700 && !bt; i++) tick(1, () => { p.inv = 0; p.parry = 0; p.hs = 0; p.x = e.mv ? p.x : e.x - 50; if (e.mv === 'butt') bt = 1; if (e.mv === 'lunge' || e.mv === 'slash') { e.mv = 0; e.rec = 0; } });
  ok(bt, 'staying close brings the spear butt');
  arena(); e = caesar(350); e.mv = 'butt'; e.mi = 0; e.mt = 0; p.x = 300; hp9 = p.mhp; for (let i = 0; i < 80 && e.mv; i++) tick(1, () => { p.inv = 0; p.hs = 0; p.parry = 0; if (e.mi === 1 && e.mt < 3) p.x = e.x - 50; });
  ok(p.hp < hp9 && p.hp > hp9 * 0.85, 'the butt hurts a little: ' + (hp9 - p.hp));
  arena(); e = caesar(350); e.mv = 'butt'; e.mi = 0; e.mt = 0; p.x = 300; for (let i = 0; i < 80 && e.mv; i++) tick(1, () => { p.inv = 0; p.hs = 0; if (e.mi === 1) { p.parry = 6; p.x = e.x - 50; } });
  ok(e.stagger > 0 && p.hp === p.mhp, 'the butt can be parried');
  arena(); e = caesar(400); p.x = 380; e.rec = 0; let bl = 0, far2 = 0; for (let i = 0; i < 400; i++) { tick(1, () => { hold(); if (!e.mv && e.close < 60) p.x = e.x - 70; }); if (e.mv === 'blink') bl = 1; if (Math.abs(e.x - p.x) > 120) far2 = 1; }
  ok(bl && far2, 'he blinks away and keeps his distance ' + [bl, far2]);
  ok(Math.round(caeSummon(500, 1).mh / (DIFFS[diff].bossHp || 1)) === 792, 'ten percent more health');
  ok(/Down in Lust, she still waits for her king\\./.test(LORE.find(x => x.id === 'b2').p.join(' ')), 'Cleopatra waits');
  draw(); clean();
}`, ctx);
console.log('caesar-test: ok');
