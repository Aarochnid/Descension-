// ===== Achilles: the second secret guardian (Circle II · Lust) =====
// In one Lust trial of each save (4, 6, 7, 8 or 9) a hole in the floor flashes bright gold every four seconds. Whoever drops in comes down to a cave
// that keeps the colours of the circle, and to him. He has three attacks (Five Slashes, Shield Ram, Wave Slash) and a Special (the Parry). Nothing else.
// Won, the hero's bronze is a cloak (skins2.js) and the way back is up through the same hole; no gate opens.
// Hooks: engine.js (load → achLoad, hit → achParryHit, kill → achDeath, stepE → stepAch, cancelBossMove → achCancel, step → achTick, startBossRush),
// render.js (dE → achDraw, achDrawHole, achDrawWorld), ui.js (Boss Rush list).

const ACH_C = { bronze: "#8a6a42", dark: "#4e3820", lite: "#c9a060", gold: "#e0bc62", blond: "#e8c870", blond2: "#b8903a", red: "#9a1c26", dred: "#5a0e18", lred: "#c43a42", skin: "#d6a888", skin2: "#a87a60", steel: "#aab0b8", steel2: "#6c727c", void: "#1a1216" };
const ACH_LV = [4, 6, 7, 8, 9];       // the Lust trials it may be in (never 5): levels 14, 16, 17, 18, 19
const ACHL = { hole: null, in: 0, fall: null, up: null, ret: null, retX: null, prev: null, trails: [], ghosts: [], waves: [], dead: [], dx: 130, tk: 0 };
const achKey = k => slotKey("ach_" + k);
const achDown = () => sGet(achKey("down")) === "1";
function achLv() {   // fixed once per save, so the same trial keeps its hole until he is beaten
  let v = +sGet(achKey("lv"), 0);
  if (!ACH_LV.includes(v)) { v = ACH_LV[R() * ACH_LV.length | 0]; sSet(achKey("lv"), String(v)); }
  return v;
}
const achSfx = (k, ...a) => { try { SFX[k] && SFX[k](...a); } catch (x) {} };
const achFloor = x => G - lift(x);

// ---------- the sprite ----------
function achPar(pose, fr) {
  const T = Math.PI * 2, s = Math.sin(fr / 6 * T);
  const base = { bob: 0, legs: 0, lean: 0, cape: 0, arm2: 0, hx: 5, hy: -27, a: 2.4, shx: 10, shy: -32, shr: 8.5, hair: 0 };
  const P = (o) => Object.assign(base, o);
  switch (pose) {
    case "idle": return P({ bob: s * 0.7, cape: s * 1.5, hair: s });
    case "walk": return P({ bob: Math.abs(s) * -1.2, legs: s, lean: 1.5, cape: -2 + s, hair: -2 + s, hx: 4 - s * 2 });
    case "run": return P({ bob: Math.abs(s) * -2, legs: s * 1.5, lean: 5, cape: -8 + s * 2, hair: -6 + s, hx: 0, hy: -30, a: 2.0, rot: 0.1, shx: 13 });
    case "slash": return P([   // 0 raise behind (for a level stroke) · 1 the level stroke · 2 raise above (for a downward stroke) · 3 the downward stroke · 4 the follow-through
      { lean: -3, hx: -3, hy: -42, a: -1.3, cape: -3, hair: -2, shx: 9, rot: -0.06 }, { lean: 4, hx: 17, hy: -35, a: 1.6, cape: -6, hair: -5, shx: 11, rot: 0.1 },
      { lean: -2, hx: 4, hy: -56, a: 0.3, cape: -3, hair: -2, shx: 9, shy: -33 }, { lean: 5, hx: 16, hy: -26, a: 2.5, cape: -7, hair: -5, shx: 11, rot: 0.14, bob: 1 },
      { lean: 2, hx: 12, hy: -30, a: 2.1, cape: -4, hair: -3 }][fr] || {});
    case "swingh": case "swingv": {   // one stroke in six frames: the blade is carried through the whole arc, the body follows it
      const u = Math.min(1, fr / 5), q = u * u * (3 - 2 * u), v = pose === "swingv";
      const A0 = v ? 0.3 : -1.6, A1 = v ? 2.6 : 1.6, X0 = v ? 4 : -4, X1 = v ? 16 : 17, Y0 = v ? -56 : -42, Y1 = v ? -26 : -35;
      return P({ lean: -3 + 9 * q, hx: X0 + (X1 - X0) * q, hy: Y0 + (Y1 - Y0) * q + (v ? 0 : -8 * Math.sin(q * 3.14)), a: A0 + (A1 - A0) * q, cape: -2 - 6 * q, hair: -2 - 4 * q, shx: 9 + 2 * q, rot: -0.06 + 0.18 * q, bob: v ? 1.2 * q : 0, legs: 0.7 * q });
    }
    case "ram": return P([   // the shield brought up and forward · the charge behind it
      { lean: -2, crouch: 2, hx: -7, hy: -30, a: -2.3, shx: 15, shy: -36, shr: 10.5, cape: -2, hair: -1 }, { lean: 8, rot: 0.13, hx: -8, hy: -30, a: -2.2, shx: 19, shy: -34, shr: 10.5, cape: -9, hair: -8, legs: 1.2 }][fr] || {});
    case "wave": return P([   // raised, the great cut, held at the end of it
      { lean: -3, hx: -2, hy: -53, a: -0.5, cape: -2, hair: -2 }, { lean: 6, hx: 20, hy: -36, a: 1.7, cape: -8, hair: -6, rot: 0.14 }, { lean: 3, hx: 18, hy: -30, a: 2.1, cape: -5, hair: -4 }][fr] || {});
    case "parry": return P([   // the warning: shield up and the sword lifted · the stance
      { lean: -1, hx: 2, hy: -52, a: 0.15, shx: 13, shy: -41, shr: 10, cape: -2 }, { lean: 1, hx: -4, hy: -26, a: -2.5, shx: 17, shy: -36, shr: 11, cape: -3 }][fr] || {});
    case "kick": return P([{ lean: 1, shx: 14, shy: -38, shr: 9.5, kick: 0.4 }, { lean: -2, shx: 14, shy: -38, shr: 9.5, kick: 1 }, { lean: 0, shx: 12, shy: -35, kick: 0.3 }][fr] || {});
    case "kneel": return P([{ bob: 9, lean: 3, crouch: 8, legs: 0.7, hx: 13, hy: -20, a: 1.8, shx: 10, shy: -30, cape: 1 }, { bob: 14, lean: 6, crouch: 11, legs: 1.1, hx: 15, hy: -16, a: 1.7, shx: 14, shy: -20, cape: 0, rot: 0.08 }][fr]);
    case "bare": return P([{ bob: 14, lean: 7, crouch: 11, legs: 1.1, hx: 13, hy: -12, a: 1.75, shx: 9, cape: 0, bare: 1 }, { bob: 16, lean: 10, crouch: 12, legs: 1.1, hx: 12, hy: -8, a: 1.62, shx: 8, cape: -1, bare: 1, rot: 0.1 }][fr]);
    case "hurt": return P({ bob: 1, lean: -6, hx: 2, hy: -27, a: 2.8, shx: 6, cape: 3, hair: 3, rot: -0.18 });
  }
  return P({});
}
function achSword(c, hx, hy, a) {   // a straight grey blade, a gold cross-guard, held at the grip; a = 0 points up, positive leans forward
  const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, L = 36;
  const bx = hx + dx * 3, by = hy + dy * 3, tx = bx + dx * L, ty = by + dy * L;
  ln(c, hx - dx * 4, hy - dy * 4, hx + dx * 3, hy + dy * 3, 2, ACH_C.dark);
  pg(c, ACH_C.steel, bx + nx * 1.7, by + ny * 1.7, tx + nx * 0.9, ty + ny * 0.9, tx + dx * 3, ty + dy * 3, tx - nx * 0.9, ty - ny * 0.9, bx - nx * 1.7, by - ny * 1.7);
  ln(c, bx, by, tx, ty, 0.7, ACH_C.steel2);
  ln(c, bx - nx * 4, by - ny * 4, bx + nx * 4, by + ny * 4, 1.8, ACH_C.gold);
  c.fillStyle = ACH_C.gold; c.beginPath(); c.arc(hx - dx * 4, hy - dy * 4, 1.5, 0, 7); c.fill();
}
function achShield(c, x, y, r, a) {   // round bronze, a gold rim, the spear on its face
  c.fillStyle = ACH_C.dark; c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.fill();
  c.fillStyle = ACH_C.bronze; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = ACH_C.lite; c.beginPath(); c.arc(x - r * 0.18, y - r * 0.18, r * 0.78, 0, 7); c.fill();
  c.strokeStyle = ACH_C.gold; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, r - 1, 0, 7); c.stroke();
  const u = r / 8.5;   // the glyph: a spear, point up, with a pair of barbs
  ln(c, x, y - 6.4 * u, x, y + 6 * u, 1.1, ACH_C.dark); pg(c, ACH_C.dark, x, y - 7.4 * u, x + 1.9 * u, y - 4 * u, x - 1.9 * u, y - 4 * u);
  ln(c, x - 2.6 * u, y + 0.8 * u, x + 2.6 * u, y + 0.8 * u, 0.8, ACH_C.dark);
  if (a) { c.globalAlpha = a; c.fillStyle = "#fff4c0"; c.beginPath(); c.arc(x, y, r + 1.5, 0, 7); c.fill(); c.globalAlpha = 1; }
}
function achPaint(c, pose, fr, glow) {
  const o = achPar(pose, fr);
  c.save();
  if (o.rot) { c.translate(0, -24); c.rotate(o.rot); c.translate(0, 24); }
  const lean = o.lean, cr = o.crouch || 0, by = o.bob || 0, cp = o.cape;
  // the red cape behind him, with the round gold brooch at the shoulder
  pg(c, ACH_C.dred, -6, -46 + by, 7, -46 + by, 8 + cp * 0.5, -22, 5 + cp, -8, 2 + cp, -12, -1 + cp * 1.1, -2, -5 + cp * 1.2, -9, -9 + cp * 1.3, -4, -12 + cp * 1.4, -14, -10 + cp * 0.4, -30);
  pg(c, ACH_C.red, -5, -45 + by, 4, -45 + by, 6 + cp * 0.4, -22, 1 + cp * 0.9, -12, -3 + cp, -5, -8 + cp * 1.2, -13, -9 + cp * 0.3, -30);
  // legs: bare thighs, bronze greaves and a plate at each knee
  const L = o.legs, k = o.kick || 0;
  const leg = (sx, ph, fwd) => {
    const hx0 = sx * 3.4, kx = hx0 + ph * 5, ky = -13 + Math.max(0, -ph) * -4 + cr, fx = kx + ph * 3 + (fwd ? k * 20 : 0), fy = Math.min(0, -2 - Math.max(0, ph) * 5 + (fwd ? -k * 8 : 0));
    ln(c, hx0, -24 + by, kx, ky, 4.4, ACH_C.skin2); ln(c, kx, ky, fx, fy - 3, 4.5, ACH_C.bronze); ln(c, kx + 0.8, ky + 1, fx + 0.8, fy - 3, 1.2, ACH_C.lite);
    c.fillStyle = ACH_C.lite; c.beginPath(); c.arc(kx + 0.4, ky, 2.7, 0, 7); c.fill(); c.fillStyle = ACH_C.gold; c.beginPath(); c.arc(kx + 0.4, ky, 1, 0, 7); c.fill();
    rc(c, ACH_C.dark, fx - 3, fy - 3, 8, 3.2);
  };
  leg(-1, -L, 0); leg(1, L, 1);
  // the strap skirt: maroon, with a gold stud on each
  pg(c, ACH_C.dred, -8, -26 + by, 8, -26 + by, 9, -13, -9, -13);
  for (let i = -3; i <= 3; i++) { const x = i * 2.5 + lean * 0.1; pg(c, ACH_C.red, x - 1.2, -26 + by, x + 1.2, -26 + by, x + 1.1, -13 + cr * 0.3, x, -11 + cr * 0.3, x - 1.1, -13 + cr * 0.3); rc(c, ACH_C.gold, x - 0.45, -21 + by, 0.9, 0.9); rc(c, ACH_C.dred, x - 1, -26 + by, 0.5, 13); }
  // the muscle cuirass
  pg(c, ACH_C.bronze, -6.6 + lean * 0.4, -45 + by, 6.6 + lean * 0.4, -45 + by, 5.4 + lean * 0.1, -27 + by, -5.4, -27 + by);
  pg(c, ACH_C.lite, -5 + lean * 0.4, -44 + by, 0 + lean * 0.4, -44 + by, 0, -28 + by, -4, -28 + by);
  for (const sx of [-1, 1]) { c.strokeStyle = ACH_C.dark; c.lineWidth = 0.7; c.beginPath(); c.arc(sx * 2.8 + lean * 0.3, -40 + by, 2.8, 0.2, 2.9); c.stroke(); }
  rc(c, ACH_C.dark, -0.4 + lean * 0.2, -37 + by, 0.8, 10); for (const y of [-34, -31]) rc(c, ACH_C.dark, -3.6 + lean * 0.2, y + by, 7.2, 0.6);
  rc(c, ACH_C.gold, -5.6, -27.5 + by, 11.2, 1.3);
  // the sword arm (his left): bare, the grey blade held low
  const ax = 6 + lean * 0.4, ay = -43 + by;
  ln(c, -ax, ay, o.hx - 1, o.hy + by * 0.5, 3.4, ACH_C.skin2); achSword(c, o.hx, o.hy + by * 0.5, o.a); c.fillStyle = ACH_C.skin2; c.beginPath(); c.arc(o.hx, o.hy + by * 0.5, 2.4, 0, 7); c.fill();
  // the head: neck, face, the helmet with its tall crest, the gold hair streaming out behind
  rc(c, ACH_C.skin2, -2 + lean * 0.5, -49 + by, 4, 4);
  const hx = lean * 0.6, hy = -53 + by, hr = o.hair;
  pg(c, ACH_C.blond2, hx - 3, hy - 1, hx - 7 + hr * 0.6, hy + 2, hx - 11 + hr * 1.1, hy + 8, hx - 14 + hr * 1.3, hy + 14, hx - 9 + hr, hy + 12, hx - 5, hy + 7, hx - 2, hy + 3);
  pg(c, ACH_C.blond, hx - 3, hy - 2, hx - 8 + hr * 0.6, hy + 1, hx - 12 + hr * 1.1, hy + 6, hx - 8 + hr, hy + 7, hx - 4, hy + 3);
  c.fillStyle = ACH_C.skin; c.beginPath(); c.ellipse(hx + 1, hy + 1, 4.2, 5, 0, 0, 7); c.fill();
  rc(c, ACH_C.void, hx + 2.2, hy - 0.8, 1.6, 1.4); rc(c, ACH_C.skin2, hx - 2, hy + 2, 1.2, 2);
  if (!o.bare) {
  pg(c, ACH_C.red, hx - 3.4, hy - 6, hx - 5 + hr * 0.5, hy - 13, hx - 2, hy - 17.5, hx + 3.4, hy - 17, hx + 4, hy - 12, hx + 3, hy - 6);   // the crest
  pg(c, ACH_C.dred, hx - 3.4, hy - 6, hx - 5 + hr * 0.5, hy - 13, hx - 1.4, hy - 12, hx - 0.6, hy - 6);
  for (let i = 0; i < 4; i++) rc(c, ACH_C.lred, hx - 3.4 + i * 1.8 + hr * 0.1, hy - 16 + i * 0.4, 0.5, 8);
  c.fillStyle = ACH_C.bronze; c.beginPath(); c.ellipse(hx - 0.4, hy - 2.6, 5.6, 4.9, 0, Math.PI, 0); c.fill();   // the dome
  pg(c, ACH_C.bronze, hx - 5.8, hy - 2.6, hx - 6, hy + 4, hx - 2, hy + 4.6, hx - 3, hy - 2.6);                 // the neck-guard
  pg(c, ACH_C.bronze, hx + 3.4, hy - 3, hx + 4.6, hy - 2.4, hx + 3.8, hy + 4.4, hx + 1.4, hy + 5.4, hx + 1.8, hy + 1);   // the cheek-piece
  rc(c, ACH_C.gold, hx - 5.4, hy - 3.1, 10.4, 0.9); c.fillStyle = ACH_C.lite; c.beginPath(); c.ellipse(hx - 1.6, hy - 4.4, 2.8, 1.3, -0.3, 0, 7); c.fill();
  rc(c, ACH_C.lite, hx + 2.2, hy - 3, 0.9, 4.4);   // the nose-guard
  }
  c.fillStyle = ACH_C.gold; c.beginPath(); c.arc(-1 + lean * 0.4, -46.6 + by, 1.9, 0, 7); c.fill(); c.fillStyle = ACH_C.dark; c.beginPath(); c.arc(-1 + lean * 0.4, -46.6 + by, 0.8, 0, 7); c.fill();   // the brooch
  // the shield arm (his right, the front)
  ln(c, ax, ay, o.shx - 2, o.shy + 1 + by * 0.5, 3.6, ACH_C.skin);
  if (!o.bare) achShield(c, o.shx, o.shy + by * 0.5, o.shr, glow);
  c.restore();
}
const achSpr = (pose, fr, glow) => mkSprite("ACHL" + pose + fr + (glow ? "g" : ""), 160, 140, 80, 120, c => { achPaint(c, pose, fr, glow); return [0, 0]; }, { hi: 1.12, lo: 0.74, out: [30, 14, 18], white: "rgba(255,240,220,0.8)" });
const ACH_FR = { idle: 6, walk: 6, run: 6, swingh: 6, swingv: 6, slash: 5, ram: 2, wave: 3, parry: 2, kick: 3, hurt: 1, kneel: 2, bare: 2 };
function achDrawAt(x, y, f, pose, fr, k = 1, al = 1, glow = 0) {
  const s = achSpr(pose, fr % ACH_FR[pose], glow);
  X.save(); if (al < 1) X.globalAlpha *= al; X.translate(x | 0, y | 0); X.scale(f * k, k); blit(X, s, -80, -120, 0); X.restore();
}

// ---------- the hole ----------
function achLoad() {   // called when a trial is loaded
  ACHL.hole = null; ACHL.in = 0; ACHL.fall = null; ACHL.up = null; ACHL.ret = null; ACHL.trails = []; ACHL.ghosts = []; ACHL.waves = []; ACHL.dead = [];
  const rx = ACHL.retX; ACHL.retX = null;
  if (typeof seOn === "function" && seOn()) return;
  if (mode !== "descent" || daily) return;
  if (rx != null) {   // back up out of the hole: the flood, if there is one, has drained
    const q = pits.length ? pits.reduce((a, b) => Math.abs((a[0] + a[1]) / 2 - rx) < Math.abs((b[0] + b[1]) / 2 - rx) ? a : b) : null, x = q ? Math.round((q[0] + q[1]) / 2) : Math.round(offPit(rx, 30));
    ACHL.ret = { x, t: 0, pit: q }; p.x = q ? q[1] + 18 : x; p.safeX = p.x; p.y = G; p.vy = -8.4; p.inv = 90; burst(x, G - 6, 16, "#ffd86a");
    if (goal && goal.k === "flood") Object.assign(goal, { x: -99999, h: 0, in: 0, done: 1, t: 1e6 });
  }
  if (ci !== 1 || achDown() || !ACH_LV.includes(n) || n !== achLv() || !pits.length) return;
  const q = pits[R() * pits.length | 0];   // one of the trial's own holes
  ACHL.hole = { pit: q, x: Math.round((q[0] + q[1]) / 2), t: 0 };
}
function achTick() {
  ACHL.tk++;
  const h = ACHL.hole;
  if (h) h.t++;
  if (ACHL.fall) { p.hs = Math.max(p.hs, 2); p.vx = 0; p.inv = Math.max(p.inv, 40); }
  if (ACHL.ret) { ACHL.ret.t++; if (ACHL.ret.t > 140) ACHL.ret = null; }
  const e = en.find(o => o.ach && !o.dead);
  if (ACHL.in && mode === "descent") gate = 0;   // nothing opens down here: the way out is up
  for (const w of ACHL.waves) {   // the wave slash: it goes on whether he is there or not, and a parried one is only stopped
    w.t++; w.x += w.vx;
    if (w.t % 2 === 0) fx.push({ x: w.x - w.vx * 2, y: w.y - 6 - R() * 40, vx: 0, vy: -0.3, l: 10, c: R() < 0.5 ? "#fff4c0" : "#ffd86a", t: 0 });
    if (!w.done && p.hp > 0 && p.parry > 0 && p.inv <= 0 && Math.abs(w.x - p.x) < 40 && p.y > w.y - 66 && p.y < w.y + 30) {
      hurt(0, w.f, { nost: 1, np: 0 }); w.done = 1; fx.push({ x: w.x, y: p.y - 30, vx: 0, vy: -0.7, l: 40, c: "#ffd86a", t: "PARRIED!" }); burst(w.x, p.y - 24, 8, "#ffe9a0");
    }
    if (!w.done && p.hp > 0 && p.inv <= 0 && Math.abs(w.x - p.x) < 14 && p.y > w.y - 66 && p.y < w.y + 30) {
      const parried = p.parry > 0, hp0 = p.hp;
      hurt(e ? e.dm * 1.7 : 30, w.f, { nost: 1, np: 0 });
      if (parried) { w.done = 1; fx.push({ x: w.x, y: p.y - 30, vx: 0, vy: -0.7, l: 40, c: "#ffd86a", t: "PARRIED!" }); burst(w.x, p.y - 24, 8, "#ffe9a0"); }
      else if (p.hp < hp0) { w.done = 1; w.hit = 1; sh = Math.max(sh, 7); burst(p.x, p.y - 24, 10, "#ffd86a"); }
    }
    if (w.x < -30 || w.x > LW + 30 || w.t > 160) w.done = 1;
  }
  ACHL.waves = ACHL.waves.filter(w => !w.done || (w.hit && e && e.wv === w) || (e && e.wv === w && e.mv === "wave"));
  for (const g of ACHL.ghosts) g.t++; ACHL.ghosts = ACHL.ghosts.filter(g => g.t < 9);
  for (const t of ACHL.trails) t.t++;
  ACHL.trails = ACHL.trails.filter(t => t.t < t.l);
  ACHL.dead = ACHL.dead.filter(d => ++d.t < 215);
  const u = ACHL.up;
  if (u) {   // he is down: the way up
    u.t++; p.hs = Math.max(p.hs, 2); p.vx = 0; p.vy = 0; p.inv = Math.max(p.inv, 30); p.atk = 0;
    if (u.t > 50) { p.x += Math.sign(ACHL.dx - p.x) * Math.min(3, Math.abs(ACHL.dx - p.x)); }
    if (u.t > 60 && Math.abs(p.x - ACHL.dx) < 4) { u.rise = (u.rise || 0) + 1; p.y -= 0.8 + u.rise * 0.07; }
    if (!u.go && (p.y < -20 || u.t > 420)) { u.go = 1; triggerTransition(achReturn); }
  }
}
// called by pitOut() in terrain.js: whoever falls into the flashing hole is not hurt; the fall goes on into the cave
function achPitFall() {
  const h = ACHL.hole, q = p.pit || pitAt(p.x);
  if (ACHL.fall) { p.y = G + 80; p.vy = 0; return true; }
  if (!h || h.pit !== q) return false;
  ACHL.fall = { t: 0 }; sSet(achKey("found"), "1"); p.y = G + 80; p.vy = 0; p.inv = 60; achSfx("land"); triggerTransition(achEnter); return true;
}
function achEnter() {   // the fall ends in the cave
  const hp = p.hp, pn = n, pl = lv, was = DISC.bosses[2];
  ACHL.prev = { lv: pl, n: pn }; taleTold = 2;
  load(15, 0, 1);
  lv = pl; ci = 1; n = pn;
  DISC.bosses[2] = was; en = []; props = []; portals = []; goal = null; qm = 0; cerPend = null; msg = ""; mt = 0;
  p.hp = hp; p.x = ACHL.dx; p.y = -50; p.vy = 0; p.vx = 0; p.inv = 50; p.hs = 0;
  ACHL.in = 1; ACHL.hole = null; ACHL.fall = null; ACHL.up = null;
  const e = achSummon(LW - 150, 1); e.ent = 60;
}
function achReturn() {   // up through the hole into the trial
  ACHL.retX = ACHL.dx; const hp = p.hp, pl = ACHL.prev ? ACHL.prev.lv : lv;
  load(pl, 0, 1); p.hp = hp;
}

