// ===== The way down =====
// Between two circles Dante is seen on the road, as the poem has it: Charon's boat, stairs in the rock, the storm that lets go of him,
// Phlegyas over the Styx, the landslide, Geryon's back, the hand of Antaeus. WAY[c] brings him into circle c.
const wayTile = (c, nm) => sPic(nm + c, TW, WTOP + G + 6, g => WC[c][nm](g, wRng(c * 1000 + nm.length * 7 + 5), 1), 1.5, WTOP);
function waySlide(cv, x, y, a = 1, k = 1) {   // a circle's own scenery, its floor at y; k = size
  const o = ((-x % TW) + TW) % TW, h = (WTOP + G + 6) * k, w = TW * k; X.globalAlpha = a;
  for (let q = -o * k; q < W; q += w) X.drawImage(cv, q, y - (WTOP + G) * k, w, h); X.globalAlpha = 1;
}
const waySky = (k, stops, h = H) => sPic("sky" + k, 8, h, c => { c.fillStyle = wFall(c, 0, h, stops); c.fillRect(0, 0, 8, h); }, 1);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

// ---------- by boat ----------
function paintBoat(c, body, lit, dark) {   // the origin is the middle of the waterline
  const hull = () => { c.beginPath(); c.moveTo(-110, -36); c.bezierCurveTo(-102, -12, -84, 7, -50, 9); c.lineTo(58, 9); c.bezierCurveTo(86, 7, 99, -12, 107, -46); c.lineTo(99, -42); c.bezierCurveTo(91, -25, 80, -16, 57, -14); c.lineTo(-50, -14); c.bezierCurveTo(-79, -15, -93, -23, -102, -38); c.closePath(); };
  c.fillStyle = body; hull(); c.fill(); c.save(); hull(); c.clip();
  for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? dark : lit; c.globalAlpha = i % 2 ? 0.9 : 0.35; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-106, -26 + i * 6); c.bezierCurveTo(-84, -9 + i * 5, -60, -8 + i * 4.6, 0, -8 + i * 4.6); c.bezierCurveTo(60, -8 + i * 4.6, 88, -10 + i * 5, 104, -34 + i * 7); c.stroke(); }
  c.globalAlpha = 1; for (let x = -88; x < 96; x += 15) { c.fillStyle = dark; c.fillRect(x, -20, 1.1, 30); } c.restore();
  c.strokeStyle = lit; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-102, -38); c.bezierCurveTo(-93, -23, -79, -15, -50, -14); c.lineTo(57, -14); c.bezierCurveTo(80, -16, 91, -25, 99, -42); c.stroke();
  wEll(c, lit, 105, -51, 5.4, 6); wEll(c, dark, 107, -52, 1.6, 2); c.fillStyle = dark; for (let i = 0; i < 3; i++) c.fillRect(103 + i * 2.2, -46.6, 0.9, 2.4);   // a skull for a figurehead
  wLine(c, dark, 2, [92, -30, 92, -66, 100, -70, 106, -68]); c.strokeStyle = lit; c.lineWidth = 0.8; c.strokeRect(102.5, -67, 7, 9);
}
function wayBoatman(x, y, q, a) {   // an old man on the stern; a = swing of the oar
  X.save(); X.translate(x, y); X.rotate(a * 0.1);
  const hx = 13 + a * 10, hy = -31 - Math.abs(a) * 3;
  wLine(X, "#0a0606", 3.4, [hx - 13 - a * 6, hy - 34, hx + 14 + a * 16, 26]); wLine(X, q.oar, 1.8, [hx - 13 - a * 6, hy - 34, hx + 14 + a * 16, 26]);
  wPoly(X, q.robe, [-11, 2, -14, -20, -10, -44, 0, -51, 8, -45, 11, -24, 9, -8, 12, 2, 6, -2, 1, 3, -4, -2]); wPoly(X, q.lit, [-11, 2, -14, -20, -10, -44, 0, -51, -5, -42, -8, -20, -7, 0]);
  wLine(X, q.robe, 6, [-2, -42, 6, -36, hx, hy]); wEll(X, q.skin, hx, hy, 2.4, 2.4);
  wPoly(X, q.robe, [-8, -45, -7, -58, 0, -65, 7, -60, 5, -48]); wEll(X, q.skin, 3, -55, 4.8, 6);
  if (q.beard) { X.fillStyle = q.beard; X.beginPath(); X.moveTo(-1, -54); X.bezierCurveTo(-3, -44, 0, -32, 5 + Math.sin(tm / 17) * 1.4, -27); X.bezierCurveTo(9, -38, 10, -46, 7.4, -53); X.quadraticCurveTo(3, -49, -1, -54); X.fill(); }
  else wPoly(X, "#c9a227", [-3, -60, -4, -67, 0, -63, 2.4, -69, 5, -63, 9, -66, 8, -59]);
  X.restore(); const ex = x + 6 + a * 5.5, ey = y - 56; for (const d of [-1.6, 2]) { X.fillStyle = "#1a0c08"; X.fillRect(ex + d - 1.2, ey - 1.1, 2.6, 2.2); glow(ex + d, ey, 3.6, q.eye, 0.8 + 0.2 * Math.sin(tm / 9 + d)); X.fillStyle = "#fff0c0"; X.fillRect(ex + d - 0.5, ey - 0.5, 1.1, 1.1); }
}
function wayWater(y, o, dist) {
  X.drawImage(sPic("water", 4, 120, c => { c.fillStyle = wFall(c, 0, 120, [[0, o.w[1]], [18, o.w[0]], [120, "#030405"]]); c.fillRect(0, 0, 4, 120); }, 1), 0, y, W, H - y);
  const s = sPic("streak", 480, 12, c => { const r = wRng(4); for (let i = 0; i < 34; i++) { c.globalAlpha = 0.3 + r() * 0.7; const a = r() * 480, l = 6 + r() * 30; for (const d of [0, -480]) wEll(c, o.w[2], a + d, 2 + r() * 8, l, 0.35 + r() * 0.4); } }, 1.5);
  for (let i = 0; i < 9; i++) { const v = ((dist * (0.2 + i * 0.22) + i * 137) % 480 + 480) % 480, yy = y + 2 + i * i * 1.45; X.globalAlpha = 0.18 + i * 0.06; for (const d of [0, 480]) X.drawImage(s, d - v, yy, 480, 6 + i * 2.6); } X.globalAlpha = 1;
}
function boatWay(t, u, o) {
  const hz = 150, d = t * o.v, x = o.x0 + (o.x1 - o.x0) * u, y = 214 + Math.sin(t / 25) * 1.7, tilt = Math.sin(t / 31) * 0.012, row = Math.sin(t / 24);
  X.drawImage(waySky("b", o.sky, hz + 4), 0, 0, W, hz + 4); o.far(t, u, d, hz); wayWater(hz, o, d);
  drawFog(o.fog, hz - 26, 60, 0.5, 0.4, 0); o.near && o.near(t, u, d, hz);
  const boat = sPic("boat", 240, 90, c => { c.translate(120, 74); paintBoat(c, o.b[0], o.b[1], o.b[2]); }, 2.5);
  X.save(); X.globalAlpha = 0.22; X.translate(x, y + 16); X.scale(1, -0.5); X.drawImage(boat, -120, -74, 240, 90); X.restore();   // its likeness in the water
  X.save(); X.translate(x, y); X.rotate(tilt);
  wayBoatman(-74, -12, o.man, row);
  for (const [a, h, f, c] of [[-34, 27, 1, "#51606a"], [-16, 24, -1, "#3d4a54"], [6, 26, 1, "#5d6c76"]]) wShade(X, a, -9 + Math.sin(t / 25 + a) * 0.6, h, "curl", o.dead || c, f, 1.15);
  scDante(48, -9, 1, "idle", idleFr(), 1, { wind: o.wind, rim: o.rim });
  X.drawImage(boat, -120, -74, 240, 90); glow(106, -62, 26, o.lamp, 0.55 + 0.08 * Math.sin(tm / 5)); glow(106, -62, 6, "#fff4d0", 0.9);
  X.restore();
  X.strokeStyle = o.w[2]; X.lineWidth = 1; for (let i = 0; i < 6; i++) { const k = ((t * 0.02 * o.v + i / 6) % 1); X.globalAlpha = 0.55 * (1 - k); X.beginPath(); X.moveTo(x + 96 - k * 210, y + 6 + k * 6); X.lineTo(x + 66 - k * 230, y + 8 + k * 14); X.stroke(); }   // the wake
  X.globalAlpha = 1; light0(x + 106, y - 62, 150, o.lamp, 0.22);
}
const light0 = (x, y, r, col, a) => glow(x, y, r, col, a);

