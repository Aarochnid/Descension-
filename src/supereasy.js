// ===== Super Easy: the Angel comes down =====
// A difficulty of its own. Dante is replaced by the Angel: he cannot be hurt, kills what he touches in one blow, flies, and has two skills,
// Wave Slash and Flash of Light. Everything of it lives here; the other files only ask seOn() in a few places and hand over.
// Hooks: engine.js (hurt, stepP, load), render.js (dPa, kit HUD, gate, world and screen layers), story.js (taleOn, tellBefore), finale.js (tellEnd),
// loadout.js (openSkillModal, drawKitHud), lucifer.js (dsLuc, lucFx), sprites.js (ws).

function seOn() { return diff === "supereasy"; }
function sePlain(s) { return String(s || "").replace(/\s*·\s*Phase [IV]+/g, ""); }   // a guardian's phases are never named (every mode)

DIFFS.supereasy = {
  n: "Super Easy",
  d: "The Angel comes down · cannot be hurt · flies · one blow kills",
  dmgIn: 0, dmgOut: 99, coinM: 1, keepStored: 1, grabEase: 1,
  enemyHp: 0.5, enemySpeed: 0.8, enemyPoise: 0.5, bossHp: 1, bossHpArg: 1, bossSpeed: 0.8, attackCooldown: 1.6, parryStagger: 1
};
if (!DIFF_ORDER.includes("supereasy")) DIFF_ORDER.unshift("supereasy");

const SE_SWORD = { ...SWD, k: "angelsword", rk: "angelsword", n: "Sword of Light", d: 999, r: 70, cd: 12, c: "#ffb347", hr: 1 };
const SE = { fly: 0, fast: 0, glide: 0, hold: 0, dh: 0, atk: 0, atkHit: 0, pose: "idle", pf: 0, fl: 0, flCd: 0, wvCd: 0, wv: 0, gOpen: 0, prevW: null, ash: [], waves: [], t: 0, lk: 1.45, end: 0 };
const SE_LK = 1.45;   // how much bigger Lucifer is drawn

// ---------- the setup that load() calls ----------
function seSync() {
  if (seOn()) {
    if (p.w !== SE_SWORD) { SE.prevW = p.w; p.w = SE_SWORD; }
    p.hp = p.mhp; p.vx = 0; p.vy = 0; p.y = G - 40; p.x = Math.min(p.x, 60);
    Object.assign(SE, { fly: 0, fast: 0, glide: 0, hold: 0, dh: 0, atk: 0, fl: 0, flCd: 0, wvCd: 0, wv: 0, gOpen: 0, ash: [], waves: [], end: 0 });
  } else if (p.w === SE_SWORD) p.w = SE.prevW || SWD;
}

// ---------- the Angel drawn ----------
const SEC = { robe: "#f4eee8", shade: "#cdbfbb", red: "#b3202c", dred: "#7a1420", gold: "#e8c04a", dgold: "#a9842a", wing: "#f8e8d2", pink: "#ecb4b4", fl1: "#ff9a2a", fl2: "#ffd47a", grey: "#8d909a", void: "#2a1c26" };

function seFeather(c, x, y, ang, len, w, tip) {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  const leaf = (L, W, col) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(x + nx * W * 0.5, y + ny * W * 0.5);
    c.quadraticCurveTo(x + dx * L * 0.7 + nx * W, y + dy * L * 0.7 + ny * W, x + dx * L, y + dy * L);
    c.quadraticCurveTo(x + dx * L * 0.7 - nx * W, y + dy * L * 0.7 - ny * W, x - nx * W * 0.5, y - ny * W * 0.5); c.closePath(); c.fill();
  };
  leaf(len * 0.86, w, SEC.wing); leaf(len * 0.6, w * 0.55, SEC.pink);
  const a = len * 0.72, b = len * (1.02 + tip * 0.07), w2 = w * 0.62;   // the flame at the end of the feather
  c.fillStyle = SEC.fl1; c.beginPath(); c.moveTo(x + dx * a + nx * w2 * 0.5, y + dy * a + ny * w2 * 0.5); c.lineTo(x + dx * b, y + dy * b); c.lineTo(x + dx * a - nx * w2 * 0.5, y + dy * a - ny * w2 * 0.5); c.closePath(); c.fill();
  c.fillStyle = SEC.fl2; c.beginPath(); c.moveTo(x + dx * a + nx * w * 0.22, y + dy * a + ny * w * 0.22); c.lineTo(x + dx * (b - len * 0.1), y + dy * (b - len * 0.1)); c.lineTo(x + dx * a - nx * w * 0.22, y + dy * a - ny * w * 0.22); c.closePath(); c.fill();
}
function seWings(c, o, six) {   // two pairs, seen from the front; o.wing -1..1 lifts them, o.fr flickers the flames
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {   // the lower pair, swept back and down
      const th = (-0.15 - i * 0.2 + (o.w2 ?? o.wing) * 0.35) + Math.sin((o.ph || 0) - i * 0.3) * 0.05, ang = Math.atan2(-Math.sin(th), s * Math.cos(th));
      seFeather(c, s * 4, -22, ang, 34 - i * 2.2, 5.6, (o.fr + i) & 1);
    }
    for (let i = 0; i < 7; i++) {   // the upper pair, swept up
      const th = 0.45 + i * 0.16 + o.wing * 0.5 + Math.sin((o.ph || 0) - i * 0.3) * 0.06, ang = Math.atan2(-Math.sin(th), s * Math.cos(th));
      seFeather(c, s * 5, -30, ang, 42 - i * 2.6, 6.2, (o.fr + i + 1) & 1);
    }
  }
}
function seFlame(c, x, y, dx, dy, fr, big) {   // a little flame at a point of the blade
  const nx = -dy, ny = dx, h = (5 + (fr & 1) * 2) * big;
  c.fillStyle = SEC.fl1; c.beginPath(); c.moveTo(x + nx * 2, y + ny * 2); c.lineTo(x + dx * h + nx * 0.6, y + dy * h + ny * 0.6); c.lineTo(x - nx * 2, y - ny * 2); c.closePath(); c.fill();
}
function seSwordDraw(c, hx, hy, a, fr, len = 30) {   // the hand at (hx, hy); a = 0 is straight up, positive leans forward
  const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, g = 3;
  ln(c, hx - dx * 3, hy - dy * 3, hx + dx * g, hy + dy * g, 2, SEC.dgold);                                   // the grip
  const bx = hx + dx * g, by = hy + dy * g;
  for (const [w, col, L] of [[5.4, SEC.fl1, len], [3.4, SEC.fl2, len - 1.5], [1.6, "#fffbe8", len - 3]]) {   // the flaming blade: orange, gold, white heart
    c.fillStyle = col; c.beginPath(); c.moveTo(bx + nx * w * 0.5, by + ny * w * 0.5); c.lineTo(bx + dx * L + nx * w * 0.45, by + dy * L + ny * w * 0.45);
    c.lineTo(bx + dx * (L + 1.5), by + dy * (L + 1.5)); c.lineTo(bx + dx * L - nx * w * 0.45, by + dy * L - ny * w * 0.45); c.lineTo(bx - nx * w * 0.5, by - ny * w * 0.5); c.closePath(); c.fill();
  }
  for (let i = 0; i < 4; i++) seFlame(c, bx + dx * (6 + i * 7) + nx * 2.6 * (i & 1 ? -1 : 1), by + dy * (6 + i * 7) + ny * 2.6 * (i & 1 ? -1 : 1), dx, dy, fr + i, 1);
  ln(c, bx - nx * 6, by - ny * 6, bx + nx * 6, by + ny * 6, 2.2, SEC.gold);                                      // the cross guard
  rc(c, SEC.gold, bx + nx * 6 - 1, by + ny * 6 - 1, 2, 2); rc(c, SEC.gold, bx - nx * 6 - 1, by - ny * 6 - 1, 2, 2);
  c.fillStyle = SEC.red; c.beginPath(); c.arc(bx, by, 1.2, 0, 7); c.fill();
  c.fillStyle = SEC.grey; c.beginPath(); c.arc(hx, hy, 3, 0, 7); c.fill();                                          // the gauntlet
  c.fillStyle = "#b9bbc4"; c.beginPath(); c.arc(hx - 0.6, hy - 0.8, 1.5, 0, 7); c.fill();
}