// ---------- him ----------
function achSummon(x, quiet) {
  const e = sp("brute", x, 0, 0), mh = Math.round(748 * (DIFFS[diff]?.bossHp || 1));
  Object.assign(e, {
    boss: 1, bi: 19, ach: 1, form: 1, ab: [], ai: 0, ct: 0, a: "#e0bc62", c: "#9a1c26", w: 30, h: 60, sp: 2.6 * (DIFFS[diff]?.bossSpeed || 1), r: 60,
    dm: (22 + 1 * 2) * 1.08 * (DIFFS[diff]?.dmgIn || 1), hp: mh, mh, stagger: 0, bossName: "Achilles", bossTeam: "", skin: 0, arrivalAt: tm,
    mv: 0, mi: 0, mt: 0, rec: 40, ent: 60, al: 0, f: -1, am: "idle", af: 0, aw: 0, nAtk: 0, nosp: 0, ghost: 1, poise: 1e9, mpoise: 1e9, pry: 0, last: ""
  });
  gate = 0; qm = qm || 0;
  if (!quiet) { sh = Math.max(sh, 6); achSfx("roar"); }
  return e;
}
const achCancel = e => { e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.pry = 0; e.am = "hurt"; };
function achParryHit(e) {   // the Special: struck while his guard is up, the blow is turned and the answer is a kick
  if (!(e.pry > 0) || e.pryHit) return false;
  e.pryHit = 1; sh = Math.max(sh, 5); hitstop = Math.max(hitstop, 5);
  fx.push({ x: e.x + e.f * 20, y: e.y - 46, vx: 0, vy: -0.7, l: 40, c: "#ffe9a0", t: "PARRIED!" }); burst(e.x + e.f * 18, e.y - 36, 12, "#fff4c0"); achSfx("hit", true, true);
  return true;
}
function achGhost(e, pose) { ACHL.ghosts.push({ x: e.x, y: e.y, f: e.f, pose: pose || e.am, fr: pose ? e.af : e.af | 0, t: 0 }); }
function achGoMove(e, name) { e.mv = name; e.mi = 0; e.mt = 0; e.nAtk++; e.last = name; }
function achTrail(e, k, dx = 30) { ACHL.trails.push({ x: e.x + e.f * dx, y: e.y - 34, f: e.f, k, t: 0, l: 14 }); }
function achMove(e, dx) {
  e.mt++;
  const m = e.mv, f = e.f;
  if (m === "five") {   // a raise, then five fluid strokes, level and downward by turns, with a brief pause before each
    if (e.mi === 0) { e.am = "slash"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; achSfx("telegraph"); } if (e.mt >= 22) { e.mi = 1; e.mt = 0; e.wu = 0; e.sn = 0; } return; }
    const k = e.sn || 0, lvl = k % 2 === 0;
    if (e.mt < 21) { e.am = "slash"; e.af = lvl ? 0 : 2; if (e.mt >= 15) { const gap = Math.abs(p.x - e.x) - 44; if (gap > 0) { e.x = Math.max(24, Math.min(LW - 24, e.x + f * Math.min(gap, 4.2))); if (e.mt % 2) achGhost(e, "slash"); } } if (e.mt === 1) { e.f = Math.sign(dx) || e.f; if (k) achSfx("telegraph"); } e.wu = e.mt > 8 ? 1 : 0; return; }
    e.wu = 0; e.am = lvl ? "swingh" : "swingv"; e.af = Math.min(5, e.mt - 21);
    if (e.mt === 22) { achTrail(e, lvl ? "h" : "v"); achSfx("swing"); }
    if (e.mt < 25) achGhost(e);
    if (e.mt === 24) { burst(e.x + f * 48, e.y - 30, 4, "#fff4c0"); if (caeReach(e, 70) && (caeStrike(e, 1, 0.72), !e.mv)) return; }
    if (e.mt >= 34) { e.sn = k + 1; e.mt = 0; e.af = 4; if (e.sn >= 5) { e.mv = 0; e.rec = 36; e.mi = 0; } }
    return;
  }
  if (m === "ram") {   // the shield forward and a charge behind it
    if (e.mi === 0) { e.am = "ram"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; achSfx("telegraph"); } if (e.mt >= 26) { e.mi = 1; e.mt = 0; e.wu = 0; } return; }
    if (e.mi === 1) {
      e.am = "ram"; e.af = 1; e.x += f * 11; if (e.mt % 3 === 0) fx.push({ x: e.x - f * 14, y: G - 4, vx: -f * 0.6, vy: -0.3, l: 14, c: "#8a7a64", t: 0 });
      const wall = e.x < 26 || e.x > LW - 26;
      if (p.hp > 0 && p.inv <= 0 && caeReach(e, 30, 52)) {
        const parried = p.parry > 0, hp0 = p.hp;
        hurt(caeDm(e, 0.35), f, { np: 0 });
        if (parried) { e.mv = 0; e.mi = 0; e.rec = 46; e.kbv = -f * 8; fx.push({ x: e.x + f * 20, y: e.y - 44, vx: 0, vy: -0.7, l: 40, c: "#ffd86a", t: "PARRIED!" }); sh = Math.max(sh, 5); achSfx("hit", true, true); return; }
        if (p.hp < hp0 && p.hp > 0) { p.hs = Math.max(p.hs, 16); p.vx = f * 3; p.vy = -3; p.atk = 0; p.roll = 0; e.mi = 2; e.mt = 0; sh = Math.max(sh, 7); return; }
      }
      if (e.mt >= 36 || wall) { e.mv = 0; e.mi = 0; e.rec = 46; e.x = Math.max(24, Math.min(LW - 24, e.x)); }
      return;
    }
    e.am = "slash"; e.af = e.mt < 22 ? 0 : 1; e.wu = e.mt > 8 && e.mt < 22 ? 1 : 0;   // he has you: the cut that follows, which can be met
    if (e.mt === 22) { achTrail(e, "h"); achSfx("swing"); }
    if (e.mt === 23) { caeStrike(e, caeReach(e, 80), 1.7, { np: 0 }); }
    if (e.mt >= 32) { e.mv = 0; e.mi = 0; e.rec = 44; }
    return;
  }
  if (m === "wave") {   // the great cut sends a wave along the floor; if it lands, he is on you
    if (e.mi === 0) { e.am = "wave"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; achSfx("telegraph"); } if (e.mt >= 28) { e.mi = 1; e.mt = 0; e.wu = 0; } return; }
    if (e.mi === 1) {
      e.am = "wave"; e.af = e.mt < 3 ? 0 : 1;
      if (e.mt === 3) { const w = { x: e.x + f * 34, y: G - 2, vx: f * 6.6, f, t: 0 }; ACHL.waves.push(w); e.wv = w; achTrail(e, "w", 34); sh = Math.max(sh, 4); achSfx("swing"); }
      if (e.mt >= 14) { e.mi = 2; e.mt = 0; }
      return;
    }
    if (e.mi === 2) {
      e.am = "wave"; e.af = 2; const w = e.wv;
      if (w && w.hit) { e.mi = 3; e.mt = 0; } else if (!w || w.done || e.mt > 200) { e.mv = 0; e.mi = 0; e.rec = 34; e.wv = null; }
      return;
    }
    if (e.mi === 3) {   // out of sight, and beside the one it struck
      e.am = "idle"; e.af = 0; e.al = Math.max(0, 1 - e.mt / 8);
      if (e.mt >= 9) { e.x = Math.max(24, Math.min(LW - 24, p.x - f * 38)); e.f = f; e.al = 1; e.mi = 4; e.mt = 0; burst(e.x, e.y - 30, 12, "#ffd86a"); achSfx("land"); }
      return;
    }
    if (e.mi === 4) { e.am = "slash"; e.af = 0; e.wu = 1; if (e.mt >= 24) { e.mi = 5; e.mt = 0; e.wu = 0; } return; }
    e.am = "slash"; e.af = e.mt < 18 ? 1 : 4;
    if (e.mt === 2) { achTrail(e, "h"); achSfx("swing"); if (caeReach(e, 74) && (caeStrike(e, 1, 1.0), !e.mv)) return; }
    if (e.mt >= 18) { e.mv = 0; e.mi = 0; e.rec = 44; e.wv = null; }
    return;
  }
  if (m === "dashaway") {   // a quick dash away from the player to take a better place
    if (e.mi === 0) { e.am = "run"; e.af = 0; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; e.dd = -(Math.sign(dx) || 1); if ((e.dd < 0 && e.x < 150) || (e.dd > 0 && e.x > LW - 150)) e.dd = -e.dd; achSfx("swing"); } if (e.mt >= 5) { e.mi = 1; e.mt = 0; } return; }
    e.am = "run"; e.af = (e.mt / 2 | 0) % 6; e.x = Math.max(30, Math.min(LW - 30, e.x + e.dd * 10.5)); achGhost(e, "run"); if (e.mt % 2) fx.push({ x: e.x - e.dd * 12, y: G - 4, vx: -e.dd * 0.5, vy: -0.3, l: 14, c: "#8a7a64", t: 0 });
    e.f = Math.sign(p.x - e.x) || e.f;
    if (e.mt >= 15 || e.x <= 30 || e.x >= LW - 30) { e.mv = 0; e.mi = 0; e.rec = 8; e.rp = 6 + R() * 12; }
    return;
  }
  if (m === "kickp") {   // the player has stayed too close: a kick that pushes back
    if (e.mi === 0) { e.am = "kick"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; achSfx("telegraph"); fx.push({ x: e.x, y: e.y - 76, vx: 0, vy: -0.5, l: 36, c: "#ffd86a", t: "!" }); } if (e.mt >= 22) { e.mi = 1; e.mt = 0; e.wu = 0; } return; }
    e.am = "kick"; e.af = e.mt < 10 ? 1 : 2;
    if (e.mt === 3) {
      achSfx("land"); burst(e.x + f * 40, e.y - 22, 6, "#ffe9a0");
      if (caeReach(e, 66) && caeStrike(e, 1, 0.4, { np: 0 })) { p.vx = f * 11; p.vy = -4; p.hs = 14; p.atk = 0; p.roll = 0; sh = Math.max(sh, 6); }
      if (!e.mv) return;
    }
    if (e.mt >= 18) { e.mv = 0; e.mi = 0; e.rec = 28; }
    return;
  }
  if (m === "pry") {   // a brief warning, then the guard: strike him now and the blow comes back as a kick
    if (e.mi === 0) { e.am = "parry"; e.af = 0; e.wu = 1; e.pry = 0; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; achSfx("telegraph"); fx.push({ x: e.x, y: e.y - 76, vx: 0, vy: -0.5, l: 40, c: "#ffd86a", t: "!" }); } if (e.mt >= 24) { e.mi = 1; e.mt = 0; e.wu = 0; e.pry = 1; e.pryHit = 0; } return; }
    if (e.mi === 1) { e.am = "parry"; e.af = 1; e.pry = 1; if (e.pryHit) { e.mi = 2; e.mt = 0; e.pry = 0; } else if (e.mt >= 56) { e.pry = 0; e.mv = 0; e.mi = 0; e.rec = 26; } return; }
    e.am = "kick"; e.af = e.mt < 4 ? 0 : e.mt < 12 ? 1 : 2;
    if (e.mt === 5) {
      achSfx("land"); burst(e.x + f * 40, e.y - 22, 8, "#ffe9a0");
      if (caeReach(e, 66)) {
        const parried = p.parry > 0, hp0 = p.hp; hurt(caeDm(e, 0.3), f, { nost: 1 });
        if (!parried && p.hp < hp0 && p.hp > 0) { p.vx = f * 11; p.vy = -4.5; p.hs = 16; p.atk = 0; p.roll = 0; sh = Math.max(sh, 7); fx.push({ x: p.x, y: p.y - 40, vx: 0, vy: -0.8, l: 40, c: "#fff", t: "KICKED!" }); }
      }
    }
    if (e.mt >= 16) { e.mv = 0; e.mi = 0; e.rec = 34; }
    return;
  }
  e.mv = 0;
}
function stepAch(e, dx, ad) {
  e.al = e.al == null ? 1 : e.al; e.f = e.f || -1;
  if (e.ent > 0) {   // out of the dark
    e.ent--; e.ghost = 1; e.al = 1 - e.ent / 60; e.am = "idle"; e.af = (tm / 9 | 0) % 6; e.f = Math.sign(dx) || e.f;
    if (e.ent === 0) { e.ghost = 0; e.al = 1; burst(e.x, e.y - 30, 14, "#ffd86a"); sh = Math.max(sh, 6); achSfx("land"); }
    return;
  }
  e.ghost = 0; e.y = G; e.wu = e.mv ? e.wu : 0; if (!e.mv) e.pry = 0;
  if (e.kbv) { e.x = Math.max(24, Math.min(LW - 24, e.x + e.kbv)); e.kbv *= 0.86; if (Math.abs(e.kbv) < 0.3) e.kbv = 0; }
  if (e.mv) { achMove(e, dx); return; }
  e.f = Math.sign(dx) || e.f;
  if (e.rec > 0) { e.rec--; e.am = "idle"; e.af = (tm / 9 | 0) % 6; return; }
  const d = Math.abs(dx), away = -(Math.sign(dx) || 1);
  e.roamT = (e.roamT || 0) + 1;
  if (d < 76) e.close = (e.close || 0) + 1; else e.close = Math.max(0, (e.close || 0) - 2);
  if (!e.closeMax) e.closeMax = 120 + (R() * 120 | 0);   // two to four seconds too close
  if (e.close >= e.closeMax) { e.close = 0; e.closeMax = 0; e.roamT = 0; achGoMove(e, "kickp"); return; }
  if (e.nAtk > 0 && e.nAtk % 4 === 0 && !e.didSp) { e.didSp = 1; achGoMove(e, "pry"); return; }
  const wallBehind = (away < 0 && e.x < 80) || (away > 0 && e.x > LW - 80);
  const pick = a => { const o = a.filter(q => q !== e.last); return o[R() * o.length | 0] || a[0]; };
  if (e.rp == null) e.rp = 40 + R() * 50;
  if (e.roamT > e.rp) {
    e.rp = 40 + R() * 60; e.roamT = 0; e.didSp = 0;
    achGoMove(e, d < 110 ? pick(["five", "ram", "five"]) : pick(d > 250 ? ["wave", "wave", "ram"] : ["wave", "ram"]));
    return;
  }
  if ((d < 100 && R() < 0.014) || (wallBehind && d < 150 && R() < 0.08)) { e.mv = "dashaway"; e.mi = 0; e.mt = 0; return; }   // he does not stand to be struck
  const v = e.sp * (e.chill > 0 ? 0.6 : 1);
  if (d < 150 && !wallBehind) { e.x += away * v * 1.05; e.am = "walk"; e.af = (tm / 6 | 0) % 6; }
  else if (d > 250) { e.x += Math.sign(dx) * v * 1.7; e.am = "run"; e.af = (tm / 4 | 0) % 6; }
  else { e.x += Math.sin(tm / 40 + e.bi) * 0.6; e.am = "idle"; e.af = (tm / 9 | 0) % 6; }
  e.x = Math.max(24, Math.min(LW - 24, e.x));
}
function achDeath(e) {   // no spoils: his bronze, and nothing more
  e.dead = 1; ACHL.dead.push({ x: e.x, y: e.y, f: e.f, t: 0 }); ACHL.waves = [];
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 6); burst(e.x, e.y - 30, 28, "#e0bc62"); achSfx("roar");
  skGrant("achilles");
  if (mode !== "bossrush") { sSet(achKey("down"), "1"); ACHL.up = { t: -130 }; }   // the way up waits for him to be gone
}

