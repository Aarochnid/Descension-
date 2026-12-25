// The map of the nine circles (src/map.js): ninety places that can be told apart, what is written about each, the records Dante takes with him through a
// gate, and every way to choose a trial: with the mouse, a finger, the keys and a controller.
const { vm, ctx } = require('./harness.cjs');
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const fresh = (deep = 47, now = 34) => { mode = 'descent'; diff = 'normal'; sv = deep; cl = now; ngp = 0; load(now, 1, 1); st = 'play'; trans = 0; paused = 0; scene = null; STATS.tb = {}; STATS.cl = {}; STATS.dry = {}; STATS.named = {}; STATS.byBoss = {}; DISC.bosses = {}; fragments = []; SWS.own = []; taleReset(1); mapSel = 0; };
  const F = i => mapFacts(i).map(f => f.join(': ')).join(' | ');

  const fade = () => { for (let i = 0; i < 40 && (trans > 0 || transNext); i++) step(); };   // into the dark and out of it again

  // ---- 1: where the ninety places lie ----
  { let near = 1e9; for (let i = 1; i <= 90; i++) { const [x, y] = mapPos(i); ok(x > 40 && x < MAP_W - 40 && y > 40 && y < MAP_H - 12, 'place ' + i + ' lies on the picture'); for (let j = 1; j < i; j++) { const q = mapPos(j), d = Math.hypot(q[0] - x, q[1] - y); if (d < near) near = d; } }
    ok(near > 25, 'no two of them touch: the nearest are ' + near.toFixed(1) + ' apart');
    for (let c = 0; c < 9; c++) { const D = []; for (let j = 1; j < 10; j++) { const a = MAP_AT[c][j - 1], b = MAP_AT[c][j]; ok(b[0] > a[0], 'from left to right'); D.push(Math.hypot(b[0] - a[0], b[1] - a[1])); } ok(Math.min(...D) > Math.max(...D) * 0.9, 'at equal steps in circle ' + (c + 1) + ': ' + D.map(d => d.toFixed(1))); if (c) ok(MAP_AT[c][5][1] - MAP_AT[c - 1][5][1] > 34, 'each circle below the last'); } }

  // ---- 2: the page ----
  fresh(); { const H = mapHTML(), B = [...H.matchAll(/<button data-m="(\\d+)" class="([^"]*)"[^>]*aria-label="([^"]*)"( disabled)?>([^<]*)</g)]; ok(B.length === 90, 'ninety places: ' + B.length);
    ok(B.every((b, i) => +b[1] === i + 1 && !!b[4] === (i + 1 > 47) && /lock/.test(b[2]) === (i + 1 > 47)), 'open as far as he has been, and no further'); ok(B.every((b, i) => (b[5] === '☠') === ((i + 1) % 5 === 0)), 'the guardians are marked');
    ok(mapSel === 34 && /here/.test(B[33][2]) && /sel/.test(B[33][2]) && B.filter(b => /here/.test(b[2])).length === 1, 'he stands at the trial he is in, and that one is chosen'); ok(/open/.test(B[46][2]) && !/done/.test(B[46][2]) && /done/.test(B[45][2]), 'the last one is not passed yet');
    ok(/passed/.test(B[0][3]) && /not yet reached/.test(B[89][3]), 'a screen reader hears it as well'); ok(/Begin it again/.test(H) && /data-l="34"/.test(H), 'the card belongs to it'); ok(/map/.test(tab.toString()) && prog().includes('id="mapC"'), 'and it is the first page of the menu'); }
  mapSel = 80; mapHTML(); ok(mapSel === 34, 'a place out of reach is never the chosen one');

  // ---- 3: what is written about a trial ----
  fresh(); ok(/No time yet on Normal/.test(F(5)) && /Never unhurt/.test(F(5)) && !/unhurt/.test(F(47)) && /Not yet passed/.test(F(47)), 'nothing known yet: ' + F(5));
  STATS.tb['normal:5'] = 3725; STATS.cl[5] = 1; ok(/time: Best time 1:02/.test(F(5)) && /ok: Passed unhurt/.test(F(5)), 'the best time, and that he was unhurt'); diff = 'hard'; ok(/No time yet on Hard/.test(F(5)), 'every difficulty has its own'); diff = 'normal';
  { const fl = [...Array(46)].map((_, i) => i + 1).find(i => goalKind(i) === 'flood'); ok(fl, 'there is a flood on the way'); ok(/miss: Never with dry feet/.test(F(fl)) && mapMissed(fl), 'wet feet'); STATS.dry[fl] = 1; ok(/ok: Dry feet/.test(F(fl)), 'dry feet'); }
  { const S = SOUL.find(s => s.need && s.lv < 47), i = S.lv; ok(new RegExp('miss: ' + S.short + ' still waits here').test(F(i)) && /miss/.test(mapClass(i)), 'somebody he went past: ' + F(i)); tale.q[S.id] = 1; ok(F(i).includes(S.short + ' is waiting: ' + S.need.w + ' 1/' + S.need.n), 'work half done'); tale.d[S.id] = 1; ok(F(i).includes('ok: ' + S.short + ': helped'), 'helped'); tale.d[S.id] = -1; ok(F(i).includes(S.short + ': robbed'), 'or robbed');
    const L = SOUL.find(s => s.lv > 47); ok(!/waits/.test(F(L.lv)), 'nothing is given away about those who are still to come'); sv = L.lv; ok(/mut: Somebody waits here/.test(F(L.lv)), 'only a hint before he has met them'); sv = 47; }
  ok(/miss: Its relic is still there/.test(F(40)) && /miss: A page of the Book of Life is missing/.test(F(40)), 'what he left behind: ' + F(40)); SWS.own = ['midas']; fragments = [3]; ok(F(40).includes('ok: ' + RELIC.midas.n) && /ok: A page of the Book of Life/.test(F(40)) && !/miss: A page/.test(F(40)), 'and what he took');
  for (const [i, k] of Object.entries(RELIC_AT)) ok(RELIC[k] && i % 10 === 0, 'the relic of trial ' + i); ok(new Set(Object.values(RELIC_AT)).size === RELIC_IDS.length, 'every relic is on the map');
  ok(/^A guardian/.test(mapCard(90).match(/<span>([^<]*)/)[1]) && mapCard(10).includes(BS[0][1]), 'a guardian is named only when he has been met'); DISC.bosses[17] = 1; ok(mapCard(90).includes(BS[8][1]), 'then he is'); STATS.byBoss[1] = 3; ok(/Beaten 3 times/.test(F(10)), 'and how often he fell');
  { const n = NAMED.filter(q => q.c0 === 1); ok(/two with a name not yet met/.test(mapCircle(1)), 'the named ones of a circle'); STATS.named[n[0].n] = 1; ok(mapCircle(1).includes(n[0].n + ' beaten') && /someone with a name/.test(mapCircle(1)), 'one of them is known'); ok(!/name/.test(mapCircle(7)), 'and nothing about circles he has not seen'); }
  sv = 90; ok(!trialDone(90), 'the last trial is not passed by reaching it'); STATS.byBoss[17] = 1; ok(!trialDone(90) && /9 of 10/.test(mapCircle(8)), 'nor because Lucifer fell in another slot'); fragments = [8]; ok(trialDone(90) && /10 of 10/.test(mapCircle(8)), 'but by beating him here'); fragments = []; ngp = 1; ok(trialDone(90), 'or by having begun again after him'); ngp = 0;
  for (let i = 1; i <= 90; i++) for (const f of mapFacts(i)) ok(f.length === 2 && /^(time|ok|miss|mut)$/.test(f[0]) && f[1] && !/undefined|NaN|null/.test(f[1]), 'trial ' + i + ' reads well: ' + f);

  // ---- 4: through the gate ----
  const leave = (l, time, o = {}) => { mode = o.mode || 'descent'; load(l, 1, 1); st = 'play'; trans = 0; scene = null; en = []; portals = []; soulNpc = null; goal = o.goal || null; sw = 1e6; qm = 0; gate = 1; trialT = time - 1; hitless = o.hurt ? 0 : 1; p.hp = p.mhp; p.x = LW - 20; p.y = G; toastQueue.length = 0; let k = 0; while (p.x > LW - 36 && k++ < 3 && lv === l && !trans) step(); trans = 0; transNext = null; scene = null; modalMode = null; };
  fresh(5, 4); leave(4, 2000); ok(STATS.tb['normal:4'] === 2000 && STATS.cl[4] === 1 && !toastQueue.some(t => t.what === 'BEST TIME'), 'the first time counts, quietly: ' + JSON.stringify([STATS.tb, STATS.cl]));
  leave(4, 2600, { hurt: 1 }); ok(STATS.tb['normal:4'] === 2000 && STATS.cl[4] === 1, 'a slower one changes nothing, nor does a wound take the ring away'); leave(4, 1500); ok(STATS.tb['normal:4'] === 1500 && toastQueue.some(t => t.what === 'BEST TIME' && /0:25/.test(t.n) && /Trial 4: 0:08/.test(t.d)), 'a faster one does, and he is told: ' + JSON.stringify(toastQueue));
  leave(6, 1000, { hurt: 1 }); ok(STATS.tb['normal:6'] === 1000 && !STATS.cl[6], 'a wound gives no ring');
  diff = 'easy'; leave(4, 1900); ok(STATS.tb['easy:4'] === 1900 && STATS.tb['normal:4'] === 1500, 'each difficulty for itself'); diff = 'normal';
  { const fl = [...Array(46)].map((_, i) => i + 1).find(i => goalKind(i) === 'flood'); leave(fl, 1000, { goal: { k: 'flood', wet: 1, done: 1 } }); ok(!STATS.dry[fl], 'not with wet feet'); leave(fl, 1000, { goal: { k: 'flood', wet: 0, done: 1 } }); ok(STATS.dry[fl] === 1, 'with dry ones'); }
  { STATS.tb = {}; const was = [mode, daily]; for (const m of ['run', 'bossrush', 'endless']) { mode = m; mapRecord(); } mode = 'descent'; daily = { v: 1 }; mapRecord(); daily = null; ok(Object.keys(STATS.tb).length === 0, 'only the campaign is on the map'); [mode, daily] = was; }
  leave(4, 1400); ok(JSON.parse(sGet('inf_stats')).tb['normal:4'] === 1400, 'and it is written down');

  // ---- 5: choosing ----
  const at = i => ({ dataset: { m: String(i) }, textContent: '', closest(s) { return /data-m|#map/.test(s) ? this : null; }, focus() {} }), click = (b, detail) => MC.onclick({ target: b, detail, clientX: 0, clientY: 0 });
  fresh(); menu(1); ok(mapSel === 34, 'the menu opens where he stands'); mapDown = mapSel; click(at(12), 1); ok(lv === 34 && mapSel === 12 && !M.hidden, 'the first click only shows it'); mapDown = mapSel; click(at(12), 1); fade(); ok(lv === 12 && M.hidden, 'the second one leads there: ' + lv);
  fresh(); menu(1); click(at(22), 0); fade(); ok(lv === 22, 'with the keys or a controller once is enough'); fresh(); menu(1); mapPick(60); ok(mapSel === 34, 'he cannot choose what he has not reached');
  fresh(); menu(1); click({ dataset: { l: '7' }, textContent: '', closest() { return this; } }, 1); fade(); ok(lv === 7, 'the button on the card');
  for (const m of ['run', 'endless', 'daily']) { fresh(); mode = m; menu(1); const b = { dataset: { l: '7' }, textContent: '', closest() { return this; } }; click(b, 1); fade(); ok(lv === 34 && /Leave/.test(b.textContent), 'not out of a ' + m); menu(0); } mode = 'descent';
  { const q = document.getElementById('map'), r = q.getBoundingClientRect; q.getBoundingClientRect = () => ({ left: 100, top: 50, width: MAP_W / 2, height: MAP_H / 2 }); fresh(); const [x, y] = mapPos(23); ok(mapNear({ clientX: 100 + x / 2 + 4, clientY: 50 + y / 2 - 4 }) === 23, 'a finger beside a place means the nearest'); ok(mapNear({ clientX: 102, clientY: 52 }) === 0, 'far away means none'); const z = mapPos(60); ok(mapNear({ clientX: 100 + z[0] / 2, clientY: 50 + z[1] / 2 }) !== 60, 'and never one out of reach'); q.getBoundingClientRect = r; }

  // ---- 6: the arrows ----
  { fresh(); const find = MC.querySelector; let asked = ''; MC.querySelector = s => { asked = s; return { s }; }; const go = (i, dx, dy) => { asked = ''; const b = at(i), q = mapMove(b, dx, dy); return q === b ? 'stay' : q === null ? 'away' : asked; };
    ok(go(10, 1, 0) === '[data-m="11"]' && go(11, -1, 0) === '[data-m="10"]', 'right and left follow the road into the next circle'); ok(go(14, 0, 1) === '[data-m="24"]' && go(24, 0, -1) === '[data-m="14"]', 'down and up change the circle'); ok(go(1, -1, 0) === 'stay' && go(47, 1, 0) === 'stay', 'the road ends at both ends');
    ok(go(4, 0, -1) === 'away', 'above the first circle are the pages of the menu'); ok(/mapCard/.test(go(41, 0, 1)) && /mapCard/.test(go(38, 0, 1)), 'below the last one the button that leads there'); MC.querySelector = find; }

  // ---- 7: the picture ----
  mapPic = null; const cv = document.getElementById('mapC'); fresh(47, 34); for (let i = 0; i < MAP_JOBS.length + 3; i++) mapTick(); ok(mapPic.at === MAP_JOBS.length && MAP_JOBS.length === 12, 'painted once, a part at a time'); for (const s of [1, 3, 10, 11, 80, 81, 90]) { fresh(s, s); mapT = 0; mapTick(); }
  st = 'title'; cl = 3; ok(mapHere() === 3, 'on the title page he stands where he will go on'); st = 'play';
}`, ctx);
console.log('ok: map');
