// ===== What a trial asks of Dante =====
// Half of the ordinary trials are won by killing everyone. The others ask for something else:
//   altar  stand by it until it burns, while the rest of the trial comes to put it out
//   flood  the circle itself rolls in from behind. The gate is open: run
//   hunt   one of them is marked. He runs from band to band, and when he falls the gate opens
// Which trial asks for what is fixed, one letter each for trials 1 2 3 4 6 7 8 9 of a circle (5 and 10 belong to the guardians).
const GOAL_PLAN = ["sshasfsa", "sasfhsas", "ashssfsh", "shsafshs", "fsasshsf", "shsasafs", "asfshssa", "sfshsash", "hsasfshs"];
const GOAL_NAME = { slay: "Leave no one standing", altar: "Hold the altar", flood: "Outrun the flood", hunt: "Hunt the marked one" };
let goal = null;        // null in a guardian's trial and in the Endless Grinding
let goalNext = null;    // what the next trial asks for, if something else than the plan decides (the Daily Descent)
let trialT = 0;         // steps since the trial began

function goalKind(l) {
  const k = (l - 1) % 10 + 1; if (k % 5 === 0) return "slay";
  return { s: "slay", a: "altar", f: "flood", h: "hunt" }[GOAL_PLAN[((l - 1) / 10) | 0][k < 5 ? k - 1 : k - 2]];
}

// Called at the end of load(), when the land, the foes and the hazards are in place.
function goalBegin() {
  const k = goalNext; goalNext = null; goal = null; trialT = 0;
  if (boss || mode === "endless") return;
  const g = goal = { k: k || goalKind(lv), t: 0, done: 0 };
  if (g.k === "altar" && !altarBegin(g)) g.k = "slay";
  if (g.k === "flood") floodBegin(g);
  if (g.k === "hunt" && !huntBegin(g)) g.k = "slay";
}
// May the gate open?
function goalOpen() {
  const clear = !en.length && !portals.length && !qm && !cerPend;
  if (!goal || goal.k === "slay") return clear;
  return goal.done || (clear && goal.k === "hunt");
}
function stepGoal() {
  trialT++;
  const g = goal; if (!g) return;
  g.t++;
  if (g.k === "altar") stepAltar(g); else if (g.k === "flood") stepFlood(g);
}
const goalPace = () => goal && goal.k === "flood" && goal.in ? 0.8 : 1;
function goalWon(line) {
  const g = goal; g.done = 1; STATS.goals = STATS.goals || {}; STATS.goals[g.k] = (STATS.goals[g.k] || 0) + 1;
  if (g.k === "altar" && STATS.goals.altar >= 5) unlockAch("altar_5");
  if (g.k === "hunt" && STATS.goals.hunt >= 5) unlockAch("hunt_5");
  if (line) say(line);
}
// Dante walks out through the gate.
function goalExit() {
  const g = goal; if (!g || g.k !== "flood") return;
  STATS.goals = STATS.goals || {}; STATS.goals.flood = (STATS.goals.flood || 0) + 1;
  if (g.wet) return;
  const c = Math.round((14 + ci * 5) * curseCoinMul()); p.gd += c; p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.1); SFX.coin(); unlockAch("dry_feet");
  fx.push({ x: p.x, y: p.y - 66, vx: 0, vy: -0.6, l: 60, c: "#ffe07a", t: `DRY FEET +${c}` });
}

