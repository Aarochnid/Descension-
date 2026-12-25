// ===== Lessons in the first circle =====
// Nobody reads a page of instructions. The first time a blow is about to land, the world stops just before it, and the game names the one button that
// helps. The second time it only slows down, and a closing ring shows the moment. The third time there is a small sign above the foe, and after that
// Dante is on his own. Whoever parries or rolls without being told skips ahead. His first drink from a flask is taught in the same way, and small signs
// name the buttons for walking, striking and jumping. STATS.learnt counts what he has done: { parry, roll, heal, walk, atk, jump }.
const TEACH = {   // t: what it is called · stop, slow: what is said when the world stands still, and when it only slows down
  parry: { t: "Parry", stop: ["Press it now, and the blow glances off.", "Tap the glowing shield, and the blow glances off."] },
  roll: { t: "Roll", stop: ["Press it now. Nothing can touch Dante while he rolls.", "Tap the glowing runner. Nothing can touch Dante while he rolls."] },
  heal: { t: "Drink", stop: ["Dante is hurt. A flask gives back health.", "Dante is hurt. Tap the glowing cross to drink."], gift: "Dante is hurt, and there is a flask in his coat." }
};
const TEACH_RING = ["Wait until the ring has closed, then press.", "Wait until the ring has closed, then tap."];
const T_STOP = 3, T_SLOW = 18, T_NOW = 8, T_TRIES = 4;   // steps before the blow: where the world stops, where it slows down, from where on a press counts · how often one lesson is tried
let lesson = null;                          // the one that is going on: { k, how: 2 stopped, 1 slow, e or o: whose blow, t, go: he has pressed it, early }
let teachGap = 0, teachTry = {}, teachP = -1, teachA = 0, teachE = null, teachF = 0;   // teachA: how dark it is around the two of them

function learnt() {   // whoever has played before does not need any of it
  if (!STATS.learnt || typeof STATS.learnt !== "object") STATS.learnt = STATS.kills >= 40 || STATS.parries >= 5 ? { parry: 3, roll: 3, heal: 1, walk: 1, atk: 1, jump: 1 } : {};
  return STATS.learnt;
}
function learn(k) { const Q = learnt(); Q[k] = (Q[k] | 0) + 1; teachTry[k] = 0; saveMeta(); }
const teachOn = () => !!SET.teach && mode === "descent" && ci === 0 && st === "play";
function teachReset() { teachEnd(0); teachGap = 0; teachP = STATS.parries; teachE = null; teachA = 0; }
function teachEnd(gap) { if (lesson) { lesson = null; teachGap = gap; } try { if (document.body.dataset.teach) document.body.dataset.teach = ""; } catch (e) {} }

function nextBlow() {   // what will strike him if he stays where he is, and in how many steps
  let b = null;
  for (const e of en) {
    if (e.dead || e.boss || !(e.wu > 0) || e.shoot || e.st > 0 || e.stagger > 0 || e.gld > 0) continue;
    if (Math.abs(p.x - e.x) < e.r * (e.wd || 1) + e.w / 2 && Math.abs(p.y - e.y) < 42 && (!b || e.wu < b.t)) b = { e, t: e.wu };
  }
  for (const o of pj) {
    if (o.ref || o.harmless || o.col || o.gv || o.np || o.dl > 0 || !o.vx || (p.x - o.x) * o.vx <= 0) continue;
    const t = Math.max(1, Math.ceil((Math.abs(p.x - o.x) - o.rw - 4) / Math.abs(o.vx))), y = o.y + (o.vy || 0) * t;
    if (t <= T_SLOW + 6 && y > p.y - 52 && y < p.y + 4 && (!b || t < b.t)) b = { o, t };
  }
  return b;
}
const teachFree = () => ((p.y >= G && !pitAt(p.x)) || !!p.onL) && !(p.hs > 0 || p.roll > 0 || p.grab || p.fin || p.dcut > 0 || p.plunge || p.parry > 0 || p.inv > 3 || p.hp <= 0 || trans > 0);

