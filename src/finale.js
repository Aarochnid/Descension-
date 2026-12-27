// ===== The end of the way: four of them =====
// What Dante spared and what he took decides which one he is given (tale.d in src/story.js; 16 decisions, m kind ones and t others):
//   hand    he reached out to Argenti both times, m is at least 12, and the Book of Life is whole
//   throne  he took at least 10, or far more than he gave
//   stars   he gave more than he took, and at least 6
//   shade   anything else
const ENDS = {
  hand: { n: "THE OPEN HAND", l: "That night, nobody was left lying on the bridge." },
  stars: { n: "THE STARS", l: "He gave more than he took, and was given a light for it." },
  throne: { n: "THE THRONE", l: "He took more than he could carry." },
  shade: { n: "THE SHADE", l: "Never judged, and never seen again." }
};
function endOf() {
  const { m, t } = taleTally(); if (tale.d.argenti > 0 && tale.d.tree > 0 && m >= 12 && fragments.length >= 9) return "hand";
  return t >= 10 || t >= 5 && t > 2 * m ? "throne" : m >= 6 && m > t ? "stars" : "shade";
}

// ---------- places of the living and of nobody ----------
const starsAt = (c, seed, n, y1, a = 1) => { const r = wRng(seed); for (let i = 0; i < n; i++) { const x = r() * CUT_W, y = r() * r() * y1, s = r() ** 5 * 2.6 + 0.8; c.globalAlpha = a * (0.55 + r() * 0.45); wEll(c, r() < 0.2 ? "#ffe8c0" : "#e8f2ff", x, y, s, s); if (s > 2) { c.fillRect(x - s * 2.4, y - 0.35, s * 4.8, 0.7); c.fillRect(x - 0.35, y - s * 2.4, 0.7, s * 4.8); } } c.globalAlpha = 1; };
function paintClimb(lights) {   // the way up, seen from below: a stair around a well, and a few stars in its mouth
  const X0 = 306, Y0 = 86, at = (i, s = 1) => { const a = 2.5 + i * 0.41, R0 = 238 * Math.pow(0.934, i) * s; return [X0 + Math.cos(a) * R0 * 1.22, Y0 + Math.sin(a) * R0 * 0.86 + R0 * 0.2, R0]; };
  return [c => {
    c.fillStyle = "#05060c"; c.fillRect(0, 0, CUT_W, CUT_H); const r = wRng(71);
    for (let i = 0; i < 17; i++) { const R0 = 330 * Math.pow(0.82, i), u = i / 16, P = []; for (let j = 0; j < 40; j++) { const a = j / 40 * 6.283, q = R0 * (0.95 + r() * 0.1); P.push(X0 + Math.cos(a) * q * 1.22, Y0 + Math.sin(a) * q * 0.86 + R0 * 0.2); } const g = c.createLinearGradient(X0 - R0, Y0 + R0, X0 + R0 * 0.6, Y0 - R0); g.addColorStop(0, mixHex("#3a3440", "#a8c0dc", u)); g.addColorStop(0.5, mixHex("#1c1a26", "#5a7490", u)); g.addColorStop(1, "#08080e"); wPoly(c, g, P); }
    wEll(c, "#0c1a34", X0, Y0 + 4, 17, 12); fSpot(c, X0, Y0 + 4, 74, "#a8c8f0", 0.55); for (const [x, y, s] of [[-6, 0, 1.4], [4, 5, 1.1], [1, -4, 0.9], [8, 0, 1]]) wEll(c, "#ffffff", X0 + x, Y0 + 4 + y, s, s);
  }, c => {
    for (let i = 46; i >= 0; i--) { const [x, y, R0] = at(i), [x2, y2] = at(i + 1), h = R0 * 0.075 + 1.4, k = R0 / 238; wPoly(c, "#0a0910", [x, y, x2, y2, x2, y2 + h * 2.4, x, y + h * 2.4]); wPoly(c, mixHex("#a8c0dc", "#7a6e78", k), [x, y, x2, y2, x2 + (X0 - x2) * 0.13, y2 + (Y0 + 4 - y2) * 0.1, x + (X0 - x) * 0.13, y + (Y0 + 4 - y) * 0.1]); fLine(c, "#f0f6ff", 0.6 + k * 1.2, [x, y, x2, y2]); }
    (lights || []).forEach((col, i) => { const j = 5 + i * (34 / Math.max(1, lights.length - 1)), [x, y, R0] = at(j, 0.95), k = R0 / 238; fSpot(c, x, y - 16 * k, 46 * k + 12, col, 0.95); wShade(c, x, y + 1, 46 * k + 4, "reach", "#0a0a10", x < X0 ? 1 : -1, 1.5); wShade(c, x, y + 1, 46 * k + 4, "reach", mixHex(col, "#ffffff", 0.3), x < X0 ? 1 : -1, 0.8); wEll(c, "#ffffff", x + (x < X0 ? 1 : -1) * 15 * k, y - 42 * k, 2.6 * k + 1, 2.6 * k + 1); });
  }, c => { placeDante(c, 96, 268, 1, 82, "#a8c0dc", "walk", 2); placeVeil(c); }];
}
function paintStars() {   // the shore on the other side of the world
  return [c => {
    const g = c.createLinearGradient(0, 0, 0, 178); g.addColorStop(0, "#081230"); g.addColorStop(0.6, "#1c3a6c"); g.addColorStop(1, "#6a90b8"); c.fillStyle = g; c.fillRect(0, 0, CUT_W, 178); for (let i = 0; i < 26; i++) { const u = i / 25; fSpot(c, 20 + u * 470, 128 - u * 118 + Math.sin(u * 9) * 8, 34, "#a8c4ec", 0.2); } starsAt(c, 81, 300, 172);
  }, c => {
    fShape(c, fFall(c, 300, 0, 480, 0, "#6a88a8", "#1c2c48"), [[286, 178], [316, 150, 322, 132, 346, 126], [350, 108, 366, 104, 372, 92], [376, 78, 392, 76, 396, 62], [404, 76, 418, 80, 420, 94], [428, 106, 442, 108, 446, 126], [470, 134, 478, 156, 500, 178]]); for (const [x, y, w] of [[346, 126, 100], [372, 93, 49], [322, 150, 152]]) fLine(c, "#c8dcf4", 1.3, [x, y, x + w / 2, y + 5, x + w, y]);
    const g = c.createLinearGradient(0, 176, 0, 250); g.addColorStop(0, "#88aed0"); g.addColorStop(1, "#0c1c3c"); c.fillStyle = g; c.fillRect(0, 176, CUT_W, 110); const r = wRng(83); for (let i = 0; i < 120; i++) { const v = r(), y = 178 + v * v * 66, w = 8 + v * 46; x = r() * CUT_W; fLine(c, r() < 0.45 ? "#d8ecff" : "#12244a", 0.7 + v * 1.4, [x - w, y, x + w, y]); }
  }, c => {
    fShape(c, fFall(c, 0, 216, 0, CUT_H, "#4c5c50", "#080c0c"), [[0, 222], [90, 214, 210, 220, 300, 236], [390, 250, 460, 252, CUT_W, 262], [CUT_W, CUT_H], [0, CUT_H]]); const r = wRng(85); for (let i = 0; i < 90; i++) { const x = r() * 330, y = 226 + r() * 50, h = 12 + r() * 24; fLine(c, r() < 0.4 ? "#c8dcc0" : "#2c4438", 1.1, [x, y, x + 2, y - h * 0.6, x + 7 + r() * 5, y - h]); }
    placeDante(c, 158, 232, 1, 92, "#c8dcf4"); placeVeil(c);
  }];
}
function paintThrone(taken) {   // the chair at the bottom of the world is empty, and then it is not
  const I = ["#0c1c34", "#5a8cb8", "#e8f8ff"];
  return [c => { duelGround(8, 0.9)(c); const r = wRng(91); for (let i = 0; i < 24; i++) { const x = i * 22 + r() * 14, h = 20 + r() * 80; wPoly(c, i % 2 ? "#1c3a5c" : "#2c5478", [x - 12, 222, x + r() * 6, 222 - h, x + 14, 222]); wLine(c, "#a8d4f0", 0.9, [x - 12, 222, x + 3, 222 - h]); } },
  c => { if (!taken) return; const r = wRng(92); for (const f of [-1, 1]) for (let k = 0; k < 3; k++) { c.save(); c.translate(254 + f * 26, 104 + k * 24); c.scale(f, 1); c.rotate(-0.5 + k * 0.42); for (let i = 0; i < 15; i++) leaf(c, ["#3a3444", "#8c84a0", "#d8d0e8"][(r() * 3) | 0], i * 11, -6 + Math.sin(i * 0.3) * -10, 0.5 + i * 0.03, 40 + i * 2.6, 0.1); fLine(c, "#d8d0e8", 3, [0, 0, 80, -26, 168, -8]); c.restore(); } },
  c => {
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#4a7ca4" : "#6a9cc4"; c.fillRect(254 - 118 + i * 17, 238 - i * 11, 236 - i * 34, 12); c.fillStyle = "#e8f8ff"; c.fillRect(254 - 118 + i * 17, 238 - i * 11, 236 - i * 34, 1.5); }
    fShape(c, fFall(c, 320, 0, 190, 0, I[2], I[1], I[0]), [[206, 196], [200, 92], [214, 50, 236, 34, 254, 8], [272, 34, 294, 50, 308, 92], [302, 196]]); fShape(c, "#0a1626", [[220, 192], [216, 100], [230, 66, 254, 46], [278, 66, 292, 100], [288, 192]]); fSpot(c, 254, 120, 66, "#8cd0ff", 0.55);
    if (taken) { cutFigure(c, DANTE("front", 0), 254, 198, 1, 104, { l: 1, lit: "#d8f4ff", rim: "#8cd0ff", dim: 0.55 }); for (const s of [-1, 1]) wEll(c, "#c8f0ff", 254 + s * 3.4, 119, 1.8, 1.3); } else fShape(c, fFall(c, 0, 176, 0, 200, I[2], I[1]), [[216, 200], [222, 178], [286, 178], [292, 200]]); c.fillStyle = "#7ab0d8"; for (const s of [-1, 1]) { c.fillRect(254 + s * 40 - 10, 150, 20, 50); c.fillStyle = "#e8f8ff"; c.fillRect(254 + s * 40 - 12, 148, 24, 3); c.fillStyle = "#7ab0d8"; }
    const r = wRng(93); if (!taken) { for (const [x, y, w, h] of [[150, 236, 26, 9], [170, 232, 14, 8], [132, 238, 12, 6]]) shadeUnder(c, x, w, 0.5, y); placeDante(c, 118, 238, 1, 88, "#d8f4ff"); } else for (let i = 0; i < 15; i++) { const x = 212 + i * 6, h = 22 + r() * 34; wPoly(c, i % 2 ? "#a8d4f0" : "#5a8cb8", [x - 7, 206, x, 206 - h, x + 8, 206]); wLine(c, "#ffffff", 1, [x - 7, 206, x, 206 - h]); } placeVeil(c);
  }];
}
const figRobe = (c, x, y, s, col, lit, f, up) => { aRobe(c, x, y, s * 1.09, "#120a0a", "#120a0a", f, up); aRobe(c, x, y, s, col, lit, f, up); wEll(c, "#e8c0a0", x + f * 1.4 * s, y - 43 * s, 3 * s, 3.8 * s); };
function paintStreet() {   // Florence, on a market day
  return [c => { const g = c.createLinearGradient(0, 0, 0, GRD); g.addColorStop(0, "#d8b070"); g.addColorStop(1, "#fff0c8"); c.fillStyle = g; c.fillRect(0, 0, CUT_W, CUT_H); fSpot(c, 268, 120, 150, "#ffffff", 0.7);
    for (const [x, w, h, k] of [[196, 26, 150, 0.6], [236, 20, 112, 0.7], [300, 24, 134, 0.7], [334, 30, 168, 0.55]]) wTower(c, x, GRD, w, h, mixHex("#b87c4c", "#fff0c8", k), mixHex("#fff0c8", "#ffffff", 0.4), "#6a4028", 0); },
  c => { const r = wRng(101); for (const [x, w, h, B, L] of [[20, 96, 236, "#8a5030", "#d89a68"], [112, 62, 182, "#a86a40", "#e8b484"], [486, 96, 246, "#7a4630", "#c88860"], [402, 66, 196, "#9c6038", "#e0a878"]]) { c.fillStyle = B; c.fillRect(x - w / 2, GRD - h, w, h); c.fillStyle = L; c.fillRect(x < 254 ? x + w / 2 - 3 : x - w / 2, GRD - h, 3, h); for (let yy = 20; yy < h - 40; yy += 40) for (let q = -w / 2 + 14; q < w / 2 - 8; q += 24) { c.fillStyle = "#2c1410"; c.beginPath(); c.moveTo(x + q - 5, GRD - h + yy + 20); c.lineTo(x + q - 5, GRD - h + yy + 5); c.arc(x + q, GRD - h + yy + 5, 5, Math.PI, 0); c.lineTo(x + q + 5, GRD - h + yy + 20); c.fill(); if (r() < 0.4) { c.fillStyle = "#c03830"; c.fillRect(x + q - 6, GRD - h + yy + 20, 12, 9 + r() * 8); } } }
    const e = c.createLinearGradient(0, GRD, 0, CUT_H); e.addColorStop(0, "#d8a878"); e.addColorStop(1, "#4a2c1c"); c.fillStyle = e; c.fillRect(0, GRD, CUT_W, 80); for (let i = 0; i < 11; i++) fLine(c, "#8a5c3c", 1, [254 + (i - 5) * 26, GRD, 254 + (i - 5) * 92, CUT_H]);
    for (const [x, w, a, b] of [[110, 64, "#c02c30", "#ffe8c0"], [408, 74, "#2c6a5c", "#fff0c8"]]) { for (const s of [-1, 1]) { c.fillStyle = "#5a3420"; c.fillRect(x + s * w * 0.46 - 1.5, GRD - 56, 3, 62); } c.fillStyle = "#6a4028"; c.fillRect(x - w / 2, GRD - 20, w, 24); for (let i = 0; i < 8; i++) wPoly(c, i % 2 ? a : b, [x - w / 2 + i * w / 8, GRD - 56, x - w / 2 + (i + 1) * w / 8, GRD - 56, x - w * 0.62 + (i + 1) * w * 0.155, GRD - 40, x - w * 0.62 + i * w * 0.155, GRD - 40]); for (let i = 0; i < 11; i++) wEll(c, ["#e8902c", "#c83028", "#8aa83c"][i % 3], x - w * 0.42 + i * w * 0.084, GRD - 22, 3.4, 3.4); } },
  c => { for (const [x, y, s, col, l, f, up] of [[168, GRD + 2, 1.16, "#3a5a8a", "#a8c8f0", 1, 0], [196, GRD + 4, 1.1, "#a83038", "#ff9a80", -1, 1], [318, GRD + 2, 1.14, "#4a7a4c", "#b8e0a0", -1, 0], [346, GRD + 6, 1.24, "#c08a30", "#ffe0a0", -1, 0], [452, GRD + 22, 1.6, "#5a2c4c", "#d08ab8", -1, 0], [60, GRD + 24, 1.7, "#7a3420", "#ffa878", 1, 0]]) { shadeUnder(c, x, 20 * s, 0.5, y); figRobe(c, x, y, s, col, l, f, up); }
    cutFigure(c, DANTE("walk", 3), 256, GRD + 18, 1, 92, { l: 1, lit: "#ffffff", a: 0.36, dim: 0.1 }); placeVeil(c); }];
}
function figBea(c, x, y, h, f) { c.save(); c.translate(x, y); c.scale(h / 50 * f, h / 50); shadeUnder(c, 0, 14, 0.5, 0); fShape(c, "#120c0c", [[-12, 1], [-9, -22, -8, -38, -5, -44], [0, -54, 6, -46], [8, -34, 9, -18, 13, 1]]); fShape(c, fFall(c, 10, 0, -10, 0, "#ff8a70", "#a82430"), [[-6, 0], [-5, -20, -4, -36], [4, -38], [7, -18, 10, 0]]); fShape(c, "#4c8a58", [[-11, 0], [-9, -20, -7, -38], [-1, -39], [-2, -18, -3, 0]]); fShape(c, "#fffdf4", [[-8, -20], [-9, -36, -6, -47, 1, -49], [5, -48, 5, -44], [0, -44, -1, -36, -2, -22]]); wEll(c, "#f4d0b4", 2.4, -43.4, 3, 3.6); fLine(c, "#7ab060", 1.6, [-4, -47, 1, -50, 5, -46.6]); c.restore(); }
function paintBridge(dawn) {   // the bridge in Florence: that night, and the morning after it
  const K = dawn ? { sky: ["#6a7cb0", "#f0a890", "#fff0c0"], B: "#6a4c5c", L: "#ffd0a0", w: ["#c89aa8", "#4c4468"], st: "#a87c74", sl: "#ffe0b8", sd: "#4a3440", win: "#ffe8a0" } : { sky: ["#060a1c", "#18284c", "#3a5478"], B: "#141a30", L: "#5a7098", w: ["#4a6488", "#0a1024"], st: "#3c4660", sl: "#a8bcdc", sd: "#141a2c", win: "#ffc860" };
  return [c => {
    const g = c.createLinearGradient(0, 0, 0, 180); K.sky.forEach((q, i) => g.addColorStop(i / 2, q)); c.fillStyle = g; c.fillRect(0, 0, CUT_W, 190); if (dawn) fSpot(c, 356, 160, 170, "#fff8d8", 0.9); else { starsAt(c, 111, 130, 130, 0.9); fSpot(c, 128, 52, 70, "#c8dcff", 0.5); wEll(c, "#f4f8ff", 128, 52, 17, 17); wEll(c, "#c0d0e8", 123, 48, 4, 3); wEll(c, "#c0d0e8", 133, 58, 5, 3.4); }
    const r = wRng(113); for (let i = 0; i < 17; i++) { const x = i * 32 + r() * 12, h = 28 + r() * 40 + (i % 5 === 2 ? 58 : 0); wTower(c, x, 176, 15 + r() * 14, h, K.B, K.L, r() < 0.6 ? K.win : K.B, i % 3 ? 0 : 1.1); }
  }, c => {
    const g = c.createLinearGradient(0, 174, 0, CUT_H); g.addColorStop(0, K.w[0]); g.addColorStop(1, K.w[1]); c.fillStyle = g; c.fillRect(0, 174, CUT_W, 120); const r = wRng(115); for (let i = 0; i < 70; i++) { const x = r() * CUT_W, y = 180 + r() * 100, w = 10 + r() * 34; fLine(c, r() < 0.5 ? K.sl : K.sd, 1.1, [x, y, x + w / 2, y + 1.6, x + w, y]); }
    fShape(c, fFall(c, 0, 190, 0, CUT_H, K.st, K.sd), [[-10, 226], [120, 196, 390, 196, 520, 226], [520, CUT_H], [-10, CUT_H]]); for (const x of [78, 254, 430]) { c.fillStyle = K.w[1]; c.beginPath(); c.moveTo(x - 66, CUT_H); c.bezierCurveTo(x - 60, 234, x + 60, 234, x + 66, CUT_H); c.fill(); c.strokeStyle = K.sl; c.lineWidth = 1.6; c.stroke(); }
    c.strokeStyle = K.sl; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-10, 226); c.quadraticCurveTo(120, 196, 254, 203.5); c.quadraticCurveTo(390, 196, 520, 226); c.stroke(); for (let i = 0; i < 34; i++) { const x = 8 + i * 15.4, y = 212 + Math.abs(x - 254) / 254 * 16; fLine(c, K.sd, 1, [x, y, x + 1, y + 9]); }
  }, c => {
    if (dawn) { placeDante(c, 214, 210, 1, 74, K.sl); shadeUnder(c, 168, 26, 0.5, 206); cutFigure(c, () => mkArg(2, "idle", 0), 150, 212, -1, 70, { l: 1, lit: "#fff0e0", rim: "#1a0c10", dim: 0.5 }); figBea(c, 356, 212, 66, -1); } else { placeDante(c, 212, 210, 1, 80, K.sl); shadeUnder(c, 292, 30, 0.6, 206); cutFigure(c, () => mkArg(2, "idle", 0), 296, 211, -1, 80, { l: -1, lit: "#fff0e0", rim: "#a8bcdc", dim: 0.6 }); }
    placeVeil(c);
  }];
}
const faceOff = (light, L, Rr) => [c => { c.fillStyle = mixHex(light[1], "#000000", 0.6); c.fillRect(0, 0, CUT_W, CUT_H); fSpot(c, 250, 120, 240, light[1], 1); fSpot(c, 250, 110, 130, light[0], 0.85); }, c => duelFace(c, Rr), c => { c.save(); c.translate(120, 186); c.scale(1.42, 1.42); L(c); c.restore(); placeVeil(c); }];