// ---------- by stairs ----------
const STAIR = [[58, 92], [420, 222], [60, 352], [418, 474], [500, 474]];
function stairAt(d) {   // where he is after d units of the road: [x, y, facing]
  for (let i = 0; i < STAIR.length - 1; i++) { const [a, b] = STAIR[i], [c, e] = STAIR[i + 1], l = Math.hypot(c - a, e - b); if (d <= l || i === STAIR.length - 2) { const k = Math.min(1, d / l); return [a + (c - a) * k, b + (e - b) * k, Math.sign(c - a)]; } d -= l; }
}
function paintStairs(c, o) {
  const r = wRng(o.seed), [top, face, body, dark] = o.rock;
  // the far wall of the pit: ring under ring, with small lights
  for (let i = 0; i < 9; i++) { const y = 40 + i * 70, w = 300 - i * 12; c.globalAlpha = 0.5; c.strokeStyle = o.ring; c.lineWidth = 9; c.beginPath(); c.ellipse(240, y, w, 26, 0, 0, Math.PI); c.stroke(); c.globalAlpha = 0.8; c.strokeStyle = o.ringLit; c.lineWidth = 1; c.beginPath(); c.ellipse(240, y - 4.5, w, 26, 0, 0, Math.PI); c.stroke(); for (let j = 0; j < 9; j++) { const a = 0.3 + r() * 2.5; c.fillStyle = o.spark; c.fillRect(240 + Math.cos(a) * w, y + Math.sin(a) * 26 - 1, 1.4, 1.8); } }
  c.globalAlpha = 1;
  // the flights, carried by arches
  for (let k = 0; k < 3; k++) {
    const [x0, y0] = STAIR[k], [x1, y1] = STAIR[k + 1], n0 = 34, dx = (x1 - x0) / n0, dy = (y1 - y0) / n0, s = Math.sign(dx);
    c.beginPath(); c.moveTo(x0 - s * 40, y0); c.lineTo(x0, y0); for (let i = 0; i < n0; i++) { c.lineTo(x0 + dx * (i + 1), y0 + dy * i); c.lineTo(x0 + dx * (i + 1), y0 + dy * (i + 1)); } c.lineTo(x1 + s * 60, y1); c.lineTo(x1 + s * 60, y1 + 46);
    for (let j = 5; j >= 1; j--) { const a = x0 + (x1 - x0) * j / 5, b = y0 + (y1 - y0) * j / 5 + 40, a2 = x0 + (x1 - x0) * (j - 1) / 5, b2 = y0 + (y1 - y0) * (j - 1) / 5 + 40; c.lineTo(a - s * 5, b); c.bezierCurveTo(a - s * 8, b - 26, a2 + s * 14, b2 - 22, a2 + s * 5, b2); }
    c.lineTo(x0 - s * 40, y0 + 40); c.closePath(); const g = c.createLinearGradient(0, y0, 0, y1 + 46); g.addColorStop(0, face); g.addColorStop(0.5, body); g.addColorStop(1, dark); c.fillStyle = g; c.fill();
    for (let i = 0; i < n0; i++) { const a = Math.min(x0 + dx * i, x0 + dx * (i + 1)); c.fillStyle = dark; c.fillRect(a, y0 + dy * i + 1.6, Math.abs(dx), 2.6); c.fillStyle = top; c.fillRect(a - 0.4, y0 + dy * i - 0.4, Math.abs(dx) + 0.8, 1.5); }
    for (let i = 0; i < 26; i++) { const q = r(), a = x0 + (x1 - x0) * q, b = y0 + (y1 - y0) * q + 9 + r() * 14; c.strokeStyle = dark; c.globalAlpha = 0.6; c.lineWidth = 0.8; c.strokeRect(a, b, 9 + r() * 6, 5); c.globalAlpha = 1; }
  }
  // the rock on both sides, with hollows where something sits
  for (const s of [0, 1]) {
    const at = x => s ? W - x : x; c.fillStyle = dark; c.beginPath(); c.moveTo(at(0), -10); for (let y = -10; y <= 660; y += 13) c.lineTo(at(20 + r() * 20 + (Math.sin(y / 47 + s * 2) + 1) * 9), y); c.lineTo(at(0), 660); c.fill();
    c.fillStyle = body; c.beginPath(); c.moveTo(at(0), -10); for (let y = -10; y <= 660; y += 13) c.lineTo(at(9 + r() * 14 + (Math.sin(y / 47 + s * 2) + 1) * 8), y); c.lineTo(at(0), 660); c.fill();
    for (let i = 0; i < 40; i++) { const y = r() * 640; wLine(c, r() < 0.4 ? face : dark, 1, [at(r() * 8), y, at(10 + r() * 14), y + 3 + r() * 9]); }
  }
  { // the ground at the foot of the stairs
    const edge = [[372, 474], [366, 492], [374, 512], [362, 540], [371, 566], [360, 600], [364, 650]], g = c.createLinearGradient(0, 474, 0, 640); g.addColorStop(0, face); g.addColorStop(0.35, body); g.addColorStop(1, dark);
    wPoly(c, g, [...edge.flat(), 480, 650, 480, 474]); wLine(c, dark, 2.4, edge.flat()); c.fillStyle = dark; c.fillRect(372, 475, 108, 3); c.fillStyle = top; c.fillRect(371, 473, 109, 1.8);
    for (let i = 0; i < 26; i++) { const a = 378 + r() * 96, b = 484 + r() * 120, w = 8 + r() * 18; c.globalAlpha = 0.55; wPoly(c, r() < 0.35 ? face : dark, [a, b, a + w, b - 2, a + w - 3, b + 3 + r() * 4, a + 3, b + 5]); c.globalAlpha = 1; }
  }
  if (o.extra) o.extra(c, r);
  // light from below
  c.globalCompositeOperation = "source-atop"; const g = c.createLinearGradient(0, 200, 0, 560); g.addColorStop(0, o.glow + "00"); g.addColorStop(1, o.glow + "66"); c.fillStyle = g; c.fillRect(0, 200, W, 460); c.globalCompositeOperation = "source-over";
}
function stairWay(t, u, o) {
  const d = t * 2.75, [x, y, f] = stairAt(d), cy = Math.max(0, Math.min(330, y - 128));
  X.drawImage(waySky("s", o.sky, 620), 0, -cy * 0.45, W, 620 - 170); if (o.back) o.back(t, u, cy);
  X.save(); X.translate(0, -wSnap(cy)); glow(240, 640, 330, o.glow, 0.5); X.drawImage(sPic("stairs", W, 640, c => paintStairs(c, o), 1.75), 0, 0, W, 640);
  if (o.live) o.live(t, u, x, y);
  scDante(x, y, f, "walk", walkFr(d), 0.86, { wind: o.wind, rim: o.rim }); X.restore();
  if (o.front) o.front(t, u, cy);
}

