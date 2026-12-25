// How Homer, Virgil, Cleopatra, Midas and Filippo Argenti leave the stage. (The other guardians carry their endings in their own files.)
// Homer comes apart into the first line of the Iliad. Virgil becomes a light and goes with Dante. The gale takes Cleopatra back. Midas turns to gold.
// Argenti, who has three fights, sinks (trial 45), is dragged under by the hands in the mud (50), and is overgrown by his own thorns (70).
let exits = [];
const EXIT_T = { hom: 330, vir: 260, cle: 300, mid: 1500, arg1: 270, arg2: 300, arg3: 1500 };
const VERSE = "ΜΗΝΙΝ ΑΕΙΔΕ ΘΕΑ ΠΗΛΗΙΑΔΕΩ ΑΧΙΛΗΟΣ", VERSE_X = [];   // where each letter stands in the line
{ let x = 0; for (const c of VERSE) { const w = c === "Μ" ? 10.4 : c === "Ι" ? 5 : c === " " ? 5.4 : "ΗΝΠΩΘΟ".includes(c) ? 9 : 7.8; VERSE_X.push(x + w / 2); x += w; } VERSE_X.w = x; }
{ // poses that only these scenes need: down on the knees, head up; the bow; the arms to the sky
  const hu = HM_P.hurt[1], vi = VR_P.idle[0], cu = CL_P.hurt[1], au = AP.hurt[1];
  HM_P.kneel = [{ ...hu, cr: 4, lean: -2 }, { ...hu, cr: 9, lean: 1, hd: 3, t: 0.3, gx: 11 }, { ...hu, cr: 13, lean: 2, hd: 3, ns: 1, gx: 9, gy: 14, oh: [-3, 18] }, { ...hu, cr: 13, lean: 0, hd: -2.5, ns: 1, gx: 13, gy: 5, oh: [-9, 6] }];
  VR_P.bow = [{ ...vi, lean: 0, cr: 0 }, { ...vi, lean: 3, cr: 2, bk: [-13, 5, -0.1, 1, 0] }, { ...vi, lean: 6, cr: 5, bk: [-10, 7, 0, 1, 0] }];
  CL_P.fall = [{ ...cu, cr: 3 }, { ...cu, cr: 8, lean: -1 }, { ...cu, cr: 12, lean: 3, wa: [1.3, 1.7], oa: [0.9, 1.5] }, { ...cu, cr: 14, lean: 7, wa: [1.6, 1.9], oa: [1.5, 1.8] }];
  AP.kneel = [{ ...au, cr: 4 }, { ...au, cr: 8, lean: 0 }, { ...au, cr: 11, lean: 3 }];
  AP.sink = [{ ...AP.cast[1], gl: 0, lean: 0, cr: 3 }, { ...AP.cast[1], gl: 0, lean: 1.4, cr: 4 }];
}
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

function guardianExit(e) {   // from kill()
  const k = e.hom ? "hom" : e.vir ? "vir" : e.cle ? "cle" : e.mid ? "mid" : e.arg ? "arg" + e.arg : "";
  if (!k) return;
  if (p.grab && p.grab.e === e) p.grab = null;
  if (!arenaFoes().length) pj = pj.filter(o => o.env);   // nothing he threw still flies
  const z = { k, v: e.mid || 1, x: Math.max(26, Math.min(LW - 26, e.x)), y0: Math.min(0, e.y - G), f: e.f, t: 0, parts: [], seed: (e.x * 7 | 0) + 3 };
  z.cx = Math.max(cam + 128, Math.min(cam + W - 128, z.x));
  if (k === "arg3") z.twigs = thornTree(z);
  exits.push(z);
  hitstop = Math.max(hitstop, 8); sh = Math.max(sh, 6); zoomIn(z.x, G - 44, 1.16, 70); SFX.roar();
}
// His own blade takes root in him: branches grown from the back, each with its time to appear.
function thornTree(z) {
  const r = wRng(z.seed), out = [];
  const grow = (x, y, a, l, w, d, t) => {
    const x2 = x + Math.cos(a) * l, y2 = Math.min(-1, y + Math.sin(a) * l), T = 16 + l * 0.7; out.push([x, y, x2, y2, w, t, T, r() < 0.5 ? 1 : -1]);
    if (d > 0) for (let i = 0; i < (d > 2 ? 3 : 2); i++) grow(x2, y2, a + (r() - 0.5) * 1.6, l * (0.62 + r() * 0.3), w * 0.52, d - 1, t + T * 0.8);
  };
  const b = -z.f * 7;
  for (const [x, y, a, l, w] of [[b, -16, -1.75, 32, 8], [b, -22, -1.25, 28, 6], [b, -14, -2.5, 25, 5], [b, -12, -0.6, 26, 5], [b, -6, z.f > 0 ? -2.95 : -0.2, 19, 4]]) grow(x, y, a, l, w, 3, 44 + r() * 14);
  return out;
}

