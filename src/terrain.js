// ===== Terrain (Dead Cells pass 4, first step): one-way ledges in the normal trials =====
// Stone ledges hang over the floor in every normal trial (not boss arenas, not trial 1).
//   low ledges (one jump up) and high ledges above them; a high ledge often holds a relic cache
//   (coins and a little health) for whoever climbs to it.
//   Dante lands on a ledge from above, walks off its edge, or drops through with Down + Jump.
//   Common enemies land on ledges too, and hop up after Dante when he stands above them.
// Ledges are one-way: Dante jumps up through them from below.

var ledges = [];
var LEDGE_LOW = 50, LEDGE_HIGH = 98;   // heights above the floor (a jump reaches about 75)

function terrGen() {
  ledges = [];
  curseOnLoad();
  if (boss || lv <= 1 || LW < 1000) return;
  let x = 240 + R() * 80;
  while (x < LW - 260) {
    const w = 96 + ((R() * 40) | 0), low = { x: x | 0, w, y: G - LEDGE_LOW };
    ledges.push(low);
    if (R() < 0.6) {
      const side = R() < 0.5 ? -1 : 1, hw = 78 + ((R() * 24) | 0);
      const hx = side < 0 ? low.x - hw + 34 : low.x + w - 34;
      const high = { x: Math.max(30, hx) | 0, w: hw, y: G - LEDGE_HIGH };
      if (curse || R() < 0.75) high.loot = { g: 6 + ci * 3 + ((R() * 5) | 0), heal: 6 + ci, taken: 0 };
      ledges.push(high);
    }
    x += 300 + R() * 180;
  }
}

// The ledge a body falling from y0 to y1 at x lands on (the highest one crossed), or null.
function terrLedgeAt(x, y0, y1) {
  let best = null;
  for (const L of ledges) if (x >= L.x && x <= L.x + L.w && y0 <= L.y && y1 >= L.y && (!best || L.y < best.y)) best = L;
  return best;
}

function pFloor() { return p.onL ? p.onL.y : G; }

// Player: drop-through and landing. Called after gravity moved p.y, with the previous y.
function terrStepP(y0) {
  if (p.dropT > 0) p.dropT--;
  const was = p.onL;
  p.onL = null;
  if (p.vy < 0 || p.dropT > 0 || p.grab || !ledges.length) return;
  const L = terrLedgeAt(p.x, y0, p.y);
  if (!L) return;
  if (!was) {
    if (p.plunge) { p.plunge = 0; sh = 7; SFX.land(); burst(p.x, L.y - 4, 14, "#e0b030"); resolveAttack(true); }
    else if (p.vy > 3) { p.ld = 6; SFX.land(); }
  }
  p.y = L.y; p.vy = 0; p.onL = L;
  if (L.loot && !L.loot.taken && Math.abs(p.x - (L.x + L.w / 2)) < 18) terrLoot(L);
}

// Down + Jump on a ledge drops through it. Returns 1 if it did (the jump is used up).
function terrDrop() {
  if (!p.onL || !keyAct("down") || !(p.jbuf > 0)) return 0;
  p.dropT = 14; p.onL = null; p.jbuf = 0; p.coyote = 0; p.y += 1; p.vy = 1;
  return 1;
}

function terrLoot(L) {
  L.loot.taken = 1;
  const g = Math.round(L.loot.g * (1 + META.avarice * 0.2));
  p.gd += g; p.hp = Math.min(p.mhp, p.hp + L.loot.heal);
  SFX.coin(); SFX.heal();
  burst(L.x + L.w / 2, L.y - 8, 16, "#ffd86a");
  fx.push({ x: L.x + L.w / 2, y: L.y - 30, vx: 0, vy: -0.7, l: 60, c: "#ffe07a", t: `RELIC CACHE +${g}` });
  STATS.caches = (STATS.caches || 0) + 1;
}

