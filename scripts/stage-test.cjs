// What a circle puts in Dante's way, and scenery that answers when it is touched (src/stage.js): where things stand, what each of them does and when,
// that it can be avoided, that it turns on foes as well, and that everything comes to rest again.
const { vm, ctx } = require('./harness.cjs');
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const hold = (n, f) => { for (let i = 0; i < n; i++) { if (f && f(i)) return i; step(); } return -1; };
  function field(l, x = 700) {   // an empty, flat stretch of trial l, without chance
    mode = 'descent'; st = 'play'; diff = 'normal'; load(l, 1, 1); en = []; pj = []; portals = []; hazards = []; props = []; lamps = []; dr = []; pits = []; ledges = []; LAND = null; goal = null; soulNow = null; qm = 1; sw = 1e6; gate = 0; scene = null; modalMode = null; paused = 0;
    for (const k in K) delete K[k]; for (const k in P) delete P[k]; stand(x); trans = 0; hitstop = 0; windForce = 0; inv = [];
  }
  const stand = x => { p.x = x; p.y = G; p.vx = p.vy = 0; p.f = 1; p.inv = p.roll = p.atk = p.parry = p.dc = 0; p.onL = null; p.hp = p.mhp; };
  const foe = (x, t = 'imp') => { const e = sp(t, x, 0, 0); e.x = x; e.hot = 0; e.st = 400; e.hp = e.mhp = 9999; return e; };

  // ---- 1: where they stand ----
  { const kinds = new Set(); let n = 0, long = 0, short = 0;
    for (let l = 1; l <= 90; l++) { mode = 'descent'; load(l, 1, 1); if (l % 5 === 0) { ok(!hazards.length && !props.length && !lamps.length, 'a guardian has his hall for himself: trial ' + l); continue; }
      for (const h of hazards) { n++; kinds.add(h.type); if (h.type === 'mist') continue; ok(Math.abs(lift(h.x - h.w / 2) - lift(h.x + h.w / 2)) < 0.6 && !pits.some(q => h.x + h.w / 2 > q[0] && h.x - h.w / 2 < q[1]), 'level ground for ' + h.type + ' in trial ' + l); ok(h.x > 170 && h.x < LW - 120, 'neither at the entrance nor at the gate'); for (const o of hazards) ok(o === h || o.type === 'mist' || Math.abs(o.x - h.x) > (o.w + h.w) / 2, 'they do not overlap in trial ' + l); }
      for (const q of props) { ok(!pits.some(a => q.x + 8 > a[0] && q.x - 8 < a[1]), q.kind + ' beside the pit in trial ' + l); for (const o of props) ok(o === q || Math.abs(o.x - q.x) >= 34, 'room between things'); for (const h of hazards) ok(h.type === 'mist' || Math.abs(h.x - q.x) >= h.w / 2, q.kind + ' stands in no ' + h.type); if (q.kind === 'pillar') ok(!ledges.some(L => q.x > L.x - 10 && q.x < L.x + L.w + 10) && l > 1, 'no pillar through a ledge'); } }
    for (const k of ['mist', 'bile', 'goldtrap', 'vents', 'brazier', 'geyser', 'poison', 'ice']) ok(kinds.has(k), 'somewhere there is ' + k + ': ' + [...kinds]); ok(n > 150, n + ' in all'); field(13); ok(flatSpot(60, 10) >= 180 && flatSpot(LW - 20, 10) <= LW - 130, 'both ends stay free'); pits = [[640, 760]]; ok(Math.abs(flatSpot(700, 10) - 700) >= 70, 'and the edge of a pit'); }

  // ---- 2: the ground that burns ----
  for (const [l, type] of [[23, 'bile'], [73, 'poison']]) {
    field(l); hazards = [{ type, x: 700, w: 36, t: 0 }]; let hp = p.hp; hold(44); ok(p.hp === hp, type + ' gives him a moment'); hold(2); ok(p.hp < hp, 'then it hurts'); hp = p.hp; p.inv = 0; hold(40); ok(p.hp === hp, 'and only now and then');
    field(l); hazards = [{ type, x: 700, w: 36, t: 0 }]; stand(730); hp = p.hp; hold(140); ok(p.hp === hp, 'beside it nothing happens'); field(l); hazards = [{ type, x: 700, w: 36, t: 44 }]; p.y = G - 30; p.vy = -2; hp = p.hp; step(); ok(p.hp === hp, 'nor above it'); }
  for (const [l, type, pk] of [[43, 'vents', 'flame'], [63, 'geyser', 'gore']]) { field(l, 760); hazards = [{ type, x: 700, w: 36, t: 0 }]; ok(hold(260, () => pj.length > 0) === 100, type + ' keeps its time'); const o = pj[0]; ok(o.pk === pk && o.env && o.dl > 20 && o.x === 700, 'and is seen before it strikes'); const hp = p.hp; hold(90); ok(p.hp === hp, 'three steps away he is safe'); field(l, 700); hazards = [{ type, x: 700, w: 36, t: 98 }]; hold(90); ok(p.hp < p.mhp, 'on it he is not'); }

  // ---- 3: mist ----
  { const walk = m => { field(3, 700); if (m) hazards = [{ type: 'mist', x: 760, w: 260, t: 0, v: 0 }]; K[SET.keys.right || DEF_KEYS.right] = 1; const x = p.x; hold(30); delete K[SET.keys.right || DEF_KEYS.right]; return p.x - x; }, free = walk(0), slow = walk(1); ok(slow < free * 0.92 && slow > free * 0.6, 'it holds him back a little: ' + slow.toFixed(1) + ' of ' + free.toFixed(1));
    ok(inMist(760) && !inMist(900), 'and it is known where it lies'); field(3); hazards = [{ type: 'mist', x: 165, w: 200, t: 0, v: -0.2 }]; hold(80); ok(hazards[0].v > 0, 'it turns round at the entrance'); }

  // ---- 4: gold on spikes ----
  { field(33); hazards = [{ type: 'goldtrap', x: 700, w: 34, t: 0, arm: 0, cd: 0 }]; step(); ok(hazards[0].arm > 20, 'it clicks under his foot'); stand(760); const hp = p.hp; ok(hold(40, () => pj.length > 0) >= 20, 'and leaves him time to go'); hold(60); ok(p.hp === hp, 'then the spikes strike nobody'); ok(dr.length + (p.gd > 0 ? 1 : 0) > 0, 'but the coins are there');
    stand(700); hazards[0].arm = 0; hazards[0].cd = 100; hold(60); ok(p.hp === p.mhp && hazards[0].arm === 0, 'after that it rests'); hazards[0].cd = 0; hold(50); ok(p.hp < p.mhp, 'whoever stays is hurt'); field(33, 900); hazards = [{ type: 'goldtrap', x: 700, w: 34, t: 0, arm: 0, cd: 0 }]; const e = foe(700); step(); ok(hazards[0].arm > 0, 'a foe that is thrown on it sets it off as well'); }

  // ---- 5: braziers ----
  { field(53, 760); hazards = [{ type: 'brazier', x: 700, w: 24, t: 0, hp: 1 }]; ok(hold(400, () => pj.length > 0) === BRZ_T, 'it flares every ' + BRZ_T + ' steps'); ok(pj.length === 2 && pj[0].vx * pj[1].vx < 0 && pj.every(o => o.env && o.pk === 'flame'), 'to both sides');
    field(53, 680); hazards = [{ type: 'brazier', x: 700, w: 24, t: 0, hp: 1 }]; const e = foe(745), far = foe(860); hitProps(30); ok(!hazards.some(h => h.type === 'brazier') && hazards.length === 1 && hazards[0].type === 'pyre' && hazards[0].x === 740, 'struck, it topples the way it was hit'); ok(e.hp < 9999 && e.bn > 0 && far.hp === 9999, 'over whoever stands there'); e.bn = 0; en = [e, far]; p.x = 1000; hold(30); ok(e.bn > 0, 'the oil burns him');
    p.x = 740; p.inv = 0; const hp = p.hp; hold(30); ok(p.hp < hp, 'and Dante too, if he walks into it'); p.x = 1000; ok(hold(400, () => !hazards.length) > 100, 'until it has burnt out'); field(53, 740); hazards = [{ type: 'brazier', x: 700, w: 24, t: 0, hp: 1 }]; hitProps(30); ok(hazards[0].type === 'brazier', 'not one behind his back'); }

  // ---- 6: things that break ----
  { field(13, 680); props = [{ kind: 'urn', x: 700, hp: 1 }, { kind: 'chest', x: 706, hp: 2 }, { kind: 'bonepile', x: 640, hp: 1 }]; hitProps(30); ok(props.map(q => q.kind).join() === 'chest,bonepile', 'an urn needs one blow, a chest two, and behind him nothing breaks: ' + props.map(q => q.kind)); ok(dr.some(d => d.g > 0), 'there is something in it'); const n = dr.length; hitProps(30); ok(props.length === 1 && dr.length >= n + 2, 'the chest'); p.y = G - 60; props = [{ kind: 'urn', x: 700, hp: 1 }]; hitProps(30); ok(props.length === 1, 'not from high above'); }
  { field(13, 680); const pr = { kind: 'pillar', x: 700, hp: 3, h: 90, cr: 0 }, e = foe(760), near = foe(690), out = foe(840); props = [pr]; hitProps(30); hitProps(30); ok(pr.cr === 2 && !pr.fall, 'a pillar stands two blows'); hitProps(30); ok(pr.fall && pr.fall.s === 1, 'the third one fells it, away from him'); hold(40); ok(e.hp < 9999 && e.st >= 60 - 20 && near.hp === 9999 && out.hp === 9999, 'it strikes whoever lies in its shadow, and nobody else'); ok(p.hp === p.mhp && pr.gone, 'not Dante, who felled it'); }
  { field(13, 760); const pr = { kind: 'pillar', x: 700, hp: 3, h: 90, cr: 2 }, away = { kind: 'pillar', x: 1000, hp: 3, h: 90, cr: 2 }; props = [pr, away]; quake(690); ok(pr.fall && pr.fall.s === 1 && pr.fall.foe && !away.fall, 'the blow of a giant brings one down on Dante'); p.inv = 0; const hp = p.hp; ok(hold(24, () => p.hp < hp) === -1, 'he sees it coming'); hold(8); ok(p.hp < hp, 'if he stays'); }

  // ---- 7: chains and lamps ----
  { field(13, 700); lamps = [{ x: 700, l: 100, a: 0, v: 0 }]; const L = { x: 660, w: 90, y: G - 60 }; ledges = [L]; quake(700, 2); ok(lamps[0].v !== 0 && L.sv, 'the floor shakes, and they swing'); let far = 0; hold(60, () => { far = Math.max(far, Math.abs(lamps[0].a)); return 0; }); ok(far > 0.005 && far < 1.2, 'not too far: ' + far.toFixed(3)); p.x = 1100; for (let i = 0; i < 900; i++) { gust = 0; stepChains(); } ok(Math.abs(lamps[0].a) < 0.002 && Math.abs(L.sw) < 0.05 && Math.abs(L.dip || 0) < 0.05, 'and come to rest: ' + lamps[0].a);
    const y = lampAt({ x: 700, l: 100, a: 0 }); ok(y[0] === 700 && y[1] === G - 90, 'a lamp hangs straight down'); p.onL = L; p.x = 700; stepChains(); ok(L.dv > 0, 'a ledge gives way a little under his feet'); p.onL = null; }
}`, ctx);
console.log('ok: stage');
