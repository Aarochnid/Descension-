// The nine circles. Each has its own sky, distance, middle ground, near ground and earth, painted once into wide repeating tiles when a
// trial begins and slid past at different speeds. Only what moves (fire, souls, water, weather) is drawn on every frame.
const TW = 960, WTOP = 90;      // tile width, and the room above the picture for a rising camera (game units)
const EARTH = 120;              // how deep the painted earth reaches below the surface
const GTOP = 70;                // the painters start this far above it, so its layers are never cut off
let WORLD = { key: "" };
let RS = 2;                     // canvas pixels per game unit (picture.js picks it to suit the screen)
let camY = 0;                   // how far the camera has risen

// A small repeatable random generator: the same seed gives the same scenery (and the same daily trial).
const wRng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- brushes ----------
function wPoly(c, col, pts) {
  c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}
function wLine(c, col, w, pts) {
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
function wEll(c, col, x, y, a, b, rot = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, 7); c.fill(); }
function wFall(c, y0, y1, stops) {   // a vertical gradient given as [y, colour]
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [y, col] of stops) g.addColorStop(Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), col);
  return g;
}
// Paints something at x, and again on the other side when it crosses the edge of the tile, so tiles join without a seam.
function wPut(c, r, x, hw, fn) {
  const s = (r() * 1e9) | 0;
  for (const o of [0, -TW, TW]) if (x + o + hw > 0 && x + o - hw < TW) fn(x + o, wRng(s));
}
function wRidge(c, r, base, lo, hi, step, col, rough = 0) {   // a skyline that repeats
  const k = Math.max(3, Math.round(TW / step)), dx = TW / k, ys = Array.from({ length: k }, () => lo + r() * (hi - lo)), js = Array.from({ length: k }, () => r());
  c.fillStyle = col; c.beginPath(); c.moveTo(-dx, base + 2);
  for (let i = -1; i <= k + 1; i++) {
    const j = (i + k) % k, h = ys[j], h2 = ys[(j + 1) % k];
    if (rough) { c.lineTo(i * dx, base - h); c.lineTo(i * dx + dx * (0.3 + js[j] * 0.4), base - (h + h2) / 2 + (js[j] - 0.5) * rough); }
    else { c.lineTo(i * dx, base - h); }
  }
  c.lineTo(TW + dx, base + 2); c.closePath(); c.fill();
}
function wHills(c, r, base, lo, hi, step, col) {   // the same, but rounded
  const k = Math.max(3, Math.round(TW / step)), dx = TW / k, ys = Array.from({ length: k }, () => lo + r() * (hi - lo));
  c.fillStyle = col; c.beginPath(); c.moveTo(-dx, base + 2); c.lineTo(-dx, base - ys[k - 1]);
  for (let i = -1; i <= k; i++) { const a = ys[(i + k) % k], b = ys[(i + 1 + k) % k]; c.bezierCurveTo(i * dx + dx / 2, base - a, i * dx + dx / 2, base - b, (i + 1) * dx, base - b); }
  c.lineTo(TW + dx, base + 2); c.closePath(); c.fill();
}
// Distance: whatever is already painted fades into the haze towards the horizon.
function wHaze(c, y0, y1, col, a) {
  c.save(); c.globalCompositeOperation = "source-atop"; c.globalAlpha = a;
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, col + "00"); g.addColorStop(1, col);
  c.fillStyle = g; c.fillRect(0, y0, TW, 400); c.restore();
}
function wTree(c, r, x, y, h, col, lean = 0, w = h * 0.075, twig = 4) {
  c.strokeStyle = col; c.lineCap = "round";
  const grow = (x, y, a, l, w, d) => {
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    c.lineWidth = Math.max(0.5, w); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * l * 0.4, (y + y2) / 2, x2, y2); c.stroke();
    if (d <= 0) return;
    for (let i = 0, k = 2 + (r() < 0.4 ? 1 : 0); i < k; i++) grow(x2, y2, a + (r() - 0.5) * 1.6 + lean * 0.22, l * (0.55 + r() * 0.27), w * 0.6, d - 1);
  };
  wPoly(c, col, [x - w * 1.5, y + 1, x - w * 0.5, y - h * 0.12, x + w * 0.5, y - h * 0.12, x + w * 1.7, y + 1]);
  grow(x, y, -Math.PI / 2 + lean * 0.3, h * 0.36, w, twig);
  c.lineCap = "butt";
}
// A person, as a silhouette: joints on a figure one unit tall, feet at 0, facing right.
const W_POSE = {
  walk: { t: [0, -.46, .03, -.78], h: [.05, -.91], l: [[.1, -.24, .15, 0], [-.05, -.23, -.17, -.02]], a: [[.12, -.62, .2, -.48], [-.08, -.62, -.12, -.46]] },
  reach: { t: [0, -.46, .01, -.78], h: [.02, -.92], l: [[.06, -.24, .03, 0], [-.07, -.23, -.1, 0]], a: [[.13, -.94, .08, -1.16], [-.12, -.92, -.17, -1.12]] },
  push: { t: [-.15, -.42, .08, -.7], h: [.18, -.83], l: [[-.02, -.25, -.16, 0], [-.27, -.23, -.42, 0]], a: [[.24, -.6, .4, -.58], [.23, -.74, .4, -.74]] },
  drift: { t: [-.12, -.45, .18, -.56], h: [.31, -.64], l: [[-.33, -.38, -.55, -.42], [-.34, -.5, -.58, -.58]], a: [[.36, -.5, .55, -.62], [.3, -.42, .5, -.4]] },
  curl: { t: [-.05, -.2, -.14, -.5], h: [-.02, -.6], l: [[.18, -.36, .1, 0], [.12, -.32, -.02, 0]], a: [[.1, -.42, .16, -.24], [.06, -.5, .14, -.56]] },
  hang: { t: [0, -.42, 0, -.74], h: [.04, -.86], l: [[.03, -.2, 0, .02], [-.04, -.2, -.05, 0]], a: [[.08, -.58, .06, -.42], [-.08, -.58, -.07, -.42]] },
};
function wShade(c, x, y, s, pose, col, f = 1, fat = 1) {
  const q = W_POSE[pose], X1 = v => x + v * s * f, Y1 = v => y + v * s;
  c.strokeStyle = c.fillStyle = col; c.lineCap = c.lineJoin = "round";
  for (const l of q.l) { c.lineWidth = s * 0.085 * fat; c.beginPath(); c.moveTo(X1(q.t[0]), Y1(q.t[1])); c.lineTo(X1(l[0]), Y1(l[1])); c.lineTo(X1(l[2]), Y1(l[3])); c.stroke(); }
  for (const l of q.a) { c.lineWidth = s * 0.065 * fat; c.beginPath(); c.moveTo(X1(q.t[2]), Y1(q.t[3] + 0.03)); c.lineTo(X1(l[0]), Y1(l[1])); c.lineTo(X1(l[2]), Y1(l[3])); c.stroke(); }
  c.lineWidth = s * 0.15 * fat; c.beginPath(); c.moveTo(X1(q.t[0]), Y1(q.t[1])); c.lineTo(X1(q.t[2]), Y1(q.t[3] + 0.04)); c.stroke();
  c.beginPath(); c.arc(X1(q.h[0]), Y1(q.h[1]), s * 0.075 * fat, 0, 7); c.fill();
  c.lineCap = "butt"; c.lineJoin = "miter";
}
// Someone carried by the wind: head first, the robe and the hair streaming behind.
function wDrift(c, col, x, y, s, a) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(a); c.fillStyle = c.strokeStyle = col;
  c.beginPath(); c.ellipse(12, -3, 2.6, 2.9, 0.5, 0, 7); c.fill();
  c.beginPath(); c.moveTo(10, -3.6); c.bezierCurveTo(4, -6.6, -8, -3, -20, -6); c.bezierCurveTo(-30, -8, -40, -4, -52, -9); c.bezierCurveTo(-38, 0, -26, 0, -16, 2.4); c.bezierCurveTo(-6, 5, 4, 4, 9.4, 0); c.fill();
  c.lineWidth = 0.9; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(11, -5); c.bezierCurveTo(5, -9 - i, -2, -6 - i * 1.4, -9 - i * 3, -9.5 - i * 1.1); c.stroke(); }
  c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(7, -0.6); c.lineTo(12, 2.4); c.lineTo(17, 0.4); c.stroke(); c.lineCap = "butt";
  c.restore();
}
// Half woman, half bird, hunched on a branch.
function wHarpy(c, x, y, s, col, f) {
  c.save(); c.translate(x, y); c.scale(s * f, s); c.fillStyle = c.strokeStyle = col;
  c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(-20, 3); c.quadraticCurveTo(-4, -0.5, 8, 1); c.quadraticCurveTo(16, 2, 24, -4); c.stroke();
  c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1.5, -6); c.lineTo(-2, 0); c.moveTo(3, -6); c.lineTo(3.4, 0); c.stroke();
  c.beginPath(); c.moveTo(6, -17); c.bezierCurveTo(10, -12, 7, -5, 1, -4.6); c.bezierCurveTo(-6, -4.6, -8, 0, -17, 7); c.bezierCurveTo(-14, -4, -10, -15, -1, -19); c.fill();   // body and folded wing
  for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(-6 - k * 2.4, -9 + k * 2.2); c.lineTo(-14 - k * 2.4, 4 + k * 3); c.lineTo(-8 - k * 2, -1 + k * 2.6); c.fill(); }
  c.beginPath(); c.ellipse(6.4, -20.4, 2.7, 3.1, 0.2, 0, 7); c.fill(); c.beginPath(); c.moveTo(4.6, -23); c.bezierCurveTo(-1, -22, -1, -15, -4, -11); c.bezierCurveTo(3, -13, 5, -16, 6, -18); c.fill();
  c.restore(); c.lineCap = "butt";
}
// A giant, sunk to the waist, bound with a chain.
function wGiant(c, x, y, s, col, lit, f) {
  c.save(); c.translate(x, y); c.scale(s * f, s); c.lineJoin = c.lineCap = "round";
  wPoly(c, col, [-15, 2, -14, -18, -22, -36, -20, -44, -8, -49, 7, -49, 20, -44, 23, -36, 15, -18, 16, 2]);
  c.strokeStyle = col; c.lineWidth = 8.4; c.beginPath(); c.moveTo(-20, -40); c.lineTo(-28, -21); c.lineTo(-20, -3); c.moveTo(20, -40); c.lineTo(27, -22); c.lineTo(17, -8); c.stroke();
  c.fillStyle = col; c.fillRect(-4, -54, 9, 8); wEll(c, col, 2, -58.6, 5.8, 7.2, 0.15); wPoly(c, col, [-2, -55, 7.6, -57, 6.4, -46, 1, -43]);   // head and beard
  wLine(c, lit, 1.4, [-24, -42, -9, -48.6, 0, -49]); wLine(c, lit, 1.2, [-3, -62, 0, -65.6, 4, -65.4]); c.lineWidth = 1.7; c.strokeStyle = lit; c.globalAlpha = 0.65;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-17 + i * 0.6, -33 + i * 6.4); c.quadraticCurveTo(0, -29 + i * 6.4, 17 - i * 0.6, -36 + i * 6.4); c.stroke(); }
  c.restore(); c.lineJoin = "miter"; c.lineCap = "butt"; c.globalAlpha = 1;
}
function wTower(c, x, y, w, h, col, lit, win, roof = 1) {
  c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h);
  c.fillStyle = lit; c.fillRect(x - w / 2, y - h, w * 0.22, h);
  c.fillStyle = col; c.fillRect(x - w * 0.62, y - h, w * 1.24, w * 0.22);
  if (roof) wPoly(c, col, [x - w * 0.68, y - h, x, y - h - w * 1.25 * roof, x + w * 0.68, y - h]);
  else for (let i = 0; i < 3; i++) c.fillRect(x - w * 0.62 + i * w * 0.5, y - h - w * 0.2, w * 0.25, w * 0.22);
  if (win) { c.fillStyle = win; c.fillRect(x - w * 0.09, y - h + w * 0.55, w * 0.18, w * 0.34); if (h > w * 3) c.fillRect(x + w * 0.12, y - h + w * 1.7, w * 0.16, w * 0.3); }
}
const wHang = (c, col, x, y0, y1, w = 1.6) => { c.strokeStyle = col; c.lineWidth = w * 0.45; for (let y = y0; y < y1; y += w * 2.2) { c.beginPath(); c.ellipse(x, y + w, w * 0.55, w, 0, 0, 7); c.stroke(); } };

