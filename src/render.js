// Rendering pipeline: parallax circles, hazards, glow, sprites, passive slashes, HUD, epilogue, Bestiary preview
const DANTE_SCALE = 0.8;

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
  X.font = "7.5px Cinzel,Georgia,serif";
  X.textAlign = "left";
  const label = w ? w.n : "empty";
  const maxChars = 25;
  X.fillText(l + " " + (label.length > maxChars ? label.slice(0, maxChars - 1) + "…" : label), x + 9, y + 9.5);
  if (w && w.ps && w.ps.length) {
    X.fillStyle = "#b8a890";
    X.font = "6.5px Cinzel,Georgia,serif";
    X.fillText(w.ps.map(q => PS[q] + (q === "leech" ? "+" + Math.round((w.lc || 0) * 100) + "%" : "")).join(" · "), x + 9, y + 17.5);
  } else if (w === FIST) {
    X.fillStyle = "#9b8c76";
    X.font = "6.5px Cinzel,Georgia,serif";
    X.fillText(`DMG ${Math.round(FIST.d + ci * 1.5)} · Unbreakable`, x + 9, y + 17.5);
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
  X.textAlign = "center"; X.fillStyle = "#8a1c1c"; X.font = "30px Cinzel,Georgia,serif";
  X.fillText(a, W / 2, 118);
  X.fillStyle = "#d8c9a3"; X.font = "9.5px Cinzel,Georgia,serif";
  X.fillText(b, W / 2, 144);
}