// Common enemies: gravity with ledge landing, and a hop up after Dante. Returns 1 if it handled the fall.
function terrStepE(e, ad) {
  if (!ledges.length || e.boss) return 0;
  if (e.hopCd > 0) e.hopCd--;
  // Dante is out of reach above: hop up after him (a short wind-up first, so it can be punished)
  if (p.onL && e.y >= G && ad < 80 && !(e.hopCd > 0) && !e.chg && e.t !== "wraith") {
    e.wu = 0; e.vy = -8.6; e.vx = Math.sign(p.x - e.x) * 1.2; e.hopCd = 70 + ((R() * 40) | 0);
  }
  if (!(e.vy || e.y < G)) return 0;
  const y0 = e.y;
  e.vy += 0.45; e.y += e.vy; e.x += (e.vx || 0);
  const L = e.vy >= 0 ? terrLedgeAt(e.x, y0, e.y) : null;
  if (L) { e.y = L.y; e.vy = 0; e.vx = 0; }
  else if (e.y >= G) { e.y = G; e.vy = 0; e.vx = 0; }
  return 1;
}

function drawLedges() {
  for (const L of ledges) {
    if (L.x + L.w < cam - 20 || L.x > cam + W + 20) continue;
    // hanging chains
    X.fillStyle = "#3a2a26";
    for (const cx of [L.x + 8, L.x + L.w - 9]) for (let y = (L.y - 150) | 0; y < L.y - 2; y += 6) X.fillRect(cx, y, 2, 4);
    // slab
    X.save(); X.globalAlpha = 0.35; X.fillStyle = "#000"; X.fillRect(L.x + 3, L.y + 10, L.w - 6, 5); X.restore(); // shadow
    X.fillStyle = "#3a2622"; X.fillRect(L.x, L.y, L.w, 10);
    X.fillStyle = "#b08a6a"; X.fillRect(L.x, L.y, L.w, 2);
    X.fillStyle = "#6e5044"; X.fillRect(L.x, L.y + 2, L.w, 2);
    X.fillStyle = "#1e1214"; for (let i = 6; i < L.w - 4; i += 14) X.fillRect(L.x + i, L.y + 4, 1, 6);
    X.fillStyle = "#1a1012"; for (let i = 3; i < L.w; i += 9) X.fillRect(L.x + i, L.y + 10, 4, 2 + (i % 3));
    X.fillStyle = "#c9a227"; X.fillRect(L.x, L.y - 1, 3, 3); X.fillRect(L.x + L.w - 3, L.y - 1, 3, 3);
    if (L.loot && !L.loot.taken) {
      const cx = L.x + L.w / 2, bob = Math.sin(tm / 14) * 1.5;
      X.save(); X.globalAlpha = 0.25 + 0.1 * Math.sin(tm / 9); X.fillStyle = "#ffd86a"; X.beginPath(); X.arc(cx, L.y - 8, 14, 0, 7); X.fill(); X.restore();
      X.fillStyle = "#4a2e1e"; X.fillRect(cx - 7, L.y - 10 + bob, 14, 10);
      X.fillStyle = "#c9a227"; X.fillRect(cx - 7, L.y - 10 + bob, 14, 2); X.fillRect(cx - 1, L.y - 8 + bob, 2, 4);
      X.fillStyle = "#ffe07a"; X.fillRect(cx - 5, L.y - 12 + bob, 2, 2); X.fillRect(cx + 2, L.y - 13 + bob, 2, 2);
    }
  }
}

// ===== Cursed Door: a second exit with a risk and a reward =====
// When a normal trial's gate opens (and the next trial is not a boss), a cursed door rises before the exit.
// Taking it (Use) makes the next trial cursed: more elite foes, double coins, and every high ledge holds a cache.
var curse = 0, curseNext = 0, cdoor = null;

function curseOnLoad() {
  curse = boss ? 0 : curseNext; curseNext = 0; cdoor = null; tdoor = null;
  if (curse) say("A cursed trial: fiercer foes, double the coins.");
}

function terrGateOpen() {
  return;   // the Cursed Door was removed (Endless mode replaces it)
  if (boss || lv <= 1 || mode !== "descent" || n === 4 || n === 9 || lv >= 89) return;
  cdoor = { x: LW - 150, t: 0 };
}

function curseEliteRoll() { return curse && R() < 0.3 ? 1 : 0; }
function curseCoinMul() { return curse ? 2 : 1; }

function stepCurseDoor() {
  if (!cdoor) return;
  cdoor.t++;
  cdoor.near = Math.abs(p.x - cdoor.x) < 22 && p.y >= G - 4;
  if (cdoor.near && prAct("use") && st === "play") {
    curseNext = 1; cdoor = null;
    SFX.roar(); sh = Math.max(sh, 6); burst(p.x, p.y - 30, 24, "#a050ff");
    p.x = LW - 30; // walk out through the normal exit
  }
}