// ---------- the altar ----------
// Three bowls, one for every third of the time. A bowl once lit stays lit; between them the light sinks while he is away.
const ALTAR_T = 840;
function altarBegin(g) {
  let x = null; const u = R();   // a level place, if possible with no low ledge over it
  for (let i = 0; i < 9; i++) { const q = flatSpot(LW * (0.5 + ((u + i / 9) % 1) * 0.2), 60); if (q == null) continue; if (x == null) x = q; if (!ledges.some(L => L.y > G - 80 && L.x < q + 54 && L.x + L.w > q - 54)) { x = q; break; } }
  if (x == null) return 0;
  Object.assign(g, { x, r: 84, v: 0, c: 0, lit: 0, on: 0, late: [], out: 0, next: 0, all: 0 });
  hazards = hazards.filter(h => h.type === "mist" || Math.abs(h.x - x) > h.w / 2 + 50);
  props = props.filter(q => Math.abs(q.x - x) > 52);
  for (const e of en) if (!e.nm && !e.perch && e.x > x - 90 && e.x < x + 430) { e.dead = 1; g.late.push([e.t, e.vi, e.elite]); }   // those who stood here come back when it is lit
  en = en.filter(e => !e.dead);
  for (; qm > 0; qm--) { const t = npReinf(), r = R(); g.late.push([t || (lv < 3 || r < 0.5 ? "imp" : r < 0.75 ? "brute" : "wraith"), t ? -1 : (R() * 4) | 0, 0]); }
  g.all = g.late.length;
  return 1;
}
function stepAltar(g) {
  const on = !p.pit && p.hp > 0 && Math.abs(p.x - g.x) < g.r && p.y > G - 100;
  g.on = on ? Math.min(1, g.on + 0.07) : Math.max(0, g.on - 0.04);
  if (g.done) return;
  if (!g.lit) {
    if (!on) return;
    g.lit = 1; say("The altar wakes. Hold it until all three bowls burn."); SFX.turn("chime"); flashLight(g.x, G - 40, 150, "gold", 30); sh = Math.max(sh, 4);
  }
  const near = en.filter(e => !e.dead && !e.fell && Math.abs(e.x - g.x) < 460).length + portals.length, foul = en.some(e => e.hot && !e.fell && Math.abs(e.x - g.x) < g.r);
  g.v += (on ? (!near && g.out >= g.all ? 3 : 1) : foul ? -0.7 : -0.2) / ALTAR_T;
  g.v = Math.max(g.c / 3, Math.min(1, g.v));
  // a third of them for every bowl, never too many at once
  if (g.out < Math.ceil(g.all * (g.c + 1) / 3) && --g.next <= 0 && near < 5 + (ci >> 1)) {
    const [ty, vi, el] = g.late[g.out++], s = R() < 0.5 ? 1 : -1;
    portals.push({ x: offPit(Math.max(50, Math.min(LW - 60, g.x + s * (130 + R() * 90))), 18), t: 46, ty, vi, el }); g.next = 46;
  }
  if (g.v < (g.c + 1) / 3 - 1e-6) return;
  g.c++; SFX.verse(g.c * 2); SFX.verse(g.c * 2 + 3); const [bx, by] = BOWLS[g.c - 1]; burst(g.x + bx, G - by - lift(g.x), 14, "#ffd860", "ember"); flashLight(g.x + bx, G - by, 110, "gold", 24);
  if (g.c < 3) return;
  goalWon("All three bowls burn. The gate opens…"); g.w = 0; sh = Math.max(sh, 8); SFX.turn("chime"); flashLight(g.x, G - 50, 320, "gold", 46);
  portals = []; g.out = g.all; p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.15); SFX.heal();
  for (const e of en) if (!e.dead && Math.abs(e.x - g.x) < 330) { e.hp -= e.mh * 0.45; burst(e.x, e.y - e.h / 2, 10, "#ffe07a", "ember"); if (e.hp <= 0) kill(e); else openFoe(e, 80); }
  for (let i = 0; i < 8; i++) dr.push({ x: offPit(g.x + (R() - 0.5) * 110, 10), g: 2 + ci });
}

