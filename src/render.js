let hudRX = 30, hintRX = 8;   // how far the text at the top right stands from the edge, in the game and in a scene (ui.js keeps both clear of the round buttons)
// Rendering pipeline: parallax circles, hazards, glow, sprites, passive slashes, HUD, epilogue, Bestiary preview
const DANTE_SCALE = 0.8;
const WEAPON_SCALE = { claw: 0.9, cleaver: 0.76, scythe: 0.8, spear: 0.86, whip: 0.9, greatsword: 0.72 };
const weaponScale = w => WEAPON_SCALE[w?.k] || 1;

function slot(x, y, w, l) {
  const swd = 164;
  const fragile = w && w.mu && w.u <= 2;
  X.fillStyle = "#080405b8";
  X.fillRect(x, y, swd, 23);
  X.strokeStyle = fragile && (tm & 8) ? "#e44" : "#c9a227";
  X.strokeRect(x + 0.5, y + 0.5, swd, 23);
  X.fillStyle = w ? w.c : "#555";
  X.fillRect(x + 3, y + 3, 3, 6);
  X.fillStyle = fragile ? "#ff8b7a" : "#d8c9a3";
  X.font = FONT(7.5);
  X.textAlign = "left";
  const label = w ? w.n : "empty";
  const maxChars = 25;
  X.fillText(l + " " + (label.length > maxChars ? label.slice(0, maxChars - 1) + "…" : label), x + 9, y + 9.5);
  if (w && w.ps && w.ps.length) {
    X.fillStyle = "#c8b89c";
    X.font = READ(7.4);
    X.fillText(w.ps.map(q => PS[q] + (q === "leech" ? "+" + Math.round((w.lc || 0) * 100) + "%" : "")).join(" · "), x + 9, y + 17.5);
  } else if (w && w.k === "sword") {
    X.fillStyle = "#c8b89c";
    X.font = READ(7.4);
    X.fillText(`DMG ${w.d.toFixed(1)} · Hit ${swHitRatePct()}% · LS ${swLsPct()[0]}%`, x + 9, y + 17.5);
  }
  if (w && w.mu && isFinite(w.mu)) {
    X.fillStyle = "#000";
    X.fillRect(x + 2, y + 20, swd - 4, 2);
    X.fillStyle = w.u / w.mu < 0.34 ? "#e33" : "#c9a227";
    X.fillRect(x + 2, y + 20, (swd - 4) * Math.max(0, w.u) / w.mu, 2);
  }
}

function ov(a, b) {
  X.fillStyle = "#000b"; X.fillRect(0, 0, W, H);
  grow(W / 2, 126, () => {
    X.textAlign = "center"; X.fillStyle = "#8a1c1c"; X.font = FONT(30);
    X.fillText(a, W / 2, 118, 350);
    X.fillStyle = "#d8c9a3"; X.font = READ(11);
    X.fillText(b, W / 2, 144, 350);
  });
}

// Argenti's Thorn Burst and Thorn Sweep: cracks glow where a root is coming, then a red thorny root bursts up. Looks only.
function drawThornRoot(o) {
  if (o.dl > 0) {
    const q = 1 - Math.min(1, o.dl / 54);
    X.save();
    glow(o.x, G - 4, 16 + q * 12, "#c01028", 0.5 + 0.3 * Math.sin(tm / 2));
    X.globalAlpha = 0.5 + 0.4 * q; X.fillStyle = "#e0364a"; X.fillRect(o.x - 0.7, G - 70, 1.4, 70);
    X.strokeStyle = "#ff5265"; X.lineWidth = 1; X.beginPath();
    for (const [dx, h] of [[-11, 3], [-5, 5 + q * 6], [2, 7 + q * 9], [9, 4 + q * 5]]) { X.moveTo(o.x, G - 1); X.lineTo(o.x + dx * 0.6, G - 2); X.lineTo(o.x + dx, G - h); }
    X.stroke();
    X.restore();
    return;
  }
  const u = Math.max(0, Math.min(1, o.l / 12, (o.n - o.l + 2) / 4)), top = 74 * u, sway = t => Math.sin(t * 7 + o.x) * 4 * t;
  X.save(); X.lineCap = "round"; X.lineJoin = "round";
  glow(o.x, G - 30, 44, "#c01028", 0.4 * u);
  for (const [dx, k, w] of [[-6, 0.55, 4], [6, 0.68, 4], [0, 1, 7]]) {   // two side shoots and the main root
    const h = top * k, at = t => [o.x + dx * (1 - t * 0.3) + sway(t), G - h * t];
    for (const [c, f] of [["#3a0610", 1], ["#9a1020", 0.62], ["#e0364a", 0.2]]) {   // tapering, segment by segment
      X.strokeStyle = c;
      for (let i = 0; i < 6; i++) { X.lineWidth = Math.max(0.6, w * f * (1 - i / 7)); X.beginPath(); X.moveTo(...at(i / 6)); X.lineTo(...at((i + 1) / 6)); X.stroke(); }
    }
    X.fillStyle = "#c02038";
    for (let i = 1; i < 5; i++) { const [x, y] = at(i / 5), s = i & 1 ? 1 : -1; X.beginPath(); X.moveTo(x, y - 3); X.lineTo(x + s * (w + 3), y - 5); X.lineTo(x, y + 2); X.fill(); }
  }
  X.restore();
}

function drawProjectile(o) {
  if (o.lc) { drawLucProj(o); return; }
  if (o.pk === "npk") { npProjDraw(o); return; }
  if (o.pk === "mdebris") { drawDebris(o); return; }
  if (o.pk === "cacid") { drawAcid(o); return; }
  if (o.pk === "pcoin") { drawPluCoin(o); return; }
  if (o.pk === "fbolt") { drawFurBolt(o); return; }
  if (o.pk === "gwave") { drawGerWave(o); return; }
  if (o.pk === "mfire") { malDrawFire(o); return; }
  if (o.pk === "adebris") { drawIceDebris(o); return; }
  if (o.pk === "ispike") { drawIceSpike(o); return; }
  if (o.pk === "awave") { drawIceWave(o); return; }
  if (o.pk === "aboulder") { drawIceBoulder(o); return; }
  if (o.pk === "mspike" || o.pk === "narrow") { drawVioProj(o); return; }
  if (o.pk === "alfire" || o.pk === "alcres") { alDrawProj(o); return; }
  const pk = o.pk || "flame";
  const hc = SET.hcProj;
  if (o.col) {
    if (o.pk === "hbolt") {
      if (o.dl > 0) {
        const lock = o.dl <= 16, pulse = 0.5 + 0.5 * Math.sin(tm / (lock ? 1.6 : 3.2)), q = Math.min(1, o.dl / 54);
        X.save();
        // a dark storm cloud gathers above the marked spot
        X.globalAlpha = 0.55 * (1 - q * 0.6); X.fillStyle = "#23232f";
        X.beginPath(); X.ellipse(o.x - 8, 14, 14, 6, 0, 0, 7); X.ellipse(o.x + 6, 11, 16, 7, 0, 0, 7); X.ellipse(o.x, 17, 20, 5, 0, 0, 7); X.fill();
        X.globalAlpha = 0.22 + 0.25 * pulse; X.fillStyle = lock ? "#fff6a8" : HOM_GOLD; X.beginPath(); X.ellipse(o.x, G - 2, 15, 4, 0, 0, 7); X.fill();
        X.globalAlpha = 0.95; X.strokeStyle = lock ? "#ffffff" : "#ffd84a"; X.lineWidth = lock ? 1.6 : 1;
        X.beginPath(); X.ellipse(o.x, G - 2, 15 * (0.35 + 0.65 * q), 4 * (0.35 + 0.65 * q), 0, 0, 7); X.stroke();
        if (lock) { X.globalAlpha = 0.35 + 0.3 * pulse; X.fillStyle = "#fff6a8"; X.fillRect(o.x - 1, 20, 2, G - 24); }
        X.restore();
      } else {
        const f = Math.max(0, o.l / 18), wd = 3 + 7 * f, seed = (o.x * 7 + o.l * 31) | 0;
        const pts = [[o.x + Math.sin(seed) * 3, 12]];
        for (let i = 1; i < 8; i++) pts.push([o.x + Math.sin(seed * (i + 1) * 1.7) * 9 * (i < 7 ? 1 : 0.2), 12 + (G - 12) * i / 7]);
        X.save(); X.lineJoin = "miter";
        for (const [lw, col, al] of [[wd * 2.4, "#ffd84a", 0.35 * f + 0.08], [wd, "#fff6a8", 1], [wd * 0.4, "#ffffff", 1]]) {
          X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = lw;
          X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]); X.stroke();
        }
        X.globalAlpha = 0.8 * f + 0.1; X.fillStyle = "#fff6a8"; X.beginPath(); X.ellipse(o.x, G - 2, 12 + 14 * f, 4, 0, 0, 7); X.fill();
        X.restore();
      }
      return;
    }
    if (o.pk === "vsmite") {
      if (o.dl > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(tm / 3), q = Math.min(1, o.dl / 40);
        X.save();
        X.globalAlpha = 0.22 + 0.2 * pulse; X.fillStyle = "#78b8ff"; X.beginPath(); X.ellipse(o.x, G - 2, 14, 3.5, 0, 0, 7); X.fill();
        X.globalAlpha = 0.9; X.strokeStyle = "#d4eaff"; X.lineWidth = 1; X.beginPath(); X.ellipse(o.x, G - 2, 14 * q, 3.5 * q, 0, 0, 7); X.stroke();
        X.globalAlpha = 0.25 + 0.3 * (1 - q); X.fillStyle = "#a8ccff"; X.fillRect(o.x - 1, 0, 2, G - 4);
        X.restore();
      } else {
        const f = Math.max(0, o.l / 16), wd = 6 + 14 * f;
        X.save();
        X.globalAlpha = 0.55 * f + 0.1; X.fillStyle = "#4a78d8"; X.fillRect(o.x - wd, 0, wd * 2, G);
        X.globalAlpha = 1; X.fillStyle = "#a8ccff"; X.fillRect(o.x - wd * 0.55, 0, wd * 1.1, G);
        X.fillStyle = "#ffffff"; X.fillRect(o.x - wd * 0.2, 0, wd * 0.4, G);
        X.fillStyle = "#d4eaff"; X.beginPath(); X.ellipse(o.x, G - 2, wd * 1.5, 4, 0, 0, 7); X.fill();
        X.restore();
      }
      return;
    }
    if (o.pk === "goldspike") {
      if (o.dl > 0) {
        X.fillStyle = "#e0b03044"; X.fillRect(o.x - 12, G - 6, 24, 6);
        X.fillStyle = "#ffe07a"; X.fillRect(o.x - 1, G - 70, 2, 70);
        X.fillStyle = "#fff4b8"; X.fillRect(o.x - 8 + ((o.dl * 3) % 16), G - 4, 2, 2);
      } else {
        const gk = Math.min(1, (34 - o.l) / 5), ht = 64 * gk;
        X.fillStyle = "#6a4a12"; X.beginPath(); X.moveTo(o.x - 11, G); X.lineTo(o.x - 2, G - ht); X.lineTo(o.x + 11, G); X.closePath(); X.fill();
        X.fillStyle = "#e0b030"; X.beginPath(); X.moveTo(o.x - 7, G); X.lineTo(o.x - 1, G - ht * 0.9); X.lineTo(o.x + 5, G); X.closePath(); X.fill();
        X.fillStyle = "#fff0a0"; X.fillRect(o.x - 3, G - ht * 0.6, 2, ht * 0.45);
      }
      return;
    }
    if (o.pk === "thornroot") { drawThornRoot(o); return; }
    const gore = o.pk === "gore";   // a geyser of the river of blood; otherwise a pillar of fire
    if (o.dl > 0) {
      const q = 1 - Math.min(1, o.dl / 54);
      glow(o.x, G - 4, 16 + q * 12, gore ? "#d01828" : "#ff5a2a", 0.5 + 0.3 * Math.sin(tm / 2));
      X.globalAlpha = 0.5 + 0.4 * q; X.fillStyle = gore ? "#e04050" : "#ff7a3a"; X.fillRect(o.x - 0.7, G - 70, 1.4, 70); X.globalAlpha = 1;
      X.fillStyle = gore ? "#ff9aa0" : "#ffd86a"; X.fillRect(o.x - 8 + ((o.dl * 3) % 16), G - 4, 2, 2);
    } else if (gore) {
      const u = Math.min(1, o.l / 12), top = 74 * u;
      for (const [w, c] of [[10, "#4a060c"], [7.4, "#9a1020"], [3.6, "#e03a44"]]) { X.fillStyle = c; X.beginPath(); X.moveTo(o.x - w, G); for (let i = 1; i <= 6; i++) X.lineTo(o.x - w * (1 - i * 0.07) + Math.sin(tm / 2 + i * 1.9) * 1.7, G - top * i / 6); X.quadraticCurveTo(o.x, G - top - 10, o.x + w * 0.58, G - top); for (let i = 5; i >= 0; i--) X.lineTo(o.x + w * (1 - i * 0.07) + Math.sin(tm / 2 + i * 1.9 + 2) * 1.7, G - top * i / 6); X.fill(); }
      if ((tm | 0) % 3 === 0) fx.push({ x: o.x + (R() - 0.5) * 8, y: G - top, vx: (R() - 0.5) * 3, vy: -R() * 2.4, l: 40, c: "#a11", k: "blood", m: 40, s: 1.2, a: 0 });
    } else {
      const u = Math.min(1, o.l / 12); for (let k = 0; k < 3; k++) flame(o.x + Math.sin(tm / 4 + k * 2) * 2, G + 1 - k * 20 * u, (46 - k * 7) * u, "fire", k * 4 + o.x);
      glow(o.x, G - 30, 60, "#ff7a2a", 0.5 * u);
    }
    return;
  }
  if (o.gv && o.rw > 12) {
    X.globalAlpha = 0.45; X.fillStyle = "#6c3"; X.beginPath(); X.arc(o.x, G - 8, o.rw, 0, 7); X.fill(); X.globalAlpha = 1;
    return;
  }
  X.save();
  if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; }
  if (pk === "vbolt") {
    X.save(); X.translate(o.x, o.y); X.rotate(Math.atan2(o.vy, o.vx));
    X.globalAlpha = 0.3; X.fillStyle = "#4a78d8"; X.beginPath(); X.ellipse(-7, 0, 11, 5, 0, 0, 7); X.fill();
    X.globalAlpha = 1;
    X.fillStyle = "#1f2f66"; X.beginPath(); X.moveTo(-9, 0); X.lineTo(-2, -5); X.lineTo(8, 0); X.lineTo(-2, 5); X.closePath(); X.fill();
    X.fillStyle = "#78b8ff"; X.beginPath(); X.moveTo(-6, 0); X.lineTo(-1, -3.2); X.lineTo(6, 0); X.lineTo(-1, 3.2); X.closePath(); X.fill();
    X.fillStyle = "#e6f3ff"; X.fillRect(-2, -1, 4, 2);
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.beginPath(); X.arc(0, 0, 9, 0, 7); X.stroke(); }
    X.restore();
  } else if (pk === "vwave") {
    const dir = Math.sign(o.vx) || 1;
    X.fillStyle = "#1f2f66"; X.beginPath(); X.moveTo(o.x - dir * 11, o.y + 4); X.quadraticCurveTo(o.x - dir * 2, o.y - 26, o.x + dir * 12, o.y - 1); X.lineTo(o.x + dir * 12, o.y + 4); X.closePath(); X.fill();
    X.fillStyle = "#78b8ff"; X.beginPath(); X.moveTo(o.x - dir * 7, o.y + 4); X.quadraticCurveTo(o.x - dir * 1, o.y - 16, o.x + dir * 8, o.y); X.lineTo(o.x + dir * 8, o.y + 4); X.closePath(); X.fill();
    X.fillStyle = "#e6f3ff"; X.fillRect(o.x - dir * 2 - 1, o.y - 6, 2, 8);
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.strokeRect(o.x - 11, o.y - 15, 23, 19); }
  } else if (pk === "goldchunk") {
    X.save(); X.translate(o.x, o.y); X.rotate(tm / 7);
    X.fillStyle = "#6a4a12"; X.beginPath(); X.moveTo(-8, 1); X.lineTo(-4, -8); X.lineTo(5, -9); X.lineTo(10, -1); X.lineTo(5, 8); X.lineTo(-5, 7); X.closePath(); X.fill();
    X.fillStyle = "#e0b030"; X.beginPath(); X.moveTo(-5.5, 0); X.lineTo(-2.5, -5.5); X.lineTo(3.5, -6); X.lineTo(6.5, -1); X.lineTo(3, 5); X.lineTo(-3, 4.5); X.closePath(); X.fill();
    X.fillStyle = "#fff0a0"; X.fillRect(-2, -4, 3, 2);
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.beginPath(); X.arc(0, 0, 10, 0, 7); X.stroke(); }
    X.restore();
  } else if (pk === "goldwave") {
    const dir = Math.sign(o.vx) || 1;
    X.fillStyle = "#8b6420"; X.beginPath(); X.moveTo(o.x - dir * 10, o.y + 4); X.quadraticCurveTo(o.x - dir * 2, o.y - 24, o.x + dir * 11, o.y - 1); X.lineTo(o.x + dir * 11, o.y + 4); X.closePath(); X.fill();
    X.fillStyle = "#ffe07a"; X.beginPath(); X.moveTo(o.x - dir * 6, o.y + 4); X.quadraticCurveTo(o.x - dir * 1, o.y - 14, o.x + dir * 7, o.y); X.lineTo(o.x + dir * 7, o.y + 4); X.closePath(); X.fill();
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.strokeRect(o.x - 10, o.y - 14, 21, 18); }
  } else if (pk === "coin" || o.gold) {
    X.fillStyle = "#8b6420"; X.beginPath(); X.arc(o.x, o.y, 7, 0, 7); X.fill();
    X.fillStyle = "#ffe07a"; X.fillRect(o.x - 2, o.y - 2, 4, 4);
    if (hc) X.stroke();
  } else if (pk === "ice") {
    X.fillStyle = "#9be2ff";
    X.beginPath(); X.moveTo(o.x - 6, o.y); X.lineTo(o.x, o.y - 4); X.lineTo(o.x + 8, o.y); X.lineTo(o.x, o.y + 4); X.closePath(); X.fill();
    if (hc) X.stroke();
  } else if (pk === "verse") {
    X.fillStyle = "#f2d68a"; X.fillRect(o.x - 6, o.y - 3, 12, 6);
    X.fillStyle = "#5a1a28"; X.fillRect(o.x - 4, o.y - 1, 8, 2);
    if (hc) X.strokeRect(o.x - 6, o.y - 3, 12, 6);
  } else if (pk === "arrow") {
    const dir = Math.sign(o.vx) || 1;
    X.strokeStyle = "#d8c9a3"; X.lineWidth = 2;
    X.beginPath(); X.moveTo(o.x - dir * 8, o.y); X.lineTo(o.x + dir * 8, o.y); X.stroke();
    X.fillStyle = "#ff5050"; X.fillRect(o.x + dir * 5, o.y - 2, 3, 4);
  } else if (pk === "flame") {
    const flicker = Math.sin(tm / 3 + o.x) * 1.5;
    X.save();
    X.translate(o.x, o.y);
    X.rotate(Math.atan2(o.vy, o.vx));
    X.globalAlpha = 0.24;
    X.fillStyle = "#ff391e";
    X.beginPath(); X.ellipse(-3, 0, 13, 9, 0, 0, 7); X.fill();
    X.globalAlpha = 1;
    X.fillStyle = "#9d2015";
    X.beginPath();
    X.moveTo(-12, 0); X.lineTo(-7, -4); X.lineTo(-8, -8 + flicker);
    X.lineTo(-2, -5); X.lineTo(3, -8); X.lineTo(9, -4);
    X.lineTo(11, 0); X.lineTo(8, 5); X.lineTo(2, 7);
    X.lineTo(-3, 5); X.lineTo(-8, 8 - flicker); X.lineTo(-7, 3); X.closePath();
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.stroke(); }
    X.fill();
    X.fillStyle = "#ff6425";
    X.beginPath();
    X.moveTo(-8, 0); X.lineTo(-3, -4); X.lineTo(1, -6 + flicker);
    X.lineTo(7, -3); X.lineTo(9, 0); X.lineTo(5, 4); X.lineTo(0, 5); X.lineTo(-5, 3); X.closePath();
    X.fill();
    X.fillStyle = "#ffd76a";
    X.beginPath(); X.ellipse(2, 0, 4, 3, 0, 0, 7); X.fill();
    X.fillStyle = "#fff3c2";
    X.fillRect(1, -1, 2, 2);
    X.restore();
  } else if (pk === "venom") {
    X.fillStyle = "#7ed957"; X.beginPath(); X.arc(o.x, o.y, 5, 0, 7); X.fill();
    X.fillStyle = "#d9ffaa"; X.fillRect(o.x - 1, o.y - 1, 2, 2);
    if (hc) X.stroke();
  } else if (pk === "thornarc") { // Argenti's red crescent wave slash, horns trailing
    X.save(); X.translate(o.x, o.y); X.rotate(Math.atan2(o.vy, o.vx)); X.scale(1.45, 1.45);
    const arc = (r, back, c) => { X.fillStyle = c; X.beginPath(); X.moveTo(-r * 0.55, -r); X.quadraticCurveTo(r * 1.25, 0, -r * 0.55, r); X.quadraticCurveTo(r * back, 0, -r * 0.55, -r); X.fill(); };
    X.globalAlpha = 0.28; X.translate(-7, 0); arc(16, 0.3, "#ff2a40"); X.translate(7, 0);
    X.globalAlpha = 1; arc(17, 0.3, "#5a0a14"); arc(15, 0.45, "#d01828"); arc(12, 0.75, "#ff5265");
    X.strokeStyle = "#ffd1d8"; X.lineWidth = 1; X.beginPath(); X.moveTo(-5, -11); X.quadraticCurveTo(14, 0, -5, 11); X.stroke();
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.beginPath(); X.arc(0, 0, 16, 0, 7); X.stroke(); }
    X.restore();
  } else if (pk === "argflat") {   // the red slash laid level: a long blade of light, its point leading
    X.save(); X.translate(o.x, o.y); X.scale(Math.sign(o.vx) || 1, 1);
    const blade = (tip, tail, h, mid, c) => { X.fillStyle = c; X.beginPath(); X.moveTo(tail, -h * 0.6); X.quadraticCurveTo(mid, -h * 1.5, tip, 0); X.quadraticCurveTo(mid, h * 1.5, tail, h * 0.6); X.quadraticCurveTo(mid * 0.3, 0, tail, -h * 0.6); X.fill(); };
    X.globalAlpha = 0.28; blade(10, -30, 4, -6, "#ff2a40");
    X.globalAlpha = 1; blade(19, -19, 5, 5, "#5a0a14"); blade(17, -15, 3.8, 5, "#d01828"); blade(15, -7, 2.4, 6, "#ff5265");
    X.strokeStyle = "#ffd1d8"; X.lineWidth = 1; X.beginPath(); X.moveTo(-9, -0.5); X.lineTo(14, 0); X.stroke();
    if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; X.beginPath(); X.ellipse(0, 0, 21, 7, 0, 0, 7); X.stroke(); }
    X.restore();
  } else if (pk === "blood") {
    X.fillStyle = "#b81828"; X.beginPath(); X.arc(o.x, o.y, o.rw > 9 ? 8 : 5, 0, 7); X.fill();
    X.fillStyle = "#ff7888"; X.fillRect(o.x - 2, o.y - 2, 3, 3);
    if (hc) X.stroke();
  } else {
    ds(fl((tm / 5 | 0) % 3), o.x, o.y + 6, 1);
  }
  if (o.ref) { X.strokeStyle = "#ffe07a"; X.lineWidth = 1.5; X.beginPath(); X.arc(o.x, o.y, 9, 0, 7); X.stroke(); }
  X.restore();
}