// ---------- drawing ----------
function achDraw(e) {
  if (e.dead) return;
  const al = e.al == null ? 1 : e.al, hurt = e.stagger > 0 || e.st > 0;
  const pose = hurt ? "hurt" : e.am || "idle", fr = hurt ? 0 : e.af | 0;
  if (e.wu > 0 && !hurt) { X.save(); X.globalAlpha = 0.6; X.strokeStyle = "#ffd86a"; X.setLineDash([4, 3]); X.lineWidth = 1.5; X.beginPath(); X.ellipse(e.x, G - 3, 26, 4, 0, 0, 7); X.stroke(); X.restore(); }
  X.save(); X.globalAlpha = 0.28 * al; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, 18, 4, 0, 0, 7); X.fill(); X.restore();
  if (e.ent > 0) { X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(e.x, e.y - 30, 4, e.x, e.y - 30, 60); g.addColorStop(0, "rgba(255,210,100," + (0.5 * (e.ent / 60)) + ")"); g.addColorStop(1, "rgba(160,90,10,0)"); X.fillStyle = g; X.fillRect(e.x - 64, e.y - 96, 128, 110); X.restore(); }
  const gl = e.pry > 0 ? 0.35 + 0.25 * Math.sin(tm / 2) : 0;
  achDrawAt(e.x, e.y, e.f, pose, fr, 1, al * (e.flash > 0 && (tm >> 1) & 1 ? 0.8 : 1), gl);
  if (e.pry > 0) { X.save(); X.globalAlpha = 0.5; X.strokeStyle = "#fff4c0"; X.lineWidth = 1.4; X.beginPath(); X.arc(e.x + e.f * 18, e.y - 36, 14 + Math.sin(tm / 3) * 1.5, 0, 7); X.stroke(); X.restore(); }
  if (e.mv === "pry" && e.mi === 0) { const q = e.mt / 24; X.save(); X.globalAlpha = 0.7 * (1 - q * 0.4); X.strokeStyle = "#ffd86a"; X.lineWidth = 2; X.beginPath(); X.arc(e.x + e.f * 14, e.y - 38, 30 - q * 16, 0, 7); X.stroke(); X.restore(); }
  if (e.hurtT > 0) { X.save(); X.globalAlpha = 0.35 * e.hurtT / 8; X.globalCompositeOperation = "lighter"; achDrawAt(e.x, e.y, e.f, pose, fr, 1, 1); X.restore(); }
}
function achDrawHole() {   // the trial's own hole, with a gold flash every four seconds
  const h = ACHL.hole, r = ACHL.ret, pit = h ? h.pit : r && r.pit; if (!pit) return;
  const c = h ? h.t % 240 : 40, q = h ? (c < 40 ? Math.sin(c / 40 * Math.PI) : 0) : Math.max(0, 1 - r.t / 120);
  const a = pit[0], b = pit[1], y = G - lift(a), x = (a + b) / 2;
  X.save();
  X.strokeStyle = "rgba(224,188,98," + (0.18 + q * 0.8) + ")"; X.lineWidth = 1.4; X.beginPath(); X.moveTo(a, y + 1); X.lineTo(a, y + 30); X.moveTo(b, y + 1); X.lineTo(b, y + 30); X.stroke();
  if (q > 0) {
    X.globalCompositeOperation = "lighter";
    const g = X.createRadialGradient(x, y + 8, 2, x, y + 8, (b - a) * 0.9 + 30); g.addColorStop(0, "rgba(255,226,120," + (0.9 * q) + ")"); g.addColorStop(1, "rgba(255,170,40,0)"); X.fillStyle = g; X.fillRect(a - 40, y - 70, b - a + 80, 140);
    X.fillStyle = "rgba(255,230,140," + (0.55 * q) + ")"; X.beginPath(); X.moveTo(a, y); X.lineTo(x - 5, y - 80); X.lineTo(x + 5, y - 80); X.lineTo(b, y); X.fill();
    X.fillStyle = "rgba(255,244,190," + (0.6 * q) + ")"; X.fillRect(a, y - 1, b - a, 4);
  }
  X.restore();
}
function achCaveEdge(x) { return 16 + 8 * Math.sin(x / 31) + 6 * Math.sin(x / 11.7 + 1) + ((x * 13 | 0) % 7); }
function achDrawWorld() {
  for (const g of ACHL.ghosts) { X.save(); X.globalAlpha = 0.34 * (1 - g.t / 9); X.globalCompositeOperation = "lighter"; achDrawAt(g.x, g.y, g.f, g.pose, g.fr, 1, 1); X.restore(); }
  for (const t of ACHL.trails) {   // the sword's trail: a pale arc that fades
    const q = t.t / t.l, a = 0.85 * (1 - q); X.save(); X.translate(t.x - t.f * 30 * (t.k === "w" ? 0 : 1), t.y); X.scale(t.f, 1); X.globalAlpha = a; X.lineCap = "round";
    const R0 = t.k === "w" ? 44 : 40;
    for (let i = 0; i < 3; i++) {
      X.strokeStyle = i === 0 ? "#fff8d8" : i === 1 ? "#ffd86a" : "#b8903a"; X.lineWidth = 3.2 - i; X.beginPath();
      if (t.k === "v") X.arc(0, 4 + i * 1.5, R0 - i * 3, -1.9, 0.25 + q * 0.3); else X.ellipse(8, 2 + i, R0 - i * 3, 12 - i * 2, 0, -2.1, 0.5 + q * 0.3);
      X.stroke();
    }
    X.restore();
  }
  for (const w of ACHL.waves) {   // the wave: a tall crescent of pale gold along the floor
    X.save(); X.translate(w.x, w.y - 30); X.scale(w.f, 1); X.lineCap = "round";
    for (let i = 0; i < 4; i++) { X.globalAlpha = 0.9 - i * 0.2; X.strokeStyle = i < 2 ? "#fff4c0" : "#ffb838"; X.lineWidth = 4.4 - i; X.beginPath(); X.ellipse(-i * 3 - 6, 0, 12, 34 - i * 2, 0, -1.2, 1.2); X.stroke(); }
    X.restore();
  }
  drawAchDead();
  if (!ACHL.in) return;
  // the cave: a rough ceiling and teeth of rock, the walls closing in, a shaft of gold where he came down
  const a = Math.max(0, cam - 10), b = Math.min(LW, cam + 500);
  X.save(); X.fillStyle = "#120a10"; X.beginPath(); X.moveTo(a, -10);
  for (let x = a; x <= b; x += 6) X.lineTo(x, achCaveEdge(x)); X.lineTo(b, -10); X.closePath(); X.fill();
  X.fillStyle = "#2a161e"; X.beginPath(); X.moveTo(a, -10); for (let x = a; x <= b; x += 6) X.lineTo(x, achCaveEdge(x) - 6); X.lineTo(b, -10); X.closePath(); X.fill();
  for (let x = Math.floor(a / 43) * 43; x <= b; x += 43) {
    const k = ((x * 7) | 0) % 5, w = 5 + k, l = 14 + k * 6, y0 = achCaveEdge(x);
    X.fillStyle = "#120a10"; X.beginPath(); X.moveTo(x - w, y0 - 2); X.lineTo(x + w, y0 - 2); X.lineTo(x + 1, y0 + l); X.fill();
    X.fillStyle = "#3c2028"; X.beginPath(); X.moveTo(x - w, y0 - 2); X.lineTo(x - 1, y0 - 2); X.lineTo(x + 1, y0 + l); X.fill();
  }
  for (const sx of [0, LW]) { const g = X.createLinearGradient(sx, 0, sx + (sx ? -70 : 70), 0); g.addColorStop(0, "rgba(10,4,8,0.95)"); g.addColorStop(1, "rgba(10,4,8,0)"); X.fillStyle = g; X.fillRect(sx ? LW - 70 : 0, 0, 70, G); }
  X.globalAlpha = 0.18; X.fillStyle = "#0a0408"; X.fillRect(a, 0, b - a, G); X.globalAlpha = 1;
  const u = ACHL.up, sx = ACHL.dx, k = u ? Math.max(0, Math.min(1, u.t / 40)) : 0.5 + 0.1 * Math.sin(tm / 40);
  X.globalCompositeOperation = "lighter"; X.fillStyle = "rgba(255,214,110," + (0.12 * k + 0.04) + ")"; X.beginPath(); X.moveTo(sx - 16, achCaveEdge(sx)); X.lineTo(sx + 16, achCaveEdge(sx)); X.lineTo(sx + 44, G); X.lineTo(sx - 44, G); X.fill();
  const g2 = X.createRadialGradient(sx, achCaveEdge(sx) + 4, 2, sx, achCaveEdge(sx) + 4, 36); g2.addColorStop(0, "rgba(255,236,150," + (0.8 * (0.5 + k)) + ")"); g2.addColorStop(1, "rgba(255,170,40,0)"); X.fillStyle = g2; X.fillRect(sx - 40, 0, 80, 80);
  X.restore();
  if (u && u.t > 40) { X.strokeStyle = "#6a4a30"; X.lineWidth = 1.2; X.beginPath(); X.moveTo(sx, achCaveEdge(sx)); X.lineTo(p.x, p.y - 34); X.stroke(); }
}
// ---------- Boss Rush ----------
function achRushBtn() {
  if (sGet(achKey("found")) !== "1") return "";
  const b = typeof rushBest === "function" ? rushBest(19) : 0;
  return `<button data-ri="19" style="grid-column:1/-1">20. Achilles · Secret<br><small>${b ? "Best " + fmtTime(b) : "No time yet"}</small></button>`;
}
function achRush() {
  mode = "bossrush"; bossRushIdx = 19; rushT = 0; p.w = SWD; p.s = null;
  taleTold = 2; load(15, 1, 1); en = []; qm = 0; portals = []; goal = null; cerPend = null; props = []; msg = ""; mt = 0;
  p.hp = p.mhp; ACHL.in = 1;
  const e = achSummon(LW - 150, 1); e.ent = 40;
  say("Boss Rush 20 / 20");
}

// ===== Alexander the Great: the third secret guardian (Circle VII · Violence) =====
// In one Violence trial of each save (4, 6, 7, 8 or 9) one thorn trunk hides him; faded blue hoofprints stop at its roots. Three blows split it.
// Phase 1, mounted (to 40%): Cavalry Charge, Passing Slash, Hoof Stomp. Phase 2, on foot: Conqueror's Combo, Gordian Cut, Thorn Crescent,
// and the Special, Kneel to the King. Nothing else. Won, his arms are a cloak (below). Drawn in code after reference pictures.
// Hooks: engine.js (load → alLoad, hit, kill → alDeath, stepE → stepAl, cancelBossMove → alCancel, step → alTick, stepP, startBossRush),
// stage.js (hitProps → alStrikeTree, quake, drawProp), render.js (dE → alDraw, alDrawPrints, alDrawWorld, alDrawProj, dtNow), ui.js (Boss Rush list).

const AL_C = { blue: "#2c3a6e", dblue: "#171d3c", lblue: "#4a5c9c", bronze: "#8a6a42", dark: "#4a3420", lite: "#c09a62", gold: "#e0bc62", blond: "#e8c47c", blond2: "#a87c3c", skin: "#c8a08c", skin2: "#8c6a60", steel: "#d8d2cc", steel2: "#8a827e", thorn: "#8a1424", dthorn: "#4a0a14", bone: "#b8a89c", dbone: "#6a5a54", void: "#140e14", fire: "#3a78e0", lfire: "#8ac4ff" };
const AL_LV = [4, 6, 7, 8, 9];
const AL = { tree: null, sum: null, L: 0, R: 0, on: 0, waves: [], dead: [], ring: null, tk: 0 };
const alKey = k => slotKey("al_" + k);
const alFound = () => sGet(alKey("found")) === "1";
const alDown = () => sGet(alKey("down")) === "1";
function alLv() {   // fixed once per save
  let v = +sGet(alKey("lv"), 0);
  if (!AL_LV.includes(v)) { v = AL_LV[R() * AL_LV.length | 0]; sSet(alKey("lv"), String(v)); }
  return v;
}
const alSfx = (k, ...a) => { try { SFX[k] && SFX[k](...a); } catch (x) {} };
const alClamp = (x, m = 20) => Math.max(AL.L + m, Math.min(AL.R - m, x));

// ---------- the art ----------
function alFlame(c, x, y, h, lean, k) {   // one tongue of blue fire
  const s = Math.sin(k * 1.9 + x) * 2;
  pg(c, AL_C.fire, x - 2.6, y, x - 1 + lean * 0.5 + s, y - h * 0.55, x + lean + s * 0.4, y - h, x + 1.4 + lean * 0.3, y - h * 0.45, x + 2.6, y);
  pg(c, AL_C.lfire, x - 1.1, y, x + lean * 0.4 + s * 0.5, y - h * 0.55, x + 1.1, y);
}
function alSword(c, hx, hy, a) {   // a pale blade wound with red thorns; a = 0 points up, positive leans forward
  const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, L = 34, bx = hx + dx * 3, by = hy + dy * 3, tx = bx + dx * L, ty = by + dy * L;
  ln(c, hx - dx * 4, hy - dy * 4, bx, by, 2.2, AL_C.dark);
  pg(c, AL_C.steel, bx + nx * 2, by + ny * 2, tx + nx * 1.1, ty + ny * 1.1, tx + dx * 5, ty + dy * 5, tx - nx * 1.1, ty - ny * 1.1, bx - nx * 2, by - ny * 2);
  ln(c, bx, by, tx, ty, 0.7, AL_C.steel2);
  for (let i = 0; i < 8; i++) {
    const u = 0.06 + i * 0.1, s = i % 2 ? 1 : -1, x = bx + dx * L * u, y = by + dy * L * u;
    ln(c, x - nx * 2.4 * s, y - ny * 2.4 * s, x + dx * 3.6 + nx * 2.4 * s, y + dy * 3.6 + ny * 2.4 * s, 1.1, AL_C.thorn);
    pg(c, AL_C.thorn, x + nx * 2 * s, y + ny * 2 * s, x + nx * 5.4 * s + dx * 1.6, y + ny * 5.4 * s + dy * 1.6, x + nx * 2 * s + dx * 2.6, y + ny * 2 * s + dy * 2.6);
  }
  ln(c, bx - nx * 4.5, by - ny * 4.5, bx + nx * 4.5, by + ny * 4.5, 1.8, AL_C.gold);
}
// the man from the hips up: hip at (0,0), facing +x
function alTorso(c, o) {
  const L = o.lean || 0, cp = o.cape || 0, hr = o.hair || 0;
  pg(c, AL_C.dblue, -6, -20, 6, -21, 9 + cp * 0.3, 0, 5 + cp * 0.6, 14, 2 + cp, 10, -1 + cp * 1.1, 21, -5 + cp * 1.2, 13, -9 + cp * 1.4, 19, -11 + cp * 1.3, 8, -16 + cp * 1.5, 12, -12 + cp * 0.6, -4, -9, -17);
  pg(c, AL_C.blue, -6, -20, 0, -20, -3 + cp * 0.5, 3, -6 + cp, 16, -8 + cp * 1.2, 7, -13 + cp * 1.3, 10, -10 + cp * 0.5, -5);
  // the strips of the skirt
  for (let i = -3; i <= 3; i++) { const x = i * 2.3 + L * 0.1; pg(c, AL_C.bronze, x - 1.1, -1, x + 1.1, -1, x * 1.15 + 1, 10, x * 1.15, 11.6, x * 1.15 - 1, 10); rc(c, AL_C.gold, x * 1.1 - 0.5, 6, 1, 1); rc(c, AL_C.dark, x - 1.1, -1, 0.5, 9); }
  // the muscle cuirass
  pg(c, AL_C.bronze, -6.2 + L * 0.4, -19, 6.2 + L * 0.4, -19, 4.8 + L * 0.1, -1, -4.8, -1);
  pg(c, AL_C.lite, -4.6 + L * 0.4, -18, 0.4 + L * 0.4, -18, 0.2, -12, -3.6, -12.6);
  for (const y of [-12, -8, -5]) rc(c, AL_C.dark, -3.8 + L * 0.3, y, 7.8, 0.7);
  rc(c, AL_C.dark, -0.3 + L * 0.2, -18, 0.7, 16); rc(c, AL_C.gold, -5.2, -2, 10.4, 1.4);
  // the other arm
  const oa = o.oa || [8, -3];
  ln(c, 5 + L * 0.4, -17, (5 + oa[0]) / 2 + 2, (-17 + oa[1]) / 2, 3.2, AL_C.skin2); ln(c, (5 + oa[0]) / 2 + 2, (-17 + oa[1]) / 2, oa[0], oa[1], 2.8, AL_C.skin2); rc(c, AL_C.bronze, oa[0] - 1.6, oa[1] - 4, 3.2, 3);
  // neck and head, long fair hair streaming back, the helmet and its blue crest
  const hx = L * 0.7, hy = -26;
  rc(c, AL_C.skin2, -1.6 + L * 0.5, -23, 3.6, 4);
  pg(c, AL_C.blond2, hx - 1, hy - 3, hx - 8 + hr * 0.5, hy + 1, hx - 14 + hr, hy + 4, hx - 10 + hr, hy + 5, hx - 15 + hr * 1.2, hy + 10, hx - 9 + hr * 0.8, hy + 9, hx - 11 + hr, hy + 15, hx - 4, hy + 9, hx - 1, hy + 4);
  pg(c, AL_C.blond, hx - 1, hy - 3, hx - 7 + hr * 0.5, hy, hx - 11 + hr, hy + 3, hx - 6 + hr * 0.5, hy + 4, hx - 9 + hr, hy + 9, hx - 4, hy + 6, hx - 1, hy + 2);
  c.fillStyle = AL_C.skin; c.beginPath(); c.ellipse(hx + 1.2, hy + 0.6, 3.6, 4.6, 0, 0, 7); c.fill();
  rc(c, AL_C.void, hx + 2.4, hy - 0.8, 1.5, 1.2); ln(c, hx + 2.6, hy + 3, hx + 4.2, hy + 2.8, 0.6, AL_C.skin2);
  pg(c, AL_C.blue, hx - 6, hy - 3, hx - 7.5 + hr * 0.3, hy - 9, hx - 4, hy - 13.5, hx + 1.5, hy - 15, hx + 7, hy - 12, hx + 3, hy - 10, hx - 1, hy - 8.5, hx - 3, hy - 5);
  for (let i = 0; i < 5; i++) ln(c, hx - 3.4 + i * 1.3, hy - 6.6 - (i < 3 ? i * 0.8 : 1.6), hx - 6.4 + i * 2.8, hy - 10 - (i > 0 && i < 4 ? 3.6 : 0.6), 0.6, i % 2 ? AL_C.lblue : AL_C.dblue);
  c.fillStyle = AL_C.bronze; c.beginPath(); c.ellipse(hx - 0.2, hy - 2.6, 5, 4.8, 0, Math.PI, 0); c.fill();
  pg(c, AL_C.bronze, hx - 5.2, hy - 2.6, hx - 5.2, hy + 2, hx - 2.6, hy + 2.4, hx - 2.6, hy - 2.6); pg(c, AL_C.lite, hx + 3.6, hy - 3, hx + 5, hy - 2.6, hx + 4.2, hy + 2.4, hx + 3.2, hy - 0.4);
  rc(c, AL_C.gold, hx - 5, hy - 3.2, 10, 1); c.fillStyle = AL_C.lite; c.beginPath(); c.ellipse(hx - 1.4, hy - 5, 2.4, 1.1, -0.3, 0, 7); c.fill();
  pg(c, AL_C.blond, hx - 2.6, hy - 2.2, hx - 1, hy - 2.2, hx - 2.2, hy + 5, hx - 4, hy + 3);
  // the cape on his shoulders and its gold brooch
  pg(c, AL_C.blue, -8 + L * 0.4, -16, -4 + L * 0.5, -21.5, 5 + L * 0.5, -21.5, 9 + L * 0.4, -15, 5, -17.5, 0, -16.5, -5, -15);
  ln(c, -5 + L * 0.5, -20.6, 6 + L * 0.5, -20.6, 0.8, AL_C.lblue);
  c.fillStyle = AL_C.gold; c.beginPath(); c.arc(1 + L * 0.4, -18, 2, 0, 7); c.fill(); c.fillStyle = AL_C.dark; c.beginPath(); c.arc(1 + L * 0.4, -18, 0.8, 0, 7); c.fill();
  // the sword arm
  const [sx, sy] = o.hand, ex = (-6 + sx) / 2 - 2, ey = (-17 + sy) / 2 + 1;
  ln(c, -5 + L * 0.4, -17, ex, ey, 3.4, AL_C.skin); ln(c, ex, ey, sx, sy, 3, AL_C.skin); rc(c, AL_C.bronze, (ex + sx) / 2 - 1.8, (ey + sy) / 2 - 1.8, 3.6, 3.6);
  alSword(c, sx, sy, o.a);
  c.fillStyle = AL_C.skin; c.beginPath(); c.arc(sx, sy, 2.3, 0, 7); c.fill();
}
function alFootPar(pose, fr) {
  const s = Math.sin(fr / 6 * Math.PI * 2), P = o => Object.assign({ bob: 0, legs: 0, lean: 0, cape: 0, hair: 0, crouch: 0, rot: 0, hand: [-10, -3], a: -2.45, oa: [9, -1] }, o);
  switch (pose) {
    case "idle": return P({ bob: s * 0.7, cape: s * 1.4, hair: s });
    case "run": return P({ bob: -Math.abs(s) * 2, legs: s * 1.4, lean: 4, cape: -10 + s * 2, hair: -5 + s, rot: 0.1, hand: [-12, -8], a: -1.95, oa: [9 - s * 6, -4] });
    case "cut1": return P([{ lean: -3, hand: [-11, -22], a: -1.2, cape: -2, rot: -0.06 }, { lean: 5, hand: [15, -14], a: 1.6, cape: -7, hair: -5, legs: 0.8, rot: 0.1, oa: [-7, -6] }][fr]);
    case "cut2": return P([{ lean: 2, hand: [10, -2], a: 2.5, cape: -4, rot: 0.06 }, { lean: 3, hand: [13, -26], a: 0.5, cape: -7, hair: -4, legs: -0.8, rot: 0.04, oa: [-7, -6] }][fr]);
    case "cut3": return P([{ lean: -4, hand: [-2, -37], a: -0.55, cape: -2, rot: -0.1, bob: -1, oa: [5, -36] }, { lean: 6, hand: [16, -4], a: 2.3, cape: -9, hair: -6, legs: 0.9, rot: 0.16, crouch: 2, oa: [-8, -4] }][fr]);
    case "gor": return P([{ lean: -2, hand: [1, -40], a: -0.15, cape: -2, oa: [6, -36], crouch: 1 }, { lean: 7, hand: [15, -9], a: 1.75, cape: -14, hair: -8, legs: 1.5, rot: 0.22, oa: [-9, -6] }][fr]);
    case "cres": return P([{ lean: -4, hand: [-12, -12], a: -1.75, cape: -1, rot: -0.08, crouch: 1 }, { lean: 5, hand: [15, -19], a: 1.35, cape: -9, hair: -6, rot: 0.12, legs: 0.6, oa: [-8, -5] }][fr]);
    case "plant": return P([{ lean: -1, hand: [6, -36], a: 3.14, cape: -1, oa: [8, -33], bob: -1 }, { lean: 3, hand: [13, -5], a: 3.14, cape: -6, crouch: 4, oa: [14, -8], legs: 0.4 }][fr]);
    case "give": return P({ lean: 7, hand: [14, -2], a: 3.14, cape: -5, crouch: 11, oa: [15, -5], legs: 0.9, rot: 0.1 });
    case "drop": return P({ bob: -3, legs: 0.7, cape: 8, hair: 7, hand: [-11, -12], a: -2 });
    case "hurt": return P({ bob: 1, lean: -6, cape: 4, hair: 4, rot: -0.16, hand: [-9, -2], a: -2.7 });
  }
  return P({});
}
function alFootPaint(c, pose, fr) {
  const o = alFootPar(pose, fr), hipY = -23 + o.bob + o.crouch;
  c.save();
  if (o.rot) { c.translate(0, -23); c.rotate(o.rot); c.translate(0, 23); }
  for (const [sx, ph] of [[-3.2, -o.legs], [3.2, o.legs]]) {   // bare thighs, bronze greaves
    const kx = sx + ph * 5, ky = -11.5 + Math.min(0, ph) * 2 + o.crouch * 0.4, fx = kx + ph * 3 + (ph < 0 ? ph * 2 : 0), fy = -2 - Math.max(0, ph) * 4;
    ln(c, sx, hipY + 2, kx, ky, 4.4, sx < 0 ? AL_C.skin2 : AL_C.skin); ln(c, kx, ky, fx, fy - 1, 4.2, AL_C.bronze); ln(c, kx + 0.9, ky + 1, fx + 0.9, fy - 2, 1.1, AL_C.lite);
    c.fillStyle = AL_C.lite; c.beginPath(); c.arc(kx + 0.3, ky, 2.5, 0, 7); c.fill();
    rc(c, AL_C.dark, fx - 2.6, fy - 1.6, 7, 3);
  }
  c.translate(0, hipY); alTorso(c, o);
  c.restore();
}
function alHorsePar(pose, fr) {
  const t = fr / 6 * Math.PI * 2, s = Math.sin(t), P = o => Object.assign({ bob: 0, rear: 0, head: 0, lift: [0, 0, 0.5, 0.85], sw: [0, 0, 0, 0], lean: 0, cape: -6, hair: -3, hand: [-11, -2], a: -2.4, oa: [13, -7] }, o);
  switch (pose) {
    case "idle": return P({ bob: s * 0.8, head: s, cape: -6 + s, lift: [0, 0, 0.45 + s * 0.15, 0.8 + s * 0.1] });
    case "trot": return P({ bob: -Math.abs(s) * 2, sw: [s, -s, -s, s], lift: [Math.max(0, s) * 0.5, Math.max(0, -s) * 0.5, Math.max(0, -s), Math.max(0, s)], cape: -9 + s, hair: -4 });
    case "gallop": return P({ bob: -Math.abs(s) * 4, head: 5, lean: 4, sw: [-1.6 * s, -1.6 * Math.sin(t - 0.7), 1.6 * s, 1.6 * Math.sin(t - 0.7)], lift: [Math.max(0, -s) * 0.7, Math.max(0, -Math.sin(t - 0.7)) * 0.7, Math.max(0, s), Math.max(0, Math.sin(t - 0.7))], cape: -17 + s * 2, hair: -8, a: -1.8, hand: [-13, -10] });
    case "rear": return P([{ rear: 0.18, lift: [0, 0, 0.8, 1], lean: 2, cape: -3 }, { rear: 0.42, lift: [0, 0, 1.1, 1.3], lean: 4, head: -3, cape: 1 }, { rear: 0.56, lift: [0, 0, 1.4, 1.1], lean: 6, head: -4, cape: 3 }][fr]);
    case "stomp": return P([{ rear: -0.05, head: 7, lift: [0.2, 0.2, 0, 0], sw: [-0.6, -0.4, 0.8, 1], bob: 2, lean: 5, cape: -13 }, { bob: 1, head: 3, lift: [0, 0, 0, 0], sw: [0, 0, 0.4, 0.5], cape: -8 }][fr]);
    case "slash": return P([{ hand: [-12, -23], a: -1.15, lean: -3, sw: [0.3, -0.3, -0.3, 0.3], cape: -9 }, { hand: [17, -5], a: 1.85, lean: 7, cape: -13, hair: -7, oa: [-6, -8], sw: [-0.3, 0.3, 0.3, -0.3] }, { hand: [13, 2], a: 2.6, lean: 5, cape: -10, oa: [-6, -8] }][fr]);
    case "hurt": return P({ rear: 0.12, head: -5, lean: -6, cape: 0, lift: [0, 0, 0.7, 0.9], a: -2.7 });
  }
  return P({});
}
function alHorsePaint(c, pose, fr, rider) {
  const o = alHorsePar(pose, fr), b = o.bob;
  c.save();
  if (o.rear) { c.translate(-17, -2); c.rotate(-o.rear); c.translate(17, 2); }
  // tail of blue fire
  for (let i = 0; i < 4; i++) alFlame(c, -23 - i * 2, -27 + i * 5 + b, 15 - i * 2, -9 - i, fr * 1.3 + i);
  const leg = (hx, hy, i, front, far) => {
    const lf = o.lift[i], sw = o.sw[i], col = far ? AL_C.dbone : AL_C.bone;
    const kx = hx + sw * 5 + (front ? lf * 8 : -3), ky = -16 + b - (front ? lf * 7 : lf * 3), fx = kx + sw * 4 + (front ? -lf * 4 : 4 - lf * 5), fy = -2 - lf * (front ? 11 : 7) - Math.max(0, sw) * 2;
    ln(c, hx, hy + b, kx, ky, 4, far ? AL_C.void : AL_C.dbone); ln(c, hx, hy + b, kx, ky, 1.8, col); ln(c, kx, ky, fx, fy, 2.6, col);
    c.fillStyle = col; c.beginPath(); c.arc(kx, ky, 2.2, 0, 7); c.fill();
    ln(c, hx + 1.5, hy + 3 + b, kx - 1.5, ky - 1, 0.9, AL_C.thorn);
    alFlame(c, fx, fy + 1, 9 + ((fr + i) % 3) * 2, -3, fr + i * 2);
    pg(c, AL_C.dark, fx - 2.6, fy, fx + 2.4, fy, fx + 3.6, fy + 3, fx - 3, fy + 3);
  };
  leg(-13, -28, 0, 0, 1); leg(13, -28, 3, 1, 1);
  // the body: an open cage of bone, wound in thorn
  c.fillStyle = "#24141a"; c.beginPath(); c.ellipse(-1, -30 + b, 19, 10, 0, 0, 7); c.fill();
  for (let i = 0; i < 6; i++) { const x = -10 + i * 4.4; c.strokeStyle = AL_C.bone; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, -37 + b); c.quadraticCurveTo(x + 6, -29 + b, x + 1, -22 + b); c.stroke(); }
  ln(c, -19, -34 + b, 14, -37 + b, 3, AL_C.bone); ln(c, -12, -22 + b, 12, -22 + b, 1.6, AL_C.dbone);
  c.strokeStyle = AL_C.bone; c.lineWidth = 2.6; c.beginPath(); c.arc(-14, -29 + b, 6, 0, 7); c.stroke(); c.beginPath(); c.arc(13, -30 + b, 6.5, -1.6, 1.8); c.stroke();
  // neck, mane of fire and skull
  const hx = 29, hy = -52 + b + o.head;
  for (let i = 0; i < 5; i++) { const u = i / 4; alFlame(c, 9 + (hx - 12) * u, -37 + b + (hy + 37 - b) * u - 2, 16 - i + ((fr + i) % 3) * 2, -7, fr * 1.4 + i); }
  c.strokeStyle = AL_C.dbone; c.lineWidth = 8; c.beginPath(); c.moveTo(13, -32 + b); c.quadraticCurveTo(17, -48 + b, hx - 2, hy + 1); c.stroke();
  c.strokeStyle = AL_C.thorn; c.lineWidth = 3.4; c.beginPath(); c.moveTo(11, -34 + b); c.quadraticCurveTo(14, -50 + b, hx - 3, hy - 1); c.stroke();
  for (let i = 1; i < 7; i++) { const u = i / 7, x = (1 - u) * (1 - u) * 13 + 2 * u * (1 - u) * 17 + u * u * (hx - 2), y = (1 - u) * (1 - u) * (-32 + b) + 2 * u * (1 - u) * (-48 + b) + u * u * (hy + 1); ln(c, x - 3, y + 1, x + 3, y - 1, 1.2, AL_C.bone); pg(c, AL_C.thorn, x - 3, y - 2, x - 7, y - 5, x - 2, y - 4.5); }
  pg(c, AL_C.bone, hx - 5, hy - 2, hx + 1, hy - 6, hx + 6, hy - 1, hx + 12, hy + 8, hx + 9, hy + 12, hx + 5, hy + 10, hx + 1, hy + 4, hx - 3, hy + 4);
  pg(c, AL_C.dbone, hx + 1, hy + 4, hx + 5, hy + 10, hx + 9, hy + 12, hx + 4, hy + 6); ln(c, hx + 6, hy + 8, hx + 11, hy + 8.6, 0.8, AL_C.void);
  pg(c, AL_C.bone, hx - 3, hy - 3, hx - 2, hy - 12, hx + 2, hy - 5);
  c.fillStyle = AL_C.void; c.beginPath(); c.arc(hx + 2.4, hy - 0.4, 2.4, 0, 7); c.fill(); c.fillStyle = AL_C.lfire; c.beginPath(); c.arc(hx + 2.6, hy - 0.4, 1.4, 0, 7); c.fill();
  leg(-16, -29, 1, 0, 0); leg(11, -29, 2, 1, 0);
  ln(c, -19, -31 + b, -6, -24 + b, 1.2, AL_C.thorn); ln(c, -8, -37 + b, 8, -23 + b, 1, AL_C.dthorn);
  if (rider) {
    pg(c, AL_C.dblue, -6, -42 + b, 4, -40 + b, 0, -28 + b, -9, -16 + b, -12, -25 + b, -18 + o.cape * 0.3, -19 + b, -17, -36 + b);   // the cape over the horse's back
    c.save(); c.translate(-2, -41 + b); c.rotate(o.lean * 0.018); alTorso(c, o); c.restore();
    ln(c, -2, -40 + b, 7, -33 + b, 4.6, AL_C.skin); ln(c, 7, -33 + b, 5, -21 + b, 4, AL_C.bronze); rc(c, AL_C.dark, 3, -21 + b, 7, 3);   // his leg along the flank
    c.fillStyle = AL_C.lite; c.beginPath(); c.arc(7, -33 + b, 2.5, 0, 7); c.fill();
    ln(c, 13 - 2, -7 - 41 + b, hx - 1, hy + 6, 0.8, AL_C.dark);   // the rein
  }
  c.restore();
}
const AL_LOOK = { hi: 1.12, lo: 0.74, out: [8, 8, 22], white: "rgba(220,235,255,0.8)" };
const AL_FR = { idle: 6, run: 6, cut1: 2, cut2: 2, cut3: 2, gor: 2, cres: 2, plant: 2, give: 1, drop: 1, hurt: 1 }, AL_HFR = { idle: 6, trot: 6, gallop: 6, rear: 3, stomp: 2, slash: 3, hurt: 1 };
function alDrawAt(x, y, f, mounted, pose, fr, al = 1, rider = 1) {
  const tab = mounted ? AL_HFR : AL_FR; fr = (fr | 0) % tab[pose];
  const s = mkSprite("AL" + (mounted ? "H" + rider : "F") + pose + fr, 170, 140, 85, 120, c => { if (mounted) alHorsePaint(c, pose, fr, rider); else alFootPaint(c, pose, fr); return [0, 0]; }, AL_LOOK);
  X.save(); if (al < 1) X.globalAlpha *= al; X.translate(x | 0, y | 0); X.scale(f, 1); blit(X, s, -85, -120, 0); X.restore();
}