// every pose is a handful of numbers
function sePar(pose, fr) {
  const T = Math.PI * 2;
  switch (pose) {
    case "idle": { const ph = fr / 8 * T, s = Math.sin(ph); return { bob: s * 1, wing: s * 0.3, w2: Math.sin(ph - 0.9) * 0.3, ph, sw: 0.28, lean: 0, legs: 0, cape: s * 2, arm: 1 }; }
    case "run": { const s = Math.sin(fr / 6 * T); return { bob: Math.abs(s) * -1.6, wing: -0.7 + s * 0.15, sw: 0.7, lean: 3, legs: s, cape: -5 + s * 2, arm: 1, rot: 0.1 }; }
    case "jump": { const ph = fr / 4 * T, s = Math.sin(ph); return { bob: 0, wing: 0.75 + s * 0.25, w2: 0.5 + Math.sin(ph - 0.9) * 0.25, ph, sw: 0.3, lean: 1, legs: 0, tuck: 1, cape: -3, arm: 1 }; }
    case "fly": { const ph = fr / 8 * T, s = Math.sin(ph); return { bob: s * 1.5, wing: s * 0.95, w2: Math.sin(ph - 0.9) * 0.8, ph, sw: 0.4, lean: 2, legs: 0, trail: 1, cape: -4 + s * 2, arm: 1, rot: 0.2 }; }
    case "fast": { const ph = fr / 4 * T; return { bob: 0, wing: -0.85 + Math.sin(ph) * 0.12, w2: -0.8 + Math.sin(ph - 0.8) * 0.12, ph, sw: 0.15, lean: 0, legs: 0, trail: 1, cape: -9, arm: 1, rot: 1.3, streak: 1 }; }
    case "dash": return { bob: 0, wing: -0.8, sw: 1.35, lean: 4, legs: 0, trail: 1, cape: -9, arm: 1, rot: 0.75 };
    case "atk": { const k = fr / 5; return { bob: 0, wing: -0.3 + Math.sin(k * 3.14) * 1.1, w2: -0.4 + Math.sin(k * 3.14) * 0.7, ph: fr * 0.5, sw: [-1.3, 0.6, 1.57, 1.8, 1.7, 1.5][fr], hx: [-4, 2, 12, 19, 17, 11][fr], hy: [-30, -27, -24, -23, -24, -25][fr], lean: [-3, 0, 5, 7, 6, 3][fr], legs: 0, cape: -3 - k * 5, arm: 1, rot: [-0.08, 0.02, 0.2, 0.28, 0.24, 0.15][fr], flare: fr === 3 ? 1 : 0 }; }
    case "atkv": { const k = fr / 5; return { bob: [0, -1, -1, 1, 2, 1][fr], wing: [0.2, 0.9, 0.9, -0.2, -0.5, 0][fr], w2: [0, 0.6, 0.6, -0.3, -0.5, -0.1][fr], ph: fr * 0.5, sw: [-0.5, -0.2, 0.7, 1.7, 2.6, 2.7][fr], hx: [2, 4, 8, 13, 15, 12][fr], hy: [-46, -52, -40, -30, -22, -24][fr], lean: [-2, -1, 2, 5, 6, 4][fr], legs: 0, cape: -2 - k * 6, arm: 1, rot: [-0.06, -0.1, 0.05, 0.22, 0.3, 0.2][fr], flare: fr === 4 ? 1 : 0 }; }
    case "wave": return { bob: 0, wing: 0.7 + fr * 0.1, sw: [-2.0, 1.4, 1.7][fr] ?? 1.5, lean: [-2, 5, 6][fr] ?? 0, legs: 0, cape: -4, arm: 1, rot: [-0.08, 0.18, 0.2][fr] ?? 0, flare: fr };
    case "flash": return { bob: -fr * 1.2, wing: 1, sw: 0.05, lean: 0, legs: 0, cape: 2, arm: 1, up: 1, flare: fr + 1 };
  }
  return sePar("idle", 0);
}
function seAngelPaint(c, pose, fr) {
  const o = sePar(pose, fr); o.fr = fr;
  c.save();
  if (o.rot) { c.translate(0, -22); c.rotate(o.rot); c.translate(0, 22); }
  const by = o.bob || 0;
  c.translate(0, by);
  seWings(c, o);
  // the cape, red-hemmed and tattered, hangs behind the robe
  const cp = o.cape || 0;
  pg(c, SEC.dred, -8, -31, 8, -31, 12 + cp, -2, 9 + cp, -5, 6 + cp, -1, 3 + cp, -4, 0 + cp, -1, -4 + cp, -4, -7 + cp, -1, -12 + cp, -2);
  // legs and feet
  const L = o.legs || 0, tuck = o.tuck ? 5 : 0, tr = o.trail ? -3 : 0;
  ln(c, -3, -9, -3 + L * 4 + tr, -1 - tuck, 3.6, SEC.shade); ln(c, 3, -9, 3 - L * 4 + tr, -1 - (o.tuck ? 3 : Math.max(0, L) * 3), 3.6, SEC.shade);
  rc(c, SEC.grey, -5 + L * 4 + tr, -2 - tuck, 5, 2.4); rc(c, SEC.grey, 1 - L * 4 + tr, -2 - (o.tuck ? 3 : Math.max(0, L) * 3), 5, 2.4);
  // the robe, a red cross down the chest
  const lean = o.lean || 0;
  pg(c, SEC.robe, -7 + lean * 0.4, -32, 7 + lean * 0.4, -32, 10 + lean * 0.1, -3, 6, -1, 0, -3, -6, -1, -10, -3);
  pg(c, SEC.shade, -7 + lean * 0.4, -32, -3, -32, -5, -3, -10, -3);
  rc(c, SEC.red, -1.2 + lean * 0.25, -31, 2.4, 25); rc(c, SEC.red, -4.5 + lean * 0.25, -26, 9, 2.2);
  pg(c, SEC.red, -10, -4, 10, -4, 10.4, -2, 6, -1, 0, -3, -6, -1, -10.4, -2);
  rc(c, SEC.gold, -7, -15, 14, 1.4);                                                                         // a belt of gold
  // the scarf: a red band and a tail that flows back
  rc(c, SEC.red, -6 + lean * 0.4, -33, 12, 3);
  const sc = (o.cape || 0) - 3; pg(c, SEC.red, -5, -32, -2, -30, -9 + sc, -27, -14 + sc, -29, -10 + sc, -33);
  // the hood: a white shell, a dark hollow, no face
  const hx = lean * 0.5;
  c.fillStyle = SEC.robe; c.beginPath(); c.ellipse(hx, -38, 7, 8, 0, 0, 7); c.fill();
  pg(c, SEC.robe, hx - 7, -38, hx, -49, hx + 7, -38);
  c.fillStyle = SEC.shade; c.beginPath(); c.ellipse(hx - 3, -37, 3, 6, 0, 0, 7); c.fill();
  c.fillStyle = SEC.void; c.beginPath(); c.ellipse(hx + 1.6, -37.5, 3.6, 5, 0, 0, 7); c.fill();
  // the halo and its cross
  c.strokeStyle = SEC.gold; c.lineWidth = 1.4; c.beginPath(); c.ellipse(hx, -52, 7, 2.2, 0, 0, 7); c.stroke();
  rc(c, SEC.gold, hx - 0.6, -59, 1.2, 5); rc(c, SEC.gold, hx - 2, -57.4, 4, 1.2);
  // the free arm
  if (o.up) { ln(c, -6, -29, -10, -42, 3.2, SEC.robe); c.fillStyle = SEC.grey; c.beginPath(); c.arc(-10, -43, 3, 0, 7); c.fill(); }
  else { ln(c, -6, -29, -9 + (o.legs || 0) * 3, -20, 3.2, SEC.robe); c.fillStyle = SEC.grey; c.beginPath(); c.arc(-9 + (o.legs || 0) * 3, -19, 2.6, 0, 7); c.fill(); }
  // the sword arm and the sword
  const sa = Math.max(-1.2, Math.min(1.6, o.sw * 0.7 + 0.3)), sx = 6 + lean * 0.3, sy = -29, hx2 = o.hx != null ? o.hx : sx + Math.sin(sa) * 11, hy2 = o.hy != null ? o.hy : sy - Math.cos(sa) * 11 + 4;
  if (o.up) { ln(c, 6, -29, 10, -42, 3.2, SEC.robe); seSwordDraw(c, 10, -43, 0.1, fr, 30); }
  else { ln(c, sx, sy, hx2, hy2, 3.4, SEC.robe); seSwordDraw(c, hx2, hy2, o.sw, fr, 30); }
  if (o.flare) { c.globalAlpha = 0.5; c.fillStyle = "#fff2c0"; c.beginPath(); c.arc(0, -30, 5 + o.flare * 4, 0, 7); c.fill(); c.globalAlpha = 1; }
  c.restore();
}
const seSpr = (pose, fr) => mkSprite("SE" + pose + fr, 150, 130, 75, 112, c => { seAngelPaint(c, pose, fr); return [0, 0]; }, { hi: 1.12, lo: 0.78, out: [48, 22, 30], white: "rgba(255,246,226,0.85)" });
const SE_FR = { idle: 8, run: 6, jump: 4, fly: 8, fast: 4, dash: 1, atk: 6, atkv: 6, wave: 3, flash: 3 };
function seDrawAt(x, y, f, pose, fr, k = 1, al = 1) {   // the Angel anywhere, for the cutscenes too
  const s = seSpr(pose, fr % SE_FR[pose]);
  X.save(); if (al < 1) X.globalAlpha *= al; X.translate(x | 0, y | 0); X.scale(f * k, k); blit(X, s, -75, -112, 0); X.restore();
}