// ---------- the flood ----------
// What comes depends on the circle. Its surface is level, so hills stand out of it; it slowly rises, and the low ledges go under.
const FLOOD = [
  { say: "The sighs of the lost roll in like a tide. Run!",     c: ["#2c3842", "#5d6f78", "#a9babf", "#e8f2f2"], a: 0.74, pal: "soul", k: "wisp", soft: 1 },
  { say: "The black gale has broken loose. Run!",               c: ["#1c0a20", "#4c1c44", "#a0507e", "#ffc4de"], a: 0.76, pal: "blood", k: "wisp", soft: 1 },
  { say: "The mire is rising behind you. Run!",                 c: ["#0e0f05", "#2b2b10", "#84842f", "#e4e492"], a: 0.92, pal: "venom", k: "goo" },
  { say: "The furnace has burst. Molten gold! Run!",            c: ["#7a3408", "#c87410", "#ffbe38", "#fff4b8"], a: 0.94, pal: "gold", k: "spark" },
  { say: "The Styx has left its bed. Run!",                     c: ["#0b1010", "#212c28", "#4a5c4c", "#a0b494"], a: 0.92, pal: "venom", k: "goo" },
  { say: "The fire of the tombs runs along the ground. Run!",   c: ["#6a1406", "#c23c0c", "#ff9428", "#ffeaa0"], a: 0.86, pal: "fire", k: "ember" },
  { say: "Phlegethon is over its banks. Boiling blood! Run!",   c: ["#2a0408", "#6a0c14", "#b41c26", "#ff7a6a"], a: 0.92, pal: "blood", k: "goo" },
  { say: "The pitch is boiling over. Run!",                     c: ["#050708", "#14191b", "#2e3739", "#8a9c98"], a: 0.95, pal: "fire", k: "goo" },
  { say: "Cocytus wakes, and the ice comes after you. Run!",    c: ["#0c2a42", "#2a6a92", "#8accea", "#f4fcff"], a: 0.86, pal: "ice", k: "ice" },
];
const FLOOD_WAIT = 150;
function floodBegin(g) {
  Object.assign(g, { x: -190, h: 24, v: 1.4 + ci * 0.045 + (diff === "easy" ? -0.15 : diff === "extreme" ? 0.15 : 0), in: 0, wet: 0, done: 1 });
  // fewer stand in the way, nobody else arrives, and there are coins for whoever dares to stop for them
  en.forEach((e, i) => { if (!e.nm && !e.perch && i % 3 === 2) e.dead = 1; }); en = en.filter(e => !e.dead); qm = 0; bandN = en.length;
  for (let x = 260; x < LW - 160; x += 78 + R() * 60) { const L = ledges.find(L => x > L.x + 8 && x < L.x + L.w - 8), up = L && R() < 0.6 ? G - L.y : 0; if (!pitAt(x)) dr.push({ x, g: 1 + ci, up }); }
}
const floodWave = (g, x) => { const d = g.x - x; return d <= 0 ? 0 : g.h * Math.min(1, d / 24) + 13 * Math.exp(-((d - 20) * (d - 20)) / 300); };   // how high its surface stands above the floor
const floodDeep = (g, x, y) => floodWave(g, x) - lift(x) - (G - y);                                                                              // how deep something with its feet at y stands in it
function stepFlood(g) {
  if (g.t === 1) { g.said = 0; SFX.turn("flood"); }
  if (g.t < FLOOD_WAIT) { if (g.t === 24) say(FLOOD[ci].say); if (g.t % 30 === 0) sh = Math.max(sh, 3); return; }
  const gap = p.x - g.x;
  g.x = Math.min(LW + 150, g.x + g.v * (gap > 330 ? Math.min(2.4, 1 + (gap - 330) / 150) : gap < 80 ? 0.8 : 1)); g.h = Math.min(62, g.h + 0.02);
  if (gap < 260 && gap > 0 && g.t % 24 === 0) sh = Math.max(sh, 2);
  const d = p.pit ? 0 : floodDeep(g, p.x, p.y); g.in = d > 8 ? 1 : 0;
  if (g.in && p.inv <= 0 && p.hp > 0) {
    g.wet = 1; hurt((4 + ci * 0.9) * (DIFFS[diff]?.dmgIn || 1), 1, { np: 1, kb: 1.1, inv: 40 });
    if (ci === 8) p.chill = Math.max(p.chill || 0, 50); burst(p.x, p.y - 12, 8, FLOOD[ci].c[2], FLOOD[ci].k);
  }
  for (const e of en) if (!e.fell && !e.perch && floodDeep(g, e.x, e.y) > 14) { if ((e.soak = (e.soak || 0) + 1) > 34) { e.dead = 1; e.cause = "wisp"; fallBody(e); burst(e.x, e.y - 12, 14, FLOOD[ci].c[2], FLOOD[ci].k); } }   // it takes its own, with all they carried
  for (const q of props) if (!q.gone && g.x > q.x + 6 && q.kind !== "pillar") { q.hp = 0; q.gone = 1; burst(q.x, G - 10, 8, PROP_C[q.kind] || "#8a7a6a", "chip"); }
  props = props.filter(q => !q.gone);
  if (g.t % 3 === 0 && g.x > cam - 20 && g.x < cam + W + 20) burst(g.x + R() * 10, G - lift(g.x) - R() * g.h, 2, FLOOD[ci].c[R() < 0.5 ? 2 : 3], FLOOD[ci].k);
}