function teachBegin(k, how, b) {
  lesson = { k, how, e: b && b.e, o: b && b.o, t: 0, go: 0, early: 0 }; teachE = lesson.e || null; teachF = 0; ban = 0; mt = 0;
  const x = b ? (b.e || b.o).x : null; if (x != null && x !== p.x) p.f = Math.sign(x - p.x);
  if (how === 2) { p.vx = 0; SFX.ready(); }
  try { document.body.dataset.teach = k; } catch (e) {}   // the button on the screen glows (styles.css)
}
// Whoever strikes first might never see the first two lessons. So long as one of them is still to come, a foe that has seen him comes running and strikes.
function teachRush() {
  let q = en.find(e => e.rush); if (q) { const d = Math.abs(p.x - q.x); if (!(q.wu > 0) || q.st > 0 || q.stagger > 0) { q.rush = 0; return; } if (q.wu > T_STOP && d > 20) q.x += Math.sign(p.x - q.x) * Math.min(3.4, d - 20); return; }
  for (const e of en) { const d = Math.abs(p.x - e.x); if (!e.hot || e.boss || e.dead || e.nx || e.nm || e.shoot || e.part === "r" || e.perch || e.hv || e.fell || e.lie > 0 || e.leap || e.st > 0 || e.y < G || p.y < G || foeBusy(e) || d < 26 || d > 84 || pitBetween(e.x, p.x) || pitAt(e.x)) continue; if (!q || d < Math.abs(p.x - q.x)) q = e; }
  if (q) { q.rush = 1; q.wu = 14; q.tok = 60; q.did = 0; q.brk = 0; q.f = Math.sign(p.x - q.x); }
}
// From step(), before anything moves. Returns 1 if the world stands still in this step.
function teachStep() {
  if (!teachOn()) { if (lesson) teachEnd(0); return 0; }
  const Q = learnt(); teachWatch(Q);
  if (lesson) return teachHold(lesson);
  if (teachGap > 0) { teachGap--; return 0; }
  if (!teachFree()) return 0;
  const b = boss ? null : nextBlow();
  if (!b && !(Q.heal > 0) && !boss && p.hp < p.mhp * 0.6 && !en.some(e => e.wu > 0)) {   // his first drink. The flask is given once and never again
    const has = invCount("f_heal1") + invCount("f_heal2"), gift = !has && !STATS.gift;
    if (has || (gift && invAdd("f_heal1", 1))) { if (gift) { STATS.gift = 1; saveMeta(); } teachBegin("heal", 2); lesson.gift = gift ? 1 : 0; return 1; }
  }
  if (!b) { if (!boss && (!(Q.parry > 0) || !(Q.roll > 0))) teachRush(); return 0; }
  const k = (Q.parry | 0) <= (Q.roll | 0) || pitBetween(p.x, p.x + Math.sign((b.e || b.o).x - p.x || p.f) * 100) ? "parry" : "roll", s = Q[k] | 0;
  if (b.e && b.e.rush && b.t > T_STOP) teachRush();
  if (s === 0 && b.t <= T_STOP) { teachBegin(k, 2, b); return 1; }
  if (s === 1 && b.t <= T_SLOW && b.t > T_NOW + 3) { teachBegin(k, 1, b); return 1; }
  return 0;
}
function teachHold(L) {
  const act = L.k; L.t++;
  if (!L.go && (act !== "heal")) p.pcd = p.dc = 0;   // whatever he pressed a moment ago, this time the button works
  if (L.how === 2 && !L.go) {
    const on = prAct(act); for (const c in P) if (!on || !actCodes(act).includes(c)) delete P[c];   // nothing else is heard
    if (!on) return 1;
    L.go = 1; try { document.body.dataset.teach = ""; } catch (e) {}
    if (act === "heal") { learn("heal"); teachEnd(60); }
    return 0;
  }
  const alive = L.e ? en.includes(L.e) && !L.e.dead : pj.includes(L.o) && !L.o.ref, left = !alive ? 0 : L.e ? L.e.wu : (nextBlow() || { t: 0 }).t;
  if (left <= 0 || p.hs > 0) {   // it is over. If he had to do it and it came to nothing, the lesson comes again, but not for ever
    if (act === "roll" && L.go && !(p.hs > 0)) learn("roll"); else if (L.go || p.hs > 0) { teachTry[act] = (teachTry[act] | 0) + 1; if (teachTry[act] >= T_TRIES) learn(act); }
    teachEnd(p.hs > 0 ? 70 : 130); return 0;
  }
  if (L.go) return 0;
  if (prAct(act)) { if (left <= T_NOW) L.go = 1; else { L.early = 40; for (const c of actCodes(act)) delete P[c]; } }   // too early: nothing is lost
  if (L.go) { try { document.body.dataset.teach = ""; } catch (e) {} return 0; }
  return L.t % 4 ? 1 : 0;
}
function teachWatch(Q) {   // what he does by himself counts as well
  if (STATS.parries > teachP) {
    if (teachP >= 0 && (Q.parry | 0) < 9) { const first = !(Q.parry > 0), told = lesson && lesson.k === "parry"; learn("parry"); if (told) teachEnd(150); if (first && p.ctr > 0) say("In the last instant, a parry slows time and leaves the foe open."); }
    teachP = STATS.parries;
  } else teachP = STATS.parries;
  if (p.roll > 0 && !lesson && (Q.roll | 0) < 3) { const b = nextBlow(); if (b && b.t <= 1) learn("roll"); }
  if (!Q.walk && Math.abs(p.x - 40) > 60) learn("walk");
  if (!Q.atk && p.atk > 0 && en.some(e => Math.abs(e.x - p.x) < 90)) learn("atk");
  if (!Q.jump && p.vy < -6 && pits.some(q => q[1] > p.x - 40 && q[0] < p.x + 90)) learn("jump");
}