function drawBackdrop(bg, ac) {
  const sky = X.createLinearGradient(0, 0, 0, G + 20);
  sky.addColorStop(0, "#050408"); sky.addColorStop(0.52, bg); sky.addColorStop(1, ac + "38");
  X.fillStyle = sky; X.fillRect(0, 0, W, H);

  const haze = X.createRadialGradient(W * 0.52, G - 8, 5, W * 0.52, G - 8, 260);
  haze.addColorStop(0, ac + "30"); haze.addColorStop(1, "#05040800");
  X.fillStyle = haze; X.fillRect(0, 0, W, G + 12);

  // Far parallax broken skyline & arches
  for (let i = -1; i < 8; i++) {
    const x = i * 94 - (cam * 0.16 % 94), top = 44 + (i % 3) * 9;
    X.fillStyle = "#100d14";
    X.beginPath();
    X.moveTo(x, G - 24); X.lineTo(x, top + 38); X.lineTo(x + 10, top + 38); X.lineTo(x + 14, top + 18);
    X.lineTo(x + 20, top + 38); X.lineTo(x + 28, top + 38); X.lineTo(x + 34, top - 8); X.lineTo(x + 40, top + 38);
    X.lineTo(x + 54, top + 38); X.lineTo(x + 58, top + 12); X.lineTo(x + 64, top + 38); X.lineTo(x + 78, top + 38);
    X.lineTo(x + 84, G - 24); X.closePath(); X.fill();
    X.strokeStyle = ac + "24"; X.lineWidth = 2;
    X.beginPath(); X.arc(x + 52, 83, 43, Math.PI, 0); X.stroke();
    X.fillStyle = "#09080d"; X.fillRect(x + 8, 83, 4, G - 83); X.fillRect(x + 91, 83, 4, G - 83);
    X.fillStyle = "#160f16"; X.fillRect(x + 4, G - 29, 96, 5);
  }

  // Boss arena landmark centerpiece
  if (boss) {
    const ax = W * 0.65 - (cam * 0.25);
    X.save(); X.globalAlpha = 0.22; X.fillStyle = ac;
    if (ci === 8) { // Lucifer's frozen throne & wings silhouette
      X.beginPath(); X.moveTo(ax, 30); X.lineTo(ax - 70, 95); X.lineTo(ax - 18, 120); X.lineTo(ax + 18, 120); X.lineTo(ax + 70, 95); X.closePath(); X.fill();
    } else {
      X.fillRect(ax - 24, 48, 48, G - 48);
      X.fillRect(ax - 34, 42, 68, 8);
    }
    X.restore();
  }

  // Circle-specific mid-plane scenery
  if (ci === 1) {
    for (let i = 0; i < 7; i++) {
      const x = i * 78 - (cam * 0.24 % 78);
      X.fillStyle = "#72213d22";
      X.beginPath(); X.moveTo(x + 12, 10); X.lineTo(x + 55, 10); X.lineTo(x + 47, 120 + Math.sin(tm / 26 + i) * 5); X.lineTo(x + 28, 109); X.closePath(); X.fill();
    }
    if (windForce !== 0) {
      X.strokeStyle = "#d4488a55"; X.lineWidth = 1;
      for (let i = 0; i < 10; i++) {
        const wx = ((tm * windForce * 14 + i * 67) % W + W) % W, wy = 40 + (i * 23) % (G - 50);
        X.beginPath(); X.moveTo(wx, wy); X.lineTo(wx + windForce * 36, wy); X.stroke();
      }
    }
  }
  if (ci === 2) {
    X.globalAlpha = 0.22;
    for (let i = 0; i < 36; i++) {
      const x = (i * 73 + tm * 0.28) % W, y = (i * 41 + tm * 0.9) % G;
      X.fillStyle = i % 3 ? "#b7aa5a" : "#b33b43"; X.fillRect(x, y, 1, 3 + i % 5);
    }
    X.globalAlpha = 1;
  }
  if (ci === 3) {
    for (let i = 0; i < 8; i++) {
      const x = (i * 67 - cam * 0.28 % 67 + W) % W;
      X.globalAlpha = 0.22; X.fillStyle = "#e0b030"; X.beginPath(); X.arc(x, 78 + (i % 3) * 27, 2 + i % 2, 0, 7); X.fill();
    }
    X.globalAlpha = 1;
  }
  if (ci === 4) {
    X.strokeStyle = "#b93223"; X.globalAlpha = 0.25;
    for (let i = 0; i < 5; i++) {
      const x = i * 118 - (cam * 0.22 % 118);
      X.beginPath(); X.moveTo(x, 130); X.lineTo(x + 18, 151); X.lineTo(x + 8, 169); X.lineTo(x + 31, 193); X.stroke();
    }
    X.globalAlpha = 1;
  }
  if (ci === 5) {
    for (let i = 0; i < 5; i++) {
      const x = i * 113 - (cam * 0.2 % 113);
      X.fillStyle = "#3d2450"; X.fillRect(x + 20, 112, 22, 54);
      X.fillStyle = "#aa5fe0"; X.globalAlpha = 0.45 + 0.2 * Math.sin(tm / 12 + i);
      X.beginPath(); X.moveTo(x + 24, 114); X.quadraticCurveTo(x + 31, 96, x + 38, 114); X.fill();
    }
    X.globalAlpha = 1;
  }
  if (ci === 6) {
    for (let i = 0; i < 4; i++) {
      const x = i * 150 - (cam * 0.2 % 150);
      X.strokeStyle = "#391211"; X.lineWidth = 5;
      X.beginPath(); X.moveTo(x + 50, G - 22); X.lineTo(x + 43, 126); X.lineTo(x + 24, 104); X.moveTo(x + 43, 126); X.lineTo(x + 70, 94); X.lineTo(x + 83, 80); X.stroke();
    }
  }
  if (ci === 7) {
    for (let i = 0; i < 6; i++) {
      const x = i * 92 - (cam * 0.22 % 92);
      X.strokeStyle = "#31a89a26"; X.lineWidth = 3;
      X.beginPath(); X.moveTo(x, 157); X.lineTo(x + 23, 137); X.lineTo(x + 46, 157); X.lineTo(x + 69, 137); X.lineTo(x + 92, 157); X.stroke();
    }
  }
  if (ci === 8) {
    X.strokeStyle = "#a9ddff30"; X.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x = i * 82 - (cam * 0.2 % 82);
      X.beginPath(); X.moveTo(x + 40, 54); X.lineTo(x + 25, 88); X.lineTo(x + 41, 80); X.lineTo(x + 52, 112); X.stroke();
    }
  }

  for (let i = 0; i < 4; i++) {
    const x = (i * 137 + 24 - cam * 0.08 % 137 + W) % W;
    X.globalAlpha = 0.04 + 0.02 * Math.sin(tm / 31 + i); X.fillStyle = ac;
    X.beginPath(); X.moveTo(x, 35); X.lineTo(x + 18, 35); X.lineTo(x + 61, G); X.lineTo(x + 43, G); X.closePath(); X.fill();
  }
  X.globalAlpha = 1;

  // Stone floor
  const floor = X.createLinearGradient(0, G, 0, H);
  floor.addColorStop(0, "#171016"); floor.addColorStop(0.22, "#0d090c"); floor.addColorStop(1, "#050406");
  X.fillStyle = floor; X.fillRect(0, G, W, H - G);
  X.fillStyle = ac + "99"; X.fillRect(0, G, W, 1);
  X.fillStyle = ac + "12"; X.fillRect(0, G + 1, W, 3);
  for (let i = -1; i < 15; i++) {
    const x = i * 43 - (cam * 0.55 % 43), yy = G + 9 + (i % 3) * 13;
    X.strokeStyle = "#21171a"; X.lineWidth = 1;
    X.beginPath(); X.moveTo(x, yy); X.lineTo(x + 24, yy); X.lineTo(x + 29, yy + 3); X.stroke();
    X.fillStyle = "#050406"; X.fillRect(x + 35, yy + 8, 3, 1);
  }
}