// ---------- the thorn trunk ----------
function alLoad() {   // called when a trial is loaded
  AL.tree = null; AL.sum = null; AL.on = 0; AL.waves = []; AL.dead = []; AL.ring = null; p.kneel = 0;
  if (typeof seOn === "function" && seOn()) return;
  if (mode !== "descent" || daily || ci !== 6 || alDown() || !AL_LV.includes(n) || n !== alLv()) return;
  const free = v => v != null && !ledges.some(L => v > L.x - 16 && v < L.x + L.w + 16);   // no trunk through a ledge
  let x = null;
  for (let i = 0, at = 0.45 + R() * 0.25; i < 24 && !free(x); i++) x = flatSpot(Math.round(LW * (0.2 + (at - 0.2 + i * 0.037) % 0.6)), 24);
  if (x == null) return;
  if (!free(x)) ledges = ledges.filter(L => !(x > L.x - 16 && x < L.x + L.w + 16));   // none clear: the ledge gives way
  props = props.filter(q => q.x < x - 190 || q.x > x + 44);
  hazards = hazards.filter(h => h.type === "mist" || h.x + h.w / 2 < x - 190 || h.x - h.w / 2 > x + 44);
  AL.tree = { kind: "pillar", x, hp: 3, h: 74 + R() * 34, cr: 0, sec: 1, n: 0, cd: -99 };
  props.push(AL.tree);
}
function alStrikeTree(pr) {
  if (pr.split != null || tm - pr.cd < 12) return;
  pr.cd = tm; pr.n++; pr.sk = 10; pr.cr = Math.min(2, pr.n);
  burst(pr.x, G - 34, 12, "#5a9ae0", "goo"); burst(pr.x, G - 24, 6, "#8ac4ff", "goo");
  alSfx("smash", "stone"); alSfx("hooves");
  if (pr.n >= 3) alWake(pr);
}
function alWake(pr) {   // the trunk splits, the way shuts, blue fire runs over the ground
  pr.split = 0; sSet(alKey("found"), "1");
  en = []; portals = []; pj = []; qm = 0; goal = null; cerPend = null; gate = 0;
  ledges = []; pits = []; LAND = null; roadCoins = []; hazards = []; p.onL = null; p.pit = null; p.y = Math.min(p.y, G);
  props = props.filter(q => q === pr || Math.abs(q.x - pr.x) > 340);
  AL.L = Math.max(0, pr.x - 320); AL.R = Math.min(LW, pr.x + 320); AL.on = 1;
  AL.sum = { x: pr.x, t: 0 }; sh = Math.max(sh, 10); alSfx("hooves"); alSfx("gate"); burst(pr.x, G - 40, 24, "#5a9ae0", "goo");
}
function alSummon(side) {   // he rides in from the far end
  const e = sp("brute", side < 0 ? AL.L + 24 : AL.R - 24, 0, 0), mh = Math.round(1400 * (DIFFS[diff]?.bossHp || 1) * (1 + ngp * 0.4));
  Object.assign(e, {
    boss: 1, bi: 13, alx: 1, form: 1, ab: [], ai: 0, ct: 0, a: "#8ac4ff", c: "#2c3a6e", w: 52, h: 72, sp: 2.2 * (DIFFS[diff]?.bossSpeed || 1), r: 60,
    dm: (22 + ci * 2) * (DIFFS[diff]?.dmgIn || 1), hp: mh, mh, stagger: 0, bossName: "Alexander the Great", bossTeam: "", skin: 0, arrivalAt: tm, hot: 1,
    mv: 0, mi: 0, mt: 0, rec: 50, ent: 60, tr: 0, f: -side || -1, am: "idle", af: 0, ghost: 1, poise: 1e9, mpoise: 1e9, last: "", spCd: 360, y: G
  });
  return e;
}
const alCancel = e => { if (e.mv === "kneel") e.spCd = 700; e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.am = "hurt"; AL.ring = null; };