function stepExits() {
  for (const z of exits) {
    const t = ++z.t, y = G + z.y0;
    if (z.y0 < 0) z.y0 = Math.min(0, z.y0 + 4 + t * 0.3);   // whoever was in the air comes down first
    if (z.k === "hom") {
      if (t === 42) SFX.smash("bonepile");
      if (t >= 80 && t < 80 + VERSE.length * 4 && t % 4 === 0) { const i = (t - 80) / 4; if (VERSE[i] !== " ") { SFX.verse(i); burst(z.x + (R() - 0.5) * 20, G - 2 - i * 1.1, 1, "#ffe9a8", "wisp"); } }
      if (t === 250) SFX.turn("chime");
    } else if (z.k === "vir") {
      if (t === 60) for (let i = 0; i < 11; i++) z.parts.push({ x: z.x - z.f * 12 + (R() - 0.5) * 16, y: G - 46 - R() * 14, vx: (R() - 0.5) * 2.2, vy: -1.6 - R() * 1.4, l: 190, pg: 1, a: R() * 7 });
      if (t === 74) SFX.turn("chime");
      if (t > 134 && t < 204) { const [a, b] = wispAt(z); if (t % 2) burst(a, b, 1, "#bfe0ff", "wisp"); }
      if (t === 204) { SFX.fuse(); burst(p.x, p.y - 24, 24, "#d8ecff", "wisp"); flashLight(p.x, p.y - 26, 130, "ice", 40); sh = Math.max(sh, 4); }
    } else if (z.k === "cle") {
      if (t === 62) { SFX.hiss(); burst(z.x + z.f * 8, G - 26, 8, "#a11"); }
      if (t === 92) { SFX.turn("gale"); z.crown = { x: z.x + z.f * 4, y: G - 40, vx: z.f * 0.7, vy: -1.5 }; }
      if (t > 88 && t < 214) { gust = z.f > 0 ? 1 : -1; if (t % 2) { const u = ramp(t, 90, 224), a = R() * 7; fx.push({ x: z.x + Math.cos(a) * 34, y: G - u * 150 - R() * 40, vx: -Math.sin(a) * 3, vy: -2.4 - R() * 2, l: 34, m: 34, c: R() < 0.5 ? "#e86a9a" : "#8e2540", k: "leaf", s: 1 + R(), a }); } }
      const q = z.crown; if (q && !q.rest) { q.vy += 0.22; q.x += q.vx; q.y += q.vy; if (q.y > G - 2) { q.y = G - 2; q.vy *= -0.45; q.vx *= 0.6; SFX.coin(); if (Math.abs(q.vy) < 0.6) q.rest = 1; } }
    } else if (z.k === "mid") {
      if (t > 30 && t < 122) { if (t % 3 === 0) { const h = ramp(t, 30, 120) * 74; burst(z.x + (R() - 0.5) * 24, G - h, 1, "#ffe07a", "spark"); } if (t % 9 === 0) SFX.gild(ramp(t, 30, 120)); }
      if (t === 146) SFX.smash("ice");
      if (t === 172) {
        SFX.shatter(); SFX.turn("fall"); sh = Math.max(sh, 11); hitstop = Math.max(hitstop, 5); flashLight(z.x, G - 40, 150, "gold", 30);
        const s = mkMid(z.v, "slam", 1), K = z.v === 2 ? 1.22 : 1.18;
        z.bits = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) z.bits.push({ a: i / 5, b: j / 7, x: 0, y: 0, vx: (i - 2) * 0.6 + (R() - 0.5) * 2, vy: -0.4 - R() * 2 - (6 - j) * 0.2, r: 0, vr: (R() - 0.5) * 0.34, fl: -(s.by - 62 + (j + 0.5) / 7 * s.h) * K - 3 });
        for (let i = 0; i < 46; i++) z.parts.push({ x: z.x + (R() - 0.5) * 26, y: G - 10 - R() * 66, vx: (R() - 0.5) * 5.4, vy: -1.5 - R() * 4, l: 1400, coin: 1, a: R() * 7 });
      }
      if (t > 172 && t < 230 && t % 6 === 0) SFX.coin();
      if (z.bits) for (const q of z.bits) { q.vy += 0.24; q.x += q.vx; q.y += q.vy; q.r += q.vr; if (q.y > q.fl) { q.y = q.fl; q.vy *= -0.3; q.vx *= 0.55; q.vr *= 0.5; } }
    } else if (z.k === "arg3") {
      if (t > 44 && t < 170 && t % 14 === 0) SFX.creak();
      if (t > 150 && t % 26 === 0 && t < 900) { const w = z.twigs[(t * 7) % z.twigs.length]; fx.push({ x: z.x + w[2], y: G + w[3], vx: 0, vy: 0.3, l: 70, c: "#b01424" }); }
    } else {   // into the Styx
      if (t === 24 || t === 70) SFX.gulp();
      if (z.k === "arg2" && t === 40) SFX.turn("groan");
      if (t > 40 && t < 210 && t % 5 === 0) z.parts.push({ x: z.x + (R() - 0.5) * 50, y: G - 1, vx: 0, vy: -0.18, l: 30, bub: 1.4 + R() * 2 });
      if (t === 176) { SFX.gulp(); burst(z.x, G - 4, 12, "#7a2c1c", "goo"); }
    }
    for (const q of z.parts) {
      q.l--; q.x += q.vx; q.y += q.vy;
      if (q.pg) { q.vx = q.vx * 0.97 + Math.sin(t / 11 + q.a) * 0.06; q.vy = Math.min(0.7, q.vy + 0.05); if (q.y > G - 1) { q.y = G - 1; q.vx = q.vy = 0; } }
      else if (q.coin) { q.vy += 0.22; if (q.y > G - 1) { q.y = G - 1; q.vy *= -0.42; q.vx *= 0.7; if (Math.abs(q.vy) < 0.5) q.vy = 0; } }
    }
    z.parts = z.parts.filter(q => q.l > 0);
  }
  if (exits.length) exits = exits.filter(z => z.t < EXIT_T[z.k]);
}
// Virgil's light: out of the robe, up, twice around Dante and into him.
function wispAt(z) {
  const u = easeS(ramp(z.t, 134, 204)), r = 34 * Math.sin(u * Math.PI) + 6 * (1 - u), a = u * 15;
  return [z.x + (p.x - z.x) * u + Math.cos(a) * r, G - 34 + (p.y - 24 - G + 34) * u - Math.sin(u * Math.PI) * 34 + Math.sin(a) * r * 0.5];
}

