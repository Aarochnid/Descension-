// The guardians' own ground. Each of the eighteen fights in front of something that is his: the horse of Troy, the scales of Minos, the gate of Dis.
// Half-way through, the arena turns with the fight: stones fall, the Styx rises, the walls burn, the lake freezes over.
// All of it happens around one flat floor, so the guardians' own code does not know about it.
const AW = 620, ATOP = 236;   // size of a painted centrepiece; its origin is the middle of the ground line

// ---------- brushes (origin on the ground line, up is negative) ----------
function aBoth(c, fn) { fn(1); c.save(); c.scale(-1, 1); fn(-1); c.restore(); }
function aCol(c, x, w, h, [B, L, D], broken) {   // a fluted column
  const top = -h;
  c.fillStyle = B; c.fillRect(x - w * 0.72, -5, w * 1.44, 5); c.fillRect(x - w * 0.6, -8, w * 1.2, 3);
  c.beginPath(); c.moveTo(x - w / 2, -8); c.lineTo(x - w * 0.44, top);
  if (broken) { c.lineTo(x - w * 0.2, top - 6); c.lineTo(x, top + 3); c.lineTo(x + w * 0.2, top - 2); c.lineTo(x + w * 0.44, top + 8); } else c.lineTo(x + w * 0.44, top);
  c.lineTo(x + w / 2, -8); c.fill();
  c.fillStyle = L; c.fillRect(x - w * 0.42, top + 4, w * 0.15, h - 12);
  c.fillStyle = D; for (const u of [-0.12, 0.08, 0.28]) c.fillRect(x + w * u, top + 9, w * 0.07, h - 17);
  if (!broken) { c.fillStyle = L; c.fillRect(x - w * 0.66, top - 3, w * 1.32, 3); c.fillStyle = B; c.fillRect(x - w * 0.76, top - 7, w * 1.52, 4); }
}
function aArch(c, col, x, w, h) {   // the opening of an arch
  const r = w / 2; c.fillStyle = col; c.beginPath(); c.moveTo(x - r, 0); c.lineTo(x - r, r - h); c.arc(x, r - h, r, Math.PI, 0); c.lineTo(x + r, 0); c.fill();
}
function aRobe(c, x, y, s, col, lit, f, up) {   // a robed figure of stone; up: one arm raised
  c.save(); c.translate(x, y); c.scale(s * f, s);
  wPoly(c, col, [-9, 0, -6, -22, -7, -34, -3, -39, 3, -39, 7, -33, 6, -20, 10, 0]); wEll(c, col, 0.6, -43, 3.7, 4.6);
  c.strokeStyle = col; c.lineWidth = 3.4; c.lineCap = "round"; c.beginPath(); if (up) { c.moveTo(4, -34); c.lineTo(11, -41); c.lineTo(13, -52); } else { c.moveTo(5, -33); c.lineTo(11, -24); c.lineTo(4, -20); } c.stroke();
  wLine(c, lit, 1, [-6, -30, -4, -16, -7, -2]); wLine(c, lit, 1, [0, -34, 1, -18, 1, -2]); c.lineCap = "butt"; c.restore();
}
function aRubble(c, r, x, w, h, [B, L, D]) {   // a heap of broken stone
  wPoly(c, D, [x - w / 2, 1, x - w * 0.3, -h * 0.5, x - w * 0.05, -h, x + w * 0.2, -h * 0.72, x + w * 0.36, -h * 0.35, x + w / 2, 1]);
  for (let i = 0; i < w / 7; i++) { const u = r() * 2 - 1, q = 5 + r() * 9, y = -(1 - Math.abs(u)) * h * r() * 0.95, a = x + u * w * 0.46; wPoly(c, r() < 0.5 ? B : D, [a - q * 0.6, y + 1, a - q * 0.4, y - q * 0.7, a + q * 0.3, y - q * 0.8, a + q * 0.7, y + 1]); wLine(c, L, 0.8, [a - q * 0.4, y - q * 0.7, a + q * 0.3, y - q * 0.8]); }
}
function aCrack(c, r, x, y, a, l, col, w = 1.4) {   // a crack with branches
  const p2 = [x, y]; for (let i = 0; i < 5; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * l / 5; y += Math.sin(a) * l / 5; p2.push(x, y); if (i === 2 && l > 26) aCrack(c, r, x, y, a + (r() < 0.5 ? 0.9 : -0.9), l * 0.5, col, w * 0.7); }
  wLine(c, col, w, p2);
}
function aCoins(c, r, x, w, h, cols = ["#8a5c14", "#d8a032", "#ffe08a"]) {   // a dune of gold
  c.fillStyle = cols[0]; c.beginPath(); c.moveTo(x - w / 2, 1); c.quadraticCurveTo(x - w * 0.2, -h * 0.9, x, -h); c.quadraticCurveTo(x + w * 0.24, -h * 0.8, x + w / 2, 1); c.fill();
  for (let i = 0; i < w * h / 26; i++) { const u = r() * 2 - 1, y = -(1 - u * u) * h * (1 - r() * r()) * 0.94; wEll(c, cols[1 + (r() < 0.3 ? 1 : 0)], x + u * w * 0.46, y, 2.3, 1.1, (r() - 0.5) * 0.8); }
}
function aMeander(c, x0, x1, y, s, col, w = 1) {   // a Greek key
  c.strokeStyle = col; c.lineWidth = w; c.beginPath();
  for (let x = x0; x < x1 - 0.1; x += s * 5) { c.moveTo(x, y + s * 3); c.lineTo(x, y); c.lineTo(x + s * 4, y); c.lineTo(x + s * 4, y + s * 2.2); c.lineTo(x + s * 2, y + s * 2.2); c.lineTo(x + s * 2, y + s); c.moveTo(x, y + s * 3); c.lineTo(x + s * 5, y + s * 3); }
  c.stroke();
}
function aSlabs(c, h, step, [T, F, B, D], off = 0) {   // a paved floor, seen from the side
  c.fillStyle = F; c.fillRect(0, 0, 240, h); c.fillStyle = B; c.fillRect(0, h - 3, 240, 3); c.fillStyle = D; c.fillRect(0, h, 240, 1.4);
  for (let x = off; x < 240; x += step) { c.fillStyle = D; c.fillRect(x, 1.6, 1.1, h - 1.6); c.fillStyle = T; c.globalAlpha = 0.4; c.fillRect(x + 1.1, 2, 0.8, h - 6); c.globalAlpha = 1; }
  c.fillStyle = T; c.fillRect(0, 0, 240, 1.9);
}

function aFire(x, y, w, h, k, pal = "fire") {   // a fire w wide behind the edge at y: several tongues, cut off where the wall begins
  if (k < 0.03) return;
  glow(x, y - h * 0.4, Math.max(w, h) * 1.1, pal === "soul" ? "#8f72ff" : "#ff7a30", 0.42 * k);
  X.save(); X.beginPath(); X.rect(x - w, y - h * 1.6, w * 2, h * 1.6); X.clip();
  for (let i = 0, m = Math.max(2, Math.round(w / h * 2.6)); i <= m; i++) { const u = i / m * 2 - 1; flame(x + u * w * 0.5, y + h * 0.16, h * k * (1 - u * u * 0.45) * (0.82 + ((i * 7 + x) & 3) * 0.12), pal, i * 5 + x); }
  X.restore();
}

