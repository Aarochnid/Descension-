// ===== Circle NPCs: procedural sprites =====
// Every figure is built from a small rig (humanoid / quadruped) and posed per animation state, in the same
// style as the rest of the cast (2x canvas, hard alpha edge, dark outline, light from the upper left).
// Units are game pixels; the origin is the centre of the feet and the figure faces +x (mirrored by dsNp).
// Angles are measured from straight down, positive = toward the front.
const NPW = 170, NPH = 140, NPAX = 85, NPAY = 112;
const NPN = { idle: 4, walk: 8, wu: 3, atk: 4, hurt: 2, cast: 4, sp: 4, sp2: 3, fly: 4, dive: 3, charge: 4, kick: 3, bite: 4, chew: 4, spit: 3 };
const npSin = Math.sin, npCos = Math.cos, npMax = Math.max;

function npSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const w = NPW * 2, h = NPH * 2, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.lineCap = "round"; c.lineJoin = "round";
    c.scale(2, 2); c.translate(NPAX, NPAY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    lcCrisp(c, w, h);
    const fc = document.createElement("canvas");
    fc.width = w; fc.height = h;
    const fx = fc.getContext("2d");
    fx.drawImage(cv, 0, 0);
    fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(255,240,240,0.78)"; fx.fillRect(0, 0, w, h);
    s = SC[k] = { cv, fl: fc };
  }
  return s;
}
function dsNp(s, x, y, f, flash, al, sc) {
  X.save();
  if (al != null && al < 1) X.globalAlpha = Math.max(0, al);
  X.translate(x | 0, y | 0);
  X.scale(f * (sc || 1), sc || 1);
  X.drawImage(flash ? s.fl : s.cv, -NPAX, -NPAY, NPW, NPH);
  X.restore();
}

// ----- shared drawing helpers -----
function npLimb(c, x, y, L1, L2, a1, a2, w0, w1, col) {
  const kx = x + npSin(a1) * L1, ky = y + npCos(a1) * L1, A = a1 + a2, ex = kx + npSin(A) * L2, ey = ky + npCos(A) * L2, wm = (w0 + w1) / 2;
  lcBone(c, x, y, kx, ky, w0, wm, col);
  lcBone(c, kx, ky, ex, ey, wm, w1, col);
  lcDot(c, kx, ky, wm * 0.98, col[1]);
  return { k: [kx, ky], e: [ex, ey], A };
}
function npEye(c, x, y, r, col) { lcDot(c, x, y, r * 1.6, "rgba(255,200,120,0.25)"); lcDot(c, x, y, r, col); }
function npBat(c, bx, by, lift, L, pal) {   // bat wing: three finger bones and a membrane (spreads backward and up)
  const tips = [];
  for (let i = 0; i < 3; i++) { const a = -1.9 + lift + i * 0.55; tips.push([bx + npSin(a) * L * (1 - i * 0.12), by + npCos(a) * L * (1 - i * 0.12)]); }
  const top = [bx + npSin(-2.35 + lift) * L * 1.05, by + npCos(-2.35 + lift) * L * 1.05];
  lcPoly(c, [bx, by, top[0], top[1], tips[0][0], tips[0][1], tips[1][0], tips[1][1], tips[2][0], tips[2][1]], pal[1]);
  lcPoly(c, [bx, by, top[0], top[1], tips[0][0], tips[0][1], bx - 2, by + L * 0.2], pal[2]);
  lcLine(c, [bx, by, top[0], top[1]], pal[0], 1.1);
  for (const t of tips) lcLine(c, [bx, by, t[0], t[1]], pal[0], 0.8);
}
function npSpear(c, x, y, a, len, shaft, head) {
  const d = [npSin(a), npCos(a)], tx = x + d[0] * len, ty = y + d[1] * len, bx = x - d[0] * len * 0.25, by = y - d[1] * len * 0.25;
  lcLine(c, [bx, by, tx, ty], shaft, 1.4);
  const nx = -d[1], ny = d[0];
  lcPoly(c, [tx, ty, tx - d[0] * 8 + nx * 2.6, ty - d[1] * 8 + ny * 2.6, tx + d[0] * 6, ty + d[1] * 6, tx - d[0] * 8 - nx * 2.6, ty - d[1] * 8 - ny * 2.6], head);
}
function npBlade(c, x, y, a, len, w, col, hi) {
  const d = [npSin(a), npCos(a)], nx = -d[1], ny = d[0], tx = x + d[0] * len, ty = y + d[1] * len;
  lcPoly(c, [x + nx * w, y + ny * w, tx + nx * w * 0.5, ty + ny * w * 0.5, tx + d[0] * 3, ty + d[1] * 3, tx - nx * w * 0.5, ty - ny * w * 0.5, x - nx * w, y - ny * w], col);
  lcLine(c, [x, y, tx, ty], hi, 0.6);
  lcLine(c, [x - nx * 3, y - ny * 3, x + nx * 3, y + ny * 3], "#5a3a10", 1.3);
}
function npTrident(c, x, y, a, len, shaft, head) {
  const d = [npSin(a), npCos(a)], nx = -d[1], ny = d[0], tx = x + d[0] * len, ty = y + d[1] * len;
  lcLine(c, [x - d[0] * len * 0.2, y - d[1] * len * 0.2, tx, ty], shaft, 1.2);
  for (const o of [-3.2, 0, 3.2]) lcPoly(c, [tx + nx * o * 0.5, ty + ny * o * 0.5, tx + nx * o + d[0] * 5, ty + ny * o + d[1] * 5, tx + nx * o * 0.5 + d[0] * 6.5 * (o ? 0.8 : 1.3), ty + ny * o * 0.5 + d[1] * 6.5 * (o ? 0.8 : 1.3), tx + nx * o * 0.4, ty + ny * o * 0.4], head);
  lcLine(c, [tx - nx * 3.2, ty - ny * 3.2, tx + nx * 3.2, ty + ny * 3.2], head, 1);
}

// ----- walking cycle helper -----
function npLegs(t, A, bend) {
  const T = t * 6.2832;
  return [0, 1].map(i => { const ph = T + i * Math.PI; return [A * npSin(ph), -0.12 - (bend || 0.8) * npMax(0, npCos(ph))]; });
}

// ----- humanoid rig -----
// o: h height, leg/arm/tor fractions, hr head radius, hw/sw hip and shoulder half-widths, lw/aw limb widths,
//    sk skin triple, tc torso triple, hover (legs dangle), noLegs + hipY (upper body only); hooks: back torso cover head front.
// P: legs [[a1,a2]x2] (back, front), arms [[a1,a2]x2], ln lean, hdx/hdy head offset, fy lift, hx0 hip x.
function npHum(c, o, P) {
  const h = o.h, ll = (o.leg || 0.23) * h, al = (o.arm || 0.15) * h, tor = (o.tor || 0.3) * h, hr = o.hr || h * 0.095;
  const lw = o.lw || h * 0.052, aw = o.aw || h * 0.04, hw = o.hw || h * 0.07, sw = o.sw || h * 0.085;
  const lg = P.legs || [[0, 0], [0, 0]], ar = P.arms || [[0.12, 0.25], [0.2, 0.35]];
  let hy;
  if (o.noLegs) hy = o.hipY;
  else if (o.hover) hy = -ll * 1.7 - (P.fy || 0);
  else { let low = 0; for (const L of lg) low = npMax(low, ll * npCos(L[0]) + ll * npCos(L[0] + L[1])); hy = -low - (P.fy || 0); }
  const hx = P.hx0 || 0, sh = [hx + (P.ln || 0), hy - tor];
  const head = [sh[0] + (P.hdx || 0) + hr * 0.25, sh[1] - hr * 1.2 + (P.hdy || 0)];
  const J = { hip: [hx, hy], sh, head, hr, o, P, hands: [], feet: [], fa: [], elbow: [] };
  const skin = o.sk, tcol = o.tc || o.sk, lcol = o.lc || o.sk;
  const arm = i => {
    const a = ar[i], r = npLimb(c, sh[0] + (i ? 0.8 : -0.8), sh[1] + tor * 0.08, al, al, a[0], a[1], aw, aw * 0.78, o.ac || skin);
    J.hands[i] = r.e; J.fa[i] = r.A; J.elbow[i] = r.k;
    if (!o.noHand) lcDot(c, r.e[0], r.e[1], aw * 0.95, (o.hc || skin)[1]);
  };
  const leg = i => {
    if (o.noLegs) return;
    const a = lg[i], r = npLimb(c, hx + (i ? 1 : -1), hy, ll, ll, a[0], a[1], lw, lw * 0.72, lcol);
    J.feet[i] = r.e;
    const fa = r.A, fx = npSin(fa + 1.45) * lw * 1.7, fy = npCos(fa + 1.45) * lw * 1.7;
    lcPoly(c, [r.e[0] - 1, r.e[1] - lw * 0.7, r.e[0] + fx, r.e[1] + fy - lw * 0.2, r.e[0] + fx, r.e[1] + lw * 0.6, r.e[0] - 2, r.e[1] + lw * 0.5], (o.fc || lcol)[0]);
  };
  o.back && o.back(c, J, P);
  arm(0); leg(0);
  lcPoly(c, [hx - hw, hy, hx + hw, hy, sh[0] + sw, sh[1], sh[0] - sw, sh[1]], tcol[1]);
  lcPoly(c, [hx - hw, hy, hx, hy, sh[0], sh[1], sh[0] - sw, sh[1]], tcol[2]);
  lcPoly(c, [hx + hw * 0.4, hy, hx + hw, hy, sh[0] + sw, sh[1], sh[0] + sw * 0.4, sh[1]], tcol[0]);
  o.torso && o.torso(c, J, P);
  leg(1);
  o.cover && o.cover(c, J, P);
  lcBone(c, sh[0], sh[1], head[0] - hr * 0.2, head[1] + hr * 0.6, hr * 0.5, hr * 0.45, skin);
  lcDot(c, head[0], head[1], hr, skin[1]);
  lcPoly(c, [head[0] - hr * 0.9, head[1] - hr * 0.2, head[0] - hr * 0.2, head[1] - hr * 0.95, head[0] - hr * 0.1, head[1] + hr * 0.9, head[0] - hr * 0.7, head[1] + hr * 0.6], skin[2]);
  lcPoly(c, [head[0] + hr * 0.45, head[1] - hr * 0.7, head[0] + hr * 0.95, head[1] - hr * 0.1, head[0] + hr * 0.55, head[1] + hr * 0.8, head[0] + hr * 0.2, head[1] + hr * 0.6], skin[0]);
  o.head && o.head(c, J, P);
  arm(1);
  o.front && o.front(c, J, P);
  return J;
}

