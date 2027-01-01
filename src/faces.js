// ===== Faces: Dante and the one before him, in profile, as on a Florentine medal =====
// Every head faces right and stands on (0, 50); from chin to crown it measures about 100 units. The engraver turns the soft shading into lines.
function fSpot(c, x, y, r, col, a = 1, sy = 1, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, wHexA(col, a)); g.addColorStop(1, wHexA(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
const wHexA = (h, a) => `rgba(${parseInt(h.substr(1, 2), 16)},${parseInt(h.substr(3, 2), 16)},${parseInt(h.substr(5, 2), 16)},${a})`;
function fFall(c, x0, y0, x1, y1, ...S) { const g = c.createLinearGradient(x0, y0, x1, y1); S.forEach((s, i) => g.addColorStop(S.length > 1 ? i / (S.length - 1) : 0, s)); return g; }
function fShape(c, fill, P) {   // P: a start point, then curves of 2 (line), 4 or 6 numbers
  c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (const q of P.slice(1)) q.length === 2 ? c.lineTo(...q) : q.length === 4 ? c.quadraticCurveTo(...q) : c.bezierCurveTo(...q); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function fLine(c, col, w, P) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(P[0], P[1]); if (P.length === 6) c.quadraticCurveTo(P[2], P[3], P[4], P[5]); else if (P.length === 8) c.bezierCurveTo(...P.slice(2)); else for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.stroke(); c.lineCap = "butt"; }
function fHair(c, seed, n, A, B, w, cols, j = 3) {   // strands between two curves of 8 numbers
  const r = wRng(seed); c.lineCap = "round";
  for (let i = 0; i < n; i++) { const u = (i + r()) / n, P = A.map((v, k) => v + (B[k] - v) * u + (k > 1 ? (r() - 0.5) * j : 0)); c.strokeStyle = cols[(r() * cols.length) | 0]; c.lineWidth = w * (0.45 + r()); c.beginPath(); c.moveTo(P[0], P[1]); c.bezierCurveTo(P[2], P[3], P[4], P[5], P[6], P[7]); c.stroke(); }
  c.lineCap = "butt";
}
// The outline of a head. q: nose, hump, brow, fore(head), lip, chin
function fPath(c, q = {}) {
  const { nose: n = 1, hump: h = 0, brow: b = 0, fore: f = 0, lip: l = 0, chin: t = 0, nk = 0 } = q;
  c.beginPath(); c.moveTo(-6, -98); c.bezierCurveTo(16, -99, 32 + f, -91, 36.5 + f * 0.6, -68); c.quadraticCurveTo(40 + b, -65, 39.6 + b, -60); c.quadraticCurveTo(38.6 + b * 0.5, -56.5, 36.6, -54);
  c.quadraticCurveTo(43 + h * 4, -51 - h * 2, 46 + n * 8, -37); c.quadraticCurveTo(47 + n * 8.5, -32.4, 44 + n * 2, -31); c.quadraticCurveTo(41.4, -30.6, 42, -28.6);
  c.quadraticCurveTo(45.6 + l, -26.6, 45.6 + l, -24.4); c.quadraticCurveTo(43.6, -22.5, 41.4, -22.1); c.quadraticCurveTo(45.8 + l, -20.9, 44.3 + l, -17.6); c.quadraticCurveTo(40.3, -15, 40.8, -12.4);
  c.bezierCurveTo(46.4 + t, -10, 45.4 + t, 1.6, 36 + t * 0.6, 3); c.quadraticCurveTo(24, 3.8, 13, 10); c.quadraticCurveTo(10 + nk, 24, 15 + nk, 52); c.lineTo(-32, 52); c.quadraticCurveTo(-27, 14, -33, -8); c.bezierCurveTo(-54, -24, -56, -94, -6, -98); c.closePath();
}
function fEdge(c, q = {}) {   // the front of the same outline, from the hair to the throat
  c.save(); c.beginPath(); c.rect(4, -100, 90, 112); c.clip(); fPath(c, q); c.stroke(); c.restore();
}
// A head with its modelling. q adds: skin [dark, middle, light], age 0..1, eye (colour; 0 = none), mood (-1 grim .. 1 smiling), ear, white
function fHead(c, q) {
  const [D, M, L] = q.skin, age = q.age || 0, mood = q.mood || 0;
  fPath(c, q); c.fillStyle = fFall(c, 50, -30, -40, -20, L, M, D, "#0a0506"); c.fill(); c.save(); fPath(c, q); c.clip();
  fSpot(c, 6, 14, 34, "#000000", 0.75, 0.7); fSpot(c, 12, -70, 20, "#000000", 0.22); fSpot(c, 28, -55, 13, "#000000", 0.62, 0.8); fSpot(c, 17, -25, 19, "#000000", 0.26 + age * 0.4, 0.9);
  fSpot(c, 25, -43, 13, L, 0.6, 0.6, -0.4); fSpot(c, 27, -78, 17, L, 0.45); fSpot(c, 41, -43, 6, L, 0.6, 1.6, -0.5); fSpot(c, 38, -5, 8, L, 0.45); fSpot(c, 35, -28, 6, L, 0.25);
  if (q.ear !== 0) { c.fillStyle = M; c.beginPath(); c.ellipse(-4, -46, 6.6, 10.6, 0.16, 0, 7); c.fill(); fSpot(c, -3, -46, 9, "#000000", 0.55); fLine(c, L, 1.2, [-7, -54, 2, -59, 3.4, -46]); fLine(c, "#000000", 1.4, [-5, -51, 0, -46, -4, -39]); }
  wEll(c, "#050203", 44.6 + (q.nose ?? 1) * 1.4, -33.7, 2.5, 1.3, -0.3);
  fLine(c, "#080303", 1.5, [45, -22.4, 39, -21.4 - mood * 0.6, 32, -21 - mood * 2.6]); if (mood > 0.4) fLine(c, D, 1.2, [31, -26, 28.6, -22, 31.4, -17.6]);
  if (age > 0.2) { for (let i = 0; i < 4; i++) fLine(c, D, 0.9 + age * 0.5, [12 + i * 1.5, -85 + i * 5.4, 24, -87 + i * 5.6, 35, -82 + i * 4.6]); fLine(c, D, 1.4, [39, -34, 33, -30, 31, -19]); for (const s of [-3, 0, 3]) fLine(c, D, 0.8, [24, -55 + s * 0.4, 20, -55 + s, 15, -55 + s * 1.7]); fLine(c, D, 1.1, [34, -49, 29, -46, 24, -49]); }
  if (q.eye !== 0) {
    fShape(c, q.white || "#d8ccb8", [[37.4, -55.4], [32, -60.4, 26.6, -55.6], [32, -52.6, 37.4, -55.4]]); wEll(c, q.eye || "#2a1a14", 34.4, -56, 2, 2.8); wEll(c, "#050203", 34.9, -56, 0.9, 1.6);
    fLine(c, "#080303", 1.7, [38, -56.4, 32.4, -61.6, 25, -56]); fLine(c, D, 0.9, [26.6, -55.6, 32, -52, 37, -54.6]); fLine(c, "#0a0505", 2.4 + (q.brow || 0) * 0.3, [39 + (q.brow || 0), -63.4, 33, -67 + mood, 22, -63.6]);
  }
  c.globalAlpha = 0.6; c.strokeStyle = L; c.lineWidth = 2.2; fEdge(c, q); c.restore();
}
function fRear(c, dx, dy, fn) {   // a head behind another one: what is under its jaw is hidden
  c.save(); c.translate(dx, dy); c.beginPath(); for (const [x, y] of [[-190, -170], [190, -170], [190, 3.6], [36, 3.6], [13, 9], [-190, 9]]) c.lineTo(x, y); c.clip(); fn(); c.restore();
}
function fBust(c, col, lit, w = 78, y = 44) {   // shoulders, so that no neck ends in the air
  fShape(c, fFall(c, 60, 0, -70, 30, lit, col, "#070405"), [[-30, y - 26], [-46, y - 6, -w, y + 8, -w - 16, y + 70], [w + 6, y + 70], [w - 4, y + 14, 36, y + 2, 16, y - 18]]);
}
function fCollar(c, col, lit, y = 20) {   // cloth laid round the neck, in front of it
  fShape(c, fFall(c, 50, 0, -56, 20, lit, col, "#070405"), [[-44, y - 10], [-18, y + 12, 12, y + 10, 26, y - 8], [44, y + 4, 60, y + 16, 80, y + 30], [80, 120], [-92, 120], [-84, y + 30, -62, y + 4, -44, y - 10]]); fLine(c, lit, 1.6, [-42, y - 9, -16, y + 13, 14, y + 10, 26, y - 7]);
}
function fFolds(c, seed, n, x0, x1, y0, y1, col, w = 2) { const r = wRng(seed); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + r() * 0.8) / n, d = (x - (x0 + x1) / 2) * 0.34; fLine(c, col, w * (0.5 + r()), [x, y0 + r() * 12, x + d * 0.4, (y0 + y1) / 2, x + d, y1]); } }
const leaf = (c, col, x, y, a, l, w = 0.3) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * w, l, 0); c.quadraticCurveTo(l * 0.5, l * w, 0, 0); c.fill(); c.restore(); };
function fLaurel(c, cols) { for (let i = 0; i < 13; i++) { const u = i / 12, a = -2.96 + u * 2.2, x = -9 + Math.cos(a) * 45, y = -57 + Math.sin(a) * 41 - u * 7; for (const s of [-1, 1]) leaf(c, cols[(i + (s > 0 ? 1 : 0)) % cols.length], x, y, a + 1.57 + s * 0.62 + 0.1, 17); } }

const F_SKIN = { pale: ["#5a4a48", "#b89c8c", "#fff0dc"], warm: ["#5a3424", "#b87c58", "#ffdcb0"], dead: ["#3c4650", "#8c9aa2", "#eef6f8"], gold: ["#6a4408", "#d0962a", "#fff0a8"], red: ["#4a0c10", "#b02c28", "#ff9a78"], ice: ["#1c3450", "#6a9cc4", "#f0fbff"], violet: ["#3a2244", "#947098", "#f4dcf0"], bone: ["#4a4238", "#b4a68c", "#fffbe8"] };