// ---------- the eighteen ----------
// f: how much it moves with the camera. col: body, lit edge, dark, lights. paint(c, r, k, col): k = 1 after the turn. live(k, t): what moves, over the picture.
// floor(c, r, led): 240 units of ground. turn: what happens (see stepArena); same: the picture itself does not change; amb: the light it leaves;
// hide: layers of the circle left out, so that they do not stand before it (1 mid, 2 near, 4 the moving things); sky: its weather from the start;
// say: the line, if nobody else is talking.
const ARENA = [
  { // Homer: the wooden horse before the walls of Troy
    f: 0.22, col: ["#43545f", "#6d818b", "#273640", "#ffdf9a"], turn: { fall: "drum", every: 210 }, amb: "#a87c68", weather: 5, say: "Troy burns, and its stones come down.",
    paint(c, r, k, [B, L, D, Y]) {
      for (const [x, w, h] of [[-262, 96, 64], [-160, 130, 50], [150, 150, 54], [262, 100, 66]]) { c.fillStyle = B; c.fillRect(x - w / 2, -h, w, h); for (let m = -w / 2; m < w / 2 - 4; m += 10) c.fillRect(x + m, -h - 5, 6, 6); c.fillStyle = L; c.fillRect(x - w / 2, -h, w, 1.4); }
      for (const [x, h] of [[-214, 104], [-112, 88], [104, 92], [216, 114]]) wTower(c, x, 0, 28, h, B, L, k ? "#ff8a3a" : Y, 0);
      c.save(); c.scale(-1.12, 1.12);
      c.strokeStyle = D; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(-56, -86); c.bezierCurveTo(-78, -84, -70, -56, -82, -38); c.stroke(); c.lineCap = "butt";
      wPoly(c, D, [-34, -16, -26, -16, -20, -62, -34, -62, 20, -16, 27, -16, 30, -60, 16, -60]); c.fillStyle = D; c.fillRect(-34, -62, 64, 6);
      wPoly(c, D, [-50, -16, -40, -16, -38, -46, -28, -66, -54, -72, -58, -44]); wPoly(c, D, [34, -16, 44, -16, 47, -64, 28, -64]);
      c.fillStyle = "#31424c"; c.beginPath(); c.moveTo(-58, -72); c.bezierCurveTo(-64, -106, -20, -106, 6, -103); c.bezierCurveTo(28, -102, 40, -108, 48, -114); c.lineTo(56, -72); c.bezierCurveTo(42, -52, -34, -50, -58, -72); c.fill();
      wPoly(c, "#31424c", [14, -98, 40, -152, 62, -160, 68, -140, 57, -74]); wPoly(c, "#31424c", [40, -154, 58, -172, 72, -166, 101, -138, 97, -126, 85, -125, 64, -137]); wPoly(c, D, [51, -168, 53, -184, 62, -171]);
      for (let i = 0; i < 8; i++) { const u = i / 7, x = 14 + u * 32, y = -100 - u * 66; wPoly(c, D, [x, y + 6, x - 11, y - 1, x + 4, y - 5]); }
      c.strokeStyle = L; c.lineWidth = 0.9; c.globalAlpha = 0.6; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-58 + i, -76 - i * 5); c.bezierCurveTo(-20, -70 - i * 7, 20, -70 - i * 7, 54 - i, -80 - i * 6); c.stroke(); }
      for (const [a, b, d, e] of [[24, -96, 47, -150], [36, -92, 55, -150], [47, -88, 62, -146], [66, -160, 95, -132]]) wLine(c, L, 0.9, [a, b, d, e]); c.globalAlpha = 1;
      wLine(c, L, 1.4, [-56, -86, -40, -101, 0, -104, 12, -100, 40, -154, 58, -172]);
      c.fillStyle = D; c.fillRect(-70, -17, 140, 8); c.fillStyle = L; c.fillRect(-70, -17, 140, 1.2);
      for (const x of [-52, -18, 18, 52]) { wEll(c, D, x, -9, 9, 9); c.strokeStyle = L; c.lineWidth = 0.9; c.beginPath(); c.arc(x, -9, 6.4, 0, 7); c.moveTo(x - 6, -9); c.lineTo(x + 6, -9); c.moveTo(x, -15); c.lineTo(x, -3); c.stroke(); }
      wEll(c, k ? "#ff5a24" : Y, 71, -153, 2.2, 2.6);
      if (k) { c.fillStyle = "#ffb050"; c.fillRect(-16, -84, 20, 20); c.fillStyle = "#1a0e0c"; for (const x of [-13, -6, 0]) { c.fillRect(x, -78, 3.6, 14); c.fillRect(x + 1.4, -96, 1, 20); } wPoly(c, D, [-16, -64, 4, -64, 8, -52, -12, -52]); }
      else { c.strokeStyle = D; c.lineWidth = 1.4; c.strokeRect(-16, -84, 20, 20); }
      c.restore();
    },
    live(k) { if (k > 0.02) for (const [x, y, w, h] of [[-250, -64, 60, 50], [-160, -50, 90, 34], [154, -54, 96, 40], [262, -66, 60, 52], [-112, -88, 24, 34], [216, -114, 26, 40], [0, 2, 110, 24]]) aFire(x, y, w, h, k); },
    floor(c, r, q) { aSlabs(c, 17, 60, q); aMeander(c, 0, 240, 5, 2.4, q[0], 0.9); c.fillStyle = q[2]; for (let i = 0; i < 9; i++) c.fillRect(r() * 236, 2 + r() * 13, 2 + r() * 5, 1); }
  },
  { // Virgil: the noble castle, seven gates one inside the other
    f: 0.22, col: ["#3f505c", "#75899a", "#26343e", "#ffe2a0"], turn: { calm: 1 }, amb: "#b8b092", say: "The seven gates open.",
    paint(c, r, k, [B, L, D, Y]) {
      c.fillStyle = B; c.fillRect(-206, -118, 412, 118); for (let x = -206; x < 200; x += 13) c.fillRect(x, -124, 8, 7); c.fillStyle = L; c.fillRect(-206, -118, 412, 1.4);
      aBoth(c, () => { wTower(c, 190, 0, 38, 168, B, L, Y, 1.1); wTower(c, 250, 0, 26, 112, B, L, Y, 1.1); });
      wPoly(c, B, [-138, -118, -112, -196, 0, -232, 112, -196, 138, -118]); wLine(c, L, 1.6, [-138, -118, -112, -196, 0, -232, 112, -196, 138, -118]);
      for (let i = 0; i < 7; i++) {
        const w = 214 - i * 26, h = 196 - i * 20, u = i / 6;
        aArch(c, mixHex(D, k ? "#c8a868" : "#5d7180", u), 0, w, h);
        c.strokeStyle = k ? Y : L; c.globalAlpha = k ? 0.9 : 0.5; c.lineWidth = k ? 1.6 : 1.1; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, w / 2 - h); c.arc(0, w / 2 - h, w / 2, Math.PI, 0); c.lineTo(w / 2, 0); c.stroke(); c.globalAlpha = 1;
      }
      const g = c.createLinearGradient(0, -74, 0, 0); g.addColorStop(0, k ? "#fff6d0" : "#8c9ca0"); g.addColorStop(1, k ? "#ffd070" : "#ffdf9a"); aArch(c, g, 0, 36, 62);
      aBoth(c, f => { for (const [x, s] of [[126, 1], [160, 0.94]]) { c.fillStyle = D; c.fillRect(x - 11, -20, 22, 20); c.fillStyle = L; c.fillRect(x - 13, -22, 26, 2.4); aRobe(c, x, -21, s, D, L, -1, x === 126 && f > 0); } });
      for (const x of [-74, 74]) wTree(c, r, x, 0, 74, D, x / 160, 4, 4);
    },
    live(k) {
      glow(0, -34, 70 + k * 80, "#ffd98a", 0.42 + 0.1 * Math.sin(tm / 40) + k * 0.3);
      if (k > 0.02) { X.font = "9px Georgia,serif"; X.textAlign = "center"; X.fillStyle = "#fff0c0"; const s = "ARMA·VIRUMQVE·CANO·TROIAE·QVI·PRIMVS·AB·ORIS"; for (let i = 0; i < 22; i++) { const u = (tm / 520 + i / 22) % 1, a = u * 9 + i; X.globalAlpha = Math.sin(u * Math.PI) * 0.8 * k; X.fillText(s[i * 2 % s.length], Math.sin(a) * (16 + u * 120), -20 - u * 190); } X.globalAlpha = 1; }
    },
    floor(c, r, q) { aSlabs(c, 16, 40, q, 20); c.fillStyle = "#c9a85a"; c.fillRect(0, 4.4, 240, 0.9); c.fillRect(0, 11, 240, 0.9); for (let x = 6; x < 240; x += 10) { wEll(c, q[0], x, 7.8, 3, 1.1, 0.5); wEll(c, q[0], x + 4, 7.8, 3, 1.1, -0.5); } }
  },
  { // Cleopatra: the barge with the purple sail, run aground between two colossi
    f: 0.22, col: ["#5a2058", "#a24a86", "#330f38", "#ffc890"], turn: { burn: "fire" }, hide: 2, amb: "#c07a5c", say: "Her barge burns on the water. Keep off the walls.",
    paint(c, r, k, [B, L, D, Y]) {
      aBoth(c, () => {   // a seated king of stone, and an obelisk
        c.fillStyle = B; c.fillRect(158, -62, 54, 62); c.fillRect(196, -112, 16, 50); wPoly(c, B, [150, 0, 150, -52, 162, -62, 176, -60, 172, 0]); wPoly(c, B, [172, -58, 168, -100, 178, -110, 204, -110, 206, -58]);
        c.fillRect(154, -70, 34, 10); wPoly(c, B, [170, -106, 172, -134, 180, -144, 192, -144, 202, -132, 208, -104]); wPoly(c, D, [174, -118, 176, -134, 184, -138, 186, -116]); wPoly(c, L, [150, 0, 150, -52, 153, -54, 153, 0]); wLine(c, L, 1.2, [168, -100, 178, -110, 171, -108, 172, -134, 180, -144]);
        wLine(c, D, 1.4, [180, -100, 200, -84]); wLine(c, D, 1.4, [180, -92, 196, -78]); c.fillStyle = D; for (let i = 0; i < 4; i++) c.fillRect(176, -48 + i * 11, 34, 2);
        wPoly(c, B, [252, 0, 257, -146, 263, -160, 269, -146, 274, 0]); wPoly(c, L, [252, 0, 257, -146, 263, -160, 259, -146, 256, 0]); c.fillStyle = D; for (let i = 0; i < 10; i++) { const y = -132 + i * 13; if (r() < 0.5) c.fillRect(261, y, 6, 2.4); else wEll(c, D, 264, y + 1, 2.6, 2); }
      });
      c.fillStyle = D; c.fillRect(-9, -190, 4, 176);   // the mast
      if (!k) { c.fillStyle = "#7c2a78"; c.beginPath(); c.moveTo(-70, -176); c.quadraticCurveTo(-6, -186, 62, -176); c.bezierCurveTo(88, -140, 84, -104, 58, -76); c.quadraticCurveTo(-8, -58, -64, -76); c.bezierCurveTo(-46, -110, -50, -146, -70, -176); c.fill();
        c.strokeStyle = "#b85aa4"; c.lineWidth = 1.6; for (const u of [-44, -18, 10, 38]) { c.beginPath(); c.moveTo(u, -180); c.bezierCurveTo(u + 24, -140, u + 22, -104, u + 2, -70); c.stroke(); } wEll(c, "#e8b860", 18, -124, 15, 15); wEll(c, "#7c2a78", 24, -128, 13, 13); }
      else { wPoly(c, "#3a1230", [-70, -176, -40, -181, -52, -140, -58, -118, -64, -150]); wPoly(c, "#3a1230", [30, -181, 62, -176, 74, -130, 58, -104, 52, -140, 42, -150]); }
      wLine(c, D, 3, [-76, -177, 68, -177]); wLine(c, D, 0.9, [-6, -190, -128, -40]); wLine(c, D, 0.9, [-6, -190, 118, -44]);
      c.fillStyle = "#2a0c2e"; c.beginPath(); c.moveTo(-150, -46); c.bezierCurveTo(-130, -26, -100, -34, 0, -32); c.bezierCurveTo(96, -34, 124, -30, 146, -54); c.bezierCurveTo(150, -66, 162, -72, 172, -64); c.bezierCurveTo(160, -60, 158, -40, 134, -14); c.quadraticCurveTo(110, 4, 0, 5); c.quadraticCurveTo(-112, 4, -138, -14); c.bezierCurveTo(-160, -34, -160, -58, -176, -62); c.bezierCurveTo(-162, -72, -152, -60, -150, -46); c.fill();
      c.strokeStyle = "#e0a848"; c.lineWidth = 2; c.beginPath(); c.moveTo(-152, -48); c.bezierCurveTo(-130, -26, -100, -34, 0, -32); c.bezierCurveTo(96, -34, 124, -30, 148, -56); c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(-138, -22); c.quadraticCurveTo(0, -8, 136, -22); c.stroke();
      for (let i = 0; i < 9; i++) wLine(c, D, 1.6, [-96 + i * 22, -20, -112 + i * 22, 3]);
      for (const x of [70, 86, 102, 118]) { c.fillStyle = "#e0a848"; c.fillRect(x, -66, 1.8, 34); } c.fillStyle = "#8e2540"; c.beginPath(); c.moveTo(64, -64); c.quadraticCurveTo(95, -90, 126, -64); c.fill(); wEll(c, Y, 95, -46, 5, 6);
    },
    live(k) { glow(95, -48, 34, "#ffb060", 0.5); if (k > 0.02) for (const [x, y, w, h] of [[-6, -31, 210, 62], [-8, -80, 16, 74], [95, -76, 50, 34], [-52, -177, 26, 26], [54, -177, 26, 26]]) aFire(x, y, w, h, k); },
    floor(c, r, q) { aSlabs(c, 18, 48, q); c.fillStyle = q[3]; for (let x = 5; x < 236; x += 8) { const g = (r() * 6) | 0, y = 5; if (g === 0) { wEll(c, q[3], x + 2, y + 3, 2.6, 1.4); wEll(c, q[0], x + 2, y + 3, 0.9, 0.9); } else if (g === 1) wPoly(c, q[3], [x, y + 7, x + 2, y, x + 4, y + 7]); else if (g === 2) { c.fillRect(x, y, 4.4, 1.2); c.fillRect(x + 1.6, y, 1.2, 7); } else if (g === 3) for (let i = 0; i < 3; i++) c.fillRect(x, y + i * 2.6, 4.6, 1.1); else if (g === 4) wLine(c, q[3], 1, [x, y + 6, x + 1.6, y + 1, x + 3, y + 6, x + 4.6, y + 1]); else { wEll(c, q[3], x + 2, y + 2, 1.7, 1.7); c.fillRect(x + 1.4, y + 3, 1.2, 4.4); } } }
  },
  { // Minos: the throne of judgement, and the scales
    f: 0.2, col: ["#4e1c50", "#94447c", "#2b0c30", "#ffc4e4"], turn: { fall: "block", every: 220 }, hide: 2, amb: "#8a5a9c", say: "The scales break.",
    paint(c, r, k, [B, L, D, Y]) {
      for (let i = 0; i < 9; i++) { const w = 330 - i * 24, y = -i * 7.4; c.fillStyle = i % 2 ? B : "#451848"; c.fillRect(-w / 2, y - 7.4, w, 8); c.fillStyle = L; c.globalAlpha = 0.7; c.fillRect(-w / 2, y - 7.4, w, 1); c.globalAlpha = 1; }
      c.fillStyle = D; c.fillRect(-3.6, -222, 7.2, 60); wPoly(c, D, [-44, -66, -40, -160, -28, -186, 28, -186, 40, -160, 44, -66]); wPoly(c, B, [-32, -70, -30, -154, -20, -174, 20, -174, 30, -154, 32, -70]);   // the back of the throne
      aBoth(c, () => { c.strokeStyle = D; c.lineCap = "round"; c.lineWidth = 9; c.beginPath(); c.moveTo(30, -176); c.quadraticCurveTo(62, -184, 60, -212); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(58, -200); c.lineTo(56, -218); c.stroke(); c.lineCap = "butt"; c.fillStyle = D; c.fillRect(34, -104, 22, 38); c.fillStyle = L; c.fillRect(34, -104, 22, 1.6); });
      c.strokeStyle = L; c.lineWidth = 1; c.beginPath(); c.arc(0, -138, 15, 0, 7); c.moveTo(-15, -138); c.lineTo(15, -138); c.moveTo(0, -153); c.lineTo(0, -123); c.stroke(); c.fillStyle = D; c.fillRect(-32, -92, 64, 26); c.fillStyle = L; c.fillRect(-32, -92, 64, 1.4);
      const a = k ? 0.2 : -0.05, bx = 176 * Math.cos(a), by = 176 * Math.sin(a), ends = [[-bx, -204 - by], [bx, -204 + by]];   // the beam and its two pans
      c.save(); c.translate(0, -204); c.rotate(a); wPoly(c, D, [-180, -2, 0, -7, 180, -2, 180, 2.4, 0, 6, -180, 2.4]); wLine(c, L, 1, [-178, -2, 0, -6.6, 178, -2]); c.restore(); wEll(c, D, 0, -204, 10, 10); wEll(c, Y, 0, -204, 3.4, 3.4);
      for (let i = 0; i < 2; i++) {
        const [x, y] = ends[i], fell = k && i === 1, py = fell ? -22 : y + 92;
        if (fell) { wHang(c, D, x, y, y + 34, 2); c.save(); c.translate(x - 8, -10); c.rotate(0.5); } else { for (const d of [-30, 30]) wLine(c, D, 1.2, [x, y, x + d, py]); c.save(); c.translate(x, py); }
        c.fillStyle = D; c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(0, 20, 34, 0); c.fill(); c.fillStyle = L; c.fillRect(-34, -1, 68, 1.6);
        if (!fell) { if (i) for (const [q, s, m] of [[-14, 25, "curl"], [4, 28, "reach"], [18, 23, "hang"]]) wShade(c, q, -1, s, m, D, 1, 1.1); else { wEll(c, D, 0, -10, 8, 9); c.fillStyle = Y; c.fillRect(-4, -12, 2.6, 3); c.fillRect(1.6, -12, 2.6, 3); c.fillStyle = D; c.fillRect(-4.6, -4, 9, 4); } }
        c.restore();
      }
      aBoth(c, () => { for (let i = 0; i < 6; i++) wShade(c, 158 - i * 14, -Math.max(0, i) * 7.4 * 0.58, 27, i % 3 ? "walk" : "hang", D, -1, 1.1); });
      if (k) for (const [x, y, t] of [[-20, -150, 1.4], [26, -110, 2.2], [-70, -30, 0.2], [80, -44, 2.6], [0, -60, 1.6]]) aCrack(c, r, x, y, t, 54, "#ff9ac8", 1.5);
    },
    live(k) { glow(0, -204, 26, "#ff9ad0", 0.5); if (k > 0.02) glow(0, -96, 90, "#ff5a9a", 0.28 * k + 0.06 * Math.sin(tm / 9)); },
    floor(c, r, q) { aSlabs(c, 18, 80, q); for (let x = 40; x < 240; x += 80) { c.strokeStyle = q[0]; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.8 - i * 0.2; c.lineWidth = 0.9; c.beginPath(); c.ellipse(x, 9.4, 26 - i * 8, 5.4 - i * 1.7, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; } }
  },
  { // Cerberus, first: the bones of something he finished, and the posts that no longer hold him
    f: 0.24, col: ["#44471e", "#83874a", "#26280e", "#e4ea9a"], turn: { flood: "#34330f", foam: "#d2d48c", deep: 11, slow: 0.86 }, same: 1, amb: "#6e7048", say: "The rain turns the ground to mire.",
    paint(c, r, k, [B, L, D]) {
      c.lineCap = "round"; c.strokeStyle = B; c.lineWidth = 15; c.beginPath(); c.moveTo(-214, -26); c.bezierCurveTo(-150, -150, -40, -196, 60, -176); c.bezierCurveTo(120, -164, 170, -124, 196, -72); c.stroke();
      for (let i = 0; i < 17; i++) { const t = i / 16, u = 1 - t, x = u * u * u * -214 + 3 * u * u * t * -150 + 3 * u * t * t * 0 + t * t * t * 196, y = -(26 * u * u * u + 3 * u * u * t * 150 + 3 * u * t * t * 220 + t * t * t * 74); wPoly(c, B, [x - 6, y + 2, x - 1, y - 17, x + 6, y + 2]); }
      for (let i = 0; i < 9; i++) {   // the ribs
        const x = -146 + i * 35, h = 92 + Math.sin((i + 1) / 10 * Math.PI) * 74, w = 9 - Math.abs(i - 4) * 0.6, s = i < 5 ? 1 : -1, foot = i === 3 || i === 6 ? -40 : 3;
        c.fillStyle = i % 2 ? B : "#3b3e19"; c.beginPath(); c.moveTo(x - w, -h); c.bezierCurveTo(x - s * 34 - w, -h * 0.7, x - s * 30 - w, -h * 0.25, x - s * 6, foot); c.bezierCurveTo(x - s * 20 + w, -h * 0.3, x - s * 22 + w, -h * 0.66, x + w, -h + 5); c.fill();
        c.strokeStyle = L; c.lineWidth = 1.1; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(x - w, -h); c.bezierCurveTo(x - s * 34 - w, -h * 0.7, x - s * 30 - w, -h * 0.25, x - s * 6, foot); c.stroke(); c.globalAlpha = 1;
      }
      c.save(); c.translate(214, 0); wPoly(c, B, [-46, 2, -58, -20, -40, -30, -22, -58, 10, -72, 40, -58, 50, -30, 44, 2]); wEll(c, D, 4, -42, 12, 13); wPoly(c, D, [-34, -22, -28, -34, -20, -24]); wLine(c, L, 1.4, [-56, -20, -40, -30, -22, -58, 10, -72, 38, -59]); for (let i = 0; i < 6; i++) wPoly(c, L, [-54 + i * 9, -12, -50 + i * 9, 3, -46 + i * 9, -12]); c.restore();
      for (const [x, h, q] of [[-262, 104, 0], [-226, 128, 1], [-186, 96, 2]]) { c.fillStyle = D; c.fillRect(x - 6, -h, 12, h); c.fillRect(x - 9, -h - 5, 18, 7); c.strokeStyle = D; c.lineWidth = 4; c.beginPath(); c.arc(x, -h + 26, 12, 0, 7); c.stroke(); wHang(c, D, x + 4, -h + 38, -h + 60 + q * 10, 3.4); c.fillStyle = L; c.fillRect(x - 6, -h, 1.6, h); }
      c.lineCap = "butt";
      for (let i = 0; i < 26; i++) { const x = -130 + r() * 260, a = r() * 3; c.strokeStyle = r() < 0.4 ? L : B; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - Math.cos(a) * 7, -2 - r() * 5 - Math.sin(a) * 3); c.lineTo(x + Math.cos(a) * 7, -3 + Math.sin(a) * 3); c.stroke(); }
    },
    floor(c, r, q) { c.fillStyle = q[1]; c.fillRect(0, 0, 240, 7); for (let x = 0; x < 240; x += 7) wEll(c, q[1], x, 7, 6, 2 + r() * 4); c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.8); for (let i = 0; i < 12; i++) { const x = r() * 236; wEll(c, "#c9c49a", x, 4 + r() * 8, 3.4, 1, r() - 0.5); } for (let i = 0; i < 3; i++) { const x = 30 + i * 80 + r() * 20; wEll(c, "#cfca9e", x, 9, 4, 3.6); c.fillStyle = q[3]; c.fillRect(x - 2.2, 8.4, 1.4, 1.6); c.fillRect(x + 0.8, 8.4, 1.4, 1.6); } }
  },
  { // Cerberus, in full: his own gullet
    f: 0.16, col: ["#4a151b", "#a2383c", "#1c0608", "#e8d8a8"], turn: { burn: "acid" }, hide: 7, sky: -1, amb: "#a86048", say: "The gullet closes. Keep off its walls.",
    paint(c, r, k, [B, L, D, Y]) {
      const cy = -104, q = k ? 0.84 : 1;
      c.fillStyle = "#2c0b0f"; c.fillRect(-310, -236, 620, 240);
      for (let i = 0; i < 9; i++) {
        const u = 1 - i / 9, rx = (300 * u + 16) * q, ry = (132 * u + 8) * q, pts = [];
        for (let j = 0; j <= 40; j++) { const a = j / 40 * 6.283, w = 1 + Math.sin(a * 7 + i * 1.3) * 0.035 + Math.sin(a * 3 + i) * 0.03; pts.push(Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w); }
        wPoly(c, mixHex(D, i % 2 ? "#6a1f26" : "#521820", u), pts); c.globalAlpha = 0.5 * u; wLine(c, L, 1.6, pts.slice(38, 84)); c.globalAlpha = 1;
      }
      wEll(c, "#090203", 0, cy, 26 * q, 14 * q);
      for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const u = (i - 8) / 8, x = u * 250, y = cy + s * Math.sqrt(1 - u * u * 0.82) * 122, h = (i % 2 ? 26 : 40) * (1 - Math.abs(u) * 0.35) * (k ? 1.35 : 1); wPoly(c, i % 2 ? "#a89a6c" : Y, [x - 8, y, x - u * h * 0.5, y - s * h, x + 8, y]); wPoly(c, "#7c6c46", [x + 2, y, x - u * h * 0.5, y - s * h, x + 8, y]); }
      for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = 0.5 + r() * 0.45; aCrack(c, r, Math.cos(a) * 270 * d, cy + Math.sin(a) * 120 * d, a + Math.PI, 40, "#7a262c", 1.2); }
    },
    live(k) { const s = Math.sin(tm / (k > 0.5 ? 16 : 34)); glow(0, -104, 60 + s * 10, "#7a1a10", 0.5); X.strokeStyle = "#c8a870"; X.lineWidth = 1; for (let i = 0; i < 7; i++) { const x = -190 + i * 62, l = 22 + (i * 37 % 26) + Math.sin(tm / 28 + i) * 5; X.globalAlpha = 0.45; X.beginPath(); X.moveTo(x, -212 + Math.abs(x) * 0.14); X.lineTo(x + Math.sin(tm / 40 + i) * 2, -212 + Math.abs(x) * 0.14 + l); X.stroke(); } X.globalAlpha = 1; },
    floor(c, r) { c.fillStyle = "#42131a"; c.fillRect(0, 0, 240, 50); for (let x = 0; x < 260; x += 27) { wEll(c, "#551a22", x, 2 + (x % 2) * 2, 20, 5); wEll(c, "#6e252c", x + 6, 1.4, 12, 2.4); } c.fillStyle = "#a43c40"; c.fillRect(0, 0, 240, 1.6); for (let i = 0; i < 16; i++) wEll(c, r() < 0.5 ? "#8c2930" : "#2a0a0f", r() * 240, 8 + r() * 36, 2 + r() * 7, 1 + r() * 2.4, r() - 0.5); for (let i = 0; i < 5; i++) aCrack(c, r, r() * 240, 8 + r() * 24, r() * 3, 44, "#7a2a30", 1); }
  },
  { // Plutus: the vault
    f: 0.2, col: ["#5e3f13", "#c68e34", "#2f1e07", "#ffe9a0"], turn: { fall: "gold", every: 190 }, hide: 1, amb: "#c89a58", say: "The vault bursts.",
    paint(c, r, k, [B, L, D, Y]) {
      c.fillStyle = B; c.fillRect(-240, -206, 480, 206); c.fillStyle = L; c.fillRect(-240, -206, 480, 2); c.strokeStyle = D; c.lineWidth = 1.2; c.globalAlpha = 0.7;
      for (let y = 0; y < 13; y++) for (let x = -240 + (y % 2) * 20; x < 240; x += 40) c.strokeRect(x, -206 + y * 16, 40, 16); c.globalAlpha = 1;
      aBoth(c, () => aCol(c, 206, 30, 196, [B, L, D], k)); const cy = -96;
      wEll(c, D, 0, cy, 92, 92); c.strokeStyle = L; c.lineWidth = 3; c.beginPath(); c.arc(0, cy, 88, 0, 7); c.stroke(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; wEll(c, L, Math.cos(a) * 82, cy + Math.sin(a) * 82, 2.4, 2.4); }
      const g = c.createRadialGradient(0, cy + 20, 4, 0, cy, 74); g.addColorStop(0, "#fff4c0"); g.addColorStop(0.4, "#f0b440"); g.addColorStop(1, "#5a360a"); c.fillStyle = g; c.beginPath(); c.arc(0, cy, 74, 0, 7); c.fill();
      c.save(); c.beginPath(); c.arc(0, cy, 74, 0, 7); c.clip(); c.translate(0, cy + 76); aCoins(c, r, -30, 130, 62); aCoins(c, r, 34, 120, 44); c.restore();
      if (!k) { c.save(); c.translate(112, cy); wEll(c, "#4a300c", 5, 0, 32, 82); wEll(c, "#8a621e", 0, 0, 31, 80); c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 25, 68, 0, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; wLine(c, L, 3, [0, 0, Math.cos(a) * 19, Math.sin(a) * 52]); } wEll(c, "#4a300c", 0, 0, 8, 20); wEll(c, Y, 0, 0, 3.4, 9); c.restore(); aCoins(c, r, -20, 150, 20); }
      else { c.save(); c.translate(150, -20); c.rotate(1.2); wEll(c, "#4a300c", 4, 0, 24, 82); wEll(c, "#8a621e", 0, 0, 22, 80); c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 17, 68, 0, 0, 7); c.stroke(); c.restore(); aCoins(c, r, 0, 330, 58); aCoins(c, r, -130, 170, 34); aCoins(c, r, 150, 190, 38); for (const [x, y, a] of [[-120, -170, 1], [130, -176, 2], [-60, -196, 1.4]]) aCrack(c, r, x, y, a, 70, "#1c1002", 2.4); }
    },
    live(k) { glow(0, -92, 120, "#ffc850", 0.3 + 0.06 * Math.sin(tm / 30) + k * 0.2); for (let i = 0; i < 9; i++) { const a = Math.sin(tm / 13 + i * 2.3); if (a > 0.7) { starGlint(-56 + (i * 47 % 118), -34 - (i * 31 % 40), 6, "#fff8d8", (a - 0.7) * 3); } } },
    floor(c, r, q) { c.fillStyle = q[3]; c.fillRect(0, 0, 240, 26); for (let y = 0; y < 3; y++) for (let x = (y % 2) * -15; x < 240; x += 30) { c.fillStyle = "#b07a22"; c.fillRect(x + 0.7, y * 8 + 1.6, 28.6, 6.8); c.fillStyle = "#e8b850"; c.fillRect(x + 0.7, y * 8 + 1.6, 28.6, 1.4); c.fillStyle = "#7c5214"; c.fillRect(x + 0.7, y * 8 + 7, 28.6, 1.4); c.fillStyle = "#8a5c18"; c.fillRect(x + 12, y * 8 + 4, 6, 1.6); } c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.7); }
  },
  { // Midas: his garden and his guests, all of it metal
    f: 0.22, col: ["#54401c", "#a88a4c", "#2b1f0b", "#ffe9a0"], turn: { gild: 1 }, hide: 1, amb: "#e8bc6a", say: "Everything he touched turns to gold.",
    paint(c, r, k, col) {
      const [B, L, D] = k ? ["#c08a22", "#ffe9a0", "#7a5010"] : col;
      c.fillStyle = B; c.beginPath(); c.moveTo(-24, 0); c.bezierCurveTo(-12, -30, -18, -60, -14, -92); c.lineTo(14, -92); c.bezierCurveTo(14, -56, 12, -30, 30, 0); c.fill();
      c.strokeStyle = B; c.lineCap = "round"; for (const [x, y, w] of [[-104, -142, 9], [-52, -176, 9], [8, -190, 9], [66, -172, 9], [112, -138, 9]]) { c.lineWidth = w; c.beginPath(); c.moveTo(x * 0.06, -84); c.quadraticCurveTo(x * 0.3, y * 0.75, x, y); c.stroke(); } c.lineCap = "butt"; wLine(c, L, 1.6, [-14, -8, -12, -40, -13, -90]);
      for (const [x, y, s] of [[-112, -142, 44], [-58, -172, 50], [6, -188, 52], [70, -170, 50], [120, -138, 42], [-26, -146, 40], [34, -142, 40]]) for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * s, h = Math.sin(a) * d * 0.62; wEll(c, h < -s * 0.18 && r() < 0.7 ? L : r() < 0.55 ? B : D, x + Math.cos(a) * d, y + h, 4.6, 2.3, r() * 3); }
      for (let i = 0; i < 16; i++) { const x = -128 + r() * 260, y = -122 - r() * 50; wEll(c, k ? "#fff6cc" : "#e0b048", x, y, 3.8, 4.2); wEll(c, "#fffbe0", x - 1.1, y - 1.3, 1, 1.1); }
      c.fillStyle = B; c.fillRect(-206, -30, 128, 5); c.fillRect(86, -30, 128, 5); c.fillStyle = L; c.fillRect(-206, -30, 128, 1.3); c.fillRect(86, -30, 128, 1.3); c.fillStyle = D; for (const x of [-196, -90, 96, 202]) c.fillRect(x, -25, 5, 25);   // the tables
      for (let i = 0; i < 11; i++) { const x = (i < 6 ? -200 + i * 21 : -20 + i * 22) + r() * 6, h = 5 + r() * 5; wPoly(c, L, [x - 2.4, -30 - h, x + 2.4, -30 - h, x + 0.8, -31 - h * 0.4, x + 2, -30, x - 2, -30, x - 0.8, -31 - h * 0.4]); }
      for (const [x, s, m, f] of [[-222, 56, "hang", 1], [-150, 50, "curl", 1], [-112, 54, "push", -1], [230, 56, "hang", -1], [118, 52, "curl", -1], [176, 54, "reach", 1]]) { wShade(c, x, m === "curl" ? -4 : 0, s, m, D, f, 1.5); wShade(c, x - 1, m === "curl" ? -5 : -1, s, m, k ? B : L, f, 0.8); }
      c.fillStyle = B; c.fillRect(-60, -16, 34, 16); c.fillStyle = L; c.fillRect(-62, -18, 38, 2.6); wShade(c, -43, -18, 34, "reach", k ? "#ffe9a0" : "#c8a45a", 1, 1.5); wPoly(c, k ? "#ffe9a0" : "#c8a45a", [-49, -18, -44, -36, -39, -18]);   // his daughter
      aCoins(c, r, -260, 90, 18, k ? undefined : ["#3c2c10", "#6e5424", "#a88a4c"]); aCoins(c, r, 268, 90, 20, k ? undefined : ["#3c2c10", "#6e5424", "#a88a4c"]);
    },
    live(k) { if (k > 0) glow(0, -110, 190, "#ffd860", 0.26 * k); for (let i = 0; i < 12; i++) { const a = Math.sin(tm / 17 + i * 1.9); if (a > 0.75) { starGlint(-130 + (i * 71 % 262), -118 - (i * 43 % 78), 7, "#fff8d8", (a - 0.75) * 4 * (0.3 + k * 0.7)); } } },
    floor(c, r, q) { c.fillStyle = q[2]; c.fillRect(0, 0, 240, 18); for (let x = 0; x < 240; x += 20) { wPoly(c, "#d8a63a", [x, 9.4, x + 10, 3, x + 20, 9.4, x + 10, 15.8]); wPoly(c, "#fff0b0", [x, 9.4, x + 10, 3, x + 10, 4.6, x + 3, 9.4]); wPoly(c, q[3], [x + 6, 9.4, x + 10, 6.8, x + 14, 9.4, x + 10, 12]); } c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.9); c.fillRect(0, 17, 240, 1); }
  },
  { // The Unknown Inhabitant: the ferry of Phlegyas, wrecked
    f: 0.26, col: ["#35100d", "#c25a38", "#1c0605", "#ffc070"], turn: { flood: "#3e100b", foam: "#ee9a68", deep: 11, slow: 0.85 }, same: 1, hide: 2, haze: "50", amb: "#7c4a42", say: "The Styx rises.",
    move: k => [0, k * 16, -0.045 * k],
    paint(c, r, k, [B, L, D, Y]) {
      c.save(); c.translate(0, 6); c.rotate(-0.13);
      c.fillStyle = D; c.fillRect(-6, -206, 8, 170); wLine(c, D, 4, [-64, -176, 70, -168]); wPoly(c, "#35100c", [-60, -174, -18, -172, -24, -138, -34, -120, -40, -140, -50, -108, -58, -140]); wPoly(c, "#35100c", [14, -170, 66, -167, 60, -128, 48, -140, 40, -100, 30, -134, 18, -118]);
      for (const x of [-150, 140]) wLine(c, D, 1, [-2, -204, x, -44]);
      c.fillStyle = B; c.beginPath(); c.moveTo(-196, -78); c.bezierCurveTo(-150, -44, -60, -40, 20, -42); c.bezierCurveTo(90, -44, 140, -52, 176, -88); c.lineTo(190, -84); c.bezierCurveTo(176, -28, 130, 18, 60, 22); c.lineTo(-90, 22); c.bezierCurveTo(-150, 16, -186, -34, -204, -74); c.fill();
      c.strokeStyle = D; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-190 + i * 11, -62 + i * 14); c.bezierCurveTo(-120, -24 + i * 11, 80, -26 + i * 11, 170 - i * 15, -60 + i * 15); c.stroke(); }
      c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.moveTo(-200, -77); c.bezierCurveTo(-150, -44, -60, -40, 20, -42); c.bezierCurveTo(90, -44, 140, -52, 180, -87); c.stroke();
      wPoly(c, "#160404", [-82, -22, -50, -30, -22, -24, -8, -2, -34, 12, -70, 8]); for (const x of [-68, -48, -28]) wLine(c, B, 5, [x, -30, x + 4, 14]);   // the hole in her side
      wLine(c, D, 7, [-196, -78, -214, -112, -204, -126]); wEll(c, D, -200, -128, 8, 6); wPoly(c, D, [-206, -132, -224, -126, -204, -122]); wEll(c, Y, -203, -130, 1.6, 1.6);   // the figurehead
      c.restore();
      for (const [x, h] of [[-250, 40], [-226, 58], [214, 52], [240, 36], [268, 62]]) { c.fillStyle = D; c.fillRect(x - 4, -h, 8, h); c.fillStyle = L; c.fillRect(x - 4, -h, 1.4, h); }
      wLine(c, D, 2, [-226, -50, -190, -30, -150, -46]);
    },
    live(k) { const s = Math.sin(tm / 34) * 0.12; X.save(); X.translate(146, -92); X.rotate(s); X.strokeStyle = "#260808"; X.lineWidth = 1.4; X.beginPath(); X.moveTo(0, 0); X.lineTo(0, 14); X.stroke(); X.fillStyle = "#260808"; X.fillRect(-4, 14, 8, 11); X.fillStyle = "#ffb050"; X.fillRect(-2.4, 16, 4.8, 7); X.restore(); glow(146 - s * 18, -72, 40, "#ff9040", 0.6 + 0.08 * Math.sin(tm / 5)); },
    floor(c, r, q) { c.fillStyle = q[3]; c.fillRect(0, 0, 240, 20); for (let x = 0; x < 240; x += 24) { const d = r() * 1.4; c.fillStyle = r() < 0.5 ? q[1] : "#5c2a20"; c.fillRect(x + 0.6, d, 22.8, 7.6); c.fillStyle = q[0]; c.fillRect(x + 0.6, d, 22.8, 1.3); c.fillStyle = q[3]; c.fillRect(x + 3, d + 3, 1.4, 1.4); c.fillRect(x + 19, d + 3, 1.4, 1.4); c.fillRect(x + 7, d + 4.4, 9, 0.7); } c.fillStyle = q[2]; for (let x = 20; x < 240; x += 60) { c.fillRect(x, 7, 9, 30); c.fillStyle = q[1]; c.fillRect(x, 7, 1.6, 30); c.fillStyle = q[2]; } c.fillRect(0, 9, 240, 3); }
  },
  { // Filippo Argenti: the iron gate of Dis
    f: 0.2, col: ["#571410", "#b04a2c", "#270707", "#ffc070"], turn: { flood: "#4a120a", foam: "#ff9c5c", deep: 11, slow: 0.86 }, hide: 4, amb: "#cc6440", weather: 5, say: "The gate of Dis burns, and the Styx rises.",
    paint(c, r, k, [B, L, D, Y]) {
      c.fillStyle = B; c.fillRect(-300, -96, 600, 96); for (let x = -300; x < 296; x += 16) c.fillRect(x, -104, 10, 9); c.fillStyle = L; c.fillRect(-300, -96, 600, 1.6);
      c.strokeStyle = D; c.lineWidth = 1; c.globalAlpha = 0.6; for (let y = 0; y < 7; y++) for (let x = -300 + (y % 2) * 17; x < 300; x += 34) c.strokeRect(x, -94 + y * 13.6, 34, 13.6); c.globalAlpha = 1;
      aBoth(c, () => { wPoly(c, B, [70, 0, 76, -184, 138, -184, 146, 0]); wPoly(c, L, [70, 0, 76, -184, 80, -184, 76, 0]); wPoly(c, B, [66, -178, 66, -196, 78, -196, 78, -188, 90, -188, 90, -196, 102, -196, 102, -188, 114, -188, 114, -196, 126, -196, 126, -188, 136, -188, 136, -196, 148, -196, 148, -178]); wLine(c, L, 1.3, [66, -178, 148, -178]);
        for (const y of [-146, -100, -54]) { c.fillStyle = Y; c.fillRect(103, y, 5, 13); c.fillStyle = D; c.fillRect(101, y - 3, 9, 2.4); } wTower(c, 236, 0, 34, 140, B, L, Y, 1.4); });
      aArch(c, D, 0, 148, 164); aArch(c, k ? "#ff8a30" : "#1a0505", 0, 128, 152);
      aBoth(c, () => {   // the two leaves
        c.save(); c.beginPath(); c.moveTo(k ? 12 : 1, 0); c.lineTo(k ? 12 : 1, -152); c.lineTo(66, -152); c.lineTo(66, 0); c.clip(); const g = c.createLinearGradient(0, -150, 0, 0); g.addColorStop(0, "#3c1210"); g.addColorStop(1, "#1e0707"); aArch(c, g, 0, 126, 150);
        for (const y of [-118, -86, -54, -22]) { c.fillStyle = "#6e2a1c"; c.fillRect(0, y, 66, 5); for (let x = 6; x < 64; x += 12) wEll(c, L, x, y + 2.5, 1.9, 1.9); } c.fillStyle = "#6e2a1c"; for (const x of [16, 34, 51]) c.fillRect(x, -150, 2.4, 150); c.strokeStyle = L; c.lineWidth = 2.6; c.beginPath(); c.arc(k ? 22 : 11, -66, 6.4, 0, 7); c.stroke(); c.restore();
      });
      for (const [x, s] of [[-52, 1], [-26, 0.9], [0, 1.1], [28, 0.92], [54, 1]]) { wShade(c, x, -163, 26 * s, "hang", D, x < 0 ? 1 : -1, 1.3); wPoly(c, D, [x - 2, -180, x - 18, -196, x - 13, -178, x + 13, -178, x + 18, -196, x + 2, -180]); }   // the angels that were shut out
      c.fillStyle = B; c.fillRect(-72, -166, 144, 8); c.fillStyle = L; c.fillRect(-72, -166, 144, 1.4);
    },
    live(k) { for (const x of [-107, 107]) { glow(x, -204, 60, "#ff7030", 0.6 + 0.08 * Math.sin(tm / 5 + x)); flame(x, -188, 34 + k * 20, "fire", x); } if (k > 0.02) { glow(0, -70, 120, "#ff7a28", 0.5 * k + 0.08 * Math.sin(tm / 7)); for (const [x, w, h] of [[-250, 90, 46], [-172, 40, 34], [180, 50, 36], [262, 80, 48]]) aFire(x, -96, w, h, k); } },
    floor(c, r, q) { c.fillStyle = "#3a201e"; c.fillRect(0, 0, 240, 17); for (let x = 0; x < 240; x += 48) { c.fillStyle = "#55302a"; c.fillRect(x + 1, 1.8, 46, 13); c.fillStyle = "#7a4638"; c.fillRect(x + 1, 1.8, 46, 1.4); for (const [a, b] of [[4, 5], [42, 5], [4, 12], [42, 12], [23, 5], [23, 12]]) wEll(c, "#a86a50", x + a, b, 1.4, 1.4); } c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.8); c.fillStyle = q[3]; c.fillRect(0, 16, 240, 1.6); }
  },
  { // Megaera: the great tomb, its lid thrown open until the last day
    f: 0.22, col: ["#40245c", "#8e66b4", "#1e0f30", "#ffb070"], turn: { burn: "fire" }, amb: "#c0806c", say: "The tombs burst open. Keep off the walls.",
    paint(c, r, k, [B, L, D, Y]) {
      aBoth(c, () => { for (const [x, h] of [[176, 176], [222, 138], [270, 160]]) { c.fillStyle = D; c.beginPath(); c.moveTo(x, -h); c.bezierCurveTo(x + 19, -h * 0.6, x + 17, -h * 0.16, x + 6, 0); c.lineTo(x - 6, 0); c.bezierCurveTo(x - 17, -h * 0.16, x - 19, -h * 0.6, x, -h); c.fill(); wLine(c, L, 0.9, [x - 4, -h + 26, x - 11, -h * 0.4, x - 9, -h * 0.14]); } });
      for (let i = 0; i < 3; i++) { const w = 300 - i * 34; c.fillStyle = i % 2 ? "#3a2054" : B; c.fillRect(-w / 2, -8 - i * 8, w, 8.4); c.fillStyle = L; c.fillRect(-w / 2, -8 - i * 8, w, 1); }
      c.fillStyle = B; c.fillRect(-104, -92, 208, 68); c.fillStyle = L; c.fillRect(-110, -98, 220, 7); c.fillRect(-108, -28, 216, 4); c.fillStyle = D; c.fillRect(-104, -91, 208, 2.4);
      for (let i = 0; i < 6; i++) { const x = -84 + i * 33.6; c.save(); c.translate(x, -30); aArch(c, D, 0, 22, 50); if (i % 2) aRobe(c, 0, 0, 0.86, "#5a3a7c", L, i < 3 ? 1 : -1, 0); else wEll(c, "#5a3a7c", 0, -20, 7, 9); c.restore(); }
      wEll(c, "#160a24", 0, -98, 96, 5); aBoth(c, () => { c.fillStyle = D; c.fillRect(124, -72, 14, 48); c.fillRect(119, -76, 24, 5); });
      if (!k) { c.save(); c.translate(112, -98); c.rotate(-2.46); c.fillStyle = B; c.fillRect(0, -7, 214, 14); wPoly(c, B, [6, -7, 30, -22, 184, -22, 208, -7]); c.fillStyle = L; c.fillRect(0, 5, 214, 2); c.restore(); }
      else { for (const [x, a] of [[-132, -0.42], [140, 0.5]]) { c.save(); c.translate(x, -14); c.rotate(a); c.fillStyle = B; c.fillRect(-54, -16, 108, 14); wPoly(c, B, [-54, -16, -34, -30, 38, -30, 54, -16]); c.fillStyle = L; c.fillRect(-54, -17, 108, 1.6); c.restore(); } for (const [x, y, a] of [[-60, -90, 1.4], [30, -88, 1.8], [80, -60, 2.4]]) aCrack(c, r, x, y, a, 60, "#ffa050", 1.6); }
    },
    live(k) { glow(0, -112, 100 + k * 60, "#ff7a30", 0.45 + k * 0.25 + 0.06 * Math.sin(tm / 6)); aFire(0, -97, 176, 36 + k * 54, 1); for (const x of [-131, 131]) { glow(x, -84, 34, "#ff8a40", 0.5); flame(x, -74, 22 + k * 16, "fire", x); } },
    floor(c, r, q) { aSlabs(c, 20, 60, q); for (let x = 30; x < 240; x += 60) { c.save(); c.translate(x, 18); aArch(c, q[3], 0, 26, 14); wEll(c, "#d8c8e8", 0, -6, 3, 3.2); c.fillStyle = q[3]; c.fillRect(-1.8, -7, 1.2, 1.4); c.fillRect(0.6, -7, 1.2, 1.4); c.restore(); wLine(c, "#ff8a4a", 0.8, [x + 22, 3, x + 25, 9, x + 21, 14, x + 24, 19]); } }
  },
  { // Tisiphone and Alecto: the Gorgon on the tower
    f: 0.2, col: ["#3c2258", "#8a64ae", "#1c0e2c", "#c8ffb0"], turn: { stone: 1 }, amb: "#86a48c", say: "Medusa opens her eyes.",
    paint(c, r, k, [B, L, D, Y]) {
      wPoly(c, B, [-128, 0, -118, -210, 118, -210, 128, 0]); for (let x = -122; x < 116; x += 22) c.fillRect(x, -222, 13, 14); c.fillStyle = L; c.fillRect(-120, -210, 240, 1.6); wPoly(c, L, [-128, 0, -118, -210, -114, -210, -123, 0]);
      c.strokeStyle = D; c.lineWidth = 1; c.globalAlpha = 0.5; for (let y = 0; y < 13; y++) for (let x = -120 + (y % 2) * 15; x < 112; x += 30) c.strokeRect(x, -208 + y * 16, 30, 16); c.globalAlpha = 1;
      aBoth(c, () => { c.fillStyle = B; c.fillRect(126, -74, 180, 74); for (let x = 130; x < 300; x += 16) c.fillRect(x, -82, 10, 9); c.fillStyle = L; c.fillRect(126, -74, 180, 1.4); wTower(c, 214, 0, 30, 126, B, L, "#ffb070", 1.3); });
      const S = k ? "#9aa894" : "#6a4c88", S2 = k ? "#c8d4bc" : "#9c7cc0", cy = -104; c.lineCap = "round";
      for (let i = 0; i < 17; i++) {   // the snakes
        const a = -Math.PI * (0.04 + i / 16 * 0.92), l = 84 + (i * 29 % 26), x0 = Math.cos(a) * 34, y0 = cy - 14 + Math.sin(a) * 40, x1 = Math.cos(a) * l * 1.06, y1 = cy - 8 + Math.sin(a) * l * 0.98, m = i % 2 ? 16 : -16;
        c.strokeStyle = i % 2 ? S : "#54386e"; if (k) c.strokeStyle = i % 2 ? "#87957f" : "#6f7d6c"; c.lineWidth = 7.4; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + (x1 - x0) * 0.33 - Math.sin(a) * m, y0 + (y1 - y0) * 0.33 + Math.cos(a) * m, x0 + (x1 - x0) * 0.66 + Math.sin(a) * m, y0 + (y1 - y0) * 0.66 - Math.cos(a) * m, x1, y1); c.stroke();
        c.save(); c.translate(x1, y1); c.rotate(a + (m > 0 ? 0.4 : -0.4)); wPoly(c, c.strokeStyle, [-4, -4.6, 6, -5, 13, 0, 6, 5, -4, 4.6]); wEll(c, k ? Y : D, 5, -2, 1.3, 1.3); c.restore();
      }
      c.lineCap = "butt"; wPoly(c, S, [-36, cy - 34, -22, cy - 52, 22, cy - 52, 36, cy - 34, 34, cy + 14, 18, cy + 44, 0, cy + 52, -18, cy + 44, -34, cy + 14]); wPoly(c, S2, [-36, cy - 34, -22, cy - 52, -12, cy - 50, -26, cy - 30, -25, cy + 14, -10, cy + 46, -18, cy + 44, -34, cy + 14]);
      wPoly(c, D, [-28, cy - 18, -8, cy - 9, -7, cy - 4, -28, cy - 12]); wPoly(c, D, [28, cy - 18, 8, cy - 9, 7, cy - 4, 28, cy - 12]); wPoly(c, D, [-4, cy + 14, 0, cy + 9, 4, cy + 14, 0, cy + 18]);
      aBoth(c, () => { if (k) { wEll(c, "#0c1408", 17, cy - 3, 9, 6.4); wEll(c, Y, 17, cy - 3, 6.4, 5); c.fillStyle = "#0c1408"; c.fillRect(16.2, cy - 8, 1.8, 10); } else { wLine(c, D, 2.2, [8, cy - 2, 17, cy + 1.6, 26, cy - 3]); } });
      if (k) { wPoly(c, "#0c1408", [-16, cy + 26, 0, cy + 22, 16, cy + 26, 12, cy + 38, 0, cy + 41, -12, cy + 38]); for (const x of [-10, -4, 4, 10]) wPoly(c, "#e8ecd8", [x - 2, cy + 24, x, cy + 32, x + 2, cy + 24]); } else wLine(c, D, 2.4, [-14, cy + 30, -6, cy + 27, 0, cy + 29, 6, cy + 27, 14, cy + 30]);
    },
    live(k) { if (k > 0.02) for (const x of [-17, 17]) glow(x, -107, 44 + 8 * Math.sin(tm / 11), "#a8ff80", 0.85 * k); },
    floor(c, r, q) { aSlabs(c, 18, 240, q); for (let y = 0; y < 3; y++) for (let x = (y % 2) * 6; x < 246; x += 12) { c.strokeStyle = q[y ? 2 : 0]; c.lineWidth = 0.9; c.globalAlpha = 0.8; c.beginPath(); c.arc(x, 3 + y * 5, 6, 0, Math.PI); c.stroke(); c.globalAlpha = 1; } }
  },
  { // The Minotaur: the way into the labyrinth, under the landslide
    f: 0.22, col: ["#6a1e10", "#d0602c", "#320c06", "#ffd890"], turn: { fall: "rock", every: 180 }, amb: "#a86848", say: "The broken cliff comes down.",
    paint(c, r, k, [B, L, D, Y]) {
      aBoth(c, f => { wPoly(c, B, [310, 0, 310, -214, 270, -196, 236, -150, 206, -138, 176, -92, 150, -70, 128, 0]); wLine(c, L, 1.6, [310, -214, 270, -196, 236, -150, 206, -138, 176, -92, 150, -70]); for (let i = 0; i < 8; i++) aCrack(c, r, 180 + r() * 110, -r() * 110 - 20, 1.2 + r(), 34, D, 1.3); aRubble(c, r, 186, 130, 46 + (f > 0 ? 10 : 0), [B, L, D]); });
      wPoly(c, B, [-122, 0, -114, -140, -76, -140, -72, 0]); wPoly(c, B, [122, 0, 114, -140, 76, -140, 72, 0]); wPoly(c, L, [-122, 0, -114, -140, -110, -140, -117, 0]); wPoly(c, L, [72, 0, 76, -140, 80, -140, 77, 0]);
      for (let i = 0; i < 6; i++) { const w = 146 - i * 23, h = 138 - i * 20; c.fillStyle = i % 2 ? D : mixHex("#5a1a0e", "#1c0502", i / 6); c.fillRect(-w / 2 + (i % 2 ? 6 : -3) * (i > 0), -h, w, h); } wPoly(c, "#120301", [-10, 0, -10, -34, 8, -34, 8, 0]);
      aBoth(c, () => { c.save(); c.translate(97, -128); for (let i = 0; i < 5; i++) aMeander(c, -14, 14, i * 24, 2.8, L, 1.1); c.restore(); });
      if (!k) { c.fillStyle = B; c.fillRect(-134, -164, 268, 25); c.fillStyle = L; c.fillRect(-134, -164, 268, 1.8); c.fillStyle = D; c.fillRect(-134, -141, 268, 2.4); aMeander(c, -128, 128, -158, 4, L, 1.3); }
      else { c.save(); c.translate(-72, -150); c.rotate(-0.1); c.fillStyle = B; c.fillRect(-62, -12, 112, 25); c.fillStyle = L; c.fillRect(-62, -12, 112, 1.8); c.restore(); c.save(); c.translate(60, -66); c.rotate(0.9); c.fillStyle = B; c.fillRect(-56, -12, 112, 25); c.fillStyle = L; c.fillRect(-56, -12, 112, 1.8); aMeander(c, -52, 48, -6, 4, L, 1.3); c.restore(); aRubble(c, r, 20, 190, 54, [B, L, D]); }
      c.save(); c.translate(k ? -30 : 0, k ? -36 : -156); if (k) c.rotate(-0.5); c.lineCap = "round";   // the skull with its horns
      aBoth(c, () => { c.fillStyle = "#e2b98c"; c.beginPath(); c.moveTo(14, -10); c.bezierCurveTo(48, -10, 82, -14, 88, -56); c.bezierCurveTo(74, -30, 44, -26, 12, -22); c.fill(); }); wPoly(c, "#e2b98c", [-20, -22, 20, -22, 24, -6, 11, 10, 9, 34, -9, 34, -11, 10, -24, -6]); wPoly(c, "#b07a50", [4, -22, 20, -22, 24, -6, 11, 10, 9, 34, 2, 34]); aBoth(c, () => { wPoly(c, "#260703", [6, -8, 17, -11, 15, 1, 8, 3]); wEll(c, "#260703", 4, 27, 2, 3.2); }); c.restore(); c.lineCap = "butt";
    },
    live(k) { const a = 0.5 + 0.5 * Math.sin(tm / 50); if (!k) for (const x of [-12, 12]) glow(x, -160, 12, "#ff5020", 0.7 * a); else glow(0, -60, 100, "#ff7030", 0.2 * k); },
    floor(c, r, q) { c.fillStyle = q[1]; c.fillRect(0, 0, 240, 22); c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.9); c.strokeStyle = q[3]; c.lineWidth = 1.5; for (let x = 4; x < 236; x += 8) for (let y = 5; y < 19; y += 7) { c.beginPath(); if (r() < 0.5) { c.moveTo(x, y); c.lineTo(x + 8, y); } else { c.moveTo(x, y); c.lineTo(x, y + 7); } c.stroke(); } c.fillStyle = q[2]; c.fillRect(0, 20, 240, 2.4); }
  },
  { // Nessus: the falls of Phlegethon, and the tyrants standing in the boiling blood
    f: 0.22, col: ["#641a0e", "#d8602a", "#300a05", "#ffd890"], turn: { flood: "#8e1410", foam: "#ff8a5a", deep: 10, slow: 0.86, hot: 1 }, amb: "#c0523c", say: "Phlegethon breaks its banks.",
    paint(c, r, k, [B, L, D]) {
      wPoly(c, B, [-310, 0, -310, -178, -250, -186, -210, -166, -150, -176, -96, -160, -70, -166, 70, -166, 98, -160, 150, -178, 214, -164, 262, -184, 310, -176, 310, 0]); wLine(c, L, 1.8, [-310, -178, -250, -186, -210, -166, -150, -176, -96, -160, -70, -166]); wLine(c, L, 1.8, [70, -166, 98, -160, 150, -178, 214, -164, 262, -184, 310, -176]);
      for (let i = 0; i < 26; i++) { const x = -300 + r() * 600; if (Math.abs(x) > 60) aCrack(c, r, x, -150 + r() * 60, 1.3 + r() * 0.5, 60, D, 1.6); }
      aBoth(c, () => { for (let i = 0; i < 3; i++) { c.save(); c.translate(118 + i * 66, 0); aArch(c, D, 0, 48, 98 - i * 10); c.strokeStyle = L; c.globalAlpha = 0.6; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 24 - (98 - i * 10), 24, Math.PI, 0); c.stroke(); c.globalAlpha = 1; c.restore(); } });
      const w = k ? 92 : 46; wPoly(c, "#7a0c0a", [-w, -166, w, -166, w * 1.16, 2, -w * 1.16, 2]); for (let i = 0; i < w / 2.4; i++) { const x = -w + r() * w * 2, y = -164 + r() * 90; wLine(c, r() < 0.4 ? "#ff6a3a" : "#b01c12", 1 + r() * 2.4, [x, y, x * 1.12, y + 30 + r() * 50]); } c.fillStyle = "#c03018"; c.beginPath(); c.moveTo(-w, -167); c.quadraticCurveTo(0, -171, w, -167); c.quadraticCurveTo(w * 0.5, -156, 0, -159); c.quadraticCurveTo(-w * 0.5, -154, -w, -167); c.fill(); c.strokeStyle = "#ff9a60"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-w, -167); c.quadraticCurveTo(0, -171, w, -167); c.stroke();
      for (const [x, y, s] of [[-176, -4, 1], [-120, 2, 1.25], [138, 0, 1.2], [196, -4, 1], [-232, 0, 0.9], [250, 0, 0.94]]) {   // up to the eyebrows, as the law has it
        c.save(); c.translate(x, y); c.scale(s, s); wEll(c, D, 0, -10, 10, 12); wPoly(c, D, [-11, -14, -13, -28, -6, -21, 0, -31, 6, -21, 13, -28, 11, -14]); wLine(c, L, 1, [-11, -14, -13, -28, -6, -21, 0, -31]); c.fillStyle = "#ffb060"; c.fillRect(-5.4, -11, 3, 2); c.fillRect(2.4, -11, 3, 2); c.restore();
      }
    },
    live(k) {
      const w = 46 + 46 * k; glow(0, -20, w * 1.7, "#ff5a30", 0.4); X.strokeStyle = "#ff9a60"; X.lineWidth = 1.4;
      for (let i = 0; i < 16; i++) { const u = (tm / 44 + i * 0.381) % 1, x = -w + (i * 61 % 100) / 100 * w * 2; X.globalAlpha = 0.6 * (1 - u); X.beginPath(); X.moveTo(x * (1 + u * 0.14), -164 + u * 150); X.lineTo(x * (1.02 + u * 0.14), -148 + u * 158); X.stroke(); }
      X.globalAlpha = 1; for (let i = 0; i < 5; i++) { const u = (tm / 70 + i / 5) % 1; X.globalAlpha = (1 - u) * 0.5; X.drawImage(puff("#ff9a70"), -w * 1.1 + i * w * 0.5 - 14 - u * 12, -20 - u * 34, 36 + u * 20, 24 + u * 14); } X.globalAlpha = 1;
    },
    floor(c, r, q) { c.fillStyle = q[3]; c.fillRect(0, 0, 240, 20); let x = 0; while (x < 238) { const w = Math.min(240 - x, 14 + r() * 18); c.fillStyle = r() < 0.5 ? q[1] : "#6a2612"; c.beginPath(); c.moveTo(x + 1.6, 1); c.lineTo(x + w - 2, 0.6); c.quadraticCurveTo(x + w, 8, x + w - 3, 14); c.lineTo(x + 3, 15); c.quadraticCurveTo(x, 8, x + 1.6, 1); c.fill(); c.fillStyle = "#c01c14"; c.fillRect(x - 0.6, 3, 1.4, 15); x += w; } c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.7); c.fillStyle = "#a01812"; c.fillRect(0, 15, 240, 3); c.fillStyle = "#ff6a40"; c.fillRect(0, 15, 240, 0.8); }
  },
  { // Geryon: the lip of the great pit, and the rings below it
    f: 0.18, col: ["#17483f", "#4fae9c", "#0a2623", "#d8fff4"], turn: { plunge: 1 }, same: 1, hide: 5, amb: "#4c7f78", say: "The rock breaks loose, and falls.",
    paint(c, r, k, [B, L, D]) {
      for (let i = 0; i < 8; i++) {   // the ten ditches, going down
        const u = i / 8, rx = 300 - u * 250, y = -128 + u * 92, ry = 40 - u * 30; wEll(c, mixHex("#2a7c6f", "#051413", Math.min(1, u * 1.15 + 0.08)), 0, y + 12, rx, ry); wEll(c, mixHex("#1d5a50", "#030b0a", Math.min(1, u * 1.2)), 0, y + 17, rx - 6, ry - 3);
        c.strokeStyle = L; c.lineWidth = 1.2; c.globalAlpha = 0.75 - u * 0.6; c.beginPath(); c.ellipse(0, y + 12, rx, ry, 0, Math.PI, 0); c.stroke(); c.globalAlpha = 1;
        for (let j = 0; j < 9 - i; j++) { const a = Math.PI + (j + 0.5) / (9 - i) * Math.PI, x = Math.cos(a) * (rx - 10), yy = y + 14 + Math.sin(a) * (ry - 4); c.fillStyle = "#ffb060"; c.globalAlpha = 0.7 - u * 0.5; c.fillRect(x, yy, 1.6, 1.4); c.globalAlpha = 1; }
      }
      wEll(c, "#010504", 0, -22, 44, 9);
      for (const s of [-1, 1]) { const w = s < 0 ? 1 : 0.86; c.save(); c.scale(s * w, w); wPoly(c, B, [360, 6, 360, -236, 250, -236, 236, -200, 212, -190, 220, -150, 188, -132, 196, -92, 168, -70, 178, -34, 160, 6]); wLine(c, L, 1.6, [250, -236, 236, -200, 212, -190, 220, -150, 188, -132, 196, -92, 168, -70, 178, -34, 160, 6]); wPoly(c, D, [360, 6, 360, -236, 286, -236, 262, -170, 270, -110, 236, -60, 240, 6]); c.restore(); }
      wPoly(c, "#8fe0d0", [-214, -196, -196, -200, -186, -150, -150, -84, -120, -44, -138, -40, -170, -84, -204, -146]); for (let i = 0; i < 12; i++) { const u = r(); wLine(c, "#e8fff8", 1, [-208 + u * 14, -190, -196 + u * 14, -144, -158 + u * 16, -84, -132 + u * 10, -48]); }
    },
    move: (k, t) => [0, -Math.min(120, t * 0.07) * k, 0],
    live(k, t) {
      for (let i = 0; i < 4; i++) { const u = (tm / 90 + i / 4) % 1; X.globalAlpha = 0.4 * (1 - u); X.drawImage(puff("#c8fff0"), -150 + i * 6 - u * 10, -56 - u * 22, 50, 26 + u * 10); } X.globalAlpha = 1;
      if (k > 0.02) for (let i = 0; i < 9; i++) {   // ledges and stones rush past, upwards
        const v = 1.6 + (i % 3) * 1.3, y = 40 - ((t * v + i * 97) % 330), x = ((i * 173) % 560) - 280, w = 18 + i % 3 * 16; X.globalAlpha = 0.85 * k; wPoly(X, i % 2 ? "#123a34" : "#0a2623", [x - w, y, x - w * 0.6, y - 9, x + w * 0.3, y - 11, x + w, y - 2, x + w * 0.5, y + 12, x - w * 0.4, y + 15]); wLine(X, "#4fae9c", 1, [x - w, y, x - w * 0.6, y - 9, x + w * 0.3, y - 11, x + w, y - 2]);
      }
      if (k > 0.02) { X.strokeStyle = "#c8fff0"; X.lineWidth = 1; for (let i = 0; i < 26; i++) { const y = 40 - ((t * (7 + i % 4 * 2) + i * 53) % 330), x = ((i * 119) % 600) - 300; X.globalAlpha = 0.28 * k; X.beginPath(); X.moveTo(x, y); X.lineTo(x, y + 26); X.stroke(); } }
      X.globalAlpha = 1;
    },
    floor(c, r, q) { aSlabs(c, 19, 240, q); for (let x = 12; x < 240; x += 24) { c.strokeStyle = "#d8b85a"; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, 9.6, 7, 4.6, 0, 0, 7); c.stroke(); c.strokeStyle = "#c04a4a"; c.beginPath(); c.moveTo(x - 12, 9.6); c.bezierCurveTo(x - 6, 1, x + 6, 18, x + 12, 9.6); c.moveTo(x - 12, 9.6); c.bezierCurveTo(x - 6, 18, x + 6, 1, x + 12, 9.6); c.stroke(); wEll(c, q[0], x, 9.6, 1.6, 1.6); } }
  },
  { // Malacoda: the cauldron, between the halves of the broken bridge
    f: 0.22, col: ["#14423b", "#46a08e", "#08201d", "#ffc070"], turn: { burn: "pitch" }, hide: 5, amb: "#88987a", say: "The pitch boils over. Keep off the edges.",
    paint(c, r, k, [B, L, D, Y]) {
      aBoth(c, f => { c.fillStyle = B; c.beginPath(); c.moveTo(310, 0); c.lineTo(310, -112); c.lineTo(f > 0 ? 158 : 178, -120); c.lineTo(f > 0 ? 166 : 170, -106); c.lineTo(f > 0 ? 150 : 184, -98); c.quadraticCurveTo(214, -92, 236, 0); c.fill(); wLine(c, L, 1.8, [310, -112, f > 0 ? 158 : 178, -120]); c.strokeStyle = D; c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(214 + i * 18, -114); c.lineTo(222 + i * 20, -72 + i * 6); c.stroke(); } for (let x = 190; x < 306; x += 22) c.fillRect(x, -126, 6, 12); });
      c.fillStyle = "#0b2a27"; c.beginPath(); c.moveTo(-112, -118); c.bezierCurveTo(-130, -60, -92, -14, -52, -12); c.lineTo(52, -12); c.bezierCurveTo(92, -14, 130, -60, 112, -118); c.fill();
      wPoly(c, "#0b2a27", [-70, -30, -88, 2, -76, 2, -50, -16]); wPoly(c, "#0b2a27", [70, -30, 88, 2, 76, 2, 50, -16]); c.strokeStyle = L; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-112, -116); c.bezierCurveTo(-128, -60, -92, -14, -54, -13); c.stroke();
      for (const y of [-92, -58]) { c.strokeStyle = "#1d5a50"; c.lineWidth = 3; c.beginPath(); c.moveTo(y < -80 ? -116 : -108, y); c.quadraticCurveTo(0, y + 15, y < -80 ? 116 : 108, y); c.stroke(); for (let i = -4; i <= 4; i++) wEll(c, L, i * 25, y + 7.6 - i * i * 0.45, 2, 2); }
      wEll(c, "#1d5a50", 0, -118, 122, 13); wEll(c, L, 0, -120, 120, 11); wEll(c, "#050a09", 0, -118.6, 112, 9); aBoth(c, () => { c.strokeStyle = "#1d5a50"; c.lineWidth = 5; c.beginPath(); c.arc(126, -92, 13, -1.4, 2.6); c.stroke(); });
      for (const [x, s, f] of [[-70, 30, 1], [-34, 26, -1], [18, 32, 1], [58, 27, -1]]) { c.save(); c.beginPath(); c.rect(-130, -200, 260, 82); c.clip(); wShade(c, x, -118 + s * 0.5, s, "reach", "#050a09", f, 1.3); c.restore(); }
      for (const [x, a] of [[-92, -0.34], [84, 0.42], [40, 0.16]]) { c.save(); c.translate(x, -116); c.rotate(a); c.fillStyle = D; c.fillRect(-1.6, -74, 3.2, 84); wLine(c, D, 3, [-8, -92, -8, -76, 8, -76, 8, -92]); wLine(c, D, 3, [0, -76, 0, -96]); c.restore(); }
      if (k) for (let i = 0; i < 12; i++) { const x = -108 + i * 19.6 + r() * 6, l = 30 + r() * 70; c.strokeStyle = "#050a09"; c.lineWidth = 7 + r() * 7; c.lineCap = "round"; c.beginPath(); c.moveTo(x, -114); c.quadraticCurveTo(x * 1.06, -114 + l * 0.5, x * (l > 60 ? 0.96 : 1.04), -114 + l); c.stroke(); c.lineCap = "butt"; wLine(c, "#5cb8a4", 0.9, [x - 2, -108, x * 1.04 - 2, -114 + l * 0.6]); }
    },
    live(k) {
      glow(0, -6, 110, "#ff8a30", 0.4 + k * 0.2 + 0.06 * Math.sin(tm / 6)); aFire(0, 2, 120, 22 + k * 20, 1);
      for (let i = 0; i < 7; i++) { const u = (tm / 60 + i * 0.29) % 1, x = -92 + (i * 53 % 184); X.globalAlpha = 1 - u; X.fillStyle = "#0a1a18"; X.beginPath(); X.arc(x, -119 - u * (4 + k * 14), 2 + u * 4, 0, 7); X.fill(); X.strokeStyle = "#7ad0be"; X.lineWidth = 0.8; X.stroke(); } X.globalAlpha = 1;
    },
    floor(c, r, q) { c.fillStyle = "#050d0c"; c.fillRect(0, 0, 240, 22); for (let x = 0; x < 240; x += 12) { c.fillStyle = q[1]; c.fillRect(x, 0, 6, 15); c.fillStyle = q[0]; c.globalAlpha = 0.5; c.fillRect(x, 1, 1.2, 13); c.globalAlpha = 1; } c.fillStyle = q[1]; c.fillRect(0, 0, 240, 4.4); c.fillRect(0, 12, 240, 3.4); c.fillStyle = q[0]; c.fillRect(0, 0, 240, 1.7); c.fillStyle = "#0c2420"; for (let x = 4; x < 240; x += 17) wEll(c, "#0f302b", x + r() * 6, 21, 7, 2.4); }
  },
  { // Antaeus: the well of the giants, and Nimrod's horn on its chain
    f: 0.2, col: ["#2f6288", "#8cc4e4", "#173c5a", "#ffffff"], turn: { fall: "icicle", every: 170 }, amb: "#6d95bc", say: "The ice above him cracks.",
    paint(c, r, k, [B, L, D, Y]) {
      for (const [x, s, f] of [[-226, 1.75, 1], [-92, 2.15, 1], [98, 2.15, -1], [230, 1.75, -1]]) wGiant(c, x, -34, s, "#3b7098", "#7fb6d8", f);
      c.fillStyle = B; c.beginPath(); c.moveTo(-310, 0); c.lineTo(-310, -86); c.quadraticCurveTo(0, -46, 310, -86); c.lineTo(310, 0); c.fill(); c.strokeStyle = L; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-310, -86); c.quadraticCurveTo(0, -46, 310, -86); c.stroke();
      c.strokeStyle = D; c.lineWidth = 1.3; for (let j = 1; j < 5; j++) { c.beginPath(); c.moveTo(-310, -86 + j * 18); c.quadraticCurveTo(0, -46 + j * 13, 310, -86 + j * 18); c.stroke(); } for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) { const x = -300 + i * 40 + (j % 2) * 20, u = x / 310, y = -66 + j * 15 + (-20 + j * 3) * u * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14); c.stroke(); }
      for (let i = 0; i < 26; i++) { const x = -300 + r() * 600, y = -66 - 20 * (x / 310) ** 2 + 2; wPoly(c, Y, [x - 3, y, x, y + 8 + r() * 14, x + 3, y]); }
      wHang(c, D, -44, -236, k ? -190 : -152, 6); if (!k) wHang(c, D, 52, -236, -150, 6); else wHang(c, D, 52, -236, -206, 6);
      c.save(); if (k) { c.translate(-10, 92); c.rotate(0.34); } c.fillStyle = "#1d4666"; c.beginPath(); c.moveTo(-104, -112); c.bezierCurveTo(-92, -150, -52, -160, 0, -152); c.bezierCurveTo(46, -146, 74, -152, 92, -176); c.lineTo(100, -170); c.bezierCurveTo(84, -130, 44, -118, 0, -122); c.bezierCurveTo(-32, -126, -56, -116, -60, -92); c.fill(); wEll(c, "#0d2a42", -82, -101, 25, 10, 0.46); c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.moveTo(-104, -112); c.bezierCurveTo(-92, -150, -52, -160, 0, -152); c.bezierCurveTo(46, -146, 74, -152, 92, -176); c.stroke(); for (const [x, y, h] of [[-46, -155, 36], [50, -146, 27]]) { c.fillStyle = "#c9a24a"; c.fillRect(x - 4, y, 9, h); c.fillStyle = "#ffe9a8"; c.fillRect(x - 4, y, 2, h); } c.restore();
    },
    live(k) { if (k > 0.02) for (let i = 0; i < 10; i++) { const u = (tm / 80 + i * 0.137) % 1; X.globalAlpha = 0.7 * k * (1 - u); X.fillStyle = "#ffffff"; X.fillRect(-280 + (i * 163 % 560), -230 + u * 180, 1.6, 1.6); } X.globalAlpha = 1; },
    floor(c, r, q) { aSlabs(c, 24, 80, q); c.strokeStyle = q[2]; c.lineWidth = 1; c.strokeRect(-4, 12, 248, 12); for (let x = 40; x < 240; x += 80) c.fillRect(x, 12, 1.2, 12); c.fillStyle = "#ffffff"; for (let x = 2; x < 240; x += 9) { const h = 2 + r() * 6; wPoly(c, "#eefaff", [x, 0, x + 6, 0, x + 3, h]); } c.fillRect(0, 0, 240, 1.8); }
  },
  { // Lucifer: what he was, held in the glacier behind him
    f: 0.16, col: ["#1f4d74", "#a8dcf4", "#0c2540", "#ffffff"], turn: { freeze: 1 }, amb: "#5f8cbc", say: "The throne room freezes.",
    paint(c, r, k, [B, L, D, Y]) {
      wPoly(c, "#2a5c86", [-310, 4, -310, -150, -262, -186, -226, -170, -180, -216, -120, -204, -70, -236, 74, -236, 118, -206, 176, -220, 220, -174, 268, -190, 310, -152, 310, 4]);
      c.save(); c.globalAlpha = 0.95; const cy = -112;
      for (const [a, l, w, o] of [[-0.62, 268, 62, 0.75], [-0.16, 286, 54, 0.88], [0.24, 236, 44, 1]]) aBoth(c, () => {   // three pairs of wings
        c.save(); c.translate(16, cy + 6); c.rotate(a); c.fillStyle = D; c.globalAlpha = o * 0.86; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(l * 0.4, -w * 0.6, l, -w * 0.2);
        for (let i = 0; i < 5; i++) { const u = 1 - (i + 1) / 5, v = 1 - i / 5; c.quadraticCurveTo(l * (u + v) / 2, w * 0.34, l * u + 4, w * (0.95 - u * 0.4)); } c.lineTo(0, 10); c.fill();
        c.strokeStyle = k ? "#dff6ff" : "#4f8cb4"; c.lineWidth = k ? 1.6 : 1.1; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(l * 0.4, -w * 0.6, l, -w * 0.2); c.stroke(); for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(l * 0.2, -w * 0.26); c.quadraticCurveTo(l * (1 - i / 5), -w * 0.1, l * (1 - i / 5) + 4, w * (0.95 - (1 - i / 5) * 0.4)); c.stroke(); } c.restore();
      });
      c.globalAlpha = 1; wPoly(c, D, [-58, 4, -54, -56, -38, -96, -18, -112, 18, -112, 38, -96, 54, -56, 58, 4]); wPoly(c, "#17395a", [-40, 4, -36, -52, -22, -92, 0, -100, 0, 4]);
      for (const [x, f] of [[-23, -1], [23, 1], [0, 0]]) { wEll(c, x ? "#12304e" : D, x, -136 - (x ? 0 : 4), x ? 13 : 16, x ? 18 : 22); const e = k ? "#ffffff" : "#8cc8e8"; c.fillStyle = e; if (x) c.fillRect(x + f * 4 - 2.4, -140, 5, 2.4); else { c.fillRect(-9, -146, 6, 2.8); c.fillRect(3, -146, 6, 2.8); c.fillStyle = "#061627"; c.fillRect(-7, -129, 14, 3); } }   // one head, three faces
      aBoth(c, () => { c.strokeStyle = D; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(9, -158); c.quadraticCurveTo(30, -172, 26, -200); c.stroke(); c.lineCap = "butt"; }); c.restore();
      c.strokeStyle = L; c.lineWidth = 1.2; c.globalAlpha = 0.5; for (let i = 0; i < 26; i++) { const x = -300 + r() * 600, y = -r() * 190, l = 20 + r() * 50, a = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0.9 : 2.2); wLine(c, L, 0.8 + r(), [x, y, x + Math.cos(a) * l, y - Math.sin(a) * l]); } c.globalAlpha = 1;
      wLine(c, Y, 2, [-310, -150, -262, -186, -226, -170, -180, -216, -120, -204, -70, -236]); wLine(c, Y, 2, [74, -236, 118, -206, 176, -220, 220, -174, 268, -190, 310, -152]);
      for (let i = 0; i < 22; i++) { const x = -300 + i * 28 + r() * 10, h = 16 + r() * (Math.abs(x) > 90 ? 58 : 14); wPoly(c, i % 2 ? "#4f93bc" : "#3a7aa6", [x - 8, 3, x - 2 + r() * 4, -h, x + 8, 3]); wLine(c, Y, 0.9, [x - 8, 3, x, -h]); }
      if (k) for (let i = 0; i < 12; i++) aCrack(c, r, -230 + i * 42, -170 + r() * 90, r() * 6.28, 74, "#e8fbff", 1.8);
    },
    live(k) { const a = 0.5 + 0.5 * Math.sin(tm / 46); for (const x of [-6, 6]) glow(x, -144, 12 + k * 10, "#bfeaff", 0.55 * a + 0.4 * k); glow(0, -110, 150, "#6fb8ff", 0.16 + 0.2 * k); },
    floor(c, r, q) { const g = c.createLinearGradient(0, 0, 0, 50); g.addColorStop(0, "#bfe8fa"); g.addColorStop(0.2, "#5d9cc4"); g.addColorStop(1, "#1c4668"); c.fillStyle = g; c.fillRect(0, 0, 240, 50); for (const [x, m, f] of [[26, "drift", 1], [78, "curl", -1], [128, "drift", -1], [178, "reach", 1], [220, "curl", 1]]) wShade(c, x, m === "reach" ? 38 : 34, 24, m, "#123452", f, 1.1); c.fillStyle = "#ffffff"; c.fillRect(0, 0, 240, 2); c.globalAlpha = 0.5; for (let i = 0; i < 7; i++) aCrack(c, r, r() * 240, 3, 0.4 + r() * 2.2, 40, "#ffffff", 1); c.globalAlpha = 1; }
  }
];