// ----- quadruped rig -----
// legs: [hind far, fore far, hind near, fore near]; o: L length, bh thickness, ll leg segment, sk triple
function npQuad(c, o, P) {
  const lg = P.legs, ll = o.ll;
  let low = 0; for (const l of lg) low = npMax(low, ll * npCos(l[0]) + ll * npCos(l[0] + l[1]));
  const by = -low - (P.fy || 0), hx = -o.L * 0.36, fx = o.L * 0.36, pit = P.pit || 0;
  const J = { by, hip: [hx, by], fore: [fx, by + pit], o, P, feet: [] };
  const col = o.sk, dk = o.dk || col;
  const lgs = (i, cc) => {
    const a = lg[i], x = i % 2 ? fx : hx, y = (i % 2 ? by + pit : by) + 1, r = npLimb(c, x, y, ll, ll, a[0], a[1], o.lw, o.lw * 0.65, cc);
    J.feet[i] = r.e;
    lcPoly(c, [r.e[0] - 1.5, r.e[1] - 1.5, r.e[0] + 3.2, r.e[1] - 0.5, r.e[0] + 3.2, r.e[1] + 1, r.e[0] - 1.8, r.e[1] + 1], o.hoof || cc[0]);
  };
  o.back && o.back(c, J, P);
  lgs(0, dk); lgs(1, dk);
  c.save(); c.translate(0, by); c.rotate(-pit / o.L * 1.4);
  c.fillStyle = col[1]; c.beginPath(); c.ellipse(0, 0, o.L * 0.5, o.bh, 0, 0, 7); c.fill();
  c.fillStyle = col[2]; c.beginPath(); c.ellipse(-1, -o.bh * 0.35, o.L * 0.42, o.bh * 0.5, 0, 0, 7); c.fill();
  c.fillStyle = col[0]; c.beginPath(); c.ellipse(1, o.bh * 0.55, o.L * 0.42, o.bh * 0.4, 0, 0, 7); c.fill();
  c.restore();
  o.torso && o.torso(c, J, P);
  lgs(2, col); lgs(3, col);
  o.head && o.head(c, J, P);
  o.front && o.front(c, J, P);
  return J;
}

// ----- poses -----
// k: style tweaks. at / wu: arrays of [a1, a2, weaponAngle, lean] for the weapon arm.
function npPose(st, t, k) {
  const A = k.amp == null ? 0.75 : k.amp, T = t * 6.2832, off = k.off || [0.15, 0.3], W = k.arm || [0.2, 0.35, 3.1];
  const stance = [[-0.5, 0.3], [0.45, -0.25]];
  if (st === "walk") { const lg = npLegs(t, A, k.bend); return { legs: lg, arms: [[-lg[0][0] * 0.8, 0.3], k.wwalk || [-lg[1][0] * 0.8, 0.45]], wa: k.wwa == null ? 2.9 : k.wwa, ln: (k.lean || 1.4) + npSin(T * 2) * 0.4, hdy: npSin(T * 2) * 0.3 }; }
  if (st === "wu") { const u = k.wu[Math.min(k.wu.length - 1, Math.round(t * (k.wu.length - 1)))]; return { legs: stance, arms: [off, [u[0], u[1]]], wa: u[2], ln: u[3] }; }
  if (st === "atk") { const u = k.at[Math.min(k.at.length - 1, Math.round(t * (k.at.length - 1)))]; return { legs: stance, arms: [[off[0] + 0.5, off[1]], [u[0], u[1]]], wa: u[2], ln: u[3] }; }
  if (st === "hurt") return { legs: [[0.3, 0.1], [-0.35, 0.15]], arms: [[-0.9, 0.3], [-1.1, 0.3]], wa: 2.2, ln: -3.2, hdx: -1, hdy: 1 };
  const s = npSin(T);
  return { legs: [[-0.1, 0.1], [0.13, -0.1]], arms: [[off[0] + 0.05 * s, off[1]], [W[0] - 0.04 * s, W[1]]], wa: W[2], ln: 0.8 + 0.6 * s, hdy: -0.3 * s };
}

// ===================== SUCCUBUS =====================
const SUCC_V = [
  { sk: ["#454854", "#7a7e8e", "#adb1c2"], hr: ["#16161d", "#272733"], wg: ["#241f2b", "#3d3447", "#5b4a68"] },
  { sk: ["#223c70", "#4570b8", "#82aaee"], hr: ["#0e1430", "#1c2750"], wg: ["#161d3c", "#2a3a72", "#43569c"] },
  { sk: ["#701a1a", "#bc3636", "#ee7a70"], hr: ["#1a0808", "#33100e"], wg: ["#2e0e12", "#561a22", "#7c2c36"] },
  { sk: ["#434e1c", "#788535", "#aebd62"], hr: ["#141808", "#262c10"], wg: ["#1c2210", "#364320", "#52652f"] }
];
function paintSucc(c, st, t, v) {
  const V = SUCC_V[v & 3], T = t * 6.2832;
  const k = {
    amp: 0.95, bend: 1, lean: 2.2, off: [0.2, 0.35], arm: [0.25, 0.4, 3],
    wu: [[-1.9, -0.6, 3, -1.5], [-2.4, -0.5, 3, -2.5], [-2.6, -0.4, 3, -3]],
    at: [[-2.4, -0.4, 3, -2], [0.9, 0.2, 3, 4], [1.9, 0.1, 3, 6], [1.3, 0.3, 3, 3]]
  };
  let P = npPose(st === "cast" || st === "sp" || st === "sp2" ? "idle" : st, t, k);
  if (st === "sp") { // seduction dance: arms overhead, hips swaying
    P = { legs: [[-0.2 + npSin(T) * 0.3, 0.3], [0.25 + npSin(T) * 0.3, -0.2]], arms: [[-2.6 + npSin(T) * 0.5, -0.4], [2.7 - npSin(T) * 0.5, 0.4]], ln: npSin(T) * 2.2, hx0: npSin(T) * 1.4, hdy: npSin(T) * 0.5, hdx: npSin(T) * 0.8 };
  }
  if (st === "cast") P = { legs: [[-0.25, 0.2], [0.2, -0.1]], arms: [[0.2, 0.3], [1.9, -0.2 + npSin(T) * 0.3]], ln: 2 - t * 2, hdy: 0 };
  if (st === "sp2") P = { legs: [[-0.9, 0.5], [0.8, -0.5]], arms: [[-2.3, -0.2], [2.4, 0.2]], ln: 5, fy: 3 };
  npHum(c, {
    h: 40, leg: 0.25, arm: 0.145, tor: 0.28, hr: 3.9, hw: 3, sw: 3.5, lw: 2.1, aw: 1.4, sk: V.sk,
    lc: V.sk, hc: V.sk,
    back(c, J) {
      const s = (st === "walk" || st === "sp2") ? npSin(T) : npSin(T * 0.5);
      npBat(c, J.sh[0] - 1, J.sh[1] + 3, -0.1 + s * 0.25 + (st === "sp2" ? 0.4 : 0), 17, V.wg);
      const hx = J.hip[0], hy = J.hip[1] + 1, sw = npSin(T + 1) * 3;
      c.strokeStyle = V.sk[0]; c.lineWidth = 1.7; c.beginPath(); c.moveTo(hx - 1, hy); c.bezierCurveTo(hx - 9, hy + 3, hx - 13 + sw, hy + 12, hx - 15 + sw, hy + 3); c.stroke();
      lcPoly(c, [hx - 15 + sw, hy + 3, hx - 18 + sw, hy - 1, hx - 15 + sw, hy - 5, hx - 12 + sw, hy - 1], V.sk[1]);
      const hh = J.head;
      lcPoly(c, [hh[0] + 1, hh[1] - 4, hh[0] - 4, hh[1] - 5, hh[0] - 9 - (st === "walk" ? 3 : 0), hh[1] + 8, hh[0] - 7, hh[1] + 15 + npSin(T) * 1.5, hh[0] - 2, hh[1] + 6], V.hr[1]);
    },
    torso(c, J) {
      const hx = J.hip[0], hy = J.hip[1], sx = J.sh[0], sy = J.sh[1];
      lcPoly(c, [sx - 3.4, sy + 1, sx + 3.4, sy + 1, sx + 3, sy + 5, sx - 3, sy + 5], "#241a2e");
      lcPoly(c, [hx - 3.1, hy - 4, hx + 3.1, hy - 4, hx + 3.6, hy + 3, hx - 3.6, hy + 3], "#241a2e");
      lcLine(c, [hx - 3.4, hy - 3.6, hx + 3.4, hy - 3.6], "#d8b050", 0.8);
      lcLine(c, [sx - 3, sy + 4.8, sx + 3, sy + 4.8], "#d8b050", 0.7);
      lcPoly(c, [hx - 1, hy + 3, hx + 3.8, hy + 2.5, hx + 4, hy + 8 + npSin(T) * 0.8, hx + 1, hy + 6.5], "#35243f");
    },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r, h[1] - r * 0.1, h[0] - r * 0.4, h[1] - r * 1.15, h[0] + r * 0.5, h[1] - r * 1.05, h[0] + r * 0.85, h[1] - r * 0.4, h[0] + r * 0.2, h[1] - r * 0.3, h[0] - r * 0.3, h[1] + r * 0.1], V.hr[1]);
      lcLine(c, [h[0] + r * 0.2, h[1] - r * 0.95, h[0] + r * 0.1, h[1] - r * 1.8, h[0] - r * 0.9, h[1] - r * 2.2, h[0] - r * 1.5, h[1] - r * 1.6], "#2b2024", 1.5);
      lcLine(c, [h[0] - r * 0.3, h[1] - r * 1.05, h[0] - r * 0.7, h[1] - r * 1.9, h[0] - r * 1.6, h[1] - r * 2.1, h[0] - r * 2, h[1] - r * 1.4], "#1f171b", 1.5);
      npEye(c, h[0] + r * 0.5, h[1] - 0.2, 0.75, "#ffe14a");
      lcLine(c, [h[0] + r * 0.35, h[1] + r * 0.5, h[0] + r * 0.8, h[1] + r * 0.4], "#4a1018", 0.55);
    },
    front(c, J) { for (const i of [0, 1]) { const hnd = J.hands[i]; if (i === 1 || st !== "idle") for (let q = -1; q <= 1; q++) lcLine(c, [hnd[0], hnd[1], hnd[0] + 3.2, hnd[1] + q * 1.1 + 1], "#2a1f22", 0.55); } }
  }, P);
}