// ---------- the storm lets go ----------
function fallWay(t, u) {
  const T = 400, drop = 0.84, s = clamp01((u - 0.3) / 0.3), gy = 222 + Math.max(0, (drop - u) / 0.2) * 300;   // s: from storm to rain
  X.drawImage(waySky("f", [[0, "#1a0922"], [300, "#6a2458"], [520, "#5c3a3c"], [700, "#3c3c18"], [1000, "#8c8c4c"]], 1000), 0, -u * 700 / drop * 0.98, W, 1000);
  for (let i = 0; i < 7; i++) { const cv = fogCv(i % 2 ? "#5a2a50" : "#4a4a24"), yy = ((i * 97 - t * (2.4 + i * 0.5)) % 420 + 420) % 420 - 90; X.globalAlpha = 0.34; X.drawImage(cv, -((t * 1.3 * (1 - s) + i * 90) % 480), yy, 480, 70); X.drawImage(cv, 480 - ((t * 1.3 * (1 - s) + i * 90) % 480), yy, 480, 70); } X.globalAlpha = 1;
  if (s < 1) streaks(60, 70, 13, -2, "#ffd0e4", 0.4 * (1 - s), 1, 5, 0);
  for (let i = 0; i < 6; i++) { const a = t / 26 + i * 1.05, w = 90 + i * 22, x = 240 + Math.cos(a) * w * (1 + s), y = 128 + Math.sin(a) * 58 - s * s * 330 - i * 4, cv = sPic("pair", 90, 44, c => { c.translate(58, 20); wDrift(c, "#e59abf", -3, 5, 1, 0.1); wDrift(c, "#ffe6f0", 0, 0, 1, -0.05); }); X.save(); X.translate(x, y); X.scale(-Math.sign(Math.sin(a)) || 1, 1); X.rotate(Math.cos(a) * 0.4); X.globalAlpha = 0.75; X.drawImage(cv, -58, -20, 90, 44); X.restore(); }
  if (s > 0) streaks(90, 26, -1.6, 10, "#c8c890", 0.5 * s, 1, 9, 0);
  if (gy < 520) { waySlide(wayTile(2, "mid"), -120, gy); waySlide(wayTile(2, "near"), -40, gy); X.drawImage(sPic("mud", TW, 120, c => { c.translate(0, -G); WC[2].earth(c, wRng(8), 1); }, 1.5), -200, gy, TW, 120); X.fillStyle = "#8a8a3c"; X.fillRect(0, gy - 1, W, 1.4); }
  const k = u - drop, x = 240 + Math.sin(t / 34) * 26 * (1 - s), y = 150 + Math.sin(t / 21) * 14 * (1 - s) + s * 10;
  if (k < 0) scDante(x, y, 1, "hurt", 2, 1.1, { wind: 1, r: Math.sin(t / 30) * 0.9 * (1 - s) - 0.35 - s * 0.2, rim: "#ffd6ea" });
  else {
    const q = k * T; scDante(240, gy + 1, 1, q < 26 ? "land" : "idle", q < 26 ? 0 : idleFr(), 1.1, { wind: 0.2, rim: "#fbffd0" });
    for (let i = 0; i < 22; i++) { const a = -0.3 - i / 21 * 2.55, v = 2.2 + (i * 7) % 5 * 0.5, px = 240 + Math.cos(a) * v * q, py = gy + Math.sin(a) * v * q + q * q * 0.075; if (py < gy + 2) wEll(X, i % 3 ? "#6a6828" : "#c8c878", px, py, 2.4 - i % 3 * 0.6, 1.8); }
    X.strokeStyle = "#c8c878"; X.globalAlpha = clamp01(1 - q / 40); X.lineWidth = 1.2; X.beginPath(); X.ellipse(240, gy + 3, 14 + q * 2.2, 2 + q * 0.18, 0, 0, 7); X.stroke(); X.globalAlpha = 1;
  }
}