// ---------- the turn ----------
let arn = null;   // { q, bi, t: steps since the turn (0 = not yet), k: 0..1 how far it has turned, e: 0..1 how strong its effect is now, ... }
const FALL_WARN = 58, EDGE_W = 34;
function arenaReset() {   // from load()
  wAmb = wWeather = null; arn = null;
  if (!boss) return;
  const bi = ci * 2 + (n > 9 ? 1 : 0);
  wWeather = ARENA[bi].sky ?? null;
  arn = { q: ARENA[bi], bi, t: 0, k: 0, e: 0, mh: 0, falls: [], rub: [], next: 60, pic: [], tile: null, key: "" };
}
const arenaFoes = () => en.filter(e => e.boss && !e.dead && !e.lcl);
// The fight turns when the guardians are down to half of their health, when one of a pair falls, or when someone else takes his place.
function arenaTurned() {
  const b = arenaFoes(); if (!b.length) return false;
  let hp = 0; for (const e of b) hp += e.hp;
  arn.mh = Math.max(arn.mh, hp); arn.first = arn.first || b[0].bi;
  return hp <= arn.mh * 0.5 || b[0].bi !== arn.first;
}
function arenaTurn() {
  if (!arn || arn.t) return;
  const T = arn.q.turn; arn.t = 1; arn.next = 80;
  sh = Math.max(sh, 9); quake(cam + W / 2, 1.6); SFX.turn(T.flood ? "flood" : T.freeze ? "freeze" : T.burn ? "burn" : T.gild || T.calm || T.stone ? "chime" : "fall");
  if (!(mt > 40)) say(arn.q.say);
}
function stepArena() {
  if (!arn) return;
  const q = arn.q, T = q.turn;
  if (!arn.t) { if (arenaTurned()) arenaTurn(); else return; }
  arn.t++; arn.k = Math.min(1, arn.k + (T.gild || T.stone ? 0.008 : 0.02));
  const live = arenaFoes().length > 0;
  arn.e += ((live ? 1 : 0) - arn.e) * 0.025; if (!live && arn.e < 0.02) arn.e = 0;
  wAmb = mixHex(WC[ci].amb, q.amb, Math.min(arn.k, 0.35 + arn.e * 0.65)); wWeather = q.weather != null && arn.e > 0.3 ? q.weather : q.sky ?? null;
  if (T.plunge && live) sh = Math.max(sh, 1.2);
  if (T.fall) stepFalls(T, live);
  if (T.burn && arn.e > 0.6) stepEdges();
  if (T.flood && p.y >= G - 2 && arn.e > 0.4 && Math.abs(p.vx) > 1.6 && simT % 7 === 0) splash(p.x - p.f * 6, 3);
  if (T.flood && !T.hot && p.brn > 0 && arn.e > 0.5) p.brn = 0;   // water puts a burning man out; Phlegethon does not
}
const splash = (x, k = 6) => { if (!arn || !arn.q.turn.flood) return; for (let i = 0; i < k; i++) fx.push({ x: x + (R() - 0.5) * 12, y: G - 7, vx: (R() - 0.5) * 2.4, vy: -1 - R() * 2, l: 20, c: R() < 0.4 ? arn.q.turn.foam : arn.q.turn.flood }); };
// Dante wades: a little slower on foot, not while rolling. On the frozen floor he slides.
const arenaPace = () => arn && arn.q.turn.flood && p.y >= G - 2 && p.roll <= 0 ? 1 - (1 - arn.q.turn.slow) * arn.e : 1;
const arenaIce = () => !!(arn && arn.q.turn.freeze && arn.e > 0.5);