// ===================== HELL HOUND =====================
function paintHound(c, st, t, v) {
  const T = t * 6.2832;
  let P;
  const gal = a => [0, 1, 2, 3].map(i => { const ph = T + (i < 2 ? 0 : 0.5) + (i % 2 ? 1.6 : 0); return [a * npSin(ph), -0.3 - 0.95 * npMax(0, npCos(ph))]; });
  if (st === "walk") P = { legs: gal(1.0), pit: -1 + npSin(T * 2) * 0.7, fy: 0, hx: 3, hy: -1 + npSin(T * 2), jaw: 0.1 };
  else if (st === "wu") P = { legs: [[-0.7, 0.9], [-0.7, 1.0], [-0.55, 0.8], [-0.6, 0.9]], pit: 3.5, hx: -2 + t * 3, hy: 2, jaw: 0.5 + t * 0.4, fy: -2 };
  else if (st === "bite" || st === "atk") { const u = [0, 0.4, 1, 0.6][Math.round(t * 3)]; P = { legs: [[0.9, -0.6], [-0.4, 0.4], [1.0, -0.5], [-1.1, 0.2]], pit: -2, hx: 5 + u * 5, hy: 1 + u, jaw: 1 - u * 0.9, fy: 4 }; }
  else if (st === "hurt") P = { legs: [[0.4, 0.2], [-0.4, 0.2], [0.3, 0.1], [-0.3, 0.1]], pit: 2, hx: -3, hy: 2, jaw: 0.8, fy: 0 };
  else P = { legs: [[-0.1, 0.1], [0.1, -0.05], [0.15, -0.1], [-0.12, 0.05]], pit: 0.5 + npSin(T) * 0.5, hx: 1, hy: npSin(T) * 0.8, jaw: 0.1 + 0.1 * npSin(T), fy: 0 };
  const fur = ["#16161c", "#2c2a33", "#4c4856"], dk = ["#0d0d12", "#1c1a22", "#2c2a33"];
  npQuad(c, {
    L: 32, bh: 7.5, ll: 7.6, lw: 3, sk: fur, dk, hoof: "#241418",
    back(c, J) {
      const hx = J.hip[0] - 3, hy = J.by - 3, w = npSin(T + 1) * 3 + (st === "wu" ? 3 : 0);
      c.strokeStyle = fur[0]; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy + 2); c.quadraticCurveTo(hx - 9, hy - 3, hx - 13 - w * 0.3, hy - 8 + w); c.stroke();
      for (let i = 0; i < 4; i++) lcPoly(c, [hx - 10 - i * 1.5, hy - 5 + w * (0.4 + i * 0.1), hx - 14 - i * 2, hy - 11 - i * 2.4 + w, hx - 11 - i * 1.4, hy - 4 + w * 0.8], i % 2 ? "#ff7a1c" : "#ffd04a");
    },
    torso(c, J) {
      lcLine(c, [-6, J.by - 3, -2, J.by + 1, 3, J.by - 2], "#ff6a1c", 0.8);
      lcLine(c, [4, J.by + 2, 8, J.by - 1], "#ff6a1c", 0.7);
      for (let i = 0; i < 5; i++) { const fx = -10 + i * 5.5, fy = J.by - 7.6 + (i > 2 ? J.P.pit * 0.4 : 0); lcPoly(c, [fx - 2.2, fy + 1, fx - 0.5 + npSin(T + i) * 1.5, fy - 5.5 - (i % 2) * 2.5, fx + 2.2, fy + 1], i % 2 ? "#ff8a2c" : "#ffcc44"); }
    },
    head(c, J, P) {
      const sx = J.fore[0] + 4, sy = J.by + J.P.pit - 7;
      const hx = sx + (P.hx || 0) * 0.9, hy = sy + (P.hy || 0);
      lcBone(c, sx - 3, sy + 4, hx, hy, 4.6, 3.6, fur);
      lcPoly(c, [hx - 4, hy - 3.6, hx + 3, hy - 4.2, hx + 11, hy - 0.6, hx + 11, hy + 0.9, hx - 3, hy + 3.4], fur[1]);
      lcPoly(c, [hx - 4, hy - 3.6, hx + 3, hy - 4.2, hx + 6, hy - 2, hx - 2, hy - 0.5], fur[2]);
      const jw = (P.jaw || 0) * 0.85;
      c.save(); c.translate(hx - 0.5, hy + 2); c.rotate(jw);
      lcPoly(c, [0, -0.4, 10.5, -0.4, 9.5, 2.4, 0, 3.2], dk[1]);
      for (let i = 0; i < 3; i++) lcPoly(c, [3 + i * 2.7, -0.4, 4 + i * 2.7, -3, 5 + i * 2.7, -0.4], "#f0e6d0");
      c.restore();
      for (let i = 0; i < 3; i++) lcPoly(c, [hx + 3 + i * 2.7, hy + 1.2, hx + 4 + i * 2.7, hy + 3.4, hx + 5 + i * 2.7, hy + 1.2], "#f0e6d0");
      lcDot(c, hx + 10.6, hy - 0.4, 1.2, "#0a0a0e");
      lcPoly(c, [hx - 3, hy - 3.4, hx - 5.6, hy - 9, hx - 0.6, hy - 5], fur[0]);
      lcPoly(c, [hx - 0.5, hy - 4, hx - 1.6, hy - 9.4, hx + 2, hy - 4.8], fur[1]);
      npEye(c, hx + 3.6, hy - 1.7, 1, "#ff3a1c");
      if ((P.jaw || 0) > 0.4) for (let i = 0; i < 3; i++) lcDot(c, hx + 8 + i * 1.6, hy + 4 + i * 1.8, 0.9, "#ffb040");
    }
  }, P);
}

