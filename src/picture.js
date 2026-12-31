// The picture: sharpness, light and shadow, sparks and blood, weather.

// Two typefaces on the canvas: Cinzel, cut like an inscription, for names, numbers and titles, and a plain one for whole sentences, because Cinzel has
// no small letters. SET.text is the text size from the settings. grow() draws a whole part of the display, boxes and all, larger from the point (x, y).
let grown = 0;
const TS = () => grown ? 1 : SET.text || 1;
function grow(x, y, fn) {
  const k = TS(); if (k === 1) { fn(); return; }
  X.save(); X.translate(x, y); X.scale(k, k); X.translate(-x, -y); grown++; try { fn(); } finally { grown--; X.restore(); }
}
function ungrown(fn) { const g = grown; if (!g) { fn(); return; } grown = 0; X.save(); X.setTransform(RS, 0, 0, RS, 0, 0); try { fn(); } finally { grown = g; X.restore(); } }   // something in the middle of it that has its own place on the screen
// A line that can be read on any ground.
function inkText(s, x, y, w) { X.save(); X.lineWidth = 2.6; X.lineJoin = "round"; X.strokeStyle = "#0a0406d8"; X.strokeText(s, x, y, w); X.restore(); X.fillText(s, x, y, w); }
const FONT = (n, bold) => (bold ? "bold " : "") + n * TS() + "px Cinzel,Georgia,serif";
const READ = (n, bold) => (bold ? "bold " : "") + n * TS() + "px 'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif";
let fontsIn = 0;   // the canvas draws with a typeface only once it is loaded, so the loading screen waits for it
try { if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("8px Cinzel"), document.fonts.load("bold 8px Cinzel")]).then(() => { fontsIn = 1; }, () => { fontsIn = 1; }); else fontsIn = 1; } catch (e) { fontsIn = 1; }

// ---------- sharpness ----------
// The canvas follows the size it is shown at: 2, 3 or 4 pixels per game unit. "Classic" keeps the old 960 x 540.
let picSlow = Math.max(0, (SET.slow || 0) - 1);   // steps taken down because the device could not keep up: first the sharpness, then light and weather
let picAvg = 0, picBad = 0, picFit = 0;
const picLite = () => SET.light === 0 || picSlow > picFit;
function fitPicture() {   // called once the canvas exists, and whenever its size changes
  const c = document.getElementById("c");
  if (!c) return;
  const px = (c.clientWidth || 960) * (window.devicePixelRatio || 1);
  const touch = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  const best = Math.max(2, Math.min(touch ? 3 : 4, Math.ceil(px / W - 0.2))), want = SET.sharp === 0 ? 2 : Math.max(2, best - picSlow);
  picFit = SET.sharp === 0 ? 0 : best - 2;
  if (want === RS && c.width === W * want) return;
  RS = SR = want;
  c.width = W * RS; c.height = H * RS;
  c.classList.toggle("sharp", RS > 2);
  X.imageSmoothingEnabled = RS > 2;
  for (const k in SC) delete SC[k];
  for (const k in SCRATCH) delete SCRATCH[k];
  WORLD.key = "";
}
// Called with the time each frame took. Two and a half slow seconds take the picture down one step; the next start tries one step up again.
function picWatch(ms) {
  if (ms > 900 || st !== "play" || paused || picSlow > picFit) { picBad = 0; return; }
  picAvg += (ms - picAvg) * 0.08;
  if (picAvg > 24) { if ((picBad += ms) > 2500) { picSlow++; picBad = 0; picAvg = 16; SET.slow = picSlow; sSet("infs", JSON.stringify(SET)); fitPicture(); } } else picBad = 0;
}