// the sword's icon in the slot, a blade rising to the right
function seSwordIcon(c) {
  ln(c, 14, 52, 42, 22, 6, SEC.fl1); ln(c, 14, 52, 42, 22, 3, SEC.fl2); ln(c, 16, 50, 40, 24, 1.2, "#fffbe8");
  ln(c, 14, 28, 26, 40, 3, SEC.gold); ln(c, 10, 52, 8, 56, 3, SEC.dgold); c.fillStyle = SEC.red; c.beginPath(); c.arc(8, 57, 2, 0, 7); c.fill();
  seFlame(c, 36, 20, 0.6, -0.8, 0, 1.6); seFlame(c, 44, 30, 0.8, -0.6, 1, 1.4);
}

// ---------- ash, light and the world layer ----------
function seAshAt(e) {
  const h = Math.max(20, e.h || 30), w = Math.max(14, (e.w || 24));
  for (let i = 0; i < 18; i++) SE.ash.push({ x: e.x + (R() - 0.5) * w, y: e.y - R() * h, vx: (R() - 0.5) * 0.8, vy: -0.3 - R() * 1.1, l: 50 + R() * 50, m: 100, s: 1 + R() * 1.6, c: R() < 0.5 ? "#ffd89a" : "#fff1d0" });
}
function seKill(e) {   // a foe is taken apart into ash: whatever it would leave behind is left, but no body
  if (e.dead || (e.luc && e.ent)) return 0;
  if (e.luc && e.ph === 1) e.ph = 2;
  const nb = bodies.length;
  seAshAt(e);
  for (let i = 0; i < 8 && !e.dead; i++) { e.hp = 0; kill(e); }
  if (!e.dead) e.dead = 1;
  if (bodies.length > nb) bodies.length = nb;
  return 1;
}
const seNear = (e, x0, x1, y0, y1) => e.x + 12 > x0 && e.x - 12 < x1 && e.y + 8 > y0 && e.y - (e.h || 30) - 8 < y1;
function seSweep(x0, x1, y0, y1) { let n = 0; for (const e of en) if (!e.dead && seNear(e, x0, x1, y0, y1)) n += seKill(e); return n; }