// Soft light around Virgil's tome while it is lit.
function virGlow(e, y, k, ox) {
  const nm = e.stagger > 0 ? "hurt" : e.am || "idle", tab = VR_P[nm] || VR_P.idle, fi = e.stagger > 0 ? 1 : e.af | 0, q = tab[((fi % tab.length) + tab.length) % tab.length];
  if (!q || !(q.bk[4] > 0)) return;
  const bx = e.x + ox + e.f * k * (26 + q.bk[0] - 32), by = y + k * (25 + q.bob + q.cr + q.bk[1] + 2 - 62), g = q.bk[4], sc = g > 1 ? 1.25 : 1, al = (e.al ?? 1);
  X.save();
  X.globalAlpha = (0.12 + 0.05 * Math.sin(tm / 4)) * (g > 1 ? 1.7 : 1) * al;
  X.fillStyle = "#78b8ff";
  X.beginPath(); X.arc(bx, by, 11 * k * sc, 0, 7); X.fill();
  X.globalAlpha *= 1.6; X.fillStyle = "#d4eaff";
  X.beginPath(); X.arc(bx, by, 5 * k * sc, 0, 7); X.fill();
  X.restore();
}

// Homer's runtime effects: pulses of light at the staff tip (lightning), the free hand (fire) and the raised hand (summon).
function homFx(e, y, k, ox) {
  if (!e.mv || e.stagger > 0) return;
  const pt = hmPts(e.am, e.af | 0), at = l => [e.x + ox + e.f * k * (l[0] - 32), y + k * (l[1] - 62)];
  const q = (HM_P[e.am] || HM_P.idle)[(e.af | 0) % (HM_P[e.am] || HM_P.idle).length];
  let c = null, r = 0, col = HOM_GOLD;
  if (e.mv === "bolt" && q.eg) { c = at(pt.tip); r = (q.eg > 1 ? 15 : 10) * k; }
  else if (e.mv === "fire" && q.fg) { c = at(pt.hand); r = (q.fg > 1 ? 11 : 7) * k; col = "#ff8a2a"; }
  else if (e.mv === "summon" && q.su) { c = at(pt.hand); r = (q.su > 1 ? 15 : 9) * k; col = HM_C.soul; }
  if (!c) return;
  X.save();
  X.globalCompositeOperation = "lighter";
  X.globalAlpha = 0.2 + 0.12 * Math.sin(tm / 2.2);
  X.fillStyle = col; X.beginPath(); X.arc(c[0], c[1] - 2, r, 0, 7); X.fill();
  X.globalAlpha = 0.28; X.fillStyle = "#ffffff"; X.beginPath(); X.arc(c[0], c[1] - 2, r * 0.38, 0, 7); X.fill();
  if (e.mv === "bolt") {
    X.globalAlpha = 0.9; X.strokeStyle = (tm & 2) ? "#ffffff" : HOM_GOLD; X.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = Math.sin((tm >> 1) * 7.1 + i * 2.3) * 3.14, l = r * (0.9 + 0.5 * Math.abs(Math.sin((tm >> 1) + i)));
      X.beginPath(); X.moveTo(c[0], c[1] - 2);
      X.lineTo(c[0] + Math.cos(a) * l * 0.5 + 2, c[1] - 2 + Math.sin(a) * l * 0.5 - 2);
      X.lineTo(c[0] + Math.cos(a) * l, c[1] - 2 + Math.sin(a) * l); X.stroke();
    }
  }
  X.restore();
}

// Dante's electrocution: a flickering yellow aura and jagged arcs leaping off him while he is stunned.
function dShock() {
  if (!(p.shock > 0)) return;
  X.save();
  X.globalCompositeOperation = "lighter";
  X.globalAlpha = 0.22 + 0.2 * ((tm >> 1) & 1);
  X.fillStyle = HOM_GOLD; X.beginPath(); X.ellipse(p.x, p.y - 24, 13, 27, 0, 0, 7); X.fill();
  X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; X.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const h = Math.sin((tm >> 1) * 12.9 + i * 78.2), a = h * 3.14 + i * 1.26, y0 = p.y - 10 - i * 8;
    X.strokeStyle = (i + (tm >> 1)) & 1 ? "#ffffff" : HOM_GOLD;
    X.beginPath(); X.moveTo(p.x + Math.cos(a) * 6, y0);
    X.lineTo(p.x + Math.cos(a) * 12 + h * 3, y0 - 3 + Math.sin(a) * 3);
    X.lineTo(p.x + Math.cos(a) * 9 - h * 2, y0 + 2 + Math.sin(a) * 4);
    X.lineTo(p.x + Math.cos(a) * 19, y0 - 1 + Math.sin(a) * 9); X.stroke();
  }
  X.restore();
}

// Cleopatra's runtime effects: the extended whip (crack sweep, snare line to the caught player) and the seduction haze and hearts.
function cleHand(e) {   // where her whip hand is, in the same flat coordinates as e.x / e.y
  const tab = CL_P[e.stagger > 0 ? "hurt" : e.am || "idle"] || CL_P.idle, fi = e.stagger > 0 ? 1 : e.af | 0, q = tab[((fi % tab.length) + tab.length) % tab.length], h = clPts(q).hand;
  return [e.x + e.f * (h[0] - 30), e.y + (h[1] - 62), q.coil > 0.6];
}
// The lash at one moment of a move, as two control points and a tip, each [ahead of her, above the floor]; null when it hangs in her hand
function cleLashAt(e, mv, mi, u, h) {
  const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, mix = (a, b, v) => a + (b - a) * v;
  const pt = (A, B, v) => A.map((a, i) => [mix(a[0], B[i][0], v), mix(a[1], B[i][1], v)]);
  const [hx, hy] = h;
  const trail = [[hx - 14, hy + 4], [hx - 22, 2], [hx - 34, 2]];                       // drawn back, the end on the floor
  const over = [[hx - 8, hy + 30], [hx + 16, hy + 36], [hx - 14, hy + 16]];           // thrown over her shoulder
  const flat = r => [[hx + r * 0.33, hy + 2], [hx + r * 0.66, hy + 1], [r, hy]];       // cracked out, level
  const curl = [[hx + 30, hy + 20], [hx + 56, hy + 34], [hx + 26, hy + 26]];
  const coil = [[hx + 9, hy - 8], [hx + 8, 10], [hx + 2, 2]];
  const throwTo = (v, r) => v < 0.5 ? pt(trail, over, sm(v * 2)) : pt(over, flat(r), sm(v * 2 - 1));
  if (mv === "whiplash") {
    if (mi === 0) return pt(coil, trail, sm(u));
    if (mi === 1) return throwTo(u, 104);
    if (mi === 2) return u < 0.25 ? flat(104) : pt(flat(104), curl, sm((u - 0.25) / 0.5));
    if (mi === 3) return u < 0.5 ? pt(curl, [[hx + 40, hy + 16], [hx + 80, hy + 22], [96, hy + 16]], sm(u * 2)) : pt([[hx + 40, hy + 16], [hx + 80, hy + 22], [96, hy + 16]], flat(104), sm(u * 2 - 1));
    if (u < 0.4) return pt(flat(104), [[hx - 2, hy + 1], [-6, hy - 1], [-36, hy - 4]], sm(u / 0.4));   // dragged back past her
    return pt([[hx - 2, hy + 1], [-6, hy - 1], [-36, hy - 4]], coil, sm((u - 0.4) / 0.6));
  }
  if (mv === "snare") {
    if (mi === 0) return u < 0.45 ? pt(coil, trail, sm(u / 0.45)) : u < 0.7 ? trail : throwTo((u - 0.7) / 0.3, 128);
    if (p.grab && p.grab.e === e) return null;   // she has him: drawn to Dante instead
    const floor = [[hx + 10, hy], [28, 16], [34, 2]];
    if (e.whiff) return mi === 5 ? pt(flat(128), coil, sm(u)) : flat(128);
    return mi === 4 ? floor : pt(floor, coil, sm(u));
  }
  if (mv === "aspstrike") {
    const slam = [[hx + 14, hy + 12], [hx + 26, 14], [46, 1]];
    if (mi === 0) return u < 0.3 ? pt(coil, trail, sm(u / 0.3)) : u < 0.75 ? pt(trail, over, sm((u - 0.3) / 0.45)) : pt(over, slam, sm((u - 0.75) / 0.25));
    if (mi === 1) return slam;
    return pt(slam, coil, sm(mi === 2 ? e.mt / 24 : 1));
  }
  return null;
}