// ===================== FAT DEMON =====================
function paintFat(c, st, t, v) {
  const T = t * 6.2832;
  const sk = ["#4a3a52", "#7c6584", "#a890ae"], bel = ["#5a3d52", "#98728a", "#c4a0b4"];
  let b = npSin(T) * 0.9, mouth = 0.15, lean = 0, armA = [0.4, 0.4], armB = [0.5, 0.4], bulge = 0, hy = 0, wob = 0;
  if (st === "walk") { b = Math.abs(npSin(T)) * 1.6 - 1; wob = npSin(T) * 0.1; armA = [0.5 + npSin(T) * 0.3, 0.3]; armB = [0.4 - npSin(T) * 0.3, 0.3]; }
  if (st === "wu") { lean = -3 * t; armA = [-1.8, -0.6]; armB = [-1.5, -0.5]; b = -t * 1.5; }
  if (st === "atk") { const u = Math.round(t * 3); lean = [0, 4, 7, 3][u]; armA = [[-2, 1.3, 2.1, 1.4][u], 0.3]; armB = [[-1.7, 1.5, 2, 1.2][u], 0.3]; }
  if (st === "hurt") { lean = -4; armA = [-0.9, 0.5]; armB = [-1.1, 0.5]; mouth = 0.7; }
  if (st === "sp") { mouth = 0.5 + 0.5 * t; lean = -4 * t; armA = [-2.4, -0.5]; armB = [-2.2, -0.5]; hy = -2 * t; }
  if (st === "sp2") { mouth = 1; lean = 5; armA = [1.2, 0.3]; armB = [1.0, 0.3]; }
  if (st === "chew") { mouth = 0.1; bulge = 1; b = npSin(T * 2) * 1.2; armA = [0.5, 0.4]; armB = [0.4, 0.4]; }
  if (st === "spit") { mouth = 1; lean = [-5, 4, 6][Math.min(2, Math.round(t * 2))]; armA = [-0.6, 0.3]; armB = [-0.5, 0.3]; }
  c.save(); c.rotate(wob);
  const lw = 5.2, wl = st === "walk" ? npSin(T) * 0.5 : 0;
  npLimb(c, -6, -17 + b, 8, 8, -wl - 0.1, 0.15, lw, lw * 0.8, sk);
  lcPoly(c, [-10 - wl * 8, -2, 0 - wl * 8, -2, 1 - wl * 8, 1, -11 - wl * 8, 1], "#30243a");
  const sx = 4 + lean * 0.7, sy = -37 + b;
  npLimb(c, sx - 6, sy + 3, 10, 10, armB[0], armB[1], 4.6, 3.8, sk);
  const by0 = -24 + b, bw = 20 + bulge * 2.5, bhh = 18 + bulge * 3;
  c.fillStyle = bel[1]; c.beginPath(); c.ellipse(1, by0, bw, bhh, 0, 0, 7); c.fill();
  c.fillStyle = bel[2]; c.beginPath(); c.ellipse(-3, by0 - 4, bw * 0.7, bhh * 0.62, -0.3, 0, 7); c.fill();
  c.fillStyle = bel[0]; c.beginPath(); c.ellipse(5, by0 + 7, bw * 0.8, bhh * 0.5, 0.2, 0, 7); c.fill();
  lcDot(c, 7, by0 + 1, 1.6, "#5a2c3c");
  lcLine(c, [-9, by0 + 8, -3, by0 + 12, 4, by0 + 11.5], "#5a2c3c", 0.7);
  for (let i = 0; i < 4; i++) lcDot(c, -8 + i * 6.5, by0 - 12 + (i % 2) * 18, 0.8, "#6dcc3a");
  if (bulge) {
    c.fillStyle = "rgba(20,10,28,0.65)"; c.beginPath(); c.ellipse(5 + npSin(T * 2) * 2, by0 - 2, 6.5, 8.5, 0.3 * npSin(T * 3), 0, 7); c.fill();
    lcLine(c, [2 + npSin(T * 3) * 3, by0 - 8, 8, by0 + 4], "rgba(255,226,160,0.8)", 1);
  }
  lcPoly(c, [-9 + lean * 0.5, by0 - 10, 12 + lean, sy + 4, 14 + lean, sy - 2, -6 + lean * 0.5, sy - 3], sk[1]);
  const hx = 10 + lean, hyy = sy - 6 + hy;
  lcDot(c, hx, hyy, 8, sk[1]);
  lcPoly(c, [hx - 8, hyy - 1, hx - 3, hyy - 8, hx - 2, hyy + 6, hx - 7, hyy + 5], sk[2]);
  lcPoly(c, [hx - 3, hyy - 6, hx - 6, hyy - 14, hx - 0.5, hyy - 7.5], "#d8d0b8");
  lcPoly(c, [hx + 2, hyy - 6.5, hx + 3, hyy - 14, hx + 5, hyy - 6], "#bcb498");
  const mo = mouth * 9;
  lcPoly(c, [hx + 1, hyy + 1.5, hx + 10, hyy + 1, hx + 10, hyy + 2.5 + mo, hx + 1, hyy + 4 + mo * 0.6], "#2a0c18");
  lcPoly(c, [hx + 2, hyy + 4.5 + mo, hx + 9.5, hyy + 3 + mo, hx + 8, hyy + 7 + mo, hx + 2.5, hyy + 7.5 + mo * 0.8], sk[0]);
  for (let i = 0; i < 4; i++) { lcPoly(c, [hx + 2 + i * 2.1, hyy + 1.8, hx + 2.8 + i * 2.1, hyy + 4.4, hx + 3.6 + i * 2.1, hyy + 1.8], "#f0e8c8"); lcPoly(c, [hx + 2.6 + i * 2.1, hyy + 4 + mo, hx + 3.4 + i * 2.1, hyy + 1.8 + mo, hx + 4.2 + i * 2.1, hyy + 4 + mo], "#e0d8b8"); }
  if (mouth > 0.4) for (let i = 0; i < 3; i++) lcLine(c, [hx + 3 + i * 2.5, hyy + 6 + mo, hx + 3.4 + i * 2.5, hyy + 11 + mo + (i % 2) * 2], "#7ad63a", 0.8);
  npEye(c, hx + 4.6, hyy - 2.2, 1.1, "#d6ff4a"); npEye(c, hx - 0.5, hyy - 2.6, 0.9, "#d6ff4a");
  const fa = npLimb(c, sx + 5, sy + 3, 10, 10, armA[0], armA[1], 4.8, 4, sk);
  lcDot(c, fa.e[0], fa.e[1], 3.8, sk[1]);
  for (let q = -1; q <= 1; q++) lcLine(c, [fa.e[0], fa.e[1], fa.e[0] + npSin(fa.A) * 4 + q * 1.4, fa.e[1] + npCos(fa.A) * 4], "#d0c8a8", 0.9);
  npLimb(c, 6, -17 + b, 8, 8, wl + 0.1, -0.1, lw, lw * 0.8, sk);
  lcPoly(c, [2 + wl * 8, -2, 13 + wl * 8, -2, 14 + wl * 8, 1, 1 + wl * 8, 1], "#3a2c46");
  c.restore();
}

// ===================== GOLDEN SOLDIERS =====================
function paintGold(c, st, t, v) {          // v: 0 spear, 1 sword, 2 bow
  const T = t * 6.2832, G1 = ["#7c5a14", "#d4a826", "#fbe48a"], R1 = ["#5a0e12", "#a31c24", "#d4444c"];
  let k;
  if (v === 0) k = { amp: 0.7, lean: 1.2, arm: [1.3, 0.2, 2.2], wwa: 2.2, wwalk: [1.0, 0.3], off: [0.25, 0.9],
    wu: [[0.9, 0.2, 2.5, -1], [0.5, 0.1, 2.1, -2.5], [0.3, 0.1, 1.9, -3.5]], at: [[0.4, 0.1, 1.9, -2], [1.45, 0, 1.5, 4], [1.6, 0, 1.5, 6], [1.3, 0.1, 1.6, 3]] };
  else if (v === 1) k = { amp: 0.7, lean: 1.2, arm: [0.9, 0.3, 2.6], wwa: 2.6, off: [0.45, 1.1],
    wu: [[-1.6, -0.5, 3.1, -1], [-2.4, -0.6, 3.3, -2.5], [-2.7, -0.5, 3.3, -3.5]], at: [[-2.6, -0.5, 3.4, -3], [0.8, 0.3, 2.0, 3], [1.9, 0.1, 1.5, 6], [1.4, 0.2, 1.9, 3]] };
  else k = { amp: 0.7, lean: 0.8, arm: [1.35, 0.1, 0], wwa: 0, off: [1.5, 0.2], wwalk: [0.6, 0.5],
    wu: [[1.0, 0.3, 0, 0], [1.3, 0.1, 0, -1], [1.5, 0, 0, -2]], at: [[1.5, 0, 0, -2], [1.5, 0, 0, 1], [1.5, 0, 0, 3], [1.5, 0, 0, 2]] };
  let P = npPose(st === "cast" || st === "sp" || st === "sp2" ? "idle" : st, t, k);
  if (v === 2 && (st === "idle" || st === "walk")) { P.arms = [[1.3, 0.3], [0.8, 0.6]]; if (st === "idle") P.arms = [[0.4, 0.3], [0.5, 0.4]]; }
  if (st === "cast" || st === "sp") { P.arms = [[1.4, 0.05], [1.5, -0.1]]; P.ln = 1; }
  if (v === 2 && st === "wu") P.arms = [[1.45, 0.1], [1.2 + t * 0.4, 0.3 + t * 1.2]];
  if (v === 2 && st === "atk") P.arms = [[1.5, 0], [t < 0.4 ? 1.55 : 1.0, t < 0.4 ? 0.15 : 0.5]];
  npHum(c, {
    h: 44, leg: 0.235, arm: 0.15, tor: 0.3, hr: 4.2, hw: 3.6, sw: 4.6, lw: 2.5, aw: 1.9, sk: ["#8a5a3a", "#c88a5a", "#f0b88a"], tc: G1, lc: G1, ac: G1, hc: G1, fc: ["#6a4a10", "#9a7418", "#c8a028"],
    back(c, J) { lcPoly(c, [J.sh[0] - 3, J.sh[1] + 1, J.sh[0] - 11 - (st === "walk" ? 3 : 0), J.hip[1] + 8 + npSin(T) * 1.5, J.hip[0] - 3, J.hip[1] + 1], R1[1]); },
    torso(c, J) {
      const sx = J.sh[0], sy = J.sh[1], hx = J.hip[0], hy = J.hip[1];
      lcLine(c, [sx - 3, sy + 4, sx + 3, sy + 4], G1[0], 0.7); lcLine(c, [hx - 3, hy - 3, hx + 3.5, hy - 3], R1[1], 2);
      lcPoly(c, [hx - 3.4, hy - 1, hx + 4, hy - 1, hx + 4.6, hy + 7, hx - 4, hy + 7], R1[1]);
      lcLine(c, [hx - 3.4, hy + 7, hx + 4.4, hy + 7], G1[1], 0.8);
      lcDot(c, sx + 0.4, sy + 5, 1.1, "#d8f0ff");
    },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r - 0.4, h[1] + r * 0.4, h[0] - r - 0.2, h[1] - r * 0.2, h[0] - r * 0.4, h[1] - r - 1.2, h[0] + r * 0.6, h[1] - r - 0.8, h[0] + r + 0.5, h[1] - r * 0.1, h[0] + r + 0.4, h[1] + r * 0.2, h[0] + r * 0.2, h[1] + r * 0.1, h[0] - r * 0.3, h[1] + r * 0.9], G1[1]);
      lcPoly(c, [h[0] - r, h[1] - r * 0.2, h[0] - r * 0.4, h[1] - r - 1.2, h[0] + r * 0.2, h[1] - r - 1, h[0] - r * 0.2, h[1] - r * 0.1], G1[2]);
      lcLine(c, [h[0] + 0.5, h[1] - r - 1, h[0] - 3, h[1] - r - 6, h[0] - 8 - (st === "walk" ? 2 : 0), h[1] - r - 3], R1[1], 2.2);
      lcLine(c, [h[0] + r * 0.3, h[1] - 0.5, h[0] + r + 0.2, h[1] - 0.5], "#1a0c04", 0.9);
      lcDot(c, h[0] + r * 0.65, h[1] - 0.4, 0.5, "#ffe9a0");
    },
    front(c, J, P) {
      const hd = J.hands[1], hb = J.hands[0];
      const shield = () => { c.save(); c.translate(hb[0] + 1, hb[1] - 2); c.fillStyle = G1[1]; c.beginPath(); c.ellipse(0, 0, 4.4, 6.6, 0, 0, 7); c.fill(); c.fillStyle = G1[2]; c.beginPath(); c.ellipse(-1, -1, 2.1, 3.9, 0, 0, 7); c.fill(); lcDot(c, 0, 0, 1.2, R1[1]); c.restore(); };
      if (v === 0) { npSpear(c, hd[0], hd[1], P.wa, 33, "#5a3a18", "#fbe48a"); shield(); }
      else if (v === 1) { npBlade(c, hd[0], hd[1], P.wa, 20, 1.9, "#f0e6c0", "#ffffff"); shield(); }
      else {
        const bx = hb[0] + 1.5, by = hb[1];
        c.strokeStyle = G1[1]; c.lineWidth = 1.8; c.beginPath(); c.arc(bx - 4, by, 12, -1.15, 1.15); c.stroke();
        const tx = bx - 4 + npCos(-1.15) * 12, ty1 = by + npSin(-1.15) * 12, ty2 = by + npSin(1.15) * 12;
        const drawn = st === "wu" || (st === "atk" && t < 0.4);
        lcLine(c, [tx, ty1, drawn ? hd[0] : tx - 1, drawn ? hd[1] : (ty1 + ty2) / 2, tx, ty2], "#e8e0c0", 0.5);
        if (drawn) lcLine(c, [hd[0] - 2, hd[1], hd[0] + 14, hd[1]], "#7a5a30", 0.8);
      }
    }
  }, P);
}

