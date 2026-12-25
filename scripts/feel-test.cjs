const { vm, ctx } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Combat feel: attack buffer, juggling, crits on finishers, new enemy sprites.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const fresh = () => { diff = 'normal'; load(1, 1, 0); en = []; pj = []; p.hp = p.mhp = 999; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.cd = 0; p.atk = 0; p.combo = 0; p.comboT = 0; st = 'play'; };
  const foe = (t, x) => { sp(t, x, 0, 0); const e = en[en.length - 1]; e.hp = e.mh = 999; e.cd = 9999; return e; };

  for (const ty of ['imp', 'brute', 'wraith']) for (let v = 0; v < 4; v++) for (const m of ['idle', 'walk', 'wu', 'atk', 'hurt']) for (let t = 0; t < 8; t++) for (const b of [0, 1]) if (!mkE(ty, m, t, b, v).cv) throw new Error('sprite ' + ty + v + m + t);
  if (mkE('imp', 'idle', 0, 1, 0) === mkE('brute', 'idle', 0, 1, 0)) throw new Error('elite sprites of different types must not share a cache key');
  console.log('Enemy sprites -> ok (3 types x 4 variants x 5 poses x 8 frames, elite)');

  // buffer: a press 8 frames before the cooldown ends still swings when it ends
  fresh(); atk(); const c0 = p.aid, cd0 = p.cd; let pressed = -1; run(60, i => { if (p.cd <= 4 && p.cd > 3 && pressed < 0) { P[SET.keys.atk] = 1; pressed = i; } });
  if (pressed < 0) throw new Error('cooldown never reached 4 (started ' + cd0 + ')');
  if (p.aid !== c0 + 1) throw new Error('buffered attack must fire (aid ' + p.aid + ' vs ' + c0 + ')');
  console.log('Attack buffer -> ok');

  // juggle: an up-attack launches an imp; more hits keep it up; it lands and recovers
  fresh(); let e = foe('imp', 222);
  p.atkDir = 'up'; juggle(e); if (!(e.vy < -5) || !(e.st > 0)) throw new Error('up attack must launch an imp');
  let top = G; run(10, () => { top = Math.min(top, e.y); });
  if (!(top < G - 30)) throw new Error('imp must rise (top ' + top + ')');
  const vyBefore = e.vy; p.atkDir = 'fwd'; p.combo = 0; juggle(e); if (!(e.vy < vyBefore && e.vy <= -3.4)) throw new Error('air hit must keep it up');
  run(120); if (e.y !== G || e.vy !== 0) throw new Error('imp must land (y ' + e.y + ')');
  run(30); if (e.st > 0) throw new Error('imp must recover after landing');
  fresh(); e = foe('brute', 222); p.combo = 2; p.atkDir = 'fwd'; juggle(e); if (e.vy) throw new Error('a brute with poise must not be launched');
  e.st = 20; juggle(e); if (!(e.vy < 0)) throw new Error('a poise-broken brute can be launched');
  console.log('Juggling -> ok (launch height ' + (G - top).toFixed(0) + 'px)');

  // a finisher on a stunned foe always crits
  fresh(); e = foe('imp', 222); e.st = 30; p.combo = 2; p.atkDir = 'fwd'; p.hitDone = 0; fx = []; SET.dmg = 1; resolveAttack(false);
  if (!fx.some(f => typeof f.t === 'string' && f.t.startsWith('CRIT'))) throw new Error('finisher on a stunned foe must crit');
  console.log('Finisher crit -> ok');
  console.log('FEEL TESTS PASSED');
}`, ctx);
