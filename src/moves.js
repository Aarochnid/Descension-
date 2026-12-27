// ===== Dante's swordsmanship: the perfect parry, the finisher, the launcher, the dash cut and the charged strike =====
// Every one of them is on a button the game already had:
//   parry in the last instant            time slows for a beat and the next blow is a free counter: it cannot miss and always strikes critically
//   Use beside a staggered enemy         one special strike that ends a foe outright; a guardian can be struck so once per stagger
//   Up + attack (kept held)              throws a foe into the air, and Dante goes up after it
//   attack during a roll                 cuts through everything in the way
//   hold attack for half a second        a heavy blow: it cracks the ground, breaks a foe's stance and leaves it open to a finisher

const PERFECT = { easy: 6, normal: 5, hard: 4, extreme: 3 };   // a parry is perfect when the blow lands within this many steps of the press
const DCUT_T = 11, HOLD_T = 16, CHARGE_T = 26, CTR_T = 50;     // lengths in steps: the dash cut, attack held before a charge begins, the charge itself, the counter's window
var lightBlades = [];                                                // blades of light in flight (the Morning Star, see PAIR in relic.js)

function movesReset() {
  Object.assign(p, { ctr: 0, cnt: 0, slo: 0, pAge: 99, pfT: 0, hold: 0, chT: 0, hvy: 0, heavyHit: 0, dcut: 0, dcF: 0, cut: 0, airH: 0, lnch: 0, flw: 0, trn: 0, skd: 0, ph: 0, fin: null, pose: null });
  lightBlades = [];
}

// ---------- the perfect parry ----------
function perfectParry(s) {   // called when a parry succeeds; s = 0 for a reflected shot
  if (p.pAge >= (PERFECT[diff] || 5)) return 0;
  p.ctr = CTR_T; p.cd = 0; p.pfT = 18; p.pAge = 99;
  if (s) { p.slo = 30; zoomIn(p.x + p.f * 14, p.y - 26, 1.24, 34); }
  STATS.perfects = (STATS.perfects || 0) + 1;
  if (STATS.perfects >= 10) unlockAch("perfect_10");
  burst(p.x + p.f * 14, p.y - 26, 16, "#fff4c0", "spark"); flashLight(p.x + p.f * 14, p.y - 26, 130, "gold", 24);
  SFX.perfect(); haptic(45);
  return 1;
}
function slowStep() {   // the world runs at a third of its speed until Dante acts; what he pressed meanwhile is kept
  if (!(p.slo > 0)) return 0;
  p.slo--;
  if (prAct("atk") || prAct("use") || prAct("roll") || prAct("jump") || p.fin) { p.slo = 0; return 0; }
  return p.slo % 3 ? 1 : 0;
}

// ---------- every step ----------
function stepMoves(on) {
  if (p.ctr > 0) p.ctr--;
  if (p.pfT > 0) p.pfT--;
  if (p.trn > 0) p.trn--;
  if (p.skd > 0) p.skd = on ? p.skd - 1 : 0;
  if (p.dcF > 0 && !p.dcut) p.dcF--;
  if (on) p.airH = 0;
  p.pAge++;
  p.hold = keyAct("atk") ? p.hold + 1 : 0;
  for (const e of en) { if (e.open > 0) e.open--; if (e.finD && !(e.stagger > 0)) e.finD = 0; }
  if (lightBlades.length) stepWaves();
}
function skidDust(d, k = 3) { for (let i = 0; i < k; i++) fx.push({ x: p.x + d * (6 + R() * 5), y: p.y - 1 - R() * 3, vx: d * (0.5 + R() * 1.3), vy: -0.25 - R() * 0.7, l: 14 + R() * 10, c: WC[ci].dust || "#6b5a55" }); }