// ---------- light ----------
// Every fire, bolt and glowing thing near the screen is listed while the frame is drawn. The list shades the whole picture (darkness of the circle,
// lifted around each light), and tells each figure which of its edges to light and where its shadow falls.
const LIGHTS = [];
let nLights = 0;
const lite0 = { a: 0, side: 1, pal: "white" };
function light(x, y, r, pal, a) {   // world position
  if (nLights >= 48 || a <= 0 || x < cam - r || x > cam + W + r) return;
  const L = LIGHTS[nLights] || (LIGHTS[nLights] = {});
  L.x = x; L.y = y - lift(x); L.r = r; L.pal = pal; L.a = a; nLights++;
}
// The strongest light on a figure at (x, y) facing f.
function litBy(x, y, f) {
  let best = 0, L0 = null;
  y -= lift(x);
  for (let i = 0; i < nLights; i++) {
    const L = LIGHTS[i], d = Math.hypot(L.x - x, (L.y - y) * 0.8), k = L.a * (1 - d / (L.r * 1.5));
    if (k > best) { best = k; L0 = L; }
  }
  if (!L0 || picLite()) { lite0.a = 0; return lite0; }
  lite0.a = Math.min(1, best * 1.5); lite0.side = (L0.x >= x ? 1 : -1) * f; lite0.pal = L0.pal;
  return lite0;
}
const PK_LIGHT = { flame: "fire", mfire: "fire", fbolt: "fire", ice: "ice", ispike: "ice", awave: "ice", vbolt: "ice", vwave: "ice", vsmite: "ice", hbolt: "gold", coin: "gold", goldchunk: "gold", goldwave: "gold", goldspike: "gold", pcoin: "gold", blood: "blood", thornroot: "blood", argflat: "blood", thornarc: "blood", alfire: "ice", alcres: "blood", venom: "venom", cacid: "venom", npk: "soul", verse: "gold" };
function gatherLights() {
  for (const o of pj) { const pl = PK_LIGHT[o.pk || "flame"]; if (pl && !(o.dl > 16) && !o.harmless) light(o.x, o.col ? G - 30 : o.y, o.col ? 86 : 58, pl, o.col ? 0.95 : 0.72); }
  for (const e of en) if (e.bn > 0) light(e.x, e.y - e.h * 0.5, 54, "fire", 0.5 + 0.12 * Math.sin(tm / 3 + e.x));
  for (const pr of props) if (pr.kind === "brazier") light(pr.x, G - 24, 92, "fire", 0.78 + 0.08 * Math.sin(tm / 5 + pr.x));
  for (const f of fx) if (f.lt) light(f.x, f.y, f.lt * (f.l / f.m), f.pal || "gold", f.l / f.m);
  for (const d of dr) if (d.rel) light(d.x, G - 12, 60, "gold", 0.5);
  for (const q of lamps) { const [x, y] = lampAt(q); light(x, y + 8, 84, LAMP_PAL[ci], 0.62); }
  for (const h of hazards) { if (h.type === "brazier") light(h.x, G - 46, 96, h.t % BRZ_T > BRZ_T - 46 ? "fire" : "soul", 0.8); else if (h.type === "pyre") light(h.x, G - 14, 110, "fire", Math.min(1, h.life / 40)); else if (h.type === "vents") light(h.x, G - 8, 50, "fire", 0.5); }
  goalLights();
  if (gate) light(LW - 24, G - 34, 110, "fire", 0.7 + 0.12 * Math.sin(tm / 9));
  if (st !== "title" && !p.hidden) light(p.x, p.y - 26, 78, "white", 0.34);   // Dante is never lost in the dark
}

const mixHex = (a, b, t) => { const h = i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0"); return "#" + h(1) + h(3) + h(5); };
let LBUF = null, lampKey = "";
function drawLight() {
  if (picLite()) return;
  if (!LBUF) { const cv = document.createElement("canvas"); cv.width = W / 2; cv.height = H / 2; LBUF = cv.getContext("2d"); LBUF.cv = cv; }
  const g = LBUF, amb = wAmb || (WORLD.Q ? WORLD.Q.amb : "#8996aa");
  g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = mixHex(amb, "#ffffff", 0.3); g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < nLights; i++) { const L = LIGHTS[i], r = L.r * 1.25; g.globalAlpha = Math.min(1, L.a * 0.8); g.drawImage(softLight(L.pal), L.x - (cam | 0) - r, L.y + camY - r, r * 2, r * 2); }
  X.save();
  X.globalCompositeOperation = "multiply"; X.imageSmoothingEnabled = true; X.drawImage(g.cv, 0, 0, W, H);
  X.restore();
  for (let i = 0; i < nLights; i++) { const L = LIGHTS[i]; if (L.pal !== "white") glow(L.x - (cam | 0), L.y + camY, L.r * 0.8, LIGHT_C[L.pal], L.a * 0.2); }
}
const softLight = pal => wCache("L" + pal, 64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32), k = LIGHT_C[pal]; q.addColorStop(0, k); q.addColorStop(0.5, k + "88"); q.addColorStop(1, k + "00"); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, 3);

