// The story: scenes before and after the guardians, what is spared or taken, the nine souls and their help, the four endings.
const { vm, ctx } = require('./harness.cjs');
const part = process.argv[2];
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); }, press = k => { P[k] = 1; }, run = n => { for (let i = 0; i < n; i++) step(); };
  const fade = () => { let i = 0; while (trans > 0 && i++ < 70) step(); };
  const calm = () => { en = []; pj = []; dr = []; portals = []; hazards = []; qm = 0; p.pit = null; p.y = G; p.vy = 0; };
  // plays the scene to its end as somebody would who reads: choose 0 spares, 1 takes, null must not be asked
  const play = (choose, painted) => {
    let i = 0, picks = 0; while (scene && i++ < 40000) {
      const S = scene, q = S.shots[S.i];
      if (q.pick && S.t > 30 && !trans && !S.over) { ok(choose != null, 'a choice nobody expected: ' + q.say); picks++; press(choose ? 'ArrowRight' : 'ArrowLeft'); step(); ok(S.sel === choose, 'the choice is marked'); press('Enter'); step(); }
      else { if (!q.pick && S.t > 45 && !trans && !S.over) press('Enter'); step(); }
      if (painted && i % 23 === 0) { drawTicks = 1; draw(); }
    }
    ok(!scene, 'the scene never ends'); return picks;
  };
  const fresh = () => { if (scene) sceneOff(); trans = 0; transNext = null; if (modalMode) closeModal(); menu(0); paused = 0; mode = 'descent'; daily = null; SET.story = 1; tale = taleNew(); taleSave(); st = 'play'; finale = null; };
  const LV = bi => (bi >> 1) * 10 + (bi & 1 ? 10 : 5);
  fresh(); if (!PR.hidden) pro(); fresh(); seen = 1; TITLE.hidden = true;

  // ---- what is written ----
  ok(TALE.length === 18 && SOUL.length === 9, 'eighteen guardians, nine souls');
  TALE.forEach((A, i) => {
    ok(FACE[A.face] || A.face === 'cerberus2', 'no face: ' + A.face); ok(A.at.length > 60 && A.at.length < 190, i + ': the first words are ' + A.at.length + ' long'); ok(A.re, 'Dante answers');
    ok(i === 17 || A.end.length < 190 && (A.say || A.pick), i + ': something follows'); if (A.pick) ok(THING[A.pick.thing] && (A.pick.coins || A.pick.blood || A.pick.flask), 'a thing to be seen, and worth something');
  });
  ok(TALE.filter(A => A.pick).length + SOUL.length === DEEDS, 'sixteen decisions');
  SOUL.forEach((S, i) => {
    ok(((S.lv - 1) / 10 | 0) === i && S.lv % 5 && goalKind(S.lv) === 'slay', S.id + ' stands in a quiet trial of the right circle'); ok(FACE[S.face] && RESCUE[S.id] && CLIMB[S.id], S.id + ' has a face and a way to help');
    ok(S.coins || S.blood || S.flask, 'something to take'); ok(LORE.some(q => q.id === 's_' + S.id && q.g === 'The Souls Who Speak'), 'a page in the codex');
    for (const q of [...S.talk.map(t => t[1]), S.ask, S.good[2], S.bad[2], S.help]) ok(q.length > 2 && q.length < 200, S.id + ': ' + q);
  });
  for (const P of [...TALE.map(A => A.pick).filter(Boolean), ...SOUL]) { ok(CLIMB[P.id], P.id + ' may hold a light'); ok(P.good.length === 3 && P.bad.length === 3, P.id + ': two ways'); if (P.flask) ok(FLASK[P.flask[0]], 'the flask exists'); }

  // ---- before a guardian ----
  if (${!part || part === '1'}) {
    for (let bi = 0; bi < 18; bi++) {
      fresh(); load(LV(bi) - 1, 1, 1); let went = 0; tellBefore(LV(bi), () => { went++; load(LV(bi), 1, 1); }); fade(); ok(scene && scene.shots.length === 3 && scene.ci === bi >> 1, bi + ': three pictures');
      ok(!onTrial(), 'the pause menu knows that this is no trial'); play(null, bi % 4 === 0); fade(); ok(went === 1 && lv === LV(bi) && boss && st === 'play', bi + ': then the fight, once'); ok(tale.s['b' + bi] === 1, 'it is remembered'); ok(taleTold === -1 || taleTold === bi, '');
      ok(!Object.keys(SCP).length, 'its pictures are thrown away');
      tellBefore(LV(bi), () => went++); fade(); ok(went === 2 && !scene, 'shown once');
      SET.story = 2; tellBefore(LV(bi), () => went++); fade(); ok(scene && went === 2, 'or always'); sceneOff(); trans = 0; SET.story = 0; tale.s = {}; tellBefore(LV(bi), () => went++); fade(); ok(!scene && went === 3, 'or never');
    }
    fresh(); let n = 0; for (const m of ['run', 'bossrush', 'endless']) { mode = m; tellBefore(5, () => n++); fade(); ok(!scene, m + ' has no story'); } ok(n === 3, '');
    fresh(); tellBefore(7, () => n++); fade(); ok(n === 4 && !scene, 'an ordinary trial begins at once');
    // through the gate of trial 4
    fresh(); load(4, 1, 1); calm(); gate = 1; goal = null; cl = 4; sv = Math.max(sv, 4); { let i = 0; while (!scene && i++ < 300) { calm(); p.x = LW - 20; step(); } }
    ok(scene && cl === 5, 'the way to Homer begins with his picture, and the save already stands there'); play(null); fade(); ok(lv === 5 && en.some(e => e.boss), 'then Homer');
    // from the title, and from the list of trials; not after a death
    fresh(); toTitle(); cl = 10; sv = 12; go0(); { let i = 0; while (!scene && i++ < 60) step(); } ok(scene && TITLE.hidden, 'going on from the title'); play(null); fade(); ok(lv === 10 && st === 'play', 'and there is Virgil');
    tale.s = {}; st = 'dead'; p.hp = 0; deadT = 60; press('Enter'); step(); fade(); ok(!scene && st === 'play' && lv === 10, 'after a death the fight begins at once');
    // a key held from the fight skips nothing; held anew it does
    fresh(); load(4, 1, 1); let w = 0; K.Enter = 1; tellBefore(5, () => w++); fade(); run(90); ok(scene && scene.i === 0 && w === 0, 'a key that is still held skips nothing'); K.Enter = 0; run(3); K.Enter = 1; run(SKIP_T + 3); K.Enter = 0; fade(); ok(!scene && w === 1, 'held anew it passes over the whole scene');
    // leaving in the middle of it
    fresh(); w = 0; tellBefore(5, () => w++); fade(); run(20); toTitle(); run(200); ok(!scene && st === 'title' && w === 0, 'the title stays the title'); fresh();
  }

  // ---- after a guardian ----
  if (${!part || part === '2'}) {
    for (let bi = 0; bi < 17; bi++) for (const take of TALE[bi].pick ? [0, 1] : [null]) {
      fresh(); load(LV(bi), 1, 1); calm(); p.gd = 10; inv = []; let went = 0; tellAfter(() => went++); fade(); ok(scene, bi + ': something follows'); const P = TALE[bi].pick, k = play(take, bi % 5 === 0); fade();
      ok(went === 1, bi + ': and then it goes on, once'); ok(k === (P ? 1 : 0), bi + ': the number of choices');
      if (P) { ok(tale.d[P.id] === (take ? -1 : 1), 'it is written down'); const t0 = JSON.stringify(tale); taleLoad(); ok(JSON.stringify(tale) === t0, 'and saved');
        if (!take) ok(p.gd === 10 && !inv.length, 'sparing earns nothing'); else ok(P.coins ? p.gd === 10 + P.coins : P.blood ? invCount('s_blood') === P.blood : invCount(P.flask[0]) === P.flask[1], bi + ': what he takes he has'); }
      tellAfter(() => went++); fade(); ok(went === 2 && !scene, 'it is not told twice');
      if (P) { taleOver = 0; tale.s = {}; tellAfter(() => went++); fade(); ok(scene && !scene.shots.some(q => q.pick), 'in the same descent nobody is asked twice'); sceneOff(); trans = 0; SET.story = 0; tale.d = {}; taleOver = 0; tellAfter(() => went++); fade(); ok(scene && scene.shots.length === 1 && scene.shots[0].pick, 'without pictures there is still the choice'); play(take); fade(); }
    }
    // no room for what he takes: then its worth in coins
    fresh(); load(75, 1, 1); { for (let i = 0; i < 400 && invAdd('f_ward', 99); i++); p.gd = 0; taleGift(TALE[15].pick); ok(p.gd === 90 || invCount('f_heal2') === 2, 'nothing is lost'); inv = []; }
    // a choice is never made by pressing on, nor in its first moment
    fresh(); load(LV(2), 1, 1); calm(); tellAfter(() => {}); fade(); { let i = 0; while (!scene.shots[scene.i].pick && i++ < 9000) { press('Enter'); step(); } } const S0 = scene, at = scene.i;
    for (let i = 0; i < 200; i++) { press('Enter'); press('Space'); step(); } ok(scene === S0 && scene.i === at && !tale.d.crown, 'pressing on decides nothing'); K.Enter = 1; run(120); K.Enter = 0; ok(scene.i === at && !tale.d.crown, 'neither does holding');
    press('ArrowRight'); step(); ok(scene.sel === 1, ''); press('ArrowLeft'); step(); ok(scene.sel === 0, 'one can change his mind'); ok(!sceneTap(240, 40) === false && !tale.d.crown, 'a tap beside the boxes decides nothing'); const [bx, by] = pickBox(1); drawTicks = 1; draw(); sceneTap(bx + 50, by + 9); ok(tale.d.crown === -1, 'a tap on a box chooses it'); play(null); fade();
    // the whole way through the gate of a guardian: scene, skill, next trial; and Escape in the window does not tell it all again
    fresh(); SET.story = 2; load(5, 1, 1); calm(); gate = 1; cl = 5; sv = 5; { let i = 0; while (!scene && i++ < 300) { calm(); p.x = LW - 20; step(); } } ok(scene && scene.shots[0].k === 'end0', 'Homer is gone'); play(null);
    ok(modalMode === 'skill' && paused && cl === 6, 'then he may choose a skill'); closeModal(); { let i = 0; while (!modalMode && i++ < 200) { calm(); p.x = LW - 20; if (!paused) step(); ok(!scene, 'told once'); } } ok(modalMode === 'skill', 'the window comes back');
    fresh(); load(5, 1, 1); trans = 14; triggerTransition(() => load(6, 1, 1)); ok(trans <= 15 && trans > 14, 'from the dark into the dark, without a flash'); fade(); ok(lv === 6, 'and on');
  }

  // ---- the souls ----
  if (${!part || part === '3'}) {
    for (let i = 0; i < 9; i++) for (const take of [0, 1]) {
      const S = SOUL[i]; fresh(); load(S.lv, 1, 1); ok(soulNow && soulNow.S === S, S.id + ' is there'); const x = soulNow.x; ok(x > 190 && x < 450 && !pits.some(q => x > q[0] - 20 && x < q[1] + 20), 'on firm ground');
      p.x = x - 20; p.y = G; en = [sp('imp', x + 60, 0, 0)]; ok(!soulStep(), 'not while somebody attacks'); calm(); qm = 1; sw = 1e6; p.x = x - 20; p.gd = 150; p.hp = p.mhp; inv = []; ok(soulStep() === 1, 'now he may speak'); drawTicks = 1; draw();
      const sl = LORE.find(q => q.id === 's_' + S.id); press(actCodes('use')[0]); step(); fade(); ok(scene && scene.ci === i, S.id + ' speaks'); ok(play(take, i % 3 === 0) === 1, 'and leaves him a choice'); fade(); ok(st === 'play' && lv === S.lv, 'the trial goes on'); ok(loreHas(sl), 'and the codex has a new page');
      if (take) { ok(tale.d[S.id] === -1 && !soulNow, 'taken'); ok(S.coins ? p.gd === 150 + S.coins : S.blood ? invCount('s_blood') === S.blood : invCount(S.flask[0]) === S.flask[1], S.id + ': he has it'); ok(!soulsLeft().length, 'nobody will help him for that'); continue; }
      if (S.cost === 'pay') ok(p.gd === 50, 'up to a hundred coins'); if (S.cost === 'drink') ok(p.hp === p.mhp - 30, 'or a little blood');
      if (S.need) {
        ok(tale.q[S.id] === 0 && !tale.d[S.id] && soulNow, 'a promise is not yet a deed'); calm(); p.x = soulNow.x - 20; run(2); press(actCodes('use')[0]); step(); fade(); ok(scene && scene.shots.length === 1 && scene.shots[0].say === S.wait, 'it waits'); play(null); fade(); drawTicks = 1; draw();
        taleTask('nobody'); ok(tale.q[S.id] === 0, 'others do not count'); for (let k = 0; k < S.need.n; k++) { ok(!tale.d[S.id], ''); if (S.need.t === 'parry') taleTask('parry'); else { const e = sp(S.need.t[k % S.need.t.length], 600, 0, 0); en = [e]; e.hp = 0; kill(e); en = []; } }
        ok(tale.d[S.id] === 1 && tale.q[S.id] == null && !soulNow, S.id + ': the promise is kept');
      }
      ok(tale.d[S.id] === 1 && soulsLeft().length === 1, 'and somebody will remember'); load(S.lv, 1, 1); ok(!soulNow, 'nobody is met twice in a descent');
    }
    for (const m of ['run', 'endless']) { fresh(); mode = m; load(13, 1, 1); ok(!soulNow, 'no souls in ' + m); } fresh(); load(12, 1, 1); ok(!soulNow, 'and none elsewhere');

    // ---- they stand between him and death ----
    for (const S of SOUL) for (const l of [27, 65, 85]) {
      fresh(); load(l, 1, 1); run(5); tale.d[S.id] = 1; const d0 = STATS.deaths; for (const e of en) if (!e.boss) { e.x = p.x + 40 + (e.x % 90); e.hot = 1; } p.x = boss ? 200 : p.x; for (let k = 0; k < 150 + R() * 200; k++) { p.hp = p.mhp; p.inv = 9; step(); } p.inv = 0; p.hp = 5; p.roll = 0; p.guard = 0; p.parry = 0; hurt(9999, -1); ok(st === 'dead' || p.hp > 0, 'he dies');
      if (st !== 'dead') { p.inv = 0; p.hp = 0; STATS.deaths++; deadT = 0; st = 'dead'; } step(); ok(st === 'play' && p.hp > p.mhp * 0.3 && p.inv > 100, S.id + ' in trial ' + l + ': he lives'); ok(STATS.deaths === d0, 'it was no death'); ok(tale.u[S.id] === 1 && !soulsLeft().length, 'once');
      for (let k = 0; k < 240; k++) { step(); if (k % 60 === 0) { drawTicks = 1; draw(); } } for (const e of en) ok(isFinite(e.x) && isFinite(e.hp), S.id + ' in trial ' + l + ': nobody is torn out of the world (' + e.t + ' at ' + e.x + ')');
      p.inv = 0; p.hp = 0; deadT = 0; st = 'dead'; step(); ok(st === 'dead' && deadT === 1, 'the second time nobody comes');
    }
    // the deaths that have their own pictures: gold, the asp, the jaws
    fresh(); tale.d.child = tale.d.ciacco = 1; load(40, 1, 1); run(5); p.hp = 0; goldStat = 1; p.grab = { k: 1 }; deadT = 0; st = 'dead'; step(); ok(st === 'play' && !goldStat && !p.grab && tale.u.ciacco && !tale.u.child, 'the last one he helped comes first, and frees him'); run(60);
    p.hp = 0; deadT = 0; st = 'dead'; step(); ok(st === 'play' && tale.u.child, 'then the one before'); fresh(); mode = 'endless'; tale.d.child = 1; st = 'dead'; deadT = 0; ok(!soulRescue(), 'only in the campaign'); fresh();
  }

  // ---- the endings, the slots, the save ----
  if (${!part || part === '4'}) {
    const set = (m, t, more = {}) => { tale = taleNew(); const ids = [...SOUL.map(q => q.id), 'crown', 'collar', 'gold', 'claw', 'chain', 'argenti', 'tree']; ids.slice(0, m).forEach(k => tale.d[k] = 1); ids.slice(m, m + t).forEach(k => tale.d[k] = -1); Object.assign(tale.d, more); };
    const nine = [1, 2, 3, 4, 5, 6, 7, 8, 9]; fresh(); fragments = [];
    for (const [m, t, e] of [[0, 0, 'shade'], [3, 0, 'shade'], [6, 0, 'stars'], [6, 6, 'shade'], [7, 6, 'stars'], [0, 5, 'throne'], [3, 6, 'shade'], [2, 5, 'throne'], [5, 10, 'throne'], [16, 0, 'stars']]) { set(m, t); ok(endOf() === e, m + ' and ' + t + ': ' + endOf()); }
    fragments = nine; set(16, 0); ok(endOf() === 'hand', 'the open hand'); set(12, 0); ok(endOf() === 'stars', 'not without Argenti'); set(10, 0, { argenti: 1, tree: 1 }); ok(endOf() === 'hand', 'twelve are enough'); tale.d.tree = -1; ok(endOf() === 'stars', 'once is not enough'); fragments = [];
    for (const [id, m, t, fr] of [['shade', 2, 2, []], ['stars', 9, 1, []], ['throne', 1, 12, []], ['hand', 16, 0, nine]]) {
      fresh(); set(m, t); fragments = fr; ngp = 0; load(90, 1, 1); calm(); const before = (STATS.ends || {})[id] || 0; gate = 1; { let i = 0; while (!scene && i++ < 300) { calm(); p.x = LW - 20; step(); } } ok(scene && scene.shots.length >= 5, id + ' is told'); ok(st !== 'win', '');
      play(null, 1); fade(); ok(st === 'win' && finale && finale.id === id, id + ' it is'); ok(STATS.ends[id] === before + 1 && ACH['end_' + id], 'and it is remembered'); drawTicks = 1; for (let i = 0; i < 90; i++) { step(); draw(); }
      tale.s.b3 = 1; press('Enter'); step(); fade(); ok(ngp === 1 && lv === 1 && st === 'play' && !finale, 'New Game+ begins'); ok(!Object.keys(tale.d).length && !Object.keys(tale.u).length && tale.s.b3, 'everybody is met again, the pictures are known');
    }
    fresh(); SET.story = 0; load(90, 1, 1); calm(); gate = 1; { let i = 0; while (st !== 'win' && i++ < 300) { calm(); p.x = LW - 20; step(); ok(!scene, 'no pictures wanted'); } } fade(); drawTicks = 1; draw(); ok(st === 'win' && finale.id === 'shade', 'the card alone'); fresh();
    // the Boss Rush keeps its old ending
    finale = null; st = 'win'; winTimer = 80; mode = 'bossrush'; drawTicks = 1; draw(); fresh();
    // slots and the save text
    loadSlotData(0); tale = taleNew(); tale.d.crown = 1; tale.q.francesca = 3; taleSave(); const text = exportSave(); loadSlotData(1); ok(!tale.d.crown, 'every slot has its own story'); tale.d.crown = -1; taleSave(); loadSlotData(0); ok(tale.d.crown === 1 && tale.q.francesca === 3, 'and keeps it');
    if (typeof text === 'string') { ok(text.length > 20, ''); taleReset(1); ok(!tale.d.crown, ''); importSave(text); ok(tale.d.crown === 1, 'the save text carries it'); }
    for (const bad of ['', 'x', '[]', '5', '{"d":5,"s":[1]}', '{"d":{"crown":1}}']) { sSet(slotKey('inf_story'), bad); taleLoad(); ok(tale.d && tale.s && tale.q && tale.u && !Array.isArray(tale.s), 'a damaged entry harms nothing: ' + bad); }
    st = 'title'; sv = 30; showTitle(); tale.d.crown = 1; tale.s.b3 = 1; const NG = document.getElementById('newGame'); NG.onclick(); ok(tale.d.crown === 1 && tale.s.b3 && st === 'title', 'one tap does not throw a story away'); showTitle(); NG.onclick(); ok(tale.d.crown === 1, 'nor do two with the title in between');
    NG.onclick(); ok(!Object.keys(tale.d).length && !Object.keys(tale.s).length, 'a new game knows nobody');
  }
}`, ctx, { filename: 'story-test' });
console.log('PASS story' + (part ? ' part ' + part : ''));