// ===================== WRATH =====================
function paintWrath(c, st, t, v) {         // v: 0 close (club), 1 ranged (hurls fire)
  const T = t * 6.2832, sk = ["#3c1316", "#7a2a26", "#b2523c"];
  const k = {
    amp: 0.8, bend: 0.8, lean: 5, off: [0.5, 0.6], arm: [0.7, 0.5, 2.5], wwa: 2.3, wwalk: [0.9, 0.6],
    wu: [[-1.2, -0.9, 3, 0], [-2.3, -0.8, 3.3, -2.5], [-2.7, -0.6, 3.4, -4]],
    at: [[-2.5, -0.6, 3.4, -3], [0.7, 0.3, 2.0, 5], [1.5, 0.2, 1.6, 8], [1.1, 0.3, 1.9, 5]]
  };
  let P = npPose(st === "cast" || st === "sp" ? "idle" : st, t, k);
  if (st === "idle") { P.ln = 4.5 + npSin(T) * 0.7; P.legs = [[-0.35, 0.35], [0.35, -0.25]]; }
  if (st === "walk") P.legs = P.legs.map(l => [l[0] - 0.05, l[1] - 0.15]);
  if (v === 1 && st === "wu") P.arms = [[-2.2, -0.4], [-2.3 + (t > 0.5 ? 0.5 : 0), -0.5]];
  if (v === 1 && st === "atk") P.arms = [[0.9 + t, 0.2], [1.2 + t * 0.6, 0.2]];
  if (v === 1 && st === "cast") P.arms = [[-2.5 + npSin(T) * 0.2, -0.4], [-2.5 - npSin(T) * 0.2, -0.4]];
  npHum(c, {
    h: 36, leg: 0.22, arm: 0.21, tor: 0.31, hr: 4.4, hw: 4.2, sw: 6.2, lw: 3, aw: 2.9, sk, lc: sk, fc: ["#1a0808", "#2c1214", "#44201c"], hc: ["#4a1a18", "#8e342c", "#c05a44"],
    torso(c, J) {
      const sx = J.sh[0], sy = J.sh[1], hx = J.hip[0], hy = J.hip[1];
      lcPoly(c, [hx - 4.4, hy - 1, hx + 4.4, hy - 1, hx + 5, hy + 6, hx - 5, hy + 7], "#2a2024");
      lcPoly(c, [hx - 4.4, hy + 6, hx - 2, hy + 9, hx, hy + 6.5, hx + 2, hy + 9.5, hx + 5, hy + 6], "#1a1418");
      lcLine(c, [sx - 5, sy + 3, sx + 5, sy + 5], "#e0402c", 0.6); lcLine(c, [sx - 2, sy + 7, sx + 3, sy + 12], "#e0402c", 0.6);
      lcPoly(c, [sx - 6.8, sy - 1, sx - 2, sy - 3, sx - 3.6, sy + 3], sk[2]);
    },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r * 0.3, h[1] - r * 0.8, h[0] - r * 1.1, h[1] - r * 2.1, h[0] + r * 0.1, h[1] - r * 1.1], "#d8cdb0");
      lcPoly(c, [h[0] + r * 0.5, h[1] - r * 0.8, h[0] + r * 1.4, h[1] - r * 2, h[0] + r * 0.9, h[1] - r * 0.5], "#b4a888");
      lcPoly(c, [h[0] + r * 0.1, h[1] - r * 0.45, h[0] + r * 1.0, h[1] - r * 0.7, h[0] + r * 0.95, h[1] - r * 0.15], "#14080a");
      npEye(c, h[0] + r * 0.55, h[1] - r * 0.3, 0.8, "#ffb02c");
      lcPoly(c, [h[0] + r * 0.2, h[1] + r * 0.35, h[0] + r * 0.9, h[1] + r * 0.3, h[0] + r * 0.8, h[1] + r * 0.75, h[0] + r * 0.3, h[1] + r * 0.8], "#240c10");
      for (let i = 0; i < 3; i++) lcPoly(c, [h[0] + r * (0.3 + i * 0.22), h[1] + r * 0.35, h[0] + r * (0.4 + i * 0.22), h[1] + r * 0.65, h[0] + r * (0.5 + i * 0.22), h[1] + r * 0.35], "#f0e6d0");
    },
    front(c, J, P) {
      const hd = J.hands[1];
      for (const q of [0, 1]) { const e = J.elbow[q]; lcPoly(c, [e[0] - 1, e[1] - 2.4, e[0] + 3.2, e[1] - 0.4, e[0] - 1, e[1] + 1], "#c8c0b0"); }
      if (v === 0) {
        const d = [npSin(P.wa), npCos(P.wa)];
        lcLine(c, [hd[0] - d[0] * 4, hd[1] - d[1] * 4, hd[0] + d[0] * 14, hd[1] + d[1] * 14], "#5a3a22", 2.6);
        const cx = hd[0] + d[0] * 14, cy = hd[1] + d[1] * 14;
        lcDot(c, cx, cy, 4.6, "#3a2a22");
        for (let i = 0; i < 5; i++) { const a = i * 1.26 + P.wa; lcPoly(c, [cx + npSin(a) * 3.8, cy + npCos(a) * 3.8, cx + npSin(a + 0.35) * 3.4, cy + npCos(a + 0.35) * 3.4, cx + npSin(a + 0.17) * 8, cy + npCos(a + 0.17) * 8], "#d0c8b8"); }
      } else if (st === "wu" || st === "cast") {
        const bx = (J.hands[0][0] + hd[0]) / 2, by = (J.hands[0][1] + hd[1]) / 2 - 4, r = 3.5 + (st === "cast" ? t * 3 : t * 1.5);
        lcDot(c, bx, by, r + 2.5, "rgba(255,90,30,0.3)"); lcDot(c, bx, by, r, "#e8281c"); lcDot(c, bx - 0.8, by - 0.8, r * 0.55, "#ffb040");
      }
    }
  }, P);
}

// ===================== GORGON =====================
function paintGorgon(c, st, t, v) {
  const T = t * 6.2832, sk = ["#2c4a2e", "#5a8a48", "#92c070"], sc = ["#1c3320", "#35622e", "#4e8a3c"];
  const sl = st === "walk" ? T : T * 0.5;
  const k = { off: [0.2, 0.4], arm: [0.3, 0.5, 0], wu: [[-1.8, -0.5, 0, -1], [-2.4, -0.4, 0, -2.5], [-2.6, -0.4, 0, -3]], at: [[-2.5, -0.4, 0, -3], [0.9, 0.2, 0, 3], [1.9, 0, 0, 5], [1.3, 0.3, 0, 3]] };
  const P = npPose(st === "walk" || st === "idle" || st === "hurt" || st === "wu" || st === "atk" ? st : "idle", st === "walk" ? 0 : t, k);
  P.legs = null;
  if (st === "walk") { P.arms = [[0.3 + npSin(T) * 0.2, 0.4], [0.4 - npSin(T) * 0.2, 0.5]]; P.ln = 1.5; }
  if (st === "cast") P.arms = [[-2.3 + npSin(T) * 0.1, -0.2], [-2.5 - npSin(T) * 0.1, -0.2]];
  if (st === "sp") { P.arms = [[1.4, 0.3], [1.7, 0.2]]; P.ln = 4; }
  const rear = st === "wu" || st === "cast" ? 1 : 0;
  npHum(c, {
    h: 46, tor: 0.3, arm: 0.17, hr: 4.6, hw: 3.8, sw: 4.6, aw: 1.9, noLegs: 1, hipY: -20 - (rear ? 4 : 0), sk, tc: sk, ac: sk,
    back(c, J) {
      const hx = J.hip[0], hy = J.hip[1], N = 22;
      const path = i => {
        const u = i / N; let x, y;
        const co = st === "sp" || st === "sp2" ? 1 : 0;
        x = hx - u * (co ? 30 : 40) + npSin(u * 6 + sl) * 2.5 * u + (co ? 6 * npSin(u * 9) : 0);
        const y1 = hy * (1 - u * u * 1.2) + 2 - npSin(u * 7 + sl) * 2 * u + (rear ? -(1 - u) * 4 : 0);
        const y2 = -3.5 - (u > 0.85 ? (u - 0.85) * 40 : 0) - npSin(u * 9 + sl) * 1.5, b = Math.max(0, Math.min(1, (u - 0.3) / 0.3));
        y = Math.min(y1 + (y2 - y1) * b, -(6.4 - 5.2 * u));
        return [x, y];
      };
      for (let i = N; i >= 0; i--) { const q = path(i), r = 6.4 - 5.2 * (i / N); lcDot(c, q[0], q[1], r, i % 2 ? sc[1] : sc[0]); if (r > 2) lcDot(c, q[0] - r * 0.25, q[1] - r * 0.35, r * 0.45, i % 2 ? sc[2] : sc[1]); }
      for (let i = 0; i < N; i += 2) { const q = path(i), r = 6.4 - 5.2 * (i / N); lcPoly(c, [q[0] + 1, q[1] - r * 0.3, q[0] + 2.5, q[1] + r * 0.4, q[0] - 1, q[1] + r * 0.9], "#cfd88a"); }
      const hh = J.head;
      for (let i = 0; i < 6; i++) {
        const a = -2.8 + i * 0.55 + npSin(T + i * 1.3) * 0.28 + (rear ? npSin(T * 2 + i) * 0.2 : 0), L = 9 + (i % 3) * 2.5;
        const ex = hh[0] + npSin(a) * L, ey = hh[1] + npCos(a) * L * 0.9 - 1;
        c.strokeStyle = i % 2 ? sc[1] : sc[0]; c.lineWidth = 1.7; c.beginPath(); c.moveTo(hh[0] - 1, hh[1] - 2); c.quadraticCurveTo(hh[0] + npSin(a + 0.8) * L * 0.7, hh[1] + npCos(a + 0.8) * L * 0.5, ex, ey); c.stroke();
        lcDot(c, ex, ey, 1.5, i % 2 ? sc[2] : sc[1]); lcDot(c, ex + 0.6, ey - 0.3, 0.45, "#ffec40");
      }
    },
    torso(c, J) { const sx = J.sh[0], sy = J.sh[1]; lcPoly(c, [sx - 3.6, sy + 1, sx + 3.6, sy + 1, sx + 3.2, sy + 6, sx - 3.2, sy + 6], "#8a6a20"); lcLine(c, [sx - 3.2, sy + 6, sx + 3.2, sy + 6], "#e0c050", 0.8); lcDot(c, sx, sy + 3.5, 0.9, "#ffe080"); },
    head(c, J) {
      const h = J.head, r = J.hr;
      npEye(c, h[0] + r * 0.5, h[1] - 0.4, 0.95, "#ffee3a");
      lcLine(c, [h[0] + r * 0.2, h[1] - r * 0.8, h[0] + r * 0.9, h[1] - r * 0.45], "#16260f", 0.8);
      lcLine(c, [h[0] + r * 0.35, h[1] + r * 0.55, h[0] + r * 0.85, h[1] + r * 0.45], "#3a0c14", 0.6);
      if (st === "cast" || st === "sp2" || st === "atk") { lcPoly(c, [h[0] + r * 0.4, h[1] + r * 0.45, h[0] + r * 0.95, h[1] + r * 0.4, h[0] + r * 0.9, h[1] + r * 1.1, h[0] + r * 0.45, h[1] + r * 0.9], "#200810"); lcPoly(c, [h[0] + r * 0.55, h[1] + r * 0.4, h[0] + r * 0.65, h[1] + r * 0.8, h[0] + r * 0.75, h[1] + r * 0.4], "#f0e6d0"); }
    },
    front(c, J) { for (const q of [0, 1]) { const hd = J.hands[q]; for (let i = -1; i <= 1; i++) lcLine(c, [hd[0], hd[1], hd[0] + 3.4, hd[1] + i * 1.2 + 1], "#1a2a14", 0.6); } }
  }, P);
}