// ---------- his fighting ----------
function alStrike(e, inRange, mult, o) {   // one blow that can be parried; a parried one staggers him unless o.hold
  if (p.hp <= 0 || !inRange) return;
  const parried = p.parry > 0 && p.inv <= 0, d = e.dm * mult;
  hurt(d, Math.sign(p.x - e.x) || e.f, Object.assign({ nost: 1 }, o));
  if (parried && !(o && o.hold)) { alCancel(e); e.rec = e.form === 1 ? 40 : 10; staggerBoss(e, d); }
}
const alReach = (e, r, back = 14, dy = 58) => { const dx = (p.x - e.x) * e.f; return dx > -back && dx < r && Math.abs(p.y - e.y) < dy; };
const alGo = (e, m) => { e.mv = m; e.mi = 0; e.mt = 0; e.last = m; e.hit = 0; e.f = Math.sign(p.x - e.x) || e.f; if (m !== "kneel") alSfx("telegraph"); };
const alEnd = (e, rec) => { e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.rec = rec; };
function alStompFire(e) {
  for (const s of [-1, 1]) pj.push({ x: e.x + s * 26, y: G - 4, vx: s * 3.1, vy: 0, dm: e.dm * 0.7, l: 220, rw: 9, pk: "alfire", np: 1, nr: 1 });
}
function alMounted(e) {
  const m = e.mv, t = ++e.mt;
  if (m === "charge") {   // the horse rears, then gallops the length of the field
    if (e.mi === 0) {
      e.am = "rear"; e.af = t < 10 ? 0 : t < 24 ? 1 : 2; e.wu = 1;
      if (t === 1) alSfx("roar");
      if (t >= 48) { e.mi = 1; e.mt = 0; e.wu = 0; alSfx("hooves"); }
      return;
    }
    e.am = "gallop"; e.af = t / 3 | 0; e.x += e.f * 8.4;
    if (t % 3 === 0) burst(e.x - e.f * 24, G - 4, 2, "#5a9ae0", "ember");
    if (!e.hit && p.hp > 0 && Math.abs(p.x - e.x) < 30 && p.y > G - 38 && p.roll <= 0 && p.inv <= 0) { e.hit = 1; hurt(e.dm * 1.2, e.f, { np: 1, nost: 1, kb: 1.4 }); sh = Math.max(sh, 8); }
    if ((e.f > 0 && e.x >= AL.R - 36) || (e.f < 0 && e.x <= AL.L + 36)) { e.x = alClamp(e.x, 36); e.f = -e.f; alEnd(e, 70); }
    return;
  }
  if (m === "pass") {   // he trots by with one wide cut
    e.x += e.f * 2.5;
    const ahead = (p.x - e.x) * e.f;
    if (e.mi === 0) { e.am = "trot"; e.af = t / 6 | 0; if (ahead < 118) { e.mi = 1; e.mt = 0; alSfx("telegraph"); } else if (t > 200) alEnd(e, 30); }
    else if (e.mi === 1) { e.am = "slash"; e.af = 0; e.wu = 1; if (t >= 32) { e.mi = 2; e.mt = 0; e.wu = 0; alSfx("swing"); AL.waves.push({ x: e.x + e.f * 24, f: e.f, t: 0 }); alStrike(e, alReach(e, 78, 30), 1.1); } }
    else { e.am = "slash"; e.af = t < 8 ? 1 : 2; if (t >= 34) alEnd(e, 66); }
    const edge = (e.f > 0 && e.x >= AL.R - 30) || (e.f < 0 && e.x <= AL.L + 30);
    if (edge) { e.x = alClamp(e.x, 30); if (e.mv && e.mi !== 1) alEnd(e, 50); }
    return;
  }
  if (m === "stomp") {   // up on his hind legs, then both forehooves down
    if (e.mi === 0) { e.am = "rear"; e.af = t < 12 ? 0 : t < 26 ? 1 : 2; e.wu = 1; if (t >= 44) { e.mi = 1; e.mt = 0; e.wu = 0; sh = Math.max(sh, 10); alSfx("land"); alSfx("hooves"); burst(e.x + e.f * 18, G - 4, 20, "#5a9ae0", "ember"); alStompFire(e); if (p.hp > 0 && Math.abs(p.x - e.x) < 42 && p.y > G - 12) hurt(e.dm, Math.sign(p.x - e.x) || e.f, { np: 1, nost: 1 }); } return; }
    e.am = "stomp"; e.af = t < 14 ? 0 : 1; if (t >= 36) alEnd(e, 70);
    return;
  }
  alEnd(e, 30);
}
function alFoot(e) {
  const m = e.mv, t = ++e.mt;
  const step = v => { e.x = alClamp(e.x + e.f * v); };
  if (m === "combo") {   // three slashes, a held breath before the last
    const AT = [14, 30, 62], k = t <= AT[0] ? 0 : t <= AT[1] ? 1 : 2;
    const struck = t >= AT[0] && t < AT[0] + 5 ? 0 : t >= AT[1] && t < AT[1] + 5 ? 1 : t >= AT[2] ? 2 : -1;
    e.am = "cut" + ((struck >= 0 ? struck : k) + 1); e.af = struck >= 0 ? 1 : 0;
    e.wu = struck < 0 && AT[k] - t < 9 ? 1 : 0;
    if (AT.includes(t + 3)) { if (t + 3 < AT[2]) e.f = Math.sign(p.x - e.x) || e.f; }
    if (AT.some(a => t >= a - 3 && t < a) && Math.abs(p.x - e.x) > 30) step(5);
    if (AT.includes(t)) { alSfx("swing"); AL.waves.push({ x: e.x + e.f * 14, f: e.f, t: 0 }); alStrike(e, alReach(e, 58), t === AT[2] ? 1.0 : 0.6, { inv: 12, hold: t !== AT[2] }); }
    if (e.mv && t >= AT[2] + 14) alEnd(e, 8);
    return;
  }
  if (m === "gordian") {   // the sword raised, a flash, then through him
    if (e.mi === 0) {
      e.am = "gor"; e.af = 0; e.wu = 1; if (t < 20) e.f = Math.sign(p.x - e.x) || e.f;
      if (t === 20) { flashLight(e.x, e.y - 52, 90, "white", 12); burst(e.x + e.f * 2, e.y - 66, 14, "#ffffff", "spark"); alSfx("ready"); }
      if (t >= 34) { e.mi = 1; e.mt = 0; e.wu = 0; alSfx("heavySwing"); e.goal = alClamp(p.x + e.f * 70, 24); }
      return;
    }
    if (e.mi === 1) {
      e.am = "gor"; e.af = 1; step(13); AL.waves.push({ x: e.x, f: e.f, t: 6 });
      if (!e.hit && Math.abs(p.x - e.x) < 34 && Math.abs(p.y - e.y) < 46) { e.hit = 1; alStrike(e, 1, 1.45); if (!e.mv) return; }
      if ((e.goal - e.x) * e.f <= 0 || t > 26) { e.mi = 2; e.mt = 0; }
      return;
    }
    e.am = "gor"; e.af = 1; if (t >= 16) alEnd(e, 8);
    return;
  }
  if (m === "crescent") {   // a red thorned wave from the blade
    if (e.mi === 0) { e.am = "cres"; e.af = 0; e.wu = 1; e.f = Math.sign(p.x - e.x) || e.f; if (t >= 26) { e.mi = 1; e.mt = 0; e.wu = 0; alSfx("cast", "blood"); pj.push({ x: e.x + e.f * 24, y: G - 18, vx: e.f * 4.4, vy: 0, dm: e.dm * 0.85, l: 200, rw: 13, pk: "alcres", np: 1 }); } return; }
    e.am = "cres"; e.af = 1; if (t >= 16) alEnd(e, 8);
    return;
  }
  if (m === "kneel") {   // Kneel to the King
    if (e.mi === 0) {   // the warning
      e.am = "plant"; e.af = 0; if (t === 1) { alSfx("charge"); fx.push({ x: e.x, y: e.y - 76, vx: 0, vy: -0.4, l: 40, c: "#8ac4ff", t: "!" }); }
      if (t >= 66) { e.mi = 1; e.mt = 0; sh = Math.max(sh, 7); alSfx("turn", "chime"); AL.ring = { x: e.x, r: 0, done: 0 }; }
      return;
    }
    e.am = "plant"; e.af = 1;
    const g = AL.ring; if (!g) { alEnd(e, 4); e.spCd = 900; return; }
    g.r += 5;
    if (!g.done && p.hp > 0 && g.r >= Math.hypot(p.x - g.x, (p.y - 22) - (G - 6))) {
      g.done = 1;
      if (p.roll <= 0 && !(p.dcut > 0)) alKneel(e);
    }
    if (g.r > 660 || (g.done && g.r > Math.abs(p.x - g.x) + 90)) { AL.ring = null; alEnd(e, 4); e.spCd = 900; }
    return;
  }
  alEnd(e, 6);
}
function alKneel(e) {   // caught: he kneels about a second, is barely hurt, and the king is restored a little
  p.inv = 0; p.parry = 0; p.guard = 0; p.atk = 0; p.plunge = 0; p.roll = 0;
  hurt(e.dm * 0.15, Math.sign(p.x - e.x) || 1, { np: 1, nost: 1, kb: 0, inv: 90 });
  if (p.hp <= 0) return;
  p.kneel = 60; p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 90;
  const heal = Math.round(e.mh * 0.05); e.hp = Math.min(e.mh, e.hp + heal);
  fx.push({ x: e.x, y: e.y - 70, vx: 0, vy: -0.6, l: 50, c: "#8ac4ff", t: "+" + heal });
}
function alKneelStep() {   // from stepP: nothing answers him until he rises
  p.kneel--; p.vx = 0; p.vy = 0; p.y = G; p.atk = 0; p.roll = 0; p.parry = 0; p.guard = 0; p.plunge = 0; p.chT = 0; p.jbuf = 0; p.hs = 0;
}
function alTransition(e) {   // the horse dies in blue flame; he stands, untouchable, and does nothing
  e.tr = 1; e.mt = 0; alCancel(e); e.stagger = 0; e.st = 0; e.ghost = 1; e.form = 2;
  e.hp = Math.max(e.hp, Math.floor(e.mh * 0.4)); e.bn = 0; e.bld = 0; e.acid = 0; e.psn = 0;
  pj = pj.filter(o => o.pk !== "alfire");
  AL.dead.push({ kind: "horse", x: e.x, f: e.f, t: 0 });
  sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 8); alSfx("phase"); burst(e.x, G - 34, 34, "#5a9ae0", "ember");
}
function stepAl(e, dx, ad) {
  e.y = G;
  if (e.ent > 0) {   // riding in
    e.ent--; e.ghost = 1; e.x += e.f * 2.6; e.am = "gallop"; e.af = tm / 4 | 0;
    if (tm % 18 === 0) alSfx("hooves");
    if (e.ent === 0) { e.ghost = 0; alSfx("land"); }
    return;
  }
  if (e.form === 1 && e.hp <= e.mh * 0.4) { alTransition(e); return; }
  if (e.tr) {
    e.mt++; e.ghost = 1; e.hp = Math.max(e.hp, Math.floor(e.mh * 0.4)); e.am = e.mt < 80 ? "drop" : "idle"; e.af = tm / 9 | 0;
    e.y = e.mt < 80 ? G - Math.max(0, 34 - e.mt * e.mt * 0.008) : G;
    if (e.mt >= 130) { e.tr = 0; e.ghost = 0; e.w = 22; e.h = 56; e.sp = 3.8 * (DIFFS[diff]?.bossSpeed || 1); e.rec = 4; e.spCd = 420; e.last = ""; }
    return;
  }
  e.ghost = 0; e.wu = e.mv ? e.wu : 0;
  if (e.spCd > 0) e.spCd--;
  if (p.kneel > 0 && e.mv !== "kneel") { e.am = "idle"; e.af = tm / 9 | 0; e.rec = 0; return; }   // no blow on a kneeling man
  if (e.mv) { if (e.form === 1) alMounted(e); else alFoot(e); e.x = alClamp(e.x); return; }
  e.f = Math.sign(dx) || e.f;
  const d = Math.abs(dx), slow = e.chill > 0 ? 0.6 : 1, pick = a => { const o = a.filter(q => q !== e.last); return o.length ? o[R() * o.length | 0] : a[0]; };
  if (e.form === 1) {
    if (e.rec > 0) {   // walking his horse to a better place
      e.rec--;
      const want = d > 190 ? 1 : d < 90 ? -1 : 0, nx = alClamp(e.x + e.f * want * e.sp * slow, 40);
      e.am = Math.abs(nx - e.x) > 0.2 ? "trot" : "idle"; e.af = tm / (e.am === "trot" ? 7 : 10) | 0; e.x = nx;
      return;
    }
    alGo(e, pick(d < 110 ? ["stomp", "pass", "stomp"] : ["charge", "pass", "charge", "stomp"]));
    return;
  }
  e.am = "run"; e.af = tm / 4 | 0;
  if (e.spCd <= 0) { alGo(e, "kneel"); return; }
  if (e.rec > 0) { e.rec--; if (d > 44) e.x = alClamp(e.x + e.f * e.sp * slow); else { e.am = "idle"; e.af = tm / 9 | 0; } return; }
  if (!e.next) e.next = pick(d > 140 ? ["gordian", "crescent", "combo"] : ["combo", "gordian", "combo", "crescent"]);
  if (e.next === "combo" && d > 52) { e.x = alClamp(e.x + e.f * e.sp * slow); return; }   // he closes in first
  alGo(e, e.next); e.next = "";
}
function alDeath(e) {
  if (e.form === 1) { e.dead = 0; e.hp = Math.floor(e.mh * 0.4); if (!e.tr) alTransition(e); return; }   // no one blow takes horse and man
  e.dead = 1; AL.ring = null; AL.on = 0; p.kneel = 0; pj = pj.filter(o => o.pk !== "alfire" && o.pk !== "alcres");
  AL.dead.push({ kind: "man", x: e.x, f: e.f, t: 0 });
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 8); burst(e.x, e.y - 30, 30, "#8ac4ff", "ember"); alSfx("roar");
  skGrant("alexander");
  if (mode !== "bossrush") sSet(alKey("down"), "1");
}
function alTick() {
  AL.tk++;
  if (AL.tree && AL.tree.split != null) AL.tree.split++;
  const s = AL.sum;
  if (s) { s.t++; if (s.t % 8 === 0 && s.t < 70) alSfx("hooves"); if (s.t === 70) { const side = p.x < s.x ? 1 : -1; alSummon(side); } if (s.t > 100) AL.sum = null; }
  if (AL.on) { gate = 0; p.x = Math.max(AL.L + 10, Math.min(AL.R - 10, p.x)); }
  for (const w of AL.waves) w.t++; AL.waves = AL.waves.filter(w => w.t < 12);
  for (const d of AL.dead) d.t++; AL.dead = AL.dead.filter(d => d.t < (d.kind === "man" ? 215 : 100));
}

// ---------- drawing ----------
function alDraw(e) {
  if (e.dead) return;
  const hurtPose = e.stagger > 0 || e.st > 0, mounted = e.form === 1 || (e.tr && e.mt < 2);
  const pose = hurtPose && !e.tr ? "hurt" : mounted ? (AL_HFR[e.am] ? e.am : "idle") : (AL_FR[e.am] ? e.am : "idle");
  if (e.wu > 0 && !hurtPose) { X.save(); X.globalAlpha = 0.6; X.strokeStyle = "#8ac4ff"; X.setLineDash([4, 3]); X.lineWidth = 1.5; X.beginPath(); X.ellipse(e.x, G - 3, mounted ? 40 : 24, 4, 0, 0, 7); X.stroke(); X.restore(); }
  X.save(); X.globalAlpha = 0.3; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, mounted ? 32 : 16, 4, 0, 0, 7); X.fill(); X.restore();
  if (e.mv === "kneel" && e.mi === 0) { const q = e.mt / 66; glow(e.x, e.y - 30, 30 + q * 50, "#4a8cff", 0.3 + q * 0.6); X.save(); X.strokeStyle = "#8ac4ff"; X.lineWidth = 1.5; X.globalAlpha = 0.4 + q * 0.5; X.beginPath(); X.ellipse(e.x, G - 2, 60 - q * 46, 10 - q * 7, 0, 0, 7); X.stroke(); X.restore(); }
  glow(e.x, e.y - 30, mounted ? 46 : 28, "#3a78e0", 0.2);
  alDrawAt(e.x, e.y, e.f, mounted, pose, e.af, 1);
  if (e.hurtT > 0) { X.save(); X.globalAlpha = 0.35 * e.hurtT / 8; X.globalCompositeOperation = "lighter"; alDrawAt(e.x, e.y, e.f, mounted, pose, e.af, 1); X.restore(); }
}
function alDrawPrints() {   // faded hoofprints that stop at the roots
  const t = AL.tree; if (!t || AL.on || t.split != null) return;
  X.save(); X.strokeStyle = "#4a9cff"; X.lineWidth = 1.3; X.globalAlpha = 0.55;
  for (let i = 0; i < 9; i++) { const x = t.x - 14 - (8 - i) * 17, y = G + 2 + (i % 2) * 4 - lift(x); X.beginPath(); X.ellipse(x, y, 3.2, 1.7, 0, -2.2, 2.2); X.stroke(); }
  X.restore();
}
function alDrawSplit(pr) {   // the trunk torn down the middle
  const s = pillarSprite(ci, 2, pr.h), k = Math.min(1, pr.split / 24), a = k * k * 0.62;
  for (const d of [-1, 1]) {
    X.save(); X.translate(pr.x, G + 1); X.rotate(d * a); X.translate(d * k * 3, 0);
    X.beginPath(); X.rect(d < 0 ? -30 : 0, -130, 30, 134); X.clip(); blit(X, s, -30, -124); X.restore();
  }
  glow(pr.x, G - 20, 34, "#4a8cff", 0.5 * (1 - k * 0.6));
}
function alBlueFire(x, h, k) { for (let i = 0; i < 2; i++) { X.fillStyle = i ? AL_C.lfire : AL_C.fire; const w = i ? 2 : 4.5, hh = h * (i ? 0.6 : 1) * (0.7 + 0.3 * Math.sin(tm / 4 + k + i)); X.beginPath(); X.moveTo(x - w, G + 1); X.quadraticCurveTo(x - w * 0.6, G - hh * 0.6, x + Math.sin(tm / 6 + k) * 3, G - hh); X.quadraticCurveTo(x + w * 0.8, G - hh * 0.5, x + w, G + 1); X.fill(); } }
function alDrawWorld() {
  if (AL.on) {
    const s = AL.sum, run = s ? s.t * 8 : 9999, t = AL.tree && !AL.tree.fake ? AL.tree : null, cx = t ? t.x : (AL.L + AL.R) / 2;
    X.save(); X.globalAlpha = 0.85;
    if (t) for (let x = AL.L; x <= AL.R; x += 14) { const d = Math.abs(x - cx); if (d < run && d > run - 130) alBlueFire(x, 20 - (run - d) * 0.12, x); }
    for (const x of [AL.L, AL.R]) if (Math.abs(x - cx) < run) for (let i = 0; i < 3; i++) alBlueFire(x + (i - 1) * 6, i === 1 ? 70 : 46, x + i * 2);
    X.restore();
  }
  for (const w of AL.waves) { X.save(); X.translate(w.x, G - 28); X.scale(w.f, 1); X.globalAlpha = 0.7 * (1 - w.t / 12); X.lineCap = "round"; for (let i = 0; i < 3; i++) { X.strokeStyle = i ? "#c8303f" : "#ffe8ec"; X.lineWidth = 3 - i; X.beginPath(); X.ellipse(8, i * 2, 30 - i * 3, 16 - i * 2, 0, -1.6, 1.2); X.stroke(); } X.restore(); }
  const g = AL.ring;
  if (g) { X.save(); X.lineWidth = 6; X.strokeStyle = "#3a78e0"; X.globalAlpha = 0.45; X.beginPath(); X.arc(g.x, G - 6, g.r, Math.PI, 0); X.stroke(); X.lineWidth = 2; X.strokeStyle = "#cfe8ff"; X.globalAlpha = 0.95; X.stroke(); X.restore(); }
  if (p.kneel > 0) glow(p.x, p.y - 16, 30, "#4a8cff", 0.55);
  drawAlDead();
  for (const d of AL.dead) {
    if (d.kind === "horse") {   // it folds into the fire
      const q = Math.min(1, d.t / 80);
      X.save(); X.translate(d.x, G); X.scale(1 + q * 0.2, 1 - q * 0.85); X.translate(-d.x, -G); alDrawAt(d.x, G, d.f, 1, "hurt", 0, Math.max(0, 1 - q), 0); X.restore();
      const a = d.t < 70 ? 1 : (100 - d.t) / 30;
      X.save(); X.globalAlpha = 0.8 * a; for (let i = -3; i <= 3; i++) alBlueFire(d.x + i * 9, (34 - Math.abs(i) * 6) * a, i * 2); X.restore();
    }
  }
}
function alDrawProj(o) {
  const d = Math.sign(o.vx) || 1;
  X.save();
  if (o.pk === "alfire") { for (let i = 0; i < 3; i++) alBlueFire(o.x - d * i * 7, 17 - i * 4, i * 2 + o.x); }
  else {
    X.translate(o.x, o.y); X.scale(d, 1);
    for (const [c, k] of [["#4a0a14", 1.15], ["#b01a30", 1], ["#ff5265", 0.55]]) { X.fillStyle = c; X.beginPath(); X.moveTo(-10 * k, -18 * k); X.quadraticCurveTo(20 * k, 0, -10 * k, 18 * k); X.quadraticCurveTo(5 * k, 0, -10 * k, -18 * k); X.fill(); }
    X.fillStyle = "#8a1424"; for (const [x, y] of [[-3, -13], [4, -6], [6, 4], [0, 11], [-6, 16]]) { X.beginPath(); X.moveTo(x, y - 2); X.lineTo(x + 8, y - 4); X.lineTo(x + 1, y + 2); X.fill(); }
    if (SET.hcProj) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.beginPath(); X.arc(0, 0, 18, 0, 7); X.stroke(); }
  }
  X.restore();
}

// ---------- Boss Rush ----------
function alRushBtn() {
  if (!alFound()) return "";
  const b = typeof rushBest === "function" ? rushBest(20) : 0;
  return `<button data-ri="20" style="grid-column:1/-1">21. Alexander the Great · Secret<br><small>${b ? "Best " + fmtTime(b) : "No time yet"}</small></button>`;
}
function alRush() {
  mode = "bossrush"; bossRushIdx = 20; rushT = 0; p.w = SWD; p.s = null;
  taleTold = 12; load(65, 1, 1); en = []; qm = 0; portals = []; goal = null; cerPend = null; props = []; arn = null; wWeather = null; msg = ""; mt = 0;
  p.hp = p.mhp; AL.L = 0; AL.R = LW; AL.on = 1; AL.tree = null;
  p.x = 120; alSummon(1);
  say("Boss Rush 21 / 21");
}

// ---------- his arms, as a cloak: the hood gives way to helmet and hair. A change of looks only. ----------
CLOAKS.push({
  id: "alexander", n: "Arms of the Conqueror", d: "He wept when there was no more to take.", bare: 1, eye: "#8ac4ff", hair: ["#a87c3c", "#d0a864", "#f0d490"],
  has: () => skGot("alexander"), how: "Bring down the Conqueror, if you can find him",
  c: { robe: ["#3a2814", "#6a4c2a", "#a8804c"], cloak: ["#171d3c", "#2c3a6e", "#4a5c9c"], red: ["#5a3c14", "#b8903a", "#f0d488"], scarf: ["#171d3c", "#2c3a6e", "#4a5c9c"], boot: ["#3a2814", "#8a6a42", "#c09a62"] },
  on(c, A, k) {
    const [hx, hy] = A.head, [x, y] = A.S, fl = A.flow, w = A.wob;
    if (!k) {   // cuirass, strips, brooch
      lcPoly(c, [x - 5, y + 2, x + 5, y + 2, A.H[0] + 4.4, A.H[1] - 3, A.H[0] - 4.4, A.H[1] - 3], "#8a6a42");
      lcPoly(c, [x - 3.8, y + 3, x + 0.4, y + 3, x + 0.2, y + 8, x - 3, y + 7.4], "#c09a62");
      lcLine(c, [x + 0.3, y + 3, A.H[0] + 0.3, A.H[1] - 3.4], "#4a3420", 0.7); lcLine(c, [x - 3.6, y + 8.6, x + 3.8, y + 8.6], "#4a3420", 0.6); lcLine(c, [A.H[0] - 3.6, A.H[1] - 5.4, A.H[0] + 3.8, A.H[1] - 5.4], "#4a3420", 0.6);
      skStraps(c, A, 7, ["#4a3420", "#8a6a42", "#c09a62"], "#e0bc62", 9);
      lcLine(c, [A.H[0] - 5.2, A.H[1] - 3.2, A.H[0] + 5.2, A.H[1] - 3.2], "#e0bc62", 0.8);
      lcDot(c, x + (A.front ? 0 : 4.6), y + 1.4, 1.5, "#e0bc62"); lcDot(c, x + (A.front ? 0 : 4.6), y + 1.4, 0.6, "#4a3420"); return;
    }
    if (A.front) {
      for (const s of [-1, 1]) lcPoly(c, [hx + s * 3.4, hy - 3, hx + s * 6.6, hy + 2, hx + s * 7.4, hy + 10, hx + s * 4.4, hy + 7, hx + s * 3, hy + 2], "#d0a864");
      lcPoly(c, [hx - 2, hy - 8, hx - 3.4, hy - 16, hx, hy - 17.6, hx + 3.4, hy - 16, hx + 2, hy - 8], "#2c3a6e"); lcLine(c, [hx - 2, hy - 15, hx + 2, hy - 15], "#4a5c9c", 0.6);
      lcPoly(c, [hx - 5.6, hy + 1, hx - 5.8, hy - 3, hx - 3.6, hy - 7.6, hx, hy - 8.6, hx + 3.6, hy - 7.6, hx + 5.8, hy - 3, hx + 5.6, hy + 1, hx + 3.6, hy + 2, hx + 3.4, hy - 3.4, hx - 3.4, hy - 3.4, hx - 3.6, hy + 2], "#8a6a42");
      lcLine(c, [hx - 5.2, hy - 3.4, hx + 5.2, hy - 3.4], "#e0bc62", 0.8); return;
    }
    const sw = fl * 2;
    lcPoly(c, [hx - 3.6, hy - 3, hx - 8 - sw, hy + 1 + w(0, 0.9), hx - 13 - sw * 1.4, hy + 4 + w(1, 1.4), hx - 9 - sw, hy + 5, hx - 14 - sw * 1.5, hy + 10 + w(2, 1.5), hx - 8 - sw, hy + 9, hx - 9 - sw, hy + 14 + w(3, 1.3), hx - 4, hy + 8, hx - 2.4, hy + 2], "#d0a864");
    lcLine(c, [hx - 5, hy, hx - 10 - sw, hy + 3.6 + w(1, 1)], "#f0d490", 0.6); lcLine(c, [hx - 4.6, hy + 3, hx - 8.4 - sw, hy + 8 + w(2, 1)], "#a87c3c", 0.6);
    lcPoly(c, [hx - 5, hy - 5, hx - 7.6 - sw * 0.4, hy - 11, hx - 4, hy - 15.6, hx + 1.6, hy - 17, hx + 7, hy - 13.6, hx + 3, hy - 12, hx - 0.6, hy - 10, hx - 2.4, hy - 7], "#2c3a6e");
    for (let i = 0; i < 4; i++) lcLine(c, [hx - 3 + i * 1.4, hy - 8.6 - i * 0.6, hx - 6 + i * 3, hy - 13 - (i && i < 3 ? 2.6 : 0)], i % 2 ? "#4a5c9c" : "#171d3c", 0.5);
    lcPoly(c, [hx - 5.6, hy + 1, hx - 6, hy - 3, hx - 4.2, hy - 7.2, hx - 0.4, hy - 8.8, hx + 3.6, hy - 7.6, hx + 5.6, hy - 4.2, hx + 4.8, hy - 3.2, hx + 2.6, hy - 3.6, hx - 2.4, hy - 3.2, hx - 2.8, hy + 1.6], "#8a6a42");
    lcLine(c, [hx - 4.2, hy - 7.2, hx - 0.4, hy - 8.8, hx + 3.6, hy - 7.6, hx + 5.6, hy - 4.2], "#c09a62", 0.75); lcLine(c, [hx - 5.8, hy - 3.2, hx + 5, hy - 3.6], "#e0bc62", 0.7);
    lcPoly(c, [hx - 2.6, hy - 3, hx - 0.8, hy - 3, hx - 2.2, hy + 5 + w(2, 0.8), hx - 4, hy + 3], "#f0d490");
  }
});
cloakWear(META.cloak);