// ---------- what is seen of it ----------
const lessonOn = () => !!lesson && !lesson.go;
const lessonFoe = () => teachA > 0.01 && teachE && en.includes(teachE) ? teachE : null;
function teachVeil() {   // everybody else falls into the dark
  X.save(); X.globalAlpha = teachA; X.fillStyle = "#070104"; X.fillRect(cam - 40, G - H - 160, W + 80, H + 260); X.restore();
}
function teachShade() {   // before the figures are drawn: how dark it is by now
  const to = lesson && !lesson.go ? lesson.how === 2 ? 0.62 : 0.36 : 0, v = 0.07 * drawTicks; teachA += Math.max(-v, Math.min(v, to - teachA)); if (teachA < 0.01 && !lesson) teachE = null;
}
function drawTeachWorld() {   // the ring that closes on Dante, and the small signs
  const L = lesson, y0 = p.y - lift(p.x);
  if (L && !L.go && L.k !== "heal") {
    const left = L.e ? L.e.wu : (nextBlow() || { t: 0 }).t, x = p.x + p.f * 7, y = y0 - 26, now = left <= T_NOW, r = 21 + Math.max(0, left - T_NOW) * 4.4, u = 0.5 + 0.5 * Math.sin(tm / 5);
    X.save(); X.lineWidth = 1; X.strokeStyle = "#ffe9b0"; X.globalAlpha = 0.5; X.beginPath(); X.arc(x, y, 21, 0, 7); X.stroke();
    X.globalAlpha = 1; X.strokeStyle = now ? "#fff4c8" : "#e0a040"; X.lineWidth = now ? 2.4 + u : 1.8; X.beginPath(); X.arc(x, y, now ? 21 + u * 1.6 : r, 0, 7); X.stroke(); X.restore(); if (now) glow(x, y, 44, "#ffb040", 0.1 + 0.1 * u);
  }
  if (L || !teachOn() || p.fin || p.grab || finTarget()) return;
  const Q = learnt(), at = (x, w = 46) => Math.max(cam + w, Math.min(cam + W - w, x)), bob = Math.sin(tm / 9) * 1.4;
  if (!Q.walk) { drawWalkSign(at(p.x, 74), y0 - 76 + bob); return; }
  const b = boss ? null : nextBlow(), k = (Q.parry | 0) <= (Q.roll | 0) ? "parry" : "roll";
  if (b && b.e && Q[k] === 2 && b.t <= T_SLOW) { drawAsk(k, TEACH[k].t, at(b.e.x), b.e.y - Math.min(b.e.h, 80) - 18 - lift(b.e.x), "#ffe07a", 1); return; }
  if (!Q.atk) { const e = en.find(e => !e.dead && !e.fell && Math.abs(e.x - p.x) < 92 && Math.abs(e.y - p.y) < 60); if (e) { drawAsk("atk", "Strike", at(e.x), e.y - Math.min(e.h, 80) - 18 - lift(e.x) + bob, "#ffe9b0", 1); return; } }
  if (!Q.jump && p.y >= G) { const q = pits.find(q => p.f > 0 ? q[0] > p.x - 4 && q[0] - p.x < 120 : q[1] < p.x + 4 && p.x - q[1] < 120); if (q) drawAsk("jump", "Jump", at((q[0] + q[1]) / 2), G - 58 - lift(p.x) + bob, "#ffe9b0", 1); }
}
function drawWalkSign(x, y) {
  if (hands === "key") {   // two keys side by side
    X.save(); X.font = FONT(8.5, 1); const h = 11.5 * TS(), a = capWide("left", h), b = capWide("right", h), t = X.measureText("Walk").width, all = a + b + t + 8; let q = x - all / 2;
    X.globalAlpha = 0.78; X.fillStyle = "#0a0406"; X.beginPath(); X.roundRect(q - 5, y - 3 - h * 0.76, all + 10, h * 1.52, 4); X.fill(); X.globalAlpha = 1;
    q += drawCap("left", q, y - 3, h) + 3; q += drawCap("right", q, y - 3, h) + 5; X.font = FONT(8.5, 1); X.textAlign = "left"; X.fillStyle = "#ffe9b0"; X.fillText("Walk", q, y); X.restore();
  } else { X.save(); X.textAlign = "center"; X.font = FONT(8.5, 1); X.fillStyle = "#ffe9b0"; inkText(hands === "pad" ? "Left stick: walk" : "Walk with the pad below", x, y); X.restore(); }
}
function drawLesson() {   // the large words of a lesson, over everything
  const L = lesson; if (!L || L.go) return; teachF += drawTicks; if (L.early > 0) L.early -= drawTicks;
  const q = TEACH[L.k], touch = hands === "touch" ? 1 : 0, u = 1 + Math.sin(tm / 7) * 0.045, line = L.early > 0 ? "Not yet: wait for the ring." : L.how === 1 ? TEACH_RING[touch] : L.gift ? q.gift : q.stop[touch];
  grow(W / 2, 56, () => {
    X.save(); X.globalAlpha = Math.min(1, teachF / 9); X.font = READ(10.5); const wide = Math.max(150, X.measureText(line).width + 26), x0 = W / 2 - wide / 2;
    X.fillStyle = "#0a0406e8"; X.beginPath(); X.roundRect(x0, 56, wide, 52, 3); X.fill(); X.strokeStyle = "#c9a227"; X.lineWidth = 1; X.beginPath(); X.roundRect(x0 + 0.5, 56.5, wide - 1, 51, 3); X.stroke();
    X.font = FONT(15, 1); const h = 21, tw = X.measureText(q.t).width, cw = touch ? 0 : capWide(L.k, h) + 9, x = W / 2 - (cw + tw) / 2;
    if (!touch) { X.save(); X.translate(x + (cw - 9) / 2, 73); X.scale(u, u); drawCap(L.k, -(cw - 9) / 2, 0, h); X.restore(); }
    X.textAlign = "left"; X.font = FONT(15, 1); X.fillStyle = "#ffe07a"; X.fillText(q.t, x + cw, 78.5);
    X.textAlign = "center"; X.font = READ(10.5); X.fillStyle = L.early > 0 ? "#ffb08a" : "#f0e4c8"; X.fillText(line, W / 2, 99); X.restore();
  });
}