function seDrawWorld() {
  for (const a of SE.ash) {
    X.globalAlpha = Math.min(1, a.l / 40) * 0.9; X.fillStyle = a.c; X.fillRect(a.x | 0, a.y | 0, a.s > 1.8 ? 2 : 1, a.s > 1.8 ? 2 : 1);
  }
  X.globalAlpha = 1;
  X.save(); X.globalCompositeOperation = "lighter";
  for (const w of SE.waves) {   // a crescent of light that leans into the way it goes
    const g = X.createRadialGradient(w.x, w.y - 26, 2, w.x, w.y - 26, 40); g.addColorStop(0, "#fff8dcdd"); g.addColorStop(0.4, "#ffd47a66"); g.addColorStop(1, "#ffb34700");
    X.fillStyle = g; X.fillRect(w.x - 42, w.y - 70, 84, 88);
    X.fillStyle = "#fffbe8"; X.beginPath(); X.ellipse(w.x, w.y - 26, 7, 28, 0, w.f > 0 ? -1.2 : Math.PI - 1.2, w.f > 0 ? 1.2 : Math.PI + 1.2); X.ellipse(w.x - w.f * 7, w.y - 26, 8, 26, 0, w.f > 0 ? 1.2 : Math.PI + 1.2, w.f > 0 ? -1.2 : Math.PI - 1.2, true); X.fill();
  }
  if (SE.atk > 0 || SE.wv > 0) {   // the stroke: a long flat crescent across, or a tall one down
    const k = SE.wv > 0 ? 1 - SE.wv / 16 : 1 - SE.atk / 14, a = Math.max(0, Math.sin(Math.min(1, Math.max(0, (k - 0.25) / 0.6)) * Math.PI)), f = p.f, vert = SE.atk > 0 && SE.av;
    X.lineCap = "round";
    for (const [w, col, al] of [[7, "#ff9a2a", 0.35], [3.5, "#ffe29a", 0.8], [1.4, "#ffffff", 0.9]]) {
      X.globalAlpha = a * al; X.strokeStyle = col; X.lineWidth = w; X.beginPath();
      if (vert) { const sw = Math.min(1, Math.max(0.05, (k - 0.3) / 0.5)); X.ellipse(p.x + f * 8, p.y - 56, 40, 52, 0, f > 0 ? -2.2 : Math.PI + 2.2 - 3.2 * 0, f > 0 ? -2.2 + sw * 3.2 : Math.PI + 2.2 - sw * 3.2, f < 0); }
      else { const sw = Math.min(1, Math.max(0.05, (k - 0.25) / 0.5)); X.ellipse(p.x + f * 6, p.y - 26, 76, 11, 0, f > 0 ? -2.4 : Math.PI + 2.4, f > 0 ? -2.4 + sw * 3.6 : Math.PI + 2.4 - sw * 3.6, f < 0); }
      X.stroke();
    }
  }
  X.restore(); X.globalAlpha = 1;
}
function seDrawScreen() {   // Flash of Light: soft, warm, and gone before it tires the eyes
  if (SE.fl <= 0) return;
  const q = SE.fl / 44, a = q > 0.86 ? (1 - q) / 0.14 : Math.pow(q / 0.86, 1.6), v = a * a * (3 - 2 * a);
  X.save();
  const g = X.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, 330); g.addColorStop(0, "rgba(255,250,236," + (0.62 * v) + ")"); g.addColorStop(1, "rgba(255,236,196," + (0.4 * v) + ")");
  X.fillStyle = g; X.fillRect(0, 0, W, H); X.restore();
}