function drawProjectile(o) {
  const pk = o.pk || "flame";
  const hc = SET.hcProj;
  if (o.col) {
    if (o.dl > 0) {
      X.fillStyle = "#ff5a2a44"; X.fillRect(o.x - 10, G - 6, 20, 6);
      X.fillStyle = "#ff7a3a"; X.fillRect(o.x - 1, G - 70, 2, 70);
      X.fillStyle = "#ffd86a"; X.fillRect(o.x - 8 + ((o.dl * 3) % 16), G - 4, 2, 2);
    } else {
      for (let k = 0; k < 4; k++) ds(fl((tm / 5 + k | 0) % 3), o.x, G - k * 14, 1);
    }
    return;
  }
  if (o.gv && o.rw > 12) {
    X.globalAlpha = 0.45; X.fillStyle = "#6c3"; X.beginPath(); X.arc(o.x, G - 8, o.rw, 0, 7); X.fill(); X.globalAlpha = 1;
    return;
  }
  X.save();
  if (hc) { X.strokeStyle = "#fff"; X.lineWidth = 1.5; }
  if (pk === "coin" || o.gold) {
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
  } else if (pk === "venom") {
    X.fillStyle = "#7ed957"; X.beginPath(); X.arc(o.x, o.y, 5, 0, 7); X.fill();
    X.fillStyle = "#d9ffaa"; X.fillRect(o.x - 1, o.y - 1, 2, 2);
    if (hc) X.stroke();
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

function dE(e) {
  if (Math.abs(e.x - cam - W / 2) > W / 2 + 70) return;
  const y = e.y - (e.fy ? e.fy + Math.sin(tm / 15 + e.x) * 3 : 0) | 0;
  const k = e.boss ? BD[e.bi].s : 1;
  const anim = e.m === "walk" ? 5 : 11;
  const fr = ((tm + (e.x | 0)) / anim | 0) & 7;
  const s = e.boss ? mkB(e.bi, e.m || "idle", fr, e.form, e.skin) : mkE(e.t, e.m || "idle", fr, e.elite, e.vi);

  if (e.boss && (e.rg || e.form >= 2 || e.chg > 0)) {
    X.save();
    X.globalAlpha = 0.22 + 0.1 * Math.sin(tm / 5);
    X.fillStyle = e.a || "#c22";
    X.beginPath(); X.arc(e.x, y - e.h * 0.5, e.w * 0.8, 0, 7); X.fill();
    X.restore();
  }

  ds(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed);

  if (e.wu > 0) {
    X.fillStyle = (tm & 2) ? "#ffd86a" : "#ff4040";
    X.fillRect(e.x - 1, y - e.h - 15, 2, 5);
    X.fillRect(e.x - 1, y - e.h - 8, 2, 2);
  }
  if (e.buff > 0) {
    X.strokeStyle = "#ba80c3"; X.lineWidth = 1;
    X.beginPath(); X.arc(e.x, y - 4, e.w * 0.7, 0, 7); X.stroke();
  }
  if (!e.boss) {
    X.fillStyle = "#000"; X.fillRect(e.x - 9, y - e.h - 8, 18, 2);
    X.fillStyle = e.elite ? "#e0b030" : "#a11";
    X.fillRect(e.x - 9, y - e.h - 8, 18 * Math.max(0, e.hp) / e.mh, 2);
  }
  if (e.chill > 0) { X.fillStyle = "#8be6f0"; X.fillRect(e.x - 4, y - e.h - 12, 3, 3); }
  if (e.bn > 0) { X.fillStyle = "#f80"; X.fillRect(e.x + 1, y - e.h - 12, 3, 3); }
}

const SW = { claw: [-1.05, 1.65], cleaver: [-2.65, 1.05], scythe: [-2.45, 2.35], spear: [-0.25, 0.25], whip: [-2.8, 2.2], greatsword: [-2.8, 1.15], relic: [-1.6, 2.15] };
const sa = w => {
  const [a, b] = SW[w.k] || SW.relic;
  const t = Math.max(0, Math.min(1, (12 - p.atk) / 12));
  const strike = w.k === "claw" ? Math.min(1, Math.max(0, (t - 0.12) / 0.58)) : Math.min(1, Math.max(0, (t - 0.2) / 0.62));
  const ease = strike * strike * (3 - 2 * strike);
  return a + (b - a) * ease + (t > 0.78 ? (t - 0.78) * 0.45 : 0);
};

function slash(w) {
  const t = Math.max(0, Math.min(1, (12 - p.atk) / 12)), r = w.r + (p.combo === 2 ? 10 : 0);
  const swing = Math.max(0, Math.min(1, (t - 0.18) / 0.68)), fade = Math.max(0, 1 - Math.max(0, t - 0.74) * 3.4);
  const ps = w.ps || [];
  let pale = "#e5c9c6", crimson = "#b52e45", deep = "#571624";
  if (ps.includes("burn")) { crimson = "#ff5a2a"; pale = "#ffd86a"; }
  else if (ps.includes("frost")) { crimson = "#4aa8d8"; pale = "#d6f5ff"; }
  else if (ps.includes("crit") || p.combo === 2) { crimson = "#d89a28"; pale = "#fff2b2"; }

  X.save();
  X.translate(p.x + p.f * 4, p.y - 28);
  X.scale(p.f * DANTE_SCALE, DANTE_SCALE);
  if (p.atkDir === "up") X.rotate(-0.85);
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
  } else if (w.k === "cleaver" || w.k === "greatsword" || w.k === "scythe" || w.k === "whip") {
    const start = -2.5, span = (w.k === "scythe" || w.k === "whip") ? 4.2 : 3.1, end = start + span * swing;
    X.globalAlpha = 0.22 * fade; X.strokeStyle = deep; X.lineWidth = 6; X.beginPath(); X.arc(0, 3, r * 0.8, start, end); X.stroke();
    X.globalAlpha = 0.82 * fade; X.strokeStyle = crimson; X.lineWidth = 3; X.beginPath(); X.arc(0, 3, r * 0.8, start, end); X.stroke();
    X.globalAlpha = 0.95 * fade; X.strokeStyle = pale; X.lineWidth = 1; X.beginPath(); X.arc(0, 3, r * 0.92, start, end); X.stroke();
  } else {
    const a = r * 0.55 * swing;
    X.globalAlpha = 0.82 * fade; X.strokeStyle = crimson; X.lineWidth = 3;
    X.beginPath(); X.moveTo(r * 0.5 - a, -a); X.lineTo(r * 0.5 + a, a); X.moveTo(r * 0.5 - a, a); X.lineTo(r * 0.5 + a, -a); X.stroke();
  }
  X.restore();
}

function af(i, x, y, f, sx = 1, sy = 1) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * DANTE_SCALE * sx, DANTE_SCALE * sy);
  X.drawImage(ATL, (i % 7) * CW, (i / 7 | 0) * CH, CW, CH, -AXC / 2, -CH / 2, CW / 2, CH / 2);
  X.restore();
}