// ===================== CENTAUR =====================
function paintCentaur(c, st, t, v) {
  const T = t * 6.2832, hs = ["#2a160c", "#5e3418", "#8e5a30"], skin = ["#6a3a24", "#a8683f", "#d49a6c"];
  let L, pit = 0;
  const gal = a => [0, 1, 2, 3].map(i => { const ph = T + (i < 2 ? 0 : 0.5) + (i % 2 ? 1.5 : 0); return [a * npSin(ph), -0.25 - 0.9 * npMax(0, npCos(ph))]; });
  if (st === "walk") { L = gal(0.85); pit = npSin(T * 2) * 0.6; }
  else if (st === "kick") { L = [[-0.15, 0.2], [0.1, -0.1], [0.5 + t * 1.3, 0.2], [-0.7, 0.3]]; pit = 3; }
  else if (st === "wu") { L = [[-0.15, 0.2], [-0.6, 0.6], [0.2, -0.1], [-0.8, 0.9]]; pit = -3 - t * 2; }
  else { L = [[-0.08, 0.1], [0.1, -0.05], [0.12, -0.1], [-0.1, 0.05]]; pit = npSin(T) * 0.4; }
  npQuad(c, {
    L: 38, bh: 8.5, ll: 10.5, lw: 3.2, sk: hs, hoof: "#14100c",
    back(c, J) {
      const hx = J.hip[0] - 2, hy = J.by - 3, w = npSin(T + 1) * 3 + (st === "walk" ? 3 : 0);
      c.strokeStyle = "#241208"; c.lineWidth = 3.2; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx - 8, hy + 3, hx - 12 - w * 0.3, hy + 11 - w); c.stroke();
      c.strokeStyle = "#3a2010"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(hx - 1, hy + 1); c.quadraticCurveTo(hx - 9, hy + 4, hx - 12.5 - w * 0.3, hy + 12 - w); c.stroke();
    },
    torso(c, J) {
      lcLine(c, [-4, J.by - 4, 1, J.by - 5], hs[2], 0.7);
      lcPoly(c, [J.fore[0] - 3.6, J.by - 6 + J.P.pit * 0.4, J.fore[0] + 3.4, J.by - 6 + J.P.pit * 0.4, J.fore[0] + 4, J.by + 1 + J.P.pit, J.fore[0] - 3.4, J.by + 2 + J.P.pit], "#4a2c18");
    },
    head(c, J, P) {
      c.save(); c.translate(J.fore[0] - 2, J.by + (P.pit || 0) - 5);
      let Q = { arms: [[1.3, 0.3], [0.9, 0.8]], ln: 1.5, hdy: 0 };
      if (st === "idle") Q.arms = [[0.4, 0.3], [0.5, 0.4]];
      if (st === "walk") Q.arms = [[1.1, 0.3], [0.7, 0.8]];
      if (st === "wu") Q.arms = [[1.45, 0.1], [1.2 + t * 0.4, 0.3 + t * 1.2]];
      if (st === "atk") Q.arms = [[1.5, 0], [t < 0.4 ? 1.55 : 1, t < 0.4 ? 0.15 : 0.5]];
      if (st === "kick") Q = { arms: [[-0.9, 0.3], [-1.1, 0.3]], ln: -2.5, hdy: 0 };
      if (st === "hurt") Q = { arms: [[-0.9, 0.3], [-1.1, 0.3]], ln: -3, hdy: 1 };
      lcBone(c, 2, 4, 5, -4, 4.2, 3.4, hs);
      npHum(c, {
        h: 36, noLegs: 1, hipY: 0, tor: 0.34, arm: 0.16, hr: 4.4, hw: 3.6, sw: 4.8, aw: 2, sk: skin, tc: skin, ac: skin, hc: skin,
        torso(c, J) { const sx = J.sh[0], sy = J.sh[1]; lcPoly(c, [sx - 4, sy + 1, sx + 4, sy + 1, sx + 3.4, sy + 7, sx - 3.4, sy + 7], "#6a4a24"); lcLine(c, [sx - 4, sy + 1, sx + 4, sy + 7], "#3a2410", 0.9); },
        head(c, J) {
          const h = J.head, r = J.hr;
          lcPoly(c, [h[0] - r - 1, h[1] + r * 0.2, h[0] - r - 4, h[1] + r * 1.6 + npSin(T) * 0.8, h[0] - r * 0.5, h[1] + r * 0.4], "#2a1408");
          lcPoly(c, [h[0] - r - 0.5, h[1] - r * 0.1, h[0] - r * 0.3, h[1] - r - 1, h[0] + r * 0.8, h[1] - r * 0.6, h[0] + r * 0.4, h[1] - r * 0.2], "#2a1408");
          lcLine(c, [h[0] - r, h[1] - r * 0.5, h[0] + r * 0.7, h[1] - r * 0.8], "#c8a050", 1);
          lcDot(c, h[0] + r * 0.55, h[1] - 0.2, 0.55, "#fff2d0");
          lcLine(c, [h[0] + r * 0.3, h[1] + r * 0.5, h[0] + r * 0.85, h[1] + r * 0.45], "#2a0c0c", 0.6);
        },
        front(c, J) {
          const hd = J.hands[1], hb = J.hands[0];
          const bx = hb[0] + 1, by = hb[1];
          c.strokeStyle = "#7a5028"; c.lineWidth = 1.8; c.beginPath(); c.arc(bx - 5, by, 13, -1.15, 1.15); c.stroke();
          c.strokeStyle = "#c8a050"; c.lineWidth = 0.7; c.beginPath(); c.arc(bx - 5, by, 13, -1.15, 1.15); c.stroke();
          const tx = bx - 5 + npCos(-1.15) * 13, ty1 = by + npSin(-1.15) * 13, ty2 = by + npSin(1.15) * 13;
          const drawn = st === "wu" || (st === "atk" && t < 0.4);
          lcLine(c, [tx, ty1, drawn ? hd[0] - 1 : tx - 1, drawn ? hd[1] : (ty1 + ty2) / 2, tx, ty2], "#e8e0c0", 0.5);
          if (drawn) { lcLine(c, [hd[0] - 1, hd[1], hd[0] + 15, hd[1]], "#6a4a28", 0.8); lcPoly(c, [hd[0] + 15, hd[1], hd[0] + 12, hd[1] - 1.5, hd[0] + 12, hd[1] + 1.5], "#d8d0c0"); }
        }
      }, Q);
      c.restore();
    }
  }, { legs: L, pit, fy: 0 });
}