// ---------- the landslide ----------
const RUBBLE = [[70, 118], [186, 168], [292, 184], [410, 256], [526, 282], [640, 356], [762, 380], [884, 446], [1010, 452]];
const rubbleY = x => { for (let i = 0; i < RUBBLE.length - 1; i++) if (x <= RUBBLE[i + 1][0]) { const [a, b] = RUBBLE[i], [c, d] = RUBBLE[i + 1]; return b + (d - b) * Math.max(0, (x - a) / (c - a)); } return 452; };
function paintRubble(c) {
  const r = wRng(66), rock = (x, y, w, h, q) => { const a = [], b = [], k = 7; for (let i = 0; i < k; i++) { const v = -Math.PI + i / (k - 1) * Math.PI, m = 0.82 + r() * 0.25; a.push(x + Math.cos(v) * w * m, y + h * 0.5 + Math.sin(v) * h * 0.5 * m); } a.push(x + w, y + h * 1.4, x - w, y + h * 1.4); wPoly(c, q ? "#3a1c1e" : "#241014", a); for (let i = 0; i < 8; i++) b.push(a[i]); b.push(x - w * 0.1, y + h * 0.5, x - w * 0.7, y + h * 0.62); wPoly(c, q ? "#7a3c34" : "#46201f", b); wLine(c, q ? "#d8805a" : "#7a3a30", 1.1, a.slice(2, 10)); };
  // the broken wall of Dis above
  c.fillStyle = "#2a1634"; c.fillRect(-10, 20, 150, 130); for (let y = 24; y < 150; y += 9) for (let x = (y % 18 ? 0 : 7) - 10; x < 134; x += 15) { c.fillStyle = r() < 0.5 ? "#3a2046" : "#321a3e"; c.fillRect(x, y, 14, 8); } wPoly(c, "#2a1634", [140, 20, 152, 60, 138, 90, 156, 150, 100, 150, 130, 60]); wTower(c, 34, 24, 34, 90, "#321a3e", "#5a3468", "#ff8a4a", 0);
  for (let i = 0; i < 150; i++) { const x = -20 + r() * 1060, y = rubbleY(Math.max(70, x)) + 34 + r() * 150; rock(x, y, 12 + r() * 26, 14 + r() * 20, r() < 0.3); }
  for (let i = 0; i < 90; i++) { const x = -10 + r() * 1040; rock(x, rubbleY(Math.max(70, x)) + 10 + r() * 12, 8 + r() * 13, 9 + r() * 9, r() < 0.4); }
  RUBBLE.forEach(([x, y], i) => rock(x, y, 40 + r() * 10, 40, 1)); c.fillStyle = "#241014"; c.fillRect(970, 452, 90, 200); c.fillStyle = "#d8805a"; c.fillRect(970, 451, 90, 1.4);
}
function rubbleWay(t, u) {
  const HOP = 48, i = Math.min(RUBBLE.length - 2, (t / HOP) | 0), k = Math.min(1, (t - i * HOP) / HOP), go = clamp01((k - 0.24) / 0.62), [a, b] = RUBBLE[i], [c, d] = RUBBLE[i + 1], x = a + (c - a) * go, y = b + (d - b) * go - Math.sin(go * Math.PI) * 34;
  const camX = Math.max(0, Math.min(560, x - 180)), cy = Math.max(0, Math.min(250, y - 130));
  X.drawImage(waySky("r", [[0, "#160a26"], [120, "#4a1c44"], [260, "#a03420"], [420, "#e8662c"]], 420), 0, -cy * 0.6, W, 420);
  waySlide(wayTile(6, "far"), -camX * 0.25 + 40, 300 - cy * 0.42, clamp01(u * 1.6 - 0.1)); glow(420 - camX * 0.2, 330 - cy * 0.4, 240, "#ff5a20", 0.45);
  X.save(); X.translate(-wSnap(camX), -wSnap(cy)); X.drawImage(sPic("rubble", 1050, 620, paintRubble, 1.5), 0, 0, 1050, 620);
  for (let q = 0; q < 7; q++) { const v = (t * (1.1 + q * 0.16) + q * 160) % 1040, h = Math.abs(Math.sin(v / 34 + q)) * 17; X.save(); X.translate(v, rubbleY(Math.max(70, v)) - h - 2); X.rotate(v / 9); wPoly(X, "#7a3c34", [-4, -2, 0, -4 - q % 3, 4, -1, 3, 4, -3, 3]); X.restore(); }   // the stones are never quite at rest
  if (go >= 1 || k < 0.24 && i) { const q = k < 0.24 ? k + 0.14 : k - 0.86, px = k < 0.24 ? a : c, py = k < 0.24 ? b : d; for (let j = 0; j < 7; j++) { X.globalAlpha = clamp01(0.7 - q * 2); const s = 6 + q * 40; X.drawImage(puff("#c08070"), px + (j - 3) * (4 + q * 50) - s / 2, py - 2 - q * 14 - s / 2, s, s); } X.globalAlpha = 1; }
  scDante(x, y, 1, go <= 0 || go >= 1 ? "land" : "jump", go <= 0 ? 0.6 : go >= 1 ? 0 : go * 3, 0.95, { wind: 0.3 + 0.5 * Math.sin(go * Math.PI), rim: "#ffc0a0" }); X.restore();
  for (let q = 0; q < 16; q++) { const v = (t * 0.6 + q * 47) % 300; glow(((q * 83 + Math.sin(t / 40 + q) * 20) % W), H - v, 3 + q % 3, "#ff9040", 0.7 * (1 - v / 300)); }
}