function dPa() {
  const w = p.w, f = p.f;
  let i, sx = 1, sy = 1, dx = 0, dy = 0;
  if (p.roll > 0) i = DSH[Math.min(4, (14 - p.roll) / 14 * 5 | 0)];
  else if (p.atk > 0) i = PUN[Math.min(5, (12 - p.atk) / 12 * 6 | 0)];
  else if (p.y < G) i = p.vy < -6 ? JMP[0] : p.vy < -1.5 ? JMP[1] : p.vy < 1.5 ? JMP[2] : JMP[3];
  else if (p.ld > 0) i = JMP[4];
  else if (Math.abs(p.vx) > 0.8) i = RUN[(tm / (p.rn > 25 ? 3 : 5) | 0) & 7];
  else i = IDL[(tm / 14 | 0) & 3];

  if (p.roll > 0) { sx = 1.1; sy = 0.84; dx = f * 2.5; dy = 1; }
  else if (p.atk > 0) { const a = (12 - p.atk) / 12, pulse = Math.sin(a * Math.PI); sx = 1 + 0.045 * pulse; sy = 1 - 0.035 * pulse; dx = f * (2.6 * pulse - (a < 0.2 ? 2 : 0)); dy = -1.2 * pulse; }
  else if (p.y < G) { sx = 0.96; sy = 1.05; }
  else if (p.ld > 0) { sx = 1.08; sy = 0.9; }

  if (p.atk > 0 || p.plunge) slash(w);
  X.save();
  if (p.inv > 0 && p.inv % 8 < 3) X.globalAlpha = 0.72;
  if (p.roll > 0) {
    X.globalAlpha *= 0.16; af(i, p.x - f * 12, p.y, f, sx, sy);
    X.globalAlpha *= 0.55; af(i, p.x - f * 6, p.y, f, sx, sy);
    X.globalAlpha = 1;
    if (p.inv > 0 && p.inv % 8 < 3) X.globalAlpha = 0.72;
  }
  af(i, p.x + dx, p.y + dy, f, sx, sy);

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
    X.beginPath(); X.arc(p.x + f * 6, p.y - 24, 18, f > 0 ? -1.1 : Math.PI - 1.1, f > 0 ? 1.1 : Math.PI + 1.1); X.stroke();
  }

  if (w !== FIST) {
    X.save();
    X.translate(p.x + dx + f * (HND[i][0] - AXC) / 2 * DANTE_SCALE * sx, p.y + dy + (HND[i][1] - CH + 1) / 2 * DANTE_SCALE * sy);
    X.scale(f * DANTE_SCALE * sx, DANTE_SCALE * sy);
    X.rotate(p.atk > 0 ? sa(w) : 0.5);
    X.scale(0.62, 0.62);
    X.drawImage(ws(w).cv, -32, -56, 64, 64);
    X.restore();
  }
  X.restore();
}

