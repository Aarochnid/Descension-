// ===== Two more cloaks, won from secret guardians: Caesar's laurel and Achilles' bronze =====
// They change nothing but the view. Unlike the others they take the hood off: a bare head (dtBare, hooked into dante.js) with a laurel or a helmet on it.
// Unlocked by caesar.js / achilles.js through skGrant(id); listed under Cloaks by cloak.js (SKINS2 is pushed onto CLOAKS there).
const skGot = id => !!(STATS.sk2 && STATS.sk2[id]);
function skGrant(id) { if (skGot(id)) return; (STATS.sk2 || (STATS.sk2 = {}))[id] = 1; try { saveMeta(); } catch (e) { } }
// the face: profile, facing +x, centred on the head; hair is the colour of the hair at the back
function skFace(c, A, hair) {
  const [hx, hy] = A.head, S = A.S, sk = DT.skin;
  lcPoly(c, [hx - 2.4, hy + 3, hx + 2.2, hy + 3, S[0] + 2.4, S[1] - 2, S[0] - 3, S[1] - 2], sk[0]);   // the neck
  if (A.front) {
    lcPoly(c, [hx - 4.2, hy - 4, hx - 3.4, hy - 6.4, hx + 3.4, hy - 6.4, hx + 4.2, hy - 4, hx + 4, hy + 2, hx + 2.4, hy + 5.8, hx, hy + 6.6, hx - 2.4, hy + 5.8, hx - 4, hy + 2], sk[1]);
    lcPoly(c, [hx - 4.4, hy - 6, hx, hy - 8, hx + 4.4, hy - 6, hx + 4, hy - 3.6, hx, hy - 5, hx - 4, hy - 3.6], hair[1]);
    for (const s of [-1.8, 1.8]) { lcDot(c, hx + s, hy - 0.6, DT.fe ? 0.95 : 0.75, DT.fe || "#1c1210"); lcLine(c, [hx + s - 1, hy - 2, hx + s + 1, hy - 2], hair[0], 0.6); }
    lcLine(c, [hx, hy - 0.5, hx + 0.5, hy + 2.4, hx - 0.4, hy + 2.6], sk[0], 0.6); lcLine(c, [hx - 1.2, hy + 4.2, hx + 1.2, hy + 4.2], "#5a2a28", 0.6);
    return;
  }
  lcPoly(c, [hx - 4.2, hy - 3, hx - 3, hy - 5.8, hx + 1.6, hy - 6.2, hx + 4.2, hy - 4.2, hx + 4.5, hy - 1.2, hx + 6, hy + 1.2, hx + 4.5, hy + 2, hx + 4.7, hy + 3.6, hx + 3, hy + 5.8, hx - 0.8, hy + 6, hx - 3.6, hy + 3.6], sk[1]);
  lcPoly(c, [hx - 4.2, hy - 3, hx - 3.4, hy + 3.6, hx - 1.4, hy + 5.4, hx - 1.8, hy + 1, hx - 2.4, hy - 3], sk[0]);   // the shade of the cheek
  lcPoly(c, [hx - 4.8, hy + 2, hx - 5.2, hy - 5.6, hx - 1.6, hy - 7.6, hx + 2.6, hy - 6.8, hx + 4.6, hy - 4.6, hx + 2.4, hy - 4.4, hx - 0.8, hy - 4.8, hx - 2.8, hy - 2.4, hx - 3.2, hy + 1.4], hair[1]);   // the hair, short
  lcLine(c, [hx - 4, hy - 6.2, hx - 0.6, hy - 7.2, hx + 3, hy - 5.8], hair[2], 0.6);
  lcDot(c, hx + 2.7, hy - 0.8, DT.fe ? 1 : 0.75, DT.fe || "#1c1210"); lcDot(c, hx + 2.95, hy - 1, 0.28, "#ffffff");
  lcLine(c, [hx + 1.6, hy - 2.3, hx + 4, hy - 2.4], hair[0], 0.65);   // the brow
  lcLine(c, [hx + 2.2, hy + 3.9, hx + 4, hy + 3.7], "#5a2a28", 0.55);   // the mouth
  lcDot(c, hx - 1.7, hy + 0.6, 0.9, sk[0]);   // the ear
}
function dtBare(c, A) {   // the hood is off: face, then whatever sits on the head
  skFace(c, A, DT.hair || ["#1c1410", "#3a2a1c", "#6a5036"]); if (DT.on) DT.on(c, A, 1);
}
// a row of straps hanging from the belt, studded: the skirt of a soldier
function skStraps(c, A, n, col, stud, len) {
  const [hx, hy] = A.H, h = A.hm;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x0 = hx - 5 + u * 10.4, y0 = hy - 0.6, x1 = dtLerp(h[0], h[1], u) + (u - 0.5) * 0.8, y1 = Math.min(h[2] - 1.4, y0 + len);
    lcPoly(c, [x0 - 0.95, y0, x0 + 0.95, y0, x1 + 0.95, y1, x1 - 0.95, y1], col[1]); lcLine(c, [x1 - 0.95, y1, x1 + 0.95, y1], col[0], 0.6); lcLine(c, [x0 - 0.7, y0, x1 - 0.7, y1], col[2], 0.35);
    lcDot(c, (x0 + x1) / 2, (y0 + y1) / 2, 0.55, stud);
  }
}
const skLeaf = (c, x, y, a, l, col, hi) => { const u = Math.cos(a), v = Math.sin(a); lcPoly(c, [x, y, x + u * l * 0.5 - v * l * 0.26, y + v * l * 0.5 + u * l * 0.26, x + u * l, y + v * l, x + u * l * 0.5 + v * l * 0.26, y + v * l * 0.5 - u * l * 0.26], col); lcLine(c, [x, y, x + u * l * 0.9, y + v * l * 0.9], hi, 0.3); };
const SKINS2 = [
  { id: "caesar", n: "The Laurel of Caesar", d: "Bare-headed, as a man ought to be who is sure of the crowd.", bare: 1, eye: "#ffe08a", hair: ["#14100c", "#2c2218", "#5a4630"],
    has: () => skGot("caesar"), how: "Bring down the Emperor who hides in Limbo",
    c: { robe: ["#4e3820", "#8a6a42", "#c9a060"], cloak: ["#560c12", "#8e1a22", "#b8343e"], red: ["#7a5a1c", "#e0bc62", "#fff0a8"], scarf: ["#560c12", "#8e1a22", "#b8343e"], boot: ["#2a1c10", "#4e3820", "#8a6a42"] },
    on(c, A, k) {
      const [hx, hy] = A.head, [x, y] = A.S;
      if (!k) {   // the bronze breastplate and the short straps under it
        skStraps(c, A, 6, ["#3a2810", "#6a4e2c", "#a88050"], "#e0bc62", 7);
        lcLine(c, [x - 3.6, y + 4.4, x, y + 5.8, x + 4.4, y + 4.4], "#4e3820", 0.8); lcLine(c, [x - 3.4, y + 4.2, x, y + 5.4, x + 4.2, y + 4.2], "#c9a060", 0.4);
        lcLine(c, [x + 0.4, y + 6.4, A.H[0] + 0.4, A.H[1] - 3.6], "#4e3820", 0.7); lcLine(c, [x - 5, y + 1.4, x + 5.2, y + 1.4], "#e0bc62", 0.6);
        lcDot(c, x + 5.8, y + 1.2, 1.1, "#e0bc62"); lcDot(c, x + 5.8, y + 1.2, 0.5, "#8e1a22"); return;   // the brooch at the shoulder
      }
      const cols = ["#4a7a30", "#78b048", "#c4e890"];   // the laurel: a wreath of leaves round the head, a gold band under
      if (A.front) { for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; skLeaf(c, hx + Math.cos(a) * 5, hy - 4.2 + Math.sin(a) * 3.2, a + 1.57 * (i < 4 ? 1 : -1) * 0.6, 3.2, cols[i % 2 ? 1 : 0], cols[2]); } return; }
      for (let i = 0; i < 9; i++) { const u = i / 8, a = 3.5 + u * 3.1, lx = hx - 0.4 + Math.cos(a) * 5.6, ly = hy - 1.4 + Math.sin(a) * 6; skLeaf(c, lx, ly, a + 1.57 + (i % 2 ? 0.25 : -0.25), 4.4, cols[i % 2], cols[2]); }
      lcLine(c, [hx - 5, hy - 3.2, hx - 3.6, hy - 6.4, hx, hy - 7.6, hx + 3.4, hy - 6.6, hx + 4.8, hy - 4.2], "#e0bc62", 0.7);
      lcPoly(c, [hx - 5.2, hy - 3.2, hx - 8.4 - A.flow * 2, hy - 1.6 + A.wob(1, 0.8), hx - 6.6 - A.flow * 2, hy - 0.4, hx - 5, hy - 1.6], "#c4e890");   // the two ribbons
    } },
  { id: "achilles", n: "Achilles’ Bronze", d: "Worn on every part but one.", bare: 1, eye: "#ffe08a", hair: ["#b8903a", "#e0bc62", "#f4dc90"],
    has: () => skGot("achilles"), how: "Find the hero who waits below the floor of Lust",
    c: { robe: ["#4e3820", "#8a6a42", "#c9a060"], cloak: ["#560c12", "#8e1a22", "#c43a42"], red: ["#3a0810", "#7a1420", "#b02a34"], scarf: ["#560c12", "#8e1a22", "#c43a42"], boot: ["#4e3820", "#8a6a42", "#c9a060"] },
    on(c, A, k) {
      const [hx, hy] = A.head, [x, y] = A.S, G = ["#b8903a", "#e0bc62", "#f4dc90"], B = ["#4e3820", "#8a6a42", "#e0bc62"], R = ["#3a0810", "#a01c28", "#e0586a"];
      if (!k) {   // the muscle cuirass, the strap skirt, the gold brooch of the cape
        skStraps(c, A, 7, ["#3a0810", "#8e1a22", "#c43a42"], "#e0bc62", 9);
        lcLine(c, [x - 3.8, y + 4.2, x - 0.4, y + 5.8, x - 0.2, y + 3], "#4e3820", 0.7); lcLine(c, [x + 0.6, y + 3, x + 0.8, y + 5.8, x + 4.6, y + 4.2], "#4e3820", 0.7);
        lcLine(c, [x + 0.3, y + 6.2, A.H[0] + 0.4, A.H[1] - 3.8], "#4e3820", 0.7); lcLine(c, [A.H[0] - 3.8, A.H[1] - 6, A.H[0] + 0.4, A.H[1] - 5, A.H[0] + 4.2, A.H[1] - 6], "#4e3820", 0.6);
        lcLine(c, [x - 4.4, y + 3.2, x - 0.6, y + 4.6], "#e0bc62", 0.35); lcLine(c, [x + 1, y + 4.4, x + 4.8, y + 3.2], "#e0bc62", 0.35);
        lcLine(c, [A.H[0] - 5.2, A.H[1] - 3.6, A.H[0] + 5.2, A.H[1] - 3.6], "#e0bc62", 0.6);
        lcDot(c, x + 5.6, y + 1, 1.3, "#e0bc62"); lcDot(c, x + 5.6, y + 1, 0.55, "#fff0a8"); return;   // the round brooch
      }
      const fl = A.flow, w = A.wob;
      if (A.front) {   // seen from the front: crest, dome and cheek-pieces, symmetric
        lcPoly(c, [hx - 1.6, hy - 8, hx - 2, hy - 15, hx + 2, hy - 15, hx + 1.6, hy - 8], R[1]); lcLine(c, [hx - 1.4, hy - 14, hx + 1.4, hy - 14], R[2], 0.5);
        lcPoly(c, [hx - 5.8, hy + 3, hx - 6, hy - 3, hx - 3.6, hy - 7.6, hx, hy - 8.6, hx + 3.6, hy - 7.6, hx + 6, hy - 3, hx + 5.8, hy + 3, hx + 3.6, hy + 4, hx + 3.4, hy - 3.4, hx - 3.4, hy - 3.4, hx - 3.6, hy + 4], B[1]);
        lcLine(c, [hx - 5.6, hy - 3, hx - 3.4, hy - 7.4, hx, hy - 8.4, hx + 3.4, hy - 7.4, hx + 5.6, hy - 3], B[2], 0.6); lcLine(c, [hx, hy - 3.4, hx, hy + 2.6], B[1], 0.9); return;
      }
      const sw = fl * 2, hairTop = [hx - 5.8, hy - 1.4, hx - 8.6 - sw, hy + 1 + w(0, 0.9), hx - 12.4 - sw * 1.4, hy + 5 + w(1, 1.4), hx - 15 - sw * 1.6, hy + 10 + w(2, 1.6), hx - 11 - sw, hy + 9.4 + w(3, 1.2), hx - 8, hy + 5.4, hx - 5, hy + 3];
      lcPoly(c, hairTop, G[1]);   // the gold hair streaming out behind
      lcLine(c, [hx - 6, hy, hx - 9.6 - sw, hy + 3.4 + w(1, 1), hx - 13 - sw * 1.4, hy + 8 + w(2, 1.2)], G[2], 0.55); lcLine(c, [hx - 5.6, hy + 2.4, hx - 8.4 - sw, hy + 6.4 + w(2, 1), hx - 11 - sw, hy + 9 + w(3, 1)], G[0], 0.5);
      const cb = [hx - 3, hy - 8.4, hx - 5 - sw * 0.5, hy - 15.5, hx - 1, hy - 18.2, hx + 4, hy - 16, hx + 3.6, hy - 10.4, hx + 3.2, hy - 8];   // the tall red crest, swept back as he moves
      lcPoly(c, [cb[0], cb[1], cb[2] - 3 - sw, cb[3] + 1.4, hx - 9 - sw * 1.6, hy - 11.4 + w(1, 0.9), cb[4] - 3, cb[5] + 0.4], R[0]);
      lcPoly(c, cb, R[1]); lcLine(c, [cb[2] + 1, cb[3] + 0.6, cb[4], cb[5] + 0.4, cb[6] - 0.4, cb[7] + 0.6], R[2], 0.6);
      for (let i = 0; i < 5; i++) lcLine(c, [hx - 3 + i * 1.5, hy - 9.4 - i * 0.4, hx - 3.6 + i * 1.6, hy - 15 + i * 0.6], i % 2 ? R[0] : R[2], 0.35);
      lcPoly(c, [hx - 5.8, hy + 2, hx - 6.2, hy - 3, hx - 4.2, hy - 7.2, hx - 0.4, hy - 8.8, hx + 3.6, hy - 7.6, hx + 5.6, hy - 4.2, hx + 4.8, hy - 3.2, hx + 3.2, hy - 3.8, hx + 2.8, hy - 0.4, hx + 3.2, hy + 3.4, hx + 1.4, hy + 5, hx - 1.4, hy + 4.4, hx - 3, hy + 1.4], B[1]);   // the helmet
      lcPoly(c, [hx - 5.8, hy + 2, hx - 6.2, hy - 3, hx - 4.2, hy - 7.2, hx - 2.6, hy - 5.4, hx - 3.4, hy - 0.6, hx - 3, hy + 1.4], B[0]);
      lcLine(c, [hx - 4.2, hy - 7.2, hx - 0.4, hy - 8.8, hx + 3.6, hy - 7.6, hx + 5.6, hy - 4.2], B[2], 0.75); lcLine(c, [hx + 3.2, hy - 3.8, hx + 2.8, hy - 0.4, hx + 3.2, hy + 3.4], B[2], 0.5);
      lcLine(c, [hx - 0.4, hy - 8.8, hx - 0.8, hy - 5], B[0], 0.5);
    } },
];
