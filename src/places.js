// ===== The places of the eighteen guardians, as they are illustrated =====
// A picture is CUT_W x CUT_H units, a little larger than the screen, so that the view can drift across it. GRD is the height of the ground in it.
const CUT_W = 508, CUT_H = 286, GRD = 212;
// how large each guardian is drawn, where he stands and how he holds himself before the fight
const STAND = [
  [0, 126, 330, () => mkHom("idle", 0)], [0, 128, 330, () => mkVir(0, "idle", 0)], [0, 122, 330, () => mkCle("idle", 1)], [0, 178, 338, () => mkMin("idle", 0)],
  [0, 112, 336, () => mkCer(1, "roar", 1)], [0, 124, 332, () => mkCer(2, "roar", 1)], [0, 150, 338, () => mkPlu("idle", 0)], [0, 132, 336, () => mkMid(1, "idle", 0)],
  [0, 116, 330, () => mkArg(1, "idle", 0)], [0, 116, 330, () => mkArg(2, "idle", 0)], [38, 142, 334, () => mkFur(1, "fly", 1)], [22, 134, 312, () => mkFur(2, "fly", 1)],
  [0, 152, 336, () => mkMnt("roar", 0)], [0, 142, 334, () => mkNes("draw", 1)], [34, 136, 336, () => mkGer("fly", 1)], [0, 126, 332, () => mkMal("idle", 0)],
  [0, 204, 344, () => mkAnt("idle", 0)], [26, 146, 334, () => mkLuc(0, "spread", 2)]
];
function placeGround(i, k, light) {   // three steps: sky and far country, the guardian's own building, haze and floor
  const ci = i >> 1, Q = WC[ci], A = ARENA[i];
  return [c => {
    const sky = c.createLinearGradient(0, -20, 0, GRD); for (const [y, col] of Q.sky) sky.addColorStop(Math.max(0, Math.min(1, (y + 90) / 310)), col);
    c.fillStyle = sky; c.fillRect(0, 0, CUT_W, CUT_H);
    const g = c.createRadialGradient(light[0], light[1], 6, light[0], light[1], light[2]); g.addColorStop(0, light[3] + "d0"); g.addColorStop(0.4, light[3] + "50"); g.addColorStop(1, light[3] + "00"); c.fillStyle = g; c.fillRect(0, 0, CUT_W, CUT_H);
    c.globalAlpha = 0.55; c.translate(-60 - i * 9, GRD - G); Q.far(c, wRng(ci * 1000 + 18), 5);
  }, c => { c.translate(306, GRD); c.scale(1.04, 1.04); A.paint(c, wRng(i * 77 + 5), k, A.col); }, c => {
    const h = c.createLinearGradient(0, GRD - 74, 0, GRD); h.addColorStop(0, Q.haze + "00"); h.addColorStop(1, Q.haze + "78"); c.fillStyle = h; c.fillRect(0, GRD - 74, CUT_W, 74);
    // the floor runs towards the one who looks
    const e = c.createLinearGradient(0, GRD, 0, CUT_H); e.addColorStop(0, Q.led[1]); e.addColorStop(0.35, Q.led[2]); e.addColorStop(1, "#050304"); c.fillStyle = e; c.fillRect(0, GRD, CUT_W, CUT_H - GRD);
    c.fillStyle = Q.led[0]; c.fillRect(0, GRD - 0.6, CUT_W, 1.5); c.strokeStyle = Q.led[3]; c.lineWidth = 1.1; for (let y = 5, d = 5; y < 80; y += d, d *= 1.5) { c.beginPath(); c.moveTo(0, GRD + y); c.lineTo(CUT_W, GRD + y); c.stroke(); }
    for (let x = -900; x < 1500; x += 74) { c.beginPath(); c.moveTo(300 + (x - 300) * 0.34, GRD); c.lineTo(x, CUT_H); c.stroke(); }
  }];
}
const shadeUnder = (c, x, w, a = 0.55, y = GRD) => { c.save(); c.translate(x, y + 1.5); c.scale(1, 0.13); const g = c.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, "rgba(0,0,0," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore(); };
function placeVeil(c) {   // the edges fall into the dark
  const g = c.createRadialGradient(270, 128, 90, 262, 140, 330); g.addColorStop(0, "rgba(4,2,3,0)"); g.addColorStop(0.62, "rgba(4,2,3,.42)"); g.addColorStop(1, "rgba(4,2,3,.96)"); c.fillStyle = g; c.fillRect(0, 0, CUT_W, CUT_H);
}
const placeDante = (c, x, y, f, h, rim, pose = "idle", fr = 1) => { shadeUnder(c, x, h * 0.46, 0.55, y - 5); cutFigure(c, DANTE(pose, fr), x, y, f, h, { l: f, lit: "#fff0d8", rim, dim: 0.75 }); };
function placeBefore(i) {
  const [up, h, x, make] = STAND[i], Q = WC[i >> 1];
  return [...placeGround(i, 0, [x - 8, 96, 210, Q.led[0]]), c => {
    shadeUnder(c, x, h * 0.62); cutFigure(c, make, x, GRD + 3 - up, -1, h, { l: -1, lit: "#fff0d8", rim: "#0a0507", dim: 0.6 });
    if (i === 11) cutFigure(c, () => mkFur(3, "fly", 2), 410, GRD - 44, -1, 132, { l: -1, rim: "#0a0507", dim: 0.6 });
  }, c => { placeDante(c, 104, GRD + 6, 1, 74, Q.led[0]); placeVeil(c); }];
}