// ---------- the charged strike ----------
function stepCharge(on) {
  if (SWS.rel === "cain") { stepSlice(on); return; }
  if (!keyAct("atk")) { const go = p.chT >= CHARGE_T; p.chT = 0; if (go) heavyAtk(); return; }
  if (!on || p.guard || p.atk > 0 || p.plunge || p.hold < HOLD_T) { p.chT = 0; return; }
  if (p.chT === 0) SFX.charge();
  if (p.chT < CHARGE_T && ++p.chT === CHARGE_T) { SFX.ready(); haptic(18); flashLight(p.x - p.f * 12, p.y - 34, 70, "gold", 14); burst(p.x - p.f * 12, p.y - 34, 7, "#fff0b0", "spark"); }
}
// The Relic of the First Murderer: attack held is a dash slice instead, once for every time it is held; a tap is an ordinary blow.
function stepSlice(on) {
  p.chT = 0; if (!keyAct("atk")) { p.slcd = 0; return; }
  if (p.slcd || !on || p.guard || p.atk > 0 || p.plunge || p.hold < HOLD_T) return;
  dashCut(); p.slcd = 1; p.slice = 1; p.cd = 30; SFX.heavySwing(); burst(p.x, p.y - 20, 10, "#4a90ff", "wisp");
}
function heavyAtk() {
  atk();
  p.hvy = 1; p.combo = 1; p.comboT = 0; p.atkDir = "fwd"; p.cd = 24;
  p.vx = p.f * 2.4; p.extM = Math.max(p.extM, 1);
  SFX.heavySwing();
}
function heavyLand(reach) {   // the blade meets the ground
  const x = Math.max(12, Math.min(LW - 12, p.x + p.f * reach * 0.62));
  sh = Math.max(sh, 8); hitstop = Math.max(hitstop, 3); SFX.heavy(); haptic(40);
  if (p.y >= G && !pitAt(x)) { mark(x, "crack", 30); burst(x, G - 3, 12, WC[ci].dust, "dust"); burst(x, G - 6, 6, "#ffe0a0", "spark"); }
  quake(x, 1);
}
function openFoe(e, n) { if (!e.boss && !e.dead) { e.open = Math.max(e.open || 0, n); e.st = Math.max(e.st || 0, n); e.wu = 0; } }

// ---------- the dash cut ----------
function dashCut() {
  p.dcut = DCUT_T; p.roll = 0; p.atk = 0; p.chT = 0; p.aid = (p.aid | 0) + 1; p.extM = 1; p.lsDone = 0; p.hitDone = 1; p.hvy = 0; p.cnt = p.ctr > 0 ? 1 : 0; p.ctr = 0;
  p.inv = Math.max(p.inv, DCUT_T + 3); p.dc = Math.max(p.dc, 34); p.cd = 22; p.combo = 0; p.comboT = 28; p.atkDir = "fwd"; p.dcx = p.x; p.dcF = 9; p.slice = 0;
  if (p.y < pFloor()) p.vy = 0;
  SFX.cut();
}
function stepDashCut() {
  const k = p.dcut / DCUT_T; p.dcut--;
  p.vx = p.f * (3.2 + 6.2 * k) * (p.slice ? 1.3 : 1); if (p.y < pFloor()) p.vy = 0;
  for (const e of en) {
    if (e.dead || e.ghost || e.dcA === p.aid || Math.abs(e.x - p.x) > 20 + e.w / 2 || Math.abs(e.y - p.y) > 40) continue;
    e.dcA = p.aid; p.cut = 1;
    blow(e, (p.slice ? 2.8 : 1.3) * (p.cnt ? 1.6 : 1), false, { sure: 1, cr: p.cnt, kb: 0.4, poise: 1.6, flat: 1 });
    p.cut = 0;
  }
  if (p.dcut === 5) hitProps(44);
}

// ---------- the launcher ----------
function followUp() {   // attack is still held after a foe was thrown up: Dante goes after it
  p.lnch = 0;
  if (!keyAct("atk") || p.y < pFloor()) return;
  p.vy = -7.6; p.flw = 1; p.onL = null; p.coyote = 0; p.jbuf = 0; SFX.jump(); burst(p.x, p.y - 2, 5, WC[ci].dust, "dust");
}