function dP() {
  if (atlOK === 1) return dPa();
  const air = p.y < G, m = p.roll > 0 ? "dash" : air ? "walk" : p.rn > 25 ? "run" : Math.abs(p.vx) > 0.8 ? "walk" : "idle";
  const fr = m === "dash" ? 0 : air ? 2 : (tm / (m === "run" ? 4 : m === "walk" ? 6 : 12) | 0) & 7;
  if (p.atk > 0) slash(p.w);
  const s = mkP(m, fr);
  ds(s, p.x, p.y, p.f, DANTE_SCALE);
}

function drawGroundComparison() {
  const gw = near.w, cw = p.w;
  const bx = W / 2 - 115, by = H - 64, bw = 230, bh = 42;
  X.fillStyle = "#12080ae6"; X.fillRect(bx, by, bw, bh);
  X.strokeStyle = "#c9a227"; X.strokeRect(bx + 0.5, by + 0.5, bw, bh);
  X.textAlign = "left"; X.font = "7.5px Cinzel,Georgia,serif";
  X.fillStyle = gw.c; X.fillText(gw.n, bx + 6, by + 11);
  const dd = gw.d - (cw === FIST ? FIST.d : cw.d), drr = gw.r - cw.r;
  X.fillStyle = dd >= 0 ? "#7de07d" : "#e55";
  X.fillText(`DMG ${gw.d} (${dd >= 0 ? "+" : ""}${dd})`, bx + 6, by + 22);
  X.fillStyle = drr >= 0 ? "#7de07d" : "#e55";
  X.fillText(`RCH ${gw.r} (${drr >= 0 ? "+" : ""}${drr})`, bx + 84, by + 22);
  X.fillStyle = "#d8c9a3";
  X.fillText(`USE ${gw.u}`, bx + 162, by + 22);
  X.fillStyle = "#b8a890"; X.font = "6.5px Cinzel,Georgia,serif";
  X.fillText((gw.ps || []).map(q => PS[q]).join(" · ") || "No passives", bx + 6, by + 32);
  X.fillStyle = "#e0b030"; X.textAlign = "right";
  X.fillText("[E] Swap", bx + bw - 6, by + 11);
}

function drawWinEpilogue() {
  X.fillStyle = "#080407ee"; X.fillRect(0, 0, W, H);
  // Soft golden dawn light & Dante + Beatrice silhouettes
  const g = X.createRadialGradient(W / 2, 120, 8, W / 2, 120, 180);
  g.addColorStop(0, "#ffe49e44"); g.addColorStop(1, "#0000");
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  X.textAlign = "center";
  X.fillStyle = "#e0b030"; X.font = "22px Cinzel,Georgia,serif";
  X.fillText("THE CENTRE HOLDS NO MORE", W / 2, 54);
  X.fillStyle = "#d8c9a3"; X.font = "9.5px Cinzel,Georgia,serif";
  X.fillText("Lucifer’s ledger lies shattered on the ice of Cocytus.", W / 2, 76);
  X.fillText(`Book of Life Fragments Reclaimed: ${fragments.length} / 9`, W / 2, 92);
  X.fillStyle = "#f2d68a";
  X.fillText(fragments.length >= 9 ? "Beatrice’s name shines whole again. Together you ascend toward the stars." : "Beatrice’s name is torn free from the dark—yet fragments still echo below.", W / 2, 110);

  // Draw Dante & radiant Beatrice sprite
  dP();
  X.save(); X.globalAlpha = 0.85 + 0.12 * Math.sin(tm / 16);
  X.fillStyle = "#f4e6c8"; X.fillRect(W / 2 + 24, G - 42, 10, 32);
  X.fillStyle = "#ffe07a"; X.beginPath(); X.arc(W / 2 + 29, G - 48, 5, 0, 7); X.fill();
  X.fillStyle = "#c94058"; X.fillRect(W / 2 + 25, G - 28, 8, 3);
  X.restore();

  X.fillStyle = "#c9a227"; X.font = "9px Cinzel,Georgia,serif";
  X.fillText(`Slain: ${STATS.kills} · Bosses: ${STATS.bosses} · Parries: ${STATS.parries}`, W / 2, 210);
  X.fillStyle = "#d8c9a3";
  X.fillText(`Press Enter — Begin New Game+ ${ngp + 1}`, W / 2, 234);
}