// ===== The First Murderer: the fourth secret guardian (Circle IX · Treachery) =====
// In one Treachery trial of each save (4, 6, 7, 8 or 9) the skulls of one pile of bones have a faint blue light in their eyes. Broken, it cracks the ice open;
// whoever jumps in comes down to him, and the gate is shut until he falls. First Blood, Behind the Brother, Threefold Slash, Fivefold Dash, and the Mark.
// He leaves a relic (relic.js) and a cloak (below). In the code he is Cain; the game itself never says that name.
// Hooks: engine.js (load, step, kill, stepE, cancelBossMove, startBossRush), stage.js (breakProp, drawProp), terrain.js (pitOut), render.js (dE, world), ui.js, band.js.
const CAI_C = { s: ["#1d181b", "#3d3434", "#6a5c56"], sl: "#84756c", hair: ["#0f0c10", "#2b252b", "#50474d"], cl: ["#35302e", "#685d56", "#988a7a"], b0: "#2348b8", b1: "#4a90ff", b2: "#b4dcff", k0: "#17151d", k1: "#3b3946" };
const CAI_LV = [4, 6, 7, 8, 9];   // the Treachery trials it may be in, never 5
const CAI = { pile: null, crack: null, hole: null, fall: null, in: 0, shut: 0, prev: null, mk: 0, ghosts: [], trails: [], puffs: [], dead: [], dx: 130 };
const caiKey = k => slotKey("cai_" + k), caiFound = () => sGet(caiKey("found")) === "1";
const caiDone = () => sGet(caiKey("down")) === "1" && SWS.own.includes("cain");   // a relic left lying can still be won
function caiLv() {   // drawn once for each save
  let v = +sGet(caiKey("lv"), 0);
  if (!CAI_LV.includes(v)) { v = CAI_LV[R() * CAI_LV.length | 0]; sSet(caiKey("lv"), String(v)); }
  return v;
}

// ---------- the sprite ----------
// H: hip · l: how far the shoulders lean past it · hF: the knife hand, ka: where the knife points (0 ahead, positive down) · hB: the other hand · fF, fB: the feet · fl: how far hair and cloth stream back
const CAI_FR = { idle: 6, walk: 6, run: 6, hop: 1, coil: 1, lunge: 1, cut: 2, stab: 2, wind: 3, slash: 3, jump: 1, aim: 1, aimg: 1, fly: 1, land: 1, mark: 2, hurt: 1 };
function caiPar(pose, fr) {
  const t = fr / 6 * Math.PI * 2, s = Math.sin(t), P = o => Object.assign({ H: [0, -24], l: 1.5, hF: [10, -20], ka: 0.5, hB: [-8, -21], fF: [6, 0], fB: [-6, 0], fl: 0.1, rot: 0 }, o);
  const step = (r, h, a) => [Math.cos(a) * r, -Math.max(0, Math.sin(a)) * h];
  switch (pose) {
    case "idle": return P({ H: [0, -23.4 + s * 0.5], l: 2.5, hF: [10, -19 + s], hB: [-7, -20 + s * 0.8], fF: [7, 0], fB: [-7, 0] });
    case "walk": return P({ H: [0, -23 - Math.abs(s) * 0.8], l: 4, hF: [9 - s * 2, -20], hB: [-6 + s * 4, -21], fF: step(8, 4, -t), fB: step(8, 4, -t + Math.PI), fl: 0.35 });
    case "run": return P({ H: [0, -21 - Math.abs(s) * 1.6], l: 9, hF: [-9, -27 + s], ka: 2.9, hB: [13 + s * 3, -28], fF: step(14, 9, -t), fB: step(14, 9, -t + Math.PI), fl: 1 });
    case "hop": return P({ H: [0, -25], l: 5, hF: [-7, -24], ka: 2.7, hB: [12, -32], fF: [7, -9], fB: [-8, -5], fl: 0.8 });
    case "coil": return P({ H: [-3, -16], l: 7, hF: [-10, -20], ka: 2.8, hB: [11, -14], fF: [9, 0], fB: [-13, 0], fl: 0.1 });
    case "lunge": return P({ H: [2, -18], l: 11, hF: [-3, -24], ka: 2.9, hB: [17, -24], fF: [15, -1], fB: [-17, -3], fl: 1.2 });
    case "cut": return P([{ H: [3, -20], l: 8, hF: [19, -41], ka: -0.8, hB: [-6, -24], fF: [13, 0], fB: [-12, 0], fl: 0.7 }, { H: [4, -18], l: 9, hF: [21, -20], ka: 0.7, hB: [-5, -30], fF: [14, 0], fB: [-12, 0], fl: 0.6 }][fr]);
    case "stab": return P([{ H: [-1, -24], l: -2, hF: [-9, -52], ka: 0.3, hB: [10, -36], fF: [7, 0], fB: [-8, 0], fl: 0 }, { H: [5, -19], l: 9, hF: [31, -31], ka: 0.12, hB: [-4, -26], fF: [15, 0], fB: [-11, 0], fl: 0.7 }][fr]);
    case "wind": return P([{ H: [-2, -20], l: 2, hF: [-15, -30], ka: 3.1, hB: [11, -30], fF: [9, 0], fB: [-10, 0] }, { H: [-2, -23], l: -2, hF: [-9, -56], ka: -2.3, hB: [10, -32], fF: [8, 0], fB: [-8, 0] }, { H: [-3, -17], l: 5, hF: [-10, -13], ka: 2.3, hB: [12, -26], fF: [10, 0], fB: [-11, 0] }][fr]);
    case "slash": return P([{ H: [4, -20], l: 8, hF: [28, -34], ka: -0.1, hB: [-8, -30], fF: [14, 0], fB: [-13, 0], fl: 0.9 }, { H: [4, -17], l: 11, hF: [25, -14], ka: 0.9, hB: [-3, -34], fF: [15, 0], fB: [-12, 0], fl: 0.6 }, { H: [3, -24], l: 6, hF: [19, -55], ka: -1.1, hB: [-9, -28], fF: [11, 0], fB: [-11, -1], fl: -0.3 }][fr]);
    case "jump": return P({ H: [0, -27], l: 2, hF: [-8, -53], ka: -2.3, hB: [11, -46], fF: [6, -8], fB: [-5, 0], fl: -0.7 });
    case "aim": return P({ H: [-2, -25], l: 5, hF: [-13, -40], ka: 3, hB: [19, -36], fF: [6, -10], fB: [-9, -7], fl: -0.3 });
    case "aimg": return P({ H: [-4, -15], l: 7, hF: [-13, -23], ka: 2.9, hB: [18, -23], fF: [10, 0], fB: [-15, 0], fl: 0.1 });
    case "fly": return P({ H: [-3, -24], l: 13, hF: [28, -28], ka: 0, hB: [-4, -36], fF: [-17, -15], fB: [-24, -23], fl: 1.7 });
    case "land": return P({ H: [-1, -13], l: 6, hF: [16, -8], ka: 0.35, hB: [2, -5], fF: [10, 0], fB: [-12, 0], fl: -0.4 });
    case "mark": return P([{ H: [0, -24], l: 0, hB: [9, -58], hF: [-9, -20], ka: 2.4 }, { H: [1, -23], l: 4, hB: [21, -45], hF: [-9, -22], ka: 2.5, fF: [9, 0], fB: [-8, 0], fl: 0.4 }][fr]);
    case "hurt": return P({ H: [1, -21], l: -5, hF: [9, -16], ka: 1.3, hB: [-14, -28], fF: [9, 0], fB: [-6, 0], fl: -0.6, rot: -0.14 });
  }
  return P({});
}
function caiLick(c, x, y, h, back, k) {   // one tongue of blue fire; k flickers
  const b = h * (0.86 + 0.28 * ((k * 5 + (x * 3 | 0) + 90) % 3) / 2), s = -back * h * 0.7, w = Math.max(0.9, h * 0.2), q = (k + (y | 0) & 1 ? 1 : -1) * h * 0.18;
  lcPoly(c, [x - w, y, x + s * 0.5 - w * 0.9 + q, y - b * 0.5, x + s, y - b, x + s * 0.5 + w * 0.7 + q, y - b * 0.42, x + w, y], CAI_C.b0);
  lcPoly(c, [x - w * 0.55, y, x + s * 0.4 + q * 0.6, y - b * 0.6, x + w * 0.55, y], CAI_C.b1);
}
function caiVein(c, x0, y0, x1, y1, k) {   // a crack of light along a limb
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, L = [];
  for (let i = 0; i <= 4; i++) { const o = i % 2 ? 1.1 : -0.8; L.push(x0 + dx * i / 4 + nx * o, y0 + dy * i / 4 + ny * o); }
  lcLine(c, L, CAI_C.b1, 1.15); lcLine(c, L.slice(2, 8), CAI_C.b2, 0.5);
}
function caiLimb(c, a, b, len, bend, w, cols) {   // two bones from a to b; returns [joint, end]
  let dx = b[0] - a[0], dy = b[1] - a[1]; const d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, 2 * len - 0.3); dx /= d0; dy /= d0;
  const h = Math.sqrt(Math.max(0.2, len * len - d * d / 4)) * bend, e = [a[0] + dx * d, a[1] + dy * d], j = [a[0] + dx * d / 2 - dy * h, a[1] + dy * d / 2 + dx * h];
  lcBone(c, a[0], a[1], j[0], j[1], w, w * 0.8, cols); lcBone(c, j[0], j[1], e[0], e[1], w * 0.85, w * 0.6, cols);
  return [j, e];
}
function caiKnife(c, x, y, a, k) {   // a broad jagged blade, its edge alight
  c.save(); c.translate(x, y); c.rotate(a); c.scale(0.86, 0.86);
  lcLine(c, [-4.4, 0, 2, 0], "#0c0a0e", 2.4); lcLine(c, [2, -2.6, 2, 2.6], CAI_C.k1, 1.3);
  lcPoly(c, [2.4, -2.4, 7, -3.4, 9, -2.5, 13, -3.2, 15, -2, 21.5, 1.4, 15, 3.2, 8, 3.4, 2.4, 2.2], CAI_C.k0);
  lcPoly(c, [3, -1.6, 13, -2, 18, 0.4, 3, 0.4], CAI_C.k1);
  lcLine(c, [3, 2.6, 9, 3.3, 15, 3, 21.6, 1.3], CAI_C.b1, 1.3); lcLine(c, [13, 3, 21.4, 1.3], CAI_C.b2, 0.8);
  c.restore();
  for (const q of [7, 12]) caiLick(c, x + Math.cos(a) * q, y + Math.sin(a) * q - 1.5, 5.5, 0.2, k + q);
}
function caiPaint(c, pose, fr, k) {
  const o = caiPar(pose, fr), H = o.H, S = [H[0] + o.l, H[1] - 17 + Math.abs(o.l) * 0.16], C = CAI_C, fl = o.fl, W = (i, a) => Math.sin(k * 2.1 + i * 1.7) * a;
  c.save(); if (o.rot) { c.translate(0, -24); c.rotate(o.rot); c.translate(0, 24); }
  const foot = (e, col) => { lcPoly(c, [e[0] - 2.2, e[1] - 2.4, e[0] + 1.4, e[1] - 2.4, e[0] + 5.6, e[1] - 0.4, e[0] + 5.2, e[1] + 0.6, e[0] - 2.8, e[1] + 0.6], col); };
  const dark = [C.s[0], "#2b2426", "#463c3b"];
  // the arm and the leg behind
  let A = caiLimb(c, [S[0] - 4.4, S[1] + 2], o.hB, 10, 1, 2.5, dark); lcDot(c, A[1][0], A[1][1], 2, dark[1]); caiVein(c, A[0][0], A[0][1], A[1][0], A[1][1], k); caiLick(c, A[0][0], A[0][1], 6, fl, k); caiLick(c, A[1][0], A[1][1] - 1, 5, fl, k + 1);
  let B = caiLimb(c, [H[0] - 2.4, H[1]], [o.fB[0], o.fB[1] - 2], 13, -1, 3.2, dark); foot([B[1][0], B[1][1] + 2], dark[1]); caiVein(c, B[0][0], B[0][1], B[1][0], B[1][1], k); caiLick(c, B[1][0] - 1, B[1][1], 6, fl, k + 2);
  // the long rags behind the legs
  for (const [x, l, i] of [[-4.6, 15, 0], [-1.4, 11, 1]]) lcPoly(c, [H[0] + x - 1.6, H[1] + 1, H[0] + x + 1.8, H[1] + 1, H[0] + x - fl * l * 0.9 + W(i, 0.7), H[1] + l - Math.abs(fl) * l * 0.42], C.cl[0]);
  B = caiLimb(c, [H[0] + 2, H[1]], [o.fF[0], o.fF[1] - 2], 13, -1, 3.4, C.s); foot([B[1][0], B[1][1] + 2], C.s[1]); caiVein(c, H[0] + 2.6, H[1] + 5, B[0][0], B[0][1], k); caiVein(c, B[0][0], B[0][1], B[1][0], B[1][1], k); caiLick(c, B[0][0] + 1, B[0][1] + 4, 6, fl, k); caiLick(c, B[1][0], B[1][1], 6.5, fl, k + 1);
  // the body: lean, the ribs showing
  lcPoly(c, [S[0] - 6, S[1] + 1, S[0] - 3, S[1] - 1.6, S[0] + 3.4, S[1] - 1.6, S[0] + 6.2, S[1] + 1, H[0] + 5 + (S[0] - H[0]) * 0.45, S[1] + 9, H[0] + 4.2, H[1] + 0.6, H[0] - 4, H[1] + 0.6, H[0] - 4.6 + (S[0] - H[0]) * 0.45, S[1] + 9], C.s[1]);
  lcPoly(c, [S[0] - 0.6, S[1] + 1.4, S[0] + 5, S[1] + 1.6, S[0] + 4.4, S[1] + 5.8, S[0] + 0.4, S[1] + 6.4], C.s[2]); lcPoly(c, [S[0] - 4.8, S[1] + 1.8, S[0] - 1.4, S[1] + 1.6, S[0] - 1.2, S[1] + 5.8, S[0] - 4, S[1] + 5.6], "#54484a");
  const mx = (S[0] + H[0]) / 2 + 0.6, my = (S[1] + H[1]) / 2 + 2; for (const y of [0, 3]) { lcLine(c, [mx - 2.8, my + y, mx - 0.4, my + y + 0.4], C.s[0], 0.7); lcLine(c, [mx + 0.6, my + y + 0.4, mx + 3.2, my + y], C.sl, 0.7); }
  lcLine(c, [S[0] + 4.6, S[1] - 0.6, S[0] + 1, S[1] + 4.6, S[0] + 3.4, S[1] + 8.4, mx + 3, my + 3], C.b1, 1.1); lcLine(c, [S[0] - 4.6, S[1] + 1, S[0] - 1.8, S[1] + 5], C.b1, 0.9); lcLine(c, [S[0] + 3.4, S[1] + 1, S[0] + 1, S[1] + 4.6], C.b2, 0.5);
  // the cloth round his waist
  for (const [x, l, i] of [[4.2, 12, 2], [0.8, 16, 3], [-2.6, 10, 4]]) { const ex = H[0] + x - fl * l * 0.8 + W(i, 0.8), ey = H[1] + l - Math.abs(fl) * l * 0.38; lcPoly(c, [H[0] + x - 1.7, H[1] + 1, H[0] + x + 1.6, H[1] + 1, ex, ey], C.cl[i % 2 ? 2 : 1]); }
  lcPoly(c, [H[0] - 5, H[1] - 1.6, H[0] + 5, H[1] - 2.4, H[0] + 5.6, H[1] + 2.4, H[0] + 1, H[1] + 4.4, H[0] - 5.4, H[1] + 2.8], C.cl[1]); lcLine(c, [H[0] - 4.8, H[1] + 2, H[0] + 5, H[1] - 1.4], C.cl[2], 1.1); lcLine(c, [H[0] - 5, H[1] + 0.2, H[0] + 2, H[1] - 1.4], C.cl[0], 0.7);
  // the head: no face to be seen, only the hair hanging over it
  const hx = S[0] + 1.6 + o.l * 0.12, hy = S[1] - 6.2; lcPoly(c, [S[0] - 2, S[1], S[0] + 2.6, S[1], hx + 1.6, hy + 2, hx - 2, hy + 2], C.s[0]);
  lcPoly(c, [hx - 3.6, hy - 3, hx + 3.6, hy - 3, hx + 4, hy + 1.6, hx + 1.8, hy + 4.6, hx - 1.8, hy + 4.2], C.s[0]);
  const sw = fl * 2.4;
  for (const [a, b, u, v] of [[-3, -3, -7.4, -4.4], [-3.4, -1, -7.6, 0.6], [-3, 0, -6.2, 4.6], [-2, -4, -5, -8.2], [0, -5, -1, -9.6], [2, -4, 3.4, -8.4]]) lcPoly(c, [hx + a - 1.5, hy + b + 1.4, hx + a + 1.8, hy + b - 1, hx + u - sw * (u < 0 ? 1.2 : 0.5) + W(a, 0.4), hy + v + Math.abs(sw) * 0.3], C.hair[1]);
  lcPoly(c, [hx - 4.6, hy + 1, hx - 4.4, hy - 4, hx - 1, hy - 6.4, hx + 2.8, hy - 5.6, hx + 4.8, hy - 2, hx + 4, hy - 0.4, hx - 1, hy - 1], C.hair[1]);
  for (let i = 0; i < 5; i++) { const x = hx - 2.6 + i * 1.7; lcPoly(c, [x - 1, hy - 2, x + 1.1, hy - 2, x + 0.6 - sw * 0.5 + W(i, 0.3), hy + 3 + (i * 7 % 3)], C.hair[i % 2 ? 1 : 0]); }
  for (const [a, u, v] of [[-2, -4.6, 0.4], [0, -0.8, 1.6], [2, 3, 0.4]]) lcLine(c, [hx + a * 0.4, hy - 5.6, hx + a, hy - 3.4, hx + u * 0.9, hy + v], C.hair[2], 0.6);
  // fire at the shoulders, and the arm with the knife
  caiLick(c, S[0] - 4.6, S[1] + 1, 7, fl, k + 1);
  A = caiLimb(c, [S[0] + 3.8, S[1] + 2], o.hF, 10.5, o.hF[0] > S[0] + 6 ? 1 : -1, 2.6, C.s); caiVein(c, S[0] + 4, S[1] + 2, A[0][0], A[0][1], k); caiVein(c, A[0][0], A[0][1], A[1][0], A[1][1], k);
  caiKnife(c, A[1][0], A[1][1], o.ka, k); lcDot(c, A[1][0], A[1][1], 2.1, C.s[2]); caiLick(c, S[0] + 5, S[1] + 1, 8.5, fl, k); caiLick(c, A[0][0], A[0][1], 6, fl, k + 2);
  if (pose === "mark") { const q = caiLimb(c, [S[0] - 4.4, S[1] + 2], o.hB, 10, 1, 2.4, C.s)[1]; lcDot(c, q[0], q[1], 3.6, C.b0); lcDot(c, q[0], q[1], 2.6, C.b1); lcDot(c, q[0], q[1], 1.2, C.b2); }
  c.restore();
}
const CAI_LOOK = { hi: 1.3, lo: 0.72, out: [8, 7, 14], white: "rgba(200,226,255,0.85)" };
const caiSpr = (pose, fr, k) => mkSprite("CAI" + pose + fr + "|" + k, 136, 124, 68, 92, c => { caiPaint(c, pose, fr, k); return [0, 0]; }, CAI_LOOK);
function caiDrawAt(x, y, f, pose, fr, al = 1, rot = 0, white = 0) {
  const s = caiSpr(pose, (fr | 0) % CAI_FR[pose], (tm / 5 | 0) % 3);
  X.save(); if (al < 1) X.globalAlpha *= al; X.translate(x | 0, y | 0); X.scale(f, 1); if (rot) { X.translate(0, -26); X.rotate(rot); X.translate(0, 26); }
  if (al >= 1 && !white) blitRim(X, s, -68, -92, "#2f5fd0", 0.55);
  blit(X, s, -68, -92, white); X.restore();
}