// ---------- what is told ----------
// Who holds a light on the way up, and what he sees of them.
const CLIMB = { child: "a lantern", francesca: "two who do not let go of each other", ciacco: "a fat man with a candle", misers: "two men with one lamp", sullen: "a hand out of the mud", farinata: "someone upright in his own fire", pier: "a branch with a leaf on it", ulysses: "a flame with two tips", ugolino: "a face that has thawed", crown: "a queen with her crown on", collar: "a sleeping dog with three heads", gold: "a king with empty hands", argenti: "a hand in a silver cuff", tree: "a tree that knows its name", claw: "a devil who has the way right", chain: "a giant who bends down" };
const CLIMB_C = { crown: "#ff9ad0", collar: "#d0e070", gold: "#ffd860", argenti: "#ff6a6a", tree: "#ff9a70", claw: "#7ae0c0", chain: "#a8e0ff" };
function shotsEnd(id) {
  const A = [taleShot("fall", () => placeAfter(17), "He falls the way he once came, through the ice and out of the light. He was the most beautiful of the angels. Nobody sees him go.", "", { near: 17 }),
    taleShot("turn", () => paintClimb(), "Dante climbs down after him, to the place where down runs out. There the world turns over, and the same road goes up.", "")];
  const day = ["#fff0d0", "#c8885c"], night = ["#a8c4ec", "#2c4470"], say = (k, paint, s, by, who) => taleShot(k, paint, s, by, { who, still: 1, eye: 0 });
  if (id === "stars") {
    const L = Object.keys(CLIMB).filter(k => tale.d[k] > 0), some = L.length > 3 ? [L[0], L[L.length >> 1], L[L.length - 1]] : L, B = () => faceOff(day, FACE.bare, "beatrice");
    A.push(taleShot("lights", () => paintClimb(L.map(k => CLIMB_C[k] || soulOf(k).c)), `It is a long way up, but at every turning somebody holds a light for him: ${some.slice(0, -1).map(k => CLIMB[k]).join(", ")} and ${CLIMB[some[some.length - 1]]}.`, ""), taleShot("stars", paintStars, "Then there is a smell of grass, and of the sea before morning. He comes out, and there they are again: the stars.", ""), say("bea", B, "You are late.", "Beatrice", 1), say("bea", B, "It was a long way round.", "Dante", 0));
  } else if (id === "throne") {
    const T = () => [duelGround(8), c => duelFace(c, "bare"), c => { c.save(); c.translate(96, 186); c.scale(1.28, 1.28); FACE.dante(c, { eye: "#8cd8ff", cloak: ["#060c14", "#1c3448", "#8cc4e8"], red: ["#1c3448", "#5a8cb0", "#d8f4ff"] }); c.restore(); placeVeil(c); }];
    A.push(taleShot("chair", () => paintThrone(0), "But at the bottom of the world stands an empty chair, and his hands are full. It is only to put everything down for a moment that he sits.", ""), taleShot("throne", () => paintThrone(1), "The ice comes up slowly, the way sleep does, first to the knees and then to the chest. The wings take a little longer.", ""), taleShot("next", T, "A long time afterwards somebody comes across the ice, with loud steps, like a man who still expects to leave.", "", { still: 1 }), taleShot("next", T, "You dare walk onto my ice and give me orders?", "The one on the throne", { who: 0, still: 1, eye: "#8cd8ff" }));
  } else if (id === "shade") {
    const B = () => faceOff(day, c => { c.globalAlpha = 0.3; FACE.bare(c); c.globalAlpha = 1; }, "beatrice");
    A.push(taleShot("street", paintStreet, "He comes up in Florence, on a market day. It is louder than he remembered. He says good morning. Nobody answers, and nobody steps aside.", ""), say("bea", B, "On the bridge a woman stops and turns round, as if somebody had called her by her name.", ""), say("bea", B, "Beatrice.", "Dante", 0), say("bea", B, "She listens for a moment longer. Then she goes home. He was never judged, and so there is nowhere that he has to be.", ""));
  } else {
    const N = () => faceOff(night, FACE.bare, "argenti");
    A.push(taleShot("night", () => paintBridge(0), "He opens his eyes on a bridge. It is night, and it is that night. The river goes by underneath. There is no blood on the stones yet.", ""), say("arg", N, "Well, Alighieri? Are you afraid of me?", "Filippo Argenti", 1), say("arg", N, "For a long time. Not any more.", "Dante", 0), say("arg", N, "He lays his sword on the wall of the bridge and holds out his hand. It takes Argenti a while to understand what it is for.", ""), say("arg", N, "You look like a man who has seen Hell.", "Filippo Argenti", 1), say("arg", N, "You were there.", "Dante", 0),
      taleShot("dawn", () => paintBridge(1), "It is getting light. Beatrice is coming over the bridge, and Dante Alighieri, headsman, goes to say good morning to her. He still has a poem to write.", ""));
  }
  return A;
}