function draw() {
  tm++;
  X.setTransform(2, 0, 0, 2, 0, 0);
  const [nm, bg, ac] = CI[ci];

  X.save();
  if (sh > 0) {
    const sk = (SET.sk ? 1 : 0) * (SET.skInt ?? 1);
    X.translate((R() - 0.5) * sh * sk, (R() - 0.5) * sh * sk);
    sh--;
  }
  drawBackdrop(bg, ac);

  X.save();
  X.translate(-(cam | 0), 0);

  // Floor decals & hazards
  for (const dc of decals) { X.fillStyle = dc.c; X.fillRect(dc.x | 0, G + 1, dc.w, 2); }
  for (const hz of hazards) {
    if (hz.type === "bile" || hz.type === "poison") {
      X.fillStyle = hz.type === "bile" ? "#566a22" : "#1d6e62";
      X.fillRect(hz.x - hz.w / 2, G, hz.w, 3);
    } else if (hz.type === "ice") {
      X.fillStyle = "#8fd4ff88"; X.fillRect(hz.x - hz.w / 2, G, hz.w, 2);
    }
  }

  // Exit gate
  if (st !== "title") {
    ds(gt(0), LW - 24, G, 1);
    if (gate) {
      X.globalAlpha = 0.6 + 0.3 * Math.sin(tm / 8);
      ds(gt(1), LW - 24, G, 1);
      X.globalAlpha = 1;
    }
  }

  // Breakable props
  for (const pr of props) ds(prp(pr.kind), pr.x, G, 1);

  // Spawn portals
  for (const pt of portals) {
    X.save();
    X.globalAlpha = 0.7; X.strokeStyle = ac; X.lineWidth = 2;
    X.beginPath(); X.ellipse(pt.x, G - 2, 12 + Math.sin(tm / 4) * 3, 4, 0, 0, 7); X.stroke();
    X.restore();
  }

  // Drops & dynamic additive glow
  for (const d of dr) {
    const y = G - 14 + Math.sin(tm / 10 + d.x) * 2;
    if (d.g) ds(coin(), d.x, y + 14, 1);
    else if (d.o) ds(orb(), d.x, y + 14, 1);
    else {
      X.save();
      X.globalCompositeOperation = "lighter";
      X.globalAlpha = 0.25; X.fillStyle = d.w.c; X.beginPath(); X.arc(d.x, y, 10, 0, 7); X.fill();
      X.restore();
      X.save(); X.translate(d.x, y); X.rotate(0.8); X.scale(0.42, 0.42);
      X.drawImage(ws(d.w).cv, -32, -32, 64, 64);
      X.restore();
    }
  }

  if (ci === 2 && n === 10) {
    for (let x = 20; x < LW; x += 54) {
      const y = G + 1 + Math.sin(x * 0.07) * 2;
      X.fillStyle = "#42131a"; X.beginPath(); X.ellipse(x, y, 20, 4, 0, 0, 7); X.fill();
      X.fillStyle = "#8c2930"; X.fillRect(x - 7, y - 1, 2, 1); X.fillRect(x + 5, y, 3, 1);
    }
  }

  if (vg) dV();
  en.forEach(dE);
  for (const o of pj) drawProjectile(o);
  if (st !== "title") dP();

  for (const f of fx) {
    X.fillStyle = f.c;
    if (f.t) { X.font = "7.5px Cinzel,Georgia,serif"; X.textAlign = "center"; X.fillText(f.t, f.x, f.y); }
    else X.fillRect(f.x | 0, f.y | 0, 2, 2);
  }
  X.restore();

  // Foreground drifting embers & vignette
  for (let i = 0; i < 28; i++) {
    X.fillStyle = ac; X.globalAlpha = 0.48;
    X.fillRect((i * 97 + tm * 0.3 * (1 + i % 3)) % W, H - ((tm * 0.4 * (1 + i % 4) + i * 53) % H), 1, 1);
  }
  X.globalAlpha = 1;
  X.restore();

  const v = X.createRadialGradient(W / 2, H / 2, 95, W / 2, H / 2, 315);
  v.addColorStop(0, "#0000"); v.addColorStop(1, "#000d");
  X.fillStyle = v; X.fillRect(0, 0, W, H);

  if (st === "title") return;
  if (st === "win") { drawWinEpilogue(); return; }

  // HUD Top-Left: HP, Dash CD, Weapons
  X.fillStyle = "#000b"; X.fillRect(6, 6, 118, 12);
  X.fillStyle = p.hp / p.mhp < 0.28 ? "#d22" : "#8a1c1c";
  X.fillRect(8, 8, 114 * Math.max(0, p.hp) / p.mhp, 8);
  X.strokeStyle = "#c9a227"; X.strokeRect(6.5, 6.5, 117, 11);
  X.fillStyle = "#f2e6d0"; X.font = "7px Cinzel,Georgia,serif"; X.textAlign = "center";
  X.fillText(`${Math.ceil(p.hp)} / ${p.mhp}`, 65, 14.5);

  // Roll cooldown pip
  X.fillStyle = "#000b"; X.fillRect(128, 8, 36, 8);
  X.fillStyle = p.dc > 0 ? "#666" : "#c9a227";
  X.fillRect(129, 9, 34 * (1 - Math.min(1, p.dc / 40)), 6);
  X.strokeStyle = "#7a5e20"; X.strokeRect(128.5, 8.5, 35, 7);

  slot(6, 21, p.w, "Hand");
  slot(6, 47, p.s, "Q");

  // HUD Top-Right (shifted left of #mb button at far top-right)
  X.textAlign = "right"; X.fillStyle = "#d8c9a3"; X.font = "8.5px Cinzel,Georgia,serif";
  X.fillText(`Circle ${RM[ci]} · ${nm} — ${n}/10`, W - 30, 14);
  X.fillText((mode === "bossrush" ? `Boss Rush ${bossRushIdx + 1}/18` : `Depth ${lv} / 90`) + (ngp ? ` · NG+${ngp}` : ""), W - 30, 25);
  X.fillStyle = "#e0b030";
  X.fillText(`Coins ${p.gd} · ${DIFFS[diff].n}`, W - 30, 36);
  if (streak >= 2) {
    X.fillStyle = "#ffe07a";
    X.fillText(`${streak}× Streak`, W - 30, 47);
  }

  // Boss HP & Stagger bar
  const bosses = en.filter(e => e.boss);
  if (bosses.length === 1) {
    const b = bosses[0];
    X.fillStyle = "#000b"; X.fillRect(130, 245, 220, 9);
    X.fillStyle = "#a11"; X.fillRect(131, 246, 218 * Math.max(0, b.hp) / b.mh, 7);
    X.strokeStyle = "#c9a227"; X.strokeRect(130.5, 245.5, 219, 8);
    // Poise/Stagger bar
    X.fillStyle = "#000b"; X.fillRect(160, 256, 160, 3);
    X.fillStyle = b.stagger > 0 ? "#ffe07a" : "#8a7040";
    X.fillRect(160, 256, 160 * Math.max(0, b.poise / b.mpoise), 3);
    X.fillStyle = "#c9a227"; X.textAlign = "center"; X.font = "8px Cinzel,Georgia,serif";
    X.fillText((b.bossName || BS[ci][n / 5 - 1]) + (b.stagger > 0 ? " · STAGGERED" : ""), W / 2, 241);
  } else if (bosses.length > 1) {
    X.textAlign = "center"; X.fillStyle = "#c9a227"; X.font = "7px Cinzel,Georgia,serif";
    X.fillText(BS[ci][n / 5 - 1], W / 2, 229);
    bosses.forEach((b, i) => {
      const y = 235 + i * 13;
      X.fillStyle = "#000b"; X.fillRect(150, y, 180, 9);
      X.fillStyle = i ? "#7b3d9d" : "#a11"; X.fillRect(151, y + 1, 178 * Math.max(0, b.hp) / b.mh, 7);
      X.fillStyle = "#d8c9a3"; X.fillText(b.bossName, W / 2, y + 7);
    });
  }

  X.textAlign = "center";
  if (ban > 0) {
    const lead = en.find(e => e.boss), label = lead ? (lead.bossTeam ? BS[ci][n / 5 - 1] : lead.bossName) : "";
    X.globalAlpha = Math.min(1, ban / 40);
    X.fillStyle = "#d8c9a3"; X.font = "17px Cinzel,Georgia,serif";
    X.fillText(boss ? "Boss · " + label : `Circle ${RM[ci]} · ${nm}`, W / 2, 88);
    X.font = "9px Cinzel,Georgia,serif";
    X.fillText(boss ? `Phase ${lead?.form || 1} — defeat the guardian` : `Level ${n} of 10${vg ? " · Virgil waits ahead" : ""}`, W / 2, 104);
    if (n === 1) X.fillText(CL[ci], W / 2, 119);
    X.globalAlpha = 1;
  }

  X.font = "8.5px Cinzel,Georgia,serif"; X.fillStyle = "#e0b030";
  if (p.gold > 0) { X.fillStyle = "#ffe07a"; X.fillText("GOLDEN CURSE · " + Math.ceil(p.gold / 60) + "s", W / 2, 54); }
  if (mt > 0) X.fillText(msg, W / 2, 192);
  if (near) drawGroundComparison();
  if (vgn) X.fillText("E — Speak with Virgil (Fuse, Mend & Reforge)", W / 2, H - 14);

  if (toastCur) {
    X.fillStyle = "#12080ae6"; X.fillRect(W / 2 - 96, 26, 192, 24);
    X.strokeStyle = "#e0b030"; X.strokeRect(W / 2 - 95.5, 26.5, 191, 23);
    X.fillStyle = "#ffe07a"; X.font = "7.5px Cinzel,Georgia,serif";
    X.fillText("ACHIEVEMENT: " + toastCur.n, W / 2, 37);
    X.fillStyle = "#d8c9a3"; X.font = "6.5px Cinzel,Georgia,serif";
    X.fillText(toastCur.d, W / 2, 46);
  }

  if (st === "dead") ov("THOU HAST FALLEN", "Enter — retry this trial" + (DIFFS[diff].keepStored ? " (stored weapon kept)" : ""));

  if (trans > 0) {
    const a = trans > 14 ? (28 - trans) / 14 : trans / 14;
    X.fillStyle = `rgba(6,2,3,${a.toFixed(2)})`;
    X.fillRect(0, 0, W, H);
  }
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
      const s = mkE(bestSel, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 6 | 0) & 7, 0, 0);
      g.drawImage(s.cv, 0, 0, 128, 128, 42, 44, 176, 176);
      return;
    } else if (typeof bestSel === "number" && DISC.bosses[bestSel]) {
      const s = mkB(bestSel, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 7 | 0) & 7, 1, 0);
      g.drawImage(s.cv, 0, 0, 128, 128, 28, 30, 200, 200);
      return;
    }
  }

  const w = tb === 2 && p.w === FIST ? { k: "relic", c: "#e0b030", r: 48 } : p.w;
  if (atlOK !== 1) return;
  const fi = tb === 1 ? RUN[(T / 7 | 0) & 7] : tb === 2 ? PUN[Math.min(5, (T % 44) / 44 * 6 | 0)] : tb === 3 ? DSH[2] : IDL[(T / 14 | 0) & 3];
  g.globalAlpha = 1;
  g.drawImage(ATL, (fi % 7) * CW, (fi / 7 | 0) * CH, CW, CH, 18, 46, CW * 1.45, CH * 1.45);
  const hx = 18 + HND[fi][0] * 1.45, hy = 46 + HND[fi][1] * 1.45, t = (T % 44) / 44, e = t * t * (3 - 2 * t);
  if (tb === 2) {
    g.save(); g.strokeStyle = w.c; g.lineWidth = 4; g.globalAlpha = Math.max(0, 1 - t * 1.1) * 0.65;
    g.beginPath(); g.arc(hx - 8, hy, (w.r || 20) * 2.5, -1.9, -1.9 + 3.8 * t); g.stroke(); g.restore();
  }
  g.save(); g.translate(hx, hy);
  if (w !== FIST) {
    g.rotate(tb === 1 ? -0.6 + Math.sin(T / 18) * 0.15 : tb === 2 ? -1.7 + 4.4 * e : 0.5);
    g.scale(2.25, 2.25);
    g.drawImage(ws(w).cv, -32, -56, 64, 64);
  }
  g.restore();
}