// ---------- the pile of bones, and the ice under it ----------
function caiLoad() {   // called when a trial is loaded
  Object.assign(CAI, { pile: null, crack: null, hole: null, fall: null, in: 0, shut: 0, mk: 0, ghosts: [], trails: [], puffs: [], dead: [] });
  if (seOn() || mode !== "descent" || daily || ci !== 8 || boss || !CAI_LV.includes(n) || caiDone() || n !== caiLv()) return;
  const level = x => x > 230 && x < LW - 200 && [-34, -17, 17, 34].every(d => Math.abs(lift(x + d) - lift(x)) < 0.5) && !pits.some(q => x + 52 > q[0] && x - 52 < q[1]);
  const clear = x => level(x) && !hazards.some(h => h.type !== "mist" && Math.abs(h.x - x) < h.w / 2 + 34) && !props.some(q => q.x !== x && Math.abs(q.x - x) < 46);
  const piles = props.filter(q => q.kind === "bonepile" && clear(q.x));
  let pr = piles[R() * piles.length | 0];
  if (!pr) {   // the trial has none that will do: one is laid down
    let x = null; const at = 0.3 + R() * 0.4;
    for (const ok of [clear, level]) for (let i = 0; i < 60 && x == null; i++) { const q = Math.round(LW * (0.16 + (at - 0.16 + i * 0.0131) % 0.68)); if (ok(q)) x = q; }
    if (x == null) x = Math.round(offPit(LW * 0.5, 60));
    props = props.filter(q => Math.abs(q.x - x) >= 46); hazards = hazards.filter(h => h.type === "mist" || Math.abs(h.x - x) >= h.w / 2 + 34);
    pr = { kind: "bonepile", x, hp: 1 }; props.push(pr);
  }
  pr.cai = 1; CAI.pile = pr;
}
function caiEyes(pr) {   // a faint light in the eyes of the skulls
  X.save(); X.globalCompositeOperation = "lighter";
  for (const [x, y, s] of [[27, 49, 5], [38, 54, 4.4], [22, 56, 3.8]]) for (const d of [-0.55, 0.15]) {
    const a = 0.5 + 0.2 * Math.sin(tm / 26 + x), ex = (pr.x | 0) + x - 32 + d * s, ey = G - 62 + y - s * 0.2;
    X.globalAlpha = a; X.fillStyle = "#4a90ff"; X.fillRect(ex, ey, s * 0.42, s * 0.5); X.globalAlpha = a * 0.22; X.fillRect(ex - 1, ey - 1, s * 0.42 + 2, s * 0.5 + 2);
  }
  X.restore();
}
function caiCrack(pr) {   // the pile is broken: the ice gives way
  CAI.pile = null; CAI.crack = { x: pr.x, t: 0 }; sh = Math.max(sh, 6); achSfx("smash", "stone"); burst(pr.x, G - 12, 14, "#4a90ff", "wisp");
}
function caiPitFall() {   // called by pitOut() in terrain.js
  if (CAI.fall) { p.y = G + 80; p.vy = 0; return true; }
  if (!CAI.hole || CAI.hole !== (p.pit || pitAt(p.x))) return false;
  CAI.fall = 1; sSet(caiKey("found"), "1"); p.y = G + 80; p.vy = 0; p.inv = 60; achSfx("land"); triggerTransition(caiEnter); return true;
}
function caiArena(full) {   // a hall of ice under the lake
  const was = DISC.bosses[16]; taleTold = 16; load(85, full, 1); DISC.bosses[16] = was;
  en = []; props = []; hazards = []; portals = []; pj = []; goal = null; qm = 0; cerPend = null; antMd = null; arn = null; wWeather = null; msg = ""; mt = 0; CAI.in = 1;
}
function caiEnter() {
  const keep = [p.hp, lv, n, trialT, hitless];
  caiArena(0); [p.hp, lv, n, trialT, hitless] = keep; ci = 8;
  Object.assign(p, { x: CAI.dx, y: -50, vx: 0, vy: 0, inv: 50, hs: 0, f: 1 });
  caiSummon(LW - 190).ent = 70;
}
function caiSummon(x) {
  const e = sp("brute", x, 0, 0), D = DIFFS[diff] || {}, mh = Math.round(560 * (D.bossHp || 1) * (1 + ngp * 0.4));
  return Object.assign(e, {
    boss: 1, bi: 21, songBi: 9, cai: 1, form: 1, ab: [], ai: 0, ct: 0, a: "#4a90ff", c: "#2348b8", w: 26, h: 54, sp: 3.1 * (D.bossSpeed || 1), r: 60, dm: (22 + 8 * 2) * (D.dmgIn || 1), hp: mh, mh, stagger: 0,
    bossName: "The First Murderer", bossTeam: "", skin: 0, arrivalAt: tm, hot: 1, elite: 0, y: G, mv: 0, mi: 0, mt: 0, rec: 24, ent: 50, al: 0, ghost: 1, f: -1, am: "idle", af: 0, rot: 0, nAtk: 0, last: "", fiveCd: 420, crossCd: 700, markCd: 300, evCd: 0, poise: 1e9, mpoise: 1e9
  });
}
function caiTick() {
  const c = CAI.crack, live = en.some(e => e.cai && !e.dead);
  if (c && ++c.t % 9 === 0 && c.t < 45) { sh = Math.max(sh, 3); burst(c.x + (R() - 0.5) * 50, G - 3, 4, "#cfeaff", "chip"); achSfx("smash", "stone"); }
  if (c && c.t >= 46) {   // a hole, wide enough for a man
    const q = [c.x - 27, c.x + 27]; CAI.crack = null; CAI.hole = q; pits.push(q); decals = decals.filter(d => Math.abs(d.x - c.x) > 40);
    sh = Math.max(sh, 10); achSfx("land"); burst(c.x, G - 4, 26, "#cfeaff", "chip"); burst(c.x, G - 4, 12, "#4a90ff", "wisp");
  }
  if (CAI.fall) { p.hs = Math.max(p.hs, 2); p.vx = 0; p.inv = Math.max(p.inv, 40); }
  if (CAI.in && !CAI.shut && p.y >= G) { CAI.shut = 1; sh = Math.max(sh, 6); achSfx("gate"); }   // the way out closes behind him
  if (CAI.in && live) gate = 0;
  if (CAI.mk > 0) { CAI.mk--; if (!live || p.hp <= 0) CAI.mk = 0; }
  for (const k of ["ghosts", "trails", "puffs", "dead"]) CAI[k] = CAI[k].filter(o => ++o.t < o.l);
  for (const e of en) if (e.cai && !e.dead && (e.stagger > 0 || e.st > 0 || e.gld > 0) && e.y < G) e.y = Math.min(G, e.y + 7);   // struck out of the air
}

// ---------- his fighting ----------
const caiX = x => Math.max(26, Math.min(LW - 26, x)), caiReach = (e, r, back = 16) => { const d = (p.x - e.x) * e.f; return d > -back && d < r && Math.abs(p.y - e.y) < 50; };
const caiGhost = e => CAI.ghosts.push({ x: e.x, y: e.y, f: e.f, pose: e.am, fr: e.af | 0, rot: e.rot || 0, t: 0, l: 11 });
const caiTrail = (e, k) => { CAI.trails.push({ x: e.x + e.f * 14, y: e.y - 27, f: e.f, k, t: 0, l: 13 }); achSfx("swing"); };
const caiPuff = (x, y) => { CAI.puffs.push({ x, y, t: 0, l: 24 }); burst(x, y - 24, 12, "#4a90ff", "wisp"); achSfx("cast", "ice"); };
function caiCancel(e) { e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.rot = 0; e.al = 1; e.ghost = 0; e.lk = null; e.xp = null; e.am = "hurt"; e.af = 0; }
function caiGo(e, m) { e.mv = m; e.mi = 0; e.mt = 0; e.k = 0; e.last = m; e.nAtk++; e.f = Math.sign(p.x - e.x) || e.f; }
function caiEnd(e, rec) { e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.rot = 0; e.lk = null; e.xp = null; e.rec = Math.round(rec * (DIFFS[diff]?.attackCooldown || 1)); }
function caiStrike(e, on, mult, o) {   // one blow. Parried, it staggers him; landed on a marked man, it heals him a little. Returns 1 when his move was broken
  if (p.hp <= 0 || !on) return 0;
  const parried = p.parry > 0 && p.inv <= 0 && !(o && o.np), hp0 = p.hp, d = e.dm * mult;
  hurt(d, Math.sign(p.x - e.x) || e.f, Object.assign({ nost: 1, inv: 18 }, o));
  if (parried) { caiCancel(e); e.rec = 20; staggerBoss(e, d); return 1; }
  if (p.hp < hp0 && CAI.mk > 0) {
    const h = Math.min(e.mh - e.hp, Math.round(e.mh * 0.05));
    if (h > 0) { e.hp += h; burst(e.x, e.y - 30, 12, "#4a90ff", "wisp"); fx.push({ x: e.x, y: e.y - e.h - 10, vx: 0, vy: -0.7, l: 42, c: "#8ac0ff", t: "+" + h }); }
  }
  return 0;
}
const caiClose = (e, gap, v) => { const d = (p.x - e.x) * e.f - gap; if (d > 0) e.x = caiX(e.x + e.f * Math.min(d, v)); return d <= v; };   // a dash that ends beside the player
const CAI_FIVE = { track: 16, lock: 18, v: 18, gap: 8 };   // steps: he aims, he is locked (the time to get away), how fast he comes, the breath before the next
function caiMove(e, dx) {
  const m = e.mv, T = ++e.mt;
  if (m === "hop") {   // not an attack: he is simply no longer there
    e.am = "hop"; e.af = 0; e.x = caiX(e.x + e.hd * 9.5); e.y = G - Math.sin(T / 11 * Math.PI) * e.hh; if (T % 2) caiGhost(e);
    if (T >= 11) { e.y = G; e.mv = 0; e.mt = 0; }
    return;
  }
  if (m === "blood") {   // First Blood: a dash and two quick cuts
    if (e.mi === 0) { e.am = "coil"; e.wu = 1; if (T === 1) achSfx("telegraph"); if (T < 14) e.f = Math.sign(dx) || e.f; if (T >= 24) { e.mi = 1; e.mt = 0; } }
    else if (e.mi === 1) { e.am = "lunge"; caiGhost(e); if (caiClose(e, 34, 13) || T > 22) { e.mi = 2; e.mt = 0; } }
    else {
      const second = T > 13; e.wu = 0; e.am = T < 5 ? "lunge" : "cut"; e.af = second ? 1 : 0;
      if (T === 5) { caiTrail(e, "up"); if (caiStrike(e, caiReach(e, 58), 0.55, { kb: 0.35, inv: 8 })) return; }
      if (T === 13) e.f = Math.sign(dx) || e.f;
      if (T === 17) { caiClose(e, 30, 12); caiTrail(e, "down"); if (caiStrike(e, caiReach(e, 58), 0.6)) return; }
      if (T >= 26) caiEnd(e, 26);
    }
    return;
  }
  if (m === "behind") {   // gone in blue fire, and there at the player's back
    if (e.mi === 0) { e.am = "coil"; e.al = Math.max(0, 1 - T / 12); if (T === 1) caiPuff(e.x, e.y); if (T >= 12) { e.mi = 1; e.mt = 0; e.ghost = 1; } }
    else if (e.mi === 1) { if (T >= 16) { const s = p.x - p.f * 36 < 26 || p.x - p.f * 36 > LW - 26 ? -p.f : p.f; e.x = caiX(p.x - s * 36); e.f = s; e.y = G; e.mi = 2; e.mt = 0; caiPuff(e.x, e.y); achSfx("telegraph"); } }
    else if (e.mi === 2) { e.am = "stab"; e.af = 0; e.wu = 1; e.al = Math.min(1, T / 6); e.ghost = T < 5 ? 1 : 0; if (T >= 26) { e.mi = 3; e.mt = 0; e.wu = 0; } }
    else { e.am = "stab"; e.af = 1; if (T < 4) e.x = caiX(e.x + e.f * 5); if (T === 3) { caiTrail(e, "thrust"); if (caiStrike(e, caiReach(e, 60), 0.85)) return; } if (T >= 20) caiEnd(e, 28); }
    return;
  }
  if (m === "three") {   // Threefold Slash: a breath, a dash, a cut, three times
    if (e.mi === 0) { e.am = "wind"; e.af = e.k; e.wu = 1; if (T === 1) achSfx("telegraph"); if (T < 14) e.f = Math.sign(dx) || e.f; if (T >= 20) { e.mi = 1; e.mt = 0; } }
    else if (e.mi === 1) { e.am = "lunge"; caiGhost(e); if (caiClose(e, 34, 15) || T > 16) { e.mi = 2; e.mt = 0; e.wu = 0; } }
    else {
      e.am = T < 4 ? "lunge" : "slash"; e.af = e.k;
      if (T === 4) { caiTrail(e, ["flat", "down", "up"][e.k]); if (caiStrike(e, caiReach(e, 60), 0.62)) return; }
      if (T >= 13) { e.mi = 0; e.mt = 0; if (++e.k >= 3) caiEnd(e, 34); }
    }
    return;
  }
  if (m === "five") { caiFive(e, T); return; }
  if (m === "cross") { caiCross(e, T); return; }
  if (m === "mark") {
    e.am = "mark"; e.af = e.mi; e.wu = 0; if (T === 1 && !e.mi) achSfx("charge");
    if (e.mi === 0 && T >= 28) { e.mi = 1; e.mt = 0; CAI.mk = 300; achSfx("cast", "ice"); burst(p.x, p.y - 58, 12, "#4a90ff", "wisp"); }
    else if (e.mi === 1 && T >= 14) { e.mv = 0; e.mt = 0; e.rec = 6; }
    return;
  }
  e.mv = 0;
}
// Fivefold Dash: he leaps, takes aim and dives; then four more, rising, diving and low, in no fixed order. Once he is locked the line does not move.
function caiFive(e, T) {
  const F = CAI_FIVE;
  if (e.mi === 0) {   // the leap
    if (T === 1) { const q = ["rise", "dive", "low", ["rise", "dive", "low"][R() * 3 | 0]]; for (let i = 3; i > 0; i--) { const j = R() * (i + 1) | 0; [q[i], q[j]] = [q[j], q[i]]; } e.seq = ["dive", ...q]; achSfx("launch"); }
    e.am = "jump"; e.af = 0; e.y = G - 92 * Math.sin(Math.min(1, T / 18) * Math.PI / 2); if (T % 3 === 0) caiGhost(e);
    if (T >= 18) { e.mi = 1; e.mt = 0; }
    return;
  }
  const kind = e.seq[e.k], air = kind === "dive";
  if (e.mi === 1) {   // he takes his place and the line follows the player; then it is locked
    const track = e.k ? F.track : F.track + 12;
    if (T === 1) { const w = air ? 116 : kind === "rise" ? 86 : 130; let s = Math.sign(e.x - p.x) || -e.f; if (p.x + s * w < 30 || p.x + s * w > LW - 30) s = -s; e.go = [caiX(p.x + s * w), air ? G - 92 : G]; }
    if (T <= track) {
      e.x += (e.go[0] - e.x) * 0.24; e.y += (e.go[1] - e.y) * 0.24; if (T === track) { e.x = e.go[0]; e.y = e.go[1]; } if (T < 10 && T % 2) caiGhost(e);
      const y0 = kind === "rise" ? e.y - 12 : e.y - 24, ax = p.x - e.x, s = Math.sign(ax) || e.f, ay = p.y - (kind === "rise" ? 34 : 22) - y0;
      let a = kind === "low" ? 0 : Math.atan2(ay, Math.max(10, Math.abs(ax)));   // how far the line tilts, seen from the side he faces
      if (kind === "rise") a = Math.max(-0.95, Math.min(-0.22, a)); else if (air) a = Math.max(0.3, Math.min(1.25, a));
      e.f = s; e.rot = a; e.lk = { x: e.x, y: y0, a, s, on: 0 };
    }
    if (T === track + 1) { e.lk.on = 1; achSfx("telegraph"); flashLight(e.x, e.y - 26, 90, "ice", 12); }
    e.am = air ? "aim" : "aimg"; e.af = 0;
    if (T >= track + F.lock) { e.mi = 2; e.mt = 0; e.hit = 0; e.cx = e.lk.x; e.cy = e.lk.y; achSfx("cut"); caiTrail(e, "dash"); }
  } else if (e.mi === 2) {   // straight along the line
    const L = e.lk; e.am = "fly"; e.rot = L.a; caiGhost(e);
    for (let i = 0; i < 3; i++) {   // in three short pieces, so that nothing is passed over
      e.cx += L.s * Math.cos(L.a) * F.v / 3; e.cy += Math.sin(L.a) * F.v / 3;
      if (!e.hit && p.inv <= 0 && p.hp > 0 && Math.abs(e.cx - p.x) < 21 && Math.abs(e.cy - (p.y - 22)) < 27) { e.hit = 1; caiStrike(e, 1, 1.4, { np: 1, inv: 30 }); sh = Math.max(sh, 8); }
    }
    e.x = caiX(e.cx); e.y = Math.min(G, e.cy + 24);
    if (T >= 14 || e.y < G - 140 || (kind === "dive" && e.cy >= G - 20) || e.x !== e.cx) { e.mi = 3; e.mt = 0; e.lk = null; e.rot = 0; if (e.y >= G - 2) { e.y = G; burst(e.x, G - 4, 8, "#cfeaff", "chip"); sh = Math.max(sh, 3); } }
  } else {
    e.am = e.y < G ? "hop" : "land"; e.af = 0;
    if (T >= F.gap) { e.mi = 1; e.mt = 0; if (++e.k >= 5) { caiEnd(e, 62); e.spent = 1; } }
  }
}
// Crossed Paths: eight dashes from wall to wall, each leaving a thin line; the lines shine, and then every one of them is a slash. Only the gaps between them are safe.
const CAI_X = { warn: 44, dash: 9, shine: 60, live: 5, fade: 14, n: 8, w: 26, gap: 15, dmg: 2.2 };   // steps: the warning, one dash, the light, the blow, its end · how many · half a slash's width · half a gap's width
const caiFloor = x => G - lift(Math.max(0, Math.min(LW, x)));   // the ground as it is seen
function caiXHit(L, x0, x1, y0, y1) {   // does the slash L, exactly as it is painted, touch this box?
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, dx = L.x1 - L.x0, dy = L.y1 - L.y0, l = Math.hypot(dx, dy), u = dx / l, v = dy / l, mx = cx - (L.x0 + L.x1) / 2, my = cy - (L.y0 + L.y1) / 2;
  return Math.abs(mx) < hx + Math.abs(u) * l / 2 + Math.abs(v) * L.w && Math.abs(my) < hy + Math.abs(v) * l / 2 + Math.abs(u) * L.w && Math.abs(mx * u + my * v) < l / 2 + hx * Math.abs(u) + hy * Math.abs(v) && Math.abs(my * u - mx * v) < L.w + hx * Math.abs(v) + hy * Math.abs(u);
}
const caiXMan = (L, x, y) => { const f = y - lift(x); return caiXHit(L, x - 6, x + 6, f - 42, f - 2); };   // a man at x, his feet at y
function caiXPlan() {   // the gaps first, so that there is one near wherever he may be; then the lines, which leave those alone and shut everything else
  let best = null;
  for (let go = 0; go < 4 && !(best && best.bad < 24); go++) {
    const gaps = [], first = Math.max(34, Math.min(LW - 34, p.x + (R() < 0.5 ? -1 : 1) * (30 + R() * 50)));
    const room = () => 150 + R() * 40; gaps.push(first); for (let x = first - room(); x > 30; x -= room()) gaps.unshift(x); for (let x = first + room(); x < LW - 30; x += room()) gaps.push(x); if (gaps[0] > 112) gaps.unshift(Math.max(30, gaps[0] - 150)); if (gaps[gaps.length - 1] < LW - 112) gaps.push(Math.min(LW - 30, gaps[gaps.length - 1] + 150));
    const open = []; for (let x = 10; x <= LW - 10; x += 6) if (gaps.every(g => Math.abs(g - x) > CAI_X.gap - 5)) for (const h of [0, 34, 68]) open.push([x, G - h, h ? 0.2 : 1]);
    const lines = [], ends = [-20, ...gaps, LW + 20]; let left = open;
    const lay = (from, to, tries) => {   // of many lines through this stretch of floor, the one that shuts the most of what is still open
      let top = null, most = 0; const near = left.filter(o => o[0] > from - 60 && o[0] < to + 60);
      for (let j = 0; j < tries; j++) {
        const a = (0.3 + R() * 0.85) * (R() < 0.5 ? -1 : 1), L = caiXLine(from + R() * (to - from), a);
        if (!L || lines.some(q => Math.abs(q.a - a) < 0.03) || gaps.some(g => { const f = caiFloor(g); return caiXHit(L, g - CAI_X.gap, g + CAI_X.gap, f - 46, f); })) continue;
        let k = 0; for (const o of near) if (caiXMan(L, o[0], o[1])) k += o[2]; if (k > most) { most = k; top = L; }
      }
      if (top) { lines.push(top); left = left.filter(o => !caiXMan(top, o[0], o[1])); }
    };
    for (let i = 1; i < ends.length && lines.length < CAI_X.n; i++) lay(ends[i - 1], ends[i], 150);
    for (let i = 0; i < 6 && lines.length < CAI_X.n; i++) {   // the lines left over go where there is the most room
      let at = 0, most = -1; for (let x = 0; x < LW; x += 40) { const k = left.reduce((q, o) => q + (Math.abs(o[0] - x) < 60 ? o[2] : 0), 0); if (k > most) { most = k; at = x; } } lay(at - 90, at + 90, 70);
    }
    const bad = left.reduce((q, o) => q + o[2], 0) + (CAI_X.n - lines.length) * 100; if (!best || bad < best.bad) best = { bad, lines, gaps };
  }
  for (let i = best.lines.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [best.lines[i], best.lines[j]] = [best.lines[j], best.lines[i]]; }
  return best;
}
function caiXLine(fx, a) {   // through the floor at fx, tilted by a, cut off at the walls, the roof and the ground
  const m = Math.tan(a), Y = x => G - 20 + (x - fx) * m; let A = -30, B = LW + 30; const at = y => fx + (y - G + 20) / m, r = at(-20), d = at(G + 24);
  if (m > 0) { A = Math.max(A, r); B = Math.min(B, d); } else { A = Math.max(A, d); B = Math.min(B, r); }
  return B - A < 120 ? null : { x0: A, y0: Y(A), x1: B, y1: Y(B), a, w: CAI_X.w };
}
function caiCross(e, T) {
  const K = CAI_X;
  if (e.mi === 0) {   // he crouches, and the fire on him flares
    if (T === 1) { const q = caiXPlan(); e.xp = { L: q.lines, gaps: q.gaps, n: 0, u: 0, hit: 0, on: 0 }; e.roll = 0; achSfx("charge"); }
    e.am = "coil"; e.af = 0; e.wu = 1; if (T % 11 === 0) { burst(e.x, e.y - 26, 6, "#4a90ff", "wisp"); flashLight(e.x, e.y - 26, 70 + T, "ice", 8); }
    if (T >= K.warn) { e.mi = 1; e.mt = 0; e.wu = 0; }
    return;
  }
  const Z = e.xp; if (!Z) { caiEnd(e, 40); return; }
  if (e.mi === 1) {   // eight times across the hall
    const L = Z.L[Z.n], k = Math.min(1, T / (K.dash - 2)), s = Z.n % 2 ? 1 - k : k, x = L.x0 + (L.x1 - L.x0) * s, y = L.y0 + (L.y1 - L.y0) * s, d = Z.n % 2 ? -1 : 1;
    if (T === 1) { achSfx("cut"); sh = Math.max(sh, 2); }
    Z.u = k; e.x = caiX(x); e.f = d; e.rot = Math.atan2((L.y1 - L.y0) * d, Math.abs(L.x1 - L.x0)); e.am = "fly"; e.af = 0; e.y = Math.min(G, Math.max(30, y + 26) + lift(e.x)); caiGhost(e);
    if (T >= K.dash) { e.mt = 0; Z.u = 0; if (++Z.n >= Z.L.length) { e.mi = 2; e.rot = 0; e.y = G; Z.on = 0; achSfx("telegraph"); caiPuff(e.x, e.y); } }
    return;
  }
  if (e.mi === 2) {   // the lines shine: the time to get into a gap
    e.am = "wind"; e.af = 1; Z.on = T / K.shine; if (T === K.shine - 16) achSfx("telegraph");
    if (T >= K.shine) { e.mi = 3; e.mt = 0; achSfx("cut"); achSfx("smash", "stone"); sh = Math.max(sh, 14); }
    return;
  }
  e.am = "slash"; e.af = 0; Z.b = T;   // all of them at once
  e.roll = p.roll > 0 || p.dcut > 0 ? 3 : Math.max(0, (e.roll || 0) - 1);
  if (T <= K.live && !Z.hit && p.hp > 0 && Z.L.some(L => caiXMan(L, p.x, p.y)) && (p.inv <= 0 || e.roll)) {   // a dash is no shelter from it, nor is a parry; it strikes once
    Z.hit = 1; if (e.roll) p.inv = 0; caiStrike(e, 1, K.dmg, { np: 1, inv: 40 });
    if (e.mv !== "cross") return;
  }
  if (T >= K.live + K.fade) { caiEnd(e, 66); e.spent = 1; }
}
function caiDrawCross(e) {
  const Z = e.xp; if (!Z || e.mv !== "cross") return;
  X.save(); X.lineCap = "butt";
  const path = (L, u0, u1, w, col, a) => { X.globalAlpha = a; X.strokeStyle = col; X.lineWidth = w; X.beginPath(); X.moveTo(L.x0 + (L.x1 - L.x0) * u0, L.y0 + (L.y1 - L.y0) * u0); X.lineTo(L.x0 + (L.x1 - L.x0) * u1, L.y0 + (L.y1 - L.y0) * u1); X.stroke(); };
  if (e.mi < 3) {
    const f = e.mi === 2 ? (Math.sin(e.mt * (0.35 + Z.on * 0.5)) > 0 ? 1 : 0.45) : 0.75;
    Z.L.forEach((L, i) => {
      if (i > Z.n || i === Z.n && !(Z.u > 0)) return; const u0 = i === Z.n && i % 2 ? 1 - Z.u : 0, u1 = i === Z.n && !(i % 2) ? Z.u : 1;
      if (e.mi === 2) path(L, 0, 1, L.w * 2, "#4a90ff", 0.06 + 0.16 * Z.on);   // how wide it is going to be
      path(L, u0, u1, 4.5, "#2348b8", 0.35 * f); path(L, u0, u1, 1.8, "#4a90ff", f); path(L, u0, u1, 0.8, "#f0f8ff", f);
    });
  } else {
    const q = Z.b <= CAI_X.live ? 0 : (Z.b - CAI_X.live) / CAI_X.fade, k = 1 - q;
    for (const [w, col, a] of [[1, "#2348b8", 0.9], [0.72, "#4a90ff", 0.95], [0.36, "#f0f8ff", 1]]) for (const L of Z.L) path(L, 0, 1, L.w * 2 * w * k, col, a * k);
  }
  X.restore();
}
function stepCai(e, dx, ad) {
  if (e.ent > 0) { e.ent--; e.ghost = 1; e.al = Math.min(1, 1.4 - e.ent / 50); e.am = "idle"; e.af = (tm / 9 | 0) % 6; e.f = Math.sign(dx) || e.f; if (!e.ent) { e.ghost = 0; e.al = 1; } return; }
  for (const k of ["fiveCd", "crossCd", "markCd", "evCd"]) if (e[k] > 0) e[k]--;
  if (e.mv) { caiMove(e, dx); return; }
  e.ghost = 0; e.al = 1; e.rot = 0; e.wu = 0;
  if (e.y < G) { e.y = Math.min(G, e.y + 8); e.am = "hop"; e.af = 0; return; }
  e.f = Math.sign(dx) || e.f;
  const v = e.sp * (e.chill > 0 ? 0.6 : 1), hop = (d, h) => { e.mv = "hop"; e.mt = 0; e.hd = d; e.hh = h; achSfx("roll"); };
  if (e.rec > 0) { e.rec--; e.am = e.spent ? "land" : "idle"; e.af = (tm / 9 | 0) % CAI_FR[e.am]; if (!e.rec) { e.spent = 0; e.gap = 12 + R() * 26; } return; }
  const s = Math.sign(dx) || 1, wall = -s < 0 ? e.x < 90 : e.x > LW - 90;
  if (ad < 78 && p.atk > 7 && e.evCd <= 0 && R() < 0.3) { e.evCd = 100; hop(wall ? s : -s, wall ? 58 : 14); return; }   // he slips away from a blow, over the player if there is a wall behind him
  e.gap = (e.gap == null ? 30 : e.gap) - 1;
  if (e.gap <= 0) {
    e.gap = 12 + R() * 26;
    if (e.markCd <= 0 && e.nAtk >= 2) { e.markCd = 960; caiGo(e, "mark"); return; }
    if (e.crossCd <= 0 && e.last !== "five") { e.crossCd = 1500; e.fiveCd = Math.max(e.fiveCd, 240); caiGo(e, "cross"); return; }   // never next to the Fivefold Dash
    if (e.fiveCd <= 0 && e.last !== "cross") { e.fiveCd = 760; caiGo(e, "five"); return; }
    const L = ["blood", "behind", "three"].filter(q => q !== e.last); caiGo(e, L[R() * L.length | 0]); return;
  }
  if (R() < 0.022) { hop(ad > 170 ? s : wall ? s : -s, ad < 100 && wall ? 58 : 16); return; }   // never long in one place
  const go = ad > 175 ? s : ad < 105 && !wall ? -s : 0;
  if (go) { e.x = caiX(e.x + go * v * (ad > 175 ? 1.7 : 1.15)); e.am = go === s ? "run" : "walk"; e.af = (tm / (go === s ? 3 : 4) | 0) % 6; if (go === s && tm % 4 === 0) caiGhost(e); }
  else { e.am = "idle"; e.af = (tm / 8 | 0) % 6; }
}
function caiDeath(e) {
  e.dead = 1; CAI.mk = 0; CAI.dead.push({ x: e.x, y: e.y, f: e.f, t: 0, l: 90 });
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 8); burst(e.x, e.y - 30, 30, "#4a90ff", "wisp"); achSfx("roar");
  skGrant("cain");
  if (mode === "descent") { sSet(caiKey("down"), "1"); swDropRelic(e, "cain"); }
}

