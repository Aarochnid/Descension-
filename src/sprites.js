// Procedural pixel-art sprite cache, hit-flash masks, weapons, enemies, bosses, props & projectiles
const SC = {};
const rc = (c, o, x, y, w, h) => { c.fillStyle = o; c.fillRect(x, y, w, h); };
function ln(c, a, b, d, e, w, o) {
  c.strokeStyle = o; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
}
function pg(c, o, ...v) {
  c.fillStyle = o; c.beginPath(); c.moveTo(v[0], v[1]);
  for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
  c.fill();
}
function leg(c, x, y, L, t, w, o) {
  const fx = x + Math.sin(t) * L, fy = Math.min(62, y + Math.cos(t) * L);
  ln(c, x, y, fx, fy, w, o); rc(c, o, fx - 1, fy - 2, w + 1, 2);
}

// Snap antialiased edges to hard pixels and add a dark 1px outline
function crisp(c) {
  const d = c.getImageData(0, 0, 128, 128), a = d.data, o = new Uint8Array(16384);
  for (let i = 0; i < 16384; i++) { o[i] = a[i * 4 + 3] > 110 ? 1 : 0; a[i * 4 + 3] = o[i] ? 255 : 0; }
  for (let i = 0; i < 16384; i++) if (o[i]) {
    const u = i > 128 && !o[i - 128], l = (i & 127) > 0 && !o[i - 1], dn = i < 16256 && !o[i + 128], r = (i & 127) < 127 && !o[i + 1];
    const q = u || l ? 1.45 : dn || r ? 0.6 : 1;
    if (q !== 1) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, a[i * 4 + k] * q);
  }
  for (let i = 0; i < 16384; i++) if (!o[i]) {
    const x = i & 127, y = i >> 7;
    if ((x > 0 && o[i - 1]) || (x < 127 && o[i + 1]) || (y > 0 && o[i - 128]) || (y < 127 && o[i + 128])) {
      a[i * 4] = 10; a[i * 4 + 1] = 4; a[i * 4 + 2] = 6; a[i * 4 + 3] = 255;
    }
  }
  c.putImageData(d, 0, 0);
}

// Build a pre-tinted white flash mask without runtime CSS filters (fast on mobile WebViews)
function makeFlashCanvas(srcCv) {
  const fc = document.createElement("canvas");
  fc.width = fc.height = 128;
  const fx = fc.getContext("2d");
  fx.drawImage(srcCv, 0, 0);
  fx.globalCompositeOperation = "source-atop";
  fx.fillStyle = "rgba(255,240,220,0.85)";
  fx.fillRect(0, 0, 128, 128);
  return fc;
}

function spr(k, fn) {
  let s = SC[k];
  if (!s) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.scale(2, 2);
    const h = fn(c) || [32, 34];
    crisp(c);
    s = SC[k] = { cv, fl: makeFlashCanvas(cv), hx: h[0], hy: h[1] };
  }
  return s;
}

function ds(s, x, y, f, k = 1, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -32, -62, 64, 64);
  X.restore();
}

function pz(m, t) {
  const s = Math.sin(t * 6.283), a = Math.abs(s);
  if (m === "dash") return { lean: 9, bob: 3, f: -1.1, b: -0.5 };
  if (m === "atk") return { lean: 5.5 + s * 1.5, bob: 1 + a * 0.8, f: 0.7 + s * 0.25, b: -0.7 - s * 0.2 };
  if (m === "hurt") return { lean: -5, bob: -1, f: -0.4, b: 0.4 };
  const w = m === "walk" ? 0.55 : m === "run" ? 1 : 0;
  return {
    lean: m === "run" ? 4 : m === "walk" ? 1 : s * 0.45,
    bob: m === "idle" ? s * 1.2 : -a * (m === "run" ? 3 : 1.5),
    f: s * (m === "idle" ? 0.12 : w),
    b: -s * (m === "idle" ? 0.12 : w)
  };
}

function mkP(m, t) {
  return spr("p" + m + t, c => {
    const o = pz(m, t / 8), hy = 44 + o.bob, sx = 32 + o.lean, sy = hy - 15;
    leg(c, 30, hy, 18, o.b, 5, "#241a24");
    leg(c, 34, hy, 18, o.f, 5, "#2b2030");
    ln(c, sx - 3, sy + 3, sx - 7 + o.b * 6, sy + 13, 4, "#1b1218");
    pg(c, "#1b1218", sx - 7, sy, sx + 7, sy, 41 - o.lean * 0.3, hy + 10, 23 - o.lean * 0.6, hy + 10);
    ln(c, sx - 7, sy + 8, sx + 7, sy + 10, 3, "#7a1818");
    ln(c, 24, hy + 9, 42, hy + 9, 2, "#c9a227");
    pg(c, "#2b2b34", sx - 5, sy, sx + 6, sy, sx + 2 + o.lean * 0.4, sy - 25);
    rc(c, "#c9a227", sx - 5, sy - 3, 11, 2);
    rc(c, "#e33", sx + 2, sy - 8, 3, 1);
    ln(c, sx + 4, sy + 3, sx + 12, sy + 11, 4, "#2a2030");
    rc(c, "#a98", sx + 11, sy + 10, 3, 3);
    return [sx + 12, sy + 11];
  });
}

const MG = {
  imp:   { L: 12, lw: 4, th: 16, tw: 7,  hs: 6, hr: 7, aw: 3 },
  brute: { L: 18, lw: 7, th: 26, tw: 13, hs: 8, hr: 9, aw: 7 }
};