// ---------- the HUD: the Angel's two skills ----------
const SE_SK = [{ n: "Wave Slash", g: "≋", c: "#ffe29a", cd: 18 }, { n: "Flash of Light", g: "✦", c: "#ffffff", cd: 60 }];
function seKitHud(x, y) {
  const keys = hands === "touch" ? ["I", "II"] : [cap("sk1"), cap("sk2")];
  for (let i = 0; i < 2; i++) {
    const bx = x + i * 28, sk = SE_SK[i], cd = i ? SE.flCd : SE.wvCd;
    X.fillStyle = "#080405b8"; X.fillRect(bx, y, 24, 24);
    X.strokeStyle = cd > 0 ? "#6a5a3a" : sk.c; X.strokeRect(bx + 0.5, y + 0.5, 24, 24);
    X.fillStyle = sk.c; X.font = "13px Georgia,serif"; X.textAlign = "center"; X.fillText(sk.g, bx + 12, y + 17);
    if (cd > 0) { const f = cd / sk.cd; X.fillStyle = "#000a"; X.fillRect(bx + 1, y + 1 + 23 * (1 - f), 23, 23 * f); }
    X.fillStyle = "#9b8c76"; X.font = FONT(6); X.textAlign = "left"; X.fillText(keys[i], bx + 2, y + 7, 20);
  }
}

// ---------- the gate opens as he comes ----------
function seClear() {   // everything that is not a guardian is gone; the gate can open
  if (boss) return;
  for (const e of en) seKill(e);
  qm = 0; portals = []; cerPend = null;
  if (goal && goal.k !== "slay") goal.done = 1;
}
function seDrawGate() {   // the glory of a door that opens by itself
  if (!gate) { SE.gOpen = 0; return; }
  const t = Math.min(1, SE.gOpen / 50), gx = LW - 24;
  X.save(); X.globalCompositeOperation = "lighter";
  const g = X.createRadialGradient(gx, G - 30, 4, gx, G - 30, 26 + 40 * t); g.addColorStop(0, "rgba(255,244,200," + 0.7 * t + ")"); g.addColorStop(1, "rgba(255,200,120,0)");
  X.fillStyle = g; X.fillRect(gx - 70, G - 100, 140, 120);
  X.globalAlpha = 0.5 * t; X.fillStyle = "#ffe9b0";
  for (let i = -3; i <= 3; i++) { X.beginPath(); X.moveTo(gx, G - 32); X.lineTo(gx + i * 18 - 5, G - 96 * t); X.lineTo(gx + i * 18 + 5, G - 96 * t); X.fill(); }
  X.restore();
}