// Something heavy comes down: a shadow and dust first, then the blow, on whoever stands there. The guardian is not spared.
function stepFalls(T, live) {
  if (live && --arn.next <= 0) {
    arn.next = T.every * (0.8 + R() * 0.5) | 0;
    arn.falls.push({ x: Math.max(24, Math.min(LW - 24, p.x + p.vx * 26 + (R() - 0.5) * 70)), t: 0, y: -40, vy: 0, a: (R() * 1000) | 0, k: T.fall });
  }
  arn.falls = arn.falls.filter(o => {
    o.t++;
    if (o.t < FALL_WARN) { if (o.t % 9 === 0) fx.push({ x: o.x + (R() - 0.5) * 20, y: 20 + R() * 20, vx: 0, vy: 1.6, l: 60, c: WC[ci].dust }); return true; }
    o.vy += 0.9; o.y += o.vy;
    if (o.y < G - 8) return true;
    const w = 17;
    if (Math.abs(p.x - o.x) < w + 6 && p.y > G - 42) hurt((9 + ci * 2) * (DIFFS[diff]?.dmgIn || 1), Math.sign(p.x - o.x) || 1, { np: 1 });
    for (const e of en) if (!e.dead && Math.abs(e.x - o.x) < w + e.w * 0.4 && e.y >= G - 6 && !e.ent) {
      const d = Math.round(e.boss ? Math.min(e.mh * 0.025, Math.max(0, e.hp - 1)) : 20 + ci * 6);
      if (e.boss) { e.hp -= d; e.fl = 8; e.hurtT = 8; } else if ((e.hp -= d) <= 0) kill(e);
      if (SET.dmg && d) fx.push({ x: e.x, y: e.y - e.h - 6, vx: 0, vy: -1.2, l: 34, c: "#ffd86a", t: "-" + d });
    }
    SFX.smash(o.k === "icicle" ? "ice" : o.k === "gold" ? "chest" : "pillar"); sh = Math.max(sh, 6);
    burst(o.x, G - 8, 12, FALLS[o.k][1], o.k === "icicle" ? "ice" : "chip"); burst(o.x, G - 4, 8, WC[ci].dust, "dust"); mark(o.x, "crack", 20);
    arn.rub.push({ x: o.x, k: o.k, a: o.a, f: o.a % 2 ? 1 : -1 }); if (arn.rub.length > 7) arn.rub.shift();
    return false;
  });
}
const FALLS = { drum: ["#6d818b", "#a8b8c0", "#3a4a54"], block: ["#5a2a5c", "#a45a90", "#2b0c30"], gold: ["#c08a22", "#ffe9a0", "#7a5010"], rock: ["#7a2c18", "#d0602c", "#3a1008"], icicle: ["#a8dcf4", "#ffffff", "#5a9cc4"] };
function paintFall(c, k, broken) {   // 44 x 44, centred
  const [B, L, D] = FALLS[k];
  if (k === "icicle") { if (broken) { for (const [x, h] of [[-12, 8], [-4, 13], [6, 10], [13, 6]]) { wPoly(c, B, [x - 5, 20, x - 1, 20 - h, x + 5, 20]); wLine(c, L, 1, [x - 5, 20, x - 1, 20 - h]); } } else { wPoly(c, B, [-9, -22, 9, -22, 5, -2, 0, 22, -4, 2]); wPoly(c, L, [-9, -22, -3, -22, 0, 22, -4, 2]); wPoly(c, D, [4, -22, 9, -22, 5, -2, 0, 22]); } return; }
  if (k === "drum" || k === "gold") {
    c.save(); if (broken) { c.translate(0, 6); c.rotate(0.35); }
    c.fillStyle = B; c.fillRect(-15, -13, 30, 26); c.fillStyle = L; c.fillRect(-15, -13, 5, 26); c.fillStyle = D; for (const x of [-6, 1, 8]) c.fillRect(x, -13, 2, 26); wEll(c, L, 0, -13, 15, 4); wEll(c, D, 0, 13, 15, 3.4); c.restore();
    if (broken) wPoly(c, D, [6, 20, 10, 8, 18, 12, 20, 20]); return;
  }
  const q = broken ? 5 : 0; wPoly(c, B, [-16, 8 + q * 2, -17, -8 + q, -8, -17 + q, 9, -15 + q, 17, -4 + q, 14, 12 + q, -4, 17 + q]); wPoly(c, L, [-17, -8 + q, -8, -17 + q, 9, -15 + q, 4, -10 + q, -9, -10 + q]); wPoly(c, D, [17, -4 + q, 14, 12 + q, -4, 17 + q, 4, 4 + q]);
}
const fallPic = (k, b) => wCache("fall" + k + b, 44, 44, c => { c.translate(22, 22); paintFall(c, k, b); }, 3);

