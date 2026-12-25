const { vm, ctx } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Quality-of-life systems: input kept through hit-stop, full save export, records, step clock, foe counter, trailing health, menus
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const clearP = () => { for (const k in P) delete P[k]; };
  const quiet = lvl => { mode = 'descent'; diff = 'normal'; load(lvl, 1, 0); en = []; pj = []; portals = []; hazards = []; dr = []; qm = 0; ledges = []; hitstop = 0; clearP(); };

  // ---- a press during a short hit-pause still counts; a long cinematic freeze swallows it ----
  quiet(2); sp('imp', 900, 0, 0); const jump = SET.keys.jump;
  hitstop = 4; P[jump] = 1; for (let i = 0; i < 4; i++) step();
  ok(hitstop === 0 && p.y === G, 'the world stands still during the hit-pause');
  step(); ok(p.vy < 0 && p.y < G, 'a jump pressed during a hit-pause happens when it ends');
  quiet(2); sp('imp', 900, 0, 0);
  hitstop = 30; P[jump] = 1; for (let i = 0; i < 31; i++) step();
  ok(p.y === G, 'a press at the start of a long freeze is not replayed later');
  console.log('Hit-pause input -> ok');

  // ---- play time follows simulation steps, not the number of frames drawn ----
  for (const draws of [0, 1, 3]) {
    quiet(2); sp('imp', 900, 0, 0).cd = 9999; const s0 = STATS.playSec;
    for (let i = 0; i < 600; i++) { hitstop = 0; p.inv = 99; step(); for (let d = 0; d < draws; d++) draw(); }
    ok(STATS.playSec - s0 === 10, '600 steps are 10 s with ' + draws + ' draws per step, got ' + (STATS.playSec - s0));
  }
  drawTicks = 0; const tm0 = tm; draw(); ok(tm === tm0, 'a frame between two steps does not advance the animation clock');
  drawTicks = 2; draw(); ok(tm === tm0 + 2, 'a late frame advances it by the steps it covers'); drawTicks = 1;
  console.log('Step clock -> ok');

  // ---- export carries the whole slot, import brings it back ----
  quiet(2);
  lootReset(); invAdd('f_heal1', 3); invAdd('m:imp:0', 7); eqToggle('f_heal1');
  SWS = { lv: 6, rel: 'midas', own: ['midas', 'cerberus'], used: ['midas'] }; swRecalc(); swSave();
  kit.k = ['chains', 'frost']; kitSave(); loreUnlock(u => u.b === 0); const loreIds = Object.keys(loreSeen()).join();
  ok(loreIds, 'a lore entry was unlocked'); p.gd = 250;
  const code = exportSave(), dmg = SWD.d;
  lootReset(); lootSave(); kitReset(); sSet(slotKey('inf_lore'), '{}'); loreReload(); p.gd = 0;
  ok(SWS.lv === 0 && !invCount('f_heal1') && !kit.k[0], 'the slot was wiped');
  importSave(code);
  ok(p.gd === 250 && SWS.lv === 6 && SWS.rel === 'midas' && SWS.own.length === 2 && SWD.d === dmg, 'sword and relics are restored');
  ok(invCount('f_heal1') === 3 && invCount('m:imp:0') === 7 && eq.includes('f_heal1'), 'inventory and equipped flask are restored');
  ok(kit.k.join() === 'chains,frost', 'skills are restored'); ok(Object.keys(loreSeen()).join() === loreIds, 'lore is restored');
  loadSlotData(slotIdx); ok(SWS.lv === 6 && invCount('f_heal1') === 3 && kit.k[0] === 'chains', 'and it is all in storage');
  const old = JSON.parse(code); delete old.x; old.META = { souls: 5, vit: 5 }; importSave(JSON.stringify(old));
  ok(SWS.lv === 6 && invCount('f_heal1') === 3, 'an export from before v3 does not wipe the slot'); ok(META.vit === 0, 'removed stat upgrades stay removed');
  const bad = JSON.parse(code); bad.x = { inf_sw: '{broken', inf_inv: 5, evil: '1' }; importSave(JSON.stringify(bad));
  ok(SWS.lv === 6 && sGet(slotKey('evil')) === null, 'damaged or unknown entries are ignored');
  let threw = 0; try { importSave('nope'); } catch (e) { threw = 1; } ok(threw, 'invalid JSON is still refused');
  // every field of the campaign must survive a round trip into an emptied slot, not only the ones added last
  {
    const full = { sv: 57, cl: 44, gd: 321, va: 1, adUnlock: 1, diff: 'hard', ngp: 2, boons: ['fury'], fragments: [0, 1, 2, 3, 4], vp: vp.map((a, i) => i ? [2, 4] : [3, 6]) };
    const put = o => { sv = o.sv; cl = o.cl; p.gd = o.gd; va = o.va; adUnlock = o.adUnlock; diff = o.diff; ngp = o.ngp; boons = [...o.boons]; fragments = [...o.fragments]; vp = o.vp.map(a => [...a]); };
    const get = () => JSON.stringify({ sv, cl, gd: p.gd, va, adUnlock, diff, ngp, boons, fragments, vp });
    const empty = { sv: 1, cl: 1, gd: 0, va: 0, adUnlock: 0, diff: 'normal', ngp: 0, boons: [], fragments: [], vp: full.vp.map(() => [2, 3]) };
    mode = 'descent'; put(full); STATS.kills = 777; ACH.probe = 5; DISC.bosses[3] = 1; META.souls = 88;
    const before = get(), out = exportSave();
    put(empty); STATS.kills = 0; delete ACH.probe; delete DISC.bosses[3]; META.souls = 0;
    importSave(out);
    ok(get() === before, 'export and import keep every campaign field: ' + get());
    ok(STATS.kills === 777 && ACH.probe === 5 && DISC.bosses[3] === 1 && META.souls === 88, 'and the shared records');
    delete ACH.probe;
    loadSlotData(slotIdx); ok(get() === before, 'and they are really stored in the slot');
    // a save exported while these fields were missing: work out what the depth proves, keep the slot's own value for the rest
    const cut = JSON.parse(out); for (const k of ['va', 'adUnlock', 'vp', 'diff', 'ngp', 'boons', 'fragments']) delete cut[k];
    put(empty); importSave(JSON.stringify(cut));
    ok(sv === 57 && va === 1 && adUnlock === 1 && fragments.join() === '0,1,2,3,4' && diff === 'normal' && ngp === 0, 'an incomplete export still restores the abilities and fragments its depth proves: ' + get());
    put({ ...full, sv: 5, diff: 'easy' }); importSave(JSON.stringify({ ...cut, sv: 5 }));
    ok(va === 1 && ngp === 2 && diff === 'easy' && fragments.length === 5, 'and never takes away what the slot already has: ' + get());
    put(empty);
  }
  console.log('Full save export / import -> ok');

  // ---- quick heal is a normal action (keyboard, touch, gamepad) ----
  quiet(2); sp('imp', 900, 0, 0); p.hp = 50; const fl0 = invCount('f_heal1') + invCount('f_heal2'); P[SET.keys.heal] = 1; step();
  ok(p.hp > 50 && invCount('f_heal1') + invCount('f_heal2') === fl0 - 1, 'the heal action drinks one flask');
  ok(!('swap' in DEF_KEYS) && !('salvage' in DEF_KEYS), 'the dead swap / salvage bindings are gone');
  console.log('Quick heal -> ok');

  // ---- achievements can all be earned ----
  delete ACH.relic_1; delete ACH.sword_10; SWS = { lv: 9, rel: null, own: ['midas'], used: [] }; swRecalc(); p.gd = 1e6;
  swUpgrade(); ok(ACH.sword_10, 'sword level 10 unlocks Master Smith'); swSwitch('midas'); ok(ACH.relic_1, 'awakening a relic unlocks Relic Bearer');
  console.log('Achievements -> ok');

  // ---- Boss Rush records ----
  ok(fmtTime(0) === '0:00.0' && fmtTime(60 * 62 + 18) === '1:02.3', 'time format ' + fmtTime(60 * 62 + 18));
  STATS.rush = {}; diff = 'normal';
  const rush = f => { startBossRush(0); ok(rushT === 0, 'the clock starts at zero'); for (let i = 0; i < f; i++) { p.inv = 99; hitstop = 0; step(); } en = []; pj = []; portals = []; qm = 0; p.x = 40; step(); ok(gate, 'the gate opens'); const t = rushT; for (let i = 0; i < 30; i++) step(); ok(rushT === t, 'the clock stops'); return t; };
  const t1 = rush(200); ok(rushBest(0) === t1 && t1 > 0, 'first time is recorded'); rush(300); ok(rushBest(0) === t1, 'a slower time does not replace it');
  const t3 = rush(100); ok(t3 < t1 && rushBest(0) === t3, 'a faster one does'); ok(rushBest(0, 'hard') === 0 && rushBest(1) === 0, 'per difficulty and per guardian');
  draw(); openBossRushModal(); ok(MODAL.innerHTML.includes('Best ' + fmtTime(t3)), 'the menu shows it'); closeModal();
  console.log('Boss Rush records -> ok');

  // ---- Endless record ----
  quiet(2); STATS.endBest = 0; endlessStart(); endless.wave = 4; endlessFinish(2); ok(STATS.endBest === 3, 'three cleared waves are recorded'); closeModal();
  endlessStart(); endless.wave = 2; endlessFinish(2); ok(STATS.endBest === 3, 'a shorter run keeps the record'); closeModal(); mode = 'descent';
  console.log('Endless record -> ok');

  // ---- foe counter, pointer, trailing health ----
  quiet(2); sp('imp', 900, 0, 0); sp('imp', 950, 0, 0).minion = 'homer'; qm = 2; portals = [{ x: 1, t: 9, ty: 'imp', vi: 0 }];
  ok(foesLeft() === 4, 'foes left counts the living, portals and reinforcements, not minions: ' + foesLeft());
  const shown = []; const ft = X.fillText; X.fillText = t => shown.push(String(t));
  cam = 0; draw(); ok(shown.includes('Foes 4') && shown.includes('Foe'), 'counter and pointer to a foe out of sight');
  shown.length = 0; en[0].x = 200; draw(); ok(!shown.includes('Foe'), 'no pointer while a foe is in sight');
  shown.length = 0; en = []; portals = []; qm = 0; gate = 1; draw(); ok(shown.includes('Gate'), 'pointer to the open gate');
  shown.length = 0; load(5, 1, 0); draw(); ok(!shown.some(t => t.startsWith('Foes')), 'no counter in a boss arena'); X.fillText = ft;
  const o = { hp: 100 }; ok(hpTrail(o, 100) === 100, 'full'); o.hp = 60; const a = hpTrail(o, 100); ok(a > 60 && a < 100, 'the strip trails'); for (let i = 0; i < 200; i++) hpTrail(o, 100); ok(hpTrail(o, 100) === 60, 'then catches up'); o.hp = 90; ok(hpTrail(o, 100) === 90, 'healing shows at once');
  for (const lvl of [40, 60, 90]) { load(lvl, 1, 0); for (const b of en) b.hp *= 0.7; draw(); for (const b of en) b.hp *= 0.5; draw(); }
  console.log('Foe counter, pointer, trailing health -> ok');

  // ---- every pause tab and the help page render ----
  quiet(2); for (let i = 0; i < 5; i++) { tab(i); ok(MC.innerHTML.length > 100 && !/undefined|NaN/.test(MC.innerHTML), 'tab ' + i); }
  console.log('QOL TESTS PASSED');
}`, ctx);