// ---------- the Angel's step: he replaces stepP in Super Easy ----------
function seStepP() {
  const S = SE; S.t++;
  p.hp = p.mhp; p.grab = null; p.hidden = 0; p.inv = 2;
  for (const k of ["gold", "chill", "shock", "stg", "stun", "guilty", "psn", "brn", "acid", "hs", "pit", "fin", "plunge"]) if (p[k]) p[k] = 0;
  for (const a of S.ash) { a.x += a.vx; a.y += a.vy; a.vy *= 0.985; a.l--; }
  S.ash = S.ash.filter(a => a.l > 0);
  if (S.fl > 0) S.fl--; if (S.flCd > 0) S.flCd--; if (S.wvCd > 0) S.wvCd--; if (S.wv > 0) S.wv--;
  if (gate) S.gOpen++;
  if (p.dc > 0) p.dc--;
  const l = keyAct("left"), r = keyAct("right"), jh = keyAct("jump"), rh = keyAct("roll");
  const on = p.y >= G - 0.01, busy = S.atk > 0 || S.wv > 0;

  // flight: a hold of the jump key lifts, a tap is a jump
  if (prAct("jump")) { S.hold = 0; S.jp = 1; if (on) { p.vy = -8.7; p.y = G - 1; SFX.jump(); } }
  if (jh) S.hold++; else { if (S.fly) S.glide = 1; S.fly = 0; S.hold = 0; S.jp = 0; }
  if (jh && S.hold >= 9 && !S.fast) { if (!S.fly) { S.fly = 1; S.glide = 0; SFX.cast && SFX.cast("light"); } }

  // the dash: a tap dashes at once, a hold of ten steps turns into the flight to the gate
  if (prAct("roll") && p.dc <= 0 && !S.fast) { p.roll = 14; p.dc = 18; S.dh = 0; SFX.roll(); S.atk = 0; }
  if (rh) S.dh++; else { S.dh = 0; if (S.fast) { S.fast = 0; S.glide = 1; p.vx = 0; } }
  if (rh && S.dh >= 10 && !S.fast) { S.fast = 1; p.roll = 0; S.fly = 0; S.glide = 0; SFX.cast && SFX.cast("light"); }

  if (S.fast) {   // straight to the gate, through anything in the way
    const tx = LW - 80, ty = boss ? G - 40 : G - 66, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (!boss) { const t0 = p.x - 36, t1 = Math.min(LW, p.x + 80); seSweep(t0, t1, p.y - 60, p.y + 20); }
    else seSweep(p.x - 30, p.x + 30, p.y - 60, p.y + 20);
    if (d < 14) { S.fast = 0; S.glide = 1; p.x = tx; seClear(); }
    else { const v = Math.min(11, d); p.x += dx / d * v; p.y += dy / d * v; p.f = dx >= 0 ? 1 : -1; }
    p.vx = 0; p.vy = 0;
    for (let i = 0; i < 2; i++) S.ash.push({ x: p.x - p.f * 10 + (R() - 0.5) * 8, y: p.y - 22 + (R() - 0.5) * 20, vx: -p.f * 0.6, vy: (R() - 0.5) * 0.4, l: 22, m: 22, s: 1.4, c: "#ffd47a" });
  } else {
    // the foot work
    let ax = 0;
    if (p.roll > 0) { p.roll--; ax = p.f * 8.5; seSweep(p.x - 26, p.x + 26, p.y - 56, p.y + 12); }
    else if (!busy || S.atk > 6) { ax = (r ? 1 : 0) - (l ? 1 : 0); if (ax) p.f = ax; ax *= S.fly ? 3.4 : 3.1; }
    else ax = ((r ? 1 : 0) - (l ? 1 : 0)) * 1.2;
    p.vx += (ax - p.vx) * (p.roll > 0 ? 0.6 : 0.28);
    p.x += p.vx;
    if (S.fly) { p.vy += (-2.6 - p.vy) * 0.18; if (p.roll > 0) p.vy = 0; }
    else { p.vy += 0.5; const cap = S.glide ? 2.0 : 9; if (p.vy > cap) p.vy = cap; }
    p.y += p.vy;
    if (p.y < 74) { p.y = 74; if (p.vy < 0) p.vy = 0; }
    if (p.y >= G) { p.y = G; p.vy = 0; S.glide = 0; }
  }
  p.x = Math.max(8, Math.min(LW - 8, p.x));

  // the sword: one stroke, and whatever it reaches is gone
  if (prAct("atk") && !busy && p.roll <= 0 && !S.fast) { S.atk = 14; S.atkHit = 0; S.av = S.av ? 0 : 1; S.hist = []; SFX.swing && SFX.swing(); }   // strokes alternate: across, then down
  if (S.atk > 0) {
    S.atk--;
    if (S.atk === 7) {
      const f = p.f, a = f > 0 ? p.x : p.x - 112, b = f > 0 ? p.x + 112 : p.x;
      const n = S.av ? seSweep(f > 0 ? p.x - 22 : p.x - 66, f > 0 ? p.x + 66 : p.x + 22, p.y - 125, p.y + 14) : seSweep(a, b, p.y - 62, p.y + 14);
      if (n) SFX.hit && SFX.hit();
    }
  }
  p.atk = S.atk;

  // Wave Slash: the light goes on until the edge of the trial
  if (prAct("sk1") && S.wvCd <= 0 && !S.fast) {
    S.wvCd = SE_SK[0].cd; S.wv = 16; S.atk = 0; SFX.cast && SFX.cast("light");
    S.waves.push({ x: p.x + p.f * 22, y: p.y, f: p.f });
  }
  for (const w of S.waves) { w.x += w.f * 7; seSweep(w.x - 12, w.x + 12, w.y - 64, w.y + 20); if (R() < 0.5) S.ash.push({ x: w.x - w.f * 4, y: w.y - R() * 52, vx: -w.f * 0.4, vy: -0.2, l: 24, m: 24, s: 1.2, c: "#fff1c0" }); }
  S.waves = S.waves.filter(w => w.x > 0 && w.x < LW);

  // Flash of Light: everything on the screen is ash
  if (prAct("sk2") && S.flCd <= 0 && !S.fast) {
    S.flCd = SE_SK[1].cd; S.fl = 44; S.atk = 0; S.wv = 12; SFX.cast && SFX.cast("light");
    for (const e of en) if (!e.dead && e.x > cam - 30 && e.x < cam + W + 30) seKill(e);
    S.fx = 1;
  }

  // what lies on the ground
  dr = dr.filter(d => {
    if (!d.s) { d.s = 1; if (!d.up) d.x = offPit(d.x, 10); }
    const dd = p.x - d.x, near = Math.abs(dd) < 18 && Math.abs(p.y - (G - (d.up || 0))) < 80;
    if (d.it) { if (near) return lootPick(d) ? 0 : 1; if (Math.abs(dd) < 60) d.x += Math.sign(dd) * 2.4; return 1; }
    if (d.rel) { if (near) { swGrant(d.rel); return 0; } if (Math.abs(dd) < 70) d.x += Math.sign(dd) * 2; return 1; }
    if (d.g) { if (near) { p.gd += d.g; SFX.coin(); return 0; } if (Math.abs(dd) < 90) d.x += Math.sign(dd) * 4; return 1; }
    if (!near) return 1;
    if (d.sc) { takeScroll(); return 0; }
    if (d.o) { SFX.heal(); return 0; }
    return 0;
  });

  // the way on: the gate opens by itself when he is near, and he is drawn to it
  if (!boss && !gate && p.x > LW - 260) seClear();
  if (gate && p.x < LW - 36 && !S.fast && (S.fly || p.x > LW - 260 || lv === 90)) p.x += Math.min(3.4, LW - 34 - p.x);
  if (lv === 90 && boss && !en.length) S.end++;   // the guardian is gone: a moment, and on
  if (S.end > 150 && gate && p.x < LW - 36) p.x = LW - 30;

  if (lv === 90 && S.t % 24 === 0 && en.some(e => e.luc && !e.ent)) sh = Math.max(sh, 2.5);   // the hall shakes under him
  // the picture he is drawn as
  S.pose = S.fast ? "fast" : p.roll > 0 ? "dash" : S.fl > 24 ? "flash" : S.wv > 0 ? "wave" : S.atk > 0 ? (S.av ? "atkv" : "atk") : p.y < G - 2 ? (S.fly ? "fly" : "jump") : Math.abs(p.vx) > 0.6 ? "run" : "idle";
  S.pf++;
  return true;
}