// ===================== MINOTAUR =====================
function paintMino(c, st, t, v) {
  const T = t * 6.2832, fur = ["#2a1a10", "#5e3a20", "#8e6038"], sk = ["#3a2216", "#74482a", "#a67048"];
  let P;
  if (st === "charge") P = { legs: [[0.9 * npSin(T), -0.3 - 0.9 * npMax(0, npCos(T))], [0.9 * npSin(T + Math.PI), -0.3 - 0.9 * npMax(0, npCos(T + Math.PI))]], arms: [[-0.7, 0.4], [-0.8, 0.5]], ln: 9, hdy: 2.5, hdx: 2, wa: 0 };
  else if (st === "wu") P = { legs: [[-0.5 - t * 0.2, 0.5], [0.4 + t * 0.9, -0.2 - t * 0.6]], arms: [[-0.9, 0.3], [-1.0, 0.4]], ln: 4 - t * 2, hdy: 2, hdx: 1, wa: 0 };
  else if (st === "atk") { const u = Math.round(t * 3); P = { legs: [[-0.5, 0.3], [0.45, -0.25]], arms: [[-2, 0.3 - u * 0.1], [[-2.2, 1.0, 1.8, 1.2][u], 0.2]], ln: [-2, 3, 8, 5][u], hdy: 0, wa: 0 }; }
  else if (st === "sp") P = { legs: [[-0.2, 0.2], [0.3, -0.2]], arms: [[-0.5, 0.3], [-0.4, 0.3]], ln: -2, hdy: -2, wa: 0 };
  else P = npPose(st === "walk" || st === "hurt" ? st : "idle", t, { amp: 0.65, lean: 3, off: [0.35, 0.5], arm: [0.35, 0.5, 0], wwa: 0, wwalk: [-0.3, 0.5] });
  npHum(c, {
    h: 50, leg: 0.22, arm: 0.19, tor: 0.3, hr: 5.4, hw: 5.6, sw: 8, lw: 3.7, aw: 3.5, sk: fur, tc: fur, lc: sk, ac: sk, hc: sk, fc: ["#0c0806", "#1a120c", "#2a2018"],
    torso(c, J) {
      const sx = J.sh[0], sy = J.sh[1], hx = J.hip[0], hy = J.hip[1];
      lcPoly(c, [hx - 5.8, hy - 1, hx + 5.8, hy - 1, hx + 6.4, hy + 8, hx - 6.4, hy + 8], "#5a3a22");
      lcLine(c, [hx - 5.8, hy + 1, hx + 5.8, hy + 1], "#c8a050", 1.1);
      lcLine(c, [hx - 6.2, hy + 8, hx + 6.2, hy + 8], "#2a1c10", 1);
      for (let i = -1; i <= 1; i++) lcLine(c, [sx + i * 3 + 1, sy + 6, sx + i * 3.4 + 1, sy + 11], fur[0], 0.7);
      lcLine(c, [sx - 6, sy + 1, sx + 6, sy + 12], "#7a5a30", 1.3);
      lcPoly(c, [sx - 8.5, sy - 1.5, sx - 2, sy - 4.5, sx - 3, sy + 3.5], fur[2]);
    },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r * 0.3, h[1] - r * 0.9, h[0] + r * 0.9, h[1] - r * 0.7, h[0] + r * 2.6, h[1] + r * 0.5, h[0] + r * 2.5, h[1] + r * 1.2, h[0] + r * 1.2, h[1] + r * 1.1, h[0] - r * 0.2, h[1] + r * 0.4], sk[1]);
      lcPoly(c, [h[0] - r * 0.3, h[1] - r * 0.9, h[0] + r * 0.9, h[1] - r * 0.7, h[0] + r * 1.6, h[1] - r * 0.1, h[0], h[1] - r * 0.2], sk[2]);
      lcDot(c, h[0] + r * 2.4, h[1] + r * 0.85, r * 0.38, "#14080a");
      c.strokeStyle = "#d0c090"; c.lineWidth = 0.9; c.beginPath(); c.arc(h[0] + r * 2.4, h[1] + r * 1.3, r * 0.4, 0.2, 3.4); c.stroke();
      c.strokeStyle = "#e8dcb8"; c.lineWidth = r * 0.56;
      c.beginPath(); c.moveTo(h[0] + r * 0.2, h[1] - r * 0.7); c.bezierCurveTo(h[0] - r * 1.2, h[1] - r * 1.4, h[0] - r * 1.4, h[1] - r * 2.9, h[0] + r * 0.9, h[1] - r * 3); c.stroke();
      c.strokeStyle = "#b8a878"; c.lineWidth = r * 0.22;
      c.beginPath(); c.moveTo(h[0] + r * 0.2, h[1] - r * 0.7); c.bezierCurveTo(h[0] - r * 1.2, h[1] - r * 1.4, h[0] - r * 1.4, h[1] - r * 2.9, h[0] + r * 0.9, h[1] - r * 3); c.stroke();
      lcPoly(c, [h[0] - r * 0.6, h[1] - r * 0.4, h[0] - r * 1.8, h[1] - r * 0.2, h[0] - r * 0.7, h[1] + r * 0.2], fur[1]);
      npEye(c, h[0] + r * 0.85, h[1] - r * 0.2, 0.9, "#ff3a2a");
      if (st === "atk" || st === "charge") for (let i = 0; i < 2; i++) lcPoly(c, [h[0] + r * (1.8 + i * 0.5), h[1] + r * 1.1, h[0] + r * (1.9 + i * 0.5), h[1] + r * 1.6, h[0] + r * (2 + i * 0.5), h[1] + r * 1.1], "#f0e8d0");
    },
    front(c, J) { for (const q of [0, 1]) { const hd = J.hands[q]; lcDot(c, hd[0], hd[1], 3.8, sk[1]); for (let i = -1; i <= 1; i++) lcLine(c, [hd[0] + 1, hd[1] + i * 1.4, hd[0] + 4, hd[1] + i * 1.5 + 1], "#d0c8a8", 0.8); } }
  }, P);
}

// ===================== ILLUSIONIST =====================
function paintIllu(c, st, t, v) {
  const T = t * 6.2832, robe = ["#0e1838", "#1f3478", "#3e62c0"], trim = ["#7a6a20", "#d8be48", "#fff0a0"], sk = ["#8a7a8e", "#c0aec4", "#e8d8ea"];
  const k = { amp: 0.5, lean: 1, off: [0.2, 0.3], arm: [0.5, 0.7, 3.2], wwa: 3.1, wwalk: [0.6, 0.7],
    wu: [[1.0, 0.8, 3.1, 0], [1.6, 0.5, 3.4, -1], [1.9, 0.4, 3.6, -2]], at: [[1.9, 0.4, 3.6, -2], [1.6, 0.4, 3.0, 1], [1.5, 0.2, 2.7, 2], [1.2, 0.4, 3, 1]] };
  let P = npPose(st === "cast" || st === "sp" || st === "sp2" ? "idle" : st, t, k);
  if (st === "cast") P = { legs: [[-0.1, 0.1], [0.1, -0.1]], arms: [[-2.7 + npSin(T) * 0.2, -0.2], [-2.5, -0.5]], wa: 3.3 + npSin(T) * 0.1, ln: -1, fy: 0 };
  if (st === "sp") P = { legs: [[-0.1, 0.1], [0.1, -0.1]], arms: [[1.0, 0.8], [0.9, 0.7]], wa: 3.1, ln: -1, fy: 2 + t * 4 };
  npHum(c, {
    h: 48, leg: 0.22, arm: 0.155, tor: 0.31, hr: 4.2, hw: 3.4, sw: 4.4, lw: 2.1, aw: 1.6, sk, tc: robe, lc: robe, ac: robe, hc: sk, fc: ["#0a0a14", "#1a1a2a", "#2a2a40"],
    torso(c, J) {
      const sx = J.sh[0], sy = J.sh[1];
      lcLine(c, [sx - 3.4, sy + 1, sx + 0.5, sy + 9], trim[1], 0.9); lcLine(c, [sx + 3.4, sy + 1, sx + 0.5, sy + 9], trim[1], 0.9);
      lcDot(c, sx + 0.4, sy + 9, 1.3, "#7ad4ff");
    },
    cover(c, J) {
      const hx = J.hip[0], hy = J.hip[1], sw = st === "walk" ? npSin(T) * 3.5 : npSin(T) * 0.8, fl = st === "walk" ? npSin(T + 1) * 2 : 0;
      lcPoly(c, [hx - 3.6, hy - 2, hx + 3.8, hy - 2, hx + 7 + sw, -1.5, hx + 3 + fl, 0.5, hx - 1, -1, hx - 5 + fl, 0.5, hx - 7 + sw, -1.5], robe[1]);
      lcPoly(c, [hx - 3.6, hy - 2, hx, hy - 2, hx - 1, -1, hx - 5 + fl, 0.5, hx - 7 + sw, -1.5], robe[2]);
      lcPoly(c, [hx + 1.4, hy - 2, hx + 3.8, hy - 2, hx + 7 + sw, -1.5, hx + 3 + fl, 0.5], robe[0]);
      lcLine(c, [hx - 7 + sw, -1.5, hx - 5 + fl, 0.5, hx - 1, -1, hx + 3 + fl, 0.5, hx + 7 + sw, -1.5], trim[1], 0.8);
      lcLine(c, [hx - 3.6, hy + 1.5, hx + 3.8, hy + 1.5], trim[1], 0.8);
    },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r - 1.8, h[1] + r * 1.7, h[0] - r - 1.2, h[1] - r * 0.4, h[0] - r * 0.1, h[1] - r - 2, h[0] + r * 0.9, h[1] - r - 0.4, h[0] + r + 0.2, h[1] - r * 0.2, h[0] + r * 0.3, h[1] - r * 0.3, h[0] - r * 0.3, h[1] + r * 0.3, h[0] - r * 0.6, h[1] + r * 1.8], robe[1]);
      lcPoly(c, [h[0] - r - 1.2, h[1] - r * 0.4, h[0] - r * 0.1, h[1] - r - 2, h[0] + r * 0.2, h[1] - r - 1.5, h[0] - r * 0.6, h[1]], robe[2]);
      lcPoly(c, [h[0] + r * 0.1, h[1] - r * 0.5, h[0] + r * 0.95, h[1] - r * 0.3, h[0] + r * 0.9, h[1] + r * 0.5, h[0] + r * 0.2, h[1] + r * 0.6], "#0a0a18");
      npEye(c, h[0] + r * 0.55, h[1] - r * 0.05, 0.85, "#7ad4ff");
      lcLine(c, [h[0] - r * 0.5, h[1] - r * 0.95, h[0] + r * 0.9, h[1] - r * 0.55], trim[1], 0.8);
    },
    front(c, J, P) {
      const hd = J.hands[1], d = [npSin(P.wa), npCos(P.wa)];
      lcLine(c, [hd[0] - d[0] * 12, hd[1] - d[1] * 12, hd[0] + d[0] * 22, hd[1] + d[1] * 22], "#4a3220", 1.5);
      const ox = hd[0] + d[0] * 22, oy = hd[1] + d[1] * 22;
      lcPoly(c, [ox - 2.5, oy + 1, ox - 3.8, oy - 4, ox - 1, oy - 2, ox, oy - 5, ox + 1, oy - 2, ox + 3.8, oy - 4, ox + 2.5, oy + 1], trim[1]);
      const pul = 0.5 + 0.5 * npSin(T + 1), r = 2.2 + pul * 0.5 + (st === "cast" || st === "sp" ? 1.5 : 0);
      lcDot(c, ox, oy - 3, r + 3, "rgba(80,190,255,0.28)"); lcDot(c, ox, oy - 3, r, "#46aeff"); lcDot(c, ox - 0.6, oy - 3.6, r * 0.45, "#d8f4ff");
    }
  }, P);
}

