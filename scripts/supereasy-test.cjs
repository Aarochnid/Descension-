const { vm, ctx } = require('./harness.cjs');

// Super Easy: the Angel. Cannot be hurt, one blow kills, flies; tap = jump / dash, hold = flight / flight to the gate; Wave Slash and Flash of Light; the gate opens by itself.
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const code = a => SET.keys[a] || DEF_KEYS[a];
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { st = 'play'; step(); for (const k in P) delete P[k]; } };
  const down = a => { K[code(a)] = 1; P[code(a)] = 1; }, up = a => { delete K[code(a)]; };
  const tap = a => { down(a); tick(); up(a); };
  const fresh = (l, x = 100) => { diff = 'supereasy'; load(l, 1, 0); for (const k in K) delete K[k]; p.x = x; p.y = G; p.vx = p.vy = 0; p.f = 1; p.roll = 0; tick(2); };

  ok(DIFF_ORDER[0] === 'supereasy' && DIFFS.supereasy.n === 'Super Easy', 'difficulty is registered first');
  fresh(1); ok(seOn() && p.w === SE_SWORD, 'the Angel has his own sword');
  // cannot be hurt
  hurt(9999, 1); ok(p.hp === p.mhp, 'cannot be hurt');
  // a tap jumps, a hold flies
  tap('jump'); tick(2); ok(p.y < G - 3 && !SE.fly, 'a tap is a jump');
  tick(80); ok(p.y >= G - 0.5, 'and he lands');
  down('jump'); tick(40); ok(SE.fly && p.y < G - 40, 'hold flies: y=' + p.y);
  const y1 = p.y; tick(60); ok(p.y <= y1 && p.y >= 74, 'flight is bounded above');
  up('jump'); tick(20); ok(!SE.fly && p.vy > 0 && p.vy <= 2.01, 'release descends slowly, vy=' + p.vy);
  tick(200); ok(p.y >= G, 'lands again');
  // a tap on dash dashes
  p.x = 100; tap('roll'); tick(3); ok(p.roll > 0 && p.x > 110, 'tap dashes'); tick(20);
  // one blow kills
  fresh(1, 200); en = [sp('imp', 240, 0, 0)]; en[0].hp = en[0].mh = 99999; tap('atk'); tick(14); ok(!en.length, 'the sword kills in one blow');
  // Wave Slash passes walls and kills everything, until the edge
  fresh(1, 100); en = [sp('imp', 400, 0, 0), sp('imp', 900, 0, 0)]; for (const e of en) e.hp = e.mh = 99999;
  tap('sk1'); ok(SE.waves.length === 1, 'wave made'); tick(60); ok(en.length === 1, 'the wave killed the first imp: ' + en.length);
  tick(100); ok(!en.length && SE.waves.length === 1, 'and the second, and it still flies: ' + SE.waves.length);
  tick(400); ok(SE.waves.length === 0, 'it vanishes at the edge of the trial');
  // Flash of Light: everything on screen
  fresh(1, 300); cam = 200; en = [sp('imp', 350, 0, 0), sp('imp', 600, 0, 0), sp('imp', 1100, 0, 0)]; tap('sk2'); ok(SE.fl > 0, 'flash'); ok(en.length === 1 && en[0].x > 1000, 'only the screen is taken: ' + en.map(e => e.x | 0));
  ok(bodies.length === 0, 'no bodies, ash only'); ok(SE.ash.length > 0, 'ash'); tick(60); ok(SE.fl === 0, 'the light fades');
  // the gate opens by itself when he comes near, and a long dash-hold flies there
  fresh(1, 100); en = [sp('imp', 600, 0, 0), sp('imp', 900, 0, 0)]; ok(!gate, 'gate shut'); down('roll'); tick(12); ok(SE.fast, 'hold dash is the fast flight');
  tick(200); up('roll'); ok(!en.length && (gate || st !== 'play' || lv !== 1 || scene || trans > 0), 'fast flight cleared the trial and opened the gate');
  // nothing hurts: a long fight with a boss
  fresh(5, 100); const b = en.find(e => e.boss); ok(b, 'boss'); for (let i = 0; i < 200; i++) tick(); ok(p.hp === p.mhp, 'boss cannot hurt him');
  fresh(5, 100); p.x = b.x - 40; tap('atk'); tick(14); ok(!en.some(e => e.boss), 'one blow kills a guardian');
  // the cutscenes: every shot draws, the words are exact, and the ending leads to the Angel's card
  { diff = 'supereasy'; mode = 'descent'; load(1, 1, 0);
    let got = 0; tellBefore(90, () => got++); trans = 0; if (transNext) { const f = transNext; transNext = null; f(); }
    ok(scene && scene.shots.map(q => q.say).join('|') === "Be afraid.|Of you? They sent an errand boy.|They sent one. It was enough last time.|Last time I had a sky to fall from. I have had ages in the ice to plan the way back. I will sit upon the throne of Heaven, and you will kneel at its steps.|You could not keep a throne of ice.|Then watch me take a better one!", 'boss scene words');
    for (let i = 0; i < scene.shots.length; i++) { scene.i = i; scene.t = 30; drawScene(); }
    sceneOff();
    goDown(1, () => {}); if (transNext) { const f = transNext; transNext = null; f(); }
    ok(scene && scene.shots.length === 2 && scene.shots[0].say === 'The angel of the Lord came down to Hades.' && scene.shots[1].say === 'Far below, the ice is broken. The Morning Star is loose.', 'opening cards');
    for (let i = 0; i < 2; i++) { scene.i = i; scene.t = 30; drawScene(); } sceneOff();
    tellEnd(() => {}); if (transNext) { const f = transNext; transNext = null; f(); }
    ok(scene && scene.shots.map(q => q.by + ':' + q.say).join('|').includes('Lucifer:Wait. We were brothers.') && scene.shots.some(q => q.say.includes('Who is like God?')), 'ending words');
    for (let i = 0; i < scene.shots.length; i++) { scene.i = i; scene.t = 100; drawScene(); }
    const nx = scene.next; sceneOff(); nx(); ok(finale && finale.id === 'se' && st === 'win', 'ending card'); st = 'play'; finale = null;
    // Lucifer: huge, one blow
    trans = 0; transNext = null; scene = null; load(90, 1, 0); const m = en.find(e => e.luc); ok(m, 'lucifer'); m.ent = 0; m.ghost = 0; p.x = m.x - 40; tick(); draw(); tap('atk'); tick(14); ok(m.dead, 'one blow ends Lucifer ' + [m.x|0, m.y|0, m.h, p.x|0, p.y|0, m.ph, m.hp, SE.atk, m.eph, m.ent].join());
  }
  // no road cards between circles, no "Phase" in a guardian's name, Cerberus eats the one who lingers beneath him (both forms)
  { diff = 'supereasy'; trans = 0; transNext = null; scene = null; load(11, 1, 0); goDown(11, () => {}); if (transNext) { const f = transNext; transNext = null; f(); } ok(!scene, 'no road card in Super Easy');
    ok(sePlain('Cerberus · Phase II') === 'Cerberus' && sePlain('Lucifer · Phase II') === 'Lucifer', 'names without phases'); diff = 'supereasy';
    for (const l of [50, 100 > 90 ? 90 : 90]) {}
    for (const bl of [1, 2]) { trans = 0; scene = null; load(25, 1, 0); const c = en.find(e => e.cer); ok(c, 'cerberus'); if (bl === 2) cerInit(c, 2); c.ent = 0; c.ghost = 0; c.y = G; c.mv = 0; c.cmb = []; c.rec = 9999; en = [c]; p.x = c.x; p.y = G; let ate = 0;
      for (let i = 0; i < 400 && !ate; i++) { c.x = p.x = 600; p.y = G; c.rec = Math.max(c.rec, 5); if (i === 170) c.rec = 0; tick(); if (c.mv === 'devour') ate = 1; } ok(ate, 'Cerberus ate'); }
    diff = 'normal'; for (const bl of [1, 2]) { load(25, 1, 0); const c = en.find(e => e.cer); if (bl === 2) cerInit(c, 2); c.ent = 0; c.y = G; c.mv = 0; c.cmb = []; c.rec = 9999; en = [c]; let ate = 0;
      for (let i = 0; i < 400 && !ate; i++) { p.x = c.x; p.y = c.y; p.hp = p.mhp; c.rec = Math.max(c.rec, 5); if (i === 170) c.rec = 0; tick(); if (c.mv === 'devour') ate = 1; } ok(ate, 'Cerberus ate in normal mode, form ' + bl); for (let i = 0; i < 90 && !p.grab; i++) { c.x = p.x = 600; p.y = G; tick(); } ok(p.grab && p.grab.dev, 'and he was eaten, standing under him (form ' + bl + ')'); p.grab = null; }
    diff = 'supereasy';
  }
  // other modes: Dante is back
  diff = 'normal'; load(1, 1, 0); ok(p.w !== SE_SWORD && !seOn(), 'normal mode unchanged');
}`, ctx);
console.log('supereasy-test: ok');