function fHound(c, F, ph, dim) {   // a hound's head in profile, open to the throat
  const jaw = [[14, -34], [34, -16, 58, -8, 74, -14], [80, -8, 78, 2, 68, 4], [40, 8, 14, 6, -6, 14], [-30, 0, -24, -28, 14, -34]];
  fShape(c, "#1a0406", [[10, -44], [40, -50, 66, -54, 80, -56], [76, -12], [40, -8, 16, -20, 6, -28]]); fSpot(c, 34, -28, 26, "#c02838", 0.6); fShape(c, fFall(c, 70, 0, 10, 0, "#ff8a84", "#7a1420"), [[14, -30], [38, -30, 54, -34, 72, -26], [80, -18, 70, -12, 60, -14], [40, -16, 24, -20, 14, -30]]);
  fShape(c, fFall(c, 76, 0, -20, 0, F[2], F[1], F[0]), jaw); fLine(c, F[4], 1.4, [16, -32, 36, -14, 58, -7, 74, -13]);
  for (let i = 0; i < 6; i++) { const x = 70 - i * 8.6, y = -13 - i * i * 0.32 + (i ? 3 : 0), h = i ? 7 : 15; fShape(c, "#fffbe0", [[x - 3, y], [x + 1.4, y - h], [x + 3.4, y]]); }
  fShape(c, fFall(c, 84, -60, -40, -50, F[2], F[1], F[0]), [[12, -40], [30, -48, 54, -44, 74, -50], [86, -52, 90, -64, 84, -70], [70, -76, 52, -78, 40, -82], [30, -98, 10, -104, -10, -98], [-40, -92, -50, -56, -40, -24], [-20, -14, 0, -26, 12, -40]]);
  fSpot(c, 54, -66, 18, F[4], 0.4, 0.6); fSpot(c, 22, -70, 15, "#000000", 0.7); fSpot(c, -14, -44, 28, "#000000", 0.4); fShape(c, "#080405", [[78, -72], [90, -74, 92, -62, 84, -58], [76, -60, 74, -68, 78, -72]]); wEll(c, F[4], 84, -69, 2.4, 1.2, 0.4);
  for (let i = 0; i < 4; i++) fLine(c, F[0], 1.3, [48 + i * 6, -78 + i * 1.4, 52 + i * 6, -70, 49 + i * 6, -62]);
  for (let i = 0; i < 7; i++) { const x = 72 - i * 8.6, y = -50 + i * 1.2, h = i === 1 ? 17 : 7; fShape(c, "#fffbe0", [[x - 3, y], [x + 0.6, y + h], [x + 3.4, y]]); }
  if (ph === 2) { fShape(c, "#070302", [[32, -78], [20, -86, 8, -78, 12, -66], [20, -58, 32, -64, 32, -78]]); fLine(c, F[0], 1.6, [2, -92, -8, -76, 0, -60]); } fSpot(c, 23, -72, 12, ph === 1 ? "#d8ff50" : "#ff5a28", 0.95); wEll(c, "#fffbd0", 24, -72, 4.4, 2.8, 0.3); wEll(c, "#0a0402", 25.4, -72, 1.3, 2.4); fLine(c, F[0], 3.2, [10, -80, 24, -82, 34, -74]);
  fShape(c, fFall(c, 0, -90, -50, -120, F[1], F[0]), [[2, -92], [-10, -118, -34, -132, -46, -130], [-42, -108, -34, -90, -20, -80]]); fHair(c, 142 + ph, 44, [-26, -88, -50, -70, -56, -40, -58, -8], [0, -70, -16, -50, -20, -30, -18, 0], 1.6, F, 9);
  fLine(c, ph === 1 ? "#d8e8a0" : "#f0c8a0", 1.2, [66, 0, 70, 14, 66, 30]); if (dim) fSpot(c, 10, -46, 96, "#000000", dim);
}
function fHand(c, S, o = {}) {   // an open hand that reaches upward; its wrist is at (0, 70)
  const F = o.f || [[-19, 4, -0.36, 60, 11.6], [-7, -5, -0.12, 74, 12.4], [7, -5, 0.09, 70, 12.2], [18, 3, 0.33, 56, 10.8], [-18, 34, -0.98, 58, 13.6]], palm = [[-16, 122], [-17, 90, -19, 76, -23, 58], [-32, 40, -32, 8, -27, -6], [-12, -20, 14, -20, 26, -8], [31, 12, 29, 38, 21, 58], [18, 78, 19, 90, 21, 122]];
  const run = (P, w, dx) => { P.slice(1).forEach(([u, v], i) => { c.lineWidth = Math.max(0.6, w * (1 - i * 0.1)); c.beginPath(); c.moveTo(P[i][0] + dx, P[i][1]); c.lineTo(u + dx, v); c.stroke(); }); };
  c.lineCap = c.lineJoin = "round"; fShape(c, 0, palm); c.strokeStyle = "#070304"; c.lineWidth = 3.6; c.stroke();
  for (const [x, y, a, l, w] of F) { let q = x, z = y, b = a; const P = [[q, z]], cu = o.curl; for (const [m, d] of [[0.5, cu || 0.1], [0.28, cu || 0.14], [0.22, cu || 0.18]]) { q += Math.sin(b) * l * m; z -= Math.cos(b) * l * m; P.push([q, z]); b -= Math.sign(a || 1) * d; }
    c.strokeStyle = "#070304"; run(P, w + 3.4, 0); c.strokeStyle = S[1]; run(P, w, 0); c.globalAlpha = 0.75; c.strokeStyle = S[2]; run(P, w * 0.42, w * 0.2); c.globalAlpha = 1;
    for (const i of [1, 2]) { const [u, v] = P[i]; fLine(c, S[0], 1, [u - w * 0.34, v + 0.6, u, v + 2, u + w * 0.34, v]); } }
  c.lineCap = "butt"; c.lineJoin = "miter"; fShape(c, fFall(c, 40, 0, -40, 20, S[2], S[1], S[0]), palm);
  fSpot(c, 0, 26, 20, "#000000", 0.42); fSpot(c, -16, 34, 13, S[2], 0.4); fLine(c, S[0], 1.5, [-25, 12, -4, 8, 20, 18]); fLine(c, S[0], 1.5, [-22, 24, 0, 14, 25, 4]); fLine(c, S[0], 1.8, [-10, 52, -4, 30, -22, 14]);
}
const fCurls = (c, seed, n, at, r0, w, cols) => { const r = wRng(seed); for (let i = 0; i < n; i++) { const [x, y] = at(r(), r()); c.strokeStyle = cols[(r() * cols.length) | 0]; c.lineWidth = w * (0.7 + r() * 0.6); c.beginPath(); c.arc(x, y, r0 * (0.6 + r() * 0.8), r() * 6, r() * 6 + 4.6); c.stroke(); } };
const FACE = {
  dante(c, k = {}) {   // a tall hood, a shadow, and one ember
    const [D, M, L] = k.cloak || ["#0a0709", "#2a1c24", "#7a5c68"], R0 = k.red || ["#5a0a14", "#c01c30", "#ff6a6a"], eye = k.eye || "#ffb347";
    fShape(c, fFall(c, 60, 0, -90, 40, L, M, D), [[-30, 14], [-56, 26, -92, 40, -104, 114], [92, 114], [84, 50, 44, 30, 20, 16]]); fFolds(c, 5, 9, -84, 74, 40, 114, D, 3); fLine(c, R0[1], 3.4, [-94, 74, -20, 52, 20, 58]); fLine(c, R0[1], 3.4, [20, 58, 56, 60, 86, 74]);
    fShape(c, fFall(c, 44, -20, -56, -40, M, D, "#050304"), [[33, 22], [44, 2, 41, -34, 36, -54], [28, -86, -6, -112, -52, -150], [-46, -128, -46, -112, -50, -92], [-62, -52, -52, -8, -34, 26]]);   // the hood
    fShape(c, "#040203", [[31, 12], [40, -6, 37, -34, 31, -52], [18, -62, 4, -48, 2, -26], [0, -6, 10, 10, 31, 12]]);
    c.save(); fShape(c, 0, [[31, 12], [40, -6, 37, -34, 31, -52], [18, -62, 4, -48, 2, -26], [0, -6, 10, 10, 31, 12]]); c.clip(); c.save(); c.translate(-9, 9); c.scale(0.92, 0.92); fPath(c, { nose: 1.15, hump: 0.7, chin: 2 }); c.fillStyle = fFall(c, 52, 0, 20, 0, "#a87e68", "#3a221c", "#050203"); c.fill(); c.restore(); c.restore();
    fLine(c, L, 2.6, [34, 18, 45, -4, 41, -34, 35, -55]); fLine(c, L, 1.8, [35, -55, 26, -86, -6, -112, -52, -150]); fSpot(c, 24, -41, 15, eye, 0.55); wEll(c, eye, 24, -41, 3.6, 2.3); wEll(c, "#fff6d8", 24.8, -41.2, 1.6, 1.2);
    fShape(c, fFall(c, 50, 10, -50, 20, R0[2], R0[1], R0[0]), [[-38, 8], [-10, 26, 24, 24, 41, 6], [46, 18, 44, 30, 34, 36], [2, 46, -34, 38, -46, 24]]); fLine(c, R0[0], 1.8, [-40, 18, 2, 38, 42, 16]); fLine(c, R0[2], 1.4, [-37, 12, 0, 30, 41, 9]);
    const r = wRng(3); for (let i = 0; i < 3; i++) fShape(c, i ? R0[1] : R0[0], [[-38, 20 + i * 4], [-70, 6 + i * 6, -92, 34 - i * 8, -138, 4 + i * 13 + r() * 6], [-96, 48 - i * 6, -70, 26 + i * 5, -40, 32 + i * 3]]);
  },
  homer(c) {
    fBust(c, "#5a4c40", "#d8c4a0"); fFolds(c, 9, 12, -78, 76, 34, 116, "#2a2018", 3);
    fHead(c, { skin: F_SKIN.warm, age: 1, nose: 1.1, hump: 0.4, brow: 2, eye: 0 });
    fCollar(c, "#5a4c40", "#d8c4a0", 26); fFolds(c, 9, 12, -78, 76, 48, 116, "#2a2018", 3);
    fShape(c, "#3c342a", [[-6, -62], [-34, -66, -56, -58, -58, -20], [-64, 10, -72, 24, -66, 44], [-44, 50, -26, 40, -18, 10], [-16, -10, -10, -30, -6, -62]]);
    fHair(c, 21, 90, [-40, -60, -66, -24, -46, 8, -74, 42], [-8, -44, -14, -18, -34, 14, -24, 40], 1.3, ["#8c8474", "#c8c0ac", "#4c4438", "#f4ecd8", "#a89f8c"], 15);
    fShape(c, "#4a4236", [[-2, -36], [14, -28, 28, -32, 42, -30], [54, -12, 60, 24, 46, 70], [30, 84, 6, 66, -4, 22]]);   // the beard
    fHair(c, 22, 150, [-2, -36, -16, -6, 14, 30, 8, 66], [43, -29, 64, -10, 44, 34, 54, 78], 1.3, ["#8c8474", "#d8d0bc", "#5a5244", "#fffbea", "#b8b09c"], 17); fHair(c, 24, 26, [8, -32, 10, -20, 4, -8, 12, 6], [40, -29, 46, -20, 36, -4, 40, 12], 1.2, ["#fffbea", "#3c342a"], 9);
    fHair(c, 23, 26, [45, -31, 40, -27, 30, -20, 16, -14], [48, -28, 50, -18, 40, -8, 28, -2], 1.4, ["#fffbea", "#d8d0bc", "#8c8474"], 5);
    fShape(c, fFall(c, 44, 0, -50, 0, "#f8ecd0", "#b8a88c", "#4a4034"), [[43, -65], [10, -71, -30, -74, -51, -62], [-52, -50], [-28, -58, 12, -56, 41.5, -51]]);   // linen over the dead eyes
    fLine(c, "#6a5c48", 1.2, [42, -60, 0, -66, -50, -58]); fLine(c, "#6a5c48", 1, [41, -55, 4, -60, -50, -54]); for (const [a, b] of [[-84, -40], [-80, -20]]) fShape(c, "#c8b898", [[-50, -60], [-64, -58, -70, -52, a, b], [-68, -44, -60, -50, -50, -53]]);
    fLaurel(c, ["#8a8a50", "#c8c078", "#5c5c34"]);
  },
  virgil(c) {
    fBust(c, "#3a3c5c", "#a8b8e0"); const r = wRng(31);
    const quills = (n0, n1) => { for (let i = n0; i < n1; i++) { const u = i / 29, x = -58 + u * 104, y = 26 - Math.sin(u * Math.PI) * 14, a = -2.6 + u * 2.1 + (r() - 0.5) * 0.3, l = 32 + r() * 22; leaf(c, ["#2c2e4a", "#6a74a4", "#a8b8e0"][(r() * 3) | 0], x, y, a, l, 0.16); fLine(c, "#e8f0ff", 0.7, [x, y, x + Math.cos(a) * l * 0.9, y + Math.sin(a) * l * 0.9]); } }; quills(0, 30);   // a collar of quills
    fHead(c, { skin: F_SKIN.dead, age: 0.9, nose: 1.35, hump: 0.9, brow: 1.4, chin: 2, eye: "#8cd0ff", white: "#f4fcff", mood: 0.35 }); fSpot(c, 33, -56, 12, "#8cd0ff", 0.5);
    fCollar(c, "#2c2e4a", "#a8b8e0", 14); fFolds(c, 34, 12, -78, 74, 40, 116, "#14162a", 3); c.save(); c.translate(-4, 16); c.scale(0.86, 0.9); quills(3, 27); c.restore();
    fHair(c, 32, 90, [-40, -72, -62, -50, -50, -22, -52, 4], [4, -92, -24, -72, -30, -40, -22, -12], 1.3, ["#7a8494", "#c8d4e0", "#3a4454", "#eef6ff"], 9);
    fHair(c, 33, 60, [8, -10, 14, 4, 22, 10, 30, 22], [43, -12, 52, 0, 50, 12, 44, 26], 1.2, ["#e8f0f8", "#9aa8b8", "#5a6474"], 6); fLaurel(c, ["#5a9a7a", "#a8e0b8", "#38705c"]);
  },
  cleopatra(c) {   // as she is in the fight: the gold crescent, long dark hair, red eyes, gold on the dark gown, red scarves
    const hair = ["#140d17", "#2a1c2e", "#4a3450", "#0a060c"], G0 = () => fFall(c, 40, -60, -60, -10, "#f2d08a", "#c99a52", "#4a3210"), R0 = () => fFall(c, 60, 10, -80, 90, "#a83450", "#7c2238", "#2a0812");
    // the veil and the fall of her hair, behind head and shoulders
    fShape(c, fFall(c, 30, -90, -70, 60, "#3a2840", "#1c121f", "#08050a"), [[30, -88], [14, -110, -30, -112, -50, -86], [-68, -56, -58, -20, -76, 14], [-92, 44, -82, 74, -104, 108], [-70, 100, -44, 106, -26, 84], [-6, 52, -14, 20, -2, -10], [10, -50, 20, -70, 30, -88]]);
    fHair(c, 71, 80, [-30, -96, -64, -50, -66, 6, -94, 100], [-6, -70, -26, -20, -16, 30, -34, 90], 1.3, hair, 9);
    fBust(c, "#221726", "#5a4260", 66); fFolds(c, 72, 9, -70, 66, 50, 116, "#0c070e", 3);
    fHead(c, { skin: ["#3e2c40", "#8d7486", "#d4bccc"], nose: 0.9, hump: 0.2, lip: 1.4, chin: -0.6, eye: "#ff3a52", white: "#2a1420", mood: -0.1, ear: 0 });
    fSpot(c, 34, -56, 9, "#ff3a52", 0.55);
    fShape(c, "#5a1c32", [[41, -22], [44, -27.4, 47.4, -25.8], [47, -22.6, 41, -22], [46, -21.4, 46, -18], [42.6, -17, 38, -21.6]]);
    fLine(c, "#0a0508", 2.8, [38, -56.6, 31, -62.4, 20, -55]); fLine(c, "#0a0508", 1.8, [24, -55.4, 15, -52]); fLine(c, "#0a0508", 2, [36, -63, 29, -66.6, 21, -62]);
    // the hair that frames her face
    fShape(c, "#1a111d", [[37, -74], [20, -100, -22, -102, -40, -78], [-52, -52, -40, -22, -46, 12], [-28, 10, -16, -4, -14, -26], [-16, -52, -2, -70, 14, -73], [24, -75, 32, -74, 37, -74]]);
    fHair(c, 73, 56, [30, -84, -18, -92, -40, -44, -44, 14], [20, -72, -4, -66, -14, -40, -16, -4], 1.2, hair, 6);
    // the gold band, the striped lappet before her ear and the one behind
    for (const [x, y, w, len, lean] of [[2, -68, 15, 66, -0.02], [-34, -72, 13, 56, -0.22]]) {
      c.save(); c.translate(x, y); c.rotate(-lean);
      fShape(c, G0(), [[-w / 2, 0], [w / 2, 0], [w / 2 + 3, len], [-w / 2 - 3, len]]);
      for (let k = 8; k < len - 3; k += 9) fLine(c, "#3a2408", 3.4, [-w / 2 - 2 * k / len, k, w / 2 + 2 * k / len, k + 1]);
      c.restore();
    }
    fShape(c, G0(), [[38.5, -78], [24, -92, -8, -96, -42, -80], [-44, -70], [-10, -84, 20, -82, 36.5, -69]]);
    fLine(c, "#fff0b8", 1.6, [37, -77, 6, -92, -40, -78]);
    // the crescent on its stem above the brow
    fShape(c, G0(), [[20, -87], [23, -110], [31, -110], [34, -84]]); for (const y of [-93, -100]) fLine(c, "#6a4a18", 1.6, [22, y, 33, y + 1]);
    c.lineCap = "round"; for (const [col, lw] of [["#6a4a18", 9], ["#e0b060", 6], ["#fff0b8", 1.8]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(27, -128, 18, -0.62, 3.76); c.stroke(); } c.lineCap = "butt";
    // gold at the throat and the breast, over the dark gown
    for (const [y, lw, col] of [[14, 7, "#c99a52"], [22, 2.4, "#f2d08a"]]) fLine(c, col, lw, [-30, y - 8, 2, y + 12, 21, y - 2]);
    for (let i = 0; i < 7; i++) { const u = i / 6, x = -26 + u * 44, y = 20 + Math.sin(u * Math.PI) * 9 - u * 6; wEll(c, i % 2 ? "#f2d08a" : "#c99a52", x, y, 2.6, 4); }
    wEll(c, "#a83450", -2, 36, 4.2, 5.6); for (const [a, b] of [[-44, 66], [34, 70]]) fLine(c, "#c99a52", 3, [-2, 36, (a - 2) / 2, 56, a, b + 40]);
    fLine(c, "#85602f", 3, [-46, 62, -6, 82, 40, 58]); fLine(c, "#85602f", 3, [-34, 26, -8, 60, 30, 96]); fLine(c, "#85602f", 3, [30, 24, 6, 62, -40, 100]);
    // red scarves slipping from her shoulders
    fShape(c, R0(), [[-40, 20], [-70, 26, -88, 56, -98, 112], [-70, 112], [-64, 78, -46, 50, -22, 40]]); fLine(c, "#c0506a", 2, [-40, 22, -76, 46, -92, 106]);
    fShape(c, R0(), [[40, 22], [62, 30, 72, 62, 66, 112], [84, 112], [96, 70, 78, 34, 48, 16]]); fLine(c, "#c0506a", 2, [44, 19, 80, 40, 82, 104]);
  },
  minos(c) {   // seen from the front: a judge without a face
    const r = wRng(41); fShape(c, fFall(c, 90, 0, -90, 40, "#d8c8dc", "#7a6a84", "#1c1422"), [[-34, 22], [-70, 30, -104, 48, -112, 120], [112, 120], [104, 48, 70, 30, 34, 22]]); fFolds(c, 42, 13, -92, 92, 44, 120, "#2c2034", 4);
    fShape(c, fFall(c, 50, 0, -50, 0, "#fff6ff", "#a898b0", "#33283c"), [[-26, 40], [-22, 14, -30, 8, -37, -14], [-48, -56, -40, -92, 0, -96], [40, -92, 48, -56, 37, -14], [30, 8, 22, 14, 26, 40]]);
    fSpot(c, 14, -50, 34, "#ffffff", 0.7); fSpot(c, -24, -36, 30, "#000000", 0.45); fSpot(c, 0, -50, 26, "#1a1020", 0.35, 1.4); fSpot(c, 0, 26, 36, "#000000", 0.6, 0.5);
    for (const s of [-1, 1]) fSpot(c, s * 15, -55, 9, "#1a1020", 0.5, 0.6); fLine(c, "#5a4a64", 2, [0, -62, 3, -40, -2, -30]);   // only the memory of eyes and a nose
    c.save(); c.beginPath(); c.ellipse(0, -44, 41, 54, 0, 0, 7); c.clip(); for (let i = 0; i < 12; i++) { let a = i * 0.62 + r() * 0.5, x = 4 + Math.cos(a) * 8, y = -52 + Math.sin(a) * 10; const P = [x, y]; for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * (4 + r() * 7); y += Math.sin(a) * (4 + r() * 8); P.push(x, y); } c.strokeStyle = "#1a1020"; c.lineWidth = 0.7 + (i % 3) * 0.5; c.beginPath(); for (let j = 0; j < P.length; j += 2) j ? c.lineTo(P[j], P[j + 1]) : c.moveTo(P[j], P[j + 1]); c.stroke(); } c.restore(); for (const y of [-34, -20, -6]) fLine(c, "#4a3a54", 0.9, [-30, y, 0, y + 5, 30, y]);
    for (const [x, h, t] of [[-34, 58, -12], [-18, 74, -5], [0, 92, 0], [18, 74, 5], [34, 58, 12]]) { fShape(c, fFall(c, x + 10, 0, x - 10, 0, "#f4e4ff", "#8a7894", "#2c2034"), [[x - 10, -76 - Math.abs(x) * -0.1], [x + t, -84 - h], [x + 10, -76]]); }
    fShape(c, fFall(c, 44, 0, -44, 0, "#f4e4ff", "#8a7894", "#2c2034"), [[-44, -72], [0, -92, 44, -72], [42, -60], [0, -78, -42, -60]]);
  },
  midas(c) {
    fBust(c, "#7a5410", "#ffe08a"); fFolds(c, 52, 11, -80, 78, 40, 116, "#4a3006", 3);
    fHead(c, { skin: F_SKIN.gold, age: 0.8, nose: 1.2, hump: 0.7, brow: 1.6, chin: 1, eye: "#fff8d0", white: "#3a2404", mood: -0.8 });
    fShape(c, "#8a5c10", [[2, -30], [16, -26, 30, -30, 42, -28], [50, -8, 52, 16, 40, 40], [20, 48, 4, 30, -4, 6]]); for (let i = 0; i < 130; i++) { const r = wRng(i * 3 + 1), v = i / 129, w = 22 + Math.sin(v * 2.6) * 5, x = 21 + (r() - 0.5) * 2 * w + v * 3, y = -26 + v * 62; c.strokeStyle = ["#fff0a0", "#d09a28", "#5a3a06", "#f8d058"][i % 4]; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 3 + r() * 1.8, r() * 6, r() * 6 + 4.8); c.stroke(); }   // a beard of gold wire
    fShape(c, "#4a3006", [[-8, -64], [-40, -74, -58, -50, -58, 0], [-58, 30], [-24, 32], [-22, 0, -14, -30, -8, -64]]); fHair(c, 54, 80, [-34, -68, -62, -44, -48, 0, -56, 30], [-8, -46, -18, -20, -30, 10, -24, 30], 1.6, ["#ffe88a", "#c08a20", "#6a440a", "#fff6c0"], 10);
    fShape(c, fFall(c, 46, 0, -50, 0, "#fffbd0", "#e8b030", "#6a440a"), [[42, -70], [10, -80, -28, -82, -50, -66], [-60, -104], [-44, -92], [-38, -120], [-20, -98], [-6, -128], [8, -98], [28, -120], [30, -92], [50, -104]]); for (const [x, y] of [[36, -78], [14, -84], [-12, -86], [-36, -80]]) wEll(c, "#c02838", x, y, 3.2, 4);
    c.lineWidth = 5; for (let i = 0; i < 11; i++) { c.strokeStyle = i % 2 ? "#fff0a0" : "#b88420"; c.beginPath(); c.ellipse(-52 + i * 11, 40 + Math.sin(i / 10 * 3.14) * 24, 7.4, 4.6, i % 2 ? 0.5 : -0.2, 0, 7); c.stroke(); }   // the chain of the ledger
    for (const [x, y, a] of [[20, -46, 2], [-14, -30, 1], [30, -80, 2.4]]) { const r = wRng(x + 90); let q = x, z = y; for (let i = 0; i < 5; i++) { const n = q + Math.cos(a + i) * 6, m = z + 5; fLine(c, "#5a3a06", 1.4, [q, z, n, m]); q = n; z = m; } }
  },
  // Filippo Argenti under the headsman's hood: k = 0 brown, and nobody knows him; 1 deep crimson, and he has said who he is
  unknown(c, k = 0) {
    const Q = [["#8a6250", "#4c3228", "#120a09", "#1a0d0a", "#c89880"], ["#b02438", "#5e0c1a", "#14040a", "#1e0408", "#ff7080"]][k], W0 = [["#9c5c4c", "#58302a", "#180b0a"], ["#8c1426", "#420812", "#100206"]][k], r = wRng(62 + k);
    fBust(c, ["#4a2e26", "#5a0e1c"][k], Q[4]); fFolds(c, 61 + k, 12, -80, 78, 40, 116, Q[3], 3.4);
    fShape(c, fFall(c, 46, 0, -56, 10, ...Q.slice(0, 3)), [[36, 32], [40, -6, 44, -34, 46, -50], [44, -72, 30, -92, 12, -112], [0, -128, -12, -142, -26, -164], [-30, -136, -42, -108, -54, -84], [-68, -50, -62, 0, -58, 36], [-10, 50, 20, 46, 36, 32]]);   // the tall point of the hood
    fLine(c, Q[4], 1.7, [45, -54, 42, -74, 28, -94, 11, -113, -8, -136, -25, -162]); for (const L of [[-22, -150, -26, -110, -34, -60, -36, 26], [-14, -132, -4, -100, 2, -76, 4, -66], [-44, -84, -50, -40, -46, 24], [12, -34, 6, -6, 10, 34]]) { fLine(c, Q[3], 2.6, L); fLine(c, Q[0], 0.9, L.map((v, i) => i % 2 ? v : v + 2.4)); }
    fSpot(c, 30, -52, 26, "#000000", 0.6); fShape(c, "#050203", [[2, -58], [22, -65, 47, -61], [47, -53, 46, -50], [24, -50, 2, -53]]); fShape(c, "#050203", [[31, -52], [30, -20, 31, 8], [34, 10, 36, 6], [36, -24, 37, -52]]);   // the slit, for the eyes and for the breath
    fSpot(c, 35, -56, 15, ["#ff8a30", "#ff2030"][k], 0.8); wEll(c, ["#ffd090", "#ff9080"][k], 35, -56.4, 3.6, 1.5); wEll(c, "#fff", 36, -56.6, 1.1, 0.8);
    if (k) { for (const L of [[10, -84, 18, -72, 16, -60], [-20, -30, -8, -20, -6, -4], [-34, -70, -26, -58, -30, -46]]) { fLine(c, "#14020a", 3, L); fLine(c, "#ff8090", 0.8, L.map((v, i) => i % 2 ? v + 1.6 : v)); } } else for (let i = 0; i < 9; i++) { const y = -18 + i * 5; fLine(c, Q[3], 1.3, [23, y, 29, y + (r() - 0.5) * 3]); fLine(c, Q[3], 1.3, [38, y, 42, y + (r() - 0.5) * 3]); }   // torn · stitched
    fShape(c, fFall(c, 64, 0, -70, 20, ...W0), [[-78, 62], [-70, 24, -44, 12], [-10, 26, 24, 24, 42, 14], [62, 28, 74, 50, 76, 70], [40, 62, 30, 84, 10, 76], [-20, 92, -44, 70, -78, 62]]); for (const d of [0, 11, 22]) { fLine(c, W0[2], 2.4, [-62, 34 + d, -8, 44 + d * 1.1, 56, 32 + d]); fLine(c, Q[4], 0.9, [-58, 32 + d, -8, 41.6 + d * 1.1, 54, 30 + d]); }   // the shawl
    if (k) {   // the cleaver
      fShape(c, fFall(c, 84, 0, 48, 0, "#d8c8d0", "#7a6672", "#342630"), [[54, 120], [52, -116], [60, -140], [88, -122], [86, 120]]); fLine(c, "#fff0f4", 1.6, [87, -120, 85, 118]); fLine(c, "#2c1e28", 2.4, [62, -112, 63, 118]); wEll(c, "#140a10", 66, -118, 4, 4);
      fShape(c, "#9a1024", [[86, -120], [70, -112, 72, -92], [66, -70, 76, -60], [70, -34, 82, -24], [86, -10, 86, 6]]); for (const [x, y, q] of [[70, -14, 3], [76, 18, 4], [67, 44, 2.4]]) wEll(c, "#9a1024", x, y, q, q * 1.3);
    } else {   // the wrapped blade
      fShape(c, fFall(c, 78, 0, 46, 0, "#fff0dc", "#a8937e", "#4a382e"), [[52, 120], [50, -124], [66, -148], [80, -124], [82, 120]]); for (let i = 0; i < 14; i++) { fLine(c, "#3a2820", 2.4, [50, -106 + i * 18, 81, -120 + i * 18]); fLine(c, "#fff8ea", 0.9, [51, -103.6 + i * 18, 80, -117 + i * 18]); } for (const y of [-64, 10]) fLine(c, "#7c2418", 4, [58, y, 70, y + 8]);
    }
  },
  crimson(c) { FACE.unknown(c, 1); },
  argenti(c) {   // the face under it, and the hair let loose
    fBust(c, "#7a0e1c", "#ff5060"); fFolds(c, 71, 13, -82, 80, 38, 116, "#38060c", 3.6);
    const D = ["#6a3a42", "#2e141b", "#12070b", "#4a222b"]; fHair(c, 74, 46, [-10, -96, -60, -104, -84, -60, -122, -46], [-20, -40, -50, -20, -70, 10, -104, 24], 2.6, D, 18);
    fHead(c, { skin: ["#5a3830", "#c49a84", "#fff0e0"], age: 0.15, nose: 1.25, hump: 0.8, brow: 1.2, chin: 3.4, lip: 0.4, eye: "#c81828", mood: 0.8 });
    fLine(c, "#7a1420", 1.8, [20, -70, 28, -50, 22, -28]);   // the scar of the last night
    fShape(c, "#1c0b11", [[34, -78], [22, -108, -20, -112, -44, -90], [-70, -60, -58, -10, -66, 34], [-40, 28, -26, 0, -20, -30], [-14, -58, 6, -78, 34, -78]]);
    fHair(c, 72, 90, [30, -80, 0, -116, -60, -84, -92, 30], [16, -76, -10, -78, -26, -30, -34, 26], 2.1, D, 16); fHair(c, 73, 12, [32, -80, 44, -74, 46, -62, 42, -46], [22, -84, 36, -80, 38, -66, 28, -52], 1.8, D, 6);
    for (const [x, y, x1, y1] of [[-6, -104, -26, -136], [10, -102, 4, -130], [-30, -98, -62, -122], [-50, -80, -96, -92]]) { fShape(c, D[2], [[x - 9, y + 4], [(x + x1) / 2 - 4, (y + y1) / 2 - 2, x1, y1], [(x + x1) / 2 + 8, (y + y1) / 2 + 4, x + 9, y + 5]]); fLine(c, D[0], 1, [x - 3, y + 2, (x + x1) / 2, (y + y1) / 2, x1, y1]); }
    fShape(c, fFall(c, 50, 20, -50, 30, "#c83048", "#6c1020", "#1e0408"), [[-36, 20], [-6, 36, 20, 30, 34, 12], [44, 24, 40, 40, 26, 48], [-6, 56, -32, 48, -46, 38]]); fLine(c, "#2c060c", 1.8, [-40, 30, -4, 46, 36, 24]); fLine(c, "#ff8090", 0.9, [-38, 24, -4, 40, 35, 18]);   // his red shawl
  },
  fury(c, k = 0, rear = 0) {
    const S = [["#3a2244", "#a07aa4", "#ffe8fc"], ["#3a3420", "#a89a6c", "#fff8d8"], ["#4a2030", "#b8707c", "#ffe0dc"]][k], sn = [["#2c5a3c", "#7ac088"], ["#6a5a1c", "#e0c860"], ["#6a1c2c", "#e0606c"]][k], r = wRng(80 + k * 9);
    if (!rear) fShape(c, fFall(c, 0, -60, -120, 0, ["#7a4a84", "#8a7a4c", "#8a3444"][k], "#0c0610"), [[-26, 40], [-60, -10, -84, -70, -150, -110], [-140, -60, -146, -20, -166, 20], [-130, 22, -108, 50, -104, 90], [-70, 70, -40, 70, -10, 90]]); if (!rear) for (const [x, y] of [[-150, -110], [-164, 18], [-104, 88]]) fLine(c, S[2], 2.6, [-30, 34, (x - 30) / 2 - 8, (y + 34) / 2 - 16, x, y]);   // a wing
    if (!rear) fBust(c, ["#3c2450", "#4a4020", "#4a1420"][k], S[1], 64);
    fHead(c, { skin: S, age: 0.35, nose: 1.1, hump: 0.3, lip: 0.8, chin: 0.6, brow: 1.2, eye: ["#ffe040", "#ff5030", "#ffffff"][k], white: ["#fff8c0", "#ffd8a0", "#ffe0e0"][k], mood: -0.9, ear: 0 }); fSpot(c, 33, -56, 12, ["#ffe040", "#ff5030", "#ffb0b0"][k], 0.55);
    if (!rear) fCollar(c, ["#3c2450", "#4a4020", "#4a1420"][k], S[1], 18); if (!rear) fFolds(c, 88 + k, 9, -70, 60, 40, 116, "#0c0610", 3);
    fLine(c, "#7a1020", 1.3, [35, -52, 34, -40, 31, -30]); fShape(c, "#0c0608", [[28, -86], [10, -104, -20, -104, -42, -86], [-56, -60, -46, -20, -34, -8], [-20, -20, -14, -60, 4, -74], [14, -80, 22, -82, 28, -86]]);
    for (let i = 0; i < 15; i++) { const u = i / 14, a = -0.5 - u * 2.9, x = -8 + Math.cos(a) * 32, y = -62 + Math.sin(a) * 32, l = 44 + r() * 34, w = 5 - u * 1.2, b = a + (r() - 0.5) * 1.2, x1 = x + Math.cos(a) * l * 0.4 + 10 * Math.sin(i * 2), y1 = y + Math.sin(a) * l * 0.4, x2 = x + Math.cos(b) * l, y2 = y + Math.sin(b) * l; fLine(c, "#0a0608", w + 2.4, [x, y, x1, y1, x2, y2]); fLine(c, sn[0], w, [x, y, x1, y1, x2, y2]); fLine(c, sn[1], w * 0.4, [x, y - 1, x1, y1 - 1, x2, y2 - 1]); wEll(c, sn[1], x2, y2, 5, 3.6, b); wEll(c, "#fff", x2 + Math.cos(b) * 2, y2 + Math.sin(b) * 2 - 1, 1, 1); fLine(c, "#ff4050", 0.9, [x2 + Math.cos(b) * 4, y2 + Math.sin(b) * 4, x2 + Math.cos(b) * 11, y2 + Math.sin(b) * 11]); }
  },
  sisters(c) { fRear(c, 40, -14, () => FACE.fury(c, 2, 1)); fSpot(c, 4, -40, 62, "#000000", 0.45); FACE.fury(c, 1); },
  cerberus(c, ph = 1) {   // three heads on one neck
    const F = ph === 1 ? ["#1c2418", "#66704c", "#c8d08c", "#3a4430", "#eef6b8"] : ["#2a1a16", "#8a7864", "#e8dcc0", "#4a3a30", "#fffbe8"];
    fShape(c, fFall(c, 40, 0, -100, 40, F[1], F[0], "#050403"), [[4, -40], [-50, -84, -110, -40, -130, 120], [70, 120], [54, 70, 34, 30, 26, 0]]); fHair(c, 141, 150, [-40, -60, -90, -30, -90, 50, -120, 116], [16, -20, 10, 30, 30, 70, 50, 116], 1.9, F, 26);
    for (const [x, y, a, k, d] of [[-26, -46, -0.42, 0.84, 0.5], [0, 44, 0.34, 0.86, 0.4], [2, -4, 0, 1, 0]]) { c.save(); c.translate(x * 0.86 + 4, y * 0.86 + 20); c.rotate(a); c.scale(k * 0.86, k * 0.86); fHound(c, F, ph, d); c.restore(); }
    c.lineWidth = 5; for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? "#e0d8c4" : "#5c5648"; c.beginPath(); c.ellipse(-66 + i * 13, 62 + Math.sin(i / 7 * 3.14) * 24, 9, 5.4, i % 2 ? 0.7 : 0, 0, 7); c.stroke(); }
  },
  plutus(c) {   // from the front: a bloated dark thing under a crown
    fShape(c, fFall(c, 100, 0, -100, 40, "#6a5a68", "#2c2230", "#0a070c"), [[-40, 10], [-84, 18, -122, 50, -130, 120], [130, 120], [122, 50, 84, 18, 40, 10]]); fFolds(c, 151, 13, -106, 106, 46, 120, "#0c080e", 4);
    for (const m of [-1, 1]) { c.save(); c.scale(m, 1); fShape(c, fFall(c, 80, -10, 10, 60, m > 0 ? "#5a4a58" : "#2a202c", "#120c14"), [[6, 96], [20, 40, 30, 20, 52, -14], [74, -2, 92, 16, 96, 34], [60, 50, 40, 80, 30, 120], [6, 120]]); fLine(c, m > 0 ? "#ffe08a" : "#b8882c", 4.4, [8, 98, 22, 42, 32, 22, 53, -14]); fLine(c, "#7a5410", 1.4, [11, 98, 26, 44, 36, 24, 56, -11]); c.restore(); }
    fShape(c, fFall(c, 56, -20, -56, -20, "#8a7468", "#3a2e34", "#0c080c"), [[-20, 36], [-62, 30, -62, -10, -50, -34], [-46, -80, -30, -96, 0, -96], [30, -96, 46, -80, 50, -34], [62, -10, 62, 30, 20, 36], [0, 44, -20, 36]]);
    fSpot(c, 0, -62, 40, "#000000", 0.5, 0.5); fSpot(c, 34, -8, 22, "#ffd8a0", 0.32); fSpot(c, 0, 26, 40, "#000000", 0.55, 0.5); for (const m of [-1, 1]) { fLine(c, "#120a0c", 2, [m * 12, -22, m * 34, -18, m * 40, 12]); fLine(c, "#120a0c", 1.6, [m * 50, -20, m * 44, 4, m * 52, 20]); fSpot(c, m * 21, -52, 19, "#ffc040", 0.85); wEll(c, "#fff2b0", m * 21, -52, 9, 4, m * 0.2); wEll(c, "#2a1404", m * 21, -52, 2.2, 3.8); fLine(c, "#0a0608", 5, [m * 6, -58, m * 20, -66, m * 38, -62]); }
    fShape(c, fFall(c, 14, -20, -12, -20, "#a08474", "#2a2026"), [[-7, -46], [-16, -24, -14, -16, 0, -15], [14, -16, 16, -24, 7, -46]]); wEll(c, "#050203", -6, -18.4, 3, 1.7); wEll(c, "#050203", 6, -18.4, 3, 1.7);
    fShape(c, "#0a0405", [[-34, 2], [0, -8, 34, 2], [28, 22, -28, 22, -34, 2]]); for (let i = 0; i < 9; i++) { const x = -26 + i * 6.5; wEll(c, i % 2 ? "#ffe08a" : "#d09a28", x, 1.4 + Math.abs(i - 4) * 0.5, 3.4, 4.6); wEll(c, i % 2 ? "#d09a28" : "#ffe08a", x + 2, 13.6 - Math.abs(i - 4) * 0.7, 3.2, 4.2); }   // his teeth are coins
    fShape(c, fFall(c, 50, 0, -50, 0, "#fff4b8", "#e0a830", "#5a3a08"), [[-48, -70], [-58, -116], [-36, -96], [-28, -132], [-12, -100], [0, -144], [12, -100], [28, -132], [36, -96], [58, -116], [48, -70], [0, -90, -48, -70]]); wEll(c, "#c02838", 0, -92, 5, 6.4); for (const x of [-30, 30]) wEll(c, "#2a6a9a", x, -86, 3.6, 4.6);
  },
  minotaur(c) {
    const F = ["#c88a5c", "#6a3820", "#2a120a", "#e8b084"]; fShape(c, fFall(c, 60, 0, -90, 20, "#b87048", "#5a2c18", "#0a0504"), [[-6, -84], [-50, -96, -96, -50, -110, 120], [70, 120], [50, 70, 30, 40, 24, 12]]);
    fHair(c, 91, 170, [-60, -76, -84, -30, -76, 40, -104, 116], [10, -10, 14, 30, 30, 60, 48, 116], 1.8, F, 22);
    fShape(c, fFall(c, 74, -20, -10, -40, "#ffd0a0", "#a05c38", "#3a1a0e"), [[-14, -82], [14, -92, 40, -78, 50, -56], [60, -42, 74, -34, 80, -20], [84, -6, 78, 6, 66, 9], [52, 14, 40, 14, 28, 22], [6, 26, -14, 6, -22, -20], [-28, -50, -26, -74, -14, -82]]);
    fSpot(c, 8, -6, 26, "#000000", 0.55); fSpot(c, 28, -52, 15, "#000000", 0.6); fSpot(c, 58, -26, 16, "#fff0d0", 0.45); fSpot(c, 36, -20, 18, "#000000", 0.3); fSpot(c, 30, -74, 14, "#fff0d0", 0.4);
    wEll(c, "#0a0403", 72, -17, 5, 3.6, 0.7); fLine(c, "#1a0a06", 2, [78, 1, 62, 1, 46, 6]); fLine(c, "#1a0a06", 1.4, [56, -36, 48, -24, 50, -8]); c.strokeStyle = "#f0c060"; c.lineWidth = 3.6; c.beginPath(); c.arc(75, 1, 9, -0.6, 3.4); c.stroke();
    fSpot(c, 30, -54, 13, "#ff5a20", 0.8); wEll(c, "#ffd060", 31, -54, 4, 2.8, 0.3); wEll(c, "#1a0402", 32.4, -54, 1.6, 2.2); fLine(c, "#1a0a06", 3.4, [18, -62, 32, -66, 44, -56]);
    fShape(c, fFall(c, 0, -80, -44, -60, "#a05c38", "#2a120a"), [[-14, -66], [-34, -84, -56, -76, -62, -56], [-44, -48, -26, -50, -12, -56]]);
    for (const [ox, oy, d] of [[-14, 4, 1], [0, 0, 0]]) { fShape(c, d ? fFall(c, 40, -140, -20, -80, "#8a7050", "#2a1c10") : fFall(c, 60, -150, -20, -80, "#fff6dc", "#c0a070", "#4a3420"), [[-12 + ox, -78 + oy], [-34 + ox, -112 + oy, -2 + ox, -138 + oy, 52 + ox, -146 + oy], [22 + ox, -126 + oy, 14 + ox, -108 + oy, 16 + ox, -84 + oy]]); if (!d) for (let i = 0; i < 6; i++) fLine(c, "#5a4028", 1.1, [-10 + i * 3 - 5, -88 - i * 7, 4 + i * 4, -86 - i * 8]); }
    fHair(c, 92, 60, [-22, -84, -10, -100, 10, -96, 22, -70], [6, -90, 24, -98, 34, -84, 40, -66], 1.7, F, 9);
  },
  nessus(c) {
    fBust(c, "#4a2c1c", "#c88a5c"); fHair(c, 95, 60, [-70, 30, -80, 60, -70, 80, -90, 116], [40, 30, 50, 60, 50, 80, 70, 116], 2.2, ["#2a160c", "#8a5434", "#c88a5c"], 14);
    const B = F_SKIN.bone; fShape(c, fFall(c, 30, 0, -30, 0, B[1], "#1a1008"), [[-20, -10], [-20, 40], [12, 44], [10, 10]]); for (let i = 0; i < 5; i++) fShape(c, fFall(c, 14, 0, -20, 0, B[2], B[0]), [[-20, 2 + i * 9], [-4, -3 + i * 9, 13, 4 + i * 9], [13, 9 + i * 9], [-4, 4 + i * 9, -20, 9 + i * 9]]);
    fShape(c, fFall(c, 48, -30, -44, -40, B[2], B[1], B[0]), [[-6, -98], [18, -100, 36, -88, 39, -64], [41, -58, 38, -54], [35, -48, 38, -42], [45, -34, 45, -26], [44, -20], [14, -18], [6, -26, -6, -24], [-52, -26, -54, -94, -6, -98]]);   // the skull
    fShape(c, fFall(c, 46, 0, 0, 0, B[2], B[1], B[0]), [[44, -15], [46, -2, 42, 7, 34, 8], [18, 8, 2, 0, -8, -26], [2, -30], [10, -14, 24, -12, 44, -15]]);
    fSpot(c, 6, -60, 24, "#000000", 0.35); fShape(c, "#070302", [[36, -58], [30, -68, 14, -66, 14, -54], [16, -42, 30, -42, 35, -50]]); fShape(c, "#070302", [[40, -45], [32, -42, 34, -33], [42, -35]]); fSpot(c, 26, -54, 12, "#ff4a20", 0.9); wEll(c, "#ffe090", 27, -54, 2.6, 2.6);
    for (let i = 0; i < 9; i++) { fLine(c, "#1a1008", 1.4, [44.5 - i * 3.5, -27, 44 - i * 3.5, -15]); } fLine(c, "#1a1008", 1.8, [46, -20.4, 30, -19, 14, -20]); fLine(c, "#5a4c38", 1.2, [20, -88, 26, -78, 20, -68]);
    fShape(c, "#0c0604", [[22, -92], [0, -110, -40, -108, -54, -70], [-70, -30, -56, 20, -80, 64], [-40, 60, -24, 10, -22, -30], [-20, -60, -4, -78, 22, -92]]); fHair(c, 96, 110, [16, -94, -20, -116, -66, -80, -84, 66], [4, -86, -16, -76, -24, -40, -28, 52], 1.4, ["#2a1a12", "#7a5a44", "#120a06", "#4a3426"], 14);
    c.lineCap = "round"; for (const [w, col] of [[9, "#140805"], [6, "#7a3a24"], [2, "#e09060"]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(58, -140); c.bezierCurveTo(92, -90, 92, 20, 62, 84); c.stroke(); } c.lineCap = "butt";
    for (let i = 0; i < 9; i++) { const u = i / 8, y = -128 + u * 200, x = 60 + Math.sin(u * 3.14) * 25; fShape(c, "#c06a44", [[x, y - 3], [x + (i % 2 ? 15 : -12), y - 9], [x, y + 3]]); } fLine(c, "#fff0d8", 1.1, [58, -140, 62, 84]);
  },
  geryon(c) {   // the honest face of a kind old man, and what hangs above it
    c.lineCap = "round"; for (let i = 0; i < 11; i++) { const u = i / 10, a = 2.5 + u * 3.05, x = -36 + Math.cos(a) * 94, y = -46 + Math.sin(a) * 92, w = 21 - u * 8; wEll(c, "#0c0506", x, y, w + 3, w * 0.72 + 3, a + 1.57); wEll(c, fFall(c, x + 10, y - 10, x - 10, y + 10, "#ff9aa0", "#a02c40", "#3a0c18"), x, y, w, w * 0.72, a + 1.57); fLine(c, "#5a1420", 1.6, [x - w * 0.6, y, x, y + 4, x + w * 0.6, y]); }
    fShape(c, fFall(c, 70, -110, 40, -60, "#fff0e0", "#c05060"), [[30, -122], [58, -128, 76, -112, 72, -78], [64, -98, 52, -104, 34, -104]]); fSpot(c, 72, -70, 10, "#b8ff60", 0.9); wEll(c, "#e8ffb0", 72, -70, 2.2, 3.4); c.lineCap = "butt";
    fBust(c, "#7a3a40", "#ffc0a0"); fHead(c, { skin: F_SKIN.warm, age: 0.75, nose: 0.9, hump: 0, brow: 0.6, chin: 0, eye: "#4a7a5a", mood: 1.1 }); fLine(c, "#7a4a34", 1.3, [30, -48, 24, -46, 19, -51]);
    fShape(c, "#2a1c14", [[20, -92], [-4, -108, -44, -104, -54, -66], [-66, -20, -58, 20, -74, 60], [-34, 56, -22, 10, -18, -30], [-14, -62, 0, -80, 20, -92]]); fHair(c, 101, 120, [14, -94, -20, -114, -64, -80, -78, 62], [0, -86, -14, -74, -22, -40, -24, 48], 1.4, ["#5a4434", "#a88c70", "#2a1c14", "#d8c0a0"], 13);
    fShape(c, "#3a2a1e", [[2, -30], [14, -14, 26, -14, 34, -14], [44, -14], [54, 6, 48, 34, 34, 56], [12, 50, 0, 20, 2, -30]]); fHair(c, 102, 110, [2, -30, 0, -4, 14, 24, 24, 52], [43, -14, 56, 0, 42, 24, 40, 60], 1.3, ["#5a4434", "#c0a488", "#2a1c14", "#e8d4b8"], 11); fHair(c, 103, 24, [46, -30, 42, -26, 34, -20, 24, -12], [47, -28, 48, -20, 42, -14, 34, -6], 1.3, ["#e8d4b8", "#8a7058"], 4);
  },
  malacoda(c) {
    fShape(c, fFall(c, -40, -80, -130, 20, "#8a1c24", "#0c0406"), [[-24, 30], [-60, -30, -110, -60, -170, -60], [-150, -20, -160, 20, -150, 60], [-110, 50, -80, 60, -60, 100]]); for (const [x, y] of [[-168, -58], [-154, 14], [-96, 56]]) fLine(c, "#e0605a", 2.2, [-28, 26, (x - 28) / 2, (y + 26) / 2 - 18, x, y]);
    fBust(c, "#5a1016", "#ff8a6a", 60); const S = F_SKIN.red;
    fHead(c, { skin: S, age: 0.6, nose: 1.8, hump: 1.7, brow: 3, chin: 9, eye: "#1a0402", white: "#ffe060", mood: 1.2, ear: 0 }); fSpot(c, 33, -56, 11, "#ffd040", 0.5);
    fShape(c, "#120203", [[46, -24], [34, -23, 24, -28, 15, -38], [16, -22, 26, -12, 44, -16]]); for (let i = 0; i < 9; i++) { const u = i / 8, x = 45 - u * 27, y0 = -23.6 - u * u * 11, y1 = -16.6 + u * 1 - u * u * 12; fShape(c, "#fff4d8", [[x, y0], [x - 3.2, y0 - 1], [x - 1.8, y0 + 4.4]]); fShape(c, "#fff4d8", [[x - 1.4, y1], [x - 4.4, y1 - 1.4], [x - 2.6, y1 - 4]]); }   // he smiles
    fShape(c, fFall(c, 0, -50, -70, -80, S[2], S[1], S[0]), [[2, -36], [-20, -40, -50, -66, -76, -96], [-60, -66, -44, -48, -14, -60]]); fLine(c, "#3a060a", 2, [-6, -44, -34, -56, -62, -84]);
    for (const [ox, d] of [[12, 1], [0, 0]]) { fShape(c, d ? "#3a2018" : fFall(c, 20, -120, -40, -90, "#fff0d0", "#9a7854", "#3a2418"), [[8 + ox, -90], [16 + ox, -122, -20 + ox, -150, -74 + ox, -146], [-34 + ox, -134, -22 + ox, -112, -18 + ox, -88]]); if (!d) for (let i = 0; i < 6; i++) fLine(c, "#4a2c1c", 1.2, [-16 - i * 4, -96 - i * 7, 8 - i * 7, -98 - i * 8]); }
    fHair(c, 111, 26, [28, 0, 36, 10, 42, 18, 50, 36], [48, 0, 52, 8, 52, 18, 54, 40], 1.3, ["#1a0406", "#6a141a"], 4); fHair(c, 112, 40, [-14, -90, -40, -94, -60, -70, -66, -34], [-8, -70, -24, -70, -34, -50, -40, -20], 1.6, ["#1a0406", "#5a1016"], 8);
    c.lineCap = "round"; for (const [w, col] of [[10, "#0c0403"], [7, "#c8b490"], [2.4, "#fffbe8"]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(66, 112); c.lineTo(70, -70); c.bezierCurveTo(70, -112, 112, -108, 104, -72); c.stroke(); } c.lineCap = "butt";
  },
  antaeus(c) {
    const S = F_SKIN.ice; fBust(c, "#1c3a5c", "#a8d8f8", 92, 38); fHair(c, 121, 34, [-88, 60, -70, 70, -50, 90, -60, 118], [80, 50, 70, 70, 50, 90, 60, 118], 2.4, ["#122a44", "#8cc4ec"], 16);
    fHead(c, { skin: S, age: 0.9, nose: 1.45, hump: 0.5, brow: 5, fore: -4, chin: 4, eye: "#e8faff", white: "#0c2038", mood: -0.7 }); fSpot(c, 34, -56, 10, "#a8f0ff", 0.7);
    fShape(c, "#28486c", [[2, -30], [16, -18, 30, -20, 40, -14], [54, 0, 58, 40, 36, 84], [8, 70, -8, 30, 2, -30]]); fHair(c, 122, 130, [2, -30, -8, 0, 10, 40, 14, 76], [42, -14, 62, 4, 50, 44, 40, 92], 1.7, ["#e8f8ff", "#7ab0d8", "#28486c", "#bfe4fa"], 15);
    fShape(c, "#1c3450", [[30, -80], [10, -108, -40, -108, -54, -70], [-70, -20, -62, 30, -84, 80], [-34, 70, -22, 10, -18, -30], [-12, -64, 6, -76, 30, -80]]); fHair(c, 123, 120, [24, -84, -14, -114, -66, -80, -92, 82], [6, -80, -14, -70, -22, -40, -26, 60], 1.7, ["#e8f8ff", "#6a9cc4", "#1c3450", "#a8d4f0"], 16);
    const r = wRng(124); c.save(); fPath(c, { nose: 1.45, brow: 5, chin: 4 }); c.clip(); for (const [x0, y0, a0] of [[18, -40, 1.2], [10, -58, 2.6], [28, -74, 0.4], [12, -46, 0.3]]) { let x = x0, y = y0, a = a0; for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 1.5; const u = x + Math.cos(a) * 7, v = y + Math.sin(a) * 7; fLine(c, "#0c2038", 1.7, [x, y, u, v]); x = u; y = v; } } c.restore();
    c.lineWidth = 8; for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? "#e8f8ff" : "#4a7498"; c.beginPath(); c.ellipse(-86 + i * 21, 66 + Math.sin(i / 8 * 3.14) * 20, 13, 7.4, i % 2 ? 0.7 : 0, 0, 7); c.stroke(); }
  },
  lucifer(c) {   // three faces
    const r = wRng(131); for (let i = 0; i < 54; i++) { const u = i / 53, a = 2.0 + u * 2.7, l = 110 + r() * 56; const x = -34 + Math.cos(a) * 24, y = -20 + Math.sin(a) * 22; leaf(c, ["#fff4d0", "#c8a860", "#5a4420", "#f0dca0"][(r() * 4) | 0], x, y, a + (r() - 0.5) * 0.12, l, 0.07); }
    fBust(c, "#8a7a58", "#fffbe8", 66); c.strokeStyle = "#fff0b0"; c.lineWidth = 4.6; c.beginPath(); c.ellipse(-4, -50, 78, 78, 0, -2.9, 0.1); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.ellipse(-4, -50, 86, 86, 0, -3, 0.2); c.stroke();
    for (const [x, y, S, e] of [[34, -12, ["#0a0c1c", "#28304c", "#7a8cc0"], "#8cd0ff"], [17, -6, ["#3a060a", "#8a1c20", "#ff7a60"], "#ffd060"]]) fRear(c, x, y, () => fHead(c, { skin: S, nose: 1, hump: 0.2, chin: 0.6, brow: 0.8, eye: e, white: "#0a0406", mood: -0.8, ear: 0 }));
    fSpot(c, 4, -40, 60, "#000000", 0.35); fHead(c, { skin: ["#8a6a44", "#f0d0a0", "#fffff4"], nose: 1, hump: 0.2, chin: 0.4, lip: 0.6, eye: "#3a8cff", white: "#ffffff", mood: 0.1, ear: 0 });
    fShape(c, "#8a6420", [[32, -82], [16, -110, -30, -112, -48, -78], [-64, -40, -50, 0, -66, 50], [-34, 52, -20, 10, -16, -30], [-10, -64, 8, -78, 32, -82]]); fHair(c, 132, 140, [28, -86, -6, -118, -60, -86, -72, 54], [12, -80, -8, -72, -18, -34, -24, 44], 1.5, ["#fff4c0", "#e0b050", "#8a6420", "#fffbe8"], 15); fHair(c, 133, 12, [32, -84, 42, -78, 42, -68, 38, -62], [24, -86, 34, -82, 36, -72, 32, -66], 1.3, ["#fff4c0", "#e0b050"], 4);
  },
  // ---------- the souls ----------
  child(c) {   // unbaptised, with a lantern
    fSpot(c, 74, 6, 96, "#ffe8a0", 0.85); c.save(); c.translate(-8, 16); c.scale(0.86, 0.86); fBust(c, "#5a6674", "#f0f6fa", 54, 40);
    fHead(c, { skin: ["#5a4c4c", "#d8bca8", "#fffaf0"], nose: 0.2, hump: -0.6, brow: -2.4, fore: 5, chin: -5, lip: 1.4, eye: "#24485c", white: "#fbf8f0", mood: 0 });
    fShape(c, "#fbf8f0", [[38, -55], [32, -63, 25, -55.4], [31, -50, 38, -55]]); wEll(c, "#24485c", 33.8, -56, 3.1, 4.2); wEll(c, "#050203", 34.4, -56, 1.5, 2.4); wEll(c, "#ffffff", 35.4, -57.8, 0.9, 1); fLine(c, "#1a100c", 1.6, [38.6, -56, 32, -64.4, 24, -56]);
    fShape(c, "#2e221a", [[36, -74], [28, -106, -22, -114, -46, -92], [-64, -62, -54, -24, -40, -12], [-24, -20, -22, -44, -8, -62], [6, -78, 22, -70, 36, -74]]); fCurls(c, 161, 170, (u, v) => { const a = -0.3 - u * 2.9, d = 26 + v * 22; return [-6 + Math.cos(a) * d * 1.02, -62 + Math.sin(a) * d]; }, 5, 1.5, ["#2e221a", "#8a6c50", "#c8a880", "#4c382a"]);
    fCollar(c, "#5a6674", "#f0f6fa", 20); fFolds(c, 162, 9, -60, 56, 40, 116, "#222a34", 3); c.restore();
    c.strokeStyle = "#e8d8a8"; c.lineWidth = 2; c.beginPath(); c.arc(74, -34, 9, Math.PI, 0); c.stroke(); fShape(c, "#c8a860", [[60, -24], [74, -36], [88, -24]]); c.fillStyle = "#fff6c8"; c.fillRect(63, -24, 22, 34); fSpot(c, 74, -4, 16, "#ffffff", 1); c.fillStyle = "#6a5020"; for (const x of [62, 73, 84]) c.fillRect(x, -24, 2, 34); c.fillRect(60, 10, 28, 4);
    c.save(); c.translate(72, 46); c.scale(0.34, 0.34); fHand(c, ["#5a4c4c", "#d8bca8", "#fffaf0"], { curl: 0.7 }); c.restore();
  },
  francesca(c) {   // she speaks, he weeps, and the wind has them both
    const H = ["#3a1810", "#8a4424", "#d8885c", "#f8c090"]; fShape(c, "#2a100c", [[-10, -98], [-70, -120, -140, -96, -190, -120], [-160, -70, -190, -40, -180, 0], [-130, -10, -90, 30, -50, 10], [-10, -40, -4, -70, -10, -98]]);
    fRear(c, 34, -16, () => { fHead(c, { skin: ["#3c2828", "#a87c68", "#ffdcc0"], nose: 1.15, hump: 0.6, chin: 1.8, brow: 0.6, eye: "#2a1a14", mood: -0.9, ear: 0 }); fShape(c, "#120a0a", [[36, -74], [22, -106, -20, -110, -46, -84], [-60, -40, -40, -10, -30, -6], [-20, -40, -6, -62, 14, -74], [26, -78, 30, -76, 36, -74]]); fHair(c, 171, 40, [28, -84, -4, -112, -50, -80, -60, -20], [18, -78, -4, -74, -20, -50, -30, -10], 1.5, ["#1c1210", "#5a4438", "#0c0606"], 8); fLine(c, "#d0f0ff", 1.8, [35, -51, 34, -44, 36, -36]); });
    fSpot(c, 10, -40, 56, "#000000", 0.4); fBust(c, "#5c1020", "#ff7a80", 62); fHead(c, { skin: ["#5a3834", "#dcae98", "#fff8ec"], nose: 0.65, hump: -0.1, lip: 1.5, chin: -1.2, brow: -1.2, eye: "#3a2440", mood: -0.2, ear: 0 }); fShape(c, "#b83848", [[41, -22], [44, -27, 47, -25.4], [46.6, -22.6, 41, -22], [45.6, -21, 45.4, -18], [42, -17, 38, -21.6]]);
    fHair(c, 172, 210, [30, -82, -20, -126, -90, -98, -192, -122], [6, -72, -30, -30, -70, 24, -168, 2], 1.7, H, 22); fHair(c, 173, 24, [33, -80, 20, -92, 4, -90, -14, -80], [30, -72, 16, -74, 4, -66, -8, -50], 1.4, H, 5);
    fCollar(c, "#5c1020", "#ff7a80", 24); fFolds(c, 174, 10, -66, 60, 44, 116, "#24060c", 3); for (let i = 0; i < 9; i++) wEll(c, "#fff4e0", -34 + i * 7.6, 26 + Math.sin(i / 8 * 3.14) * 7, 2.2, 2.2);
  },
  ciacco(c, near) {   // Florence called him the Hog
    fBust(c, "#3a4030", "#b0b08c", 104, 30); c.save(); c.translate(-6, 2); c.scale(1.08, 1);
    fHead(c, { skin: ["#3a3828", "#a89878", "#f4ecc8"], age: 0.6, nose: 0.75, hump: -0.2, lip: 2.2, chin: 1, brow: 1.4, eye: "#3a3a20", mood: 0.3 });
    fShape(c, fFall(c, 50, 0, -40, 20, "#e8dcb4", "#9c8c6c", "#2c2a1e"), [[43, -8], [56, 4, 54, 26, 34, 32], [4, 42, -34, 40, -44, 14], [-40, -4, -20, -14, -8, -12], [10, 0, 30, 4, 43, -8]]); fLine(c, "#3a3828", 1.8, [44, 0, 30, 14, 2, 8]); fLine(c, "#3a3828", 1.8, [48, 16, 26, 28, -12, 20]); fSpot(c, 26, -30, 17, "#ffe8c0", 0.4); fLine(c, "#3a3828", 1.4, [36, -30, 26, -24, 28, -10]);
    fHair(c, 181, 30, [-20, -92, -44, -80, -52, -50, -44, -14], [-14, -66, -26, -60, -30, -40, -28, -10], 1.7, ["#4a4430", "#8a8060", "#2a261a"], 8); c.restore(); if (near) return;   // the rain he lies in belongs to the picture only
    const r = wRng(182); for (let i = 0; i < 16; i++) { const x = -50 + r() * 100, y = -94 + r() * 130; wEll(c, "#1c1c12", x, y, 2 + r() * 5, 1.4 + r() * 3, r() * 3); } for (let i = 0; i < 70; i++) { const x = -120 + r() * 240, y = -150 + r() * 250, l = 10 + r() * 22; fLine(c, r() < 0.4 ? "#e8f4d8" : "#7a8a6c", 0.8 + r() * 0.7, [x, y, x - l * 0.3, y + l]); }
  },
  misers(c) {   // the one who kept and the one who threw away, back to back
    c.save(); c.translate(6, 8); c.scale(0.86, 0.86); c.save(); c.translate(-50, 0); c.scale(-1, 1); fBust(c, "#4a2c14", "#d89a4a", 60); fHead(c, { skin: ["#4a2c18", "#b08054", "#f8d8a0"], age: 0.4, nose: 1, hump: 0.2, chin: 0, eye: "#2a1a10", mood: 1 }); fHair(c, 191, 70, [30, -86, -4, -116, -56, -90, -60, -30], [16, -76, -8, -80, -26, -60, -34, -16], 1.5, ["#6a3c1c", "#c88448", "#3a1e0c"], 14); fSpot(c, 0, -40, 80, "#000000", 0.55); c.restore();
    fBust(c, "#3c3428", "#d8c08c"); fHead(c, { skin: ["#4a3a28", "#bc9c74", "#fff0cc"], age: 0.95, nose: 1.3, hump: 0.9, brow: 1.6, chin: 2.4, lip: -1.4, eye: "#2a2010", mood: -0.9 });
    fShape(c, "#2c241a", [[34, -72], [16, -80, -18, -82, -48, -74], [-60, -46, -48, -20, -36, -12], [-24, -30, -22, -46, -10, -58], [8, -70, 22, -68, 34, -72]]); fHair(c, 192, 80, [32, -74, 0, -86, -40, -78, -52, -18], [20, -66, -4, -64, -22, -50, -32, -12], 1.3, ["#4a3c2c", "#a89474", "#201810", "#d8c8a4"], 6); fCollar(c, "#3c3428", "#d8c08c", 22); fFolds(c, 193, 10, -70, 64, 44, 116, "#16120c", 3);
    c.save(); c.translate(74, 40); c.rotate(0.24); c.scale(0.52, 0.52); fHand(c, ["#4a3a28", "#bc9c74", "#fff0cc"], { curl: 0.95 }); c.restore(); for (const [x, y] of [[66, -2], [78, -6], [88, 2]]) { wEll(c, "#7a500c", x, y + 1.4, 7, 3.4, 0.2); wEll(c, "#ffe08a", x, y, 7, 3.4, 0.2); } c.restore();
  },
  sullen(c) {   // only the face is above the mud
    fShape(c, fFall(c, 0, 0, 0, 90, "#7a5a40", "#2c1c14", "#0a0504"), [[-190, 10], [-60, 0, 60, 0, 340, 14], [340, 120], [-190, 120]]);
    c.save(); c.translate(6, 22); c.rotate(-0.72); fHead(c, { skin: ["#2c3028", "#8c8c74", "#e8e8cc"], age: 0.7, nose: 1, hump: 0.2, chin: 1, eye: 0, mood: -1 }); fShape(c, "#6a6a54", [[38, -55], [32, -61, 25, -55.6], [32, -51, 38, -55]]); fLine(c, "#100c08", 1.8, [38, -55, 32, -51.4, 25, -55.4]); fLine(c, "#100c08", 2, [40, -63, 33, -66, 22, -62]); fHair(c, 201, 90, [28, -86, -8, -116, -60, -80, -84, -20], [8, -74, -16, -72, -30, -40, -50, 0], 1.7, ["#14120c", "#4a4634", "#0a0806"], 12); c.restore();
    fShape(c, fFall(c, 0, 10, 0, 90, "#8a6a4c", "#34221a", "#0a0504"), [[-190, 30], [-90, 18, -60, 4, -30, 16], [0, 30, 20, 34, 40, 22], [70, 8, 120, 20, 340, 26], [340, 120], [-190, 120]]);
    for (const [x, y, w] of [[2, 32, 70], [6, 46, 104], [0, 66, 140]]) { c.strokeStyle = "#b08a64"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, w, w * 0.14, 0, 0.1, 3); c.stroke(); } const r = wRng(202); for (let i = 0; i < 13; i++) { const x = 34 + r() * 74, y = 22 + r() * 46, q = 3 + r() * 7; wEll(c, "#4a3426", x, y, q, q * 0.8); c.strokeStyle = "#e8c8a0"; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, q, 3.4, 5.8); c.stroke(); wEll(c, "#fff0d8", x + q * 0.3, y - q * 0.4, q * 0.2, q * 0.16); }
  },
  farinata(c) {   // upright from the waist, as if he held Hell in great scorn; beside him one who only wants to know
    for (let i = 0; i < 16; i++) { const r = wRng(210 + i), x = -110 + i * 15, h = 60 + r() * 90; fShape(c, fFall(c, 0, 40, 0, 40 - h, "#ff9a30", "#c8401c", "#5a1008"), [[x - 13, 60], [x - 16, 20, x + 8, 30 - h * 0.5, x - 4 + r() * 12, 40 - h], [x + 10, 30 - h * 0.4, x + 18, 20, x + 13, 60]]); }
    c.save(); c.translate(76, 66); c.scale(0.62, 0.62); fHead(c, { skin: ["#4a2418", "#b87c58", "#ffd8a8"], age: 1, nose: 1.2, hump: 0.5, chin: 0, eye: "#3a2418", mood: -1 }); fHair(c, 211, 60, [6, -96, -30, -106, -60, -70, -60, 10], [-8, -80, -26, -70, -34, -30, -34, 10], 1.8, ["#a8a090", "#e8e0d0", "#5a5248"], 9); c.restore();
    fBust(c, "#4a1210", "#ff9a5a", 84, 40); fHead(c, { skin: ["#4a2418", "#c08a60", "#ffe4b4"], age: 0.7, nose: 1.4, hump: 1, brow: 1.8, fore: -2, chin: 3, eye: "#1a1210", mood: -0.6, ear: 0 });
    fShape(c, fFall(c, 40, -80, -60, -60, "#ff6a50", "#a81c20", "#3a0608"), [[40, -66], [20, -74, 4, -68, -4, -58], [0, -30, -14, -10, -22, 14], [-50, 10, -60, -20, -56, -60], [-54, -112, 10, -128, 36, -92], [44, -84, 44, -72, 40, -66]]); fLine(c, "#5a0c10", 2.4, [40, -66, 16, -78, -10, -70, -22, -40]); fShape(c, "#7a1418", [[-20, -106], [-56, -120, -96, -90, -92, -30], [-80, -10, -66, -30, -58, -56]]); fFolds(c, 212, 6, -86, -60, -100, -30, "#3a0608", 2);
    fCollar(c, "#3a3438", "#d8c8b8", 18); for (let y = 0; y < 6; y++) for (let x = 0; x < 17; x++) { c.strokeStyle = (x + y) % 3 ? "#8a7c78" : "#e8d8c8"; c.lineWidth = 1.3; c.beginPath(); c.arc(-70 + x * 8.6 + (y % 2) * 4.3, 44 + y * 7 - Math.sin(x / 16 * 3.14) * 8, 4, 0, 5); c.stroke(); }   // mail
    fShape(c, fFall(c, 0, 76, 0, 110, "#e8b890", "#5a2c1c", "#1a0806"), [[-190, 84], [190, 84], [190, 130], [-190, 130]]);
  },
  pier(c) {   // a thorn tree that was a man
    const B = ["#1a100c", "#6a4c38", "#d8b48c"], r = wRng(221); fShape(c, fFall(c, 50, 0, -60, 0, "#a07c5c", "#4a3224", "#100a08"), [[-40, 130], [-34, 60, -60, 10, -52, -40], [-48, -90, -20, -100, 0, -98], [30, -92, 34, -20, 22, 30], [20, 70, 40, 100, 46, 130]]);
    const br = (x, y, a, l, w) => { for (let i = 0; i < 4; i++) { const u = x + Math.cos(a) * l * 0.3, v = y + Math.sin(a) * l * 0.3; fLine(c, "#0a0605", w + 2.4, [x, y, u, v]); fLine(c, B[1], w, [x, y, u, v]); fLine(c, B[2], w * 0.25, [x + 1, y - w * 0.2, u + 1, v - w * 0.2]); const t = a + (i % 2 ? 1 : -1) * 1.1; leaf(c, "#c89c70", (x + u) / 2, (y + v) / 2, t, 9 + w, 0.16); if (l > 34 && i > 0) br(u, v, a + (i % 2 ? 0.7 : -0.8), l * 0.55, w * 0.55); x = u; y = v; a += (r() - 0.5) * 0.8; w *= 0.78; } };
    br(-30, -80, -2.4, 62, 11); br(-6, -92, -1.8, 66, 12); br(16, -84, -1.0, 60, 10); br(-46, -20, 3.4, 50, 9);
    fHead(c, { skin: B, age: 1, nose: 1.2, hump: 0.7, brow: 2, chin: 2, eye: "#e8c890", white: "#1a0c08", mood: -1, ear: 0 }); c.save(); fPath(c, { nose: 1.2, hump: 0.7, brow: 2, chin: 2 }); c.clip(); for (let i = 0; i < 34; i++) { const x = -52 + i * 2.8; fLine(c, i % 3 ? "#2a1a12" : "#c09c74", 1.2, [x, -104, x + (r() - 0.5) * 18, -60, x + (r() - 0.5) * 12, -20, x - 6, 60]); } c.restore();
    for (let i = 0; i < 26; i++) { const x = -44 + r() * 60, y = 0 + r() * 116; fLine(c, r() < 0.4 ? B[2] : "#1a100c", 1.4, [x, y, x + (r() - 0.5) * 12, y + 18, x + (r() - 0.5) * 8, y + 36]); }
    fLine(c, "#0a0605", 11, [14, 20, 44, 14, 62, 30]); fLine(c, B[1], 8, [14, 20, 44, 14, 62, 30]); wEll(c, "#ff4a40", 64, 31, 3.4, 5, 0.5); fLine(c, "#c01828", 3.4, [64, 33, 66, 60]); for (const [x, y] of [[66, 66], [67, 80], [65, 98]]) wEll(c, "#e02838", x, y, 2.6, 4);   // the broken twig speaks and bleeds
  },
  ulysses(c) {   // inside the flame
    const fl = (x, w, y1, cols) => fShape(c, fFall(c, x + 30, 0, x - 50, 0, ...cols), [[x - w * 0.5, 120], [x - w * 1.2, 40, x - w * 0.6, -40, x + w * 0.1, y1], [x + w * 0.2, -60, x + w * 1.1, 0, x + w * 0.6, 120]]);
    fSpot(c, 0, -20, 170, "#ff7a28", 0.6); fl(-34, 62, -170, ["#ff8a30", "#c8401c", "#5a1408"]); fl(2, 92, -196, ["#ffd070", "#f07a28", "#8a2010"]); fSpot(c, 20, 0, 80, "#fff0b0", 0.75);
    fHead(c, { skin: ["#8a3410", "#f0a040", "#fffbd8"], age: 0.7, nose: 1.1, hump: 0.4, brow: 1.8, chin: 1.4, eye: "#7a2408", white: "#fffbe8", mood: 0.1 }); fShape(c, "#a84818", [[2, -30], [14, -16, 28, -16, 42, -14], [52, 6, 46, 40, 30, 60], [8, 50, -2, 20, 2, -30]]); fHair(c, 231, 110, [2, -30, 0, 0, 14, 26, 20, 56], [43, -14, 56, 4, 42, 30, 36, 70], 1.6, ["#ffd070", "#c85a20", "#7a2c0c", "#fff4c0"], 11);
    fHair(c, 232, 100, [28, -84, -10, -116, -54, -80, -60, 20], [8, -76, -14, -70, -24, -40, -28, 20], 1.6, ["#ffd070", "#c85a20", "#7a2c0c", "#fff4c0"], 13); fShape(c, fFall(c, 30, -90, -50, -80, "#fff0a8", "#c86a20"), [[34, -78], [8, -92, -30, -92, -50, -72], [-44, -112, -20, -124, -8, -138], [10, -124, 32, -106, 34, -78]]); fLine(c, "#8a3410", 2, [33, -80, 6, -92, -48, -74]);   // the sailor's cap
    for (let i = 0; i < 9; i++) { const r = wRng(233 + i), x = -90 + r() * 180, y = -120 + r() * 160; fLine(c, "#fff0b0", 1.4, [x, y, x + 6 - r() * 12, y - 14, x + (r() - 0.5) * 10, y - 30]); } fSpot(c, -20, 60, 90, "#ff8a30", 0.35);
  },
  ugolino(c) {   // two in one hole of the ice; one head is the other's hood
    c.save(); c.translate(24, 74); c.rotate(0.62); c.scale(0.9, 0.9); fHead(c, { skin: ["#22384c", "#7a98ac", "#e4f4fc"], age: 0.9, nose: 0.9, chin: 0, eye: 0, mood: -1 }); fShape(c, "#5a7488", [[38, -55], [32, -60, 25, -55.6], [32, -51, 38, -55]]); fLine(c, "#0a1420", 1.8, [38, -55, 32, -51.6, 25, -55.4]); for (const [x, y] of [[-6, -98], [6, -96], [-18, -94]]) { fSpot(c, x, y + 4, 15, "#a01828", 0.75); } c.restore();
    fBust(c, "#24384c", "#a8d0e8", 66, 46); fHead(c, { skin: ["#283c50", "#92a8b4", "#f4fcff"], age: 1, nose: 1.25, hump: 0.7, brow: 2.4, chin: 1, lip: 0.4, eye: "#c8f0ff", white: "#0c1826", mood: -1 }); fSpot(c, 18, -24, 15, "#000000", 0.55); fSpot(c, 34, -56, 9, "#c8f0ff", 0.5); fSpot(c, 44, -20, 7, "#a01828", 0.8);
    fShape(c, "#2c4256", [[6, -30], [18, -12, 30, -10, 40, -12], [48, 0, 46, 20, 30, 36], [10, 30, 0, 10, 6, -30]]); fHair(c, 241, 90, [6, -30, 2, 0, 16, 20, 18, 40], [42, -12, 52, 0, 42, 16, 36, 40], 1.4, ["#e8f8ff", "#7a98ac", "#283c50"], 10); fHair(c, 242, 110, [26, -88, -14, -116, -60, -80, -66, 40], [4, -80, -16, -70, -26, -40, -30, 30], 1.5, ["#e8f8ff", "#7a98ac", "#22384c", "#b8d8e8"], 13);
    fShape(c, fFall(c, 0, 66, 0, 120, "#d8f4ff", "#5a8cb0", "#142840"), [[-190, 74], [-110, 68, -70, 80, -30, 76], [10, 86, 60, 92, 90, 78], [130, 70, 160, 76, 190, 72], [190, 130], [-190, 130]]); const r = wRng(243); for (let i = 0; i < 12; i++) { const x = -150 + i * 26, y = 80 + r() * 10; fLine(c, i % 2 ? "#ffffff" : "#1c3854", 1.3, [x, y, x + 14, y + 8 + r() * 8, x + 8, y + 24]); }
  },
  // ---------- the living ----------
  beatrice(c) {   // white veil, green mantle, a dress the colour of flame, and olive leaves
    fSpot(c, 10, -40, 120, "#fff4d8", 0.6); fBust(c, "#8a1c20", "#ff8a6a", 60); fHead(c, { skin: ["#7a5444", "#f0ccb0", "#fffff8"], nose: 0.6, hump: -0.2, lip: 1.3, chin: -1, brow: -1.4, eye: "#2c7a5a", white: "#ffffff", mood: 0.4, ear: 0 }); fShape(c, "#c84850", [[41, -22], [44, -27, 46.8, -25.4], [46.4, -22.6, 41, -22], [45.4, -21, 45.2, -18], [42, -17, 38, -21.6]]); fSpot(c, 26, -34, 10, "#ff9a90", 0.4);
    fHair(c, 251, 50, [34, -78, 14, -100, -10, -96, -20, -60], [28, -70, 14, -80, 0, -70, -8, -40], 1.5, ["#c88a3c", "#f8d080", "#7a4c1c", "#fff0b0"], 5);
    fShape(c, fFall(c, 30, -100, -80, 20, "#ffffff", "#c8c4bc", "#4c4a50"), [[30, -84], [16, -110, -34, -116, -56, -84], [-76, -40, -72, 20, -110, 90], [-60, 110, -40, 80, -26, 40], [-30, 0, -20, -30, -10, -56], [2, -76, 18, -82, 30, -84]]); fFolds(c, 252, 8, -62, -24, -70, 80, "#8a8890", 2); fLaurel(c, ["#5a8a50", "#a8d088", "#3c6438"]);
    fShape(c, fFall(c, 60, 0, -80, 40, "#a8e0a0", "#3a7a50", "#0e2418"), [[-30, 24], [-70, 34, -96, 60, -104, 120], [20, 120], [10, 80, -10, 50, -30, 24]]); fFolds(c, 253, 7, -90, 0, 50, 116, "#123020", 3); fShape(c, "#3a7a50", [[26, 34], [54, 40, 74, 70, 80, 120], [44, 120], [44, 80, 36, 60, 26, 34]]); wEll(c, "#ffe08a", 14, 40, 5, 5); wEll(c, "#c02838", 14, 40, 2.4, 2.4);
  },
  bare(c) {   // Dante without his hood: the face that everyone knows
    const q = { skin: ["#4c3028", "#c09478", "#ffeccc"], age: 0.45, nose: 1.4, hump: 1.2, brow: 1.2, fore: -3, lip: 1.8, chin: 3.6, eye: "#2a1a12", mood: -0.25, ear: 0 }; fBust(c, "#5a0c16", "#ff6a62", 84, 40); fHead(c, q);
    fShape(c, fFall(c, 34, -80, -40, 0, "#fffaf0", "#c0b8b0", "#504848"), [[37, -70], [20, -80, 0, -76, -8, -56], [-6, -30, 0, -14, 4, -2], [-14, 10, -30, 4, -38, -10], [-50, -50, -40, -90, 0, -92], [26, -90, 34, -82, 37, -70]]); fLine(c, "#5a4c48", 1.4, [-6, -52, 0, -30, 6, -8]);   // the coif
    fShape(c, fFall(c, 40, -90, -60, -40, "#ff6a62", "#b01c2c", "#3c060e"), [[39, -72], [22, -86, -2, -84, -14, -64], [-20, -36, -16, -8, -26, 30], [-54, 40, -70, 0, -62, -50], [-56, -104, -10, -132, 26, -100], [38, -92, 42, -80, 39, -72]]); fShape(c, fFall(c, -30, -120, -110, -60, "#d83040", "#4c0a12"), [[-24, -108], [-60, -128, -104, -104, -108, -40], [-96, -20, -80, -40, -60, -60]]); fLine(c, "#4c0a12", 2.4, [39, -73, 18, -88, -6, -86, -18, -60]); fFolds(c, 261, 6, -90, -50, -100, -40, "#3c060e", 2);
    fCollar(c, "#6a0e1a", "#ff6a62", 20); fFolds(c, 262, 12, -80, 74, 44, 116, "#2c060c", 3.4);
  },
  fallen(c) {   // Lucifer without his light
    const r = wRng(271); for (let i = 0; i < 30; i++) { const u = i / 29, a = 2.0 + u * 2.7, l = 90 + r() * 80; leaf(c, ["#3a3444", "#14121a", "#5c5468"][(r() * 3) | 0], -34 + Math.cos(a) * 24, -20 + Math.sin(a) * 22, a + (r() - 0.5) * 0.3, l, 0.05); }
    fBust(c, "#241e2c", "#a89cb8", 66); fHead(c, { skin: ["#2c2834", "#8c8498", "#f0ecf8"], age: 0.5, nose: 1, hump: 0.2, chin: 0.4, lip: 0.6, eye: "#a01828", white: "#e8e0f0", mood: -1, ear: 0 }); fLine(c, "#f0f8ff", 1.6, [35, -51, 34, -42, 37, -34]);
    fShape(c, "#14101a", [[32, -82], [16, -110, -30, -112, -48, -78], [-64, -40, -50, 0, -66, 50], [-34, 52, -20, 10, -16, -30], [-10, -64, 8, -78, 32, -82]]); fHair(c, 272, 130, [28, -86, -6, -118, -60, -86, -72, 54], [12, -80, -8, -72, -18, -34, -24, 44], 1.5, ["#4c4458", "#1c1824", "#8c84a0", "#0c0a10"], 15); fCollar(c, "#241e2c", "#a89cb8", 24); fFolds(c, 273, 10, -70, 64, 44, 116, "#0a080e", 3);
  },
};
// ===== Things: what a choice is about, seen from close by =====
// The middle is (0, 0); about 170 units wide.
const THING = {
  crown(c) {   // the crown of Egypt on the stones, where the wind left it
    fSpot(c, 0, 52, 110, "#000000", 0.7, 0.24); c.save(); c.rotate(-0.24); fShape(c, "#3a2408", [[-62, 40], [-60, 14, 60, 14, 62, 40], [50, 54, -50, 54, -62, 40]]); fShape(c, fFall(c, 60, 0, -64, 0, "#fff6c0", "#e0a430", "#5a3808"), [[-62, 40], [-58, 0], [0, -18, 58, 0], [62, 40], [0, 66, -62, 40]]); for (let i = 0; i < 11; i++) { const x = -50 + i * 10, y = 26 + Math.sin(i / 10 * 3.14) * 10; c.fillStyle = i % 2 ? "#2a5a9a" : "#a82438"; c.fillRect(x - 3.4, y - 12, 6.8, 15); } fLine(c, "#7a4c0c", 1.8, [-60, 12, 0, -8, 60, 12]);
    c.lineCap = "round"; for (const [w, k] of [[17, "#4a2c06"], [13, "#e0a430"], [4, "#fff6c0"]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(0, -56, 44, 0.5, 2.64); c.stroke(); } c.lineCap = "butt"; wEll(c, "#7a3408", 0, -62, 30, 30); wEll(c, "#ff9a50", 0, -62, 27, 27); fSpot(c, 8, -70, 26, "#fff6d0", 0.9);
    for (const [w, k] of [[11, "#3a2406"], [8, "#f0c050"]]) fLine(c, k, w, [30, 0, 60, -8, 44, -30, 62, -46]); fShape(c, "#ffe08a", [[54, -42], [76, -48, 78, -64], [58, -72, 50, -56], [48, -46, 54, -42]]); wEll(c, "#c02040", 68, -58, 2.6, 2.6); fLine(c, "#ff4050", 1.4, [77, -60, 90, -64]); c.restore();
  },
  collar(c) {   // an iron collar, as wide as a well
    fSpot(c, 0, 48, 120, "#000000", 0.7, 0.24); const I = ["#14100e", "#6c6458", "#e8dcc4"]; c.save(); c.scale(1, 0.62); for (const [w, k, a, b] of [[34, "#0c0908", 0.5, 6.6], [28, I[0], 3.3, 6.2], [28, I[1], 0.5, 3.3], [7, I[2], 0.6, 2.6]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(0, 0, 74, a, b); c.stroke(); } c.restore();
    for (let i = 0; i < 13; i++) { const a = 0.55 + i * 0.44, x = Math.cos(a) * 88, y = Math.sin(a) * 56, d = Math.sin(a) > -0.2 ? 1 : 0.6; fShape(c, d === 1 ? fFall(c, x + 8, y, x - 8, y, I[2], I[1]) : I[0], [[x - 8, y - 6], [x + Math.cos(a) * 26, y + Math.sin(a) * 22 + 3], [x + 8, y + 6]]); wEll(c, I[2], Math.cos(a) * 74, Math.sin(a) * 46, 3, 2.4); }
    c.lineWidth = 7; for (let i = 0; i < 7; i++) { c.strokeStyle = i % 2 ? "#e8dcc4" : "#5a5248"; c.beginPath(); c.ellipse(78 + i * 15, 34 + i * 7, 12, 7, i % 2 ? 0.9 : 0.3, 0, 7); c.stroke(); } for (const [x, y, a] of [[-112, 60, 0.2], [-40, 74, -0.3], [40, 78, 0.5]]) { c.save(); c.translate(x, y); c.rotate(a); fLine(c, "#fff6e0", 6, [-20, 0, 20, 0]); for (const m of [-1, 1]) for (const n of [-3, 3]) wEll(c, "#fff6e0", m * 21, n, 5, 4.4); c.restore(); }
  },
  goldhand(c) { const G = F_SKIN.gold; fSpot(c, 0, -20, 90, "#ffd860", 0.45); c.save(); c.translate(0, -6); fHand(c, G); c.restore(); const r = wRng(281); fShape(c, "#4a2e06", [[-150, 100], [-90, 60, -40, 44, 0, 42], [50, 44, 100, 66, 150, 100]]); for (let i = 0; i < 230; i++) { const u = r() * 2 - 1, v = r(), x = u * 140, y = 46 + Math.abs(u) ** 1.6 * 44 + v * 40; wEll(c, "#5a3806", x, y + 1.6, 8, 3.8, (r() - 0.5)); wEll(c, r() < 0.4 ? "#fff0a0" : "#d89c28", x, y, 8, 3.8, (r() - 0.5)); } },
  hand(c) {   // Argenti's hand, and the others that hold it
    fShape(c, fFall(c, 0, 40, 0, 110, "#6a3c30", "#20100e", "#080404"), [[-260, 62], [-60, 46, 60, 46, 260, 62], [260, 130], [-260, 130]]); c.save(); c.translate(6, -14); c.rotate(0.16); fHand(c, ["#5a3830", "#c49a84", "#fff0e0"]); fShape(c, fFall(c, 24, 0, -24, 0, "#ffffff", "#98a2b0", "#2c323c"), [[-24, 50], [0, 60, 23, 50], [23, 68], [0, 78, -24, 68]]); for (const x of [-12, 0, 12]) wEll(c, "#4a525e", x, 64, 2.6, 2.6); c.restore();
    for (const [x, y, a, m] of [[-44, 66, 1.0, 1], [54, 72, -0.9, -1], [-8, 92, 0.5, 1]]) { c.save(); c.translate(x, y); c.rotate(a); c.scale(0.5 * m, 0.5); fHand(c, ["#1c1412", "#5c4840", "#a88c7c"], { curl: 0.55 }); c.restore(); } for (const [y, w] of [[70, 66], [84, 110], [100, 160]]) { c.strokeStyle = "#a8705c"; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, y, w, w * 0.13, 0, 0, 3.14); c.stroke(); }
  },
  branch(c) { c.save(); c.translate(-8, 24); c.scale(0.92, 0.92); FACE.pier(c, 1); c.restore(); fHair(c, 291, 46, [-10, -76, -50, -60, -60, 0, -84, 60], [6, -72, -20, -40, -30, 10, -44, 70], 1.7, ["#f4f8ff", "#a8b0bc", "#6a727e"], 14); },
  claw(c) {   // the last of the captain of the Malebranche, at the edge of the pitch
    fShape(c, fFall(c, 0, 0, 0, 100, "#7a6a60", "#2c2420"), [[-260, 6], [20, 14], [60, 22, 70, 60, 60, 130], [-260, 130]]); fShape(c, fFall(c, 0, 40, 0, 120, "#4a3830", "#120c0a"), [[60, 50], [100, 40, 150, 46, 260, 44], [260, 130], [56, 130]]);
    c.save(); c.translate(10, 28); c.rotate(-1.18); c.scale(1.02, 1.02); fHand(c, F_SKIN.red, { curl: 0.5 }); c.restore(); for (const [x, y, a] of [[-50, 2, 2.7], [-56, 18, 2.9], [-52, 34, 3.1], [-38, 46, 3]]) fShape(c, "#fff0d0", [[x + 6, y - 5], [x + Math.cos(a) * 26, y + Math.sin(a) * 26 + 6], [x + 6, y + 5]]);
    const r = wRng(301); for (let i = 0; i < 9; i++) { const x = 90 + r() * 90, y = 56 + r() * 50, q = 5 + r() * 11; wEll(c, "#1c1410", x, y, q, q * 0.8); c.strokeStyle = "#ffb070"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, q, 3.4, 5.6); c.stroke(); } for (let i = 0; i < 6; i++) fLine(c, "#1a100c", 5, [70 + i * 12, 20 + i * 4, 74 + i * 12, 50, 72 + i * 12, 70 + r() * 20]); fLine(c, "#fff0d0", 7, [-150, -20, -60, -46]); c.strokeStyle = "#fff0d0"; c.lineWidth = 7; c.beginPath(); c.arc(-50, -30, 18, -2.2, 1.2); c.stroke();
  },
  lock(c) {   // a chain for one who was never told how long
    const I = F_SKIN.ice; c.save(); c.translate(98, 2); c.rotate(1.62); c.scale(1.5, 1.34); fHand(c, I, { curl: 0.3 }); c.restore(); fShape(c, fFall(c, 0, -60, 0, 60, I[2], I[1], I[0]), [[-260, -52], [-120, -58, -60, -46, 0, -40], [0, 44], [-60, 52, -120, 66, -260, 62]]); fHair(c, 311, 60, [-270, -46, -160, -44, -90, -40, -10, -34], [-270, 56, -160, 58, -90, 46, -10, 38], 1.6, ["#e8f8ff", "#28486c", "#9ccbee"], 16);
    fShape(c, fFall(c, 30, -60, -40, 60, "#e8dcc4", "#5c5648", "#14120e"), [[-34, -70], [0, -78, 34, -66], [42, 0, 34, 70], [0, 82, -34, 74], [-26, 0, -34, -70]]); for (const y of [-52, -26, 28, 56]) wEll(c, "#fff6e0", 26, y, 3.4, 3.4); c.lineWidth = 10; for (let i = 0; i < 7; i++) { c.strokeStyle = i % 2 ? "#e8dcc4" : "#4c463a"; c.beginPath(); c.ellipse(12 + i * 24, 74 + i * 4, 17, 10, i % 2 ? 0.8 : 0.1, 0, 7); c.stroke(); }
    fShape(c, fFall(c, 34, -20, -20, 30, "#ffe08a", "#8a6420", "#2a1c08"), [[-22, -14], [30, -14], [32, 34], [4, 46, -24, 34]]); c.strokeStyle = "#c89c40"; c.lineWidth = 7; c.beginPath(); c.arc(4, -14, 17, 3.14, 0); c.stroke(); wEll(c, "#0a0603", 4, 6, 5, 5); fShape(c, "#0a0603", [[1, 8], [7, 8], [10, 24], [-2, 24]]);
  },
};