// ---------- the circles ----------
// sky: colours by height. far / mid / near paint the tiles (c = canvas, r = random, k = trial 1-10). earth paints the ground, seen from the
// side; edge its surface. live draws what moves. amb: the colour of the darkness; rim: the light on Dante's edge; led: the ledges.
const WC = [
  { // I. Limbo: the noble castle with its seven walls, bare trees, a dead meadow in the fog
    amb: "#8996aa", rim: "#e6f0ff", haze: "#93a4aa", dust: "#8a978c", led: ["#7f9186", "#4d5c55", "#2c3835", "#161d1e"],
    sky: [[-90, "#0a0f18"], [40, "#18222f"], [125, "#364554"], [185, "#71838f"], [220, "#93a4aa"]],
    far(c, r, k) {
      wHills(c, r, 220, 30, 54, 160, "#64767f");
      wPut(c, r, 420, 170, (x, q) => {
        const s = 0.82 + k * 0.05;
        c.save(); c.translate(x, 194); c.scale(s, s);
        wEll(c, "#4a5b66", 0, 20, 150, 34);
        for (let i = 0; i < 4; i++) { const w = 176 - i * 34, h = 10 + i * 13; c.fillStyle = ["#53656f", "#4b5d68", "#435460", "#3b4c58"][i]; c.fillRect(-w / 2, -h, w, h + 8); for (let m = -w / 2; m < w / 2 - 2; m += 7) c.fillRect(m, -h - 3, 4, 3); }
        for (const [tx, h, w] of [[-80, 34, 12], [-55, 52, 11], [-29, 68, 12], [0, 98, 17], [30, 72, 12], [56, 54, 11], [82, 36, 12]]) wTower(c, tx, 4, w, h, "#394a57", "#60727e", "#ffdf9a");
        c.fillStyle = "#ffdf9a"; for (let i = 0; i < 12; i++) c.fillRect(-60 + q() * 120, -10 - q() * 26, 1.4, 2.2);
        wPoly(c, "#2b3945", [-6, 6, -6, -9, 0, -15, 6, -9, 6, 6]);
        c.restore();
      });
      for (const x of [70, 760]) wPut(c, r, x, 30, x => wTower(c, x, 206, 15, 58, "#4c5d69", "#6a7c87", "#ffdf9a", 0));
      wHaze(c, 120, 216, "#93a4aa", 0.85);
    },
    mid(c, r) {
      wHills(c, r, 220, 8, 20, 120, "#4d5f66");
      for (let i = 0; i < 9; i++) wPut(c, r, i * 107 + r() * 50, 60, (x, q) => wTree(c, q, x, 216, 74 + q() * 46, "#33434c", (q() - 0.5) * 0.8));
      for (let i = 0; i < 7; i++) wPut(c, r, i * 137 + 40 + r() * 40, 20, (x, q) => { // fallen columns and gravestones
        if (q() < 0.5) { c.fillStyle = "#42535b"; c.fillRect(x - 4, 190 - q() * 14, 8, 40); c.fillRect(x - 6, 186, 12, 4); c.fillStyle = "#61737b"; c.fillRect(x - 4, 190, 2, 30); }
        else { c.fillStyle = "#3b4b53"; c.beginPath(); c.moveTo(x - 6, 220); c.lineTo(x - 6, 204); c.arc(x, 204, 6, Math.PI, 0); c.lineTo(x + 6, 220); c.fill(); }
      });
      wHaze(c, 150, 222, "#93a4aa", 0.6);
    },
    near(c, r) {
      for (let i = 0; i < 5; i++) wPut(c, r, i * 196 + r() * 80, 110, (x, q) => wTree(c, q, x, 222, 150 + q() * 50, "#1a252d", (q() - 0.5) * 0.7, 8, 5));
      c.fillStyle = "#1a252d"; // an iron fence, gone in places
      for (let x = 0; x < TW; x += 9) if (Math.sin(x * 0.013) > -0.2) { c.fillRect(x, 200, 1.4, 21); wPoly(c, "#1a252d", [x - 1, 200, x + 0.7, 195, x + 2.4, 200]); if (Math.sin((x + 9) * 0.013) > -0.2) { c.fillRect(x, 204, 9, 1.2); c.fillRect(x, 215, 9, 1.2); } }
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#4a5852"], [G, "#36433f"], [G + 14, "#232d2d"], [H, "#0f1518"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let i = 0; i < 90; i++) wPut(c, r, r() * TW, 12, (x, q) => { const y = G - GTOP + 8 + q() * (GTOP + 44), s = 2 + q() * 7; wEll(c, "#1a2324", x, y + 1, s, s * 0.6, q()); wEll(c, q() < 0.4 ? "#56665f" : "#3f4d49", x - 0.6, y, s * 0.86, s * 0.48, q()); });
      for (let i = 0; i < 26; i++) wPut(c, r, r() * TW, 20, (x, q) => { c.lineCap = "round"; let y = G + 2, a = x; for (let s = 0; s < 6; s++) { const b = a + (q() - 0.5) * 9, d = y + 3 + q() * 4; wLine(c, "#141b1c", 2 - s * 0.28, [a, y, b, d]); a = b; y = d; } c.lineCap = "butt"; });
      for (let i = 0; i < 6; i++) wPut(c, r, r() * TW, 12, (x, q) => { const y = G + 18 + q() * 20; wEll(c, "#7f8c86", x, y, 4, 3.4); c.fillRect(x - 2.4, y + 1.5, 4.8, 3); c.fillStyle = "#1a2324"; c.fillRect(x - 2, y - 0.6, 1.5, 1.6); c.fillRect(x + 0.7, y - 0.6, 1.5, 1.6); });
    },
    edge(c, r) {
      c.fillStyle = "#5f7268"; c.fillRect(0, 0, TW, 3); c.fillStyle = "#8ba093"; c.fillRect(0, -0.6, TW, 1.2);
      for (let x = 0; x < TW; x += 2.4) { const h = 1.5 + r() * 4.5, l = (r() - 0.5) * 3; wPoly(c, r() < 0.35 ? "#9db3a4" : r() < 0.5 ? "#6f8478" : "#4c5d55", [x, 1, x + l, -h, x + 1.5, 1]); }
    },
    live() { // slow lights wander between the trees: the souls who only sigh
      for (let i = 0; i < 7; i++) { const x = wLoop(i * 151 + Math.sin(tm / 190 + i) * 40, 0.42), y = 176 + Math.sin(tm / 90 + i * 2.1) * 16; glow(x, y, 11, "#dff0ff", 0.34 + 0.16 * Math.sin(tm / 40 + i)); glow(x, y, 3, "#ffffff", 0.7); }
    },
  },
  { // II. Lust: a storm that never rests, cliffs worn into waves, lovers carried on the wind
    amb: "#a06a96", rim: "#ffd6ea", haze: "#c9608a", dust: "#b98098", led: ["#d087a8", "#7c3f66", "#42203f", "#1d0c22"],
    sky: [[-90, "#0a0512"], [30, "#1d0b26"], [115, "#4a1a4c"], [185, "#a03a72"], [220, "#cf6a90"]],
    far(c, r) {
      wRidge(c, r, 220, 50, 104, 96, "#7c2f64", 26);
      wPut(c, r, 620, 90, x => { // the hall where the storm keeps court, half blown away
        for (const [dx, h, w] of [[-44, 70, 14], [-18, 104, 18], [14, 88, 15], [42, 58, 13]]) wTower(c, x + dx, 190, w, h, "#5b2250", "#93406f", "#ffc7dc", dx === 14 ? 0 : 1.3);
        c.fillStyle = "#5b2250"; c.fillRect(x - 50, 150, 100, 40);
      });
      wRidge(c, r, 220, 24, 62, 74, "#64275a", 20);
      wHaze(c, 110, 218, "#cf6a90", 0.8);
    },
    mid(c, r) {
      for (let i = 0; i < 8; i++) wPut(c, r, i * 122 + r() * 40, 80, (x, q) => { // rock worn into breaking waves
        const h = 46 + q() * 60, w = 34 + q() * 26;
        c.fillStyle = "#42163f"; c.beginPath(); c.moveTo(x - w, 222); c.bezierCurveTo(x - w * 0.6, 222 - h * 0.5, x - w * 0.3, 222 - h, x + w * 0.9, 222 - h * 1.02); c.bezierCurveTo(x + w * 0.2, 222 - h * 0.84, x + w * 0.1, 222 - h * 0.4, x + w * 0.7, 222); c.fill();
        c.strokeStyle = "#7d3563"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - w * 0.9, 216); c.bezierCurveTo(x - w * 0.55, 220 - h * 0.5, x - w * 0.28, 222 - h, x + w * 0.88, 221 - h * 1.02); c.stroke();
        c.strokeStyle = "#5a2350"; c.lineWidth = 0.9; for (let s = 1; s < 4; s++) { c.beginPath(); c.moveTo(x - w * (0.8 - s * 0.16), 218); c.bezierCurveTo(x - w * 0.4, 222 - h * 0.42, x - w * 0.15, 224 - h * (0.92 - s * 0.05), x + w * (0.62 - s * 0.12), 224 - h * (0.94 - s * 0.05)); c.stroke(); }
      });
      for (let i = 0; i < 5; i++) wPut(c, r, i * 190 + 90 + r() * 30, 50, (x, q) => wTree(c, q, x, 220, 78 + q() * 20, "#30102f", 1.9, 6));
      wHaze(c, 150, 222, "#cf6a90", 0.42);
    },
    near(c, r) {
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + r() * 60, 90, (x, q) => { const h = 84 + q() * 70; c.fillStyle = "#1c0820"; c.beginPath(); c.moveTo(x - 46, 224); c.bezierCurveTo(x - 30, 224 - h * 0.6, x - 10, 224 - h, x + 62, 222 - h * 1.04); c.bezierCurveTo(x + 20, 224 - h * 0.8, x + 8, 224 - h * 0.4, x + 34, 224); c.fill(); c.strokeStyle = "#5b2350"; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 40, 212); c.bezierCurveTo(x - 27, 222 - h * 0.6, x - 8, 223 - h, x + 60, 221 - h * 1.04); c.stroke(); });
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#6e3458"], [G, "#4c2142"], [G + 16, "#2c112c"], [H, "#12061a"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let k = 0; k < 17; k++) { // layers, bent by the wind like cloth
        const y0 = G - GTOP + 4 + k * 7.4, a = 2 + r() * 2.5, ph = r() * 7;
        c.strokeStyle = k % 3 ? "#1e0b20" : "#8a4a72"; c.lineWidth = k % 3 ? 1.6 : 0.8; c.beginPath();
        for (let x = 0; x <= TW; x += 12) c.lineTo(x, y0 + Math.sin(x / TW * Math.PI * 2 * (3 + k % 4) + ph) * a); c.stroke();
      }
      for (let i = 0; i < 30; i++) wPut(c, r, r() * TW, 14, (x, q) => { const y = G - 30 + q() * 76; wPoly(c, "#22102a", [x - 8, y, x, y - 3, x + 10, y - 1, x + 3, y + 3]); });
    },
    edge(c, r) {
      c.fillStyle = "#a85a80"; c.fillRect(0, 0, TW, 2.6); c.fillStyle = "#e29ab8"; c.fillRect(0, -0.6, TW, 1.1);
      for (let x = 0; x < TW; x += 13) { const w = 8 + r() * 14, h = 1 + r() * 3; c.fillStyle = r() < 0.5 ? "#8a4470" : "#b96a8e"; c.beginPath(); c.moveTo(x, 1); c.quadraticCurveTo(x + w * 0.7, -h * 1.4, x + w, -h); c.quadraticCurveTo(x + w * 0.8, 0, x + w * 1.05, 1); c.fill(); }
    },
    live() {
      // the eye of the storm turns overhead
      const v = wCache("vortex", 320, 320, c => { c.translate(160, 160); c.lineCap = "round"; const q = wRng(9); for (let i = 0; i < 190; i++) { const a = q() * 7, d = 14 + q() * 142, l = 0.5 + q() * 1.1; c.strokeStyle = ["#f0a0c4", "#a04a86", "#5a2360", "#2a0f34"][(q() * 4) | 0]; c.globalAlpha = 0.16 + q() * 0.4; c.lineWidth = 1 + q() * 5 * d / 150; c.beginPath(); for (let s = 0; s <= 8; s++) { const t = a + l * s / 8, e = d - s * 1.7; c.lineTo(Math.cos(t) * e, Math.sin(t) * e); } c.stroke(); } });
      X.save(); X.translate(250 - cam * 0.03, 34 + camY * 0.05); X.scale(1.25, 0.36); X.rotate(tm / 260); X.globalAlpha = 0.85; X.drawImage(v, -160, -160, 320, 320); X.restore();
      glow(250 - cam * 0.03, 36 + camY * 0.05, 70, "#ff9ac4", 0.16);
      for (let i = 0; i < 6; i++) { // lovers, always in pairs, never still
        const sp = 0.7 + (i % 3) * 0.35, dir = i % 2 ? -1 : 1, x = wLoop(i * 173 + dir * tm * sp, 0.22, 90), y = 62 + (i * 37) % 88 + Math.sin(tm / 46 + i * 1.9) * 12, a = Math.sin(tm / 34 + i) * 0.3;
        const s = wCache("lovers", 90, 44, c => { c.translate(58, 20); wDrift(c, "#e59abf", -3, 5, 1, 0.1); wDrift(c, "#ffe6f0", 0, 0, 1, -0.05); wLine(c, "#e59abf", 1.7, [3, 5, 9, 1.5, 13, -1]); });   // one holds the other
        X.save(); X.translate(x, y); X.scale(dir, 1); X.rotate(a); X.globalAlpha = 0.16; X.drawImage(s, -74, -19, 90, 44); X.globalAlpha = 0.72; X.drawImage(s, -58, -20, 90, 44); X.restore();
      }
      for (let i = 0; i < 5; i++) { // torn silk on leaning poles
        if (arn && i === 1) continue;   // this one would stand before the throne
        const x = wLoop(i * 190 + 60, 0.3), b = 122 + (i * 29) % 40; X.strokeStyle = "#30102f"; X.lineWidth = 2; X.beginPath(); X.moveTo(x - 6, 218); X.lineTo(x + 8, b); X.stroke();
        X.fillStyle = i % 2 ? "#b03a6e" : "#7c2a66"; X.beginPath(); X.moveTo(x + 8, b);
        const L = 44, g = 1 + Math.abs(windForce) * 1.4; for (let s = 1; s <= 6; s++) X.lineTo(x + 8 + s * L / 6, b + 2 + Math.sin(tm / 8 * g + i - s * 0.9) * s * 0.9);
        for (let s = 6; s >= 1; s--) X.lineTo(x + 8 + s * L / 6 - (s % 2) * 3, b + 13 + s * 0.5 + Math.sin(tm / 8 * g + i - s * 0.9) * s * 1.1); X.lineTo(x + 6, b + 14); X.fill();
      }
    },
  },
  { // III. Gluttony: a marsh of filth under a rain that never ends
    amb: "#8f9060", rim: "#fbffd0", haze: "#86864a", dust: "#77763e", led: ["#9a9c50", "#5a5a26", "#333311", "#171706"],
    sky: [[-90, "#070802"], [40, "#1a1b0b"], [120, "#3a3b18"], [185, "#6e6e34"], [220, "#8c8c4c"]],
    far(c, r) {
      wHills(c, r, 220, 34, 74, 140, "#5a5a2a");
      for (const x0 of [210, 700]) wPut(c, r, x0, 120, (x, q) => { // the ribs of something that ate until it died
        c.lineCap = "round"; for (let i = 0; i < 7; i++) { const h = 88 - Math.abs(i - 3) * 13, a = x - 66 + i * 21; c.strokeStyle = "#4b4b22"; c.lineWidth = 6; c.beginPath(); c.moveTo(a, 204); c.bezierCurveTo(a - 24, 204 - h * 0.6, a - 4, 204 - h, a + 20, 204 - h * 0.92); c.stroke(); c.strokeStyle = "#7b7b40"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a - 2, 202); c.bezierCurveTo(a - 26, 203 - h * 0.6, a - 6, 202 - h, a + 18, 202 - h * 0.92); c.stroke(); } c.lineCap = "butt";
        wEll(c, "#4b4b22", x + 92, 190, 20, 15); wEll(c, "#2b2b10", x + 98, 187, 4, 5); wEll(c, "#2b2b10", x + 84, 187, 4, 5); c.fillStyle = "#4b4b22"; c.fillRect(x + 82, 198, 20, 8); for (let i = 0; i < 5; i++) { c.fillStyle = "#2b2b10"; c.fillRect(x + 84 + i * 4, 201, 1, 6); }
      });
      wHills(c, r, 220, 12, 34, 100, "#4a4a20");
      wHaze(c, 116, 218, "#8c8c4c", 0.8);
    },
    mid(c, r) {
      for (let i = 0; i < 7; i++) wPut(c, r, i * 140 + r() * 60, 70, (x, q) => { // swollen, dripping trees
        const h = 90 + q() * 40; wTree(c, q, x, 220, h, "#2a2a10", (q() - 0.5) * 1.2, 9, 3);
        c.fillStyle = "#3f401a"; for (let j = 0; j < 9; j++) { const a = x + (q() - 0.5) * 66, y = 220 - h * (0.45 + q() * 0.5), l = 8 + q() * 26; wPoly(c, "#3f401a", [a - 1.6, y, a + 1.6, y, a + 0.3, y + l]); wEll(c, "#565820", a + 0.2, y + l, 1.3, 2); }
      });
      for (let i = 0; i < 12; i++) wPut(c, r, r() * TW, 26, (x, q) => { // fat pale mushrooms
        const h = 10 + q() * 26, w = 8 + q() * 12; c.fillStyle = "#57572c"; c.fillRect(x - 2, 220 - h, 4, h); wEll(c, "#6d6a36", x, 220 - h, w, w * 0.5); c.fillStyle = "#3b3a18"; c.beginPath(); c.ellipse(x, 220 - h + 1, w, w * 0.22, 0, 0, Math.PI); c.fill(); wEll(c, "#9a9850", x - w * 0.3, 220 - h - w * 0.2, w * 0.3, w * 0.12, -0.3);
      });
      wHaze(c, 150, 222, "#8c8c4c", 0.45);
    },
    near(c, r) {
      for (let i = 0; i < 90; i++) wPut(c, r, (i % 6) * 160 + r() * 90, 20, (x, q) => { const h = 18 + q() * 40, l = (q() - 0.5) * 14; c.strokeStyle = "#13130a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, 222); c.quadraticCurveTo(x, 222 - h * 0.6, x + l, 222 - h); c.stroke(); if (q() < 0.3) wEll(c, "#1f1c0c", x + l, 220 - h, 1.5, 4.5, l * 0.03); });
      for (let i = 0; i < 3; i++) wPut(c, r, i * 330 + 120 + r() * 60, 90, (x, q) => wTree(c, q, x, 224, 170, "#13130a", (q() - 0.5) * 1.3, 13, 4));
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#5a5427"], [G, "#3f3a19"], [G + 14, "#26220d"], [H, "#0f0d05"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let i = 0; i < 80; i++) wPut(c, r, r() * TW, 26, (x, q) => wEll(c, q() < 0.5 ? "#2b260f" : "#4b451e", x, G - GTOP + 6 + q() * 116, 6 + q() * 18, 2 + q() * 4, (q() - 0.5) * 0.4));
      for (let i = 0; i < 34; i++) wPut(c, r, r() * TW, 14, (x, q) => { const y = G - 40 + q() * 84, a = q() * 3, l = 5 + q() * 6; c.lineCap = "round"; wLine(c, "#8f8a5c", 1.7, [x, y, x + Math.cos(a) * l, y + Math.sin(a) * l]); wEll(c, "#8f8a5c", x, y, 1.5, 1.5); wEll(c, "#8f8a5c", x + Math.cos(a) * l, y + Math.sin(a) * l, 1.5, 1.5); c.lineCap = "butt"; });
      for (let i = 0; i < 9; i++) wPut(c, r, r() * TW, 24, (x, q) => { c.strokeStyle = "#7a4a3a"; c.lineWidth = 2.4; c.beginPath(); let y = G + 12 + q() * 24; for (let s = 0; s < 14; s++) c.lineTo(x - 18 + s * 2.8, y + Math.sin(s * 0.8 + q()) * 2.6); c.stroke(); });
    },
    edge(c, r) {
      c.fillStyle = "#6c692e"; c.beginPath(); c.moveTo(0, 4); for (let x = 0; x <= TW; x += 8) c.lineTo(x, -0.6 + Math.sin(x / TW * Math.PI * 2 * 17) * 1.1 + Math.sin(x / TW * Math.PI * 2 * 7) * 0.8); c.lineTo(TW, 4); c.fill();
      c.strokeStyle = "#b5b562"; c.lineWidth = 0.9; c.beginPath(); for (let x = 0; x <= TW; x += 8) c.lineTo(x, -0.9 + Math.sin(x / TW * Math.PI * 2 * 17) * 1.1 + Math.sin(x / TW * Math.PI * 2 * 7) * 0.8); c.stroke();
      for (let i = 0; i < 16; i++) wPut(c, r, i * 60 + r() * 30, 26, (x, q) => { const w = 10 + q() * 14; wEll(c, "#23220d", x, 1.4, w, 2.2); wEll(c, "#a3a55a", x - w * 0.15, 0.9, w * 0.62, 0.8); });
    },
    live() {
      for (let i = 0; i < 9; i++) { // bubbles swell and burst in the muck
        const x = wLoop(i * 113 + 20, 1), t = (tm / 70 + i * 0.37) % 1, y = G + 1 + camY; if (t < 0.8) { X.globalAlpha = 0.85; X.fillStyle = "#8d8f45"; X.beginPath(); X.arc(x, y, 1 + t * 4, Math.PI, 0); X.fill(); X.fillStyle = "#d9dc8c"; X.fillRect(x - 1 - t, y - 1 - t * 2.4, 1, 1); } else { X.globalAlpha = (1 - t) * 4; X.strokeStyle = "#c5c874"; X.lineWidth = 0.8; X.beginPath(); X.ellipse(x, y, 4 + (t - 0.8) * 26, 1.4, 0, Math.PI, 0); X.stroke(); }
      }
      X.globalAlpha = 0.7; X.fillStyle = "#0f0f05"; // flies
      for (let i = 0; i < 14; i++) { const x = wLoop(i * 71 + Math.sin(tm / 9 + i * 3) * 9, 0.5), y = 168 + (i * 13) % 34 + Math.cos(tm / 7 + i * 5) * 6; X.fillRect(x, y, 1.3, 1.3); }
      X.globalAlpha = 1;
    },
  },
  { // IV. Greed: a vault without end, and the two crowds that roll their weights against each other for ever
    amb: "#a9865a", rim: "#fff2c0", haze: "#c89238", dust: "#c9a55a", led: ["#f0c65a", "#96702a", "#4f3913", "#241804"],
    sky: [[-90, "#0b0602"], [30, "#241405"], [110, "#54340e"], [180, "#a87222"], [220, "#d29a3c"]],
    far(c, r) {
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + 80, 90, x => { // the great arches
        c.strokeStyle = "#6d4712"; c.lineWidth = 13; c.beginPath(); c.moveTo(x - 66, 210); c.lineTo(x - 66, 96); c.arc(x, 96, 66, Math.PI, 0); c.lineTo(x + 66, 210); c.stroke();
        c.strokeStyle = "#b98a34"; c.lineWidth = 1.6; c.beginPath(); c.arc(x, 96, 59, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(x, 96, 73, Math.PI, 0); c.stroke();
        c.fillStyle = "#6d4712"; c.fillRect(x - 76, 92, 20, 7); c.fillRect(x + 56, 92, 20, 7); c.fillRect(x - 5, 22, 10, 16);
      });
      wHills(c, r, 220, 26, 74, 150, "#a57826");
      for (let i = 0; i < 260; i++) { const x = r() * TW, y = 160 + r() * 56; c.fillStyle = r() < 0.4 ? "#ffe39a" : "#7d5716"; c.fillRect(x, y, 2.4, 1); }
      wHaze(c, 110, 218, "#d29a3c", 0.66);
    },
    mid(c, r) {
      for (let i = 0; i < 5; i++) wPut(c, r, i * 192 + 60, 40, (x, q) => { // bronze columns
        const g = c.createLinearGradient(x - 13, 0, x + 13, 0); g.addColorStop(0, "#8a6424"); g.addColorStop(0.3, "#c89a44"); g.addColorStop(1, "#3a2608"); c.fillStyle = g; c.fillRect(x - 12, 26, 24, 190);
        c.fillStyle = "#3a2608"; for (let k = -8; k < 12; k += 5) c.fillRect(x + k, 44, 1, 160); c.fillStyle = "#c89a44"; c.fillRect(x - 18, 20, 36, 7); c.fillRect(x - 15, 30, 30, 4); c.fillRect(x - 18, 206, 36, 8); c.fillStyle = "#5c4012"; c.fillRect(x - 18, 27, 36, 2);
      });
      for (let i = 0; i < 9; i++) wPut(c, r, i * 107 + r() * 60, 60, (x, q) => { // heaps
        const w = 26 + q() * 30, h = 14 + q() * 26; c.fillStyle = "#8a6018"; c.beginPath(); c.moveTo(x - w, 221); c.quadraticCurveTo(x - w * 0.3, 221 - h * 1.1, x, 221 - h); c.quadraticCurveTo(x + w * 0.4, 221 - h * 0.9, x + w, 221); c.fill();
        for (let k = 0; k < 40; k++) { const a = (q() - 0.5) * 2, y = 221 - q() * h * (1 - Math.abs(a)) * 0.95; wEll(c, ["#ffe08a", "#d9a53a", "#5f420e"][(q() * 3) | 0], x + a * w * 0.9, y, 1.9, 1.1); }
        if (q() < 0.5) { c.fillStyle = "#d9a53a"; c.fillRect(x - 3, 214 - h, 6, 5); c.beginPath(); c.arc(x, 214 - h, 4, 0, Math.PI, 0); c.fill(); c.fillRect(x - 1, 218 - h, 2, 5); }
      });
      wHaze(c, 150, 222, "#d29a3c", 0.3);
    },
    near(c, r) {
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + 100 + r() * 50, 50, (x, q) => { // cages hang where the misers were weighed
        wHang(c, "#1d1204", x, -WTOP, 88 + q() * 20, 3); const y = 104 + q() * 20; c.strokeStyle = "#1d1204"; c.lineWidth = 2; c.strokeRect(x - 13, y, 26, 34); for (let k = -8; k <= 8; k += 5.3) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k, y + 34); c.stroke(); } wPoly(c, "#1d1204", [x - 15, y, x, y - 12, x + 15, y]); wShade(c, x, y + 34, 24, "curl", "#2d1c08");
      });
      for (let i = 0; i < 5; i++) wPut(c, r, i * 200 + r() * 90, 40, (x, q) => { c.fillStyle = "#241604"; for (let s = 0; s < 3; s++) { const h = 10 + q() * 26, a = x + s * 9; c.fillRect(a - 4, 221 - h, 8, h); c.fillStyle = "#4f370e"; for (let k = 0; k < h; k += 3) c.fillRect(a - 4, 221 - h + k, 8, 0.8); c.fillStyle = "#241604"; } });
    },
    earth(c, r) {
      c.fillStyle = "#3a270c"; c.fillRect(0, G - GTOP, TW, 200);
      for (let k = 0; k < 11; k++) { const y = G - GTOP + k * 12, off = k % 2 ? 0 : 15; for (let x = -30; x < TW + 30; x += 30) wPut(c, r, x + off, 20, (x, q) => { const v = q(), d = Math.max(0, (y - G + 6) / 60); c.fillStyle = v < 0.33 ? "#6b4a18" : v < 0.66 ? "#5c3f14" : "#523810"; c.fillRect(x + 0.7, y + 0.7, 28.6, 10.6); c.fillStyle = "#8d6626"; c.fillRect(x + 0.7, y + 0.7, 28.6, 1); if (v > 0.9) { c.fillStyle = "#e0b040"; c.fillRect(x + 10, y + 4, 8, 3); } c.fillStyle = `rgba(10,5,0,${(d * 0.75).toFixed(2)})`; c.fillRect(x, y, 30, 12); }); }
      for (let i = 0; i < 12; i++) wPut(c, r, r() * TW, 30, (x, q) => { let a = x, y = G + 4 + q() * 10; c.strokeStyle = "#f0c04a"; c.lineWidth = 1; c.beginPath(); c.moveTo(a, y); for (let s = 0; s < 6; s++) { a += 3 + q() * 7; y += (q() - 0.4) * 9; c.lineTo(a, y); } c.stroke(); });
    },
    edge(c, r) {
      c.fillStyle = "#c08e30"; c.fillRect(0, -0.4, TW, 3.4); c.fillStyle = "#ffe08a"; c.fillRect(0, -0.8, TW, 1); c.fillStyle = "#5c3f12"; for (let x = 0; x < TW; x += 20) c.fillRect(x, 0.4, 0.9, 2.6);
      for (let i = 0; i < 120; i++) wEll(c, r() < 0.5 ? "#ffe9a8" : "#a8781f", r() * TW, 0.2, 1.7, 0.8);
    },
    live() {
      for (const [f, dir, y, s, ph] of [[0.24, 1, 212, 20, 0], [0.24, -1, 212, 20, 0], [0.34, 1, 219, 26, 200], [0.34, -1, 219, 26, 200]]) { // "Why hoard?" "Why squander?"
        const T = 520, t = (tm + ph) % T, go = t < 330 ? t / 330 : t < 372 ? 1 : 1 - (t - 372) / 148, x0 = wLoop(480 + ph, f, 260), d = 26 + (1 - go) * 200, x = x0 - dir * d, shove = t < 330;
        const b = s * 0.82, col = f < 0.3 ? "#7a5218" : "#4a300c";
        X.save(); X.translate(x, y - b); X.rotate(dir * (go * 9)); X.fillStyle = col; X.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; X.lineTo(Math.cos(a) * b * (k % 2 ? 1 : 0.92), Math.sin(a) * b * (k % 2 ? 0.94 : 1)); } X.fill(); X.strokeStyle = "#0004"; X.lineWidth = 1; X.beginPath(); X.moveTo(-b * 0.5, -b * 0.3); X.lineTo(b * 0.1, 0); X.lineTo(-b * 0.1, b * 0.5); X.stroke(); X.restore();
        for (let k = 0; k < 3; k++) wShade(X, x - dir * (b + 7 + k * 11) , y + Math.abs(Math.sin(tm / 7 + k * 2)) * -1, s * (1 - k * 0.06), shove ? "push" : "walk", col, shove ? dir : -dir);
        if (t > 328 && t < 344) { glow(x0, y - b, 26, "#ffe08a", 0.5); }
      }
      for (let i = 0; i < 16; i++) { const x = wLoop(i * 61 + 13, 0.3), k = Math.sin(tm / 19 + i * 2.4); if (k > 0.55) { const y = 178 + (i * 17) % 38, l = (k - 0.55) * 9; X.fillStyle = "#fff6cf"; X.fillRect(x - l, y, l * 2, 0.7); X.fillRect(x - 0.35, y - l, 0.7, l * 2); } }
    },
  },
  { // V. Wrath: the marsh of Styx, and the red city of Dis beyond it
    amb: "#a0605a", rim: "#ffd9c4", haze: "#d2552a", dust: "#8d5648", led: ["#c46a4a", "#6e3528", "#3a1a16", "#1a0808"],
    sky: [[-90, "#090203"], [30, "#230606"], [110, "#54100c"], [180, "#ab321a"], [220, "#dc6430"]],
    far(c, r, k) {
      wHills(c, r, 220, 20, 34, 150, "#6b1d14");
      const s = 0.85 + k * 0.035;
      for (let i = 0; i < 12; i++) wPut(c, r, i * 80 + r() * 22, 40, (x, q) => { // towers of Dis
        const h = (46 + q() * 66) * s, w = 13 + q() * 10; wTower(c, x, 208, w, h, "#4b120e", "#8c2a1a", "#ffb35a", q() < 0.4 ? 0 : 1.2);
        if (q() < 0.4) { wEll(c, "#4b120e", x, 208 - h, w * 0.62, w * 0.5); c.fillStyle = "#4b120e"; c.fillRect(x - 0.7, 208 - h - w, 1.4, w); }
      });
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + 52, 12, x => { const h = 96 + (i % 3) * 8; wTower(c, x, 208, 9, h, "#5a1a12", "#9c3a22", "#ffb35a", 0); c.fillStyle = "#5a1a12"; c.fillRect(x - 7, 208 - h - 1, 14, 2.6); });   // watchtowers of the marsh, for the signal fires
      c.fillStyle = "#3f0f0c"; c.fillRect(0, 178, TW, 44); for (let x = 0; x < TW; x += 12) c.fillRect(x, 173, 7, 6); c.fillStyle = "#ff9a4a"; for (let x = 6; x < TW; x += 48) c.fillRect(x, 188, 2, 5);
      wHaze(c, 120, 220, "#dc6430", 0.62);
    },
    mid(c, r) {
      c.fillStyle = wFall(c, 200, 222, [[200, "#7a2416"], [222, "#2b0a08"]]); c.fillRect(0, 204, TW, 18); // black water
      c.fillStyle = "#e0693a"; for (let i = 0; i < 60; i++) c.fillRect(r() * TW, 205 + r() * 12, 6 + r() * 26, 0.7);
      for (let i = 0; i < 7; i++) wPut(c, r, i * 137 + r() * 60, 60, (x, q) => wTree(c, q, x, 214, 66 + q() * 44, "#2c0b0a", (q() - 0.5) * 1.2, 6, 4));
      for (let i = 0; i < 8; i++) wPut(c, r, i * 120 + 30 + r() * 50, 30, (x, q) => { // the wrathful tear at each other, waist deep
        wShade(c, x, 219, 30, "reach", "#35100d", 1, 1.15); wShade(c, x + 10, 219, 29, "push", "#35100d", -1, 1.15); c.fillStyle = "#4a140f"; c.fillRect(x - 16, 209, 44, 3);
      });
      wHaze(c, 140, 222, "#dc6430", 0.34);
    },
    near(c, r) {
      for (let i = 0; i < 100; i++) wPut(c, r, (i % 5) * 192 + r() * 100, 20, (x, q) => { const h = 22 + q() * 46, l = (q() - 0.5) * 16; c.strokeStyle = "#150405"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, 223); c.quadraticCurveTo(x, 222 - h * 0.6, x + l, 222 - h); c.stroke(); if (q() < 0.35) { c.lineWidth = 3; c.beginPath(); c.moveTo(x + l * 0.9, 224 - h); c.lineTo(x + l, 216 - h); c.stroke(); } });
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + 60 + r() * 60, 20, (x, q) => { c.fillStyle = "#150405"; c.save(); c.translate(x, 224); c.rotate((q() - 0.5) * 0.3); c.fillRect(-3, -90 - q() * 40, 6, 130); c.fillRect(-9, -72, 18, 4); c.restore(); });
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#5c2a20"], [G, "#431c17"], [G + 13, "#2a0f0d"], [G + 20, "#160606"], [H, "#0c0303"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let i = 0; i < 70; i++) wPut(c, r, r() * TW, 24, (x, q) => wEll(c, q() < 0.5 ? "#33130f" : "#592a20", x, G - GTOP + 6 + q() * 82, 5 + q() * 16, 2 + q() * 3.5, (q() - 0.5) * 0.5));
      c.fillStyle = wFall(c, G + 19, H, [[G + 19, "#3b0f0b"], [H, "#0a0202"]]); c.beginPath(); c.moveTo(0, H + 40); for (let x = 0; x <= TW; x += 10) c.lineTo(x, G + 21 + Math.sin(x / TW * Math.PI * 2 * 9) * 1.6); c.lineTo(TW, H + 40); c.fill();
      c.fillStyle = "#b8401f"; for (let i = 0; i < 80; i++) c.fillRect(r() * TW, G + 23 + r() * 24, 4 + r() * 18, 0.6);
      for (let i = 0; i < 10; i++) wPut(c, r, r() * TW, 14, (x, q) => { const h = 9 + q() * 9; c.lineCap = "round"; wLine(c, "#5a241b", 3, [x, H + 2, x + 1, H - h]); for (let k = -2; k <= 2; k++) wLine(c, "#5a241b", 1.1, [x + 1, H - h, x + 1 + k * 1.8, H - h - 4 + Math.abs(k)]); c.lineCap = "butt"; }); // hands
    },
    edge(c, r) {
      c.fillStyle = "#7d3a2a"; c.fillRect(0, 0, TW, 3); c.fillStyle = "#d8724a"; c.fillRect(0, -0.6, TW, 1.1);
      for (let x = 0; x < TW; x += 4) if (r() < 0.6) { const h = 1.5 + r() * 5, l = (r() - 0.5) * 5; wPoly(c, r() < 0.4 ? "#a4553a" : "#45190f", [x, 1, x + l, -h, x + 1.3, 1]); }
    },
    live() {
      for (let i = 0; i < 4; i++) { const x = wLoop(i * 240 + 52, 0.1, 40), h = 9 + (i % 2) * 4; flame(x, 112 - (i % 3) * 8 + camY * 0.1, h, "fire", i); glow(x, 108 - (i % 3) * 8 + camY * 0.1, 30, "#ff7a3a", 0.3); } // signal fires answer each other over the marsh
      X.strokeStyle = "#ff9a5a"; X.lineWidth = 0.8; for (let i = 0; i < 9; i++) { const t = (tm / 130 + i * 0.29) % 1, x = wLoop(i * 109, 0.3); X.globalAlpha = (1 - t) * 0.6; X.beginPath(); X.ellipse(x, 212 + camY * 0.3, 3 + t * 20, 0.8 + t * 2, 0, 0, 7); X.stroke(); } X.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const t = (tm / 90 + i * 0.41) % 1, x = wLoop(i * 163 + 40, 1); X.globalAlpha = 0.7 * (1 - t); X.fillStyle = "#d8623a"; X.beginPath(); X.arc(x + Math.sin(t * 9) * 1.5, H - 2 - t * 26 + camY, 1.3 + t, 0, 7); X.fill(); } X.globalAlpha = 1;   // the sullen sigh beneath the water
    },
  },
  { // VI. Heresy: a field of open tombs, each with its fire, under the iron walls
    amb: "#7c66a0", rim: "#f0dcff", haze: "#b05a6a", dust: "#9a86b4", led: ["#b99ae0", "#5c4480", "#2e2048", "#140c24"],
    sky: [[-90, "#06030d"], [30, "#150a27"], [110, "#35184e"], [180, "#73356f"], [220, "#c0647a"]],
    far(c, r) {
      c.fillStyle = "#4a2352"; c.fillRect(0, 128, TW, 94); for (let x = 0; x < TW; x += 16) c.fillRect(x, 120, 9, 9);
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + 40, 40, (x, q) => { wTower(c, x, 214, 30, 112 + q() * 26, "#43204c", "#7c4080", null, 0); c.fillStyle = "#ff9a5a"; for (let k = 0; k < 3; k++) c.fillRect(x - 9 + k * 8, 134 + k * 6, 2.4, 9); });
      c.strokeStyle = "#5d2f63"; c.lineWidth = 1; for (let y = 140; y < 214; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(TW, y); c.stroke(); }
      c.fillStyle = "#6d3a70"; for (let x = 8; x < TW; x += 16) for (let y = 133; y < 210; y += 14) c.fillRect(x, y, 1.5, 1.5);
      wHaze(c, 118, 218, "#c0647a", 0.72);
    },
    mid(c, r) {
      wHills(c, r, 220, 4, 14, 120, "#3d1f4a");
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + 105 + r() * 24, 24, (x, q) => { const h = 80 + q() * 40; c.fillStyle = "#1e0f2c"; c.beginPath(); c.moveTo(x - 9, 218); c.bezierCurveTo(x - 13, 218 - h * 0.5, x - 5, 218 - h * 0.9, x, 218 - h); c.bezierCurveTo(x + 5, 218 - h * 0.9, x + 13, 218 - h * 0.5, x + 9, 218); c.fill(); c.strokeStyle = "#3a2250"; c.lineWidth = 0.8; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x + (q() - 0.5) * 12, 214 - q() * h * 0.6); c.lineTo(x + (q() - 0.5) * 5, 208 - h * 0.7); c.stroke(); } });
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + 30, 50, (x, q) => wTomb(c, x, 219, 1, "#4a3460", "#7c5c94", "#24163a"));
      wHaze(c, 160, 222, "#c0647a", 0.28);
    },
    near(c, r) {
      for (let i = 0; i < 10; i++) wPut(c, r, i * 96 + r() * 60, 30, (x, q) => { c.save(); c.translate(x, 224); c.rotate((q() - 0.5) * 0.35); const h = 20 + q() * 26, w = 8 + q() * 5; c.fillStyle = "#120a20"; c.beginPath(); c.moveTo(-w, 6); c.lineTo(-w, -h); c.arc(0, -h, w, Math.PI, 0); c.lineTo(w, 6); c.fill(); c.strokeStyle = "#3c2a54"; c.lineWidth = 0.9; c.beginPath(); c.arc(0, -h, w - 1, Math.PI, -0.6); c.stroke(); c.restore(); });
      for (let i = 0; i < 2; i++) wPut(c, r, i * 480 + 220, 30, (x, q) => { const h = 190; c.fillStyle = "#0e0819"; c.beginPath(); c.moveTo(x - 17, 224); c.bezierCurveTo(x - 25, 224 - h * 0.5, x - 9, 224 - h * 0.9, x, 224 - h); c.bezierCurveTo(x + 9, 224 - h * 0.9, x + 25, 224 - h * 0.5, x + 17, 224); c.fill(); });
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#54407a"], [G, "#3a2a58"], [G + 14, "#221638"], [H, "#0c0718"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let k = 0; k < 10; k++) { const y = G - GTOP + k * 13; c.fillStyle = "#1a1030"; c.fillRect(0, y, TW, 1); for (let x = (k % 2) * 17; x < TW; x += 34) c.fillRect(x, y, 1, 13); }
      for (let i = 0; i < 13; i++) wPut(c, r, i * 74 + 20, 20, (x, q) => { // niches of the dead
        const y = G + 34; c.fillStyle = "#0a0516"; c.beginPath(); c.moveTo(x - 11, y + 8); c.lineTo(x - 11, y - 8); c.arc(x, y - 8, 11, Math.PI, 0); c.lineTo(x + 11, y + 8); c.fill(); c.strokeStyle = "#6a5290"; c.lineWidth = 1; c.stroke();
        if (q() < 0.75) { wEll(c, "#b9a8cc", x, y, 4.4, 4); c.fillStyle = "#b9a8cc"; c.fillRect(x - 2.6, y + 2, 5.2, 3.4); c.fillStyle = "#140a24"; c.fillRect(x - 2.6, y - 1, 1.9, 2); c.fillRect(x + 0.8, y - 1, 1.9, 2); c.fillRect(x - 0.4, y + 1.6, 0.9, 1.2); } else { wEll(c, "#ff8a4a", x, y + 4, 5, 2.4); wEll(c, "#ffd890", x, y + 5, 2.6, 1.2); }
      });
    },
    edge(c, r) {
      c.fillStyle = "#7a62a4"; c.fillRect(0, -0.4, TW, 3.4); c.fillStyle = "#cbb2ee"; c.fillRect(0, -0.8, TW, 1);
      for (let x = 0; x < TW; x += 34) { c.fillStyle = "#2a1c44"; c.fillRect(x, -0.8, 1.2, 4.2); if (r() < 0.4) { c.fillStyle = "#4e3a72"; c.fillRect(x + 6 + r() * 12, 0.6, 9, 0.8); } }
    },
    live() {
      for (let i = 0; i < 6; i++) { const x = wLoop(i * 160 + 30, 0.3, 50), y = 200 + camY * 0.3; glow(x, y - 10, 40, "#ff8a4a", 0.3 + 0.06 * Math.sin(tm / 5 + i)); flame(x - 8, y, 17, "fire", i * 3); flame(x + 8, y, 16, "fire", i * 3 + 4); flame(x, y, 25, "fire", i * 3 + 2); X.fillStyle = "#4a3460"; X.fillRect(x - 22, y, 44, 3); }
    },
  },
  { // VII. Violence: a river of boiling blood, the wood of thorns, and sand under a rain of fire
    amb: "#b06a50", rim: "#ffe2c0", haze: "#f08a40", dust: "#d08a5a", led: ["#e88a4a", "#7c3018", "#41140c", "#1c0705"],
    sky: [[-90, "#100202"], [30, "#360905"], [110, "#80200f"], [180, "#d8582a"], [220, "#f59a4c"]],
    far(c, r) {
      wRidge(c, r, 220, 60, 110, 120, "#a03418", 40); // the broken cliff
      wHills(c, r, 220, 26, 50, 190, "#b84420"); wHills(c, r, 220, 10, 28, 130, "#96311a");
      wHaze(c, 100, 218, "#f59a4c", 0.7);
    },
    mid(c, r) {
      c.fillStyle = wFall(c, 204, 222, [[204, "#ff6a4a"], [208, "#d81c1c"], [222, "#7a0a10"]]); c.fillRect(0, 205, TW, 17); // Phlegethon
      for (let i = 0; i < 9; i++) wPut(c, r, i * 107 + r() * 50, 80, (x, q) => { // the suicides, grown into thorns: a face in the bark
        const h = 84 + q() * 44; wTree(c, q, x, 218, h, "#3a0d08", (q() - 0.5) * 1.8, 9, 4);
        c.fillStyle = "#1c0503"; const y = 218 - h * 0.24; wEll(c, "#1c0503", x - 1.8, y, 1.1, 1.6); wEll(c, "#1c0503", x + 2, y, 1.1, 1.6); wEll(c, "#1c0503", x + 0.2, y + 5, 1.3, 2.4);
        c.strokeStyle = "#3a0d08"; c.lineWidth = 0.9; for (let k = 0; k < 16; k++) { const a = x + (q() - 0.5) * 50, b = 218 - h * (0.4 + q() * 0.55); c.beginPath(); c.moveTo(a, b); c.lineTo(a + (q() - 0.5) * 8, b - 5 - q() * 3); c.stroke(); }
      });
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + 100 + r() * 40, 34, (x, q) => wHarpy(c, x, 124 + q() * 18, 1.05 + q() * 0.3, "#2c0805", q() < 0.5 ? 1 : -1));
      wHaze(c, 150, 214, "#f59a4c", 0.3);
    },
    near(c, r) {
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + r() * 70, 80, (x, q) => { // great thorns
        c.strokeStyle = "#1a0403"; c.lineCap = "round"; const h = 60 + q() * 70, d = q() < 0.5 ? -1 : 1; for (let s = 0; s < 14; s++) { const t = s / 14, a = x + d * Math.sin(t * 2.4) * 46, b = 224 - t * h; c.lineWidth = 7 * (1 - t) + 1; c.beginPath(); c.moveTo(a, b); const t2 = (s + 1) / 14, a2 = x + d * Math.sin(t2 * 2.4) * 46, b2 = 224 - t2 * h; c.lineTo(a2, b2); c.stroke(); if (s % 2) wPoly(c, "#1a0403", [a - 2, b, a + (s % 4 === 1 ? 12 : -12), b - 7, a + 2, b - 3]); } c.lineCap = "butt";
      });
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#9c4a24"], [G, "#7a3218"], [G + 10, "#4a1a0e"], [G + 26, "#260a07"], [H, "#110302"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let k = 0; k < 9; k++) { const y = G - GTOP + 6 + k * 9, a = r() * 7; c.strokeStyle = k % 2 ? "#5c2412" : "#b8602e"; c.lineWidth = 0.9; c.beginPath(); for (let x = 0; x <= TW; x += 12) c.lineTo(x, y + Math.sin(x / TW * Math.PI * 2 * (4 + k % 3) + a) * 2); c.stroke(); }
      for (let i = 0; i < 24; i++) wPut(c, r, r() * TW, 26, (x, q) => { let a = x, y = G + 10 + q() * 6; for (const [col, w] of [["#c01a14", 2.6], ["#ff6a2a", 1.1]]) { const s0 = wRng(i + 7); a = x; y = G + 11; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a, y); for (let s = 0; s < 6; s++) { a += (s0() - 0.5) * 15; y += 4 + s0() * 5; c.lineTo(a, y); } c.stroke(); } });
      for (let i = 0; i < 9; i++) wPut(c, r, r() * TW, 12, (x, q) => { const y = G + 6 + q() * 8; c.strokeStyle = "#e8c8a0"; c.lineWidth = 1.4; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + k * 3.4, y + 3, 4, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); } });
    },
    edge(c, r) {
      c.fillStyle = "#c4602c"; c.beginPath(); c.moveTo(0, 4); for (let x = 0; x <= TW; x += 8) c.lineTo(x, -0.4 + Math.sin(x / TW * Math.PI * 2 * 24) * 0.8); c.lineTo(TW, 4); c.fill();
      c.strokeStyle = "#ffc07a"; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= TW; x += 8) c.lineTo(x, -0.7 + Math.sin(x / TW * Math.PI * 2 * 24) * 0.8); c.stroke();
      for (let i = 0; i < 26; i++) wPut(c, r, r() * TW, 8, (x, q) => { const h = 2 + q() * 4; wPoly(c, "#2c0b06", [x - 3, 1, x - 1, -h, x + 1, -h * 0.4, x + 3, 1]); });
    },
    live() {
      for (let i = 0; i < 22; i++) { const x = wLoop(i * 44 + tm * 0.35, 0.3), y = 207 + (i * 5) % 11 + camY * 0.3; X.globalAlpha = 0.35 + 0.3 * Math.sin(tm / 14 + i); X.fillStyle = i % 3 ? "#ff8a5a" : "#ffd0a0"; X.fillRect(x, y, 8 + (i % 4) * 5, 0.8); }
      for (let i = 0; i < 7; i++) { const t = (tm / 60 + i * 0.31) % 1, x = wLoop(i * 139 + 30, 0.3); X.globalAlpha = 1 - t; X.fillStyle = "#ff5a3a"; X.beginPath(); X.arc(x, 207 + camY * 0.3 - t * 7, 1.5 + t * 1.5, 0, 7); X.fill(); } X.globalAlpha = 1;
    },
  },
  { // VIII. Fraud: Malebolge, ditch inside ditch, crossed by stone bridges
    amb: "#5f9088", rim: "#d2fff4", haze: "#4fa898", dust: "#7fb0a4", led: ["#86d0c0", "#37665e", "#1a3835", "#0a1b1a"],
    sky: [[-90, "#020909"], [30, "#071d1c"], [110, "#103f3b"], [180, "#2a7c6f"], [220, "#5cb8a4"]],
    far(c, r) {
      for (let k = 0; k < 5; k++) { // the evil ditches, ring under ring
        const y = 96 + k * 24, col = ["#2f7a6e", "#286a60", "#215a52", "#1a4a44", "#143b37"][k];
        c.fillStyle = col; c.beginPath(); c.moveTo(0, 222); for (let x = 0; x <= TW; x += 16) c.lineTo(x, y + Math.cos(x / TW * Math.PI * 2 * 2) * (16 - k * 2.4)); c.lineTo(TW, 222); c.fill();
        c.strokeStyle = "#6fd0bc"; c.globalAlpha = 0.5 - k * 0.07; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= TW; x += 16) c.lineTo(x, y + Math.cos(x / TW * Math.PI * 2 * 2) * (16 - k * 2.4)); c.stroke(); c.globalAlpha = 1;
        c.fillStyle = "#0d2a28"; for (let x = 10 + k * 7; x < TW; x += 40) { const yy = y + Math.cos(x / TW * Math.PI * 2 * 2) * (16 - k * 2.4) + 9; c.beginPath(); c.arc(x, yy, 4, Math.PI, 0); c.fill(); c.fillRect(x - 4, yy, 8, 7); }
      }
      wHaze(c, 100, 220, "#5cb8a4", 0.58);
    },
    mid(c, r) {
      for (let i = 0; i < 3; i++) wPut(c, r, i * 320 + 150, 190, x => { // a bridge over each ditch
        c.fillStyle = "#143532"; c.beginPath(); c.moveTo(x - 170, 222); c.lineTo(x - 170, 176); c.quadraticCurveTo(x, 118, x + 170, 176); c.lineTo(x + 170, 222); c.lineTo(x + 136, 222); c.arc(x + 88, 222, 46, 0, Math.PI, true); c.arc(x, 222, 40, 0, Math.PI, true); c.arc(x - 88, 222, 46, 0, Math.PI, true); c.closePath(); c.fill();
        c.strokeStyle = "#4f9c8e"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 170, 175); c.quadraticCurveTo(x, 117, x + 170, 175); c.stroke();
        c.strokeStyle = "#0c2422"; c.lineWidth = 1; for (let k = -160; k < 170; k += 20) { const y = 147 + (k / 170) * (k / 170) * 29; c.beginPath(); c.moveTo(x + k, y + 2); c.lineTo(x + k, y + 16); c.stroke(); }
        c.fillStyle = "#143532"; for (let k = -160; k <= 160; k += 32) { const y = 147 + (k / 170) * (k / 170) * 29; c.fillRect(x + k - 2, y - 9, 4, 10); }
      });
      wHaze(c, 170, 222, "#5cb8a4", 0.4);
    },
    near(c, r) {
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + 40 + r() * 60, 40, (x, q) => { // hooks and forks of the Evil Claws
        const h = 70 + q() * 60; c.save(); c.translate(x, 226); c.rotate((q() - 0.5) * 0.4); c.strokeStyle = "#061615"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke(); c.lineWidth = 2.4; if (q() < 0.5) { c.beginPath(); c.moveTo(-8, -h - 14); c.lineTo(-8, -h); c.lineTo(8, -h); c.lineTo(8, -h - 14); c.moveTo(0, -h); c.lineTo(0, -h - 16); c.stroke(); } else { c.beginPath(); c.arc(7, -h, 7, Math.PI, 0.6); c.stroke(); } c.restore();
      });
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + r() * 90, 20, (x, q) => wHang(c, "#061615", x, -WTOP, 60 + q() * 60, 3.4));
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#3f7068"], [G, "#2a504a"], [G + 14, "#173330"], [H, "#071413"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let k = 0; k < 6; k++) { const y = G - GTOP + k * 14; c.fillStyle = "#112a28"; c.fillRect(0, y, TW, 1.2); for (let x = (k % 2) * 24; x < TW; x += 48) { c.fillRect(x, y, 1.2, 14); c.fillStyle = "#4d8379"; c.fillRect(x + 1.2, y + 1.2, 46, 0.8); c.fillStyle = "#112a28"; } }
      for (let x = 0; x < TW; x += 80) { c.fillStyle = "#040d0c"; c.beginPath(); c.moveTo(x + 10, H + 40); c.lineTo(x + 10, G + 36); c.arc(x + 40, G + 36, 30, Math.PI, 0); c.lineTo(x + 70, H + 40); c.fill(); c.strokeStyle = "#5a9c8e"; c.lineWidth = 1.4; c.beginPath(); c.arc(x + 40, G + 36, 30, Math.PI, 0); c.stroke(); c.fillStyle = "#e08a2a"; c.globalAlpha = 0.35; c.fillRect(x + 14, H - 5, 52, 6); c.globalAlpha = 1; } // pits of pitch below
    },
    edge(c, r) {
      c.fillStyle = "#4f9486"; c.fillRect(0, -0.4, TW, 3.4); c.fillStyle = "#a8f0de"; c.fillRect(0, -0.8, TW, 1);
      for (let x = 0; x < TW; x += 24) { c.fillStyle = "#1c403b"; c.fillRect(x, 0.2, 1, 3); if (r() < 0.5) wEll(c, "#2f7d5e", x + r() * 20, 0, 3 + r() * 4, 0.9); }
    },
    live() {
      for (let i = 0; i < 6; i++) { // the Malebranche keep watch over the bridges
        const w = 300, b = 150 + (i % 3) * 320, t = (tm * 0.22 * (i % 2 ? 1 : 1.3) + i * 97) % (w * 2), dir = t < w ? 1 : -1, k = (t < w ? t : w * 2 - t) - w / 2, x = wLoop(b + k, 0.3, 180), y = 146 + (k / 170) * (k / 170) * 29 + camY * 0.3;
        wShade(X, x, y, 17, Math.sin(tm / 9 + i) > 0 ? "walk" : "reach", "#0a1f1d", dir, 1.2); X.strokeStyle = "#0a1f1d"; X.lineWidth = 1; X.beginPath(); X.moveTo(x + dir * 4, y); X.lineTo(x + dir * 7, y - 22); X.moveTo(x + dir * 4.6, y - 21); X.lineTo(x + dir * 9.4, y - 22); X.stroke(); wPoly(X, "#0a1f1d", [x - 2, y - 17, x - 4, y - 20, x, y - 17.6]); wPoly(X, "#0a1f1d", [x + 1, y - 17, x + 4, y - 20, x + 3, y - 16]);
      }
      for (let i = 0; i < 8; i++) { const x = wLoop(i * 120 + 40, 1, 40), t = (tm / 80 + i * 0.33) % 1; glow(x, H - 2 + camY, 26, "#ff9a3a", 0.22); X.globalAlpha = 1 - t; X.fillStyle = "#1c0f06"; X.beginPath(); X.arc(x + Math.sin(i * 3) * 14, H - 3 + camY - t * 3, 1.5 + t * 3.4, 0, 7); X.fill(); X.globalAlpha = 1; }
    },
  },
  { // IX. Treachery: Cocytus, the frozen lake, with the traitors in the ice
    amb: "#7fa4c8", rim: "#ffffff", haze: "#a8d4e8", dust: "#d8f0ff", led: ["#e2f6ff", "#6fa6c6", "#2f5f84", "#12304a"],
    sky: [[-90, "#02060e"], [30, "#081629"], [110, "#1a3c5e"], [180, "#5c96bc"], [220, "#b4dcee"]],
    far(c, r, k) {
      wRidge(c, r, 220, 44, 92, 90, "#4f86aa", 30);
      for (let i = 0; i < 4; i++) wPut(c, r, i * 240 + 60 + r() * 40, 70, (x, q) => { // the giants stand round the well like towers
        wGiant(c, x, 206, 1.45 + q() * 0.4, "#3f7296", "#7fb4d2", q() < 0.5 ? 1 : -1);
      });
      wRidge(c, r, 220, 14, 40, 60, "#447a9f", 14);
      wHaze(c, 90, 220, "#b4dcee", 0.74);
    },
    mid(c, r) {
      for (let i = 0; i < 16; i++) wPut(c, r, i * 60 + r() * 40, 40, (x, q) => { // spires of ice
        const h = 30 + q() * 84, w = 9 + q() * 13, l = (q() - 0.5) * 20; wPoly(c, "#2c5f86", [x - w, 222, x + l, 222 - h, x + w, 222]); wPoly(c, "#6fb0d2", [x - w, 222, x + l, 222 - h, x - w * 0.2, 222]); wLine(c, "#d8f4ff", 0.9, [x + l, 222 - h, x - w * 0.2, 222]);
      });
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + 80 + r() * 40, 20, (x, q) => wShade(c, x, 232, 34, "reach", "#1f4a6c", q() < 0.5 ? 1 : -1, 1.1)); // caught half out of the ice
      wHaze(c, 150, 222, "#b4dcee", 0.5);
    },
    near(c, r) {
      for (let i = 0; i < 6; i++) wPut(c, r, i * 160 + r() * 80, 70, (x, q) => { for (let k = 0; k < 4; k++) { const h = 26 + q() * 74, w = 7 + q() * 8, a = x + (k - 1.5) * 15, l = (q() - 0.5) * 26; wPoly(c, "#0f2c46", [a - w, 224, a + l, 224 - h, a + w, 224]); wLine(c, "#4f8fb6", 1, [a + l, 224 - h, a - w * 0.3, 224]); } });
      for (let i = 0; i < 40; i++) wPut(c, r, r() * TW, 8, (x, q) => { const h = 20 + q() * 60, y = -WTOP; wPoly(c, "#0f2c46", [x - 5, y, x + 5, y, x, y + h]); });
    },
    earth(c, r) {
      c.fillStyle = wFall(c, G - GTOP, H + 40, [[G - GTOP, "#b0dcee"], [G, "#7ab8d6"], [G + 12, "#3f7ea6"], [G + 32, "#1b4668"], [H, "#0b2440"]]); c.fillRect(0, G - GTOP, TW, 200);
      for (let i = 0; i < 17; i++) wPut(c, r, i * 57 + r() * 24, 34, (x, q) => { // "their eyes sealed by frozen tears"
        const p2 = ["reach", "curl", "drift", "hang"][(q() * 4) | 0], y = H + 2 - q() * 5, s = 27 + q() * 8; c.globalAlpha = 0.62; wShade(c, x, y, s, p2, "#0e2f4c", q() < 0.5 ? 1 : -1, 1.25); c.globalAlpha = 0.28; wShade(c, x - 0.8, y - 0.8, s, p2, "#9fd6ee", q() < 0.5 ? 1 : -1, 0.5); c.globalAlpha = 1;
      });
      for (let i = 0; i < 34; i++) wPut(c, r, r() * TW, 40, (x, q) => { let a = x, y = G - GTOP + 6 + q() * 96; c.strokeStyle = q() < 0.5 ? "#e8faff" : "#9fd2ea"; c.globalAlpha = 0.5; c.lineWidth = 0.7 + q() * 0.6; c.beginPath(); c.moveTo(a, y); for (let s = 0; s < 5; s++) { a += (q() - 0.4) * 17; y += (q() - 0.35) * 12; c.lineTo(a, y); } c.stroke(); c.globalAlpha = 1; });
      for (let i = 0; i < 90; i++) { c.globalAlpha = 0.5; wEll(c, "#e8faff", r() * TW, G - 20 + r() * 66, 0.5 + r() * 1.3, 0.5 + r() * 1.3); } c.globalAlpha = 1;
    },
    edge(c, r) {
      c.fillStyle = "#cdefff"; c.fillRect(0, -0.6, TW, 2.6); c.fillStyle = "#ffffff"; c.fillRect(0, -1, TW, 1.1);
      for (let x = 0; x < TW; x += 9) { const w = 5 + r() * 12, h = 0.8 + r() * 2.2; c.fillStyle = r() < 0.5 ? "#f4fcff" : "#b9e4f6"; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + w / 2, -h * 1.8, x + w, 0); c.fill(); }
    },
    live(k) {
      if (k >= 6 && !boss) { // far off, and nearer with every trial, wings beat over the lake and make the wind that freezes it
        const s = 0.5 + (k - 6) * 0.16, x = 300 - cam * 0.06, y = 150 + camY * 0.1, f = Math.sin(tm / 46), col = "#3a6c92";
        X.save(); X.globalAlpha = 0.55; X.translate(x, y); X.scale(s, s); wEll(X, col, 0, 10, 26, 60); wEll(X, col, 0, -52, 17, 20);
        for (const d of [-1, 1]) { X.fillStyle = col; X.beginPath(); X.moveTo(d * 14, -22); X.quadraticCurveTo(d * 70, -92 - f * 24, d * 168, -58 - f * 40); X.lineTo(d * 142, -26 - f * 26); X.lineTo(d * 118, -22 - f * 18); X.lineTo(d * 96, 6 - f * 14); X.lineTo(d * 66, 4 - f * 8); X.lineTo(d * 40, 30); X.lineTo(d * 12, 26); X.fill(); }
        X.fillStyle = "#d8f4ff"; X.globalAlpha = 0.4 + 0.2 * Math.sin(tm / 20); for (const d of [-9, 0, 9]) { X.fillRect(d - 2.4, -54, 1.6, 1.4); X.fillRect(d + 1, -54, 1.6, 1.4); } X.restore();
      }
      for (let i = 0; i < 12; i++) { const k2 = Math.sin(tm / 23 + i * 2.1); if (k2 > 0.6) { const x = wLoop(i * 81 + 30, i % 2 ? 1 : 0.3), y = (i % 2 ? G - 1 : 150 + (i * 19) % 60) + camY * (i % 2 ? 1 : 0.3), l = (k2 - 0.6) * 12; X.fillStyle = "#ffffff"; X.fillRect(x - l, y, l * 2, 0.7); X.fillRect(x - 0.35, y - l * 0.7, 0.7, l * 1.4); } }
    },
  },
];