// ---------- the finisher ----------
// Three ways to end a fight: a clean cut through a light foe, a thrust and a rip through a heavy one, and a leap onto a guardian's shoulders.
const FIN = { cleave: { n: 27, bite: [12] }, thrust: { n: 38, bite: [12, 26] }, drive: { n: 46, bite: [19, 30] } };
const ending = e => e && (e.boss ? e.stagger > 14 && !e.finD : e.open > 0) && !e.dead && !e.ghost && !e.hid && !e.lcl && !e.orb;
function finTarget() {
  if (p.fin || p.grab || p.hs > 0 || p.roll > 0 || p.dcut > 0 || p.hp <= 0 || p.y < pFloor()) return null;
  let best = null, bd = 1;   // the nearest in reach, as a share of the reach: a guardian can be leapt upon from further away
  for (const e of en) if (ending(e) && Math.abs(e.y - p.y) < 34 && !pitBetween(p.x, e.x)) { const d = (Math.abs(e.x - p.x) - e.w / 2) / (e.boss ? 84 : 52); if (d < bd) { bd = d; best = e; } }
  return best;
}
function finStart(e) {
  const dir = Math.sign(e.x - p.x) || p.f;
  p.fin = { e, t: 0, k: e.boss ? "drive" : bulky(e) ? "thrust" : "cleave", dir, x: p.x, y: p.y, ex: e.x, bit: 0 };
  p.f = dir; p.atk = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.chT = 0; p.skd = 0; p.trn = 0; p.vx = p.vy = 0; p.slo = 0; p.ctr = 0; p.cnt = 0; p.hvy = 0; p.inv = Math.max(p.inv, 20);
  if (e.boss) { e.finD = 1; e.stagger = Math.max(e.stagger, FIN.drive.n + 6); } else e.st = Math.max(e.st || 0, FIN[p.fin.k].n + 8);
  zoomIn((p.x + e.x) / 2, e.y - Math.min(44, e.h * 0.6), e.boss ? 1.22 : 1.34, FIN[p.fin.k].n - 6);
  for (const c of actCodes("use")) delete P[c];
  SFX.finish(0);
}
function finDmg(e) { return Math.min(e.mh * 0.12, Math.max(e.mh * 0.05, SWD.d * 11)); }   // to a guardian, over the whole strike
function finBite(f, last) {
  const e = f.e, w = p.x + f.dir * 22;
  if (e.dead || !en.includes(e)) return;
  p.cut = f.k === "cleave" ? 1 : 0; p.lsDone = 1; f.bit = f.t; e.blk = 0;
  const mul = (DIFFS[diff]?.dmgOut || 1) * (buffOn("fury") ? 1.25 : 1);
  if (e.boss) hit(e, finDmg(e) * (last ? 0.45 : 0.55) / (mul * 1.5), true, 0, 0);
  else if (!last) { const h = e.hp; hit(e, Math.max(1, h * 0.3 / mul), false, 0, 0); if (e.dead) return; e.st = Math.max(e.st || 0, 40); }
  else {
    const d = e.elite ? Math.max(SWD.d * 6, e.mh * 0.45) : e.hp + 1;
    p.heavyHit = 1; hit(e, d / mul + 1, true, 1.4, 4); p.heavyHit = 0;
    if (!e.dead) { e.open = 0; e.st = Math.max(e.st || 0, 26); e.x = offPit(Math.max(12, Math.min(LW - 12, e.x + f.dir * 10)), 8); }
  }
  p.cut = 0;
  hitstop = Math.max(hitstop, last ? 9 : 6); sh = Math.max(sh, last ? 9 : 6); haptic(last ? 60 : 30);
  burst(e.x - f.dir * 4, e.y - e.h * 0.5, last ? 22 : 12, "#b01428", "blood"); burst(w, e.y - e.h * 0.5, 8, "#ffe0a0", "spark"); flashLight(e.x, e.y - e.h * 0.5, 120, "gold", 16);
  SFX.finish(last ? 2 : 1);
  if (last) {
    heal(p.mhp * (e.boss ? 0.08 : 0.04)); STATS.fins = (STATS.fins || 0) + 1; dailyAdd(50);
    if (STATS.fins >= 25) unlockAch("fin_25");
    if (e.boss) unlockAch("fin_boss");
  }
}
const finRise = (a, b, k, h) => a + (b - a) * k - Math.sin(k * Math.PI) * h;
function finPose(k, t) {
  const at = (a, b) => dtClamp((t - a) / (b - a), 0, 1);
  if (k === "cleave") return t < 9 ? ["charge", dtQ(at(0, 7), 4), ""] : ["atk", dtQ(1.6 + at(9, 13) * 3 + at(17, 27) * 3.2, 3), "h"];
  if (k === "thrust") return t < 22 ? ["atk", dtQ(at(0, 7) * 1.1 + at(8, 12) * 3.4, 3), "p"] : ["atk", dtQ(1.2 + at(22, 28) * 3.3 + at(31, 38) * 3.2, 3), "u"];
  return t < 5 ? ["land", 0, ""] : t < 13 ? ["jump", 0, ""] : t < 33 ? ["plunge", t < 19 ? 0 : 1, "d"] : ["jump", t < 39 ? 1 : 2.5, ""];
}
function stepFin() {   // Dante is out of everyone's reach while it lasts; returns 1 while it holds him
  const f = p.fin, e = f.e, F = FIN[f.k], t = ++f.t, gone = e.dead || !en.includes(e);
  p.inv = Math.max(p.inv, 12); p.vx = p.vy = 0; p.hs = 0; p.f = f.dir;
  if (!gone) { if (e.boss) e.stagger = Math.max(e.stagger, 8); else { e.st = Math.max(e.st || 0, 12); e.f = -f.dir; e.vx = 0; } f.ex = e.x; f.ty = e.y - e.h * 0.62; }
  if (f.k === "drive") {
    const on = f.ex - f.dir * 4, off = offPit(Math.max(14, Math.min(LW - 14, f.ex - f.dir * ((gone ? 40 : e.w) / 2 + 34))), 10), top = f.ty == null ? G - 40 : f.ty;
    if (t >= 5 && t < 19) { const k = (t - 5) / 14; p.x = f.x + (on - f.x) * k; p.y = finRise(f.y, top, k, 48); }
    else if (t >= 19 && t < 33) { p.x = on; p.y = top; }
    else if (t >= 33) { const k = Math.min(1, (t - 33) / (F.n - 34)); p.x = on + (off - on) * k; p.y = Math.min(G, finRise(top, G, k, 26)); }
  } else if (t < 12) { const want = offPit(f.ex - f.dir * ((gone ? 16 : e.w) / 2 + 15), 8); p.x += (want - p.x) * 0.3; }
  p.pose = finPose(f.k, t);
  F.bite.forEach((b, i) => { if (t === b) finBite(f, i === F.bite.length - 1); });
  if (t < F.n && p.hp > 0) return 1;
  p.fin = null; p.pose = null; p.inv = Math.max(p.inv, 26); p.cd = Math.min(p.cd, 4); if (f.k === "drive") { p.y = G; p.ld = 6; SFX.land(1); }
  return 0;
}

