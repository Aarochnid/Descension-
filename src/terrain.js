// ===== The shape of a trial: ledges, hills, pits, climbs and high roads =====
// Every normal trial after the first is laid out from pieces, left to right:
//   ledge   a low ledge (one jump up), often with a high one above it, sometimes holding a relic cache
//   hill    the ground rises to a level top and falls again
//   pit     a gap in the floor, or two with an island between. Dante pays in blood and climbs back out; a foe knocked in is gone
//   climb   four ledges, one over another, and the best cache of the trial at the top
//   road    a second way through, over the heads of the foes, with coins along it and a cache at its end
// Ledges are one-way: Dante jumps up through them from below, walks off the edge, or drops through with Down + Jump.
// Common foes land on them too, and hop up after him.

var ledges = [];
var LEDGE_LOW = 50, LEDGE_HIGH = 98, LEDGE_STEP = 48;   // heights above the floor (a jump reaches about 75)

function terrGen() {
  curseOnLoad();
  for (let t = 0; t < 12; t++) {   // a draw now and then comes out bare: then it is drawn again
    ledges = []; pits = []; LAND = null; roadCoins = [];
    if (boss || lv <= 1 || LW < 1000) return;
    terrLay();
    if (ledges.length > 1) return;
  }
}
function terrLay() {
  const end = LW - 270, put = (x, w, h) => { const L = { x: x | 0, w: w | 0, y: G - h }; ledges.push(L); return L; };
  const cache = (L, k = 1) => { L.loot = { g: Math.round((6 + ci * 3 + ((R() * 5) | 0)) * k), heal: Math.round((6 + ci) * k), taken: 0, big: k > 1 ? 1 : 0 }; };
  const pair = (x, w) => {
    const L = put(x, w, LEDGE_LOW);
    if (R() >= 0.6) return;
    const hw = 78 + ((R() * 24) | 0), H = put(Math.max(30, R() < 0.5 ? L.x - hw + 34 : L.x + L.w - 34), hw, LEDGE_HIGH);
    if (curse || R() < 0.75) cache(H);
  };
  const PIECES = {
    ledge: x => { const w = 96 + R() * 40; if (x + w > end) return 0; pair(x, w); return w + 40; },
    hill: x => {
      const up = 70 + R() * 40, dn = 70 + R() * 40, top = 130 + R() * 150, h = 16 + R() * 30;
      if (x + up + top + dn > end) return 0;
      raise(x, up, x + up + top, dn, h);
      if (top > 190 && R() < 0.7) put(x + up + 34 + R() * (top - 170), 96 + R() * 20, LEDGE_LOW);
      return up + top + dn + 30;
    },
    pit: x => {
      const w = 46 + R() * (ci > 1 ? 40 : 18), two = R() < 0.35, isle = 74 + R() * 30, all = two ? w * 2 + isle : w;
      if (x + 40 + all > end) return 0;
      pits.push([(x + 40) | 0, (x + 40 + w) | 0]);
      if (two) { pits.push([(x + 40 + w + isle) | 0, (x + 40 + all) | 0]); if (R() < 0.6) { const L = put(x + 40 + w + isle / 2 - 48, 96, LEDGE_LOW); if (R() < 0.4) cache(L); } }
      return all + 90;
    },
    climb: x => {
      if (x + 260 > end) return 0;
      const s = R() < 0.5 ? 1 : -1, c = x + 130, k = R() < 0.5 ? 3 : 4;
      for (let i = 0; i < k; i++) { const L = put(c + s * (i % 2 ? 40 : -40) - 46, 88 + R() * 10, LEDGE_LOW + i * LEDGE_STEP); if (i === k - 1) cache(L, k - 0.5); }
      return 290;
    },
    road: x => {
      const k = 3 + (R() < 0.5 ? 1 : 0), gap = 38 + R() * 16; let a = x + 84;
      if (a + k * (100 + gap) > end) return 0;
      put(x, 92, LEDGE_LOW);
      for (let i = 0; i < k; i++) {
        const L = put(a, 84 + R() * 26, LEDGE_HIGH + (i && i < k - 1 && R() < 0.4 ? LEDGE_STEP : 0)); a = L.x + L.w + gap;
        if (i === k - 1) cache(L, 2.5); else for (let j = 0; j < 3; j++) roadCoins.push({ x: L.x + L.w * (0.3 + j * 0.2), up: G - L.y, g: 1 + ci });
      }
      if (R() < 0.6) { const m = x + 150 + R() * 60; pits.push([m | 0, (m + 48 + R() * 16) | 0]); }
      return a - x + 20;
    }
  };
  const bag = [["ledge", 4], ["hill", 3.4], ["pit", lv > 2 ? 2.6 : 0], ["climb", 1.3], ["road", lv > 2 ? 1.1 : 0]], used = {};
  let x = 240 + R() * 80, last = "";
  for (let guard = 0; x < end && guard < 60; guard++) {
    const can = bag.filter(([k, w]) => w && !(k === last && k !== "ledge") && !((k === "climb" || k === "road") && used[k] >= (LW > 3200 ? 2 : 1)));
    let r = R() * can.reduce((a, q) => a + q[1], 0), k = "ledge";
    for (const [q, w] of can) { r -= w; if (r <= 0) { k = q; break; } }
    const len = PIECES[k](x);
    if (!len) { if (end - x < 170) break; x += 40; continue; }
    used[k] = (used[k] || 0) + 1; last = k; x += len + 50 + R() * 110;
  }
  ledges = ledges.filter(L => L.x > 20 && L.x + L.w < LW - 90);
}
var roadCoins = [];
// Raises the land: from x over a ramp to a level top at height h that lasts until x2, then down again.
function raise(x, up, x2, down, h) {
  if (!LAND) LAND = new Float32Array(Math.ceil(LW / 4) + 2);
  for (let i = Math.max(0, Math.floor(x / 4)); i <= Math.min(LAND.length - 1, Math.ceil((x2 + down) / 4)); i++) {
    const q = i * 4, k = Math.max(0, Math.min(1, q < x + up ? (q - x) / up : q > x2 ? 1 - (q - x2) / down : 1));
    LAND[i] = Math.max(LAND[i], h * k * k * (3 - 2 * k));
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
    if (p.plunge) { p.plunge = 0; sh = 7; SFX.land(2); burst(p.x, L.y - 4, 14, "#e0b030"); resolveAttack(true); }
    else if (p.vy > 3) { p.ld = 6; SFX.land(1); }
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
  L.loot.taken = 1; dailyAdd(60);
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

// ===== The land =====
// Everything in the game moves on one flat floor, G. Hills only lift the picture: whatever stands at x is drawn lift(x) higher.
// So a slope never changes a fight, and every attack that runs along the floor follows the ground. Pits are real gaps in that floor.
var LAND = null;      // heights every 4 units, or null where the land is flat
var pits = [];        // [from, to]
function lift(x) {
  if (!LAND) return 0;
  const i = Math.max(0, Math.min(LAND.length - 1.001, x / 4)), k = i | 0;
  return LAND[k] + (LAND[k + 1] - LAND[k]) * (i - k);
}
function pitAt(x) { for (const q of pits) if (x > q[0] && x < q[1]) return q; return null; }
function pitNear(x, m) { for (const q of pits) if (x > q[0] - m && x < q[1] + m) return q; return null; }
// The nearest solid ground to x, m units clear of any pit.
function offPit(x, m = 12) { for (const q of pits) if (x > q[0] - m && x < q[1] + m) return x - q[0] < q[1] - x ? q[0] - m : q[1] + m; return x; }

// ---------- falling ----------
let pitFade = 0;   // a blink of darkness while Dante climbs back out
// Called when Dante's feet are at or below the floor line. Returns 1 while there is no floor under him.
function pitStepP() {
  const q = pitAt(p.x);
  if (!q && !(p.pit && p.y > G + 12)) { p.pit = null; p.safeX = offPit(p.x, 22); return 0; }
  if (p.y > G + 6) p.pit = p.pit || q;
  if (p.y > G + 84) pitOut();
  return 1;
}
function pitOut() {
  if (caiPitFall()) return;   // the hole under the bones (src/achilles.js)
  if (achPitFall()) return;   // the flashing hole of Achilles (src/achilles.js)
  const q = p.pit || pitAt(p.x), d = Math.max(8, Math.round(p.mhp * 0.1)), x = p.safeX || offPit(p.x, 22);
  hitless = 0; p.hp = Math.max(1, p.hp - d);   // it never takes the last of him
  Object.assign(p, { pit: null, plunge: 0, atk: 0, roll: 0, x, y: G, vx: 0, vy: 0, inv: 90, hs: 12, onL: null, f: q && q[0] < x ? -1 : 1 });
  pitFade = 22; sh = Math.max(sh, 8); SFX.hurt(); haptic(40);
  burst(x, G - 6, 14, WC[ci].dust, "dust"); burst(x, G - 14, 6, "#c22");
  fx.push({ x, y: G - 56, vx: 0, vy: -0.8, l: 46, c: "#ff8a7a", t: "-" + d });
}
// Foes stop at the edge of a pit, or leap it when Dante is on the other side. Knocked over the edge, they fall and do not come back.
const pitProof = e => e.boss || e.hv || e.t === "wraith" || e.perch || e.fell || e.dead || e.leap || e.lift;
function pitFoes() {
  if (!pits.length) return;
  for (const e of en) {
    if (e.edge > 0) e.edge--;
    if (e.y < G || pitProof(e)) continue;
    const q = pitAt(e.x); if (!q) continue;
    const s = e.x - q[0] < q[1] - e.x ? -1 : 1, near = s < 0 ? q[0] : q[1];
    if ((Math.abs(e.x - near) < 10 || e.qry) && !(e.hurtT > 0 || e.st > 0)) {   // a hunted one never ends the hunt by a false step of his own
      e.x = near + s; e.chg = 0;
      e.edgeT = e.edge > 0 ? (e.edgeT || 0) + 1 : 0; e.edge = 3;
      const over = s < 0 ? q[1] + 16 : q[0] - 16;
      if (e.edgeT > (e.heavy || e.t === "brute" ? 46 : 16) && (p.x - e.x) * s < 0 && !e.mk && !(e.wu > 0)) { e.edgeT = 0; foeLeap(e, over, 34); }
    } else { e.fell = 1; e.vy = Math.max(1, e.vy || 0); e.pitQ = q; e.wu = 0; e.ak = 0; if (e.nx) npInterrupt(e); }
  }
}
function stepFell(e) {
  e.vy += 0.5; e.y += e.vy; e.m = "hurt"; e.ps = "hurt"; e.hurtT = 4; e.x = Math.max(e.pitQ[0] + 8, Math.min(e.pitQ[1] - 8, e.x));
  if (e.y > G + 96) { fx.push({ x: e.x, y: G - 18, vx: 0, vy: -0.6, l: 44, c: "#ffd86a", t: "FELL" }); burst(e.x, G + 30, 8, WC[ci].dust, "dust"); e.cause = "pit"; kill(e); }
}
// A leap in an arc to x: over a pit, over Dante, down from a ledge. A blow in mid-air ends it.
function foeLeap(e, x, h) { const d = Math.abs(x - e.x); e.leap = { x0: e.x, y0: e.y, x1: Math.max(16, Math.min(LW - 16, x)), t: 0, T: Math.round(20 + d / 6), h: h + d * 0.08 }; e.f = Math.sign(x - e.x) || e.f; e.wu = 0; burst(e.x, e.y - 3, 4, WC[ci].dust, "dust"); }
function stepLeap(e) {
  const q = e.leap;
  if (e.st > 0 || e.hurtT > 6) { e.leap = null; e.vy = Math.min(e.vy || 0, -1); e.vx = 0; return 0; }
  const k = ++q.t / q.T; e.x = q.x0 + (q.x1 - q.x0) * k; e.y = q.y0 + (G - q.y0) * k - Math.sin(k * Math.PI) * q.h; e.m = "walk"; e.ps = "walk";
  if (k >= 1) { e.leap = null; e.y = G; e.vy = 0; e.vx = 0; e.sq = 12; if (e.hurtT > 0) e.hurtT = 0; burst(e.x, G - 3, e.heavy || e.t === "brute" ? 9 : 4, WC[ci].dust, "dust"); if (e.heavy || e.t === "brute") { sh = Math.max(sh, 4); quake(e.x, 0.6); SFX.land(); } }
  return 1;
}

// ---------- the look of a pit ----------
const PIT_PAL = ["soul", "blood", "venom", "gold", "fire", "fire", "blood", "venom", "ice"];
const pitWall = s => wCache("pitw" + ci + s, 14, 100, c => {
  const [top, face, body, dark] = WC[ci].led, r = wRng(ci * 31 + s), at = x => s > 0 ? x : 14 - x;
  for (const [w, col] of [[11, dark], [8, body], [4.4, face]]) { c.fillStyle = col; c.beginPath(); c.moveTo(at(0), 0); for (let y = 0; y <= 100; y += 7) c.lineTo(at(w * (1 - y / 190) * (0.7 + r() * 0.5)), y + r() * 3); c.lineTo(at(0), 100); c.fill(); }
  const g = c.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, "#00000000"); g.addColorStop(0.7, "#000000aa"); g.addColorStop(1, "#000000ee"); c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, 0, 14, 100);
});
const pitDeep = () => wCache("pitd" + ci, 4, 100, c => { const g = c.createLinearGradient(0, 0, 0, 100), d = WC[ci].led[3]; g.addColorStop(0, "#000000cc"); g.addColorStop(0.25, d); g.addColorStop(0.62, "#050203"); g.addColorStop(1, "#050203"); c.fillStyle = g; c.fillRect(0, 0, 4, 100); }, 1);
const pitDark = () => wCache("pitk", 4, 80, c => { const g = c.createLinearGradient(0, 0, 0, 80); g.addColorStop(0, "#04020300"); g.addColorStop(0.5, "#040203cc"); g.addColorStop(1, "#040203"); c.fillStyle = g; c.fillRect(0, 0, 4, 80); }, 1);
function pitLip(x, y, s, c) {
  const [top, face, body, dark] = WC[ci].led;
  X.fillStyle = dark; X.beginPath(); X.moveTo(x + s * 15, y - 1); X.lineTo(x - s * 3, y - 1); X.lineTo(x - s * 1, y + 6); X.lineTo(x + s * 4, y + 8); X.lineTo(x + s * 9, y + 5); X.lineTo(x + s * 15, y + 5); X.fill();
  X.fillStyle = body; X.beginPath(); X.moveTo(x + s * 14, y - 1); X.lineTo(x - s * 2.4, y - 1); X.lineTo(x, y + 4.6); X.lineTo(x + s * 6, y + 5.4); X.lineTo(x + s * 14, y + 3.4); X.fill();
  X.fillStyle = face; X.fillRect(Math.min(x - s * 2.4, x + s * 14), y - 1.4, 16.4, 2.2);
  X.fillStyle = top; X.fillRect(Math.min(x - s * 2.4, x + s * 12), y - 2, 14.4, 1.3);
  X.globalAlpha = 0.55; X.fillStyle = c; X.fillRect(s < 0 ? x + 1.6 : x - 2.8, y - 1.4, 1.2, 6.5); X.globalAlpha = 1;
}
function drawPits(front) {
  for (const [a, b] of pits) {
    if (b < cam - 20 || a > cam + W + 20) continue;
    const y = G - lift(a), w = b - a;
    if (front) { X.drawImage(pitDark(), a, y + 4, w, 80); continue; }   // whoever falls sinks into the dark
    X.drawImage(pitDeep(), a - 1, y - 2, w + 2, 100);
    const pal = PIT_PAL[ci], c = LIGHT_C[pal], hot = pal === "fire" || pal === "blood" || pal === "gold";
    glow(a + w / 2, H - 2, w * 0.9, c, 0.5 + 0.1 * Math.sin(tm / 14 + a));
    if (hot) for (let i = 0; i < w / 13; i++) flame(a + 8 + i * 13, H + 6, 17 + 6 * Math.sin(i * 2.3 + a), pal, i * 5 + a);
    else { X.fillStyle = WC[ci].led[1]; X.beginPath(); for (let i = 0; i < w / 9; i++) { const q = a + 3 + i * 9; X.moveTo(q, H + 4); X.lineTo(q + 4.5, H - 13 - ((i * 7 + a) % 5) * 1.8); X.lineTo(q + 9, H + 4); } X.fill(); }
    X.drawImage(pitWall(1), a - 1, y, 14, 100); X.drawImage(pitWall(0), b - 13, y, 14, 100);
    for (const [x, s] of [[a, -1], [b, 1]]) pitLip(x, y, s, c);   // a bright broken edge, so that a gap is seen at a glance
  }
}

