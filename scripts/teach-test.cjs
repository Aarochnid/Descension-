// The lessons of the first circle (src/teach.js): the world stops before the first blow until the right button is pressed, slows down for the second one,
// and leaves him alone after the third. A flask is taught when it is needed. Nobody who knows it already is ever stopped.
const { vm, ctx, assert } = require('./harness.cjs');
assert.equal(vm.runInContext('DEFAULT_SET.teach', ctx), 1, 'a new player gets them');
assert.equal(vm.runInContext('SET.teach', ctx), 0, 'and every other suite plays without them');

vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const press = a => tk(SET.keys[a] || DEF_KEYS[a], 1), free = a => tk(SET.keys[a] || DEF_KEYS[a], 0), tap = a => { press(a); step(); free(a); };
  function field(l, x = 700, q = {}) {   // an empty, flat stretch of trial l
    mode = 'descent'; st = 'play'; load(l, 1, 0); en = []; pj = []; portals = []; hazards = []; dr = []; props = []; pits = []; ledges = []; LAND = null; qm = 1; sw = 1e6; gate = 0; goal = null; soulNow = null;
    for (const k in K) delete K[k]; for (const k in P) delete P[k];
    p.x = x; p.y = G; p.f = 1; p.inv = 0; p.hp = p.mhp; hitstop = 0; trans = 0; windForce = 0; paused = 0; modalMode = null; STATS.learnt = { walk: 1, atk: 1, jump: 1, ...q };
  }
  let k0; const foe = (d = 24, wu = 12, t = 'imp') => { const e = sp(t, p.x + d, 0, 0); e.hot = 1; e.f = -Math.sign(d); e.cd = 0; e.wu = wu; e.tok = 200; return e; };
  const until = (f, n = 400) => { let i = 0; while (!f() && i++ < n) { drawTicks = 1; step(); draw(); } return i < n ? i : -1; };
  const clear = () => { en = []; pj = []; hitstop = 0; p.slo = 0; p.ctr = 0; p.parry = p.pcd = p.dc = p.roll = p.inv = p.hs = p.atk = 0; p.vx = p.vy = 0; p.y = G; p.x = 700; teachGap = 0; };
  SET.teach = 1;

  // ---- 1: the first blow. The world stops ----
  field(1); let e = foe(); ok(until(() => lesson) >= 0, 'the first blow brings a lesson'); ok(lesson.k === 'parry' && lesson.how === 2, 'about the parry, and the world stops');
  const hp = p.hp, t0 = trialT, was = [e.wu, e.x, p.x], n0 = STATS.parries; ok(e.wu === 3, 'three steps before it lands');
  for (const a of ['atk', 'jump', 'roll', 'use', 'left', 'heal']) { for (let i = 0; i < 40; i++) { press(a); step(); draw(); free(a); } }
  ok(e.wu === was[0] && e.x === was[1] && p.x === was[2] && trialT === t0 && p.atk === 0 && p.roll === 0 && p.vy === 0, 'nothing moves, whatever else he presses, and the clock stands still');
  ok(document.body.dataset.teach === 'parry', 'the button on the screen glows');
  tap('parry'); ok(lesson.go && !document.body.dataset.teach, 'the right button, and it goes on'); until(() => !lesson && STATS.parries > n0, 60);
  ok(STATS.parries === n0 + 1 && p.hp === hp && learnt().parry === 1, 'the blow glances off'); ok(p.ctr > 0 && /leaves the foe open/.test(msg), 'it was a perfect one, and he hears what that is good for');

  // whoever strikes first is run at, so that nobody misses the first two
  field(1); e = foe(80, 0); e.tok = 0; e.cd = 60; k0 = 0; ok(until(() => lesson, 40) >= 8 && lesson.e === e && lesson.how === 2, 'a foe that has seen him comes running'); ok(Math.abs(e.x - p.x) < 26, 'and stands before him: ' + Math.abs(e.x - p.x).toFixed(0)); field(1, 700, { parry: 1, roll: 1 }); e = foe(80, 0); e.tok = 0; e.cd = 60; until(() => 0, 30); ok(!e.rush, 'later they take their time again'); field(1); e = foe(); until(() => lesson); tap('parry'); until(() => !lesson, 60);

  // ---- 2: the second one is for the roll ----
  clear(); e = foe(); ok(until(() => lesson) >= 0 && lesson.k === 'roll' && lesson.how === 2, 'then the roll'); for (let i = 0; i < 50; i++) step(); ok(e.wu === 3, 'and it waits as well');
  tap('parry'); ok(!lesson.go && p.parry === 0, 'another button does nothing'); tap('roll'); until(() => !lesson, 60); ok(p.hp === hp && learnt().roll === 1, 'nothing touched him');

  // ---- 3: slowly ----
  clear(); e = foe(24, 18); ok(until(() => lesson) >= 0 && lesson.k === 'parry' && lesson.how === 1, 'the third time it only slows down'); const wu0 = e.wu; let k = 0; while (e.wu > 9 && k++ < 200) { step(); draw(); }
  ok(k >= (wu0 - 9) * 4 - 4 && k <= (wu0 - 9) * 4 + 4, 'to a quarter: ' + k + ' steps for ' + (wu0 - 9)); tap('parry'); ok(!lesson.go && p.parry === 0 && p.pcd === 0 && lesson.early > 0, 'too early costs nothing');
  until(() => e.wu <= 6, 60); tap('parry'); ok(lesson.go, 'when the ring has closed it counts'); until(() => !lesson, 60); ok(learnt().parry === 2 && p.hp === hp, 'and the blow glances off');
  clear(); e = foe(24, 18); ok(until(() => lesson) >= 0 && lesson.k === 'roll' && lesson.how === 1, 'and the same for the roll'); until(() => e.wu <= 6, 80); tap('roll'); until(() => !lesson, 60); ok(learnt().roll === 2 && p.hp === hp, 'done');

  // ---- 4: on his own ----
  clear(); e = foe(24, 18); for (let i = 0; i < 14; i++) { step(); draw(); } ok(!lesson && e.wu === 4, 'the third blow of a kind comes at full speed'); tap('parry'); until(() => learnt().parry === 3, 60); ok(learnt().parry === 3 && p.hp === hp, 'and what he does by himself counts');
  clear(); e = foe(24, 6); tap('roll'); until(() => !(e.wu > 0), 30); step(); ok(learnt().roll === 3, 'a roll through a blow as well'); clear(); foe(24, 18); until(() => 0, 60); ok(!lesson, 'and then the lessons are over'); ok(p.hp < hp, 'whoever does nothing now is hit');

  // ---- 5: whoever does not manage it ----
  field(1, 700, { parry: 1, roll: 9 }); let hits = 0; for (let i = 0; i < 9 && learnt().parry === 1; i++) { clear(); p.hp = p.mhp; foe(24, 18); ok(until(() => lesson, 60) >= 0, 'it comes again'); ok(until(() => !lesson, 200) >= 0, 'but it ends'); if (p.hp < p.mhp) hits++; }
  ok(hits === T_TRIES && learnt().parry === 2, 'after ' + T_TRIES + ' times it lets him be: ' + hits);

  // ---- 6: one who can do it already ----
  field(1); for (let i = 0; i < 3; i++) { clear(); e = foe(24, 12); until(() => e.wu <= 5, 40); ok(!lesson, 'he is quicker than the lesson'); tap('parry'); until(() => STATS.parries && !(e.wu > 0), 40); step(); until(() => hitstop === 0, 20); step(); } ok(learnt().parry === 3, 'nobody explains the parry to him: ' + learnt().parry);
  STATS.learnt = undefined; const kills = STATS.kills; STATS.kills = 60; field(1); STATS.learnt = undefined; foe(); until(() => lesson, 60); ok(!lesson && learnt().parry === 3, 'nor to somebody who has played before'); STATS.kills = kills;

  // ---- 7: a shot ----
  field(1); pj.push({ x: p.x + 90, y: p.y - 24, vx: -2.8, vy: 0, dm: 6, l: 150, rw: 7, pk: 'flame' }); ok(until(() => lesson) >= 0 && lesson.o && lesson.k === 'parry', 'it stops for a shot too'); for (let i = 0; i < 30; i++) step(); ok(pj.length === 1 && Math.abs(pj[0].x - p.x) > 11, 'just before it strikes');
  const p1 = STATS.parries; tap('parry'); until(() => !lesson, 60); ok(STATS.parries === p1 + 1 && p.hp === p.mhp && pj.some(o => o.ref), 'and he sends it back');

  // ---- 8: the flask ----
  field(1, 700, { parry: 9, roll: 9 }); inv = []; delete STATS.gift; p.hp = p.mhp * 0.7; for (let i = 0; i < 20; i++) step(); ok(!lesson, 'a scratch is no reason to drink');
  p.hp = Math.round(p.mhp * 0.5); ok(until(() => lesson, 20) >= 0 && lesson.k === 'heal' && lesson.how === 2 && lesson.gift, 'a wound is'); ok(invCount('f_heal1') === 1, 'and there is a flask in his coat'); draw();
  for (let i = 0; i < 40; i++) step(); const h0 = p.hp; tap('heal'); ok(p.hp === h0 + 60 && invCount('f_heal1') === 0 && !lesson && learnt().heal === 1, 'he drinks'); p.hp = 60; until(() => lesson, 200); ok(!lesson, 'and is not told twice');
  STATS.learnt = { parry: 9, roll: 9, walk: 1, atk: 1, jump: 1 }; until(() => lesson, 100); ok(!lesson && invCount('f_heal1') === 0, 'the flask is given only once, even if the lessons begin again'); invAdd('f_heal2', 1); ok(until(() => lesson, 100) >= 0 && !lesson.gift, 'with one of his own they do'); SET.teach = 0; step(); ok(!lesson && !document.body.dataset.teach, 'switched off in the middle of it, the world goes on'); SET.teach = 1;

  // ---- 9: only where they belong ----
  field(11); foe(); until(() => lesson, 60); ok(!lesson, 'not in the second circle'); field(5); en = []; { const q = foe(); until(() => lesson, 60); ok(!lesson, 'no blow is stopped in front of a guardian'); }
  field(1); mode = 'endless'; foe(); let none = 1; for (let i = 0; i < 14; i++) { teachStep(); if (lesson) none = 0; } ok(none, 'nor in another kind of game'); mode = 'descent';
  field(1); pits = [[p.x + 30, p.x + 90]]; learnt().parry = 1; foe(26, 18); until(() => lesson, 60); ok(lesson && lesson.k === 'parry', 'nobody is told to roll into a pit'); field(1); ok(!lesson && teachA === 0, 'a new trial begins without one');

  // ---- 10: the small signs ----
  field(1); STATS.learnt = {}; p.x = 40; const said = []; const real = X.fillText; X.fillText = t => said.push(String(t)); draw(); ok(said.includes('Walk'), 'how to walk'); press('right'); for (let i = 0; i < 40; i++) step(); free('right'); ok(learnt().walk === 1, 'known now');
  e = foe(60, 0); e.tok = 0; e.cd = 999; said.length = 0; draw(); ok(said.includes('Strike'), 'how to strike'); p.x = e.x - 24; p.f = 1; tap('atk'); for (let i = 0; i < 3; i++) step(); ok(learnt().atk === 1, 'known');
  en = []; for (let i = 0; i < 40; i++) step(); pits = [[p.x + 60, p.x + 130]]; p.f = 1; said.length = 0; draw(); ok(said.includes('Jump'), 'how to jump'); press('jump'); for (let i = 0; i < 4; i++) step(); free('jump'); step(); ok(learnt().jump === 1, 'known'); X.fillText = real;

  // ---- 11: every picture of it, for every hand and at every size ----
  for (const h of ['key', 'pad', 'touch']) for (const t of [1, 1.3]) for (const [q, wu] of [[{}, 12], [{ parry: 1 }, 12], [{ parry: 1, roll: 1 }, 18], [{ parry: 2, roll: 2 }, 18]]) { hands = h; SET.text = t; field(1, 700, q); STATS.learnt.walk = 0; foe(24, wu); p.ctr = 30; for (let i = 0; i < 40; i++) { drawTicks = 1; step(); draw(); ok(grown === 0, 'nothing stays enlarged'); } }
  hands = 'key'; SET.text = 1;

  // ---- 12: the whole first trial, by somebody who only does what he is told ----
  let runs = 0, told = {}, longest = 0;
  for (let r = 0; r < 8; r++) {
    STATS.learnt = {}; mode = 'descent'; load(1, 1, 0); for (const c in K) delete K[c]; soulNow = null; goalNext = null; let steps = 0, L0 = null, wait = 0, still = 0, x0 = p.x;
    while (steps++ < 9000 && !(gate && p.x > LW - 60)) {
      for (const a of ['left', 'right', 'atk', 'parry', 'roll', 'heal', 'jump']) free(a);
      if (st === 'dead') { load(1, 1, 0); }
      if (lesson && !lesson.go) { if (lesson !== L0) { L0 = lesson; wait = 0; told[lesson.k + lesson.how] = (told[lesson.k + lesson.how] || 0) + 1; } wait++; if (lesson.how === 2 ? wait > 25 : lesson.e ? lesson.e.wu <= 6 : wait > 30) press(lesson.k); }
      else { const e = en.filter(e => !e.dead).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0], d = e ? e.x - p.x : 1; if (e && Math.abs(d) < 34) { if (Math.sign(d) !== p.f) press(d > 0 ? 'right' : 'left'); else if (steps % 9 === 0) press('atk'); } else press(e && d < 0 ? 'left' : 'right'); }
      st = st === 'dead' ? 'dead' : 'play'; step(); still = lesson && !lesson.go ? still + 1 : 0; longest = Math.max(longest, still);
    }
    ok(steps < 9000, 'he reaches the gate (' + en.length + ' left, x ' + (p.x | 0) + ' of ' + LW + ', ' + JSON.stringify(learnt()) + ')'); runs++;
  }
  ok(told.parry2 >= 8 && told.roll2 >= 8, 'on the way he learns to parry and to roll, every time: ' + JSON.stringify(told)); ok(longest < 120, 'and is never held for long');
  SET.teach = 0; STATS.learnt = undefined; load(1, 1, 0);
  console.log('lessons: stop, slow, sign, done; flask once; eight first trials -> ' + JSON.stringify(told));
}`, ctx, { filename: 'teach-test' });
console.log('PASS teach');