// ---------- the hunt ----------
const QUARRY = [
  { n: "He Who Refused", e: "the shade who would not choose",  t: "wraith", v: 0, c: "#d8e4f0" },
  { n: "Semiramis",      e: "who made desire the law",         t: "succubus", v: 0, c: "#ff9ac8" },
  { n: "The Whelp",      e: "born of Cerberus",                t: "hound", v: 0, c: "#ffb060" },
  { n: "The Cardinal",   e: "who kept the tithe",              t: "golden", v: 0, c: "#ffe07a" },
  { n: "The Sullen One", e: "who wept in the sweet air",       t: "wrath", v: 0, c: "#c0d0a0" },
  { n: "Stheno",         e: "who turned men to stone",         t: "gorgon", v: 0, c: "#a8f080" },
  { n: "Pholus",         e: "the one so full of rage",         t: "centaur", v: 0, c: "#ffb080" },
  { n: "Vanni Fucci",    e: "the thief of the sacristy",       t: "imp", v: 2, c: "#ff8a5a" },
  { n: "Bocca",          e: "who betrayed his own banner",     t: "wraith", v: 1, c: "#a8e0ff" },
];
function huntBegin(g) {
  const q = QUARRY[ci], e = sp(q.t, offPit(LW * (0.24 + R() * 0.06), 24), q.v, 1);
  e.qry = q; e.hp = e.mh = e.mh * 2.2; e.mpoise = e.poise = e.mpoise * 1.6; e.big = 1.18; e.part = partOf(e); e.home = e.x; e.ran = 0; e.hot = 0;
  const near = en.find(o => o !== e && o.band && Math.abs(o.x - e.x) < 260); e.band = near ? near.band : 91;
  g.e = e; g.n = q.n; qm = Math.min(qm, 2); bandN = en.length;
  return 1;
}
// He runs twice, each time to the next of his friends. Returns 1 while he does nothing else.
function stepQuarry(e) {
  if (e.hot && !e.met) { e.met = 1; say(`${e.qry.n}, ${e.qry.e}`); SFX.roar(); }
  if (!e.flee && e.ran < 2 && e.hp < e.mh * (2 - e.ran) / 3 && !e.leap && e.y >= G) {
    const want = LW * [0.56, 0.85][e.ran++], room = LW - 80 - p.x;
    e.to = offPit(room < 260 ? Math.max(60, p.x - 520) : Math.min(LW - 80, Math.max(want, p.x + 420)), 20);
    e.flee = 1; e.wu = 0; e.ak = 0; e.mk = null; e.chg = 0; e.tok = 0; e.hot = 1; if (e.nx) npInterrupt(e);
    burst(e.x, e.y - e.h / 2, 16, e.qry.c, "wisp"); say(`${e.qry.n} runs!`); SFX.roll();
  }
  if (!e.flee) return 0;
  const s = Math.sign(e.to - e.x) || 1, q = pitAt(e.x + s * 16);
  e.flee++; e.f = s; e.tok = 0; e.brk = 1; e.m = "walk"; e.ps = "walk"; e.wf = (e.wf || 0) + 0.3; e.cd = Math.max(e.cd, 24);
  if (q && !pitProof(e)) { foeLeap(e, s > 0 ? q[1] + 20 : q[0] - 20, 30); return 1; }
  e.x += s * Math.min(Math.abs(e.to - e.x), e.flee < 70 ? 3.6 : 2.9);
  if (e.flee % 5 === 0) burst(e.x - s * 8, G - 3, 1, WC[ci].dust, "dust");
  if (Math.abs(e.to - e.x) < 3 || e.flee > 1100) { e.flee = 0; e.f = -s; e.home = e.x; for (const o of en) if (o !== e && !o.hot && Math.abs(o.x - e.x) < 280) { o.hot = 1; o.alert = 30; } }
  return 1;
}
function quarryDown(e) {
  if (!goal || goal.e !== e || goal.done) return;
  goalWon(`${e.qry.n} is struck from the roll. The gate opens…`); SFX.ach();
  for (const o of en) if (!o.dead && !o.boss && o.hot && Math.abs(o.x - e.x) < 420) openFoe(o, 70);
  for (let i = 0; i < 9; i++) dr.push({ x: e.x + (R() - 0.5) * 60, g: 3 + ci * 2 });
  dr.push({ x: e.x + 12, it: FLASK_IDS[(R() * FLASK_IDS.length) | 0] }); p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.12);
}