// ===================== FALLEN ANGEL =====================
function paintFallen(c, st, t, v) {
  const T = t * 6.2832, sk = ["#3a3a46", "#7a7a8e", "#b4b4c8"], ar = ["#16161e", "#2c2c3a", "#4a4a5c"], fe = ["#0c0c14", "#1c1c28", "#34344a"];
  const fl = npSin(T), dive = st === "dive";
  const k = { amp: 0.4, off: [0.3, 0.3], arm: [0.4, 0.5, 3.1],
    wu: [[1.2, 0.5, 2.9, 0], [-1.9, -0.4, 3.3, -1], [-2.6, -0.3, 3.5, -2]], at: [[-2.7, -0.3, 3.5, -2], [0.6, 0.4, 2.3, 2], [1.8, 0.1, 1.6, 4], [1.4, 0.3, 1.9, 2]] };
  const P = npPose(st === "fly" || st === "cast" || st === "sp" || st === "walk" || st === "dive" ? "idle" : st, t, k);
  P.legs = [[0.25 + fl * 0.05, 0.2], [0.4 - fl * 0.05, 0.1]];
  P.fy = 0;
  if (dive) { P.arms = [[0.6, 0.2], [1.9, 0.1]]; P.wa = 1.55; P.ln = 5; P.legs = [[0.9, 0.2], [1.2, 0.2]]; }
  if (st === "cast") { P.arms = [[-2.5, -0.2], [-2.3, -0.3]]; P.wa = 3.2; }
  if (st === "hurt") P.legs = [[0.6, 0.3], [0.2, 0.2]];
  const flap = st === "dive" ? 0.9 : st === "atk" ? 0.6 : st === "wu" ? 1.2 : npSin(T);
  npHum(c, {
    h: 52, leg: 0.22, arm: 0.155, tor: 0.3, hr: 4.5, hw: 3.8, sw: 5, lw: 2.4, aw: 1.9, hover: 1, sk, tc: ar, lc: ar, ac: ar, hc: sk, fc: ar,
    back(c, J) {
      const bx = J.sh[0] - 1, by = J.sh[1] + 3;
      lcFeathers(c, 1, bx + 1, by, 0.5 + flap * 0.28, 1.5 + flap * 0.3, 27, 7, fe[1], fe[2], fe[0]);
      lcFeathers(c, -1, bx, by, 0.2 - flap * 0.25, 1.4 - flap * 0.2, 36, 8, fe[0], fe[1], "#050508");
    },
    torso(c, J) {
      const sx = J.sh[0], sy = J.sh[1], hx = J.hip[0], hy = J.hip[1];
      lcPoly(c, [sx - 5, sy + 0.5, sx + 5, sy + 0.5, sx + 4, sy + 8, sx - 4, sy + 8], "#505064");
      lcPoly(c, [sx - 5, sy + 0.5, sx - 0.5, sy + 0.5, sx - 1, sy + 8, sx - 4, sy + 8], "#7a7a90");
      lcLine(c, [sx - 3, sy + 4, sx + 3, sy + 4], "#cdb868", 0.7);
      lcPoly(c, [hx - 4, hy - 2, hx + 4.4, hy - 2, hx + 6, hy + 10 + npSin(T) * 1.5, hx + 1, hy + 7, hx - 4, hy + 11 + npSin(T + 1)], "#22222e");
      lcPoly(c, [sx - 6, sy - 1, sx - 1.5, sy - 3, sx - 2.5, sy + 3], "#6a6a80");
    },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r - 0.8, h[1] + r * 0.2, h[0] - r * 0.6, h[1] - r - 1.2, h[0] + r * 0.8, h[1] - r - 0.4, h[0] + r * 0.3, h[1] - r * 0.3, h[0] - r * 0.2, h[1] + r * 0.2, h[0] - r * 0.6, h[1] + r * 1.6], "#0e0e16");
      lcPoly(c, [h[0] + r * 0.2, h[1] - r - 0.4, h[0] + r * 1.1, h[1] - r - 3, h[0] + r * 0.7, h[1] - r * 0.4], "#c0b8a0");
      npEye(c, h[0] + r * 0.55, h[1] - 0.2, 0.85, "#ff4a3a");
      lcLine(c, [h[0] + r * 0.4, h[1] - r * 0.7, h[0] + r * 0.9, h[1] - r * 0.4], "#101018", 0.8);
      lcLine(c, [h[0] - r * 0.5, h[1] - r - 0.5, h[0] + r, h[1] - r * 0.5], "#cdb868", 0.6);
    },
    front(c, J, P) {
      const hd = J.hands[1];
      npBlade(c, hd[0], hd[1], P.wa, 22, 2, "#c4c8d8", "#ffffff");
    }
  }, P);
}

// ===================== LESSER MALACODA =====================
function paintLesser(c, st, t, v) {
  const T = t * 6.2832, sk = ["#4a1414", "#8c2a24", "#c24c3c"], wg = ["#2a0c10", "#4e1a22", "#74303a"];
  const k = { amp: 0.4, off: [0.3, 0.4], arm: [0.5, 0.5, 3.0], wu: [[1.2, 0.3, 2.9, 0], [-1.8, -0.3, 3.3, -1], [-2.5, -0.2, 3.5, -2]], at: [[-2.6, -0.2, 3.5, -2], [0.7, 0.3, 2.4, 2], [1.7, 0.1, 1.55, 4], [1.3, 0.2, 1.9, 2]] };
  const P = npPose(st === "fly" || st === "cast" || st === "walk" || st === "dive" || st === "sp" ? "idle" : st, t, k);
  P.legs = [[0.2, 0.2], [0.35, 0.1]];
  if (st === "dive") { P.arms = [[0.8, 0.2], [1.8, 0.1]]; P.wa = 1.5; P.ln = 4; P.legs = [[0.8, 0.2], [1, 0.2]]; }
  const flap = st === "dive" ? 0.8 : npSin(T);
  npHum(c, {
    h: 34, leg: 0.2, arm: 0.16, tor: 0.3, hr: 4.6, hw: 3.4, sw: 4, lw: 2.3, aw: 1.8, hover: 1, sk, tc: sk, lc: sk, ac: sk, hc: sk, fc: ["#1a0808", "#2c1010", "#44201c"],
    back(c, J) {
      npBat(c, J.sh[0] - 1, J.sh[1] + 2, -0.15 + flap * 0.4, 18, wg);
      const hx = J.hip[0], hy = J.hip[1] + 1, w = npSin(T + 1) * 3;
      c.strokeStyle = sk[0]; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx - 1, hy); c.bezierCurveTo(hx - 8, hy + 2, hx - 12 + w, hy + 10, hx - 14 + w, hy + 4); c.stroke();
      lcPoly(c, [hx - 14 + w, hy + 4, hx - 18 + w, hy + 1, hx - 15 + w, hy - 3], sk[1]);
    },
    torso(c, J) { const hx = J.hip[0], hy = J.hip[1]; lcPoly(c, [hx - 3.4, hy - 1, hx + 3.6, hy - 1, hx + 4.4, hy + 4, hx - 4, hy + 4.5], "#3a1c28"); lcLine(c, [hx - 3.4, hy - 0.6, hx + 3.6, hy - 0.6], "#d8b050", 0.7); },
    head(c, J) {
      const h = J.head, r = J.hr;
      lcPoly(c, [h[0] - r * 0.1, h[1] - r * 0.8, h[0] - r * 1.1, h[1] - r * 2.3, h[0] + r * 0.3, h[1] - r * 1.1], "#e0d4b0");
      lcPoly(c, [h[0] + r * 0.5, h[1] - r * 0.8, h[0] + r * 1.6, h[1] - r * 2.1, h[0] + r * 1.0, h[1] - r * 0.5], "#c0b490");
      lcPoly(c, [h[0] - r * 0.9, h[1] - r * 0.1, h[0] - r * 2.1, h[1] - r * 0.7, h[0] - r * 0.8, h[1] + r * 0.4], sk[1]);
      npEye(c, h[0] + r * 0.55, h[1] - r * 0.1, 0.9, "#ffd23a");
      lcPoly(c, [h[0] + r * 0.2, h[1] + r * 0.4, h[0] + r * 0.9, h[1] + r * 0.4, h[0] + r * 0.8, h[1] + r * 0.8, h[0] + r * 0.3, h[1] + r * 0.8], "#240810");
      lcPoly(c, [h[0] + r * 0.35, h[1] + r * 0.4, h[0] + r * 0.45, h[1] + r * 0.7, h[0] + r * 0.55, h[1] + r * 0.4], "#f0e6d0");
    },
    front(c, J, P) { const hd = J.hands[1]; npTrident(c, hd[0], hd[1], P.wa, 26, "#5a3a22", "#d8d8e8"); }
  }, P);
}

const NP_PAINT = { succubus: paintSucc, hound: paintHound, fatdemon: paintFat, golden: paintGold, wrath: paintWrath, gorgon: paintGorgon, centaur: paintCentaur, minotaur: paintMino, illusionist: paintIllu, fallen: paintFallen, lesser: paintLesser };

// Cached sprite for (type, variant, state, frame index)
function npSprite(ty, v, st, fr) {
  const n = NPN[st] || 4;
  fr = ((fr | 0) % n + n) % n;
  const t = (st === "wu" || st === "atk" || st === "kick" || st === "dive" || st === "bite" || st === "spit") ? (n === 1 ? 0 : fr / (n - 1)) : fr / n;
  return npSpr(`np|${ty}|${v}|${st}|${fr}`, c => NP_PAINT[ty](c, st, t, v));
}