function seDrawAngel() {
  const S = SE, pose = S.pose, n = SE_FR[pose];
  let fr = pose === "atk" || pose === "atkv" ? Math.min(5, (14 - S.atk) * 6 / 14 | 0) : pose === "wave" ? Math.min(2, (16 - S.wv) / 5 | 0) : pose === "flash" ? Math.min(2, (S.fl > 40 ? 0 : S.fl > 32 ? 1 : 2)) : pose === "run" ? (S.pf / 5 | 0) : pose === "fly" ? (S.pf / 4 | 0) : pose === "fast" ? (S.pf / 3 | 0) : pose === "jump" ? (S.pf / 6 | 0) : (S.pf / 8 | 0);
  fr = ((fr % n) + n) % n;
  if (pose === "fast" || pose === "dash") for (const [d, a] of [[34, 0.12], [20, 0.2], [10, 0.3]]) { X.globalAlpha = a; seDrawAt(p.x - p.f * d, p.y, p.f, pose, fr); }
  if (pose === "atk" || pose === "atkv" || pose === "wave") {   // the sprites he leaves behind in a stroke
    const h = S.hist || (S.hist = []); h.push([p.x, p.y, p.f, fr]); if (h.length > 4) h.shift();
    h.slice(0, -1).forEach((q, i, A) => { X.globalAlpha = 0.14 + 0.12 * (i + 1) / A.length; seDrawAt(q[0] - q[2] * (A.length - i) * 2, q[1], q[2], pose, q[3]); });
  } else S.hist = [];
  X.globalAlpha = 1;
  X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(p.x, p.y - 28, 4, p.x, p.y - 28, 44); g.addColorStop(0, "rgba(255,236,190,0.22)"); g.addColorStop(1, "rgba(255,200,120,0)"); X.fillStyle = g; X.fillRect(p.x - 46, p.y - 76, 92, 92); X.restore();
  seDrawAt(p.x, p.y, p.f, pose, fr);
}