function wTomb(c, x, y, s, col, lit, dark) {   // an open sarcophagus; its lid leans against the side
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = col; c.fillRect(-22, -20, 44, 20); c.fillStyle = lit; c.fillRect(-24, -23, 48, 4); c.fillRect(-22, -4, 44, 2); c.fillStyle = dark; for (let i = -16; i <= 12; i += 9.4) { c.beginPath(); c.moveTo(i, -6); c.lineTo(i, -13); c.arc(i + 3, -13, 3, Math.PI, 0); c.lineTo(i + 6, -6); c.fill(); } c.fillRect(-19, -23, 38, 1.4);
  c.save(); c.translate(29, 0); c.rotate(-0.32); c.fillStyle = col; c.fillRect(-3, -40, 6, 40); c.fillStyle = lit; c.fillRect(-3, -40, 1.6, 40); c.restore();
  c.restore();
}

// ---------- drawing ----------
// Position on screen of something at tile position x that moves with the camera at factor f. It re-enters on the other side.
function wLoop(x, f, pad = 30) { const span = TW; let s = (x - (f === 1 ? wSnap(cam) : cam * f)) % span; if (s < -pad) s += span; if (s > span - pad) s -= span; return s; }

const wCaches = {};
function wCache(k, w, h, paint, res = 2) {   // small still pictures, kept for good
  let cv = wCaches[k];
  if (!cv) { cv = wCaches[k] = document.createElement("canvas"); cv.width = w * res; cv.height = h * res; const c = cv.getContext("2d"); c.scale(res, res); paint(c); }
  return cv;
}
// A soft round light. One picture per colour, so a hundred of them cost a hundred stamps and no gradients.
function glow(x, y, r, col, a) {
  const big = r > 40, g = wCache("g" + col + (big ? "L" : ""), 64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, col); q.addColorStop(0.35, col + "88"); q.addColorStop(0.7, col + "22"); q.addColorStop(1, col + "00"); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, big ? 4 : 1);   // a wide one needs more pixels, or its steps show as a grid
  const op = X.globalCompositeOperation, al = X.globalAlpha;
  X.globalCompositeOperation = "lighter"; X.globalAlpha = al * Math.max(0, Math.min(1, a)); X.drawImage(g, x - r, y - r, r * 2, r * 2);
  X.globalCompositeOperation = op; X.globalAlpha = al;
}
// Fire: twelve drawings per colour. y is the bottom of the flame, h its height.
const W_FIRE = { fire: ["#a8200c", "#f0601a", "#ffb43c", "#fff2b0"], soul: ["#3a2a8a", "#7a5ae0", "#b9a0ff", "#f4ecff"], ice: ["#1c5a8a", "#4aa8dc", "#a8e4ff", "#ffffff"], gold: ["#8a5a10", "#e0a020", "#ffd860", "#fff8d0"], blood: ["#5a0610", "#b01020", "#ff4a3a", "#ffc0a0"], venom: ["#1c5a10", "#4aa020", "#a0e040", "#f0ffb0"] };
function flame(x, y, h, pal = "fire", ph = 0) {
  const k = ((tm / 4 + ph * 1.7) | 0) % 12;
  const cv = wCache(`f${pal}${k}`, 40, 60, c => {
    const t = k / 12 * Math.PI * 2, P2 = W_FIRE[pal];
    for (let L = 0; L < 4; L++) {
      const s = [1, 0.76, 0.52, 0.28][L], hh = 54 * [1, 0.8, 0.56, 0.32][L], w = 15 * s, sway = (Math.sin(t + L) * 4 + Math.sin(t * 2 + L * 2) * 2) * s;
      c.fillStyle = P2[L]; c.beginPath(); c.moveTo(20 - w, 58);
      c.bezierCurveTo(20 - w * 1.25, 58 - hh * 0.35, 20 - w * 0.5 + sway * 0.6, 58 - hh * 0.6, 20 + sway, 58 - hh * (0.94 + 0.06 * Math.sin(t * 3 + L)));
      c.bezierCurveTo(20 + w * 0.25 + sway * 0.4, 58 - hh * 0.66, 20 + w * 1.35, 58 - hh * 0.34, 20 + w, 58);
      c.quadraticCurveTo(20, 60 + 2 * s, 20 - w, 58); c.fill();
      if (L < 2) { const a = 58 - hh * (0.62 + 0.3 * ((k + L * 5) % 12) / 12), b = 20 + Math.sin(t * 2 + L * 3) * 9; c.beginPath(); c.ellipse(b, a, 1.7 * s, 4 * s, 0, 0, 7); c.fill(); }
    }
  });
  X.drawImage(cv, x - h / 3, y - h * 58 / 60, h * 2 / 3, h);
}