// A figure, or a recoloured copy of it, between two heights (0 = the top of the picture, 1 = its lower edge).
function exitPic(s, x, y, f, k, cv, a = 0, b = 1) { if (b <= a) return; X.save(); X.translate(x, y); X.scale(f * k, k); blitPart(s, -32, -62, 0, a, 1, b, cv); X.restore(); }
function mudPool(x, w, a) {
  if (w < 1) return;
  X.save(); X.globalAlpha = a; X.fillStyle = "#1c0906"; X.beginPath(); X.ellipse(x, G + 1, w, 3.4, 0, 0, 7); X.fill(); X.strokeStyle = "#a2503a"; X.lineWidth = 1; X.globalAlpha = a * 0.8;
  X.beginPath(); X.ellipse(x, G + 1, w * (0.82 + 0.06 * Math.sin(tm / 9)), 2.4, 0, 0, 7); X.stroke(); X.restore();
}
function drawExits() {
  for (const z of exits) {
    if (Math.abs(z.x - cam - W / 2) > W) continue;
    const { t, x, f } = z, y = G + z.y0, end = 1 - ramp(t, EXIT_T[z.k] - 40, EXIT_T[z.k]);
    X.save();
    if (z.k === "hom") exitHomer(z, x, y, f, t, end);
    else if (z.k === "vir") exitVirgil(z, x, y, f, t);
    else if (z.k === "cle") exitCleo(z, x, y, f, t, end);
    else if (z.k === "mid") exitMidas(z, x, y, f, t, end);
    else if (z.k === "arg3") exitThorns(z, x, y, f, t, end);
    else exitStyx(z, x, y, f, t, end);
    for (const q of z.parts) {
      X.globalAlpha = Math.min(1, q.l / 24) * (q.bub ? 0.8 : 1);
      if (q.pg) { X.save(); X.translate(q.x, q.y); X.rotate(Math.sin(t / 13 + q.a) * 0.9); X.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t / 9 + q.a))); X.fillStyle = "#e8e0cc"; X.fillRect(-3.4, -4.6, 6.8, 9.2); X.fillStyle = "#8a8070"; for (let i = 0; i < 4; i++) X.fillRect(-2.2, -3 + i * 1.9, 4.4, 0.6); X.restore(); }
      else if (q.coin) { const w = q.vy || q.y < G - 1 ? Math.abs(Math.cos(t / 4 + q.a)) * 2.4 + 0.4 : 2.4; X.fillStyle = "#8a5c14"; X.beginPath(); X.ellipse(q.x, q.y, w, q.y > G - 2 ? 1 : 2.4, 0, 0, 7); X.fill(); X.fillStyle = "#ffe08a"; X.beginPath(); X.ellipse(q.x - 0.3, q.y - 0.5, w * 0.7, q.y > G - 2 ? 0.6 : 1.7, 0, 0, 7); X.fill(); }
      else { X.strokeStyle = "#c86a4a"; X.lineWidth = 0.8; X.beginPath(); X.arc(q.x, q.y, q.bub * (1.3 - q.l / 40), Math.PI, 0); X.stroke(); }
    }
    X.restore();
  }
}
function exitHomer(z, x, y, f, t, end) {
  const s = mkHom(t < 12 ? "hurt" : "kneel", t < 12 ? 1 : t < 24 ? 0 : t < 40 ? 1 : t < 66 ? 2 : 3), n0 = VERSE.length, cut = ramp(t, 76, 84 + n0 * 4), a = ramp(t, 38, 62);
  if (t >= 40) {   // the staff topples and lies there
    const st = mkSprite("exStaff", 64, 64, 32, 62, c => { hmStaff(c, HM_C, 0, 0, 0, 44, 0.01, 0, 0); return [0, 0]; });
    X.globalAlpha = end; X.save(); X.translate(x + f * 15, G - 1); X.rotate(f * (0.3 + 1.2 * a * a)); X.scale(f * 1.3, 1.3); blit(X, st, -32, -62); X.restore();
  }
  if (cut < 1) { X.globalAlpha = 1; exitPic(s, x, y, f, 1.3, 0, 0, 1 - cut); if (cut > 0) { X.globalAlpha = 0.75; exitPic(s, x, y, f, 1.3, sTint(s, "exv", "#ffe9a8d0"), Math.max(0, 0.95 - cut), 1 - cut); glow(x, G - cut * 44, 34, "#ffe08a", 0.7); } }
  X.textAlign = "center"; X.font = "bold 9.5px Georgia,'Times New Roman',serif";
  for (let i = 0; i < n0; i++) {   // every letter flies to its place in the line, the line stands, then it goes up
    if (VERSE[i] === " ") continue;
    const u = easeS(ramp(t, 80 + i * 4, 128 + i * 4)); if (u <= 0) continue;
    const q = ramp(t, 262 + (i % 7) * 4, 326), x1 = z.cx + VERSE_X[i] - VERSE_X.w / 2, y1 = G - 118 + Math.sin(i / n0 * Math.PI) * -9, x0 = x + Math.sin(i * 2.1) * 9, y0 = G - 4 - i * 1.15;
    const lx = x0 + (x1 - x0) * u + Math.sin(u * Math.PI) * Math.sin(i) * 22, ly = y0 + (y1 - y0) * u - q * 46 + Math.sin(tm / 20 + i) * 0.8 * u;
    X.globalAlpha = (1 - q) * Math.min(1, u * 4); X.fillStyle = "#5a3408"; X.fillText(VERSE[i], lx + 0.7, ly + 0.8); X.fillStyle = u < 1 ? "#ffe9a8" : "#fff8e0"; X.fillText(VERSE[i], lx, ly);
  }
  if (t > 200) glow(z.cx, G - 122, 120, "#ffdc88", 0.22 * (1 - ramp(t, 280, 326)));
}
function exitVirgil(z, x, y, f, t) {
  const s = t < 14 ? mkVir(0, "hurt", 1) : mkVir(0, "bow", t < 30 ? 0 : t < 44 ? 1 : 2), u = ramp(t, 74, 118), v = easeS(ramp(t, 112, 136));
  if (t < 136) {
    X.save(); X.translate(x, G - 34); X.scale(1 - v * 0.96, 1 - v * 0.96); X.translate(-x, -(G - 34));
    X.globalAlpha = 1 - u * 0.9; if (u < 1) exitPic(s, x, y, f, 1.3); if (u > 0) { X.globalAlpha = u; exitPic(s, x, y, f, 1.3, sTint(s, "exb", "#d8ecfff4")); } X.restore();
    X.globalAlpha = 1; glow(x, G - 36, 26 + u * 40, "#9cccff", u * 0.9);
  } else if (t < 206) { const [a, b] = wispAt(z); X.globalAlpha = 1; glow(a, b, 24, "#9cccff", 0.95); glow(a, b, 9, "#ffffff", 1); starGlint(a, b, 9 + Math.sin(tm / 3) * 2, "#ffffff", 0.9); }
  else { const q = ramp(t, 204, 256); X.globalAlpha = 1 - q; X.strokeStyle = "#d8ecff"; X.lineWidth = 2 * (1 - q) + 0.4; for (const k of [1, 0.6]) { X.beginPath(); X.ellipse(p.x, p.y - 22, 12 + q * 60 * k, 16 + q * 44 * k, 0, 0, 7); X.stroke(); } glow(p.x, p.y - 24, 60, "#9cccff", 0.8 * (1 - q)); }
}
function exitCleo(z, x, y, f, t, end) {
  const u = ramp(t, 92, 226), s = t < 12 ? mkCle("hurt", 0) : t < 92 ? mkCle("fall", t < 22 ? 0 : t < 36 ? 1 : t < 66 ? 2 : 3) : mkCle("hurt", (t >> 4) & 1);
  if (t > 30 && t < 96) {   // the asp: out of the coils of her whip, up, and it strikes
    const h = easeS(ramp(t, 32, 56)) * (1 - ramp(t, 80, 96)), hit = t > 58 && t < 68 ? 1 : 0, bx = x + f * 26, tx = bx - f * (4 + hit * 13), ty = G - 4 - h * (24 + hit * 4);
    X.strokeStyle = "#1a1020"; X.lineCap = "round"; X.lineWidth = 4.4; const path = () => { X.beginPath(); X.moveTo(bx + f * 16, G - 1); X.bezierCurveTo(bx + f * 6, G - 6, bx - f * 10, G - 1, bx + f * 3, G - 8 * h - 1); X.quadraticCurveTo(bx + f * 9, G - 18 * h, tx, ty); X.stroke(); };
    path(); X.strokeStyle = "#c9a24a"; X.lineWidth = 2.6; path(); X.lineCap = "butt"; X.fillStyle = "#c9a24a"; X.beginPath(); X.ellipse(tx, ty, 4.2, 3, -f * 0.3, 0, 7); X.fill(); X.fillStyle = "#ff3040"; X.fillRect(tx - f * 2 - 0.6, ty - 1.2, 1.3, 1.3);
  }
  if (u <= 0) exitPic(s, x, y, f, 1.25);
  else if (u < 1) {
    const e = u * u, a = 1 - ramp(u, 0.72, 1); X.globalAlpha = a; X.save(); X.translate(x + Math.sin(u * 10) * 34 * u, G - 30 - e * 190); X.rotate(f * -(0.4 * Math.min(1, u * 6) + e * 8)); X.scale(1 - 0.62 * u, 1 - 0.62 * u); X.translate(0, 30); exitPic(s, 0, 0, f, 1.25); X.restore();
    X.strokeStyle = "#ffd0e4"; X.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const q = (t / 34 + i / 6) % 1, r = 10 + q * 40; X.globalAlpha = 0.5 * a * (1 - q) * Math.min(1, u * 5); X.beginPath(); X.ellipse(x, G - q * 150, r, r * 0.22, 0, t / 5 + i, t / 5 + i + 3.6); X.stroke(); } X.globalAlpha = 1;
  }
  const q = z.crown; if (q) { X.globalAlpha = end; X.fillStyle = "#8a6a2a"; X.fillRect(q.x - 6, q.y - 1.6, 12, 2.6); X.fillStyle = "#f4d58e"; X.fillRect(q.x - 6, q.y - 1.6, 12, 1); X.beginPath(); X.moveTo(q.x - 2, q.y - 1.6); X.lineTo(q.x, q.y - 7); X.lineTo(q.x + 2, q.y - 1.6); X.fill(); X.fillStyle = "#ff5470"; X.fillRect(q.x - 0.8, q.y - 3.8, 1.6, 1.6); if (q.rest) starGlint(q.x + 1, q.y - 5, 5 + 3 * Math.sin(tm / 8), "#fff4c8", 0.7 * end); }
}
function exitMidas(z, x, y, f, t, end) {
  const s = t < 14 ? mkMid(z.v, "hurt", 1) : mkMid(z.v, "slam", t < 26 ? 0 : 1), K = z.v === 2 ? 1.22 : 1.18, g = ramp(t, 30, 120);
  if (t < 172) {
    const shake = t > 146 ? Math.sin(t * 2.4) * 0.8 : 0, G1 = sTint(s, "exg", "#ffc536b4"), cut = 1 - g;
    if (g > 0 && s.w) { X.save(); X.beginPath(); X.rect(x - 80, G - g * 76, 160, g * 76 + 4); X.clip(); X.translate(x + shake, y); X.scale(f * K, K); blitRim(X, s, -32, -62, "#4a2a06", 1); X.restore(); }   // a dark edge, or the gold is lost before the gold
    X.globalAlpha = 1; exitPic(s, x, y, f, K, 0, 0, cut); if (g > 0) { exitPic(s, x + shake, y, f, K, G1, cut, 1); X.save(); X.globalCompositeOperation = "lighter"; X.globalAlpha = 0.35; exitPic(s, x + shake, y, f, K, sEdge(s, 1, "gold"), cut, 1); X.restore(); glow(x, G - g * 74, 34, "#ffe07a", g < 1 ? 0.75 : 0.35); }
    if (t > 122) { const q = ramp(t, 122, 146); X.globalAlpha = 1; starGlint(x - 14 + q * 28, G - 66 + q * 40, 12 * Math.sin(q * Math.PI), "#ffffff", 0.95); }
    if (t > 146) { const r = wRng(z.seed); X.globalAlpha = ramp(t, 146, 156); for (let i = 0; i < 6; i++) aCrack(X, r, x + (r() - 0.5) * 18, G - 10 - i * 10, r() * 6.3, 20, "#5a3408", 1.1); }
  } else if (z.bits) {
    const src = sTint(s, "exg", "#ffc536b4"), cw = s.w / 5, ch = s.h / 7; X.globalAlpha = 1 - ramp(t, 214, 250);
    if (t < 250 && s.w) for (const q of z.bits) { X.save(); X.translate(x + (s.bx - 32 + (q.a + 0.1) * s.w) * f * K + q.x, G + (s.by - 62 + (q.b + 0.07) * s.h) * K + q.y); X.rotate(q.r); X.scale(f * K, K); X.drawImage(src, q.a * src.width, q.b * src.height, src.width / 5, src.height / 7, -cw / 2, -ch / 2, cw, ch); X.restore(); }
    const h = easeS(ramp(t, 178, 240)); X.globalAlpha = end; const cv = wCache("exHeap", 90, 24, c => { c.translate(45, 22); aCoins(c, wRng(12), 0, 78, 14); }, 3); X.drawImage(cv, x - 45 * h, G - 22 * h, 90 * h, 24 * h); if (t % 90 < 24) starGlint(x + ((t / 90 | 0) * 37 % 44) - 22, G - 8, 7 * Math.sin(t % 90 / 24 * Math.PI), "#fff8d8", 0.9 * end);
    X.globalAlpha = end;
  }
}
function exitStyx(z, x, y, f, t, end) {
  const two = z.k === "arg2", v = two ? 2 : 1, w = easeS(ramp(t, 14, 60)) * 40 * (1 - ramp(t, 226, 268)), down = easeS(ramp(t, two ? 66 : 52, 176)) * 66;
  mudPool(x, w, 1);
  if (down < 65) {
    const s = t < 12 ? mkArg(v, "hurt", 1) : t < 50 ? mkArg(v, "kneel", t < 24 ? 0 : t < 36 ? 1 : 2) : two ? mkArg(v, "hurt", (t >> 3) & 1) : mkArg(v, "sink", (t >> 4) & 1);
    X.save(); X.beginPath(); X.rect(x - 90, G - 170, 180, 171); X.clip(); exitPic(s, x + f * (8 - s.hx) + (two && t > 56 ? Math.sin(t / 3) * 1.4 : 0), y + down, f, 1); X.restore();
  }
  if (two) for (let i = 0; i < 9; i++) {   // the wrathful have been waiting for him
    const o = (i - 4) * 9 + (i % 2 ? 3 : -2), g = easeS(ramp(t, 22 + i * 4, 56 + i * 4)) * (1 - easeS(ramp(t, 160 + i * 3, 214))), h = (20 + (i * 13 % 12)) * g; if (h < 1) continue;
    const hx = x + o * (1 - 0.42 * g) + Math.sin(t / 7 + i) * 2, hy = G - h, C = i % 2 ? "#5a2a1e" : "#421c14"; X.strokeStyle = C; X.lineCap = "round"; X.lineWidth = 3.8; X.beginPath(); X.moveTo(x + o, G + 1); X.quadraticCurveTo(x + o * 1.25, G - h * 0.6, hx, hy); X.stroke(); X.lineWidth = 1.3; for (let k = -1; k < 3; k++) { X.beginPath(); X.moveTo(hx, hy); X.lineTo(hx - Math.sign(o || 1) * (2 + k) + k, hy - 4.4 + Math.abs(k) * 0.7); X.stroke(); } X.lineCap = "butt";
  }
  if (two && t > 150) { const q = ramp(t, 214, 262), b = Math.sin(t / 10) * 1.2; X.save(); X.beginPath(); X.rect(x - 40, G - 40, 80, 41); X.clip(); X.translate(x + f * 9, G - 1 + b + q * 14); X.rotate(f * 0.4); X.fillStyle = "#6a4c58"; X.beginPath(); X.moveTo(-7, 2); X.lineTo(-6, -6); X.lineTo(1, -17); X.lineTo(6, -6); X.lineTo(7, 2); X.fill(); X.fillStyle = "#7c0f22"; X.fillRect(-5, -4, 10, 2); X.restore(); }   // his helmet floats a while
  if (!two && t > 168) { const q = Math.sin(ramp(t, 168, 236) * Math.PI); X.globalAlpha = q; X.fillStyle = "#ffb060"; X.fillRect(x - 4, G - 1, 2.6, 1.4); X.fillRect(x + 2, G - 1, 2.6, 1.4); glow(x, G - 1, 14, "#ff9040", 0.8 * q); }   // he is not dead; he will be back in five trials
  X.globalAlpha = end;
}
function exitThorns(z, x, y, f, t, end) {
  const s = t < 12 ? mkArg(3, "hurt", 1) : mkArg(3, "kneel", t < 24 ? 0 : t < 38 ? 1 : 2), g = ramp(t, 60, 150), ox = f * (8 - s.hx);
  X.globalAlpha = end; X.lineCap = "round";
  const draw = front => { for (let i = 0; i < z.twigs.length; i++) {
    const [x0, y0, x1, y1, w, t0, T, d] = z.twigs[i]; if ((w < 2.6 && i % 4 === 0) !== front) continue;
    const u = easeS(ramp(t, t0, t0 + T)); if (u <= 0) continue;
    const ex = x + x0 + (x1 - x0) * u, ey = G + y0 + (y1 - y0) * u, mx = (x + x0 + ex) / 2 + d * w * 0.8, my = (G + y0 + ey) / 2;
    X.strokeStyle = "#140504"; X.lineWidth = w * u + Math.min(1.4, w * 0.6); X.beginPath(); X.moveTo(x + x0, G + y0); X.quadraticCurveTo(mx, my, ex, ey); X.stroke(); X.strokeStyle = w > 3 ? "#4a1a14" : "#6e2018"; X.lineWidth = Math.max(0.5, w * u); X.stroke();
    if (u > 0.6 && w < 6) { const a = Math.atan2(y1 - y0, x1 - x0) + d * 1.9, l = 3 + w; X.fillStyle = "#d8485a"; X.beginPath(); X.moveTo(mx + Math.cos(a) * l, my + Math.sin(a) * l); X.lineTo(mx - Math.sin(a) * 1.3, my + Math.cos(a) * 1.3); X.lineTo(mx + Math.sin(a) * 1.3, my - Math.cos(a) * 1.3); X.fill(); }
  } };
  draw(false); exitPic(s, x + ox, y, f, 1); if (g > 0) { X.globalAlpha = g * end; exitPic(s, x + ox, y, f, 1, sTint(s, "exw", "#2a0e0ae8")); X.globalAlpha = end; } draw(true); X.lineCap = "butt";
  if (t > 150) { X.globalAlpha = ramp(t, 150, 190) * end; X.fillStyle = "#c01a30"; for (let i = 0; i < z.twigs.length; i++) if (z.twigs[i][4] < 1.3 && i % 3 === 0) { X.beginPath(); X.ellipse(x + z.twigs[i][2], G + z.twigs[i][3], 2.6, 1.3, i, 0, 7); X.fill(); } X.globalAlpha = end; }
  if (t < 200) glow(x, G - 26, 50, "#ff4a5a", 0.5 * (1 - g));
}