function mkE(ty, m, t, b, v = 0) {
  return spr((b ? "B" : ty) + v + m + t, c => {
    const o = pz(m === "wu" || m === "idle" ? "idle" : m, t / 8);
    const wu = m === "wu", ak = m === "atk", ht = m === "hurt";
    const pal = ty === "wraith"
      ? ["#4a5068", "#354657", "#55405e", "#3d3948"][v]
      : ty === "brute"
      ? ["#5e2a1c", "#4a252b", "#514334", "#3b2638"][v]
      : ["#a22", "#722839", "#56333f", "#8b3921"][v];
    const accent = ["#d94b52", "#c7a96b", "#91c6d1", "#ba80c3"][v];
    const glow = ["#ff493e", "#ffcb62", "#8be6f0", "#f16b9d"][v];
    const K0 = b ? "#4a121a" : pal;

    if (ty === "wraith") {
      const f = Math.sin(t * 0.8), hy = 18 + o.bob;
      pg(c, K0, 20, hy + 4, 44, hy + 4, 48 + f * 3, 56, 38, 50 + f * 2, 32, 58, 26, 50 - f * 2, 16 - f * 3, 56);
      // Ragged ectoplasm trails and an unmistakably skeletal face.
      pg(c, K0, 21, hy + 27, 28, hy + 30, 25 + f * 2, 62, 19, 54, 18, hy + 43);
      pg(c, K0, 39, hy + 27, 45, hy + 25, 49 - f * 2, 59, 43, 53, 44, hy + 40);
      c.fillStyle = v === 1 ? "#c8d9df" : "#ddd"; c.beginPath(); c.arc(32 + o.lean * 0.4, hy, 7, 0, 7); c.fill();
      c.fillStyle = "#211822"; c.beginPath(); c.ellipse(29 + o.lean * 0.4, hy, 2.4, 2.8, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(35 + o.lean * 0.4, hy, 2.4, 2.8, 0, 0, 7); c.fill();
      rc(c, glow, 28 + o.lean * 0.4, hy - 1, 2, 2); rc(c, glow, 34 + o.lean * 0.4, hy - 1, 2, 2);
      pg(c, "#211822", 28, hy + 3, 36, hy + 3, 34, hy + 8, 30, hy + 8);
      for (let q = 0; q < 3; q++) pg(c, "#e5d7ca", 29 + q * 2, hy + 3, 30 + q * 2, hy + 3, 30 + q * 2, hy + 6);
      ln(c, 24, hy + 13, 30, hy + 17, 1, accent);
      ln(c, 40, hy + 13, 34, hy + 17, 1, accent);
      const ax = ak ? 58 : 52, ay = wu ? hy - 8 : ak ? hy + 14 : ht ? hy + 4 : hy + 20;
      ln(c, 40, hy + 8, ax, ay, 3, K0);
      ln(c, ax, ay, ax + (ak ? 5 : 4), wu ? hy - 14 : ak ? hy + 26 : hy + 28, 2, accent);
      if (v === 0) { rc(c, "#9ba6bf", 27, hy + 9, 10, 2); ln(c, 30, hy + 11, 26, hy + 23, 2, "#9ba6bf"); ln(c, 35, hy + 11, 39, hy + 22, 2, "#9ba6bf"); rc(c, glow, 29, hy + 15, 2, 2); }
      if (v === 1) { pg(c, "#b8d8df", 20, hy + 12, 25, hy + 25, 28, hy + 13); pg(c, "#b8d8df", 44, hy + 12, 39, hy + 25, 36, hy + 13); rc(c, "#eaffff", 28, hy + 7, 2, 2); rc(c, "#eaffff", 35, hy + 7, 2, 2); }
      if (v === 2) { for (const x of [19, 24, 40, 45]) ln(c, x, hy + 15, x + (x < 32 ? -3 : 3), hy + 30, 2, "#a78ab4"); rc(c, "#8b2638", 29, hy + 16, 7, 3); }
      if (v === 3) { rc(c, "#b5a36c", 26, hy + 8, 12, 3); rc(c, "#6d543c", 29, hy + 12, 6, 7); rc(c, glow, 30, hy + 14, 4, 3); ln(c, 27, hy + 19, 22, hy + 31, 2, "#b5a36c"); ln(c, 38, hy + 19, 43, hy + 31, 2, "#b5a36c"); }
      for (const s of [-1, 1]) {
        pg(c, accent, 27 + s * 5, hy - 5, 28 + s * 5, hy - 12, 31 + s * 5, hy - 7);
        ln(c, ax + (s > 0 ? 2 : -1), ay + 2, ax + (s > 0 ? 9 : -7), ay + 8, 1, "#d8c9a3");
      }
      if (b) {
        pg(c, "#403146", 21, hy + 11, 27, hy + 8, 32, hy + 20, 26, hy + 29);
        pg(c, "#403146", 43, hy + 11, 37, hy + 8, 32, hy + 20, 38, hy + 29);
        ln(c, 24, hy + 13, 31, hy + 20, 2, "#c7a96b");
        ln(c, 40, hy + 13, 33, hy + 20, 2, "#c7a96b");
        rc(c, "#ffd86a", 25, hy - 10, 14, 2);
        rc(c, glow, 30, hy + 17, 4, 3);
      }
      return;
    }

    const g = MG[ty], hy = 62 - g.L + o.bob, sy = hy - g.th, sx = 32 + o.lean * 0.5, hx = sx + (ht ? 0 : 3);
    if (ty === "imp") {
      pg(c, "#30101a", 26, sy + 8, 20, sy - 1, 13, sy + 3, 19, sy + 17, 26, hy - 4);
      pg(c, "#30101a", 38, sy + 8, 44, sy - 1, 51, sy + 3, 45, sy + 17, 38, hy - 4);
      ln(c, 21, sy + 1, 25, sy + 9, 1, "#8c2638");
      ln(c, 43, sy + 9, 49, sy + 1, 1, "#8c2638");
      ln(c, 24, sy + 4, 17, sy + 10, 1, "#a43b49");
      ln(c, 40, sy + 4, 47, sy + 10, 1, "#a43b49");
      rc(c, "#ff7048", 17, sy + 9, 2, 2);
      rc(c, "#ff7048", 46, sy + 9, 2, 2);
    }
    if (ty === "brute") {
      c.fillStyle = "#251016";
      c.beginPath();
      c.moveTo(hx - 5, sy - 4);
      c.bezierCurveTo(hx - 15, sy - 8, hx - 17, sy - 12, hx - 23, sy - 15);
      c.bezierCurveTo(hx - 19, sy - 9, hx - 18, sy - 4, hx - 8, sy + 1);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(hx + 8, sy - 4);
      c.bezierCurveTo(hx + 18, sy - 8, hx + 20, sy - 12, hx + 26, sy - 15);
      c.bezierCurveTo(hx + 22, sy - 9, hx + 21, sy - 4, hx + 11, sy + 1);
      c.closePath(); c.fill();
      ln(c, hx - 8, sy - 5, hx - 19, sy - 13, 1, "#a84a3b");
      ln(c, hx + 11, sy - 5, hx + 22, sy - 13, 1, "#a84a3b");
    }
    leg(c, 27, hy, g.L, o.b, g.lw, K0); leg(c, 37, hy, g.L, o.f, g.lw, K0);
    ln(c, sx - g.tw * 0.5, sy + 4, sx - g.tw * 0.5 - 4, sy + g.th * 0.6, g.aw, K0);
    pg(c, K0, 32 - g.tw * 0.7, hy, 32 + g.tw * 0.7, hy, sx + g.tw, sy, sx - g.tw, sy);
    rc(c, "#0005", 32 - g.tw * 0.5, hy - g.th * 0.4, g.tw, 2);
    rc(c, K0, hx - g.hs, sy - g.hs * 1.3, g.hs * 2, g.hs * 1.5);
    for (const s of [-1, 1]) pg(c, "#d8c9a3", hx + s * g.hs, sy - g.hs * 1.1, hx + s * (g.hs + 4), sy - g.hs * 1.1 - g.hr, hx + s * (g.hs - 3), sy - g.hs * 1.3);
    rc(c, glow, hx + 1, sy - g.hs, 3, 2);
    const ax = sx + g.tw, ay = sy + 4;
    const ey = wu ? ay - 20 + o.f * 2 : ak ? ay + 4 + o.f * 6 : ht ? ay - 6 : ay + 10 + o.f * 2;
    const ex = ak ? ax + 14 + Math.abs(o.f) * 2 : ax + 9 + o.f * 2;
    ln(c, ax, ay, ex, ey, g.aw, K0);
    rc(c, ak ? glow : "#d8c9a3", ex - 1, ey - 2, ak ? 5 : 3, 4);
    if (ty === "imp") ln(c, 27, hy - 2, 16, hy - 12 + o.bob, 2, K0);
    if (v === 0) { rc(c, accent, sx - 5, sy + 3, 10, 2); ln(c, 32, sy + 5, 32, hy - 3, 1, "#e5c9a6"); rc(c, "#20151b", hx - 3, sy - 2, 2, 2); rc(c, "#20151b", hx + 2, sy - 2, 2, 2); rc(c, glow, hx - 3, sy - 2, 2, 1); }
    if (v === 1) { pg(c, "#8c929b", sx - g.tw, sy + 3, sx + g.tw, sy + 3, sx + g.tw - 2, sy + 11, sx - g.tw + 2, sy + 11); ln(c, sx - g.tw + 2, sy + 5, sx + g.tw - 2, sy + 5, 1, "#d6c9a5"); rc(c, "#6c7480", sx - g.tw + 3, sy + 12, 3, 4); rc(c, "#6c7480", sx + g.tw - 6, sy + 12, 3, 4); rc(c, "#c9a227", hx - 2, sy + 4, 5, 2); }
    if (v === 2) { for (let q = -2; q <= 2; q++) ln(c, sx + q * 3, sy + 5, sx + q * 3, hy - 4, 1, "#d8c9a3"); ln(c, sx - 7, sy + 9, sx + 7, sy + 9, 2, "#d8c9a3"); pg(c, "#23171a", hx - 5, sy - 4, hx + 5, sy - 4, hx + 3, sy + 2, hx - 3, sy + 2); rc(c, glow, hx + 1, sy - 2, 3, 2); }
    if (v === 3) { pg(c, accent, sx - g.tw, sy + 1, sx, sy - 7, sx + g.tw, sy + 1, sx + g.tw - 2, sy + 4, sx - g.tw + 2, sy + 4); rc(c, "#4a1922", sx - 2, hy - 10, 4, 8); rc(c, glow, hx - 3, sy - 1, 6, 2); ln(c, 28, hy + 3, 24, hy + 10, 2, accent); ln(c, 36, hy + 3, 40, hy + 10, 2, accent); }
    if (ty === "brute") {
      rc(c, accent, 24, hy - 2, 16, 3); rc(c, "#24202a", 26, hy - 6, 12, 3);
      for (let q = 0; q < 3; q++) rc(c, "#d8c9a3", 28 + q * 3, hy - 5, 1, 2);
      // Heavy brow, fanged maw, scarred hide, and oversized hooked claws.
      c.fillStyle = "#20151b";
      c.beginPath(); c.ellipse(hx + 1, sy - 1, 2.2, 2.6, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(hx + 6, sy - 1, 2.2, 2.6, 0, 0, 7); c.fill();
      rc(c, glow, hx, sy - 2, 2, 2); rc(c, glow, hx + 5, sy - 2, 2, 2);
      pg(c, "#190d12", hx - 3, sy + 3, hx + 8, sy + 3, hx + 6, sy + 8, hx - 1, sy + 7);
      for (let q = 0; q < 4; q++) pg(c, "#ded0c4", hx - 2 + q * 2, sy + 3, hx - 1 + q * 2, sy + 3, hx - 1 + q * 2, sy + 6);
      ln(c, sx - 8, sy + 7, sx - 3, hy - 7, 1, "#d8c9a3");
      ln(c, sx + 8, sy + 5, sx + 3, hy - 9, 1, "#d8c9a3");
      for (const side of [-1, 1]) {
        const cx = side < 0 ? 21 : 43;
        ln(c, cx, hy - 1, cx + side * 4, hy + 4, 2, "#c8a9a0");
        ln(c, cx + side * 4, hy + 4, cx + side * 8, hy + 8, 1, "#e2d4c8");
        pg(c, "#251016", cx - 2, sy + 2, cx + 2, sy - 8, cx + 6, sy + 3, cx + 2, sy + 6);
      }
      rc(c, "#ff6d32", hx + 2, sy + 10, 2, 1);
      if (v === 1) { pg(c, "#7b2930", 19, sy + 4, 25, sy + 1, 27, hy + 1, 23, hy + 3); pg(c, "#7b2930", 45, sy + 4, 39, sy + 1, 37, hy + 1, 41, hy + 3); }
      if (v === 2) { ln(c, 24, sy + 2, 40, hy - 3, 2, "#b69a65"); ln(c, 40, sy + 2, 24, hy - 3, 2, "#b69a65"); rc(c, "#d8c9a3", 31, hy - 5, 3, 3); }
      if (v === 3) { rc(c, "#171018", 25, sy - 1, 14, 5); rc(c, glow, 29, sy, 7, 2); ln(c, 24, hy - 1, 18, hy + 5, 2, accent); ln(c, 40, hy - 1, 46, hy + 5, 2, accent); }
    }
    if (ty === "imp") {
      // Needle horns, a toothy grin, and a barbed tail break up the small silhouette.
      for (const side of [-1, 1]) {
        pg(c, "#20151b", hx + side * 2, sy - 2, hx + side * 5, sy - 4, hx + side * 8, sy - 12, hx + side * 7, sy - 2);
      }
      pg(c, "#190d12", hx - 3, sy + 3, hx + 6, sy + 3, hx + 4, sy + 7, hx - 1, sy + 6);
      for (let q = 0; q < 3; q++) pg(c, "#f0d7c6", hx - 2 + q * 2, sy + 3, hx - 1 + q * 2, sy + 3, hx - 1 + q * 2, sy + 5);
      c.strokeStyle = accent; c.lineWidth = 2;
      c.beginPath(); c.moveTo(25, hy + 2); c.quadraticCurveTo(13, hy + 6, 18, hy + 13); c.stroke();
      pg(c, "#20151b", 16, hy + 13, 20, hy + 12, 19, hy + 18);
      ln(c, 18, hy + 13, 19, hy + 17, 1, "#d8c9a3");
      for (const side of [-1, 1]) {
        const fx = side < 0 ? 26 : 40;
        ln(c, fx, hy + 3, fx + side * 4, hy + 9, 1, K0);
        ln(c, fx + side * 4, hy + 9, fx + side * 7, hy + 11, 1, "#d8c9a3");
      }
      pg(c, "#20151b", 25, hy + 8, 30, hy + 8, 28, hy + 12);
      pg(c, "#20151b", 35, hy + 8, 40, hy + 8, 37, hy + 12);
      pg(c, "#4a1720", sx - 5, sy + 8, sx, sy + 11, sx + 5, sy + 8, sx + 3, sy + 15, sx - 3, sy + 15);
      rc(c, "#e65a3b", sx - 1, sy + 11, 2, 2);
      ln(c, 25, sy + 7, 21, sy + 12, 2, "#41131c");
      ln(c, 40, sy + 7, 44, sy + 12, 2, "#41131c");
    }
    if (ty === "brute") {
      pg(c, "#271116", 18, sy + 1, 27, sy - 1, 30, sy + 8, 25, sy + 12, 19, sy + 9);
      pg(c, "#271116", 46, sy + 1, 37, sy - 1, 34, sy + 8, 39, sy + 12, 45, sy + 9);
      ln(c, 21, sy + 3, 26, sy + 7, 1, "#d0a76a");
      ln(c, 43, sy + 3, 38, sy + 7, 1, "#d0a76a");
      pg(c, "#30202a", sx - 5, sy + 8, sx + 5, sy + 8, sx + 7, sy + 17, sx, sy + 20, sx - 7, sy + 17);
      ln(c, sx - 4, sy + 10, sx + 4, sy + 18, 1, "#9d3b3e");
      ln(c, sx + 4, sy + 10, sx - 4, sy + 18, 1, "#9d3b3e");
      for (let q = 0; q < 4; q++) rc(c, "#c9a227", 24 + q * 5, hy - 4, 1, 2);
      rc(c, "#1b1016", 25, hy - 3, 5, 4);
      rc(c, "#1b1016", 34, hy - 3, 5, 4);
      rc(c, "#b94c36", 27, hy - 2, 2, 1);
      rc(c, "#b94c36", 35, hy - 2, 2, 1);
    }
    if (b) {
      rc(c, "#c9a227", hx - g.hs, sy - g.hs * 1.4, g.hs * 2, 2);
      rc(c, "#ffd86a", hx - 2, sy - g.hs * 1.6, 4, 3);
      rc(c, "#c9a227", 32 - g.tw * 0.7, hy - 4, g.tw * 1.4, 3);
      pg(c, "#8f2630", sx - g.tw - 3, sy + 1, sx - g.tw + 1, sy - 5, sx - g.tw + 5, sy + 2, sx - g.tw + 2, sy + 7);
      pg(c, "#8f2630", sx + g.tw + 3, sy + 1, sx + g.tw - 1, sy - 5, sx + g.tw - 5, sy + 2, sx + g.tw - 2, sy + 7);
      rc(c, "#ffd86a", sx - 1, sy + 5, 3, 2);
      rc(c, glow, hx + 1, sy - g.hs, 3, 2);
    }
  });
}

function ws(w) {
  const rk = w.rk || w.k;
  return spr("w" + rk + w.c, c => {
    const dark = "#171018", metal = "#a99eaa", red = "#8b2638", glint = "#d86c76";
    if (w.k === "claw" || rk === "maw") {
      ln(c, 31, 55, 29, 37, 7, dark); ln(c, 30, 52, 29, 39, 3, "#6f3540");
      pg(c, "#241923", 22, 45, 22, 36, 28, 32, 35, 35, 37, 44, 33, 49);
      rc(c, red, 24, 39, 10, 3); rc(c, "#bd6068", 27, 37, 5, 2);
      for (const [x, y, tx, ty] of [[24, 37, 14, 22], [29, 35, 27, 16], [34, 38, 42, 23]]) {
        ln(c, x, y, tx, ty, 4, dark); ln(c, x - 1, y - 1, tx + 1, ty, 2, rk === "maw" ? "#ff6848" : red); ln(c, tx + 1, ty, tx + 3, ty - 4, 1, glint);
      }
      rc(c, metal, 22, 43, 2, 2); rc(c, metal, 34, 43, 2, 2);
      for (let y = 44; y <= 50; y += 3) ln(c, 28, y, 34, y - 2, 1, "#b55a61");
      rc(c, "#e5c7b1", 27, 35, 2, 2); rc(c, "#e5c7b1", 34, 35, 2, 2);
    } else if (w.k === "cleaver" || rk === "coil") {
      ln(c, 31, 55, 29, 27, 7, dark); ln(c, 30, 51, 29, 29, 3, "#75404a");
      for (let y = 34; y < 50; y += 5) rc(c, "#c05a60", 28, y, 5, 2);
      pg(c, dark, 22, 31, 18, 12, 26, 5, 45, 10, 41, 34, 34, 39);
      pg(c, rk === "coil" ? "#989fb0" : "#7e747e", 24, 29, 20, 13, 27, 7, 42, 11, 39, 31, 33, 35);
      pg(c, "#b9afb6", 21, 14, 27, 8, 40, 12, 38, 16, 27, 17);
      c.fillStyle = "#211721"; c.beginPath(); c.arc(32, 14, 3.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#8a7d88"; c.beginPath(); c.arc(32, 14, 1.5, 0, Math.PI * 2); c.fill();
      ln(c, 23, 18, 37, 14, 1, "#ded0d3"); rc(c, red, 35, 25, 2, 4);
      ln(c, 23, 24, 26, 13, 1, "#eee0d5");
      ln(c, 26, 42, 34, 39, 1, rk === "coil" ? "#84d9ff" : "#c9a227");
      rc(c, rk === "coil" ? "#84d9ff" : "#d86c76", 30, 20, 2, 3);
      for (let y = 32; y < 49; y += 4) rc(c, "#20151b", 28, y, 4, 1);
    } else if (w.k === "scythe" || rk === "iceblade") {
      ln(c, 36, 58, 31, 14, 6, dark); ln(c, 35, 56, 31, 16, 2, rk === "iceblade" ? "#3b668c" : "#78434d");
      for (let y = 26; y < 53; y += 6) ln(c, 32 + (53 - y) * 0.1, y, 35 + (53 - y) * 0.1, y + 3, 2, "#5c3540");
      pg(c, dark, 31, 19, 23, 14, 14, 6, 5, 7, 2, 12, 13, 10, 23, 12, 31, 15);
      pg(c, rk === "iceblade" ? "#4e87b8" : "#514451", 30, 17, 23, 13, 14, 8, 6, 9, 4, 12, 14, 10, 24, 12);
      pg(c, rk === "iceblade" ? "#b7e6ff" : "#c0b2c2", 28, 15, 21, 13, 13, 10, 7, 11, 15, 12, 23, 14);
      ln(c, 8, 11, 17, 10, 1, "#e1cfdc"); ln(c, 18, 12, 26, 15, 1, "#8b718a");
      rc(c, rk === "iceblade" ? "#84d9ff" : red, 29, 17, 3, 3);
      ln(c, 9, 9, 21, 9, 1, "#eff1e8");
      ln(c, 24, 16, 29, 21, 1, "#e5d7ca");
      rc(c, rk === "iceblade" ? "#b7e6ff" : "#e5d7ca", 10, 10, 2, 2);
      for (let y = 31; y < 53; y += 6) rc(c, "#b27a63", 33, y, 4, 2);
    } else if (w.k === "spear" || rk === "bident" || rk === "trident") {
      ln(c, 32, 59, 32, 16, 5, dark); ln(c, 32, 57, 32, 18, 2, "#7ca2b2");
      rc(c, "#c9a227", 27, 22, 10, 2);
      if (rk === "bident" || rk === "trident") {
        pg(c, "#d8c9a3", 23, 20, 23, 8, 26, 14, 28, 20);
        pg(c, "#d8c9a3", 41, 20, 41, 8, 38, 14, 36, 20);
      }
      if (rk !== "bident") pg(c, rk === "trident" ? "#ff9a3a" : "#d8ecf4", 29, 22, 32, 5, 35, 22);
      rc(c, red, 30, 40, 4, 4);
      ln(c, 29, 25, 29, 37, 1, "#d6c9a5");
      ln(c, 35, 25, 35, 37, 1, "#55323a");
      for (let y = 43; y < 55; y += 5) rc(c, "#3b2229", 30, y, 4, 2);
      rc(c, "#e0bd72", 29, 38, 6, 2);
    } else if (w.k === "whip" || rk === "asp" || rk === "whip") {
      ln(c, 32, 56, 32, 36, 6, dark); ln(c, 32, 54, 32, 38, 2, "#9a5068");
      c.strokeStyle = rk === "asp" ? "#e8c87a" : "#d45d79"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(32, 36); c.bezierCurveTo(18, 26, 46, 20, 20, 10); c.stroke();
      rc(c, rk === "asp" ? "#6fe68c" : "#ffd86a", 18, 8, 5, 4);
      ln(c, 27, 40, 37, 40, 2, "#c9a227");
      for (let y = 43; y < 54; y += 4) rc(c, "#d86c76", 30, y, 4, 2);
      rc(c, "#eee0c2", 31, 33, 2, 3);
    } else if (w.k === "greatsword") {
      ln(c, 32, 57, 32, 42, 6, dark); ln(c, 22, 43, 42, 43, 4, "#c9a227");
      pg(c, dark, 26, 42, 27, 10, 32, 4, 37, 10, 38, 42);
      pg(c, "#b8a8b2", 28, 40, 29, 12, 32, 6, 35, 12, 36, 40);
      ln(c, 32, 38, 32, 10, 2, "#ff7840");
      ln(c, 32, 14, 32, 37, 1, "#eee0d5");
      rc(c, "#ffb05a", 30, 18, 4, 2);
      rc(c, "#e0bd72", 27, 41, 3, 2); rc(c, "#e0bd72", 34, 41, 3, 2);
      for (let y = 45; y < 57; y += 4) ln(c, 29, y, 35, y - 2, 1, "#b55a61");
    } else if (rk === "lyre" || rk === "laurel" || rk === "scepter" || rk === "bow") {
      ln(c, 32, 56, 32, 22, 6, dark); ln(c, 32, 54, 32, 24, 2, "#b58b42");
      if (rk === "lyre") {
        c.strokeStyle = "#e2b85b"; c.lineWidth = 3; c.beginPath(); c.arc(32, 18, 10, 0, Math.PI); c.stroke();
        ln(c, 25, 18, 25, 9, 2, "#f0d18b"); ln(c, 39, 18, 39, 9, 2, "#f0d18b");
        for (let x = 28; x <= 36; x += 4) ln(c, x, 10, x, 24, 1, "#fff4c2");
        rc(c, "#ffefaa", 30, 8, 4, 2);
      } else if (rk === "laurel") {
        c.strokeStyle = "#5cb864"; c.lineWidth = 3; c.beginPath(); c.arc(32, 18, 9, 0.4, Math.PI * 2 - 0.4); c.stroke();
        rc(c, "#ffe896", 29, 14, 6, 7);
        for (const [x, y] of [[24, 16], [27, 9], [36, 9], [40, 16]]) rc(c, "#9fe487", x, y, 3, 2);
      } else if (rk === "bow") {
        c.strokeStyle = "#c9a227"; c.lineWidth = 3; c.beginPath(); c.arc(36, 26, 16, 2.2, 4.1); c.stroke();
        ln(c, 26, 13, 26, 39, 1, "#ddd"); ln(c, 18, 26, 40, 26, 2, "#ff9060");
        rc(c, "#ffe07a", 24, 23, 4, 5); rc(c, "#c9a227", 23, 35, 4, 2);
      } else {
        c.fillStyle = "#ffe07a"; c.beginPath(); c.arc(32, 17, 8, 0, 7); c.fill();
        rc(c, "#c22", 29, 14, 6, 6);
        c.strokeStyle = "#fff2b0"; c.lineWidth = 1;
        c.beginPath(); c.arc(32, 17, 11, 0, Math.PI * 2); c.stroke();
      }
    } else if (rk === "wings") {
      ln(c, 32, 56, 32, 17, 6, dark); ln(c, 32, 54, 32, 19, 2, "#8b2638");
      pg(c, "#241a24", 31, 22, 18, 16, 11, 8, 18, 11, 24, 18, 31, 16, 39, 12, 50, 8, 46, 19, 38, 20);
      pg(c, "#9a7843", 30, 20, 19, 15, 13, 10, 19, 13, 25, 19, 31, 17, 38, 13, 46, 10, 43, 17, 36, 19);
      ln(c, 15, 10, 24, 18, 2, "#e2b85b"); ln(c, 45, 11, 36, 18, 2, "#f0d18b");
      rc(c, "#d8c9a3", 29, 48, 6, 2); rc(c, red, 30, 40, 4, 4);
      ln(c, 18, 12, 24, 14, 1, "#d86c76"); ln(c, 43, 13, 38, 15, 1, "#d86c76");
      rc(c, "#ffd86a", 30, 23, 4, 2);
    } else {
      ln(c, 32, 54, 32, 17, 6, dark); ln(c, 32, 52, 32, 19, 2, "#9b7842");
      pg(c, "#35232d", 30, 20, 22, 14, 26, 6, 32, 11, 38, 6, 42, 14, 34, 20);
      pg(c, "#d1a94c", 31, 18, 24, 14, 27, 8, 32, 12, 37, 8, 40, 14, 33, 18);
      rc(c, red, 30, 40, 4, 4); rc(c, "#f0d18b", 30, 48, 4, 2);
    }
  });
}

const gt = o => spr("g" + o, c => {
  rc(c, "#2c2228", 12, 14, 40, 48); rc(c, "#c9a227", 12, 14, 40, 3);
  c.fillStyle = o ? "#ffd86a" : "#0a0508";
  c.beginPath(); c.moveTo(22, 62); c.lineTo(22, 34); c.quadraticCurveTo(32, 12, 42, 34); c.lineTo(42, 62); c.fill();
});
const orb = () => spr("orb", c => { c.fillStyle = "#c22"; c.beginPath(); c.arc(32, 52, 7, 0, 7); c.fill(); rc(c, "#f88", 29, 48, 3, 3); });
const coin = () => spr("coin", c => { c.fillStyle = "#e0b030"; c.beginPath(); c.arc(32, 54, 5, 0, 7); c.fill(); rc(c, "#fff4a8", 30, 51, 2, 2); });
const fl = f => spr("fl" + f, c => { pg(c, "#ff5a2a", 25, 62, 32, 32 + f * 4, 39, 62); pg(c, "#ffd86a", 29, 62, 32, 46 + f * 3, 35, 62); });

const prp = kind => spr("prp_" + kind, c => {
  if (kind === "urn") {
    pg(c, "#4d352d", 24, 60, 22, 46, 26, 39, 38, 39, 42, 46, 40, 60);
    rc(c, "#c9a227", 25, 42, 14, 2); rc(c, "#7a5343", 27, 36, 10, 3);
  } else if (kind === "brazier") {
    ln(c, 24, 60, 28, 44, 3, "#3c3238"); ln(c, 40, 60, 36, 44, 3, "#3c3238");
    pg(c, "#544149", 21, 44, 43, 44, 38, 50, 26, 50);
    pg(c, "#ff6028", 25, 43, 32, 29, 39, 43); pg(c, "#ffd86a", 29, 43, 32, 34, 35, 43);
  } else if (kind === "chest") {
    rc(c, "#4a2a1a", 18, 44, 28, 16); rc(c, "#c9a227", 18, 44, 28, 3); rc(c, "#c9a227", 30, 46, 4, 6);
  } else {
    pg(c, "#7e7266", 20, 60, 26, 48, 34, 47, 44, 60);
    rc(c, "#d8c9a3", 27, 50, 5, 4); rc(c, "#d8c9a3", 33, 54, 7, 2);
  }
});

function mkB(i, m, t, form = 1, skin = 0) {
  const d = { ...BD[i] };
  if (skin === 1) { d.c = "#51234b"; d.a = "#ff9ebf"; }
  if (skin === 2) { d.c = "#36204f"; d.a = "#c8a8ff"; }
  if (i === 7 && form >= 2) { d.c = "#80621b"; d.a = "#fff0a0"; d.arms = 4; }
  if (i === 9 && form >= 3) { d.c = "#541018"; d.a = "#ff5265"; d.hr = 2; d.s = 1.72; }
  if (i === 17 && form >= 2) { d.c = "#38060d"; d.a = "#ff3022"; d.k = "b"; d.h = 3; d.t = 2; d.hr = 2; d.s = 2; }

  return spr("B" + i + "-" + form + "-" + skin + m + t, c => {
    const o = pz(m === "walk" ? "walk" : m === "atk" ? "atk" : "idle", t / 8);
    const K = d.c, A = d.a, wu = m === "wu", ak = m === "atk", b = d.k === "b", hy = (b ? 42 : 44) + o.bob, sw = Math.sin(t * 0.8);
    if (d.w) {
      pg(c, K, 28, hy - 24, 4, hy - 40 + sw * 4, 8, hy - 12, 26, hy - 8);
      pg(c, K, 36, hy - 24, 60, hy - 40 + sw * 4, 56, hy - 12, 38, hy - 8);
    }
    if (d.t) {
      ln(c, b ? 10 : 24, hy - 4, 3, hy - 18 + sw * 3, 3, K);
      if (d.t > 1) { c.fillStyle = A; c.beginPath(); c.arc(3, hy - 20 + sw * 3, 3, 0, 7); c.fill(); }
    }
    if (b) {
      for (const [x, a] of [[17, o.b], [23, o.f], [41, o.f], [47, o.b]]) leg(c, x, hy, 20, a, 6, K);
      pg(c, K, 10, hy - 14, 52, hy - 14, 54, hy + 2, 8, hy + 2);
    } else {
      leg(c, 28, hy, 18, o.b, 6, K); leg(c, 36, hy, 18, o.f, 6, K);
      const hm = d.r ? hy + 14 : hy;
      pg(c, K, 20, hm, 44, hm, 38, hy - 26, 26, hy - 26);
    }
    if (d.u) pg(c, K, 40, hy - 14, 54, hy - 14, 50, hy - 38, 42, hy - 38);
    rc(c, A, b ? 12 : 22, hy - 8, b ? 38 : 20, 3);
    const fy = b ? (d.u ? hy - 36 : hy - 20) : hy - 32, fx = b ? (d.u ? 46 : 52) : 34;
    for (let h = 0; h < d.h; h++) {
      const u = h - (d.h - 1) / 2;
      const x = d.h > 1 && !b ? fx + u * 9 : fx + (b ? Math.abs(u) * 2 : 0);
      const y = d.h > 1 && b ? fy + u * 12 : fy - (d.h > 1 ? (1 - Math.abs(u)) * 3 : 0);
      rc(c, K, x - 6, y - 6, 12, 12);
      if (b && !d.u) rc(c, K, x + 5, y - 1, 6, 5);
      if (d.blind) rc(c, "#171018", x - 5, y - 2, 10, 3);
      else rc(c, "#fc3", x + 1, y - 2, 3, 2);
      if (d.hr === 1 || d.hr === 2) for (const s of [-1, 1]) pg(c, "#d8c9a3", x + s * 6, y - 4, x + s * (d.hr === 2 ? 12 : 8), y - (d.hr === 2 ? 11 : 12), x + s * 2, y - 6);
      if (d.hr === 3) for (let q = -2; q < 3; q++) pg(c, "#c9a227", x + q * 2.5 - 1, y - 6, x + q * 2.5, y - 11, x + q * 2.5 + 1, y - 6);
      if (d.hr === 4) pg(c, K, x - 7, y + 6, x + 7, y + 6, x, y - 11);
      if (d.hr === 5) { rc(c, A, x - 6, y - 7, 12, 5); rc(c, "#c22", x - 1, y - 12, 3, 6); }
    }
    if (!b) {
      const hx = ak ? 53 : 49, hy2 = wu ? 14 : ak ? 34 + o.f * 4 : 32 + o.f * 2, tx = ak ? 61 : 57, ty = wu ? 0 : ak ? 44 + o.f * 5 : 56;
      ln(c, 40, 22, hx, hy2, 6, K);
      if (d.arms) for (const [x1, y1, x2, y2] of [[23, 20, 14, 31], [41, 20, 50, 31], [23, 29, 13, 43], [41, 29, 51, 43]]) {
        ln(c, x1, y1, x2, y2, 3, K); ln(c, x1, y1, x2, y2, 1, A); rc(c, A, x2 - 2, y2 - 1, 4, 4);
      }
      if (d.p === 1 || d.p === 2) {
        ln(c, hx, hy2, tx, ty, 2, "#8a6a40");
        if (d.p === 1) rc(c, A, tx - 4, ty - 2, 8, 4);
        else pg(c, A, tx - 4, ty - 5, tx + 4, ty - 5, tx, ty + 3);
      }
      if (d.p === 3) { c.fillStyle = A; c.beginPath(); c.arc(hx + 2, hy2 + 6, 6, 0, 7); c.fill(); }
      if (d.p === 4) { // Homer's golden lyre / scroll
        c.strokeStyle = "#e2b85b"; c.lineWidth = 2; c.beginPath(); c.arc(hx + 2, hy2 - 2, 6, 0, Math.PI); c.stroke();
        ln(c, hx - 3, hy2 - 2, hx - 3, hy2 - 9, 1.5, "#f0d18b");
        ln(c, hx + 7, hy2 - 2, hx + 7, hy2 - 9, 1.5, "#f0d18b");
        ln(c, hx + 2, hy2 - 8, hx + 2, hy2 + 3, 1, "#fff4c2");
      }
      if (d.p === 5) { // Virgil's tome & laurel staff
        ln(c, hx, hy2 + 8, hx + 4, hy2 - 14, 2, "#8a6a40");
        rc(c, "#7a1818", hx - 3, hy2 + 2, 7, 9); rc(c, "#c9a227", hx - 3, hy2 + 2, 7, 2);
        rc(c, "#5cb864", hx + 2, hy2 - 16, 4, 4);
      }
    }
  });
}

function dV() {
  const f = (tm / 10 | 0) & 3, sway = [0, 1, 0, -1][f], bob = [0, -1, 0, 1][f];
  const s = spr("V" + f, c => {
    pg(c, "#d8d0a8", 22 + sway, 58, 42 - sway, 58, 38, 26 + bob, 26, 26 + bob);
    rc(c, "#2f6a3a", 24, 40 + bob, 16, 3); rc(c, "#a89868", 24, 56, 16, 2);
    ln(c, 26, 30 + bob, 20 - sway, 46, 5, "#d8d0a8");
    ln(c, 38, 30 + bob, 46 + (f === 2 ? 3 : 0), 40 - bob, 5, "#d8d0a8");
    rc(c, "#7a1818", 44 + (f === 2 ? 3 : 0), 37 - bob, 8, 10); rc(c, "#c9a227", 44 + (f === 2 ? 3 : 0), 37 - bob, 8, 2);
    c.fillStyle = "#c9a98a"; c.beginPath(); c.arc(32 + sway, 22 + bob, 7, 0, 7); c.fill();
    c.fillStyle = "#403126"; c.beginPath(); c.arc(32 + sway, 20 + bob, 7, Math.PI, 0); c.fill();
    c.strokeStyle = "#3a8a3a"; c.lineWidth = 2; c.beginPath(); c.arc(32 + sway, 22 + bob, 8, 3.4, 6); c.stroke();
    rc(c, "#ddd", 29 + sway, 27 + bob, 6, 4);
    ln(c, 26, 42 + bob, 38, 42 + bob, 1, "#e4d7b8");
  });
  X.globalAlpha = 0.14 + 0.04 * Math.sin(tm / 18); X.fillStyle = "#e0b030"; X.beginPath(); X.arc(vg.x, G - 24, 30, 0, 7); X.fill(); X.globalAlpha = 1;
  ds(s, vg.x, G + Math.sin(tm / 10) * 0.6, Math.sign(p.x - vg.x) || 1);
  X.fillStyle = "#e0b030"; X.font = "8px Cinzel,Georgia,serif"; X.textAlign = "center";
  X.fillText("Virgil", vg.x, G - 58);
}