function wTile(w, h, top, res, paint) {
  const cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
  const c = cv.getContext("2d"); c.scale(res, res); c.translate(0, top); paint(c);
  return cv;
}
// Paints the still parts for this circle and trial. Called when they are first needed.
function worldBuild() {
  const res = Math.min(3, RS), key = `${ci}|${n}|${res}|${WC[ci].k || 0}`;
  if (WORLD.key === key) return WORLD;
  const Q = WC[ci], seed = ci * 1000 + n * 17, lh = WTOP + G + 6;
  const lay = (nm, s) => wTile(TW, lh, WTOP, res, c => Q[nm](c, wRng(seed + s), n));
  WORLD = {
    key, res, Q, lh,
    sky: wTile(W, WTOP + H, WTOP, Math.min(2, res), c => { c.fillStyle = wFall(c, -WTOP, G, Q.sky); c.fillRect(0, -WTOP, W, WTOP + H); }),
    far: lay("far", 1), mid: lay("mid", 2), near: lay("near", 3),
    earth: wTile(TW, EARTH, -G, res, c => { c.fillStyle = Q.led[3]; c.fillRect(0, G, TW, EARTH); Q.earth(c, wRng(seed + 4), n); }),
    edge: wTile(TW, 16, 12, res, c => Q.edge(c, wRng(seed + 5), n)),
    ledge: wTile(240, 24, 4, res, c => wLedgeArt(c, Q.led, wRng(seed + 6))),
  };
  return WORLD;
}
// The slab of a ledge, in the stone of its circle.
function wLedgeArt(c, [top, face, body, dark], r) {
  const g = c.createLinearGradient(0, 0, 0, 15); g.addColorStop(0, face); g.addColorStop(0.35, body); g.addColorStop(1, dark);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(240, 0); c.lineTo(240, 10);
  for (let x = 240; x >= 0; x -= 6) c.lineTo(x, 10 + r() * 6); c.closePath(); c.fill();
  c.fillStyle = dark; for (let x = 10; x < 240; x += 16 + r() * 14) c.fillRect(x, 3, 1, 5 + r() * 5);
  c.fillStyle = top; c.fillRect(0, -0.6, 240, 2.2);
}