// ---------- on Geryon's back ----------
function paintShaft(c) {   // a piece of the wall of the abyss; it repeats every 540 units
  const r = wRng(77); c.fillStyle = "#130a12"; c.fillRect(0, 0, W, 540);
  for (let i = 0; i < 27; i++) { const y = i * 20; for (const o of [0, 540, -540]) { const q = wRng(i * 9); c.fillStyle = ["#24131e", "#1c0f1a", "#2e1822"][i % 3]; c.beginPath(); c.moveTo(0, y + o); for (let x = 0; x <= W; x += 24) c.lineTo(x, y + o + Math.sin(x / 76 + i) * 7 + q() * 7); for (let x = W; x >= 0; x -= 24) c.lineTo(x, y + o + 13 + Math.sin(x / 76 + i) * 7 + q() * 6); c.fill(); } }
  for (let i = 0; i < 26; i++) { const x = 60 + r() * 380, y = 12 + r() * 516; wEll(c, "#070406", x, y, 5 + r() * 12, 4 + r() * 7); if (r() < 0.4) { c.fillStyle = "#ffb060"; c.fillRect(x - 1, y - 1, 1.6, 2); } }
}
function geryonWay(t, u) {
  const fall = t * 3.1, z = clamp01((u - 0.55) / 0.45), a = 0.6 + u * Math.PI * 3.1, far = Math.sin(a), k = (0.62 + 0.24 * far) * GER_K, x = 240 + Math.cos(a) * 128, y = 128 + far * 26 + Math.sin(t / 27) * 7, f = -Math.sin(a) >= 0 ? 1 : -1;
  const wall = sPic("shaft", W, 540, paintShaft, 1.5), o = fall % 540; for (let q = -o; q < H; q += 540) X.drawImage(wall, 0, q, W, 540.5);
  // the river of blood falls beside them
  const red = sPic("bloodfall", 60, 270, c => { const r = wRng(3); c.fillStyle = wFall(c, 0, 0.1, [[0, "#8a1018"], [0.1, "#8a1018"]]); c.fillRect(6, 0, 48, 270); for (let i = 0; i < 70; i++) { const v = r(); c.fillStyle = ["#5a0810", "#c8202a", "#ff6a50", "#7a0c14"][(v * 4) | 0]; const y = r() * 270, h = 20 + r() * 70, a = 4 + r() * 50, w = 1 + r() * 2.4; c.fillRect(a, y, w, h); c.fillRect(a, y - 270, w, h); } }, 1.5);
  const v = (t * 7) % 270; X.globalAlpha = 0.9; X.drawImage(red, 18, v - 270, 60, 270.5); X.drawImage(red, 18, v, 60, 270.5); X.globalAlpha = 1; glow(48, 130, 130, "#ff3020", 0.24);
  // far below, the ditches of Malebolge grow into sight
  if (z > 0) { X.save(); X.globalAlpha = clamp01(z * 1.6); for (let i = 7; i >= 0; i--) { const w = (26 + i * 34) * (0.25 + z * 1.7), yy = 268 + 26 * (1 - z) - i * 1.5; X.fillStyle = i % 2 ? "#0c2a26" : "#174a40"; X.beginPath(); X.ellipse(250, yy, w, w * 0.24, 0, 0, 7); X.fill(); X.strokeStyle = "#5ac8a0"; X.lineWidth = 0.8; X.stroke(); } X.restore(); glow(250, 268, 90 + 170 * z, "#40e0a0", 0.4 * z); }
  streaks(26, 30, 0.6, -9, "#c8a0a8", 0.2, 1, 3, 0);
  X.save(); if (far < 0) X.globalAlpha = 0.86 + far * 0.2; const fr = (t / 9 | 0) % 4, bob = [0, -1.5, -3, -1.2][fr];
  scDante(x - f * 9 * k, y - 41 * k + bob, f, "guard", 0, k * 0.78, { wind: 1, rim: "#ffc8b8" });   // he sits between the wings, behind the great head
  dsGer(mkGer("fly", fr), x, y + 40 * k, f, k); X.restore();
}