function cleSerpents() {
  for (const e of en) {
    const s = e.cle && !e.dead && e.snk; if (!s) continue;
    const f = s.f, rise = s.st === "race" ? 0 : s.st === "rear" ? Math.min(1, s.t / 8) : 1, hit = s.st === "strike" ? Math.min(1, s.t / 4) : 0, sink = s.st === "strike" ? Math.max(0, (s.t - 9) / 6) : 0;
    const P = i => {   // segment i, counted from the head
      const x = s.x - f * i * 4.4, up = Math.max(0, 1 - i / 6), h = (rise * 20 + hit * 32) * up * up * (1 - sink);
      return [x + f * (hit * 14 * up - rise * (1 - hit) * 5 * up), G - lift(x) - 3 - h + (rise ? 0 : Math.sin(tm * 0.6 - i * 0.9) * 2.6)];
    };
    X.save(); X.lineCap = "round"; X.globalAlpha = 1 - sink;
    glow(P(1)[0], P(1)[1], 20 + hit * 10, "#b8ff5a", 0.4 * (1 - sink));
    for (const [col, w] of [["#16240c", 7], ["#7fb83a", 4.6], ["#e8ffa0", 1.4]]) for (let i = 11; i > 0; i--) { const a = P(i), b = P(i - 1); X.strokeStyle = col; X.lineWidth = w * (1 - i / 16); X.beginPath(); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.stroke(); }
    const [x, y] = P(0); X.fillStyle = "#16240c"; X.beginPath(); X.ellipse(x + f * 2, y, 5.6, 3.8, -f * hit * 0.9, 0, 7); X.fill();
    X.fillStyle = "#a8e050"; X.beginPath(); X.ellipse(x + f * 2, y, 4.4, 2.7, -f * hit * 0.9, 0, 7); X.fill();
    X.fillStyle = "#ff3048"; X.fillRect(x + f * 3.4 - 0.7, y - 1.6, 1.4, 1.4);
    if (rise > 0.5) { X.strokeStyle = "#fff4d0"; X.lineWidth = 0.8; X.beginPath(); X.moveTo(x + f * 6, y); X.lineTo(x + f * 8, y + 3); X.moveTo(x + f * 4, y + 1); X.lineTo(x + f * 5, y + 4); X.stroke(); }
    if (s.st === "rear") { X.fillStyle = "#ffd86a"; X.font = FONT(10, 1); X.textAlign = "center"; X.fillText("!", x, y - 12); }
    X.restore();
  }
}
function cleBubble(e) {
  const l = e.line; if (!l || tm >= l.until || tm < l.at) return;
  X.save(); X.globalAlpha = Math.min(1, (l.until - tm) / 15, (tm - l.at + 1) / 6); X.font = FONT(7.5); X.textAlign = "center";
  const x = Math.max(cam + 60, Math.min(cam + W - 60, e.x));
  X.lineWidth = 2.4; X.lineJoin = "round"; X.strokeStyle = "#0a0406e0"; X.strokeText(l.t, x, e.y - 70); X.fillStyle = "#ffd0e4"; X.fillText(l.t, x, e.y - 70); X.restore();
}
function drawHeart(x, y, s, col) {
  X.fillStyle = col;
  X.beginPath(); X.arc(x - s * 0.5, y - s * 0.3, s * 0.55, 0, 7); X.arc(x + s * 0.5, y - s * 0.3, s * 0.55, 0, 7); X.fill();
  X.beginPath(); X.moveTo(x - s * 1.02, y - s * 0.05); X.lineTo(x + s * 1.02, y - s * 0.05); X.lineTo(x, y + s * 1.05); X.closePath(); X.fill();
}

// Everything here is inside onLand(e.x): up(x) re-seats a point that belongs to another part of the hill
function cleFx(e, y, k, ox) {
  const [hx, hy, coiled] = cleHand(e), up = x => lift(e.x) - lift(x);
  X.save(); X.lineCap = "round";
  const strokeLash = (pts, alpha, col, lw) => {
    const [c1, c2, t] = pts.map(q => { const x = e.x + e.f * q[0]; return [x, G - q[1] + up(x)]; });
    X.globalAlpha = alpha; X.strokeStyle = col; X.lineWidth = lw; X.beginPath(); X.moveTo(hx, hy); X.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], t[0], t[1]); X.stroke();
    return t;
  };
  if (e.mv && e.mv !== "seduce" && !(e.stagger > 0) && !coiled) {
    const h = [e.f * (hx - e.x), G - hy], u = Math.min(1, (e.mt + 1) / (e.du || 1)), now = cleLashAt(e, e.mv, e.mi, u, h);
    if (now) {
      const fast = (e.mv === "whiplash" && (e.mi === 1 || e.mi === 3 || (e.mi === 4 && u < 0.45))) || (e.mv !== "whiplash" && e.mi === 0 && u > 0.7);
      if (fast) for (let i = 4; i >= 1; i--) { const was = cleLashAt(e, e.mv, e.mi, Math.max(0, u - i * 0.09), h); if (was) strokeLash(was, 0.28 - i * 0.05, "#e8a0c8", 3.4 - i * 0.4); }   // the trail
      strokeLash(now, 1, "#1c0f20", 2.6); const t = strokeLash(now, 1, "#9a6a98", 1);
      if (e.mv === "whiplash" && ((e.mi === 2 && e.mt < 5) || (e.mi === 4 && e.mt < 5))) { X.globalAlpha = 1 - e.mt / 5; X.fillStyle = "#fff4d0"; X.fillRect(t[0] - 7, t[1] - 0.7, 14, 1.4); X.fillRect(t[0] - 0.7, t[1] - 7, 1.4, 14); }
    } else if (!(p.grab && p.grab.e === e)) strokeLash([[h[0] + 6, h[1] - 10], [h[0] + 6, 8], [h[0], 2]], 1, "#35203a", 1.4);
  }
  if (p.grab && p.grab.e === e && p.grab.snare) {   // wraps round him, draws tight, lifts and drags him down
    const tx = p.x, ty = p.y - 22 + up(p.x), wrap = e.mi <= 1 ? Math.min(1, (e.mt + 1) / (e.du || 1)) : 1, slack = e.mi <= 1 ? (1 - wrap) * 14 : 0, buzz = e.mi === 2 ? Math.sin(tm * 2.3) * 1.2 * Math.max(0, 1 - e.mt / 10) : 0;
    for (const [col, lw] of [["#1c0f20", 2.6], ["#b83c58", 1]]) {
      X.globalAlpha = 1; X.strokeStyle = col; X.lineWidth = lw; X.beginPath(); X.moveTo(hx, hy); X.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 + slack + buzz, tx, ty); X.stroke();
      for (let i = 0; i < 3; i++) { const a = Math.max(0, Math.min(1, wrap * 3 - i)); if (!a) continue; X.beginPath(); X.ellipse(tx, ty - 6 + i * 6, 8 - (e.mi >= 2 ? 1.5 : 0), 2.6, 0.12, 0, a * 6.283); X.stroke(); }
    }
  }
  if (e.mv === "seduce") {
    const charmed = p.grab && p.grab.e === e && p.grab.sed, ramp = e.mi === 0 ? Math.min(1, e.mt / 30) : 1;
    X.globalAlpha = (0.1 + 0.05 * Math.sin(tm / 5)) * ramp; X.fillStyle = "#ff3a8c";
    X.beginPath(); X.arc(e.x, y - 26 * k, (30 + (tm % 40)) * k * 0.9, 0, 7); X.fill();
    X.globalAlpha = 0.45 * ramp;
    for (let i = 0; i < 6; i++) {
      const t = ((tm * 0.8 + i * 23) % 70) / 70, a = i * 1.05 + tm / 30;
      const bx = e.x + Math.cos(a) * 16 * k, by = y - 12 * k - t * 56 * k;
      drawHeart(bx, by, 2.4 * (1 - t * 0.5), i & 1 ? "#ff7ab8" : "#ffc2dc");
    }
    if (charmed) {
      X.globalAlpha = 0.8;
      for (let i = 0; i < 5; i++) {
        const t = ((tm * 1.2 + i * 17) % 60) / 60;
        drawHeart(e.x + (p.x - e.x) * t, y - 34 * k + (p.y - 30 - (y - 34 * k)) * t + Math.sin(t * 9 + i) * 3, 2.6, "#ff7ab8");
      }
      for (let i = 0; i < 4; i++) drawHeart(p.x + Math.cos(tm / 14 + i * 1.57) * 11, p.y - 40 + Math.sin(tm / 9 + i * 1.57) * 4, 2.2, "#ff9ac8");
    }
  }
  X.restore();
}

// Argenti's runtime effects: parry tell, extended thorn-blade lash, coil lane and tether, dash streak.
function argDraw(e, y, front) {
  const hx = e.x + e.f * 14, hy = y - 34;
  if (!front) {
    if (e.mv === "coil" && e.mi < 2) { // red lane: the coil's reach
      const reach = 190, a = 0.16 + 0.12 * Math.sin(tm / 2);
      X.save(); X.globalAlpha = a; X.fillStyle = "#ff2a40";
      X.fillRect(Math.min(e.x, e.x + e.f * reach), G - 46, reach, 46);
      X.globalAlpha = 0.7; X.fillStyle = "#ff6070";
      X.fillRect(e.x + e.f * reach - (e.f > 0 ? 2 : 0), G - 46, 2, 46);
      X.restore();
    }
    if (e.afx) { X.save(); X.globalAlpha = 0.5; X.fillStyle = e.a || "#c22"; for (let i = 1; i < 5; i++) X.fillRect(e.x - e.f * (10 + i * 9), y - 40 + i * 2, 8, 2); X.restore(); }
    return;
  }
  const z = e.az;
  if (z) {
    const k = 1 - z.t / z.tot;
    X.save(); X.lineCap = "round";
    let tx, ty, cx, cy;
    if (z.aim) { tx = hx + (z.aim[0] - hx) * Math.min(1, k * 2.4); ty = hy + (z.aim[1] - hy) * Math.min(1, k * 2.4); cx = (hx + tx) / 2; cy = Math.min(hy, ty) - 22 * (1 - k); }
    else if (z.coil) { tx = hx + e.f * z.reach * Math.min(1, k * 2.2); ty = hy + 10; cx = (hx + tx) / 2; cy = hy - 14 * (1 - k); }
    else { const an = z.a0 + (z.a1 - z.a0) * k; tx = hx + e.f * Math.cos(an) * z.reach; ty = hy + Math.sin(an) * z.reach * 0.55 + 12; cx = (hx + tx) / 2; cy = hy - 20; }
    X.globalAlpha = 0.9 * (1 - k * 0.5);
    X.strokeStyle = "#5a0a14"; X.lineWidth = 4; X.beginPath(); X.moveTo(hx, hy); X.quadraticCurveTo(cx, cy, tx, ty); X.stroke();
    X.strokeStyle = "#ff5265"; X.lineWidth = 2; X.beginPath(); X.moveTo(hx, hy); X.quadraticCurveTo(cx, cy, tx, ty); X.stroke();
    X.fillStyle = "#ffd1d8"; for (let i = 1; i < 6; i++) { const t = i / 6, u = 1 - t; X.fillRect(u * u * hx + 2 * u * t * cx + t * t * tx - 1, u * u * hy + 2 * u * t * cy + t * t * ty - 1, 2, 2); }
    X.restore();
  }
  if (p.grab && p.grab.e === e && p.grab.coil) { // the coil holding Dante
    const px = p.x, py = p.y - 22;
    X.save(); X.lineCap = "round"; X.strokeStyle = "#5a0a14"; X.lineWidth = 4;
    X.beginPath(); X.moveTo(hx, hy); X.quadraticCurveTo((hx + px) / 2, hy + 12 + Math.sin(tm / 3) * 3, px, py); X.stroke();
    X.strokeStyle = "#ff5265"; X.lineWidth = 2; X.stroke();
    for (let i = 0; i < 3; i++) { X.beginPath(); X.ellipse(px, py - 10 + i * 10, 11, 4, 0, 0, 7); X.strokeStyle = i % 2 ? "#c22" : "#ff5265"; X.lineWidth = 2; X.stroke(); }
    X.restore();
  }
  if (e.pfx > 0) { // parry indicator: a shield-ring and PARRY tag, for a short time
    const a = Math.min(1, e.pfx / 10), pul = 1 + 0.12 * Math.sin(tm / 2);
    X.save(); X.globalAlpha = a;
    X.strokeStyle = (tm & 4) ? "#9fe4ff" : "#ffffff"; X.lineWidth = 2;
    X.beginPath(); X.arc(e.x + e.f * 6, y - 30, 24 * pul, e.f > 0 ? -1.2 : Math.PI - 1.2, e.f > 0 ? 1.2 : Math.PI + 1.2); X.stroke();
    X.globalAlpha = a * 0.25; X.fillStyle = "#9fe4ff"; X.beginPath(); X.arc(e.x, y - 30, 22, 0, 7); X.fill();
    X.globalAlpha = a; X.fillStyle = "#cfefff"; X.font = FONT(7); X.textAlign = "center";
    if (e.arg === 3) { // Violence: a bolder tag and a white glint off the blade, so the short tell is not missed
      X.font = FONT(10, 1); inkText("PARRY", e.x, y - e.h - 20);
      const gx = e.x + e.f * 16, gy = y - 30, r = 6 + 7 * a * pul;
      X.fillStyle = "#ffffff"; X.beginPath();
      for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, q = i & 1 ? r * 0.22 : r; X.lineTo(gx + Math.cos(an) * q, gy + Math.sin(an) * q); }
      X.fill();
    } else X.fillText("PARRY", e.x, y - e.h - 20);
    X.restore();
  }
}

function bossArrival(e, y) {
  if (!e.boss || e.arrivalAt == null) return;
  const age = tm - e.arrivalAt;
  if (age < 0 || age > 108) return;
  const ci = e.bi / 2 | 0, color = e.a || BD[e.bi]?.c || CI[ci]?.[2] || "#c9a227";
  const t = age / 108, ease = 1 - Math.pow(1 - Math.min(1, t * 1.35), 3);
  const alpha = (1 - t) * (SET.flashRed ? 0.46 : 0.62), radius = 12 + ease * (e.w * 1.25 + 36);
  const x = e.x, cy = y - e.h * 0.47, phase = tm * 0.045 + e.bi * 0.7;
  X.save(); X.globalAlpha = alpha;
  const glow = X.createRadialGradient(x, cy, 2, x, cy, radius * 1.5);
  glow.addColorStop(0, color + "aa"); glow.addColorStop(0.5, color + "38"); glow.addColorStop(1, color + "00");
  X.fillStyle = glow; X.beginPath(); X.ellipse(x, cy, radius * 0.9, radius * 1.25, 0, 0, Math.PI * 2); X.fill();
  X.translate(x, cy); X.rotate(phase * (ci % 2 ? -1 : 1));
  X.strokeStyle = color; X.lineWidth = ci === 8 ? 1.5 : 1;
  X.setLineDash(ci === 2 || ci === 7 ? [2, 3] : []);
  if (ci === 0 || ci === 5) {
    X.beginPath(); X.arc(0, 0, radius * (0.52 + Math.sin(tm / 5) * 0.025), -0.35, Math.PI * 1.45); X.stroke();
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; X.beginPath(); X.moveTo(Math.cos(a) * radius * 0.55, Math.sin(a) * radius * 0.55); X.lineTo(Math.cos(a) * radius * 0.7, Math.sin(a) * radius * 0.7); X.stroke(); }
  } else if (ci === 1 || ci === 3) {
    for (let i = 0; i < 3; i++) { const r = radius * (0.34 + i * 0.16); X.beginPath(); X.ellipse(0, 0, r, r * (ci === 1 ? 0.25 : 0.48), phase * (i % 2 ? 1 : -1), 0, Math.PI * 2); X.stroke(); }
  } else if (ci === 2 || ci === 7) {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; X.beginPath(); X.arc(Math.cos(a) * radius * 0.48, Math.sin(a) * radius * 0.48, Math.max(2, radius * 0.13), phase + a, phase + a + Math.PI * 1.25); X.stroke(); }
  } else {
    const sides = ci === 8 ? 6 : 4;
    X.beginPath(); for (let i = 0; i <= sides; i++) { const a = i * Math.PI * 2 / sides, r = radius * (i % 2 ? 0.47 : 0.66); if (!i) X.moveTo(Math.cos(a) * r, Math.sin(a) * r); else X.lineTo(Math.cos(a) * r, Math.sin(a) * r); } X.stroke();
    for (let i = 0; i < 4; i++) { const a = phase + i * Math.PI / 2, r = radius * (0.62 + (i % 2) * 0.12); X.fillStyle = color; X.fillRect(Math.cos(a) * r - 1, Math.sin(a) * r - 1, 2, 2); }
  }
  X.restore();
}