// ---------- what is left ----------
function remCloth(c, x, y, w, h, S, seed) {   // a robe with nobody in it
  const r = wRng(seed); shadeUnder(c, x, w * 0.8, 0.6, y - 3); fShape(c, fFall(c, x - w * 0.5, y - h, x + w * 0.4, y, S[2], S[1], S[0]), [[x - w / 2, y], [x - w * 0.46, y - h * 0.5, x - w * 0.24, y - h * 0.6, x - w * 0.16, y - h], [x + w * 0.02, y - h * 1.1, x + w * 0.1, y - h * 0.6, x + w * 0.24, y - h * 0.66], [x + w * 0.4, y - h * 0.5, x + w * 0.44, y - h * 0.2, x + w / 2, y]]);
  for (let i = 0; i < 9; i++) { const u = -0.4 + i * 0.1 + r() * 0.04; fLine(c, i % 3 ? S[0] : S[2], 1.2, [x + u * w, y - 1, x + u * w * 0.8 + r() * 6, y - h * 0.4, x + u * w * 0.3, y - h * (0.7 + r() * 0.2)]); }
}
function remWater(c, y, [T, M, D], seed) {   // black water over the floor
  const g = c.createLinearGradient(0, y, 0, CUT_H); g.addColorStop(0, M); g.addColorStop(1, D); c.fillStyle = g; c.fillRect(0, y, CUT_W, CUT_H - y); const r = wRng(seed);
  for (let i = 0; i < 46; i++) { const v = r() * r(), yy = y + 2 + v * 70, w = 14 + v * 90 * r(), x = r() * CUT_W; c.globalAlpha = 0.75; fLine(c, T, 0.8 + v * 1.6, [x - w / 2, yy, x, yy + 1.6 + v * 3, x + w / 2, yy]); } c.globalAlpha = 1;
}
function remHand(c, x, y, k, a, S, o) { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); fHand(c, S, o); c.restore(); }
function remSmoke(c, x, y, h, col, seed, a = 0.3) { const r = wRng(seed); for (let i = 0; i < 16; i++) { const u = i / 15; fSpot(c, x + Math.sin(u * 5 + seed) * 22 * u + (r() - 0.5) * 16, y - u * h, 9 + u * 26, col, a * (1 - u * 0.7)); } }
const LETTERS = "ΜΗΝΙΝ·ΑΕΙΔΕ·ΘΕΑ·ΠΗΛΗΙΑΔΕΩ·ΑΧΙΛΗΟΣ";
// where Dante stands afterwards: x, height, pose, drawing. rest(c, Q): what is left of the other one
const AFTER = [
  { d: [150, 80, "idle", 1], rest(c) {   // Homer: his robe, his linen, and the first line of his song on its way up
    remCloth(c, 330, GRD + 10, 82, 34, ["#2a2018", "#8c7a60", "#f0e0bc"], 401); fShape(c, "#f4e8cc", [[270, GRD + 18], [292, GRD + 8, 306, GRD + 24, 328, GRD + 14], [330, GRD + 19], [306, GRD + 30, 290, GRD + 14, 271, GRD + 23]]); fSpot(c, 330, 130, 110, "#ffe8b0", 0.5);
    c.textAlign = "center"; [...LETTERS].forEach((q, j) => { const u = j / (LETTERS.length - 1), a = u * 10.4; c.save(); c.translate(330 + Math.sin(a) * (14 + u * 84), GRD - 14 - u * 196); c.rotate(Math.cos(a) * 0.3); c.font = "bold " + (12 + u * 13) + "px Georgia,serif"; c.lineWidth = 3; c.strokeStyle = "#1a120a"; c.strokeText(q, 0, 0); c.fillStyle = Math.cos(a) > -0.2 ? "#fff6d8" : "#c8a468"; c.fillText(q, 0, 0); c.restore(); }); } },
  { d: [206, 88, "idle", 1], rest(c) {   // Virgil: a blue echo at Dante's side, and the gates open
    fSpot(c, 206, 168, 74, "#8cc8ff", 0.8); cutFigure(c, () => mkVir(0, "idle", 0), 132, GRD + 4, 1, 92, { l: 1, lit: "#a8dcff", a: 0.55, dim: 0.3 }); fSpot(c, 134, 164, 62, "#6ab4ff", 0.45);
    for (let j = 0; j < 40; j++) { const r = wRng(410 + j), u = r(); wEll(c, "#d8f0ff", 340 - u * 134 + (r() - 0.5) * 20, 150 + Math.sin(u * 3.1) * -46 + (r() - 0.5) * 16, 0.8 + r() * 1.8, 0.8 + r() * 1.8); } } },
  { d: [120, 78, "guard", 0], rest(c) {   // Cleopatra: the gale has her; the crown stays
    c.lineCap = "round"; for (let j = 0; j < 70; j++) { const r = wRng(420 + j), u = j / 69, a = u * 15 + r(), R0 = 16 + (1 - u) * 118, x = 372 - (1 - u) * 60, y = 74 + (1 - u) * 92; c.strokeStyle = ["#ffc8ec", "#c060a0", "#fff0f8"][j % 3]; c.lineWidth = 0.8 + (1 - u) * 1.8; c.beginPath(); c.ellipse(x, y, R0, R0 * 0.42, -0.4, a, a + 0.7 + r()); c.stroke(); } c.lineCap = "butt";
    cutFigure(c, () => mkCle("fall", 2), 382, 92, -1, 62, { l: -1, lit: "#ffe0f4", r: -0.9, rim: "#2a0c28", dim: 0.3 }); shadeUnder(c, 232, 40, 0.7, GRD + 24); c.save(); c.translate(232, GRD + 18); c.scale(0.34, 0.34); THING.crown(c); c.restore(); } },
  { d: [112, 74, "idle", 1], rest(c) {   // Minos: the great head without a face, among its own splinters
    const r = wRng(431); shadeUnder(c, 344, 120, 0.7, GRD + 6); for (let j = 0; j < 26; j++) { const x = 214 + r() * 264, y = GRD - 4 + r() * 30, w = 6 + r() * 20, h = 5 + r() * 16; wPoly(c, "#4a3e54", [x - w / 2, y, x - w * 0.3, y - h, x + w * 0.2, y - h * 1.1, x + w / 2, y]); wPoly(c, "#e8d8f0", [x - w * 0.3, y - h, x + w * 0.2, y - h * 1.1, x + w * 0.06, y - h * 0.3, x - w * 0.4, y - 1]); }
    c.save(); c.translate(404, GRD - 26); c.rotate(-1.24); c.scale(0.98, 0.98); c.beginPath(); for (const [x, y] of [[-70, -190], [70, -190], [70, 8], [34, 22], [18, 10], [4, 30], [-16, 14], [-34, 26], [-70, 10]]) c.lineTo(x, y); c.clip(); FACE.minos(c); c.restore(); wPoly(c, "#2c2034", [188, GRD + 22, 196, GRD - 12, 238, GRD - 14, 246, GRD + 20]); wPoly(c, "#b8a4c4", [188, GRD + 22, 196, GRD - 12, 214, GRD - 13, 208, GRD + 21]); fLine(c, "#5a4430", 6, [240, GRD + 4, 286, GRD + 22]); } },
  { d: [118, 76, "idle", 1], rest(c) { shadeUnder(c, 330, 110, 0.7); cutFigure(c, () => mkCer(1, "rot", 2), 330, GRD + 8, -1, 74, { l: -1, lit: "#f0ffb8", rim: "#0a0507", dim: 0.5 }); remSmoke(c, 330, GRD - 30, 150, "#a8c060", 441, 0.32); const r = wRng(442); for (let j = 0; j < 30; j++) { const x = 250 + r() * 160, y = 80 + r() * 100; wEll(c, "#0c0a06", x, y, 1.5, 1); } } },
  { d: [126, 78, "idle", 1], rest(c) { shadeUnder(c, 336, 120, 0.7); cutFigure(c, () => mkCerBones(), 340, GRD + 8, -1, 74, { l: -1, lit: "#e8d8b0", rim: "#0a0507", dim: 0.75 }); shadeUnder(c, 226, 46, 0.7, GRD + 24); c.save(); c.translate(226, GRD + 16); c.scale(0.32, 0.34); THING.collar(c); c.restore(); remSmoke(c, 366, GRD - 30, 120, "#8a9a60", 451, 0.22); } },
  { d: [116, 76, "idle", 1], rest(c) {   // Plutus among what he counted
    aCoinsAt(c, 452, 392, GRD + 4, 190, 40);
  }, rest2(c) {
    shadeUnder(c, 324, 110, 0.6); cutFigure(c, () => mkPlu("dead", 0), 322, GRD + 9, -1, 78, { l: -1, lit: "#fff0b0", rim: "#0a0507", dim: 0.5 }); aCoinsAt(c, 453, 270, GRD + 24, 120, 14);
    c.save(); c.translate(196, GRD + 14); c.rotate(-0.5); fShape(c, fFall(c, -16, 0, 18, 0, "#fff4b8", "#e0a830", "#5a3a08"), [[-18, 8], [-22, -14], [-11, -4], [-7, -20], [0, -6], [7, -20], [11, -4], [22, -14], [18, 8]]); wEll(c, "#c02838", 0, 2, 2.4, 3); c.restore(); } },
  { d: [120, 78, "idle", 1], rest(c) {   // Midas: a heap of money and one hand that has not let go
    fSpot(c, 336, 130, 130, "#ffd860", 0.5); aCoinsAt(c, 461, 340, GRD + 8, 250, 62); remHand(c, 336, GRD - 74, 0.62, 0.16, F_SKIN.gold); aCoinsAt(c, 462, 334, GRD + 16, 170, 40); for (const [x, y, a] of [[250, GRD + 14, 0.3], [414, GRD + 12, -0.5]]) remHand(c, x, y, 0.3, 1.5 + a, F_SKIN.gold); aCoinsAt(c, 463, 210, GRD + 30, 110, 12); } },
  { d: [118, 78, "idle", 1], rest(c) {   // the Unknown: eyes, until the last
    remWater(c, GRD - 6, ["#d08870", "#4a2822", "#0c0605"], 471); cutFigure(c, () => mkArg(1, "sink", 1), 336, GRD + 6, -1, 78, { l: -1, lit: "#ffd8c0", rim: "#0a0507", dim: 0.5 }); fSpot(c, 334, GRD - 52, 30, "#ff5a30", 0.7); remWaterFront(c, 336, GRD + 6, "#e8a890"); fShape(c, "#d8c0a4", [[214, GRD + 26], [240, GRD + 14, 262, GRD + 34, 290, GRD + 22], [292, GRD + 28], [262, GRD + 42, 240, GRD + 22, 215, GRD + 32]]); } },
  { d: [196, 88, "land", 0], rest(c) {   // Argenti: the others have him
    remWater(c, GRD - 6, ["#d08870", "#4a2822", "#0c0605"], 481); fSpot(c, 336, 140, 110, "#ff7a60", 0.4); const H = ["#1c1412", "#5c4840", "#b89c8c"]; for (const [x, y, k, a] of [[296, GRD - 12, 0.42, 0.5], [386, GRD - 10, 0.42, -0.5], [366, GRD - 26, 0.36, -0.2]]) remHand(c, x, y, k, a, H, { curl: 0.5 });
    cutFigure(c, () => mkArg(2, "sink", 1), 340, GRD + 10, -1, 92, { l: -1, lit: "#fff0e0", rim: "#0a0507", dim: 0.45 }); for (const [x, y, k, a] of [[306, GRD + 8, 0.46, 0.8], [376, GRD + 10, 0.46, -0.8], [340, GRD + 22, 0.42, 0.1]]) remHand(c, x, y, k, a, H, { curl: 0.55 }); remHand(c, 282, GRD - 34, 0.4, -0.9, ["#5a3830", "#c49a84", "#fff0e0"]); remWaterFront(c, 340, GRD + 26, "#e8a890"); } },
  { d: [120, 76, "idle", 1], rest(c) {   // Megaera: ash
    fSpot(c, 330, 150, 90, "#ff8a40", 0.35); aRubble(c, wRng(491), 334, 150, 30, ["#4a4450", "#c8bcd4", "#28242e"]); c.save(); c.translate(334, GRD); fShape(c, fFall(c, -50, -20, 50, 0, "#d8d0e0", "#6a6274", "#221e2a"), [[-86, 6], [-50, -14, -26, -34, 0, -36], [30, -34, 52, -10, 88, 6]]); c.restore(); cutFigure(c, () => mkFur(1, "slump", 0), 336, GRD - 2, -1, 84, { l: -1, lit: "#e8d8f8", a: 0.85, dim: 0.75 });
    const r = wRng(492); for (let j = 0; j < 130; j++) { const u = r(), x = 336 + (r() - 0.5) * (40 + u * 190) + u * 40, y = GRD - 24 - u * 180; wEll(c, r() < 0.3 ? "#ffb070" : "#c8c0d0", x, y, 0.8 + r() * 1.8, 0.7 + r() * 1.2, r() * 3); } } },
  { d: [118, 76, "idle", 1], rest(c) {   // Tisiphone is coal, Alecto is wax
    shadeUnder(c, 290, 60, 0.7); cutFigure(c, () => mkFur(2, "slump", 0), 284, GRD + 8, -1, 98, { l: -1, lit: "#ff9a50", rim: "#ff7a30", dim: 1 }); remSmoke(c, 290, GRD - 40, 150, "#8a7a94", 501, 0.36); fShape(c, fFall(c, 340, 0, 470, 0, "#ff9ab0", "#a83a58", "#2c0c18"), [[336, GRD + 16], [350, GRD + 2, 380, GRD + 4, 400, GRD + 2], [440, GRD + 2, 480, GRD + 12, 470, GRD + 20], [440, GRD + 34, 360, GRD + 34, 336, GRD + 16]]); cutFigure(c, () => mkFur(3, "slump", 0), 404, GRD + 16, -1, 86, { l: -1, lit: "#ffc8d4", rim: "#0a0507", dim: 0.5 }); fLine(c, "#ffd8e0", 1.6, [356, GRD + 12, 380, GRD + 8, 398, GRD + 11]); remSmoke(c, 410, GRD - 30, 160, "#8a7a94", 502, 0.32); } },
  { d: [118, 76, "idle", 1], rest(c) { shadeUnder(c, 336, 130, 0.7); cutFigure(c, () => mkMnt("kneel", 2), 372, GRD + 20, -1, 124, { l: -1, lit: "#ffe0c0", rim: "#0a0507", dim: 0.5, r: 1.36 }); remSmoke(c, 300, GRD - 20, 120, "#c86a50", 511, 0.2); } },
  { d: [150, 82, "idle", 1], rest(c) {   // Nessus in two, and Argenti rooted beside him
    fSpot(c, 350, 110, 120, "#ff8a50", 0.45); shadeUnder(c, 236, 74, 0.7); cutFigure(c, () => mkNes("dead", 1), 240, GRD + 10, -1, 50, { l: -1, lit: "#ffe0c0", rim: "#0a0507", dim: 0.55 }); cutFigure(c, () => mkNesTorso(), 306, GRD + 24, -1, 30, { l: -1, lit: "#ffe0c0", rim: "#0a0507", dim: 0.5 });
  }, rest2(c) {
    shadeUnder(c, 384, 60, 0.7, GRD + 6); c.save(); c.translate(384, GRD - 72); c.scale(-0.62, 0.62); THING.branch(c); c.restore(); for (let j = 0; j < 9; j++) { const a = -1 + j * 0.25; fLine(c, "#0a0605", 7 - Math.abs(j - 4) * 0.6, [384 + (j - 4) * 5, GRD + 4, 384 + (j - 4) * 9, GRD + 8, 384 + (j - 4) * 17, GRD + 14 + (j % 3) * 4]); fLine(c, "#6a4c38", 4 - Math.abs(j - 4) * 0.4, [384 + (j - 4) * 5, GRD + 3, 384 + (j - 4) * 9, GRD + 7, 384 + (j - 4) * 17, GRD + 13 + (j % 3) * 4]); } } },
  { d: [120, 76, "idle", 1], rest(c) { shadeUnder(c, 336, 130, 0.7); c.save(); c.translate(336, GRD + 34); c.scale(1.5, 0.62); cutFigure(c, () => mkGer("dead", 0), 0, 0, -1, 112, { l: -1, lit: "#fff0e0", rim: "#0a0507", dim: 0.5 }); c.restore(); fSpot(c, 420, GRD - 10, 34, "#b8ff60", 0.4); } },
  { d: [126, 78, "idle", 1], rest(c) {   // Malacoda at the edge of his own pitch
    fShape(c, fFall(c, 0, GRD, 0, CUT_H, "#4a3a34", "#0c0807"), [[270, GRD + 12], [330, GRD + 2, 430, GRD + 4, 520, GRD + 2], [520, CUT_H], [230, CUT_H], [240, GRD + 34, 250, GRD + 20, 270, GRD + 12]]); shadeUnder(c, 320, 90, 0.7); cutFigure(c, () => mkMal("dead", 0), 318, GRD + 12, -1, 64, { l: -1, lit: "#ffd8c0", rim: "#0a0507", dim: 0.5 }); const r = wRng(541); for (let j = 0; j < 22; j++) { const x = 290 + r() * 200, y = GRD + 16 + r() * 44, q = 3 + r() * 9; wEll(c, "#1a100c", x, y, q, q * 0.7); c.strokeStyle = "#ffb070"; c.lineWidth = 1.3; c.beginPath(); c.ellipse(x, y, q, q * 0.7, 0, 3.4, 5.6); c.stroke(); } remSmoke(c, 400, GRD, 150, "#7ab8a0", 542, 0.24); } },
  { d: [96, 46, "idle", 1], rest(c) {   // Antaeus: a mountain range that was a man
    shadeUnder(c, 330, 190, 0.7, GRD + 4); cutFigure(c, () => mkAnt("dead", 0), 340, GRD + 12, -1, 158, { l: -1, lit: "#f0fcff", rim: "#0a1420", dim: 0.5 }); const r = wRng(551); for (let j = 0; j < 60; j++) { const x = 160 + r() * 330, y = 60 + r() * 150; wEll(c, "#e8f8ff", x, y, 0.7 + r() * 1.4, 0.7 + r() * 1.2); } } },
  { d: [150, 78, "idle", 1], rest(c) {   // Lucifer: a hole in the ice, and feathers
    fShape(c, fFall(c, 0, GRD - 10, 0, CUT_H, "#02040a", "#000000"), [[232, GRD + 12], [250, GRD - 4, 300, GRD - 8, 350, GRD - 8], [430, GRD - 8, 470, GRD, 476, GRD + 14], [470, GRD + 40, 400, GRD + 52, 350, GRD + 52], [290, GRD + 52, 226, GRD + 38, 232, GRD + 12]]); const r = wRng(561); c.strokeStyle = "#e8f8ff"; for (let j = 0; j < 26; j++) { const a = j / 26 * 6.28, x = 354 + Math.cos(a) * 122, y = GRD + 21 + Math.sin(a) * 30; wPoly(c, j % 2 ? "#d8f0ff" : "#7aa8c8", [x, y, x + Math.cos(a) * 24 + 6, y + Math.sin(a) * 9 - 6, x + Math.cos(a) * 34, y + Math.sin(a) * 13 + 2, x + 10, y + 5]); aCrack(c, r, x + Math.cos(a) * 20, y + Math.sin(a) * 8, a, 30 + r() * 40, "#e8f8ff", 0.9); }
    for (let j = 0; j < 46; j++) { const u = r(), a = r() * 6.3; leaf(c, ["#fff4d0", "#c8a860", "#4a4458", "#14121a"][(r() * 4) | 0], 354 + (r() - 0.5) * (60 + u * 180), 20 + r() * (GRD - 10), a, 12 + r() * 14, 0.2); } } }
];
function aCoinsAt(c, seed, x, y, w, h) { c.save(); c.translate(x, y); aCoins(c, wRng(seed), 0, w, h); c.restore(); }
function remWaterFront(c, x, y, col) { for (const [w, a] of [[46, 0.9], [74, 0.6], [108, 0.35]]) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, w, w * 0.12, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; }
function placeAfter(i) {
  const A = AFTER[i], Q = WC[i >> 1], [x, h, pose, fr] = A.d;
  return [...placeGround(i, 1, [330, 120, 200, Q.led[0]]), c => A.rest(c, Q), ...(A.rest2 ? [c => A.rest2(c, Q)] : []), c => { placeDante(c, x, GRD + 7, 1, h, Q.led[0], pose, fr); placeVeil(c); }];
}
// dark things close to the eye, on a layer of their own: broken stones left and right
function placeNear(c, i) {
  const r = wRng(i * 31 + 7), col = "#0a0506", edge = WC[i >> 1].led[2];
  for (const s of [0, 1]) for (let j = 0; j < 5; j++) { const w = 26 + r() * 40, h = 10 + r() * 34 - j * 3, x = s ? CUT_W - 4 - j * 21 : 4 + j * 19, y = CUT_H + 2, a = x - w / 2, b = x + w / 2; wPoly(c, col, [a, y, a + 5, y - h * 0.7, x - 4, y - h, b - 8, y - h * 0.8, b, y]); wLine(c, edge, 1.1, [a + 5, y - h * 0.7, x - 4, y - h, b - 8, y - h * 0.8]); }
}