// ---------- drawing ----------
function caiDraw(e) {
  if (e.dead) return;
  const hurt = e.stagger > 0 || e.st > 0, pose = hurt ? "hurt" : e.am || "idle", fr = hurt ? 0 : e.af | 0, al = e.al == null ? 1 : e.al; if (al <= 0) return;
  X.save(); X.globalAlpha = 0.3 * al; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, 16, 3.6, 0, 0, 7); X.fill(); X.restore();
  if (e.wu > 0 && !hurt) { X.save(); X.globalAlpha = 0.7; X.strokeStyle = "#8ac0ff"; X.setLineDash([4, 3]); X.lineWidth = 1.5; X.beginPath(); X.ellipse(e.x, G - 3, 26, 4, 0, 0, 7); X.stroke(); X.restore(); }
  glow(e.x, e.y - 28, 44, "#3a78f0", 0.22 * al);
  if (e.mv === "cross" && !e.mi && !hurt) { const k = Math.min(1, e.mt / CAI_X.warn); glow(e.x, e.y - 26, 40 + 46 * k, "#4a90ff", 0.6 * k); for (let i = 0; i < 7; i++) flame(e.x - 18 + i * 6, e.y + 1, (16 + (i * 5 % 4) * 9) * (0.4 + k), "ice", i * 3); }
  caiDrawAt(e.x, e.y, e.f, pose, fr, al, hurt ? 0 : e.rot || 0, e.fl > 0 ? 1 : 0);
  if (e.wu > 0 && !hurt && e.mv === "behind") starGlint(e.x - e.f * 6, e.y - 56, 9 + Math.sin(tm / 2) * 2, "#d8ecff", 0.95);
}
function caiDrawLine(e) {   // Fivefold Dash: thin and moving while he aims, bright and still once he is locked
  const L = e.lk; if (!L || e.mv !== "five" || e.mi !== 1) return;
  const len = 260, x1 = L.x + L.s * Math.cos(L.a) * len, y1 = Math.min(G - 2, L.y + Math.sin(L.a) * len), q = Math.sin(L.a) > 0.01 ? Math.min(1, (y1 - L.y) / (Math.sin(L.a) * len)) : 1, xe = L.x + (x1 - L.x) * q;
  X.save(); X.lineCap = "round";
  if (L.on) { for (const [w, c, a] of [[9, "#2348b8", 0.35], [4, "#4a90ff", 0.8], [1.6, "#f0f8ff", 1]]) { X.globalAlpha = a * (0.8 + 0.2 * Math.sin(tm)); X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.moveTo(L.x, L.y); X.lineTo(xe, y1); X.stroke(); } }
  else { X.globalAlpha = 0.6; X.strokeStyle = "#6aa8ff"; X.lineWidth = 1.2; X.setLineDash([6, 5]); X.beginPath(); X.moveTo(L.x, L.y); X.lineTo(xe, y1); X.stroke(); }
  X.restore();
  if (L.on) starGlint(L.x + L.s * 10, L.y - 2, 13, "#ffffff", 0.95);
}
function caiDrawMark() {   // the Mark: over his head for as long as it lasts
  const m = CAI.mk; if (!(m > 0) || p.hidden) return;
  const a = Math.min(1, m / 30, (300 - m) / 10 + 0.2) * (m < 70 && (tm >> 2) & 1 ? 0.5 : 1), x = p.x, y = p.y - 62 + Math.sin(tm / 14) * 1.4;
  glow(x, y, 20, "#4a90ff", 0.55 * a);
  X.save(); X.translate(x, y); X.lineCap = "round";
  for (const [w, c] of [[3.6, "#16307c"], [2, "#4a90ff"], [0.8, "#e0f0ff"]]) { X.globalAlpha = a; X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.arc(0, 0, 7.4, -2.2, 3.6); X.moveTo(0, -5); X.lineTo(0, 5.4); X.moveTo(-3.6, -1.6); X.lineTo(3.6, -1.6); X.stroke(); }
  X.restore();
}
function caiDrawHole() {   // under everybody: the cracks as they run, and the light that comes up out of the hole
  const c = CAI.crack, q = CAI.hole;
  if (c) {
    const k = Math.min(1, c.t / 40), y = G - lift(c.x) - 1; X.save(); X.lineCap = "round";
    for (const [w, col] of [[2.6, "#0a1c30"], [1, "#8ac0ff"]]) { X.strokeStyle = col; X.lineWidth = w; for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, l = (14 + i * 5) * k; X.beginPath(); X.moveTo(c.x, y); X.lineTo(c.x + s * l * 0.4, y + 2 + i * 1.6); X.lineTo(c.x + s * l * 0.7, y + 1 + i * 2.4); X.lineTo(c.x + s * l, y + 3 + i * 3); X.stroke(); } }
    X.restore();
  }
  if (q) glow((q[0] + q[1]) / 2, G + 24 - lift(q[0]), 56, "#4a90ff", 0.4 + 0.1 * Math.sin(tm / 18));
}
const caiRoof = x => 15 + 7 * Math.sin(x / 37) + 5 * Math.sin(x / 13 + 2);
function caiDrawWorld() {
  if (CAI.in && mode === "descent" || CAI.in && bossRushIdx === 21) {   // the roof of ice over the hall, and the hole he came down by
    const a = Math.max(0, cam - 10), b = Math.min(LW, cam + 500);
    X.save(); for (const [col, o] of [["#4f8fb6", 0], ["#1c4060", -3], ["#0a1a2c", -8]]) { X.fillStyle = col; X.beginPath(); X.moveTo(a, -60); for (let x = a; x <= b; x += 6) X.lineTo(x, caiRoof(x) + o); X.lineTo(b, -60); X.closePath(); X.fill(); }
    for (let x = Math.floor(a / 39) * 39; x <= b; x += 39) { const k = (x * 7 | 0) % 5, w = 3.4 + k * 0.7, l = 12 + k * 6, y = caiRoof(x) - 2; if (Math.abs(x - CAI.dx) < 26) continue; wPoly(X, "#2c5f86", [x - w, y, x + w, y, x, y + l]); wPoly(X, "#9ad0ea", [x - w, y, x - w * 0.2, y, x, y + l]); }
    X.globalCompositeOperation = "lighter"; X.fillStyle = "rgba(120,180,255,0.07)"; X.beginPath(); X.moveTo(CAI.dx - 16, 0); X.lineTo(CAI.dx + 16, 0); X.lineTo(CAI.dx + 42, G); X.lineTo(CAI.dx - 42, G); X.fill(); X.restore();
    glow(CAI.dx, caiRoof(CAI.dx) - 4, 30, "#a8d4ff", 0.5);
  }
  for (const g of CAI.ghosts) { X.save(); X.globalCompositeOperation = "lighter"; caiDrawAt(g.x, g.y, g.f, g.pose, g.fr, 0.32 * (1 - g.t / g.l), g.rot); X.restore(); }
  for (const u of CAI.puffs) for (let i = 0; i < 7; i++) flame(u.x - 15 + i * 5, u.y + 1, Math.max(0, (18 + (i * 5 % 4) * 9) * Math.sin((1 - u.t / u.l) * 1.57)), "ice", i * 3);
  for (const t of CAI.trails) {   // the path of the knife
    const q = t.t / t.l; X.save(); X.translate(t.x, t.y); X.scale(t.f, 1); X.lineCap = "round";
    for (const [w, c, a] of [[6, "#2348b8", 0.35], [3, "#4a90ff", 0.85], [1.2, "#f0f8ff", 1]]) {
      X.globalAlpha = a * (1 - q); X.strokeStyle = c; X.lineWidth = w * (1 - q * 0.6); X.beginPath();
      if (t.k === "thrust") { X.moveTo(-4, -3); X.lineTo(44, -3); } else if (t.k === "flat") X.ellipse(6, -2, 38, 9, 0, -2.4, 0.7); else if (t.k === "dash") X.ellipse(0, 0, 10, 26, 0, -1.4, 1.4); else X.arc(4, 0, 34, t.k === "up" ? -1.5 : -1.3, t.k === "up" ? 0.6 : 0.9);
      X.stroke();
    }
    X.restore();
  }
  for (const e of en) if (e.cai && !e.dead) { caiDrawLine(e); caiDrawCross(e); }
  caiDrawMark();
  for (const d of CAI.dead) { const q = d.t / d.l; caiDrawAt(d.x, d.y, d.f, "hurt", 0, Math.max(0, 0.98 - q * 1.2)); for (let i = 0; i < 5; i++) flame(d.x - 12 + i * 6, d.y + 1, 44 * Math.sin(Math.min(1, q * 1.1) * 3.1), "ice", i * 4); }
}

// ---------- Boss Rush ----------
function caiRushBtn() {
  if (!caiFound()) return "";
  const b = rushBest(21);
  return `<button data-ri="21" style="grid-column:1/-1">22. The First Murderer · Secret<br><small>${b ? "Best " + fmtTime(b) : "No time yet"}</small></button>`;
}
function caiRush() {
  mode = "bossrush"; bossRushIdx = 21; rushT = 0; p.w = SWD; p.s = null;
  caiArena(1); p.hp = p.mhp; caiSummon(LW - 190);
  say("Boss Rush 22 / 22");
}

// ---------- his colours, as a cloak: the hood is down, over a dark face with blue eyes. A change of looks only. ----------
CLOAKS.push({
  id: "cain", n: "Ash and Blue Fire", d: "The ground remembers what was poured on it.", bare: 1, eye: "#4a90ff", fe: "#5aa8ff", hair: ["#0f0c10", "#2b252b", "#50474d"],
  has: () => skGot("cain"), how: "Nobody down here will speak of it",
  c: { robe: ["#2c2726", "#5c524c", "#94867a"], cloak: ["#151114", "#2c2527", "#5c504c"], red: ["#1a3478", "#2f62c8", "#7ab0f8"], scarf: ["#1c3a94", "#3a78f0", "#a8d4ff"], boot: ["#0f0c0e", "#241e20", "#50464a"], skin: ["#2a1a14", "#4e3426", "#74503c"] },
  on(c, A, k) {
    const [hx, hy] = A.head, [x, y] = A.S, w = A.wob, fl = A.flow;
    if (!k) {   // cracks of blue in the mantle, the hood lying on the shoulders, rags and fire at the hem
      lcPoly(c, [x - 7, y + 1, x - 5.4, y - 4, x - 1, y - 5, x + 4.4, y - 3.6, x + 5, y - 0.4, x - 1, y + 1.4], "#2c2527"); lcLine(c, [x - 5.4, y - 4, x - 1, y - 5, x + 4.4, y - 3.6], "#5c504c", 0.7);
      for (const L of [[-6, 1, -4, 3, -5, 5.4], [3, -1, 5, 2, 4.4, 4.6], [0.6, 7, 2.4, 10.6, 0.6, 14, 2, 18]]) { const P = L.map((q, i) => q + (i % 2 ? y : x)); lcLine(c, P, "#4a90ff", 0.95); lcLine(c, P, "#b4dcff", 0.35); }
      for (let i = 0; i < 6; i++) { const [u, v] = ckHem(A, i / 5), l = 3 + i * 7 % 4; lcPoly(c, [u - 1.5, v - 2, u + 1.5, v - 2, u - 0.4 - fl * 2, v + l * 0.7], i % 2 ? "#94867a" : "#5c524c"); if (i % 2) caiLick(c, u, v - 1, 5, 0.3 + fl * 0.4, i); }
      return;
    }
    const col = i => i % 3 === 2 ? "#50474d" : "#2b252b", sw = fl * 2;   // the hair: loose and ragged, but clear of the eyes
    if (A.front) { for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; lcPoly(c, [hx + u * 4 - 1.3, hy - 4.4 + Math.abs(u) * 1.6, hx + u * 4 + 1.3, hy - 4.4 + Math.abs(u) * 1.6, hx + u * 7.2, hy - 10 + Math.abs(u) * 7 + (i % 2) * 1.6], col(i)); } return; }
    [[-4, 1, -8.4, 4.4], [-4.4, -1, -9.6, 0.8], [-4.2, -3.4, -9, -4.4], [-3, -5.4, -7, -9.4], [-0.8, -6.4, -2.6, -11.4], [1.6, -6.2, 2.4, -10.8], [3.4, -5, 6.4, -7.6]].forEach(([a, b, u, v], i) => lcPoly(c, [hx + a - 1.4, hy + b + 1.3, hx + a + 1.6, hy + b - 0.8, hx + u - (u < 0 ? sw : sw * 0.3), hy + v + w(i, 0.6)], col(i)));
  }
});
cloakWear(META.cloak);