function dE(e) {
  if (Math.abs(e.x - cam - W / 2) > W / 2 + 70) return;
  if (e.lcl) { lucCloneDraw(e); return; }
  if (e.nx && !e.boss) { npcDraw(e); return; }
  if (e.ach) { achDraw(e); return; }
  if (e.cai) { caiDraw(e); return; }
  if (e.alx) { alDraw(e); return; }
  if (e.cae) { caeDraw(e); return; }
  const y = e.y - (e.fy ? e.fy + Math.sin(tm / 15 + e.x) * 3 : 0) | 0;
  bossArrival(e, y);
  const luc = e.boss && e.luc, ant = e.boss && e.ant, mal = e.boss && e.mal, ger = e.boss && e.ger, fur = e.boss && e.fur, cer = e.boss && e.cer, min = e.boss && e.min, arg = e.boss && e.arg, mid = e.boss && e.mid, hom = e.boss && e.hom, vir = e.boss && e.vir, cle = e.boss && e.cle, plu = e.boss && e.plu;
  if (arg) argGone(e);
  if (arg && e.hid) return;
  if (e.boss && (e.mnt || e.nes)) { vioDraw(e); return; }
  const k = luc ? LC_K : ant ? AN_K : mal ? MAL_K : ger ? GER_K : fur ? FU_K : cer ? CB_K : plu ? PL_K : min ? MN_K : arg ? 1 : hom ? 1.3 : vir ? 1.3 : cle ? 1 : mid ? (e.mid === 2 ? 1.22 : 1.18) : e.boss ? BD[e.bi].s : 1;
  const anim = e.m === "walk" ? 5 : 11;
  const fr = ((tm + (e.x | 0)) / anim | 0) & 7;
  if (e.boss && e.wu > 0 && !(e.stagger > 0)) {
    // Shape-based warning under every boss reinforces the guardian's existing bespoke wind-up.
    const radius = Math.max(13, e.w * 0.78), fade = SET.flashRed ? 0.62 : 0.68 + Math.sin(tm * 0.7) * 0.12;
    const warning = SET.hcProj ? "#ffffff" : "#ff7048";
    X.save(); X.globalAlpha = fade; X.lineWidth = 1.5; X.strokeStyle = warning;
    X.setLineDash([4, 3]); X.beginPath(); X.ellipse(e.x, G - 3, radius, 4, 0, 0, Math.PI * 2); X.stroke();
    X.setLineDash([]); X.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = tm * 0.045 + i * Math.PI * 2 / 3, x0 = e.x + Math.cos(a) * (radius - 3), y0 = G - 3 + Math.sin(a) * 2.5;
      X.beginPath(); X.moveTo(x0, y0); X.lineTo(x0 + Math.cos(a) * 4, y0 + Math.sin(a) * 2); X.stroke();
    }
    X.restore();
  }
  const s = luc ? lucSprite(e) : ant ? (e.stagger > 0 ? mkAnt("hurt", 1) : mkAnt(e.am || "idle", e.af | 0))
    : mal ? mkMal(e.stagger > 0 ? "stag" : e.am || "idle", e.af | 0)
    : ger ? mkGer(e.am || "idle", e.af | 0)
    : fur ? (e.stagger > 0 ? mkFur(e.fur, "hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkFur(e.fur, "hurt", 0) : mkFur(e.fur, e.blk > 0 ? "block" : e.am || "idle", e.af | 0))
    : cer ? (e.stagger > 0 ? mkCer(e.cer, "stag", 0) : (e.hurtT > 0 && !e.mv && !e.ent) ? mkCer(e.cer, "hurt", (e.hurtT >> 2) & 1) : mkCer(e.cer, e.am || "idle", e.af | 0))
    : plu ? (e.stagger > 0 ? mkPlu("hurt", 1) : (e.hurtT > 0 && !e.mv && !e.ent) ? mkPlu("hurt", 0) : mkPlu(e.am || "idle", e.af | 0))
    : min ? (e.stagger > 0 ? mkMin("hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkMin("hurt", 0) : mkMin(e.am || "idle", e.af | 0))
    : arg
    ? argFigure(e)
    : hom ? (e.stagger > 0 ? mkHom("hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkHom("hurt", 0) : mkHom(e.am || "idle", e.af | 0))
    : vir ? (e.stagger > 0 ? mkVir(0, "hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkVir(0, "hurt", 0) : mkVir(0, e.am || "idle", e.af | 0))
    : cle ? (e.stagger > 0 ? mkCle("hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkCle("hurt", 0) : mkCle(e.am || "idle", e.af | 0))
    : mid ? (e.stagger > 0 ? mkMid(e.mid, "hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkMid(e.mid, "hurt", 0) : mkMid(e.mid, e.am || "idle", e.af | 0))
    : e.boss ? mkB(e.bi, e.m || "idle", fr, e.form, e.skin) : mkE(e.t, ...foeFrame(e, fr), e.elite, e.vi);
  const ox = arg ? e.f * (8 - s.hx) : hom ? e.f * 6 * k : vir ? e.f * 6 * k : cle ? e.f * 2 : 0; // sprite is authored off-centre for sword room; s.hx = in-canvas body shift

  if (arg && (e.am === "dash" || e.am === "air" || (e.vx || 0) !== 0)) {
    X.save();
    X.globalAlpha = 0.28; ds(s, e.x - e.f * 9 + ox, y, e.f, k);
    X.globalAlpha = 0.14; ds(s, e.x - e.f * 18 + ox, y, e.f, k);
    X.restore();
  }

  if (e.boss && !cer && !ger && !mal && !ant && !luc && (arg ? (e.rg || e.arg === 3 || e.am === "dash") : (e.rg || e.form >= 2 || e.chg > 0))) {
    glow(e.x, y - e.h * 0.5, e.h * 0.95, e.a && e.a.length === 7 ? e.a : "#cc2222", 0.4 + 0.12 * Math.sin(tm / 5));
  }

  if (!e.boss) glow(e.x, y - e.h * 0.45, e.h * 0.95, e.nm ? e.nm.c : e.elite ? "#ffb040" : e.t === "wraith" ? "#8f72cf" : "#ff4a34", (e.elite ? 0.42 : 0.26) + 0.05 * Math.sin(tm / 7 + e.x));

  if (arg) argDraw(e, y, 0);
  if (hom) homFx(e, y, k, ox);
  if (vir) virGlow(e, y, k, ox);
  if (cle) { cleFx(e, y, k, ox); cleBubble(e); }
  if (min) minFx(e);
  if (cer) cerFx(e);
  if (plu) pluFx(e);
  if (fur) furFx(e, y);
  if (ger) gerFx(e, y);
  if (mal) malFx(e, y);
  if (ant) antFx(e);
  if (luc) { lucFx(e); lucTrail(e); }
  if (arg) argSweep(e);
  const va = vir ? Math.max(0, Math.min(1, e.al ?? 1)) : arg ? argFade(e) : 1;
  if (!e.boss) withStance(e, y, () => ds(s, e.x, y, e.f, e.big || 1, e.fl > 0 && !SET.flashRed));
  else if (va > 0.02) {
    const impact = Math.min(1, Math.max(0, (e.hurtT || 0) / 8));
    X.save();
    if (impact > 0 && !arg) {   // Argenti is never squeezed: he has a pose of his own for it
      X.translate(e.x, y);
      X.scale(1 + impact * 0.07, 1 - impact * 0.1);
      X.translate(-e.x, -y);
    }
    if (va < 1) { X.save(); X.globalAlpha = va; }
    if (luc) { dsLuc(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed, e.al == null ? 1 : e.al); lucFg(e); }
    else if (ant) { dsAnt(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed); antFg(e); }
    else if (min) dsMin(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed);
    else if (cer) dsCer(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed);
    else if (plu) dsPlu(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed);
    else if (ger) drawGerLive(e, y, e.fl > 0 && !SET.flashRed);
    else if (mal) drawMalLive(e, y, e.fl > 0 && !SET.flashRed);
    else ds(s, e.x + ox, y, e.f, k, e.fl > 0 && !SET.flashRed);
    if (va < 1) X.restore();
    X.restore();
  }

  if (arg) argDraw(e, y, 1);
  if (e.wu > 0) {
    X.fillStyle = (tm & 2) ? "#ffd86a" : "#ff4040";
    X.fillRect(e.x - 1, y - e.h - 15, 2, 5);
    X.fillRect(e.x - 1, y - e.h - 8, 2, 2);
  }
  if (e.buff > 0) {
    X.strokeStyle = "#ba80c3"; X.lineWidth = 1;
    X.beginPath(); X.arc(e.x, y - 4, e.w * 0.7, 0, 7); X.stroke();
  }
  if (e.alert > 0) drawAlert(e, y);
  if (e.nm || e.qry) drawNameplate(e, y - e.h - 8);
  if (e.qry) drawQuarryMark(e, y - e.h - 16);
  else if (!e.boss) {
    X.fillStyle = "#000"; X.fillRect(e.x - 9, y - e.h - 8, 18, 2);
    X.fillStyle = e.elite ? "#e0b030" : "#a11";
    X.fillRect(e.x - 9, y - e.h - 8, 18 * Math.max(0, e.hp) / e.mh, 2);
  }
  if (e.chill > 0) { X.fillStyle = "#8be6f0"; X.fillRect(e.x - 4, y - e.h - 12, 3, 3); }
  if (e.bn > 0) { X.fillStyle = "#f80"; X.fillRect(e.x + 1, y - e.h - 12, 3, 3); }
  if (e.bld > 0) { X.fillStyle = "#c01830"; X.fillRect(e.x - 4, y - e.h - 12, 3, 3); }
  if (e.acd > 0) { X.fillStyle = "#8ee020"; X.fillRect(e.x + 6, y - e.h - 12, 3, 3); }
}

function slash(w) {
  const t = Math.max(0, Math.min(1, (12 - p.atk) / 12)), r = w.r + (p.combo === 2 ? 10 : 0) + (p.hvy && p.atk > 0 ? 18 : 0);
  const swing = Math.max(0, Math.min(1, (t - 0.18) / 0.68)), fade = Math.max(0, 1 - Math.max(0, t - 0.74) * 3.4);
  const ps = w.ps || [];
  const weaponGlow = { claw: "#c33b4c", cleaver: "#c9aeb0", scythe: "#b9a2c6", spear: "#8bb4c2", whip: "#db6780", greatsword: "#e78546" };
  let pale = "#f4e3cd", crimson = weaponGlow[w.k] || "#b52e45", deep = "#32131d";
  if (p.cnt || p.hvy) { deep = "#5a2a08"; crimson = "#ffb830"; pale = "#fffbe4"; }   // a counter and a charged strike burn gold
  else if (w.k === "sword") { const F = w.fx || ["#2a2630", "#9a90a0", "#f4eef8"]; deep = F[0]; crimson = F[1]; pale = F[2]; }
  if (ps.includes("burn")) { crimson = "#ff5a2a"; pale = "#ffd86a"; }
  else if (ps.includes("frost")) { crimson = "#4aa8d8"; pale = "#d6f5ff"; }
  else if (ps.includes("crit") || p.combo === 2) { crimson = "#d89a28"; pale = "#fff2b2"; }

  X.save();
  const sv = dtVariant(w);   // h = horizontal cut, v = vertical cut, u = rising cut, p = pierce, d = plunge
  X.translate(p.x + p.f * 4, p.y - 25);
  X.scale(p.f * DANTE_SCALE, DANTE_SCALE);
  if (p.atkDir === "up") X.rotate(-0.85);
  else if (sv === "v" && (w.k === "claw" || w.k === "whip")) X.rotate(0.85);
  X.lineCap = "square"; X.lineJoin = "miter";

  if (w.k === "claw") {
    const reach = r * (0.3 + 0.58 * swing);
    for (let i = -1; i <= 1; i++) {
      X.globalAlpha = 0.3 + 0.62 * fade; X.strokeStyle = deep; X.lineWidth = 3;
      X.beginPath(); X.moveTo(5, -9 + i * 6); X.lineTo(7 + reach, -8 + i * 8); X.stroke();
      X.globalAlpha = 0.85 * fade; X.strokeStyle = i === 0 ? pale : crimson; X.lineWidth = 1.5;
      X.beginPath(); X.moveTo(5, -9 + i * 6); X.lineTo(7 + reach, -8 + i * 8); X.lineTo(4 + reach, -13 + i * 8); X.stroke();
    }
  } else if (w.k === "spear") {
    const reach = r * (0.35 + 0.75 * swing);
    X.globalAlpha = 0.85 * fade; X.strokeStyle = crimson; X.lineWidth = 4;
    X.beginPath(); X.moveTo(2, -2); X.lineTo(reach, -2); X.stroke();
    X.strokeStyle = pale; X.lineWidth = 1.5;
    X.beginPath(); X.moveTo(6, -2); X.lineTo(reach + 4, -2); X.stroke();
  } else if (w.k === "whip") {
    const reach = r * (0.28 + 0.72 * swing);
    X.globalAlpha = 0.28 * fade; X.strokeStyle = deep; X.lineWidth = 5;
    X.beginPath(); X.moveTo(4, -4); X.bezierCurveTo(reach * 0.45, -reach * 0.8, reach * 0.68, reach * 0.65, reach, -reach * 0.18); X.stroke();
    X.globalAlpha = 0.88 * fade; X.strokeStyle = crimson; X.lineWidth = 2.5;
    X.beginPath(); X.moveTo(4, -4); X.bezierCurveTo(reach * 0.45, -reach * 0.8, reach * 0.68, reach * 0.65, reach, -reach * 0.18); X.stroke();
    X.fillStyle = pale; X.globalAlpha = fade;
    X.beginPath(); X.arc(reach, -reach * 0.18, 2, 0, Math.PI * 2); X.fill();
  } else if (sv === "h" && (w.k === "sword" || w.k === "cleaver" || w.k === "greatsword" || w.k === "scythe")) {
    // horizontal cut: a flat crescent that sweeps from behind Dante across the front
    const reachH = r * (0.2 + 0.8 * swing), sw2 = Math.max(0.15, swing);
    for (const [lw, col, al] of [[7, deep, 0.25], [3.4, crimson, 0.82], [1.2, pale, 0.95]]) {
      X.globalAlpha = al * fade; X.strokeStyle = col; X.lineWidth = lw * (0.5 + sw2 * 0.6);
      X.beginPath(); X.moveTo(-r * 0.32 * sw2, -6 + 4 * sw2); X.quadraticCurveTo(reachH * 0.35, -13 * sw2 - 2, reachH, 3 + 2 * sw2); X.stroke();
    }
    if (swing > 0.72) { X.globalAlpha = fade * (swing - 0.5) * 1.7; X.strokeStyle = pale; X.lineWidth = 1.2; X.beginPath(); X.moveTo(reachH - 3, -1); X.lineTo(reachH + 4, 5); X.moveTo(reachH - 2, 6); X.lineTo(reachH + 3, 0); X.stroke(); }
  } else if (w.k === "sword" || w.k === "cleaver" || w.k === "greatsword" || w.k === "scythe") {
    const start = w.k === "scythe" ? -2.9 : -2.5;
    const span = w.k === "scythe" ? 4.5 : w.k === "greatsword" ? 3.6 : 3.1;
    const end = start + span * swing;
    X.globalAlpha = 0.22 * fade; X.strokeStyle = deep; X.lineWidth = 6; X.beginPath(); X.arc(0, 3, r * 0.8, start, end); X.stroke();
    X.globalAlpha = 0.82 * fade; X.strokeStyle = crimson; X.lineWidth = 3; X.beginPath(); X.arc(0, 3, r * 0.8, start, end); X.stroke();
    X.globalAlpha = 0.95 * fade; X.strokeStyle = pale; X.lineWidth = 1; X.beginPath(); X.arc(0, 3, r * 0.92, start, end); X.stroke();
    if (swing > 0.72) {
      const tip = start + span * swing, tx = Math.cos(tip) * r * 0.8, ty = 3 + Math.sin(tip) * r * 0.8;
      X.globalAlpha = fade * (swing - 0.5) * 1.7; X.strokeStyle = pale; X.lineWidth = 1.2;
      X.beginPath(); X.moveTo(tx - 3, ty - 2); X.lineTo(tx + 3, ty + 2); X.moveTo(tx - 2, ty + 3); X.lineTo(tx + 2, ty - 3); X.stroke();
    }
  } else {
    const a = r * 0.55 * swing;
    X.globalAlpha = 0.82 * fade; X.strokeStyle = crimson; X.lineWidth = 3;
    X.beginPath(); X.moveTo(r * 0.5 - a, -a); X.lineTo(r * 0.5 + a, a); X.moveTo(r * 0.5 - a, a); X.lineTo(r * 0.5 + a, -a); X.stroke();
  }
  X.restore();
}

// ---------- Dante ----------
// The drawing he is in right now: [pose, frame, attack style]. Frames are fractions, rounded so that every pose keeps a fixed number of
// drawings: 16 to stand and breathe, 24 to walk and to run, 13 to jump, 12 for each strike.
const dtQ = (x, n) => Math.round(x * n) / n, TURN_T = 9, JUMP_V = [-7.5, -3.5, 0, 4.5];
function dtNow() {
  const w = p.w, air = p.y < pFloor();
  if (p.pose) return p.pose;   // a finisher or a scene moves him
  if (p.dcut > 0) return ["atk", dtQ(1.6 + (DCUT_T - p.dcut) / DCUT_T * 3.4, 2), "h"];
  if (p.roll > 0) return ["dash", dtQ(Math.min(4, (14 - p.roll) / 14 * 4.4), 2), ""];
  if (p.atk > 0) return ["atk", Math.min(7.99, (12 - p.atk) * 2 / 3), dtVariant(w)];
  if (p.plunge) return ["plunge", (tm / 4 | 0) & 1, dtVariant(w)];
  if (p.parry > 0) return ["parry", dtQ(dtClamp((8 - p.parry) / 4, 0, 1), 4), ""];
  if (p.guard > 0) return ["guard", dtQ((tm / 20) % 2, 4), ""];
  if (p.hs > 0) return ["hurt", dtQ(dtClamp(1 - p.hs / 8, 0, 1), 3) + (air ? 2 : 0), ""];
  if (air) { const i = p.vy < JUMP_V[1] ? 0 : p.vy < 0 ? 1 : 2; return ["jump", dtQ(i + dtClamp((p.vy - JUMP_V[i]) / (JUMP_V[i + 1] - JUMP_V[i]), 0, 1), 4), ""]; }
  if (p.kneel > 0) return ["land", 0, ""];
  if (p.ld > 0 && (p.ld > 3 || Math.abs(p.vx) < 0.8)) return ["land", (6 - p.ld) / 6, ""];
  if (Math.abs(p.vx) > 0.8 && !(p.skd > 0)) return [p.rn > 25 ? "run" : "walk", Math.round((p.ph || 0) * 24) % 24 / 3, ""];
  if (p.chT > 0) return ["charge", dtQ(p.chT / CHARGE_T, 4), ""];
  if (p.skd > 0) return ["skid", p.skd > 5 ? 0 : (6 - p.skd) / 6, ""];
  return ["idle", (tm / 3.5 | 0) % 16 / 4, ""];
}

const DW = { st: "", f: 1, lean: 0, top: -50, a: 0, h: 1, w: -1.95 };   // what was drawn last, so that the lean, the height and the sword of one pose flow into the next
const DT_TURNS = { idle: 1, walk: 1, run: 1, land: 1, skid: 1, jump: 1, charge: 1 };
function dPa() {
  if (seOn()) { seDrawAngel(); return; }
  const w = p.w, f = p.f, two = DT_TWO[w.k] ? 1 : 0, [st, fr, v] = dtNow(), t = (fr + 0.5) / 8, ticks = Math.min(4, drawTicks);
  let sp = dtSprite(st, fr, v, two), sx = 1, sy = 1, dy = 0, side = f, tx = 1, sg = f;   // side: where the body faces; tx: how wide it is in a turn; sg: the sword hand, which sweeps across
  if (p.trn > 0 && DT_TURNS[st]) {
    const c = Math.cos((TURN_T - p.trn) / TURN_T * Math.PI);
    sg = -f * c; side = c > 0 ? -f : f; tx = Math.abs(c);
    if (tx < 0.55) { sp = dtSprite("front", st === "jump" ? 2 : Math.abs(p.vx) > 2.5 ? 1 : 0, "", 0); tx = 1 - tx * 0.3; }
  }
  if (st === "dash") { sx = 1.04; sy = 0.96; }
  else if (st === "atk") { const pulse = Math.sin(t * Math.PI); sx = 1 + 0.03 * pulse; sy = 1 - 0.02 * pulse; }
  else if (p.ld > 0) { const impact = p.ld / 6; sx = 1 + 0.08 * impact; sy = 1 - 0.12 * impact; dy = 1.2 * impact; }
  if (DW.f !== side) { DW.a = 0; DW.h = 1; }
  else if (DW.st !== st) { DW.a = dtClamp(DW.a + DW.lean - sp.lean, -0.5, 0.5); DW.h = dtClamp(DW.h * DW.top / sp.top, 0.84, 1.18); }
  DW.st = st; DW.f = side; DW.lean = sp.lean; DW.top = sp.top;
  const ease = Math.pow(0.68, ticks); DW.a *= ease; DW.h = 1 + (DW.h - 1) * ease; sy *= DW.h;
  const rot = Math.abs(DW.a) > 0.01 ? side * DW.a : 0, cs = Math.cos(rot), sn = Math.sin(rot);

  const nx = side * DT_SC * sx * tx * (sp.neck[0] - 0.5), ny = dy + DT_SC * sy * (sp.neck[1] - 1.5);
  drawScarf(p.x + nx * cs - ny * sn, p.y + nx * sn + ny * cs, DT.scarf);
  if (p.atk > 0 || p.plunge) slash(p.atk > 0 && p.extM > 1 ? Object.assign({}, w, { r: w.r * p.extM }) : w);
  X.save();
  const blink = p.inv > 0 && !p.fin && p.inv % 8 < 3 ? 0.72 : 1;
  if (rot) { X.translate(p.x, p.y); X.rotate(rot); X.translate(-p.x, -p.y); }
  if (p.roll > 0 || p.dcut > 0) for (const [d, a] of p.dcut > 0 ? [[30, 0.12], [20, 0.2], [10, 0.3]] : [[14, 0.16], [7, 0.09]]) { X.globalAlpha = blink * a; dtBlit(X, sp, p.x - f * d, p.y, f, sx, sy); }
  X.globalAlpha = blink;
  dtBlit(X, sp, p.x, p.y + dy, side, sx * tx, sy, 0, WC[ci].rim);

  // Golden curse shackles & guard/parry arc
  if (p.gold > 0) {
    X.strokeStyle = "#ffe07a"; X.lineWidth = 1.5;
    X.beginPath(); X.arc(p.x, p.y - 22, 16, 0, 7); X.stroke();
  }
  if (p.chill > 0) {
    X.strokeStyle = "#8be6f0"; X.lineWidth = 1;
    X.beginPath(); X.arc(p.x, p.y - 22, 15, 0, 7); X.stroke();
  }
  if (p.parry > 0 || p.guard > 0) {
    X.strokeStyle = p.parry > 0 ? "#ffe07a" : "#b8a890";
    X.lineWidth = p.parry > 0 ? 2.5 : 1.5;
    X.beginPath(); X.arc(p.x + f * 8, p.y - 24, 19, f > 0 ? -1.1 : Math.PI - 1.1, f > 0 ? 1.1 : Math.PI + 1.1); X.stroke();
  }

  if (w !== FIST) {
    const now = st === "atk" ? dtWAng(w, v, t) : st === "plunge" ? dtWAng(w, v, 0.45) : (dtRestAng[st] != null ? dtRestAng[st] : 0.42) + (st === "idle" ? Math.sin(tm / 16 + p.x) * 0.035 : 0);
    DW.w = st === "atk" || st === "plunge" ? now : DW.w + (now - DW.w) * (1 - Math.pow(st === "parry" || st === "guard" ? 0.3 : 0.62, ticks));   // the blade settles, it does not jump
    X.save();
    const back = st === "idle" || st === "walk" || st === "land" ? 3 : 0;   // the held sword sits a little further behind Dante
    X.translate(p.x + sg * (sp.hand[0] * DT_SC * sx - back), p.y + dy + sp.hand[1] * DT_SC * sy);
    X.scale(sg * DANTE_SCALE * sx, DANTE_SCALE * sy);
    X.rotate(DW.w);
    X.scale(0.62 * weaponScale(w), 0.62 * weaponScale(w));
    blit(X, ws(w), -32, -56);
    if (w.k === "sword" && SWS.rel) { try { swAura(X, SWS.rel, tm); if (SWS.rel2) { X.globalAlpha = 0.7; swAura(X, SWS.rel2, tm + 37); } } catch (e) {} }
    X.restore();
  }
  X.restore();
}

function dP() {
  if (p.hidden) return;
  drawMoves(0); dPa(); drawMoves(1);
  dShock(); dGuilty(); dCerPoison();
}

// Midas's grab: a big button prompt, an escape meter that fills with taps, and a crush timer.
function drawGrabPrompt() {
  const g = p.grab;
  if (!g || g.snare || g.min || g.drag || g.mal) return;
  const dv = !!g.dev, jd = !!g.judge, an = !!g.ant, sed = !!g.sed || jd, ac = dv ? "#d8e070" : jd ? "#e8dcf6" : sed ? "#ff7ab8" : "#ffe07a", ac2 = dv ? "#8a9a2a" : jd ? "#a58ad8" : sed ? "#ff3a8c" : "#e0b030";
  const lab = cap("atk"), cx = W / 2, cy = 64, ask = s => SET.mash ? s.replace("MASH", "HOLD") : s;
  const pulse = g.pop > 0 ? 1.22 : 1 + Math.sin(tm / 6) * 0.05;
  grow(cx, 34, () => {
  X.save();
  X.fillStyle = "#0a0405f4"; X.fillRect(cx - 66, cy - 30, 132, 76);
  X.strokeStyle = dv ? "#a6b03a" : jd ? "#cdb8ee" : sed ? "#ff7ab8" : "#c9a227"; X.lineWidth = 1; X.strokeRect(cx - 65.5, cy - 29.5, 131, 75);
  X.textAlign = "center"; X.fillStyle = ac; X.font = FONT(8);
  X.fillText(ask(g.lab ? g.lab : dv ? "DEVOURED! MASH TO ESCAPE!" : an ? "CRUSHED! MASH TO ESCAPE!" : g.coil ? "COILED! MASH TO ESCAPE!" : g.fur ? "CARRIED! MASH TO BREAK FREE!" : jd ? "RESIST THE JUDGEMENT!" : sed ? "RESIST HER! MASH!" : "MASH TO BREAK FREE!"), cx, cy - 18, 126);
  X.translate(cx, cy + 3); X.scale(pulse, pulse);
  X.fillStyle = g.pop > 0 ? (jd ? "#7a5ab8" : sed ? "#b83c78" : "#b8821c") : (jd ? "#35244f" : sed ? "#5a1038" : "#5a1a10"); X.beginPath(); X.arc(0, 0, 13, 0, 7); X.fill();
  X.strokeStyle = ac; X.lineWidth = 2; X.beginPath(); X.arc(0, 0, 13, 0, 7); X.stroke();
  X.fillStyle = "#fff4d0"; X.font = FONT(lab.length > 2 ? 7 : 12, 1); X.textBaseline = "middle";
  if (!capSign("atk", 0, 0, 5.4, "#fff4d0")) X.fillText(hands === "touch" ? "⚔" : lab, 0, 1, 23);
  X.restore();
  X.fillStyle = "#000"; X.fillRect(cx - 55, cy + 21, 110, 7);
  X.fillStyle = ac2; X.fillRect(cx - 54, cy + 22, 108 * Math.min(1, g.prog / 100), 5);
  if (g.coil) return;
  if (an) { const k = Math.min(1, g.ticks / 12); X.fillStyle = "#000"; X.fillRect(cx - 55, cy + 31, 110, 3); X.fillStyle = k > 0.6 ? "#ff4040" : "#9ad8ff"; X.fillRect(cx - 54, cy + 31.5, 108 * k, 2); return; }
  X.fillStyle = "#000"; X.fillRect(cx - 55, cy + 31, 110, 3);
  X.fillStyle = g.t / g.max > 0.7 ? "#ff4040" : "#a11"; X.fillRect(cx - 54, cy + 31.5, 108 * Math.max(0, 1 - g.t / g.max), 2);
  });
}

function drawGroundComparison() {
  const gw = near.w, cw = p.w;
  const bx = W / 2 - 115, by = H - 64, bw = 230, bh = 42;
  X.fillStyle = "#12080ae6"; X.fillRect(bx, by, bw, bh);
  X.strokeStyle = "#c9a227"; X.strokeRect(bx + 0.5, by + 0.5, bw, bh);
  X.textAlign = "left"; X.font = FONT(7.5);
  X.fillStyle = gw.c; X.fillText(gw.n, bx + 6, by + 11);
  const dd = gw.d - (cw === FIST ? FIST.d : cw.d), drr = gw.r - cw.r;
  X.fillStyle = dd >= 0 ? "#7de07d" : "#e55";
  X.fillText(`DMG ${gw.d} (${dd >= 0 ? "+" : ""}${dd})`, bx + 6, by + 22);
  X.fillStyle = drr >= 0 ? "#7de07d" : "#e55";
  X.fillText(`RCH ${gw.r} (${drr >= 0 ? "+" : ""}${drr})`, bx + 84, by + 22);
  X.fillStyle = "#d8c9a3";
  X.fillText(`USE ${gw.u}`, bx + 162, by + 22);
  X.fillStyle = "#c8b89c"; X.font = READ(7.4);
  X.fillText((gw.ps || []).map(q => PS[q]).join(" · ") || "No passives", bx + 6, by + 32);
  X.fillStyle = "#e0b030"; X.textAlign = "right"; X.font = FONT(7.5);
  X.fillText(`${cap("use")}: Swap`, bx + bw - 6, by + 11);
}

function drawWinEpilogue() {   // the campaign has its own four endings (src/finale.js); this one belongs to the Boss Rush
  if (finale) { drawFinale(); return; }
  X.fillStyle = "#080407ee"; X.fillRect(0, 0, W, H);
  // Soft golden dawn light & Dante + Beatrice silhouettes
  const g = X.createRadialGradient(W / 2, 120, 8, W / 2, 120, 180);
  g.addColorStop(0, "#ffe49e44"); g.addColorStop(1, "#0000");
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  X.textAlign = "center";
  X.fillStyle = "#e0b030"; X.font = FONT(22);
  X.fillText("THE CENTRE HOLDS NO MORE", W / 2, 54);
  X.fillStyle = "#d8c9a3"; X.font = READ(11);
  X.fillText("Lucifer’s ledger lies shattered on the ice of Cocytus.", W / 2, 76);
  X.fillText(`Book of Life Fragments Reclaimed: ${fragments.length} / 9`, W / 2, 92);
  X.fillStyle = "#f2d68a";
  X.fillText(fragments.length >= 9 ? "Past Lucifer the way down becomes the way up. Dante climbs toward the living world." : "Lucifer has fallen, yet fragments of the Ledger still echo below.", W / 2, 110);

  // Draw Dante & radiant Beatrice sprite
  dP();
  const beaBob = Math.sin(tm / 15) * 1.1, beaGesture = Math.sin(tm / 24) * 2.5;
  X.save();
  X.translate(W / 2 + 29, G - 10 + beaBob);
  X.globalAlpha = 0.84 + 0.12 * Math.sin(tm / 16);
  X.strokeStyle = "#ffe07a"; X.lineWidth = 1;
  X.beginPath(); X.arc(0, -42, 9 + Math.sin(tm / 12) * 0.6, Math.PI * 1.05, Math.PI * 1.95); X.stroke();
  X.fillStyle = "#d8d0a8";
  X.beginPath(); X.moveTo(-6, -34); X.lineTo(5, -34); X.lineTo(10, -1); X.lineTo(-10, -1); X.closePath(); X.fill();
  X.fillStyle = "#b9a784";
  X.beginPath(); X.moveTo(-5, -30); X.lineTo(0, -28); X.lineTo(7, -4); X.lineTo(1, -3); X.closePath(); X.fill();
  X.strokeStyle = "#e7d8b8"; X.lineWidth = 3;
  X.beginPath(); X.moveTo(-4, -29); X.lineTo(-12 + beaGesture, -17); X.moveTo(4, -29); X.lineTo(12, -20 - beaGesture * 0.35); X.stroke();
  X.fillStyle = "#f4e6c8";
  X.beginPath(); X.arc(-12 + beaGesture, -17, 2, 0, 7); X.arc(12, -20 - beaGesture * 0.35, 2, 0, 7); X.fill();
  X.fillStyle = "#c94058";
  X.beginPath(); X.moveTo(-5, -31); X.lineTo(4, -29); X.lineTo(1, -24); X.lineTo(-3, -26); X.closePath(); X.fill();
  X.fillStyle = "#403126";
  X.beginPath(); X.arc(0, -39, 5.5, 0, 7); X.fill();
  X.fillStyle = "#c9a98a";
  X.beginPath(); X.arc(0, -38, 4.5, 0, 7); X.fill();
  X.fillStyle = "#403126";
  X.beginPath(); X.arc(0, -41, 5, Math.PI, 0); X.fill();
  X.fillStyle = "#493541";
  X.fillRect(-2, -39, 1, 1); X.fillRect(2, -39, 1, 1);
  X.fillStyle = "#ffe07a"; X.fillRect(-1, -34, 2, 1);
  X.strokeStyle = "#c9a227"; X.lineWidth = 1;
  X.beginPath(); X.moveTo(-6, -2); X.lineTo(-9, 0); X.lineTo(9, 0); X.lineTo(6, -2); X.stroke();
  X.restore();

  X.fillStyle = "#c9a227"; X.font = FONT(9);
  X.fillText(`Slain: ${STATS.kills} · Bosses: ${STATS.bosses} · Parries: ${STATS.parries}`, W / 2, 240);
  X.fillStyle = "#d8c9a3";
  X.fillText(`${goOn()}: begin New Game+ ${ngp + 1}`, W / 2, 256);
}

let grabUI = false;
// Health that was just lost stays visible for a moment as a pale strip that drains away.
function hpTrail(o, mh) {
  const hp = Math.max(0, o.hp);
  if (!(o.hpLag > hp)) o.hpLag = hp;
  else o.hpLag = Math.max(hp, o.hpLag - Math.max(mh * 0.004, (o.hpLag - hp) * 0.05) * drawTicks);
  return Math.min(mh, o.hpLag);
}

// Foes still to slay, and an arrow at the screen edge toward the nearest one (or the open gate) when it is out of sight.
function foesLeft() {
  let c = portals.length + qm;
  for (const e of en) if (!e.dead && !e.minion && !e.lcl) c++;
  return c;
}
function edgeArrow(dir, col, label) {
  if (grown) { ungrown(() => edgeArrow(dir, col, label)); return; }
  const x = dir > 0 ? W - 9 : 9, y = 150, b = Math.sin(tm / 8) * 2 * dir;
  X.save();
  X.globalAlpha = 0.7 + 0.25 * Math.sin(tm / 8);
  X.fillStyle = "#000b"; X.beginPath(); X.moveTo(x + 6 * dir + b, y); X.lineTo(x - 5 * dir + b, y - 8); X.lineTo(x - 5 * dir + b, y + 8); X.closePath(); X.fill();
  X.fillStyle = col; X.beginPath(); X.moveTo(x + 4 * dir + b, y); X.lineTo(x - 4 * dir + b, y - 6); X.lineTo(x - 4 * dir + b, y + 6); X.closePath(); X.fill();
  X.font = FONT(7); X.textAlign = dir > 0 ? "right" : "left"; X.fillText(label, dir > 0 ? W - 5 : 5, y + 17);
  X.restore();
}
function drawFoeHud() {
  if (boss && !cerPend) return;
  if (gate && mode !== "endless") {
    if (LW - 24 > cam + W) edgeArrow(1, "#ffe07a", "Gate");
    return;
  }
  if (drawGoalHud()) return;
  const left = foesLeft();
  if (!left) return;
  X.textAlign = "right"; X.fillStyle = "#d8c9a3"; X.font = FONT(8.5);
  X.fillText(`Foes ${left}`, W - hudRX, 47);
  let best = null, bd = 1 / 0;
  for (const e of en) {
    if (e.dead) continue;
    if (e.x > cam - 6 && e.x < cam + W + 6) return;   // someone is already in sight
    const d = Math.abs(e.x - p.x);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) edgeArrow(best.x > p.x ? 1 : -1, "#ff7048", "Foe");
}

// Draws something that stands at x at the height of the land there.
function onLand(x, fn, dy = 0) { const u = lift(x) - dy; if (!u) { fn(); return; } X.save(); X.translate(0, -u); fn(); X.restore(); }

function drawDrops() {
  for (const d of dr) {
    if (d.x < cam - 30 || d.x > cam + W + 30) continue;
    const y = G - 14 + Math.sin(tm / 10 + d.x) * 2 - lift(d.x) - (d.up || 0);
    if (d.g) { const w = Math.abs(Math.cos(tm / 9 + d.x)) * 4 + 0.8; X.fillStyle = "#7a5212"; X.beginPath(); X.ellipse(d.x, y + 5, w + 0.8, 4.8, 0, 0, 7); X.fill(); X.fillStyle = "#e8b830"; X.beginPath(); X.ellipse(d.x, y + 5, w, 4, 0, 0, 7); X.fill(); X.fillStyle = "#fff4b8"; X.fillRect(d.x - w * 0.4, y + 2.6, w * 0.4, 3); }
    else if (d.o) { glow(d.x, y + 5, 15, "#ff4a3a", 0.5 + 0.15 * Math.sin(tm / 7)); X.fillStyle = "#8c1018"; X.beginPath(); X.arc(d.x, y + 5, 5, 0, 7); X.fill(); X.fillStyle = "#e8343c"; X.beginPath(); X.arc(d.x - 0.6, y + 4.4, 3.8, 0, 7); X.fill(); X.fillStyle = "#ffd0c8"; X.beginPath(); X.arc(d.x - 1.8, y + 3, 1.2, 0, 7); X.fill(); }
    else if (d.rel) { const ic = relicIcon(d.rel, RS); glow(d.x, y + 2, 26, RELIC[d.rel].c, 0.55 + 0.2 * Math.sin(tm / 7)); X.drawImage(ic, d.x - 12, y - 8 + Math.sin(tm / 10) * 2, 24, 24); }
    else if (d.it) { const ic = itemIcon(d.it, RS); glow(d.x, y + 8, 14, itemDef(d.it).c, 0.45); X.drawImage(ic, d.x - 8, y + Math.sin(tm / 9 + d.x) * 1.2, 16, 16); }
    else if (d.sc) drawScrollDrop(d, y);
  }
}

function draw() {
  if (typeof syncMb === "function") syncMb();
  tm += drawTicks;
  const gu = !!(p.grab && !p.grab.snare && !p.grab.min && !p.grab.drag);
  if (gu !== grabUI) { grabUI = gu; document.body.classList.toggle("grabbed", grabUI); }
  if (st === "title" && typeof MENU_BG !== "undefined" && MENU_BG.length) return;   // the menu art covers the whole canvas
  X.setTransform(RS, 0, 0, RS, 0, 0);
  X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
  if (scene) { X.save(); shakeView(); drawScene(); X.restore(); X.textAlign = "center"; drawToast(); drawFade(); return; }
  const [nm, , ac] = CI[ci];

  X.save(); shakeView();
  if (st === "dead") { const q = fallAt(), z = 1 + 0.22 * fallK(10, 130); X.translate(q.x, q.y); X.scale(z, z); X.translate(-q.x, -q.y); }   // the eye goes to him
  if (st !== "win") camApply();
  nLights = 0;
  drawBackdrop();
  drawSkyFlash();
  if (st === "title") { X.restore(); return; }
  drawWeather(0);

  X.save();
  X.translate(-wSnap(cam), wSnap(camY));
  gatherLights();
  drawPits(0);
  drawGround();
  drawArenaFloor(); achDrawHole(); caiDrawHole();
  drawDecals();
  drawHazards();
  drawAltar();

  // Exit gate
  ds(gt(0), LW - 24, G, 1);
  if (seOn()) seDrawGate();
  if (gate) {
    X.globalAlpha = 0.6 + 0.3 * Math.sin(tm / 8);
    ds(gt(1), LW - 24, G, 1);
    X.globalAlpha = 1;
  }

  drawShadows();
  alDrawPrints();
  for (const pr of props) if (Math.abs(pr.x - cam - W / 2) < W / 2 + 40) onLand(pr.x, () => { LITE = litBy(pr.x, G - 14, 1); drawProp(pr); LITE = null; });

  // Spawn portals
  for (const pt of portals) onLand(pt.x, () => {
    const c = pt.mn ? HM_C.soul : ac, k = 1 - Math.min(1, pt.t / 45);
    glow(pt.x, G - 6, 26 * (0.4 + k), c.length === 7 ? c : "#c04040", 0.7);
    X.save(); X.globalAlpha = 0.85; X.strokeStyle = c; X.lineWidth = 1.6;
    X.beginPath(); X.ellipse(pt.x, G - 2, 12 + Math.sin(tm / 4) * 3, 4, 0, 0, 7); X.stroke();
    X.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { const t = (tm / 24 + i * 0.2) % 1; X.beginPath(); X.moveTo(pt.x + Math.sin(i * 2.4 + tm / 9) * 11, G - 2 - t * 40 * k); X.lineTo(pt.x + Math.sin(i * 2.4 + tm / 9) * 9, G - 8 - t * 40 * k); X.stroke(); }
    X.restore();
  });

  drawLamps();
  drawDrops();
  if (vg) dV();
  drawSoul();
  drawAcidPools();
  drawAcidRings();
  cleSerpents();
  drawCerDead();
  drawPluThrone();
  drawPluDead();
  drawLedges();
  drawFurDead();
  drawGerDead();
  drawMalDead();
  antMound();
  drawAntDead();
  lucThrone();
  lucDeadDraw();
  drawVioDead();
  drawExits();
  portalDraw();
  teachShade();
  const foe = e => onLand(e.x, () => {
    if (veil(e)) return;
    LITE = litBy(e.x, e.y - e.h * 0.5, e.f);
    if (e.echo || e.gld > 0) { X.save(); X.filter = e.echo ? "hue-rotate(170deg) saturate(1.3) brightness(1.1)" : "sepia(1) saturate(6) brightness(1.25) hue-rotate(-8deg)"; dE(e); X.restore(); } else dE(e);
    LITE = null;
  });
  if (p.fin) { for (const e of en) if (e !== p.fin.e) foe(e); finVeil(); drawBodies(); if (en.includes(p.fin.e)) foe(p.fin.e); }
  else if (teachA > 0.01) { const L = lessonFoe(); for (const e of en) if (e !== L) foe(e); teachVeil(); drawBodies(); if (L) foe(L); }
  else { drawBodies(); en.forEach(foe); }
  onLand(p.x, drawKit);
  drawShat();
  for (const o of pj) onLand(o.x, () => drawProjectile(o));
  lucBoomDraw();
  lucSpearDraw();
  drawMist();
  onLand(p.x, () => { LITE = litBy(p.x, p.y - 24, p.f); if (goldStat) dGoldStat(); else if (st === "dead") dFallen(); else if (comingOn()) dComing(); else dP(); LITE = null; }, p.onL && p.onL.dip || 0);
  drawPits(1);
  drawArenaFront();
  drawFlood();
  if (seOn()) seDrawWorld();
  caeDrawWorld(); achDrawWorld(); alDrawWorld(); caiDrawWorld();
  drawFx(); drawSoulName();
  drawFinPrompt(); drawTeachWorld();
  X.restore();

  drawLight();
  drawWeather(1);
  drawArenaVeil();
  { const fa = shatFlash(); if (fa) { X.save(); X.globalAlpha = fa; X.fillStyle = "#fff4ff"; X.fillRect(0, 0, W, H); X.restore(); } }
  if (seOn()) seDrawScreen();
  lucOverlay();
  X.restore();
  if (pitFade > 0) { X.globalAlpha = Math.sin(pitFade / 22 * Math.PI) * 0.9; X.fillStyle = "#050203"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; }

  const v = X.createRadialGradient(W / 2, H * 0.48, 82, W / 2, H * 0.48, 300);
  v.addColorStop(0, "#0000");
  v.addColorStop(0.62, "#08020420");
  v.addColorStop(0.84, "#08020477");
  v.addColorStop(1, "#020102ef");
  X.fillStyle = v; X.fillRect(0, 0, W, H);

  if (st === "title") return;
  if (st === "win") { drawWinEpilogue(); return; }
  if (st === "dead" && deadT > 62) { drawFallen(); if (deathLine) drawSay(deathLine, 1); drawFade(); return; }   // in the dark nothing is left of the fight

  if (p.hp / p.mhp < 0.28) {
    X.save();
    X.globalAlpha = 0.18 + 0.12 * Math.max(0, Math.sin(tm / 10));
    X.strokeStyle = "#df2424";
    X.lineWidth = 4;
    X.strokeRect(2, 2, W - 4, H - 4);
    X.restore();
  }

  // HUD Top-Left: HP, Dash CD, Weapons
  grow(6, 6, () => {
  X.fillStyle = "#000b"; X.fillRect(6, 6, 118, 12);
  X.fillStyle = "#a8642c"; X.fillRect(8, 8, 114 * hpTrail(p, p.mhp) / p.mhp, 8);
  X.fillStyle = p.hp / p.mhp < 0.28 ? "#d22" : "#8a1c1c";
  X.fillRect(8, 8, 114 * Math.max(0, p.hp) / p.mhp, 8);
  X.strokeStyle = "#c9a227"; X.strokeRect(6.5, 6.5, 117, 11);
  X.fillStyle = "#f2e6d0"; X.font = FONT(7); X.textAlign = "center";
  X.fillText(`${Math.ceil(p.hp)} / ${p.mhp}`, 65, 14.5);

  // The roll: full and named when he can, filling up again when he cannot
  X.fillStyle = "#000b"; X.fillRect(128, 6, 36, 12);
  X.fillStyle = p.dc > 0 ? "#666" : "#c9a227";
  X.fillRect(129, 7, 34 * (1 - Math.min(1, p.dc / 40)), 10);
  X.strokeStyle = "#7a5e20"; X.strokeRect(128.5, 6.5, 35, 11);
  X.fillStyle = p.dc > 0 ? "#cfc4ae" : "#1c1206"; X.font = FONT(7, 1); X.fillText(hands === "touch" ? "Dodge" : "Roll", 146, 14.5, 32);

  slot(6, 21, p.w, "");
  drawKitHud(6, 47);
  drawSouls();
  });

  // HUD Top-Right (shifted left of #mb button at far top-right)
  grow(W - hudRX, 4, () => {
  { const rows = 4 + (taleOn() ? Object.keys(tale.q).length : 0), x = W - hudRX - 180, h = rows * 11 + 8, q = X.createLinearGradient(x, 0, x + 110, 0);   // a shade behind the words, for bright skies
    q.addColorStop(0, "#08040500"); q.addColorStop(1, "#080405b0"); X.fillStyle = q; X.fillRect(x, 2, 188, h); X.fillStyle = "#c9a22766"; X.fillRect(W - hudRX + 7, 2, 1, h); }
  X.textAlign = "right"; X.fillStyle = "#d8c9a3"; X.font = FONT(8.5);
  X.fillText(`Circle ${RM[ci]} · ${nm} — ${n}/10`, W - hudRX, 14);
  X.fillText((mode === "bossrush" ? `Boss Rush ${bossRushIdx + 1}/${bossRushIdx > 20 ? 22 : bossRushIdx > 19 ? 21 : bossRushIdx > 17 ? 20 : 18}` : mode === "run" ? runHudLine() : daily ? `Daily Descent ${daily.i + 1} / ${daily.plan.st.length}` : mode === "endless" && endless ? `Endless · Wave ${endless.wave}` : `Depth ${lv} / 90`) + (ngp ? ` · NG+${ngp}` : ""), W - hudRX, 25);
  X.fillStyle = "#e0b030";
  if (daily) drawDailyHud(); else X.fillText(`Coins ${p.gd} · ${DIFFS[diff].n}` + (curse ? " · Cursed" : ""), W - hudRX, 36);
  drawFoeHud(); drawTaleHud();
  if (mode === "bossrush") {
    const rb = rushBest(bossRushIdx);
    X.textAlign = "right"; X.fillStyle = "#d8c9a3";
    X.fillText(fmtTime(rushT) + (rb ? ` · best ${fmtTime(rb)}` : ""), W - hudRX, 47);
  }
  });
  grow(W / 2, 6, drawTdoorHud);
  if (streak >= 1 && mkShow) drawMultiKill();

  grow(6, 6, () => {
  X.font = FONT(8.5);
  if (p.comboT > 0 && p.combo > 0) {
    X.textAlign = "left";
    X.fillStyle = p.combo === 2 ? "#ffe07a" : "#d8c9a3";
    X.fillText(`${p.combo + 1}× COMBO`, 6, 83);
  }
  if (p.parry > 0) {
    X.textAlign = "left";
    X.fillStyle = "#ffe07a";
    X.fillText("PARRY WINDOW", 6, 94);
  } else if (p.guard > 0) {
    X.textAlign = "left";
    X.fillStyle = "#c9c4b4";
    X.fillText("GUARD", 6, 94);
  } else if (p.roll > 0) {
    X.textAlign = "left";
    X.fillStyle = "#b9d8d2";
    X.fillText("DODGING", 6, 94);
  }
  if (p.pcd > 0 && p.parry <= 0) {   // parry cooldown: a small draining bar
    X.fillStyle = "#3a2024"; X.fillRect(6, 98, 44, 3);
    X.fillStyle = "#d96a4a"; X.fillRect(6, 98, Math.round(44 * p.pcd / PARRY_CD), 3);
    X.textAlign = "left"; X.fillStyle = "#b08a80"; X.fillText("PARRY CD", 6, 110);
  }
  });

  // Boss HP bar (bosses have no stagger bar: only a parry staggers them)
  const bosses = en.filter(e => e.boss);
  grow(W / 2, 256, () => {
  { X.save(); X.translate(W / 2, 256); X.scale(1.32, 1.32); X.translate(-W / 2, -256); }
  if (bosses.length === 1) {
    const b = bosses[0];
    const two = !!b.mid || !!b.luc; // Midas: ONE bar with two layers, one per phase. Gold layer on top (phase I), red layer beneath (phase II)
    const half = b.mh / 2, lag = hpTrail(b, b.mh);
    X.fillStyle = "#000b"; X.fillRect(130, 245, 220, 9);
    if (two) {
      const f2 = Math.max(0, Math.min(1, b.hp / half));
      const f1 = Math.max(0, Math.min(1, (b.hp - half) / half));
      const l2 = Math.min(1, lag / half), l1 = Math.max(0, (lag - half) / half);
      if (f1 > 0) {                                           // phase I: the gold layer drains, revealing the red layer under it
        X.fillStyle = b.luc ? "#2a78d8" : "#a11"; X.fillRect(131, 246, 218, 7);
        X.fillStyle = b.luc ? "#16407e" : "#6b1010"; X.fillRect(131, 251, 218, 2);
        X.fillStyle = "#fff0c8"; X.fillRect(131, 246, 218 * l1, 7);
        X.fillStyle = "#d9a520"; X.fillRect(131, 246, 218 * f1, 7);
        X.fillStyle = "#f2cf62"; X.fillRect(131, 246, 218 * f1, 2);
        X.fillStyle = "#8a6a14"; X.fillRect(131, 251, 218 * f1, 2);
      } else {                                                // phase II: the red layer drains
        X.fillStyle = "#e8c89a"; X.fillRect(131, 246, 218 * l2, 7);
        X.fillStyle = b.luc ? "#2a78d8" : "#a11"; X.fillRect(131, 246, 218 * f2, 7);
        X.fillStyle = b.luc ? "#8fd4ff" : "#d33"; X.fillRect(131, 246, 218 * f2, 2);
      }
    } else {
      X.fillStyle = "#e8c89a"; X.fillRect(131, 246, 218 * lag / b.mh, 7);
      X.fillStyle = "#a11"; X.fillRect(131, 246, 218 * Math.max(0, b.hp) / b.mh, 7);
    }
    const ph2 = b.mid === 2 || b.ph === 2;
    X.strokeStyle = two && ph2 ? (b.luc ? "#6bd2ff" : "#ff5265") : "#c9a227"; X.strokeRect(130.5, 245.5, 219, 8);
    if (false) { X.font = FONT(5.5); X.textAlign = "right"; X.fillStyle = ph2 ? (b.luc ? "#8fd4ff" : "#ff8a8a") : "#ffe07a"; X.fillText(ph2 ? "II" : "I", 127, 252); }
    X.fillStyle = "#c9a227"; X.textAlign = "center"; X.font = FONT(8);
    X.fillText(sePlain((b.bossName || BS[ci][n / 5 - 1]) + (two && !b.luc ? ` · Phase ${ph2 ? "II" : "I"}` : "")) + (b.stagger > 0 ? " · STAGGERED" : ""), W / 2, 241);
  } else if (bosses.length > 1) {
    X.textAlign = "center"; X.fillStyle = "#c9a227"; X.font = FONT(7);
    X.fillText(BS[ci][n / 5 - 1], W / 2, 229);
    bosses.forEach((b, i) => {
      const y = 235 + i * 13;
      X.fillStyle = "#000b"; X.fillRect(150, y, 180, 9);
      X.fillStyle = "#e8c89a"; X.fillRect(151, y + 1, 178 * hpTrail(b, b.mh) / b.mh, 7);
      X.fillStyle = i ? "#7b3d9d" : "#a11"; X.fillRect(151, y + 1, 178 * Math.max(0, b.hp) / b.mh, 7);
      X.fillStyle = "#d8c9a3"; X.fillText(sePlain(b.bossName), W / 2, y + 7);
    });
  }
  X.restore();
  });

  X.textAlign = "center";
  if (ban > 0) grow(W / 2, 88, () => {
    const lead = en.find(e => e.boss), label = lead ? (lead.bossTeam ? BS[ci][n / 5 - 1] : lead.bossName) : "";
    X.globalAlpha = Math.min(1, ban / 40);
    X.fillStyle = "#d8c9a3"; X.font = FONT(17);
    inkText(boss ? "Boss · " + sePlain(label) : `Circle ${RM[ci]} · ${nm}`, W / 2, 88, 350);
    X.font = FONT(9);
    inkText(boss ? "Defeat the guardian" : `Level ${n} of 10${goal ? " · " + GOAL_NAME[goal.k] : ""}`, W / 2, 104);
    X.font = READ(10.5);
    if (n === 1) inkText(CL[ci], W / 2, 120, 350);
    X.globalAlpha = 1;
  });

  const under = (TS() - 1) * 40;   // larger text: below the box of the sword, not across it
  grow(W / 2, 46, () => {
  X.font = FONT(8.5); X.fillStyle = "#e0b030";
  let sty = 54 + under;
  if (p.gold > 0) { X.fillStyle = "#ffe07a"; X.fillText("GOLDEN CURSE · " + Math.ceil(p.gold / 60) + "s", W / 2, sty); sty += 12; }
  if (p.shock > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ffffff" : HOM_GOLD; X.fillText("ELECTROCUTED · " + (p.shock / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.stun > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ffffff" : "#c9b8c8"; X.fillText("STUNNED · " + (p.stun / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.brn > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ffd36a" : "#ff7a26"; X.fillText("BURNING · " + (p.brn / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.bld > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ff6070" : "#b01828"; X.fillText("BLEEDING · " + (p.bld / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.psn > 0) { X.fillStyle = (tm >> 3) & 1 ? "#d8e070" : "#a6b03a"; X.fillText("POISONED · " + (p.psn / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  { const bl = Object.keys(p.buff || {}).filter(k => p.buff[k] > 0); for (const k of bl) { X.fillStyle = "#ffe9a8"; X.fillText(BUFF_N[k] + " · " + Math.ceil(p.buff[k] / 60) + "s", W / 2, sty); sty += 12; } }
  if (p.acid > 0) { X.fillStyle = (tm >> 3) & 1 ? "#c8f060" : "#7ab030"; X.fillText("ACID · " + (p.acid / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.guilty > 0) { X.fillStyle = (tm >> 3) & 1 ? "#ffffff" : "#cdb8ee"; X.fillText("GUILTY · " + (p.guilty / 60).toFixed(1) + "s · cannot damage or parry Minos", W / 2, sty, 350); sty += 12; }
  });
  drawGrabPrompt(); drawLesson();
  if (argCry) drawCry(); else if (mt > 0) drawSay();
  if (near) grow(W / 2, H - 20, drawGroundComparison);
  if (lootNear) drawAsk("use", lootNear === 3 ? "Speak with " + (soulNow ? (soulNow.S.both || soulNow.S.n).replace(/^The /, "the ") : "") : lootNear === 2 ? "Speak with Virgil’s Echo" : "Enter the Endless portal", W / 2, H - 14, "#ffe07a");

  drawToast();

  if (st === "dead") drawFallen();
  if (st === "dead" && deathLine) drawSay(deathLine, 1); // Argenti's last word, above the dimmed screen

  drawFade();
}
function shakeView() {
  if (sh <= 0) return;
  const sk = (SET.sk ? 1 : 0) * (SET.skInt ?? 1);
  X.translate((R() - 0.5) * sh * sk, (R() - 0.5) * sh * sk); sh = Math.max(0, sh - drawTicks);
}
function drawSay(text = msg, al = Math.min(1, mt / 14)) {   // what the game says to the player, in two lines if one is too long
  grow(W / 2, 192, () => {
    X.textAlign = "center"; X.font = READ(10.5); X.fillStyle = "#f0cf78"; X.globalAlpha = al;
    const L = wrapText(text, 340, READ(10.5)); L.forEach((s, i) => inkText(s, W / 2, 192 + (i - L.length + 1) * 12)); X.globalAlpha = 1;
  });
}
function drawCry() {   // Argenti goes down shouting: large, and every letter shakes
  const { s, t } = argCry, a = Math.min(1, t / 5) * Math.min(1, (ARG_CRY_T - t) / 24), k = (SET.sk ? SET.skInt ?? 1 : 0.3) * (2.2 - t / ARG_CRY_T);
  grow(W / 2, 108, () => {
    const F = s.length > 20 ? 19 : 30; X.font = FONT(F, 1); const L = wrapText(s, 380, FONT(F, 1)); X.textAlign = "left";
    L.forEach((line, i) => {
      let x = W / 2 - X.measureText(line).width / 2; const y = 104 + (i - (L.length - 1) / 2) * (F + 5);
      for (let j = 0; j < line.length; j++) {
        const c = line[j], q = (tm >> 1) * 7.3 + j * 2.1 + i, dx = Math.sin(q * 1.7) * k, dy = Math.cos(q * 2.3) * k;
        X.globalAlpha = a; X.fillStyle = "#14030a"; for (const [u, v] of [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.8]]) X.fillText(c, x + dx + u, y + dy + v);
        X.fillStyle = (tm + j) % 7 ? "#ff4050" : "#ffd0c8"; X.fillText(c, x + dx, y + dy); x += X.measureText(c).width;
      }
    });
    X.globalAlpha = 1; X.textAlign = "center";
  });
}
function drawToast() {
  if (!toastCur || lessonOn()) return;
  grow(W / 2, 22, () => {
    const L = wrapText(toastCur.d, 216, READ(8.4)), h = 16 + L.length * 9.5; X.textAlign = "center";
    X.fillStyle = "#12080ae6"; X.fillRect(W / 2 - 116, 24, 232, h);
    X.strokeStyle = "#e0b030"; X.lineWidth = 1; X.strokeRect(W / 2 - 115.5, 24.5, 231, h - 1);
    X.fillStyle = "#ffe07a"; X.font = FONT(7.5, 1);
    X.fillText((toastCur.what || "ACHIEVEMENT") + ": " + toastCur.n, W / 2, 35, 224);
    X.fillStyle = "#d8c9a3"; X.font = READ(8.4);
    L.forEach((s, i) => X.fillText(s, W / 2, 45.5 + i * 9.5));
  });
}
function drawFade() {
  if (riseT > 0) { X.fillStyle = `rgba(6,2,3,${Math.min(1, riseT / 20).toFixed(2)})`; X.fillRect(0, 0, W, H); riseT = Math.max(0, riseT - drawTicks); }   // and he stands up again
  if (trans <= 0) return;
  X.fillStyle = `rgba(6,2,3,${(trans > 14 ? (28 - trans) / 14 : trans / 14).toFixed(2)})`;
  X.fillRect(0, 0, W, H);
}

// Menu backdrop canvas (#mg): Dante poses OR selected Bestiary demon/boss preview
function dm() {
  const mk = document.getElementById("mg");
  if (!mk) return;
  const g = mk.getContext("2d");
  g.imageSmoothingEnabled = false;
  const T = tm;
  g.clearRect(0, 0, 256, 256);

  if (tb === 1 && bestSel !== null) {
    if (typeof bestSel === "string") {
      if (NP[bestSel]) { const q = npSprite(bestSel, 0, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 6 | 0) & 7); blit(g, q, -30, 16, 0, 1.86); return; }
      const s = mkE(bestSel, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 6 | 0) & 7, 0, 0);
      blit(g, s, 42, 44, 0, 2.75);
      return;
    } else if (typeof bestSel === "number" && DISC.bosses[bestSel]) {
      if (bestSel === 17) { const a = mkLuc(0, "idle", (T / 12 | 0) % 6); blit(g, a, 8, 28, 0, 1.6); return; }
      if (bestSel === 2) { blit(g, mkCle("idle", (T / 12 | 0) % 6), 28, 30, 0, 3.125); return; }
      if (bestSel === 12) { blit(g, mkMnt("idle", (T / 10 | 0) % 4), 28, 30, 0, 3.125); return; }
      if (bestSel === 14) { blit(g, mkGer("idle", (T / 10 | 0) % 4), -10, -1, 0, 1.2); return; }
      if (bestSel === 15) { blit(g, mkMal("idle", (T / 10 | 0) % 4), -10, 24, 0, 1.3); return; }
      if (bestSel === 13) { blit(g, mkNes("draw", 1), 8, 22, 0, 3); return; }
      if (bestSel === 16) { const a = mkAnt("idle", (T / 12 | 0) % 6); blit(g, a, 8, 28, 0, 1.41); return; }
      const s = mkB(bestSel, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 7 | 0) & 7, 1, 0);
      blit(g, s, 28, 30, 0, 3.125);
      return;
    }
  }

  const w = tb === 2 && p.w === FIST ? { k: "relic", c: "#e0b030", r: 48 } : p.w;
  const pt = (T % 44) / 44, dv = w.k === "spear" ? "p" : "h", psc = 3;
  const dsp = tb === 1 ? dtSprite("run", (T / 7 | 0) & 7, "", 0, 1) : tb === 2 ? dtSprite("atk", Math.min(7, pt * 8 | 0), dv, DT_TWO[w.k] ? 1 : 0, 1) : tb === 3 ? dtSprite("dash", 2, "", 0, 1) : dtSprite("idle", (T / 14 | 0) & 3, "", 0, 1);
  g.globalAlpha = 1;
  dtBlit(g, dsp, 112, 212, 1, 1, 1, psc);
  const hx = 112 + dsp.hand[0] * psc, hy = 212 + dsp.hand[1] * psc, t = pt, e = t * t * (3 - 2 * t);
  if (tb === 2) {
    g.save(); g.strokeStyle = w.c; g.lineWidth = 4; g.globalAlpha = Math.max(0, 1 - t * 1.1) * 0.65;
    g.beginPath(); g.arc(hx - 8, hy, (w.r || 20) * 2.5, -1.9, -1.9 + 3.8 * t); g.stroke(); g.restore();
  }
  g.save(); g.translate(hx, hy);
  if (w !== FIST) {
    g.rotate(tb === 1 ? -0.6 + Math.sin(T / 18) * 0.15 : tb === 2 ? -1.7 + 4.4 * e : -2.2);
    g.scale(2.25 * weaponScale(w), 2.25 * weaponScale(w));
    blit(g, ws(w), -32, -56);
  }
  g.restore();
}

// Dante turned to gold by Midas: draw him as usual, then recolour exactly the pixels he changed into shaded gold, with a slow glint.
let GOLD = null;   // the statue, painted once: { k: which death, c: its picture, x, y, w, h: its place about his feet }
function dGoldStat() {
  const gk = STATS.deaths + ":" + trialT0;
  if (GOLD && GOLD.k === gk) {
    X.drawImage(GOLD.c, p.x + GOLD.x, p.y + GOLD.y, GOLD.w, GOLD.h);
    const u = tm % 150 / 40; if (u < 1) glow(p.x - 8 + 16 * u, p.y - 46 + 40 * u, 9, "#fff2b0", 0.8 * Math.sin(u * Math.PI));   // a gleam runs down it
    return;
  }
  let m = null, before = null, x0 = 0, y0 = 0, w = 0, h = 0;
  try {
    m = X.getTransform();
    const sx = m.a * p.x + m.e, sy = m.d * p.y + m.f;
    x0 = Math.max(0, Math.floor(sx - 44 * m.a)); y0 = Math.max(0, Math.floor(sy - 70 * m.d));
    w = Math.min(C.width - x0, Math.ceil(88 * m.a)); h = Math.min(C.height - y0, Math.ceil(80 * m.d));
    before = X.getImageData(x0, y0, w, h);
    X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.fillStyle = "#0000ff"; X.fillRect(x0, y0, w, h); X.restore();   // for a moment he stands before plain blue, so that his black cloak is found as well
  } catch (err) { before = null; }
  dP();
  if (before) {
    try {
      const after = X.getImageData(x0, y0, w, h), a = after.data, own = new Uint8ClampedArray(a.length); X.putImageData(before, x0, y0);
      for (let i = 0; i < a.length; i += 4) {
        const far = a[i] + a[i + 1] + 255 - a[i + 2]; if (far < 130) continue;
        const l = (a[i] + a[i + 1] + Math.min(a[i + 2], a[i] + 40)) / 3;
        own[i] = 72 + l * 1.35; own[i + 1] = 44 + l * 1.1; own[i + 2] = 8 + l * 0.35; own[i + 3] = Math.min(255, far);
      }
      const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").putImageData(new ImageData(own, w, h), 0, 0);
      GOLD = { k: gk, c, x: (x0 - m.e) / m.a - p.x, y: (y0 - m.f) / m.d - p.y, w: w / m.a, h: h / m.d }; dGoldStat();
    } catch (err) { X.putImageData(before, x0, y0); dP(); }
  }
}


// Multi-kill banner: the chain's name pops in at the top-centre, with a 5 s countdown bar under it.
function drawMultiKill() {
  const n = streak, c = mkColor(n), t = mkShow.t, name = mkName(n);
  const pop = t < 10 ? 1.5 - t * 0.05 : 1, cx = W / 2, cy = 40;
  X.save();
  X.textAlign = "center";
  X.translate(cx, cy); X.scale(pop, pop);
  X.globalAlpha = Math.min(1, (streakT + 20) / 40);
  X.shadowColor = c; X.shadowBlur = n >= 3 ? 10 : 4;
  X.font = FONT(n >= 7 ? 17 : n >= 3 ? 14 : 11, 1);
  X.fillStyle = "#000"; X.fillText(name, 1, 1);
  X.fillStyle = c; X.fillText(name, 0, 0);
  X.shadowBlur = 0;
  if (n >= 2) { X.font = FONT(8); X.fillStyle = "#d8c9a3"; X.fillText(`${n} kills`, 0, 11); }
  const bw = 60, f = Math.max(0, streakT / MK_WINDOW);
  X.fillStyle = "#0008"; X.fillRect(-bw / 2, 15, bw, 2);
  X.fillStyle = c; X.fillRect(-bw / 2, 15, bw * f, 2);
  X.restore();
}

// ===== His death =====
// The blow throws him back, he falls, and his sword stays standing in the ground. The dark closes round him, he goes to ash, and a light leaves him.
// Everything follows deadT (60 a second); Enter ends it at any moment. Looks only: Math.random, never the dice of the game.
var riseT = 0, trialT0 = 0, FALLEN = { ash: [], n: {}, y: 0, line: "", sub: "" };
const FALL_LAND = 34, FALL_ASH = 84, FALL_TITLE = 52, FALL_TEXT = 100;
const fallK = (a, b) => { const v = Math.max(0, Math.min(1, (deadT - a) / (b - a))); return v * v * (3 - 2 * v); };
const fallAt = () => ({ x: Math.max(40, Math.min(W - 40, p.x - cam)), y: Math.min(H - 40, p.y - lift(p.x) - 16) });
function stepFallen() {
  const F = FALLEN, t = deadT, body = !goldStat && !p.hidden;
  if (!t) {
    const key = mode + lv + (mode === "bossrush" ? bossRushIdx : ""), b = en.find(e => e.boss && !e.dead), left = foesLeft();
    F.n[key] = (F.n[key] || 0) + 1; F.ash = []; F.y = p.onL ? p.y : G;
    F.line = mode === "daily" && daily ? `The day ends with ${num(daily.s)} points` : mode === "endless" ? "The Grinding ends, the coins are kept" : mode === "run" ? `The Pilgrimage ends at stage ${run ? run.i + 1 : 0}, the Embers are kept`
      : b ? `${sePlain(b.bossName || BS[ci][n / 5 - 1])} still stands, with ${Math.max(1, Math.ceil(b.hp / b.mh * 100))}% strength left` : left > 0 ? `${left} ${left === 1 ? "foe" : "foes"} still stood against you` : `Circle ${RM[ci]} keeps you a while longer`;
    F.sub = `Time ${fmtTime(simT - trialT0).replace(/\.\d$/, "")}` + (F.n[key] > 1 ? `  ·  Fallen here ${F.n[key]} times` : "");
    SFX.fallen(0);
  }
  if (t === FALL_LAND && body) { SFX.fallen(1); sh = Math.max(sh, 4); }
  if (t === FALL_TITLE) SFX.fallen(2);
  stepFx();
  if (body) {   // he does not hang in the air
    if (p.onL) p.vx = 0; p.vx *= 0.9; const x = p.x + p.vx; if (!pitAt(x)) p.x = Math.max(14, Math.min(LW - 14, x));
    p.vy += 0.36; p.y += p.vy; if (p.y >= F.y) { p.y = F.y; p.vy = 0; }
    if (t > FALL_ASH && t < FALL_ASH + 80) for (let i = 0; i < 2; i++) F.ash.push({ x: -p.f * (54 * (1 - (t - FALL_ASH) / 80) + Math.random() * 7 - 3), y: -Math.random() * 11, vx: (Math.random() - 0.4) * 0.3, vy: -0.15 - Math.random() * 0.5, l: 60 + Math.random() * 70, m: 130, s: Math.random() < 0.3 ? 1.6 : 1, e: Math.random() < 0.35, w: Math.random() * 7 });
  }
  for (const a of F.ash) { a.l--; a.x += a.vx + Math.sin(a.l * 0.08 + a.w) * 0.25; a.y += a.vy; } F.ash = F.ash.filter(a => a.l > 0);
}
function dFallen() {
  if (p.hidden) return;
  const t = deadT, w = p.w, F = FALLEN, k = Math.min(1, Math.max(0, (t - 6) / (FALL_LAND - 6))), q = t - FALL_LAND;
  const turn = -0.12 * Math.min(1, t / 6) - 1.4 * k * k - (q > 0 && q < 12 ? -0.1 * Math.sin(q / 12 * Math.PI) : 0), u0 = Math.max(0, Math.min(1, (t - FALL_ASH) / 80)), keep = [p.hs, p.inv, p.atk, p.roll, p.parry, p.guard, p.w];
  const sword = w !== FIST && t > 8;
  if (u0 < 1) {
    X.save(); X.translate(p.x, p.y - 3 * k); X.rotate(p.f * turn); X.translate(-p.x, -p.y);
    p.hs = 3; p.inv = p.atk = p.roll = p.parry = p.guard = 0; if (sword) p.w = FIST;
    const edge = i => p.y - 58 + 64 * u0 + ((i * 7 + (t >> 2) * 3) % 5) * 1.3;   // from the hat down he burns away
    if (u0) { X.save(); X.beginPath(); for (let i = -16; i < 16; i++) X.rect(p.x + i * 2.5, edge(i + 16), 2.5, 90); X.clip(); }
    dP();
    if (u0) { X.globalCompositeOperation = "lighter"; X.fillStyle = "#ff7a2c"; for (let i = -6; i < 6; i++) { X.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.5 + i * 2); X.fillRect(p.x + i * 2.5 + 1, edge(i + 16), 1.6, 1.4); } X.restore(); }
    [p.hs, p.inv, p.atk, p.roll, p.parry, p.guard, p.w] = keep; X.restore();
  }
  if (sword) {   // out of his hand, over once, and into the ground
    const u = Math.min(1, (t - 8) / 30), hx = p.x + p.f * (8 + 16 * u), hy = p.y - 20 - Math.sin(u * Math.PI) * 26 - 3 * u, sway = t > 38 && t < 62 ? Math.sin((t - 38) * 1.1) * 0.09 * (1 - (t - 38) / 24) : 0;
    X.save(); X.translate(hx, hy); X.scale(p.f * DANTE_SCALE, DANTE_SCALE); X.rotate(0.4 + (Math.PI * 3 - 0.3) * u + sway); X.scale(0.62 * weaponScale(w), 0.62 * weaponScale(w)); blit(X, ws(w), -32, -56); X.restore();
    if (u >= 1) { X.fillStyle = "#0d0608"; X.beginPath(); X.ellipse(p.x + p.f * 24, p.y + 0.5, 6, 1.8, 0, 0, 7); X.fill(); }
  }
  X.save();
  for (const a of F.ash) { X.globalAlpha = Math.min(1, a.l / 40) * 0.9; X.fillStyle = a.e ? "#ff8a3c" : "#8a7a78"; X.fillRect(p.x + a.x, p.y + a.y, a.s, a.s); }
  X.restore();
  if (t > FALL_ASH + 14) { const s = t - FALL_ASH - 14, a = Math.min(1, s / 30) * Math.max(0, 1 - s / 190); if (a > 0) { const x = p.x - p.f * 16 + Math.sin(s / 22) * 5, y = p.y - 10 - s * 0.55; glow(x, y, 20, "#cfe0ff", 0.7 * a); X.save(); X.globalAlpha = a; X.fillStyle = "#f4f8ff"; X.beginPath(); X.arc(x, y, 1.7, 0, 7); X.fill(); X.restore(); } }
}
// ===== He enters a trial =====
// A new one: he drops out of the light above. After a death: his sword still stands there, embers gather, and he rises from the feet up and takes it.
// Looks only: he can move from the first moment, and when he does the rest is hurried through.
var COMING = null; const COME = [46, 64], DROP = 22;
const comingOn = () => COMING && !seOn() && st === "play" && COMING.t < COME[COMING.up];
function dComing() {
  const Q = COMING, w = p.w, keep = [p.hs, p.inv, p.vy, p.y, p.ld, p.w], busy = Math.abs(p.vx) > 0.4 || p.atk > 0 || p.roll > 0 || p.vy < 0 || p.parry > 0 || p.hs > 0;
  if (!paused && !modalMode && trans < 12 && riseT < 14) Q.t += Math.min(4, drawTicks) * (busy ? 4 : 1);
  const t = Q.t, hear = (k, at) => { if (t >= at && !(Q.s >> k & 1)) { Q.s |= 1 << k; SFX.coming(k); return 1; } };
  const puff = (n, c) => { for (let i = 0; i < n; i++) { const a = Math.random() < 0.5 ? -1 : 1; Q.d.push({ x: p.x + a * Math.random() * 6, y: p.y - 1, vx: a * (0.6 + Math.random() * 1.9), vy: -Math.random() * 0.9, l: 22 + Math.random() * 16, c, s: 1 + Math.random() * 1.6 }); } };
  try {
    p.hs = p.inv = 0;
    if (!Q.up) {
      const u = Math.min(1, t / DROP), a = t < DROP ? 1 : Math.max(0, 1 - (t - DROP) / 22), half = 13 + 9 * (1 - a);
      const g = X.createLinearGradient(p.x - half, 0, p.x + half, 0); g.addColorStop(0, "#ffdf9c00"); g.addColorStop(0.5, `rgba(255,226,170,${(0.4 * a).toFixed(2)})`); g.addColorStop(1, "#ffdf9c00");
      X.save(); X.globalCompositeOperation = "lighter"; X.fillStyle = g; X.fillRect(p.x - half, p.y - 320, half * 2, 320); X.restore(); glow(p.x, p.y - 4, 34, "#ffd890", 0.5 * a);
      if (t > 0) hear(0, 0.01); if (hear(1, DROP)) { puff(16, "#b9a58c"); if (!busy) sh = Math.max(sh, 3); }
      if (u < 1) { p.y -= 235 * (1 - u * u); p.vy = 7; } else if (!busy && t < DROP + 9) p.ld = 6 - (t - DROP) / 1.8;
      dP();
    } else {
      const u = Math.max(0, Math.min(1, (t - 8) / 40)), edge = i => p.y + 4 - 64 * u + ((i * 7 + (t >> 2) * 3) % 5) * 1.3, take = Math.max(0, Math.min(1, (t - 46) / 12));
      if (t > 0) hear(2, 0.01); if (hear(3, 57)) puff(6, "#ffb060");
      if (t < 40 && Q.d.length < 90) for (let i = 0; i < 2; i++) { const a = Math.random() * 7, r = 34 + Math.random() * 40; Q.d.push({ x: p.x + Math.cos(a) * r, y: p.y - 22 + Math.sin(a) * r * 0.8, to: 1, h: Math.random() * 14 - 7, l: 26, c: Math.random() < 0.6 ? "#ff8a3c" : "#ffd08a", s: 1 + Math.random() }); }
      glow(p.x, p.y - 20, 40, "#ff7a30", 0.5 * Math.sin(Math.min(1, t / 60) * Math.PI));
      if (u > 0) {
        X.save(); if (u < 1) { X.beginPath(); for (let i = -16; i < 16; i++) X.rect(p.x + i * 2.5, edge(i + 16), 2.5, 120); X.clip(); }
        if (take < 1 && w !== FIST) p.w = FIST; dP();
        if (u < 1) { X.globalCompositeOperation = "lighter"; X.fillStyle = "#ff8a3c"; for (let i = -5; i < 5; i++) { X.globalAlpha = 0.45 + 0.35 * Math.sin(t * 0.5 + i * 2); X.fillRect(p.x + i * 2.5 + 1, edge(i + 16), 1.6, 1.4); } }
        X.restore();
      }
      if (take < 1 && w !== FIST) {   // the sword: standing in the ground, then up into his hand
        const e = take * take * (3 - 2 * take); X.save(); X.translate(p.x + p.f * (24 - 17 * e), p.y - 23 - Math.sin(take * Math.PI) * 15 + 3 * e); X.scale(p.f * DANTE_SCALE, DANTE_SCALE); X.rotate(Math.PI + 0.1 - (Math.PI + 1.3) * e); X.scale(0.62 * weaponScale(w), 0.62 * weaponScale(w)); blit(X, ws(w), -32, -56); X.restore();
      }
    }
  } finally { [p.hs, p.inv, p.vy, p.y, p.ld, p.w] = keep; }
  const k = paused ? 0 : Math.min(4, drawTicks); X.save();
  for (const a of Q.d) { a.l -= k; if (a.to) { const q = Math.min(1, 0.1 * k); a.x += (p.x + a.h - a.x) * q; a.y += (p.y - 20 + a.h * 2 - a.y) * q; } else { a.x += a.vx * k; a.y += a.vy * k; a.vx *= 0.93; } X.globalAlpha = Math.max(0, Math.min(0.85, a.l / 14)); X.fillStyle = a.c; X.fillRect(a.x, a.y, a.s, a.s); }
  X.restore(); Q.d = Q.d.filter(a => a.l > 0);
}
function drawFallen() {
  const t = deadT, F = FALLEN, q = fallAt(), d = fallK(0, 90);
  if (!SET.flashRed && t < 10) { X.fillStyle = `rgba(150,12,16,${(0.42 * (1 - t / 10)).toFixed(2)})`; X.fillRect(0, 0, W, H); }
  const r = 330 - 235 * d, g = X.createRadialGradient(q.x, q.y, r * 0.25, q.x, q.y, r); g.addColorStop(0, `rgba(10,3,5,${(0.1 * d).toFixed(2)})`); g.addColorStop(1, `rgba(5,1,3,${(0.95 * d).toFixed(2)})`);
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  if (t < FALL_TITLE) return;
  grow(W / 2, 100, () => {
    X.save(); X.textAlign = "center"; X.font = FONT(31);
    const s = "THOU HAST FALLEN", ws1 = [...s].map(c => X.measureText(c).width || 12), sum = ws1.reduce((a, b) => a + b, 0), k = Math.min(1, 330 / sum), wide = 1 + 0.12 * (1 - fallK(FALL_TITLE, FALL_TITLE + 90)); let x = W / 2 - sum * k * wide / 2;
    [...s].forEach((c, i) => {   // each letter glows up like an ember and cools to blood
      const v = Math.max(0, Math.min(1, (t - FALL_TITLE - i * 2) / 26)), cx = x + ws1[i] * k * wide / 2; x += ws1[i] * k * wide; if (!v) return;
      X.globalAlpha = v; X.fillStyle = "#1a0406"; X.fillText(c, cx, 94.5 + (1 - v) * 5, ws1[i] * k + 1);
      X.fillStyle = v < 1 ? `rgb(${255 - 85 * v | 0},${170 - 142 * v | 0},${90 - 58 * v | 0})` : "#b3202a"; X.fillText(c, cx, 93 + (1 - v) * 5, ws1[i] * k + 1);
    });
    const l = fallK(FALL_TITLE + 26, FALL_TITLE + 70); X.globalAlpha = l; const b = X.createLinearGradient(W / 2 - 110, 0, W / 2 + 110, 0); b.addColorStop(0, "#9b263400"); b.addColorStop(0.5, "#ffae4a"); b.addColorStop(1, "#9b263400"); X.fillStyle = b; X.fillRect(W / 2 - 110 * l, 103, 220 * l, 1);
    const a = fallK(FALL_TEXT, FALL_TEXT + 26); X.globalAlpha = a; X.fillStyle = "#e6d6b2"; X.font = READ(11); inkText(F.line, W / 2, 120, 350); X.fillStyle = "#b9a684"; X.font = READ(9.5); inkText(F.sub, W / 2, 134, 350);
    X.restore();
  });
}