const wSnap = v => Math.round(v * RS) / RS;
function wSlide(cv, f, h, top) {
  const o = wSnap(((cam * f % TW) + TW) % TW), y = wSnap(-top + camY * f);
  X.drawImage(cv, -o, y, TW, h);
  if (o > TW - W) X.drawImage(cv, TW - o, y, TW, h);
}

// The earth from the side: the painted tile cut to the shape of the land, then its surface laid along the top. A gap between two pieces is a pit.
function drawGround() {
  const w = worldBuild(), x0 = (cam | 0) - 6, x1 = x0 + W + 12, segs = landSegs(x0, x1), flat = segs.length === 1 && segs[0][1] === G && segs[0][3] === G;
  const eh = EARTH, r = w.res;
  // each piece of the earth is slid up to the surface (and sheared along a slope), so its layers follow the land; no clipping needed
  for (let pass = 0; pass < (arn ? 1 : 2); pass++) for (const [a, ya, b, yb] of segs) {   // an arena lays its own floor over the earth
    X.save(); if (yb !== ya) X.transform(1, (yb - ya) / (b - a), 0, 1, 0, ya - a * (yb - ya) / (b - a)); else X.translate(0, ya);
    const o = flat || pass ? 0 : 0.35;   // slices overlap a hair, so no seam shows between them
    for (let x = a; x < b;) {
      const u = ((x % TW) + TW) % TW, l = Math.min(b - x, TW - u), e = Math.min(o, TW - u - l);
      if (pass) X.drawImage(w.edge, u * r, 0, l * r, 16 * r, x, -12, l, 16);
      else X.drawImage(w.earth, u * r, 0, (l + e) * r, eh * r, x, 0, l + e, eh);
      x += l;
    }
    X.restore();
  }
}

function drawBackdrop() {
  const w = worldBuild();
  X.drawImage(w.sky, 0, 0, w.sky.width, w.sky.height, 0, -WTOP + camY * 0.08, W, WTOP + H);
  wSlide(w.far, 0.1, w.lh, WTOP);
  const hide = arn && arn.q.hide || 0;
  drawArenaBack();
  if (!(hide & 1)) wSlide(w.mid, 0.3, w.lh, WTOP);
  if (!(hide & 4)) w.Q.live(n);
  if (!(hide & 2)) wSlide(w.near, 0.62, w.lh, WTOP);
}