// ---------- drawing ----------
const BOWLS = [[-39, 47], [39, 47], [0, 45]];   // left, right, middle: how far from the altar, how high
const altarPic = () => wCache("altar" + ci, 120, 76, c => {
  const [top, face, body, dark] = WC[ci].led, r = wRng(ci * 9 + 2); c.translate(60, 70);
  c.fillStyle = dark; c.fillRect(-50, -5, 100, 8); c.fillStyle = body; c.fillRect(-49, -5, 98, 5); c.fillStyle = top; c.fillRect(-50, -6, 100, 1.6);
  c.fillStyle = dark; c.fillRect(-32, -11, 64, 6); c.fillStyle = face; c.fillRect(-32, -11, 64, 3); c.fillStyle = top; c.fillRect(-33, -12, 66, 1.4);
  for (const s of [-1, 1]) { wPoly(c, dark, [s * 39 - 4, -5, s * 39 - 2.6, -36, s * 39 + 2.6, -36, s * 39 + 4, -5]); wPoly(c, face, [s * 39 - 4, -5, s * 39 - 2.6, -36, s * 39 - 0.8, -36, s * 39 - 1, -5]); wPoly(c, "#2a1a12", [s * 39 - 8, -46, s * 39 + 8, -46, s * 39 + 4, -36, s * 39 - 4, -36]); c.fillStyle = "#c9a227"; c.fillRect(s * 39 - 8.6, -47, 17.2, 2); }
  wPoly(c, dark, [-22, -11, -20, -36, 20, -36, 22, -11]); wPoly(c, body, [-20.6, -11, -18.8, -36, 18.8, -36, 20.6, -11]); wPoly(c, face, [-20.6, -11, -18.8, -36, -14, -36, -15.4, -11]);
  c.fillStyle = dark; c.fillRect(-26, -40, 52, 5); c.fillStyle = face; c.fillRect(-26, -41, 52, 3); c.fillStyle = top; c.fillRect(-26.6, -42, 53.2, 1.6);
  wPoly(c, "#2a1a12", [-8, -47, 8, -47, 4, -41, -4, -41]); c.fillStyle = "#c9a227"; c.fillRect(-8.6, -48, 17.2, 2);
  for (let i = 0; i < 9; i++) wLine(c, dark, 0.6, [-18 + r() * 36, -34 + r() * 20, -16 + r() * 34, -30 + r() * 18]);
  // the sign of the circle, cut into the front
  c.strokeStyle = c.fillStyle = top; c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath();
  if (ci === 0) { c.moveTo(0, -30); c.lineTo(0, -16); c.moveTo(-4, -26); c.lineTo(4, -26); }                                                          // a cross nobody brought here
  else if (ci === 1) { c.moveTo(0, -16); c.bezierCurveTo(-9, -23, -6, -31, 0, -26); c.bezierCurveTo(6, -31, 9, -23, 0, -16); }                          // a heart
  else if (ci === 2) { c.moveTo(-6, -30); c.quadraticCurveTo(0, -18, 6, -30); c.moveTo(0, -24); c.lineTo(0, -17); c.moveTo(-4, -16); c.lineTo(4, -16); } // a cup
  else if (ci === 3) { c.arc(0, -23, 6, 0, 7); c.moveTo(0, -26); c.lineTo(0, -20); }                                                                   // a coin
  else if (ci === 4) { c.moveTo(-6, -17); c.lineTo(5, -30); c.moveTo(-6, -23); c.lineTo(0, -17); }                                                     // a broken sword
  else if (ci === 5) { c.moveTo(0, -18); c.quadraticCurveTo(-5, -21, -8, -18); c.lineTo(-8, -28); c.quadraticCurveTo(-5, -31, 0, -28); c.quadraticCurveTo(5, -31, 8, -28); c.lineTo(8, -18); c.quadraticCurveTo(5, -21, 0, -18); c.lineTo(0, -28); }   // a book
  else if (ci === 6) { c.moveTo(-7, -17); c.lineTo(7, -30); c.moveTo(2, -30); c.lineTo(7, -30); c.lineTo(7, -25); }                                    // an arrow
  else if (ci === 7) { c.ellipse(0, -23, 6, 7, 0, 0, 7); c.moveTo(-3, -25); c.lineTo(-1.4, -25); c.moveTo(1.4, -25); c.lineTo(3, -25); c.moveTo(-3, -20); c.lineTo(3, -20); }   // a mask
  else for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * 7, -23 + Math.sin(a) * 7); c.lineTo(-Math.cos(a) * 7, -23 - Math.sin(a) * 7); }          // a star of ice
  c.stroke(); c.lineCap = "butt";
});
const beamPic = () => wCache("beam", 32, 4, c => { const g = c.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, "#ffd86000"); g.addColorStop(0.5, "#fff2c0"); g.addColorStop(1, "#ffd86000"); c.fillStyle = g; c.fillRect(0, 0, 32, 4); }, 1);
function drawAltar() {
  const g = goal; if (!g || g.k !== "altar" || Math.abs(g.x - cam - W / 2) > W / 2 + 130) return;
  onLand(g.x, () => {
    X.save();
    const u = 0.5 + 0.5 * Math.sin(tm / 16);
    if (!g.done) {   // the ring he has to stand in, and how much of it is won
      X.lineWidth = 1.4; X.strokeStyle = "#ffe08a"; X.globalAlpha = 0.28 + 0.4 * g.on + (g.lit ? 0 : 0.22 * u); X.beginPath(); X.ellipse(g.x, G + 3, g.r, 9, 0, 0, 7); X.stroke();
      if (g.v > 0) { X.lineWidth = 3; X.strokeStyle = "#ffd040"; X.globalAlpha = 0.9; X.beginPath(); X.ellipse(g.x, G + 3, g.r, 9, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.v); X.stroke(); }
      if (g.on > 0) { X.globalCompositeOperation = "lighter"; X.globalAlpha = g.on * 0.14; X.fillStyle = "#ffc850"; X.beginPath(); X.ellipse(g.x, G + 3, g.r, 9, 0, 0, 7); X.fill(); }
    }
    const b = g.done ? Math.max(0.35, 1 - (g.w = (g.w || 0) + drawTicks) / 160) : g.on * (0.22 + 0.3 * g.v);
    if (b > 0) { X.globalCompositeOperation = "lighter"; X.globalAlpha = b; const w = 26 + 40 * g.v + 3 * u; X.drawImage(beamPic(), g.x - w / 2, -WTOP - 60, w, G + WTOP + 20); }
    X.restore();
    X.drawImage(altarPic(), g.x - 60, G - 70, 120, 76);
    BOWLS.forEach(([x, y], i) => { const part = Math.max(0, Math.min(1, g.v * 3 - i)); if (i < g.c || part > 0) { flame(g.x + x, G - y, i < g.c ? 25 : 6 + 12 * part, "gold", i * 4); glow(g.x + x, G - y - 8, i < g.c ? 34 : 16, "#ffb040", 0.6); } });
    if (!g.lit) { X.globalAlpha = 0.6 + 0.4 * u; X.fillStyle = "#ffe07a"; const y = G - 66 - u * 3; X.beginPath(); X.moveTo(g.x - 5, y - 6); X.lineTo(g.x + 5, y - 6); X.lineTo(g.x, y); X.fill(); X.globalAlpha = 1; }
  });
}
const FA = [], FB = [];
function drawFlood() {   // in front of everyone, so that it closes over whoever it catches
  const g = goal; if (!g || g.k !== "flood" || g.t < FLOOD_WAIT || g.x < cam - 20) return;
  const Q = FLOOD[ci], a = Math.floor((cam - 10) / 8) * 8, end = Math.min(cam + W + 10, g.x); let n0 = 0;
  for (let x = a; x < end; x += 8) { const bot = pitAt(x) ? H + 30 : G - lift(x) + 3; FA[n0] = [x, Math.min(bot, G - floodWave(g, x) + Math.sin(x / 17 - tm / 9) * 1.5 + Math.sin(x / 41 + tm / 14) * 1.6)]; FB[n0++] = bot; }
  if (n0 < 2) return;
  const f = g.x, q = Math.min(1, (g.x + 190) / 60), top = Math.min(G - lift(f), G - g.h * 0.55), foot = pitAt(f) ? H + 30 : G - lift(f) + 3, curl = 9 * q;
  const shape = (dy, k) => {   // the body of it, or a band along its surface
    X.beginPath(); X.moveTo(FA[0][0], FA[0][1] + dy); for (let i = 1; i < n0; i++) X.lineTo(FA[i][0], Math.min(FB[i], FA[i][1] + dy));
    if (end === f) { X.quadraticCurveTo(f + curl * 1.6, top - 3 + dy, f + curl, top + 12 + dy); X.quadraticCurveTo(f + 1, foot - 12, f + curl * 1.3, foot); }
    if (k) { for (let i = n0 - 1; i >= 0; i--) X.lineTo(FA[i][0], Math.min(FB[i], FA[i][1] + dy + k)); } else for (let i = n0 - 1; i >= 0; i--) X.lineTo(FA[i][0], FB[i]);
    X.closePath(); X.fill();
  };
  X.save();
  X.globalAlpha = Q.a * 0.76; X.fillStyle = Q.c[1]; shape(0, 0);   // never so thick that Dante is lost in it
  X.globalAlpha = Q.a * 0.5; X.fillStyle = Q.c[0]; shape(12, 0);
  X.globalAlpha = 0.9; X.fillStyle = Q.c[2]; shape(0, 4.4);
  X.globalAlpha = 1; X.strokeStyle = Q.c[3]; X.lineWidth = 1.3; X.beginPath(); X.moveTo(FA[0][0], FA[0][1]); for (let i = 1; i < n0; i++) { if (FA[i][1] < FB[i] - 0.5) X.lineTo(FA[i][0], FA[i][1]); else X.moveTo(FA[i][0], FA[i][1]); } X.stroke();
  // what rides on it: foam, or for the sighs and the gale whole banks of cloud with faces in them
  const cv = puff(Q.c[3]), cw = puff(Q.c[2]);
  for (let i = 0; i < 9; i++) { const u = (tm * 0.7 + i * 23) % 70, x = f + 12 - u * (Q.soft ? 1.5 : 0.8), y = G - floodWave(g, Math.min(f - 2, x)) + Math.sin(i * 4 + tm / 11) * 5 - lift(f) * 0.2, s = (Q.soft ? 34 : 13) * (0.7 + ((i * 7) % 5) / 9); X.globalAlpha = (Q.soft ? 0.5 : 0.75) * (1 - u / 80); X.drawImage(i % 2 ? cv : cw, x - s / 2, y - s / 2, s, s * 0.8); }
  if (Q.soft) for (let i = 0; i < 4; i++) { const x = f - 26 - i * 58 + Math.sin(tm / 30 + i) * 8, y = G - floodWave(g, x) * 0.55; if (x < cam - 20) break; X.globalAlpha = 0.5; wShade(X, x, y + 14, 40, i % 2 ? "drift" : "reach", Q.c[3], 1); }
  if (ci === 8) for (let i = 0; i < 6; i++) { const x = f - 6 - i * 13; X.globalAlpha = 0.95; wPoly(X, i % 2 ? Q.c[3] : Q.c[2], [x - 7, G - floodWave(g, x) + 6, x + 3 + i % 3 * 2, G - floodWave(g, x) - 12 - (i * 5) % 9, x + 7, G - floodWave(g, x) + 6]); }
  if (ci === 5) for (let i = 0; i < 14; i++) { const x = f - 4 - i * 21 - (i * 7) % 9; if (x < cam - 12) break; const w = floodWave(g, x); if (w - lift(x) > 4) flame(x, G - w + 9, 24 + 9 * Math.sin(i * 2.1 + tm / 13), "fire", i * 3); }
  X.restore();
  if (Q.pal === "gold" || Q.pal === "fire") glow(f, G - 20, 70, Q.c[2], 0.5);
}
function goalLights() {
  const g = goal; if (!g) return;
  if (g.k === "altar") { if (g.c || g.on > 0) light(g.x, G - 40, 90 + 26 * g.c, "gold", 0.4 + 0.18 * g.c); }
  else if (g.k === "flood" && g.t >= FLOOD_WAIT && FLOOD[ci].pal !== "venom") { light(g.x - 10, G - 24, 130, FLOOD[ci].pal, 0.7); for (let x = g.x - 170; x > cam - 40; x -= 170) light(x, G - 24, 110, FLOOD[ci].pal, 0.45); }
}
function drawQuarryMark(e, y) {   // a brand that burns above his head, so that he is never lost among the others
  const u = Math.sin(tm / 9), t = y - 13 + u * 1.4; glow(e.x, t, 15, "#ff5030", 0.6 + 0.2 * u);
  X.save(); X.translate(e.x, t); X.strokeStyle = "#2a0606"; X.lineWidth = 3.4; const s = () => { X.beginPath(); X.moveTo(0, -6); X.lineTo(5, 0); X.lineTo(0, 6); X.lineTo(-5, 0); X.closePath(); X.moveTo(0, -3); X.lineTo(0, 3); X.stroke(); }; s(); X.strokeStyle = "#ff8a5a"; X.lineWidth = 1.6; s(); X.restore();
}
// The line on the right that says what is left to do. Returns 1 when it has said it.
function drawGoalHud() {
  const g = goal; if (!g || g.k === "slay" || gate) return 0;
  X.textAlign = "right"; X.fillStyle = "#ffe07a"; X.font = FONT(8.5);
  if (g.k === "altar") {
    X.fillText(g.lit ? `Altar ${Math.floor(g.v * 100)}%` : "Hold the altar", W - hudRX, 47);
    if (Math.abs(g.x - cam - W / 2) > W / 2 + 10) edgeArrow(g.x > cam ? 1 : -1, "#ffe07a", "Altar");
    return 1;
  }
  X.fillText(`Hunt: ${g.n}`, W - hudRX, 47);
  if (g.e && !g.e.dead && Math.abs(g.e.x - cam - W / 2) > W / 2 + 6) edgeArrow(g.e.x > cam ? 1 : -1, "#ff8a5a", "Marked");
  return 1;
}