function drawCurseDoor() {
  if (!cdoor) return;
  const x = cdoor.x | 0, rise = Math.min(1, cdoor.t / 40), h = 64 * rise, top = G - h;
  X.save();
  X.globalAlpha = 0.25 + 0.12 * Math.sin(tm / 8); X.fillStyle = "#a050ff"; X.beginPath(); X.ellipse(x, G - h / 2, 30, h / 2 + 10, 0, 0, 7); X.fill();
  X.globalAlpha = 1;
  X.fillStyle = "#1a0a22"; X.fillRect(x - 16, top + 10, 32, h - 10); X.beginPath(); X.arc(x, top + 14, 16, Math.PI, 0); X.fill();
  X.fillStyle = "#4a2a5a"; X.fillRect(x - 19, top + 10, 3, h - 10); X.fillRect(x + 16, top + 10, 3, h - 10);
  X.fillStyle = (tm & 8) ? "#d080ff" : "#8040c0";
  for (let i = 0; i < 4; i++) X.fillRect(x - 2, top + 16 + i * 11, 4, 4);
  if (cdoor.near) {
    X.fillStyle = "#e0b0ff"; X.font = "8px Cinzel,Georgia,serif"; X.textAlign = "center";
    X.fillText("E · Cursed path: fiercer foes, double coins", x, top - 6);
  }
  X.restore();
}

// ===== Sentries: ranged imps perched on high ledges without a cache (from Circle II on) =====
// They hold their ledge and aim their fire down at Dante; climb up or knock them off.
function terrPerch() {
  if (!ledges.length || ci < 1) return;
  for (const L of ledges) {
    if (L.y !== G - LEDGE_HIGH || L.loot || R() > 0.5) continue;
    const e = sp("imp", L.x + L.w / 2, 3, 0);
    e.y = L.y; e.vy = 0; e.perch = L;
  }
}

// aim a perched shooter's bolt at Dante (vy for a bolt of speed v)
function perchAim(e, v) {
  if (!e.perch) return 0;
  const dx = Math.abs(p.x - e.x) || 1, dy = (p.y - 24) - (e.y - 24);
  return Math.max(-2.5, Math.min(2.5, dy * v / dx));
}

// ===== Timed Door: clear a normal trial fast for a bonus =====
// Every normal trial from 3 on starts a clock (longer for longer, fuller trials). Leave through the exit
// before it runs out for coins, a heal and sometimes a weapon. The HUD shows the clock while it runs.
var tdoor = null;

function tdoorStart(foes) {
  tdoor = null;
  return;   // trials are untimed now: the Timed Door clock was removed
  if (boss || lv < 3) return;
  tdoor = { t: Math.round((22 + foes * 2.4 + LW / 120) * 60), done: 0 };
}

function stepTdoor() { if (tdoor && !tdoor.done && tdoor.t > 0 && st === "play" && !paused) tdoor.t--; }

function tdoorExit() {
  if (!tdoor || tdoor.done) return;
  tdoor.done = 1;
  if (tdoor.t <= 0) return;
  const g = Math.round((10 + ci * 4) * (1 + META.avarice * 0.2));
  p.gd += g; p.hp = Math.min(p.mhp, p.hp + Math.round(p.mhp * 0.15));
  SFX.coin(); SFX.ach();
  fx.push({ x: p.x, y: p.y - 70, vx: 0, vy: -0.6, l: 70, c: "#ffe07a", t: `TIMED DOOR +${g}` });
  if (R() < 0.35) { const wks = Object.keys(WT); add2Drop(mw(wks[(R() * wks.length) | 0], true)); }
  STATS.timed = (STATS.timed || 0) + 1;
}
function add2Drop(w) { if (p.s == null) { p.s = w; say(w.n + " (Timed Door) stored in your second slot"); } else { p.gd += 15; } }

function drawTdoorHud() {
  if (!tdoor || tdoor.done) return;
  const s = Math.max(0, Math.ceil(tdoor.t / 60)), ok = tdoor.t > 0;
  X.save(); X.textAlign = "center"; X.font = "9px Cinzel,Georgia,serif";
  X.fillStyle = ok ? (s <= 10 && (tm & 16) ? "#ff7050" : "#ffd86a") : "#7a6a6a";
  X.fillText(ok ? `Timed Door ${(s / 60) | 0}:${String(s % 60).padStart(2, "0")}` : "Timed Door closed", W / 2, 16);
  X.restore();
}