// ---------- in the hand of Antaeus ----------
function paintHand(c) {   // a palm turned upwards, the arm reaching off to the upper right; the middle of the palm is the origin
  const L = [AN_C.skDk, AN_C.skMd, AN_C.sk], D = ["#2c3052", AN_C.skDk, AN_C.skMd];
  anBone(c, 60, 14, 250, -190, 62, 92, L); anCracks(c, 70, 4, 236, -176, 60, 5);
  anBone(c, -52, 4, -84, -26, 19, 17, D); anBone(c, -84, -26, -78, -58, 17, 12, D);                                             // the farthest finger
  anEl(c, 8, 16, 74, 25, -0.06, L[0]); anEl(c, 6, 10, 70, 19, -0.06, L[1]); anEl(c, 2, 4, 58, 11, -0.05, L[2]);
  for (const [x, y, x1, y1, x2, y2, w] of [[-56, 12, -98, -8, -100, -42, 21], [-50, 22, -96, 10, -108, -24, 22], [-38, 30, -82, 30, -104, 0, 21]]) { anBone(c, x, y, x1, y1, w, w - 2, L); anBone(c, x1, y1, x2, y2, w - 3, w - 8, L); anEl(c, x2, y2 - 3, 4.4, 5.6, 0.2, "#3b3d5e"); anCracks(c, x, y, x1, y1, w - 4, x); }
  anBone(c, 34, 6, 20, -34, 24, 18, L); anBone(c, 20, -34, 2, -52, 17, 11, L); anEl(c, 0, -54, 5, 5.4, 0.5, "#3b3d5e");   // the thumb
  for (const s of [[-30, 2, 40, 0], [-44, 8, 20, 12]]) wLine(c, AN_C.crk, 1, s);
}
function handWay(t, u) {
  const down = clamp01(u / 0.66), e = 1 - Math.pow(1 - down, 2.2), up = clamp01((u - 0.84) / 0.16), hx = 232 + Math.sin(t / 60) * 5 * (1 - e), hy = -70 + e * 256 - up * up * 300, T = 400;
  X.drawImage(waySky("h", [[0, "#02040a"], [110, "#0c2038"], [200, "#2a628c"], [H, "#6ab0d8"]]), 0, 0, W, H); waySlide(wayTile(8, "far"), -200, 214);
  X.save(); X.globalAlpha = 0.95; const g = sPic("titan", 300, 330, c => { c.translate(150, 326); wGiant(c, 0, 0, 5, "#0b1a30", "#3a78a8", -1); }, 1.5); X.drawImage(g, 236, -96, 300, 330); X.restore();   // he bends down out of the dark
  drawFog("#a8d8f0", 150, 90, 0.4, 0.4, 0);
  X.drawImage(sPic("ice", TW, 90, c => { c.translate(0, -G); WC[8].earth(c, wRng(9), 1); }, 1.5), -180, 214, TW, 90); X.fillStyle = "#dff4ff"; X.fillRect(0, 213, W, 1.6);
  streaks(40, 5, -2.2, 3.2, "#ffffff", 0.6, 1.3, 2, 0);
  const off = clamp01((u - 0.7) / 0.13), dx = hx - 6 - off * 96, dy = off <= 0 ? hy + 3 : off < 0.32 ? hy + 3 - Math.sin(off / 0.32 * Math.PI) * 14 + (214 - hy - 3) * (off / 0.32) : 214;
  X.globalAlpha = 0.4 * e; wEll(X, "#04101c", hx + 6, 216, 90 * e, 5); X.globalAlpha = 1;
  const hand = sPic("hand", 400, 280, c => { c.translate(130, 214); paintHand(c); }, 2);
  X.drawImage(hand, hx - 130, hy - 214, 400, 280);
  scDante(dx, dy, off > 0 ? -1 : 1, off <= 0 ? "guard" : off < 0.32 ? "jump" : off < 1 ? "walk" : "idle", off <= 0 ? 0 : off < 0.32 ? 1 + off * 4 : off < 1 ? walkFr(off * 96) : idleFr(), 1, { wind: 0.4, rim: "#e6f7ff" });
  if (e > 0.98 && up <= 0) { const q = Math.max(0, t - 0.66 * T); if (q < 50) for (let i = 0; i < 9; i++) { const s = 10 + q * 0.7; X.globalAlpha = clamp01(0.5 - q / 100); X.drawImage(puff("#d8f0ff"), hx + (i - 4) * (12 + q * 0.7) - s / 2, 208 - s / 2, s, s); } X.globalAlpha = 1; }
}

