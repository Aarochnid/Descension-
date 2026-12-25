const { vm, ctx } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);   // every swing connects

// The shape of the trials: hills, pits, climbs and high roads (src/terrain.js)
vm.runInContext(`{
  const hold = (a, on) => { for (const c of actCodes(a)) { if (on) K[c] = 1; else delete K[c]; } };
  const tap = a => { for (const c of actCodes(a)) P[c] = 1; };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; paused = 0; hitstop = 0; if (fn) fn(i); step(); } };
  const empty = () => { en = []; portals = []; qm = 0; props = []; hazards = []; dr = []; pj = []; p.hp = p.mhp; p.inv = 0; p.hs = 0; };
  diff = 'normal'; mode = 'descent'; kitReset();

  // every layout is fair, in every circle
  const seen = { pit: 0, hill: 0, climb: 0, coins: 0 };
  for (let l = 2; l <= 89; l++) { if (l % 5 === 0) continue; for (let k = 0; k < 6; k++) {
    load(l, 1, 0);
    if (pits.length) seen.pit++; if (LAND) seen.hill++; if (ledges.some(L => G - L.y > LEDGE_HIGH + 40)) seen.climb++; if (roadCoins.length) seen.coins++;
    for (const [a, b] of pits) {
      if (a < 230 || b > LW - 130) throw new Error('trial ' + l + ': a pit too close to the start or the exit');
      if (b - a > (ci > 1 ? 88 : 66)) throw new Error('trial ' + l + ': pit ' + (b - a) + ' wide');
      if (Math.abs(lift(a) - lift(b)) > 0.5) throw new Error('trial ' + l + ': a pit on a slope');
    }
    for (let i = 1; i < pits.length; i++) if (pits[i][0] - pits[i - 1][1] < 40 && pits[i][0] > pits[i - 1][0]) throw new Error('trial ' + l + ': no room between two pits');
    for (const L of ledges) if (Math.abs(lift(L.x) - lift(L.x + L.w)) > 0.5 || Math.abs(lift(L.x) - lift(L.x + L.w / 2)) > 0.5) throw new Error('trial ' + l + ': a ledge over a slope');
    for (const L of ledges) if (G - L.y > LEDGE_LOW && !ledges.some(M => M !== L && G - M.y >= G - L.y - LEDGE_STEP && G - M.y <= G - L.y + LEDGE_STEP && L.x - (M.x + M.w) < 60 && M.x - (L.x + L.w) < 60)) throw new Error('trial ' + l + ': a ledge nobody can reach');
    for (const e of en) if (!e.perch && !e.hv && pitAt(e.x)) throw new Error('trial ' + l + ': a foe starts over a pit');
    for (const q of props.concat(hazards.filter(h => h.type !== 'mist'))) if (pitAt(q.x)) throw new Error('trial ' + l + ': ' + (q.kind || q.type) + ' over a pit');
  } }
  if (seen.pit < 100 || seen.hill < 150 || seen.climb < 60 || seen.coins < 60) throw new Error('not enough variety: ' + JSON.stringify(seen));
  console.log('Layouts are fair in every circle -> ok ' + JSON.stringify(seen));

  // a running jump clears the widest pit of the first circles, where there is no double jump yet
  load(12, 1, 0); empty(); ledges = []; LAND = null; pits = [[400, 466]]; va = 0; p.x = 340; p.y = G;
  hold('right', 1); let low = 0;
  run(90, () => { if (p.x > 392 && p.y === G && p.x < 400) { tap('jump'); hold('jump', 1); } if (p.y > G + 8) low = 1; });
  hold('right', 0); hold('jump', 0);
  if (low || p.x < 470) throw new Error('a running jump clears the pit (x ' + p.x + ')');
  console.log('Jump over -> ok');

  // walking in costs blood, never the last of it, and puts him back on safe ground
  empty(); p.x = 380; p.y = G; p.vy = 0; p.hp = 60; const h0 = p.hp;
  hold('right', 1); run(70, i => { if (p.hp < h0) hold('right', 0); }); hold('right', 0);
  if (!(p.hp < h0) || p.pit || p.y !== G || p.x > 400) throw new Error('falling in: hp ' + p.hp + ' x ' + p.x + ' y ' + p.y);
  p.hp = 3; p.inv = 0; p.x = 390; hold('right', 1); run(70, () => { if (p.hp < 3) hold('right', 0); }); hold('right', 0);
  if (p.hp !== 1 || st === 'dead') throw new Error('a fall never kills: hp ' + p.hp);
  // the wind cannot carry a standing man over the edge
  empty(); p.x = 396; p.y = G; p.vx = 0; run(200, () => { windForce = 0.45; windTimer = 130; });
  if (p.pit || p.y !== G) throw new Error('the wind blew him in');
  console.log('Falling in -> ok');

  // a heavy foe stands back from the edge and leaves him room to land; a light one leaps it after Dante; any of them is lost when knocked in
  empty(); sp('brute', 520, 0); let b = en[0]; en = [b]; b.hot = 1; p.x = 330; p.y = G; let leapt = 0, close = 1e9;
  run(400, i => { p.x = 330; p.inv = 9; if (!b.leap && b.y === G && pitAt(b.x)) throw new Error('a foe stands on air'); if (b.leap) leapt = 1; if (i > 100) close = Math.min(close, b.x - 466); });
  if (leapt || close < 36 || close > 140 || b.dead) throw new Error('a brute waits behind the pit, with room to land (' + close + ')');
  empty(); sp('imp', 520, 0); b = en[0]; en = [b]; b.hot = 1; p.x = 330; p.y = G; leapt = 0;
  run(500, () => { p.x = 330; p.inv = 9; if (!b.leap && b.y === G && pitAt(b.x)) throw new Error('a foe stands on air'); if (b.leap) leapt = 1; });
  if (!leapt || b.x > 400 || b.dead) throw new Error('an imp leaps the pit after Dante (x ' + b.x + ')');
  // his friends do not push a foe in, the leaping imp looks where it will land, and a hunted one never falls by a step of his own
  empty(); for (let i = 0; i < 6; i++) sp('brute', 470 + i * 2, i % 3); en = en.slice(0, 6); p.x = 330; p.y = G; p.inv = 9; for (const e of en) { e.hot = 1; e.cd = 9999; }
  run(300, () => { p.x = 330; p.inv = 9; for (const e of en) { e.cd = 9999; if (e.fell) throw new Error('shoved into the pit by its own'); } });
  empty(); let hops = 0; for (let i = 0; i < 40; i++) { en = []; sp('imp', 500 + i % 7 * 6, 2); const e = en[0]; e.hot = 1; p.x = 400 + i % 5 * 4; p.y = G; const px = p.x; run(60, () => { p.x = px; p.y = G; p.pit = null; p.inv = 9; e.cd = 0; if (e.y < G && !e.leap) hops++; if (e.fell) throw new Error('the leaping imp jumps into a pit'); }); }
  empty(); sp('hound', 500, 0); b = en[0]; en = [b]; b.qry = { n: 'x', e: 'x', c: '#fff' }; b.ran = 2; b.x = 440; b.y = G; pitFoes(); if (b.fell) throw new Error('a hunted one falls by himself');
  b.hurtT = 9; b.x = 440; pitFoes(); if (!b.fell) throw new Error('but he can be knocked in');
  empty(); STATS.kills = 0; sp('brute', 392, 0); b = en[0]; en = [b]; b.hp = b.mh = 999; b.hot = 1; b.cd = 999;
  p.x = 368; p.y = G; p.f = 1; for (let i = 0; i < 6 && !b.fell; i++) { p.cd = 0; tap('atk'); run(14, () => { p.x = Math.min(p.x, 380); p.inv = 9; b.cd = 99; }); }
  run(60, () => { p.x = 368; p.inv = 9; });
  if (!b.dead || STATS.kills !== 1) throw new Error('knocked over the edge, a foe is gone');
  console.log('Foes and pits -> ok');

  // from the gate to the exit on foot: only running and jumping
  let through = 0; const tries = 14;
  for (let t = 0; t < tries; t++) {
    load(2 + t * 6 - (t * 6 + 2) % 5 + 1 + (t % 3), 1, 0); if (boss) { through++; continue; } empty(); va = ci > 0 ? 1 : 0; p.x = 40; p.y = G;
    hold('right', 1); let i = 0;
    for (; i < 3000 && p.x < LW - 40 && lv; i++) { st = 'play'; hitstop = 0; portals = []; qm = 1; sw = 999; p.inv = 9; const q = pits.find(q => q[0] > p.x - 2 && q[0] - p.x < 9); if ((q && p.y === G) || (p.onL && p.onL.x + p.onL.w - p.x < 7)) { tap('jump'); hold('jump', 1); } if (p.vy > 0) hold('jump', 0); step(); }
    hold('right', 0); hold('jump', 0); if (p.x >= LW - 40) through++; else throw new Error('trial ' + lv + ' cannot be crossed: stuck at ' + p.x + ' of ' + LW + ' pits ' + JSON.stringify(pits));
  }
  console.log('Every trial can be crossed -> ok (' + through + ' of ' + tries + ')');
  // the frame draws on hills and over pits
  for (const l of [4, 13, 22, 34, 44, 52, 63, 78, 88]) { load(l, 1, 0); run(6, () => { p.inv = 9; }); for (const x of [40, LW / 3, LW / 2, LW - 60]) { p.x = x; cam = Math.max(0, Math.min(LW - W, x - 240)); draw(); } }
  console.log('LAND TESTS PASSED');
}`, ctx);