// What a body at x would land on, falling from y: the nearest ledge below it or the floor (far below when there is a pit).
function landUnder(x, y) {
  let g = pitAt(x) ? 999 : G;
  for (const L of ledges) if (x >= L.x && x <= L.x + L.w && L.y >= y - 1 && L.y < g) g = L.y;
  return g;
}
// The surface between two points, as [x, y, x, y] pieces from left to right; a gap between two pieces is a pit.
function landSegs(a, b) {
  if (!LAND && !pits.length) return [[a, G, b, G]];
  const out = [], cut = pits.filter(q => q[1] > a && q[0] < b);
  const add = (u, v) => {
    for (let x = u; x < v - 0.01;) {
      let e = Math.min(v, (Math.floor(x / 8) + 1) * 8);
      while (e < v && Math.abs(lift(e) - lift(x)) < 0.01 && Math.abs(lift(Math.min(v, e + 8)) - lift(x)) < 0.01) e = Math.min(v, e + 8);
      out.push([x, G - lift(x), e, G - lift(e)]); x = e;
    }
  };
  let x = a;
  for (const [u, v] of cut) { if (u > x) add(x, u); x = Math.max(x, v); }
  if (x < b) add(x, b);
  return out;
}

function drawLedges() {
  const w = worldBuild();
  for (const L of ledges) {
    if (L.x + L.w < cam - 20 || L.x > cam + W + 20) continue;
    const up = lift(L.x + L.w / 2);
    X.save(); X.translate(0, -up + (L.dip || 0));
    for (const cx of [L.x + 8, L.x + L.w - 8]) drawChain(cx, L.y - 200, L.y, L.sw || 0);
    X.save(); X.globalAlpha = 0.3; X.fillStyle = "#000"; X.beginPath(); X.ellipse(L.x + L.w / 2, L.y + 17, L.w * 0.46, 3, 0, 0, 7); X.fill(); X.restore();
    X.drawImage(w.ledge, ((L.x * 7) % 90 | 0) * w.res, 0, L.w * w.res, 24 * w.res, L.x, L.y - 4, L.w, 24);
    X.fillStyle = w.Q.led[0]; X.fillRect(L.x - 1, L.y - 1, 4, 4); X.fillRect(L.x + L.w - 3, L.y - 1, 4, 4);
    if (L.loot && !L.loot.taken) {
      const cx = L.x + L.w / 2, bob = Math.sin(tm / 14) * 1.5;
      glow(cx, L.y - 8, 24, "#ffd86a", 0.5 + 0.15 * Math.sin(tm / 9));
      X.fillStyle = "#4a2e1e"; X.fillRect(cx - 7, L.y - 10 + bob, 14, 10);
      X.fillStyle = "#c9a227"; X.fillRect(cx - 7, L.y - 10 + bob, 14, 2); X.fillRect(cx - 1, L.y - 8 + bob, 2, 4);
      X.fillStyle = "#ffe07a"; X.fillRect(cx - 5, L.y - 12 + bob, 2, 2); X.fillRect(cx + 2, L.y - 13 + bob, 2, 2);
    }
    X.restore();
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

// A hanging chain, stamped from one picture: up from (x1, y1) to (x0, y0), never further than the top of the frame.
const chainPic = () => wCache("chain" + ci, 6, 100, c => { c.strokeStyle = WC[ci].led[2]; c.lineWidth = 0.9; for (let i = 0; i < 20; i++) { c.beginPath(); c.ellipse(3, i * 5 + 2.5, i & 1 ? 1.5 : 0.7, 2.7, 0, 0, 7); c.stroke(); } }, 4);
function chainTo(x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0), cv = chainPic();
  X.save(); X.translate(x1, y1); X.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
  for (let d = 0; d < len; d += 100) { const h = Math.min(100, len - d); X.drawImage(cv, 0, (100 - h) * 4, 24, h * 4, -3, -d - h, 6, h); }
  X.restore();
}
function drawChain(x, y0, y1, sw) {   // sw swings its middle to one side
  const top = Math.max(y0, -camY - 8 + lift(x));
  if (top >= y1) return;
  if (Math.abs(sw) < 0.3) { chainTo(x, top, x, y1); return; }
  const m = y1 - (y1 - y0) * 0.36;
  if (top < m) { chainTo(x + sw * 0.5 * (m - top) / (m - y0), top, x + sw, m); chainTo(x + sw, m, x, y1); } else chainTo(x + sw, top, x, y1);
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
    drawAsk("use", "Cursed path: fiercer foes, double coins", x, top - 6, "#e0b0ff");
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
  X.save(); X.textAlign = "center"; X.font = FONT(9);
  X.fillStyle = ok ? (s <= 10 && (tm & 16) ? "#ff7050" : "#ffd86a") : "#7a6a6a";
  X.fillText(ok ? `Timed Door ${(s / 60) | 0}:${String(s % 60).padStart(2, "0")}` : "Timed Door closed", W / 2, 16);
  X.restore();
}