// ---------- the cutscenes ----------
function seBack(t, top, bot, glowCol) {   // a dark sky, embers, a glow low down
  const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); X.fillStyle = g; X.fillRect(0, 0, W, H);
  if (glowCol) { const q = X.createRadialGradient(W / 2, H, 10, W / 2, H, 280); q.addColorStop(0, glowCol); q.addColorStop(1, "#0000"); X.fillStyle = q; X.fillRect(0, 0, W, H); }
  X.fillStyle = "#ffb060";
  for (let i = 0; i < 26; i++) { const x = (i * 97 + t * (0.25 + (i % 5) * 0.08)) % W, y = H - ((i * 53 + t * (0.4 + (i % 4) * 0.12)) % H); X.globalAlpha = 0.25 + (i % 3) * 0.15; X.fillRect(x | 0, y | 0, 1.5, 1.5); }
  X.globalAlpha = 1;
}
function seIce(t, cracked) {   // the frozen lake, broken
  X.fillStyle = "#9fc4dc"; X.fillRect(0, 196, W, H - 196);
  X.fillStyle = "#6f98b8"; X.fillRect(0, 214, W, H - 214);
  const R2 = n => ((Math.sin(n * 91.7) * 43758.5) % 1 + 1) % 1;
  for (let i = 0; i < 22; i++) { const x = R2(i) * W, y = 196 + R2(i + 40) * 70, a = cracked ? 1 : 0.2; X.globalAlpha = a; X.strokeStyle = "#e8f6ff"; X.beginPath(); X.moveTo(x, y); X.lineTo(x + (R2(i + 3) - 0.5) * 70, y + (R2(i + 7) - 0.3) * 30); X.stroke(); }
  X.globalAlpha = 1;
  if (cracked) {   // a red light under the ice, and a hole where something stood
    const q = X.createRadialGradient(W / 2, 226, 4, W / 2, 226, 130); q.addColorStop(0, "rgba(255,90,60,0.9)"); q.addColorStop(0.4, "rgba(200,30,40,0.45)"); q.addColorStop(1, "#0000"); X.fillStyle = q; X.fillRect(0, 150, W, 120);
    X.fillStyle = "#1a0408"; X.beginPath(); X.ellipse(W / 2, 228, 60 + Math.sin(t / 20) * 2, 12, 0, 0, 7); X.fill();
    X.fillStyle = "#cfe6f4"; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; X.beginPath(); X.moveTo(W / 2 + Math.cos(a) * 58, 228 + Math.sin(a) * 11); X.lineTo(W / 2 + Math.cos(a + 0.2) * 70, 224 + Math.sin(a + 0.2) * 12 - 10); X.lineTo(W / 2 + Math.cos(a + 0.4) * 58, 228 + Math.sin(a + 0.4) * 11); X.fill(); }
  }
}
function seOpening(then) {
  const go = () => {
    playScene([
      { k: "se1", T: 200, words: 36, say: "The angel of the Lord came down to Hades.", by: "", draw: (t, u) => { seBack(t, "#070308", "#3a0c10", "#8a2418"); const y = -30 + u * 190; seDrawAt(W / 2, y, 1, "fly", (t / 6 | 0), 2.3); } },
      { k: "se2", T: 200, words: 36, say: "Far below, the ice is broken. The Morning Star is loose.", by: "", draw: (t, u) => { seBack(t, "#050308", "#1c0710", "#6a1020"); seIce(t, 1); seDrawAt(W / 2 - 150 + u * 20, 140, 1, "idle", (t / 14 | 0), 1.6); } }
    ], then);
    scene.ci = 0;
  };
  if (st === "title") { go(); trans = 14; transNext = null; } else triggerTransition(go);
}
function seTalk(k, who, say, draw) { return { k, T: 220, words: 36, say, by: who, draw }; }
function seBossScene(then) {
  const hall = (t, ang, lk) => {
    seBack(t, "#05020a", "#2a0810", "#7a1a20");
    X.fillStyle = "#12060c"; X.fillRect(0, 204, W, 66); X.fillStyle = "#2a0c14"; X.fillRect(0, 204, W, 2);
    const sh = (lk ? Math.sin(t / 3) * 1.2 : 0);
    dsLuc(mkLuc(1, "idle", (t / 9 | 0)), 350 + sh, 214, -1, LC_K * 1.5 / SE_LK * (lk ? 1.08 : 1));
    seDrawAt(120, 214, 1, ang || "idle", (t / 14 | 0), 1.7);
  };
  const L = (k, who, say, lk) => seTalk(k, who, say, (t) => hall(t, "idle", lk));
  const go = () => {
    playScene([
      L("sb1", "The Angel", "Be afraid."),
      L("sb2", "Lucifer", "Of you? They sent an errand boy."),
      L("sb3", "The Angel", "They sent one. It was enough last time."),
      L("sb4", "Lucifer", "Last time I had a sky to fall from. I have had ages in the ice to plan the way back. I will sit upon the throne of Heaven, and you will kneel at its steps."),
      L("sb5", "The Angel", "You could not keep a throne of ice."),
      { k: "sb6", T: 200, words: 36, say: "Then watch me take a better one!", by: "Lucifer", draw: (t, u) => { hall(t, "idle", 1); X.globalAlpha = Math.min(0.4, u * 0.6); X.fillStyle = "#ff3030"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; sh = Math.max(sh, 3); } }
    ], then);
    scene.ci = 8; scene.song = "g17";
  };
  if (st === "title") { go(); trans = 14; transNext = null; } else triggerTransition(go);
}
ENDS.se = { n: "The Angel", l: "Who is like God?" };
function seEnding(then) {
  const edge = (t, hands, foot) => {
    seBack(t, "#050206", "#240a10", "#5a1018");
    X.fillStyle = "#1a0a10"; X.fillRect(0, 178, W / 2 + 10, H - 178); X.fillStyle = "#35151c"; X.fillRect(0, 178, W / 2 + 10, 3);   // the edge of the abyss
    X.fillStyle = "#020102"; X.fillRect(W / 2 + 10, 178, W, H);
    if (hands) {   // clawed fingers over the edge
      X.fillStyle = "#6a1a28"; for (let i = 0; i < 4; i++) { X.fillRect(W / 2 - 24 + i * 9, 172, 5, 8); X.fillRect(W / 2 - 24 + i * 9 + 1, 166, 3, 7); }
      X.fillStyle = "#2a0810"; X.fillRect(W / 2 - 26, 177, 38, 3);
    }
    seDrawAt(W / 2 - 70 + (foot || 0) * 36, 178, 1, "idle", (t / 14 | 0), 2.2);
  };
  const go = () => {
    playScene([
      { k: "se1", T: 230, words: 36, say: "Lucifer clings to the edge of the abyss. The Angel steps on his fingers.", by: "", draw: t => edge(t, 1, Math.min(1, t / 60)) },
      { k: "se1", T: 200, words: 36, say: "Wait. We were brothers.", by: "Lucifer", draw: t => edge(t, 1, 1) },
      { k: "se1", T: 230, words: 36, say: "Tell me again, Lucifer... Who is like God?", by: "The Angel", draw: t => { edge(t, 1, 1.05 + Math.min(0.2, t / 400)); } },
      { k: "se4", T: 130, words: 0, say: "", by: "", draw: (t, u) => { edge(t, 1, 1.2); X.globalAlpha = Math.max(0, (u - 0.35) / 0.65); X.fillStyle = "#000"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; } }
    ], () => { finale = { id: "se", pic: null }; st = "win"; winTimer = 0; then(); });
    scene.ci = 8; scene.song = "stars";
  };
  triggerTransition(go);
}

// ---------- Lucifer, six-winged and huge ----------
function seLucWings(e) {   // two pairs more, behind him
  const al = e.al == null ? 1 : e.al, k = LC_K * SE_LK, bx = e.x, by = e.y - 34 * k;
  X.save(); X.globalAlpha = 0.85 * al;
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const th = (r ? -0.1 - i * 0.16 : 0.5 + i * 0.15) + Math.sin(tm / 24 + i * 0.3) * 0.05, L = (r ? 56 : 66) * k - i * 4 * k * 0.8;
    const ang = Math.atan2(-Math.sin(th), s * Math.cos(th)), dx = Math.cos(ang), dy = Math.sin(ang);
    X.fillStyle = r ? "#2a1232" : "#3a1840"; X.beginPath(); X.moveTo(bx + s * 8, by - r * -8); X.quadraticCurveTo(bx + s * 8 + dx * L * 0.6 - dy * 7, by + dy * L * 0.6 + dx * 7, bx + s * 8 + dx * L, by + dy * L); X.quadraticCurveTo(bx + s * 8 + dx * L * 0.6 + dy * 7, by + dy * L * 0.6 - dx * 7, bx + s * 8, by); X.fill();
  }
  X.restore();
}