// ---------- blades of light (the Morning Star) ----------
function lightWave(d) { lightBlades.push({ x: p.x + p.f * 18, y: p.y - 22, f: p.f, l: 34, d, hit: new Set() }); SFX.swing("scythe"); }
function stepWaves() {
  for (const o of lightBlades) {
    o.x += o.f * 7; o.l--;
    for (const e of en) if (!e.dead && !e.ghost && !o.hit.has(e) && Math.abs(e.x - o.x) < 12 + e.w / 2 && Math.abs(e.y - e.h / 2 - o.y) < 34) { o.hit.add(e); kitStrike(e, o.d, 0.3); }
  }
  lightBlades = lightBlades.filter(o => o.l > 0 && o.x > 0 && o.x < LW);
}

// ---------- pictures ----------
function starGlint(x, y, r, col, a) {   // a four-pointed gleam
  if (r <= 0) return;
  X.save(); X.globalAlpha *= a; X.fillStyle = col; X.beginPath(); X.moveTo(x, y - r); X.lineTo(x + r * 0.16, y - r * 0.16); X.lineTo(x + r, y); X.lineTo(x + r * 0.16, y + r * 0.16); X.lineTo(x, y + r); X.lineTo(x - r * 0.16, y + r * 0.16); X.lineTo(x - r, y); X.lineTo(x - r * 0.16, y - r * 0.16); X.closePath(); X.fill(); X.restore();
}
function drawMoves(front) {
  if (!front) {
    if (p.dcF > 0 && p.dcx != null) {   // the line the dash cut leaves in the air
      const a = p.dcF / 9, x0 = p.dcx, x1 = p.x + p.f * 20, y = p.y - 21, m = (x0 + x1) / 2;
      X.save();
      for (const [h, c, al] of p.slice ? [[10, "#16307c", 0.5], [5, "#4a90ff", 0.85], [1.6, "#e8f4ff", 1]] : [[7, "#5a1020", 0.4], [3.6, p.cnt ? "#ffd060" : "#e0506a", 0.8], [1.3, "#fff4e0", 0.95]]) { X.globalAlpha = al * a; X.fillStyle = c; X.beginPath(); X.moveTo(x0, y + 2); X.quadraticCurveTo(m, y - h - 2, x1, y); X.quadraticCurveTo(m, y + h, x0, y + 2); X.fill(); }
      X.restore();
    }
    if (p.ctr > 0) glow(p.x + p.f * 6, p.y - 24, 24 + Math.sin(tm / 3) * 3, "#ffd860", 0.32 * Math.min(1, p.ctr / 12));
    return;
  }
  if (p.chT > 0) {   // strength gathers at the blade
    const k = p.chT / CHARGE_T, x = p.x - p.f * 14, y = p.y - 34, full = k >= 1;
    glow(x, y, 10 + 16 * k, full ? "#ffe08a" : "#ff9a50", 0.3 + 0.35 * k);
    X.save(); X.strokeStyle = full ? "#fff4c8" : "#ffb870"; X.lineWidth = 1;
    if (!full) for (let i = 0; i < 6; i++) { const q = 1 - (tm / 16 + i / 6) % 1, a = i * 1.047 + 0.4, r = 5 + q * 24; X.globalAlpha = (1 - q) * 0.9; X.beginPath(); X.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); X.lineTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); X.stroke(); }
    X.restore();
    if (full) starGlint(x, y, 11 + Math.sin(tm / 3) * 3, "#fff8e0", 0.95);
  }
  if (p.pfT > 0) {   // the gleam of a perfect parry
    const k = 1 - p.pfT / 18, x = p.x + p.f * 14, y = p.y - 27;
    X.save(); X.globalAlpha = 1 - k; X.strokeStyle = "#ffe9a8"; X.lineWidth = 2.4 * (1 - k) + 0.4; X.beginPath(); X.arc(x, y, 6 + k * 46, 0, 7); X.stroke(); X.restore();
    starGlint(x, y, 34 * Math.sin(Math.min(1, k * 1.6 + 0.15) * Math.PI), "#ffffff", 0.95);
  }
  if (p.fin) {   // the line of the finishing blow
    const f = p.fin, s = f.bit ? f.t - f.bit : 99;
    if (s < 9) {
      const e = f.e, y = e.y - e.h * 0.5, a = 1 - s / 9, L = 34 + e.w * 0.6 + s * 5, up = f.k === "cleave" ? 0.12 : f.k === "thrust" ? (f.bit > 20 ? -1.1 : 0.02) : 1.45;
      X.save(); X.translate(f.ex, y); X.rotate(f.dir * up);
      for (const [h, c, al] of [[6, "#7a1020", 0.5], [2.6, "#ffd070", 0.9], [1, "#ffffff", 1]]) { X.globalAlpha = al * a; X.fillStyle = c; X.beginPath(); X.moveTo(-L, 0); X.quadraticCurveTo(0, -h * a, L, 0); X.quadraticCurveTo(0, h * a, -L, 0); X.fill(); }
      X.restore();
    }
  }
  for (const o of lightBlades) { const a = Math.min(1, o.l / 12); X.save(); X.translate(o.x, o.y); X.scale(o.f, 1); X.globalAlpha = a; for (const [r, w, c] of [[16, 5, "#ffc850"], [15, 2.4, "#fffbe0"]]) { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.arc(-8, 0, r, -1, 1); X.stroke(); } X.restore(); glow(o.x, o.y, 26, "#ffe08a", 0.3 * a); }
}
function finVeil() {   // everything but the two of them falls into the dark
  const f = p.fin, a = Math.min(1, f.t / 7, (FIN[f.k].n - f.t) / 7) * 0.6;
  if (a > 0) { X.save(); X.globalAlpha = a; X.fillStyle = "#070104"; X.fillRect(cam - 40, G - H - 160, W + 80, H + 260); X.restore(); }
}
function drawFinPrompt() {   // the button, above the one it would end
  if (st !== "play" || p.fin) return;
  const e = finTarget(); if (!e) return;
  drawAsk("use", "Finish", Math.max(cam + 40, Math.min(cam + W - 40, e.x)), e.y - Math.min(e.h, 96) - 18 - lift(e.x) + Math.sin(tm / 5) * 1.5, "#ffe9b0", 1);
}