// ---------- shadows ----------
function shadowAt(x, y, w, a) {   // on the ground (or the ledge) under something whose feet are at y
  const g = landUnder(x, y), h = g - y;
  if (h > 150 || g > G) return;   // nothing under it: a pit
  const L = litBy(x, y - 20, 1), k = Math.max(0.15, 1 - h / 150), dx = -L.side * L.a * 9, ww = w * (1 + L.a * 0.35) * (0.7 + 0.3 * k);
  const cv = wCache("shade", 64, 16, c => { c.scale(1, 0.25); const q = c.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, "#000000ee"); q.addColorStop(0.55, "#00000099"); q.addColorStop(1, "#00000000"); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
  X.globalAlpha = a * k; X.drawImage(cv, x + dx - ww, g - lift(x) - 2.6, ww * 2, 6.4);
}
function drawShadows() {
  X.save();
  for (const pr of props) if (Math.abs(pr.x - cam - W / 2) < W / 2 + 40) shadowAt(pr.x, G, 13, 0.55);
  for (const e of en) { if (e.hid || e.dead || Math.abs(e.x - cam - W / 2) > W / 2 + 60) continue; shadowAt(e.x, e.y, (e.w || 16) * 0.85, e.ghost ? 0.25 : 0.6); }
  if (!p.hidden) shadowAt(p.x, p.y, 13, 0.7);
  X.restore();
}

// ---------- sparks, splinters, blood, ash ----------
// burst() and every effect in the game only name a colour; what flies is worked out from it. g: gravity, d: drag, b: bounce.
const FXK = {
  blood: { g: 0.2, d: 0.995, b: 0 }, goo: { g: 0.2, d: 0.995, b: 0 }, ember: { g: -0.022, d: 0.965, b: 0 }, spark: { g: 0.15, d: 0.985, b: 0.45 },
  dust: { g: -0.008, d: 0.92, b: 0 }, chip: { g: 0.2, d: 0.99, b: 0.42 }, ice: { g: 0.18, d: 0.99, b: 0.36 }, wisp: { g: -0.03, d: 0.955, b: 0 }, ash: { g: 0.012, d: 0.96, b: 0 }, leaf: { g: 0.03, d: 0.95, b: 0 },
};
const fxKinds = {};
function fxKind(c) {
  let k = fxKinds[c];
  if (k) return k;
  let s = String(c); if (s.length === 4) s = "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  const r = parseInt(s.substr(1, 2), 16) / 255, g = parseInt(s.substr(3, 2), 16) / 255, b = parseInt(s.substr(5, 2), 16) / 255;
  if (!(r + g + b >= 0)) return fxKinds[c] = "spark";
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo, sat = d ? d / (1 - Math.abs(2 * l - 1) || 1) : 0;
  let h = d ? (hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0; if (h < 0) h += 360;
  k = sat < 0.26 || d < 0.1 ? (l > 0.52 ? "chip" : "dust")
    : h < 14 || h >= 338 ? (l > 0.56 && sat > 0.8 ? "ember" : "blood")
    : h < 38 ? (l < 0.36 ? "dust" : "ember")
    : h < 62 ? (l < 0.36 ? "dust" : "spark")
    : h < 165 ? "goo"
    : h < 236 ? "ice" : "wisp";
  return fxKinds[c] = k;
}
function burst(x, y, k, c, kind) {
  const q = kind || fxKind(c), up = q === "dust" ? 1.1 : q === "wisp" ? 1.8 : 3.2, wide = q === "dust" ? 2.4 : 3.2;
  for (let i = 0; i < k; i++) { const l = 24 + R() * 16; fx.push({ x: q === "dust" ? x + (R() - 0.5) * 10 : x, y, vx: (R() - 0.5) * wide, vy: -R() * up, l, m: l, c, k: q, s: 0.7 + R() * 0.7, a: R() * 7 }); }
  if (fx.length > 420) fx.splice(0, fx.length - 420);
}
// A flash of light with nothing in it: explosions, parries, spells.
function flashLight(x, y, r, pal, l = 14) { fx.push({ x, y, vx: 0, vy: 0, l, m: l, c: "#fff", k: "none", lt: r, pal }); }
function stepFx() {
  for (const f of fx) {
    f.l--;
    if (f.t) { f.x += f.vx; f.y += f.vy; continue; }
    if (!f.k) { f.k = fxKind(f.c); f.m = f.l + 1; f.s = 0.7 + R() * 0.7; f.a = R() * 7; }
    const q = FXK[f.k];
    if (!q) continue;
    f.vx *= q.d; f.vy = f.vy * q.d + q.g; f.x += f.vx; f.y += f.vy; f.a += f.vx * 0.16;
    if (f.k === "wisp" || f.k === "ash" || f.k === "leaf") f.x += Math.sin(f.l * 0.22 + f.a) * 0.35 + gust * 0.6;
    else if (f.k === "ember") f.x += Math.sin(f.l * 0.4 + f.a) * 0.18 + gust * 0.5;
    if (f.vy > 0 && f.y >= G && !pitAt(f.x)) {
      if (f.k === "blood" || f.k === "goo") { if (decals.length < 90 && R() < 0.4) decals.push({ x: f.x, w: 2 + (R() * 5 | 0), c: f.k === "blood" ? "#5a0d0d" : f.c, k: "stain" }); f.l = 0; }
      else if (q.b) { f.y = G; f.vy = f.vy > 0.8 ? -f.vy * q.b : 0; f.vx *= 0.6; f.a *= 0.9; }
    }
  }
  fx = fx.filter(f => f.l > 0);
}
function drawFx() {
  X.save();
  for (const f of fx) {
    if (f.t || f.k === "none") continue;
    if (f.x < cam - 12 || f.x > cam + W + 12) continue;
    const u = f.m ? f.l / f.m : 1, s = f.s || 1, up = lift(f.x);
    f.y -= up;
    if (f.k === "blood" || f.k === "goo") {
      X.globalAlpha = 1; X.strokeStyle = f.k === "blood" ? (s > 1.05 ? "#c8202a" : f.c === "#a11" || f.c === "#c22" ? "#8e0f18" : f.c) : f.c; X.lineCap = "round"; X.lineWidth = 1.7 * s;
      X.beginPath(); X.moveTo(f.x, f.y); X.lineTo(f.x - f.vx * 1.7, f.y - f.vy * 1.7); X.stroke();
      if (s > 1) { X.fillStyle = f.k === "blood" ? "#ff6a62" : "#ffffffaa"; X.fillRect(f.x - 0.4, f.y - 0.7, 0.8, 0.8); }
    } else if (f.k === "spark") {
      X.globalAlpha = Math.min(1, u * 2); X.lineCap = "round"; X.strokeStyle = f.c; X.lineWidth = 1.5 * s; X.beginPath(); X.moveTo(f.x, f.y); X.lineTo(f.x - f.vx * 2.6, f.y - f.vy * 2.6); X.stroke();
      X.strokeStyle = "#fffbe6"; X.lineWidth = 0.7 * s; X.beginPath(); X.moveTo(f.x, f.y); X.lineTo(f.x - f.vx, f.y - f.vy); X.stroke();
    } else if (f.k === "ember") {
      const r = 1.3 * s * (0.4 + u * 0.6); glow(f.x, f.y, r * 4.5, "#ff8a3a", u * 0.7);
      X.globalAlpha = Math.min(1, u * 1.8); X.fillStyle = u > 0.6 ? "#fff0b8" : u > 0.3 ? "#ffa040" : "#c8401c"; X.beginPath(); X.arc(f.x, f.y, r, 0, 7); X.fill();
    } else if (f.k === "dust") {
      const r = (2.6 + (1 - u) * 5) * s; X.globalAlpha = u * 0.5; X.drawImage(puff(f.c), f.x - r, f.y - r, r * 2, r * 2);
    } else if (f.k === "chip" || f.k === "ice") {
      X.globalAlpha = Math.min(1, u * 3); const r = 1.9 * s, ca = Math.cos(f.a) * r, sa2 = Math.sin(f.a) * r;
      X.fillStyle = f.c; X.beginPath(); if (f.k === "ice") { X.moveTo(f.x + ca * 1.5, f.y + sa2 * 1.5); X.lineTo(f.x - sa2 * 0.5, f.y + ca * 0.5); X.lineTo(f.x - ca * 1.3, f.y - sa2 * 1.3); X.lineTo(f.x + sa2 * 0.5, f.y - ca * 0.5); } else { X.moveTo(f.x + ca, f.y + sa2); X.lineTo(f.x - sa2 * 0.8, f.y + ca * 0.8); X.lineTo(f.x - ca * 0.7, f.y - sa2 * 0.9); }
      X.fill(); if (f.k === "ice") { X.strokeStyle = "#ffffff"; X.lineWidth = 0.5; X.beginPath(); X.moveTo(f.x + ca * 1.4, f.y + sa2 * 1.4); X.lineTo(f.x - ca, f.y - sa2); X.stroke(); }
    } else if (f.k === "wisp") {
      const r = (1.4 + (1 - u) * 1.5) * s; glow(f.x, f.y, r * 3.4, f.c.length === 7 ? f.c : "#c0a0ff", u * 0.65); X.globalAlpha = u; X.fillStyle = "#ffffff"; X.beginPath(); X.arc(f.x, f.y, r * 0.45, 0, 7); X.fill();
    } else { // ash, leaf
      X.globalAlpha = Math.min(1, u * 1.6) * 0.8; X.fillStyle = f.c; X.save(); X.translate(f.x, f.y); X.rotate(Math.sin(f.l * 0.13 + f.a) * 1.3); X.fillRect(-1.6 * s, -0.5 * s, 3.2 * s, s); X.restore();
    }
    f.y += up;
  }
  X.restore();
  X.textAlign = "center"; X.font = FONT(7.5); X.lineWidth = 1.6; X.strokeStyle = "#0a0406cc"; X.lineJoin = "round";
  for (const f of fx) if (f.t) { const y = f.y - lift(f.x); X.globalAlpha = Math.min(1, f.l / 8); X.strokeText(f.t, f.x, y); X.fillStyle = f.c; X.fillText(f.t, f.x, y); }
  X.globalAlpha = 1;
}
const puff = c => wCache("p" + c, 32, 32, g => { const k = c.length === 4 ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c, q = g.createRadialGradient(16, 16, 1, 16, 16, 16); q.addColorStop(0, k + "ee"); q.addColorStop(0.5, k + "88"); q.addColorStop(1, k + "00"); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }, 1);

// Stains, scorches, cracks and frost stay on the ground for the rest of the trial.
function mark(x, k, w) { if (pitAt(x)) return; if (decals.length > 110) decals.splice(0, 20); decals.push({ x, w, k, c: "#000", a: (R() * 1000) | 0 }); }
function drawDecals() {
  for (const d of decals) {
    if (d.x < cam - 40 || d.x > cam + W + 40) continue;
    const y = G - lift(d.x);
    if (d.k === "scorch") { X.globalAlpha = 0.72; X.fillStyle = "#0a0505"; X.beginPath(); X.ellipse(d.x, y + 1, d.w, 2.2, 0, 0, 7); X.fill(); X.globalAlpha = 0.5; X.fillStyle = "#e0662a"; for (let i = 0; i < 3; i++) if (((tm / 40 + d.a + i * 3) | 0) % 5 < 2) X.fillRect(d.x - d.w * 0.6 + ((d.a >> i) % 10) / 10 * d.w * 1.2, y + 0.6, 1.4, 0.8); X.globalAlpha = 1; }
    else if (d.k === "crack") { const r = wRng(d.a); X.strokeStyle = "#0a0606"; X.lineWidth = 1; for (let i = 0; i < 5; i++) { let x = d.x, yy = y + 0.5; X.beginPath(); X.moveTo(x, yy); const dir = i / 4 * 2 - 1; for (let s = 0; s < 4; s++) { x += dir * d.w * 0.26 + (r() - 0.5) * 4; yy += 1 + r() * 4 * (1 - Math.abs(dir) * 0.7); X.lineTo(x, yy); } X.stroke(); } }
    else if (d.k === "frost") { X.globalAlpha = 0.6; X.fillStyle = "#d8f4ff"; X.beginPath(); X.ellipse(d.x, y + 0.6, d.w, 1.6, 0, 0, 7); X.fill(); X.globalAlpha = 1; }
    else { X.globalAlpha = 0.85; X.fillStyle = d.c; X.beginPath(); X.ellipse(d.x, y + 1.2, d.w * 0.6, 1.1, 0, 0, 7); X.fill(); X.globalAlpha = 1; }
  }
}

// ---------- weather ----------
// Worked out from the clock alone, so it costs a few dozen small stamps and no memory. gust: the wind right now, -1 to 1 (Lust's pushes Dante, too).
let gust = 0, flashSky = 0;
const wx = (i, k, v, span = W + 60) => (((i * k + v) % span) + span) % span - 30;
const fogCv = col => wCache("fog" + col, 480, 80, c => { const r = wRng(3); for (let i = 0; i < 46; i++) { const x = r() * 480, y = 26 + r() * 34, s = 26 + r() * 46; for (const o of [-480, 0, 480]) { const q = c.createRadialGradient(0, 0, 0, 0, 0, s); q.addColorStop(0, col + "40"); q.addColorStop(1, col + "00"); c.save(); c.translate(x + o, y); c.scale(1, 0.42); c.fillStyle = q; c.fillRect(-s, -s, s * 2, s * 2); c.restore(); } } }, 1);
function drawFog(col, y, h, v, a, f) { const cv = fogCv(col), o = (((tm * v + cam * f) % 480) + 480) % 480; X.globalAlpha = a; X.drawImage(cv, -o, y + camY * f, 480, h); X.drawImage(cv, 480 - o, y + camY * f, 480, h); X.globalAlpha = 1; }
function streaks(n, len, vx, vy, col, a, w, seed, f) {
  X.globalAlpha = a; X.strokeStyle = col; X.lineWidth = w; X.beginPath(); const m = Math.hypot(vx, vy) || 1, dx = vx / m * len, dy = vy / m * len;
  for (let i = 0; i < n; i++) { const x = wx(i + seed, 83.7, tm * vx - cam * f), y = wx(i + seed, 47.3, tm * vy, H + 60); X.moveTo(x, y); X.lineTo(x - dx, y - dy); }
  X.stroke(); X.globalAlpha = 1;
}
function drawWeather(front) {
  if (picLite() && front || wWeather === -1) return;   // -1: no weather at all
  const c = wWeather == null ? ci : wWeather, lite = picLite() ? 0.4 : 1;
  X.save();
  if (c === 0) {
    if (!front) { drawFog("#b4c4c8", 146, 70, 0.16, 0.6, 0.3); drawFog("#a4b6bc", 166, 62, -0.1, 0.7, 0.5); }
    else { drawFog("#c4d2d4", 186, 58, 0.34, 0.5, 1.15); streaks(6, 1, 0.3, 0.1, "#ffffff", 0.5, 1.2, 9, 1.2); }
  } else if (c === 1) {
    const g = 1 + Math.abs(gust) * 2.2, d = gust < 0 ? -1 : 1;
    if (!front) { streaks(26 * lite, 26 * g, 5 * g * d, 0.6, "#f0b0d0", 0.26 + Math.abs(gust) * 0.25, 0.8, 0, 0.5); }
    else {
      streaks(9, 60 * g, 9 * g * d, 1, "#ffe0f0", 0.2 + Math.abs(gust) * 0.4, 1.1, 40, 1.2);
      for (let i = 0; i < 12; i++) { const x = wx(i, 71, tm * (2.4 + i % 3) * g * d - cam * 1.1), y = wx(i, 37, tm * 0.5 + Math.sin(tm / 30 + i) * 16, H); X.save(); X.translate(x, y); X.rotate(tm / 14 + i); X.globalAlpha = 0.75; X.fillStyle = i % 3 ? "#d4488a" : "#ffc0dc"; X.beginPath(); X.ellipse(0, 0, 2.6, 1.1, 0, 0, 7); X.fill(); X.restore(); }
      if (Math.abs(gust) > 0.3) drawFog("#e0a0c0", 176, 60, -7 * d, Math.abs(gust) * 0.5, 1.2);
    }
  } else if (c === 2) {
    if (!front) { streaks(64 * lite, 11, 1.2, 9, "#c9cc8c", 0.34, 0.8, 0, 0.4); }
    else {
      streaks(22, 17, 1.8, 13, "#e8ebb0", 0.42, 1.2, 60, 1.1);
      X.strokeStyle = "#e0e3a0"; X.lineWidth = 0.7; for (let i = 0; i < 16; i++) { const t = (tm / 16 + i * 0.31) % 1, x = wx(i, 97 + ((tm / 16 + i * 0.31) | 0) * 13, -cam); X.globalAlpha = (1 - t) * 0.8; X.beginPath(); X.ellipse(x, G + 1 + camY, 1 + t * 5, 0.5 + t, 0, Math.PI, 0); X.stroke(); }
      X.fillStyle = "#ffffff"; X.globalAlpha = 0.75; for (let i = 0; i < 7; i++) { const t = (tm / 26 + i * 0.43) % 1, x = wx(i, 131 + ((tm / 26 + i * 0.43) | 0) * 29, -cam) + t * 9; X.beginPath(); X.arc(x, G - Math.abs(Math.sin(t * 6.3)) * 12 * (1 - t) + camY, 1.2, 0, 7); X.fill(); }
      drawFog("#9a9c5c", 196, 40, 0.2, 0.4, 1.1);
    }
  } else if (c === 3) {
    if (!front) { for (let i = 0; i < 3; i++) { const x = wx(i, 210, -cam * 0.12, W + 160) - 40; X.globalAlpha = 0.09 + 0.03 * Math.sin(tm / 60 + i); X.fillStyle = "#ffe9a0"; X.beginPath(); X.moveTo(x, 0); X.lineTo(x + 34, 0); X.lineTo(x + 118, G + camY); X.lineTo(x + 44, G + camY); X.fill(); } }
    X.fillStyle = "#ffe9a8"; for (let i = 0; i < (front ? 10 : 30 * lite); i++) { X.globalAlpha = 0.35 + 0.35 * Math.sin(tm / 17 + i * 1.7); const s = front ? 1.9 : 0.9; X.fillRect(wx(i, 67, tm * 0.12 * (1 + i % 3) - cam * (front ? 1.2 : 0.4)), wx(i, 41, Math.sin(tm / 70 + i) * 14 + tm * 0.1, H), s, s); }
    if (front) for (let i = 0; i < 3; i++) { const y = wx(i, 90, tm * 2.3, 700); if (y > H) continue; const x = wx(i, 173 + ((tm / 304) | 0) * 57, -cam), w = Math.abs(Math.cos(tm / 5 + i)) * 2.6 + 0.4; X.globalAlpha = 0.95; X.fillStyle = "#8a5c14"; X.beginPath(); X.ellipse(x, y, w + 0.6, 3.2, 0, 0, 7); X.fill(); X.fillStyle = "#ffd860"; X.beginPath(); X.ellipse(x, y, w, 2.6, 0, 0, 7); X.fill(); }
  } else if (c === 4) {
    if (!front) drawFog("#a8402c", 152, 70, 0.14, 0.7, 0.3); else drawFog("#7a2a20", 192, 50, -0.3, 0.55, 1.15);
    for (let i = 0; i < (front ? 7 : 22 * lite); i++) { const s = front ? 1.7 : 1, y = H - wx(i, 53, tm * (0.5 + (i % 4) * 0.12), H + 60), x = wx(i, 97, Math.sin(tm / 40 + i) * 14 + tm * 0.3 - cam * (front ? 1.2 : 0.4)); X.globalAlpha = 0.5 + 0.4 * Math.sin(tm / 9 + i); X.fillStyle = i % 3 ? "#ff7a3a" : "#ffd08a"; X.fillRect(x, y, s, s); }
  } else if (c === 5) {
    if (front) drawFog("#8a5a94", 190, 52, 0.22, 0.45, 1.15);
    for (let i = 0; i < (front ? 9 : 26 * lite); i++) { const s = front ? 1.8 : 1.1, x = wx(i, 89, Math.sin(tm / 50 + i) * 18 - cam * (front ? 1.2 : 0.4)), y = wx(i, 43, tm * 0.35 * (1 + (i % 3) * 0.3), H + 40); X.save(); X.translate(x, y); X.rotate(Math.sin(tm / 26 + i * 2) * 1.2); X.globalAlpha = front ? 0.5 : 0.4; X.fillStyle = i % 4 ? "#c8b4d8" : "#6a5480"; X.fillRect(-1.6 * s, -0.5 * s, 3.2 * s, s); X.restore(); }
    for (let i = 0; i < 12; i++) { X.globalAlpha = 0.6; X.fillStyle = "#ff9a5a"; X.fillRect(wx(i, 113, Math.sin(tm / 30 + i) * 10 - cam * 0.4), G - wx(i, 31, tm * 0.8, 170), 1.2, 1.2); }
  } else if (c === 6) { // "flakes of fire, falling slowly, like snow in the mountains without a wind"
    for (let i = 0; i < (front ? 9 : 26 * lite); i++) { const s = front ? 2.2 : 1.1, x = wx(i, 101, Math.sin(tm / 44 + i * 1.3) * 16 - cam * (front ? 1.25 : 0.45)), y = wx(i, 59, tm * (front ? 0.9 : 0.5) * (1 + (i % 3) * 0.2), G + camY + 24); glow(x, y, 5 * s, "#ff7a2a", 0.75); X.globalAlpha = 0.95; X.fillStyle = "#ffe0a0"; X.beginPath(); X.ellipse(x, y, s, s * 0.6, Math.sin(tm / 20 + i), 0, 7); X.fill(); }
    if (front) drawFog("#d0703a", 194, 46, 0.4, 0.35, 1.15);
  } else if (c === 7) {
    for (let i = 0; i < (front ? 3 : 7); i++) { const t = (tm / (front ? 420 : 330) + i * 0.37) % 1, x = wx(i, 157, Math.sin(t * 5 + i) * 14 - cam * (front ? 1.2 : 0.4), W + 160) - 40, r = (front ? 34 : 22) + t * 46; X.globalAlpha = Math.sin(t * Math.PI) * (front ? 0.2 : 0.34); X.drawImage(puff("#5fc8b0"), x - r, G + camY - 10 - t * 170 - r, r * 2, r * 2); }
    if (front) drawFog("#3f8a7c", 192, 50, -0.26, 0.5, 1.15);
    X.fillStyle = "#b8fff0"; for (let i = 0; i < 14; i++) { X.globalAlpha = 0.3 + 0.3 * Math.sin(tm / 21 + i * 2); X.fillRect(wx(i, 79, Math.sin(tm / 60 + i) * 20 - cam * 0.6), H - wx(i, 37, tm * 0.25, H + 40), 1.1, 1.1); }
  } else {
    const g = 1 + gust * 1.8;
    if (!front) { streaks(54 * lite, 5 * g, 3.4 * g, 1.9, "#e4f6ff", 0.55, 1, 0, 0.4); }
    else {
      streaks(18, 12 * g, 6.5 * g, 2.8, "#ffffff", 0.62, 1.5, 70, 1.1);
      for (let i = 0; i < 7; i++) { const x = wx(i, 131, tm * 5 * g - cam * 1.3), y = wx(i, 61, tm * 1.6 + Math.sin(tm / 20 + i) * 9, H + 40); X.globalAlpha = 0.34; X.drawImage(puff("#ffffff"), x - 6, y - 6, 12, 12); }
      drawFog("#e8f8ff", 196, 38, -3 * g, 0.38 + gust * 0.25, 1.1);
    }
  }
  X.restore();
}
// The wind of the circle, and the lightning over Lust.
let wAmb = null, wWeather = null;   // an arena may change the light and the weather while the fight goes on
function stepWeather() {
  const c = wWeather == null ? ci : wWeather;
  const want = c === 1 ? windForce / 0.45 : c === 8 ? Math.max(0, Math.sin(simT / 150)) : 0.12 * Math.sin(simT / 90);
  gust += (want - gust) * 0.06;
  if (flashSky > 0) flashSky--;
  else if (c === 1 && !boss && simT % 700 === 420) { flashSky = 16; if (st === "play") SFX.cast("thunder"); }
}
function drawSkyFlash() { if (flashSky > 0 && !SET.flashRed) { X.globalAlpha = (flashSky > 11 || (flashSky < 8 && flashSky > 4)) ? 0.32 : 0.06; X.fillStyle = "#ffe6f6"; X.fillRect(0, 0, W, G + camY); X.globalAlpha = 1; } }