// ---------- the last card ----------
let finale = null;   // { id, pic }: how it has ended
function tellEnd(then) {
  if (seOn()) { seEnding(then); return; }
  const id = endOf(), L = shotsEnd(id), fin = pic => { finale = { id, pic }; STATS.ends = STATS.ends || {}; STATS.ends[id] = (STATS.ends[id] || 0) + 1; saveMeta(); unlockAch("end_" + id); then(); };
  finale = finalePic = null; if ((SET.story ?? 1) === 0) { triggerTransition(() => fin(null)); return; }
  const end = L[L.length - 1], was = end.step; end.step = t => { if (was) was(t); const e = SCP["cut|" + end.k]; if (e && cutDone(e)) finalePic = e.out; };
  triggerTransition(() => { playScene(L, () => fin(finalePic)); scene.ci = 8; scene.song = "stars"; });
}
let finalePic = null;   // kept from the last picture when its scene is thrown away
function drawFinale() {
  const E = ENDS[finale.id], a = Math.min(1, winTimer / 50), { m, t } = taleTally(); X.fillStyle = "#050203"; X.fillRect(0, 0, W, H);
  const T = TS(), mid = finale.pic ? 0 : 1;   // the last picture keeps the middle; without one (the story is switched off) the words move together
  if (finale.pic) {
    X.globalAlpha = 0.9; X.drawImage(finale.pic, -14, -8, CUT_W, CUT_H); X.globalAlpha = 1;
    X.drawImage(sPic("finv" + T, 4, H, c => { const g = c.createLinearGradient(0, 0, 0, H), at = (y, q) => g.addColorStop(Math.max(0, Math.min(1, y / H)), "#050203" + q); at(0, "f4"); at(50 * T, "e0"); at(84 * T, "18"); at(H - 104 * T, "18"); at(H - 78 * T, "e4"); at(H, "f8"); c.fillStyle = g; c.fillRect(0, 0, 4, H); }, 1), 0, 0, W, H);
  }
  X.globalAlpha = a; X.textAlign = "center"; X.save(); X.translate(0, mid * 52);
  grow(W / 2, 0, () => { X.fillStyle = "#ffe07a"; X.font = FONT(24); X.fillText(E.n, W / 2, 34); X.fillStyle = "#e8dcc0"; X.font = READ(12); X.fillText(E.l, W / 2, 53, 350); });
  X.translate(0, mid * -86);
  grow(W / 2, H, () => {
  X.fillStyle = "#d8c9a3"; X.font = FONT(9);
  X.fillText(`Spared: ${m} · Taken: ${t} · Book of Life: ${fragments.length} of 9`, W / 2, 200); X.fillText(`Slain: ${STATS.kills} · Bosses: ${STATS.bosses} · Parries: ${STATS.parries}`, W / 2, 212);
  const ids = Object.keys(ENDS), seen = STATS.ends || {}, k = ids.filter(q => seen[q]).length; ids.forEach((q, i) => { const x = W / 2 - 126 + i * 84; X.fillStyle = seen[q] ? q === finale.id ? "#ffe07a" : "#c9a86a" : "#5a4a3c"; X.font = FONT(7.5); X.fillText(seen[q] ? ENDS[q].n : "· · ·", x, 228); X.fillRect(x - 24, 231.5, 48, 0.7); });
  X.fillStyle = "#b8a88a"; X.font = READ(9.5); X.fillText(k < 4 ? `${k} of 4 endings seen. What you spare and what you take decides.` : "You have seen every way it can end.", W / 2, 244);
  X.globalAlpha = a * (0.7 + 0.25 * Math.sin(tm / 20)); X.fillStyle = "#f2d68a"; X.font = FONT(10); X.fillText(`${goOn()}: begin New Game+ ${ngp + 1}`, W / 2, 260); X.globalAlpha = 1;
  }); X.restore();
}