// ---------- the nine ways ----------
const WAY = [
  { T: 460, say: "Charon rows him over the Acheron. “Give up all hope of seeing the sky.”", draw: (t, u) => boatWay(t, u, {
    x0: 172, x1: 262, v: 1.15, w: ["#16222c", "#4c606c", "#a8bcc4"], b: ["#2b2a2c", "#6d6a66", "#131214"], fog: "#93a4aa", lamp: "#c8b0ff", wind: 0.35, rim: "#dce8f4",
    sky: [[0, "#06090f"], [70, "#141d28"], [120, "#33424f"], [154, "#6c7f8a"]], man: { robe: "#15181d", lit: "#4a5661", skin: "#8d8678", beard: "#d8dcd8", eye: "#ff6a20", oar: "#5a5148" },
    far(t, u, d, hz) {
      waySlide(wayTile(0, "far"), 340 - 420 + (1 - u) * 90, hz + 3, clamp01((u - 0.2) * 1.7));
      const bank = sPic("bank", 620, 60, c => { const r = wRng(12); wPoly(c, "#1c262e", [0, 60, 0, 40, 380, 42, 470, 50, 620, 58, 620, 60]); for (let i = 0; i < 96; i++) { const x = r() * 440, q = r(); wShade(c, x, 43 + r() * 10, 13 + r() * 9, q < 0.45 ? "reach" : q < 0.75 ? "walk" : "curl", ["#25313a", "#3a4953", "#4e5f69"][(r() * 3) | 0], r() < 0.7 ? 1 : -1); } });
      X.drawImage(bank, -40 - d * 0.62, hz - 50, 620, 60);   // those who still wait on the other shore
    } }) },
  { T: 460, say: "Stairs cut into the rock lead down to where the wind begins.", draw: (t, u) => stairWay(t, u, {
    seed: 11, wind: 0.4 + u * 0.6, rim: "#ffd6ea", glow: "#d04a86", rock: ["#a996a8", "#5d4a60", "#36263c", "#170c1c"], ring: "#3a1c3e", ringLit: "#8a4a7c", spark: "#ffc7dc", sky: [[0, "#26323e"], [200, "#3c2a48"], [430, "#8a2e68"], [620, "#cf6a90"]],
    extra(c, r) { for (const [x, y] of [[446, 176], [34, 306]]) { c.fillStyle = "#170c1c"; c.fillRect(x - 1, y - 40, 2, 86); wPoly(c, "#8a2456", [x + 1, y - 38, x + 22, y - 34, x + 18, y - 22, x + 25, y - 10, x + 12, y - 4, x + 14, y + 6, x + 1, y + 2]); } },
    back(t, u, cy) { for (let i = 0; i < 9; i++) { const a = t / 48 + i * 0.7, x = 240 + Math.cos(a) * 170, y = 330 + i * 22 - cy + Math.sin(a) * 26, cv = sPic("pair", 90, 44, c => { c.translate(58, 20); wDrift(c, "#c87aa4", -3, 5, 1, 0.1); wDrift(c, "#ffe0ee", 0, 0, 1, -0.05); }); X.save(); X.translate(x, y); X.scale(Math.sin(a) > 0 ? -0.55 : 0.4, 0.5); X.globalAlpha = 0.7; X.drawImage(cv, -58, -20, 90, 44); X.restore(); } },
    front(t, u) { streaks(50, 60, 11, -1, "#ffd0e4", 0.1 + 0.34 * u, 1, 7, 0); } }) },
  { T: 400, say: "The storm that carries the lovers lets go of him, and it begins to rain.", draw: fallWay },
  { T: 460, say: "Down the great stair, past the gold that nobody spends.", draw: (t, u) => stairWay(t, u, {
    seed: 33, wind: 0.3, rim: "#fff2c0", glow: "#ffb030", rock: ["#ffe08a", "#96702a", "#4f3913", "#1e1304"], ring: "#3a2608", ringLit: "#a87a28", spark: "#ffe39a", sky: [[0, "#23240e"], [180, "#3a2a0a"], [420, "#8a5a18"], [620, "#e0a83c"]],
    extra(c, r) { for (let i = 0; i < 240; i++) { const k = (r() * 3) | 0, q = r(), [a, b] = STAIR[k], [x, y] = STAIR[k + 1]; wEll(c, r() < 0.5 ? "#ffe08a" : "#c08a24", a + (x - a) * q, b + (y - b) * q - 0.6 - r() * 1.4, 2, 1.1); } for (const [x, y] of [[450, 222], [30, 352]]) { wEll(c, "#c08a24", x, y - 3, 26, 9); for (let i = 0; i < 60; i++) wEll(c, r() < 0.5 ? "#ffe9a8" : "#a8781f", x + (r() - 0.5) * 48, y - r() * 11, 2, 1.1); wPoly(c, "#d9a53a", [x - 6, y - 24, x + 6, y - 24, x + 3, y - 14, x + 1, y - 10, x - 1, y - 10, x - 3, y - 14]); } },
    live(t) { for (let i = 0; i < 12; i++) { const y = (t * (2 + i % 3) + i * 71) % 660, x = 90 + (i * 67) % 310, w = Math.abs(Math.cos(t / 7 + i)) * 2.6 + 0.4; wEll(X, "#ffe08a", x, y, w, 2.6); } } }) },
  { T: 460, say: "A dark spring boils over the edge and shows him the way.", draw: (t, u) => stairWay(t, u, {
    seed: 44, wind: 0.3, rim: "#ffd9c4", glow: "#e04a20", rock: ["#b87a60", "#5c3428", "#321a16", "#120707"], ring: "#3a1612", ringLit: "#8a3a28", spark: "#ff9a5a", sky: [[0, "#4a3410"], [160, "#3a1a0e"], [420, "#7a2414"], [620, "#d2552a"]],
    extra(c, r) { for (let k = 0; k < 3; k++) { const [a, b] = STAIR[k], [x, y] = STAIR[k + 1]; for (let i = 0; i < 60; i++) { const q = r(); c.fillStyle = r() < 0.6 ? "#0c1010" : "#3a4a48"; c.fillRect(a + (x - a) * q, b + (y - b) * q + 2 + r() * 5, 6 + r() * 8, 1.4); } } },
    live(t) {   // the water beside the steps: it pours from landing to landing
      for (const [x, y0, y1] of [[446, 60, 222], [30, 222, 352], [446, 352, 474]]) { X.fillStyle = "#0c1414"; X.fillRect(x - 9, y0, 18, y1 - y0); for (let i = 0; i < 9; i++) { const l = 16 + (i * 7) % 14, y = y0 + (t * (4.4 + i % 3) + i * 37) % (y1 - y0 + l) - l, a = Math.max(y0, y), b = Math.min(y1, y + l); if (b > a) { X.fillStyle = i % 3 ? "#4e6460" : "#b8ccc4"; X.fillRect(x - 8 + i * 1.9, a, 1.3, b - a); } } for (let i = 0; i < 5; i++) { const q = (t / 46 + i / 5) % 1, s = 10 + q * 26; X.globalAlpha = 0.34 * (1 - q); X.drawImage(puff("#c8b8a8"), x + Math.sin(i * 2 + t / 20) * 9 - s / 2, y1 - 4 - q * 30 - s / 2, s, s); } X.globalAlpha = 1; } } }) },
  { T: 430, say: "Phlegyas drives his boat over the Styx, toward the red towers of Dis.", draw: (t, u) => boatWay(t, u, {
    x0: 150, x1: 250, v: 2.5, w: ["#170c0c", "#6a2a1e", "#e08050"], b: ["#2a1512", "#8a4a34", "#0e0606"], fog: "#d2552a", lamp: "#ff8a30", wind: 0.8, rim: "#ffd0b0", dead: "#5a2c24",
    sky: [[0, "#120406"], [60, "#3a0c0c"], [120, "#8a2414"], [154, "#e0602c"]], man: { robe: "#4a0c10", lit: "#a83020", skin: "#b07858", eye: "#ffb040", oar: "#6a4030" },
    far(t, u, d, hz) {
      const k = 0.9 + u * u * 0.9, town = sPic("dis", 360, 130, c => { const r = wRng(5); for (let i = 0; i < 15; i++) { const x = 14 + i * 24 + r() * 8, h = 40 + r() * 34 + (i % 4 === 1 ? 26 : 0); wTower(c, x, 130, 13 + r() * 7, h, "#3a0c0a", "#b8401c", "#ffd070", i % 4 === 1 ? 0 : i % 3 ? 1.2 : 0); } c.fillStyle = "#2c0808"; c.fillRect(0, 96, 360, 34); for (let x = 0; x < 360; x += 9) c.fillRect(x, 91, 5, 6); c.fillStyle = "#b8401c"; c.fillRect(0, 96, 360, 1.2); wPoly(c, "#120303", [164, 130, 164, 108, 180, 98, 196, 108, 196, 130]); });
      glow(300, hz, 190 * k, "#ff7030", 0.5); X.drawImage(town, 300 - 180 * k, hz + 2 - 130 * k, 360 * k, 130 * k);
      for (const [a, b] of [[41, 60], [137, 62], [233, 58], [329, 64]]) flame(300 + (a - 180) * k, hz + 2 - (130 - b * 0.42) * k * 0.78, 13 * k, "fire", a);   // signal fires, one answering another
    },
    near(t, u, d, hz) { for (let i = 0; i < 9; i++) { const s = 0.6 + (i % 4) * 0.22, x = ((i * 131 - d * s * 1.2) % 600 + 600) % 600 - 50, y = hz + 12 + s * 34; wShade(X, x, y + 6 + Math.sin(t / 19 + i) * 3, 22 * s + 8, "reach", "#1c0a08", i % 2 ? 1 : -1, 1.1); X.fillStyle = "#170c0c"; X.fillRect(x - 12, y + 2, 26, 12 * s); } } }) },
  { T: 432, say: "Where the mountain broke on the day the earth shook, a path of rubble leads down.", draw: rubbleWay },
  { T: 440, say: "On Geryon’s back, round and round, down through the empty air.", draw: geryonWay },
  { T: 400, say: "Antaeus bends down and sets him on the ice, as lightly as a man puts down a cup.", draw: handWay },
];
const wayName = c => `Circle ${RM[c]} · ${CI[c][0]}`;
// Plays the road into the circle of trial nx, if a new circle begins there, and then goes on with then().
function goDown(nx, then) {
  if (seOn()) { if (nx === 1) seOpening(then); else if (st === "title") then(); else triggerTransition(then); return; }   // no road cards: only the first, where the Angel comes down
  const c = ((nx - 1) / 10) | 0, show = SET.way ?? 2, go = () => wayPlay(c, then);
  if ((c === ci && nx > 1) || !show || (show === 1 && (STATS.ways || [])[c])) { if (st === "title") then(); else triggerTransition(then); return; }
  if (st === "title") { go(); trans = 14; transNext = null; } else triggerTransition(go);   // nothing to fade out of on the title screen
}
function wayPlay(c, then) {
  STATS.ways = STATS.ways || []; STATS.ways[c] = 1; lastWay = c;
  const q = WAY[c]; playScene([{ T: q.T, say: q.say, by: wayName(c), draw: q.draw, step: waySound(c) }], then);
}
let lastWay = 0;
function waySound(c) {   // what is heard on the road
  return t => {
    if (c === 0 || c === 5) { if (t % 151 === 30) SFX.creak(); if (t % 151 === 62) SFX.oar(); }
    else if (c === 1 || c === 3 || c === 4) { if (t % 12 === 0) SFX.step(); if (c === 3 && t % 47 === 0) SFX.coin(); }
    else if (c === 2) { if (t === 4) SFX.turn("gale"); if (t === 337) SFX.land(); }
    else if (c === 6) { if (t % 48 === 42) { SFX.land(); } }
    else if (c === 7) { if (t % 36 === 8) SFX.roll(); }
    else if (t === 4 || t === 264) SFX.turn(t === 4 ? "groan" : "fall");
  };
}