// The walls: fire from the tombs, acid, or boiling pitch comes in from both ends of the arena.
function stepEdges() {
  const w = EDGE_W * arn.e, side = p.x < w ? 1 : p.x > LW - w ? -1 : 0;
  if (side && p.y >= G - 14 && p.inv <= 0) { hurt((5 + ci) * (DIFFS[diff]?.dmgIn || 1), side, { np: 1, kb: 1.2, inv: 40 }); if (arn.q.turn.burn === "fire" && p.hp > 0) burst(p.x, G - 14, 8, "#ff8a30", "ember"); }
  if (simT % 11 === 0) for (const x of [R() * w, LW - R() * w]) burst(x, G - 6, 1, { fire: "#ff9a40", acid: "#c8d860", pitch: "#3a6a60" }[arn.q.turn.burn], arn.q.turn.burn === "fire" ? "ember" : "goo");
}

// ---------- drawing ----------
function arenaBuild() {
  const res = Math.min(2, RS), key = arn.bi + "|" + res; if (arn.key === key) return; arn.key = key;
  const mk = k => wTile(AW, ATOP + 8, ATOP, res, c => { c.translate(AW / 2, 0); arn.q.paint(c, wRng(arn.bi * 77 + 5), k, arn.q.col); arenaHaze(c); });
  arn.pic = [mk(0), arn.q.same ? null : mk(1)];
  arn.tile = wTile(240, 56, 0, Math.min(3, RS), c => arn.q.floor(c, wRng(arn.bi * 31 + 9), WC[ci].led));
}
function arenaHaze(c) {   // its foot stands in the haze of the circle
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop";
  const cv = c.canvas, h = cv ? cv.height : 480, w = cv ? cv.width : 1240, g = c.createLinearGradient(0, h * 0.35, 0, h); g.addColorStop(0, WC[ci].haze + "00"); g.addColorStop(1, WC[ci].haze + (arn.q.haze || (arn.q.hide === 7 ? "30" : "98"))); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
}
function drawArenaBack() {
  if (!arn) return;
  arenaBuild();
  const q = arn.q, f = q.f, x = W / 2 + (LW - W) / 2 * f - cam * f, k = arn.k, m = q.move ? q.move(k, arn.t) : [0, 0, 0];
  X.save(); X.translate(wSnap(x + m[0]), wSnap(G + camY * f + m[1])); if (m[2]) X.rotate(m[2]);
  const put = i => arn.pic[i] && X.drawImage(arn.pic[i], -AW / 2, -ATOP, AW, ATOP + 8);
  if (k < 1 || !arn.pic[1]) put(0);
  if (k > 0 && arn.pic[1]) {
    if (k >= 1) put(1);
    else if (q.turn.gild || q.turn.stone) {   // it spreads from the middle, with a bright rim
      const r = 20 + k * 400, y = q.turn.gild ? -40 : -104; X.save(); X.beginPath(); X.arc(0, y, r, 0, 7); X.clip(); put(1); X.restore();
      X.globalAlpha = 1 - k; X.strokeStyle = q.turn.gild ? "#fff0a8" : "#c8ffb0"; X.lineWidth = 3; X.beginPath(); X.arc(0, y, r, 0, 7); X.stroke(); X.globalAlpha = 1;
    } else { X.globalAlpha = k; put(1); X.globalAlpha = 1; }
  }
  if (q.live) q.live(k, arn.t);
  X.restore();
}
function drawArenaFloor() {   // over the earth, instead of the grass and gravel of the open trials
  if (!arn) return false;
  arenaBuild();
  for (let x = Math.floor(cam / 240) * 240; x < cam + W; x += 240) X.drawImage(arn.tile, x, G, 240.2, 56);
  if (arenaIce() || arn.q.turn.freeze && arn.e > 0) { X.globalAlpha = arn.e * 0.55; X.fillStyle = "#ffffff"; X.fillRect(cam, G, W, 3); X.globalAlpha = 1; }
  for (const o of arn.rub) X.drawImage(fallPic(o.k, 1), o.x - 22, G - 40, 44, 44);
  return true;
}
function drawArenaFront() {   // in front of the figures: water, fire at the walls, what is falling
  if (!arn || !arn.t) return;
  const T = arn.q.turn, e = arn.e;
  for (const o of arn.falls) {
    const u = Math.min(1, o.t / FALL_WARN);
    X.save(); X.globalAlpha = 0.25 + u * 0.45; X.fillStyle = "#000"; X.beginPath(); X.ellipse(o.x, G - 1, 5 + u * 15, 1.6 + u * 2.4, 0, 0, 7); X.fill();
    X.globalAlpha = 0.5 + 0.5 * Math.sin(o.t * 0.5) * u; X.strokeStyle = SET.hcProj ? "#ffffff" : "#ff8a50"; X.lineWidth = 1.2; X.setLineDash([4, 3]); X.beginPath(); X.ellipse(o.x, G - 1, 20, 4, 0, 0, 7); X.stroke(); X.setLineDash([]);
    X.globalAlpha = 1; if (o.t >= FALL_WARN) { X.translate(o.x, o.y); X.rotate(o.k === "icicle" ? 0 : o.t * 0.09 * (o.a % 2 ? 1 : -1)); X.drawImage(fallPic(o.k, 0), -22, -22, 44, 44); } X.restore();
  }
  if (T.flood && e > 0.01) {
    const d = T.deep * e, x0 = cam - 4, x1 = cam + W + 4, top = x => G + 1 - d + Math.sin(x / 23 + tm / 26) * 0.9 + Math.sin(x / 9 - tm / 17) * 0.5;
    X.save(); X.globalAlpha = 0.72; X.fillStyle = T.flood; X.beginPath(); X.moveTo(x0, G + 3); for (let x = x0; x <= x1; x += 8) X.lineTo(x, top(x)); X.lineTo(x1, G + 3); X.fill();
    X.globalAlpha = 0.85; X.strokeStyle = T.foam; X.lineWidth = 1; X.beginPath(); for (let x = x0; x <= x1; x += 8) x === x0 ? X.moveTo(x, top(x)) : X.lineTo(x, top(x)); X.stroke();
    X.globalAlpha = 0.4; X.fillStyle = T.foam; for (let i = 0; i < 12; i++) { const x = x0 + ((i * 97 + tm * (0.2 + i % 3 * 0.12) - cam) % W + W) % W; X.fillRect(x, G - d * 0.45 + (i % 4), 9 + i % 5 * 3, 0.8); }
    for (const o of [p, ...en]) if (o.y >= G - 2 && !o.dead) { X.globalAlpha = 0.55; X.strokeStyle = T.foam; X.beginPath(); X.ellipse(o.x, G + 1 - d, (o.w || 14) * 0.7 + Math.sin(tm / 9) * 1.5, 1.6, 0, 0, 7); X.stroke(); } X.restore();
  }
  if (T.burn && e > 0.01) for (const s of [0, 1]) {
    const w = EDGE_W * e; if (s ? cam + W < LW - w - 30 : cam > w + 30) continue;
    if (T.burn === "fire") { glow(s ? LW : 0, G - 24, 90, "#ff7a30", 0.55 * e); for (let i = 0; i < 4; i++) { const x = 3 + i * w / 4; flame(s ? LW - x : x, G + 2, (52 - i * 9) * e, "fire", i + s * 5); } }
    else { const C = T.burn === "acid" ? ["#7e8a20", "#d8e870"] : ["#06100e", "#5cb8a4"]; X.fillStyle = C[0]; X.strokeStyle = C[1]; X.lineWidth = 1; X.beginPath(); X.moveTo(s ? LW + 6 : -6, G + 3); for (let i = 0; i <= 8; i++) { const x = i / 8 * w, h = (1 - i / 8) ** 0.7 * 20 * e + Math.sin(tm / 9 + i * 1.7) * 1.6 + (i < 8 ? 2 : 0); X.lineTo(s ? LW - x : x, G + 1 - h); } X.lineTo(s ? LW - w : w, G + 3); X.fill(); X.stroke(); for (let i = 0; i < 3; i++) { const u = (tm / 46 + i / 3) % 1, x = (0.2 + i * 0.26) * w; X.globalAlpha = 1 - u; X.beginPath(); X.arc(s ? LW - x : x, G - 14 * (1 - x / w) - u * 5, 1.4 + u * 3, 0, 7); X.stroke(); } X.globalAlpha = 1; }
  }
}
function drawArenaVeil() {   // over the finished picture: frost on the glass, or the dust of stone
  if (!arn || !arn.t || picLite()) return;
  const T = arn.q.turn;
  if (T.freeze && arn.e > 0.01) {
    const cv = wCache("frost", W, H, c => { const r = wRng(41); c.lineCap = "round"; for (let i = 0; i < 150; i++) { const e = r() * 4 | 0, u = r(), x = e < 2 ? u * W : e === 2 ? 0 : W, y = e === 0 ? 0 : e === 1 ? H : u * H, a = Math.atan2(H / 2 - y, W / 2 - x) + (r() - 0.5) * 1.3, l = 10 + r() * 34; c.globalAlpha = 0.16 + r() * 0.3; wLine(c, "#e8f8ff", 0.8 + r(), [x, y, x + Math.cos(a) * l, y + Math.sin(a) * l]); for (let j = 1; j < 5; j++) for (const s of [-1, 1]) { const q = j / 5 * l, m = (l - q) * 0.4; wLine(c, "#e8f8ff", 0.6, [x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(a) * q + Math.cos(a + s * 0.9) * m, y + Math.sin(a) * q + Math.sin(a + s * 0.9) * m]); } } });
    X.globalAlpha = arn.e * 0.8; X.drawImage(cv, 0, 0, W, H); X.globalAlpha = 1;
  }
  if (T.stone && arn.k < 1 || T.gild && arn.k < 1) { const a = Math.max(0, 0.5 - arn.k); X.globalAlpha = a; X.fillStyle = T.gild ? "#ffe080" : "#a8c8a0"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; }
}
