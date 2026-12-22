let hudRX = 30;   // how far the top-right HUD text sits from the right edge (ui.js keeps it clear of the pause button)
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
  X.font = "7.5px Cinzel,Georgia,serif";
  X.textAlign = "left";
  const label = w ? w.n : "empty";
  const maxChars = 25;
  X.fillText(l + " " + (label.length > maxChars ? label.slice(0, maxChars - 1) + "…" : label), x + 9, y + 9.5);
  if (w && w.ps && w.ps.length) {
    X.fillStyle = "#b8a890";
    X.font = "6.5px Cinzel,Georgia,serif";
    X.fillText(w.ps.map(q => PS[q] + (q === "leech" ? "+" + Math.round((w.lc || 0) * 100) + "%" : "")).join(" · "), x + 9, y + 17.5);
  } else if (w && w.k === "sword") {
    X.fillStyle = "#b8a890";
    X.font = "6.5px Cinzel,Georgia,serif";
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
  X.textAlign = "center"; X.fillStyle = "#8a1c1c"; X.font = "30px Cinzel,Georgia,serif";
  X.fillText(a, W / 2, 118);
  X.fillStyle = "#d8c9a3"; X.font = "9.5px Cinzel,Georgia,serif";
  X.fillText(b, W / 2, 144);
}

function drawBackdrop(bg, ac) {
  const sky = X.createLinearGradient(0, 0, 0, G + 20);
  sky.addColorStop(0, "#050203");
  sky.addColorStop(0.28, "#100306");
  sky.addColorStop(0.58, bg);
  sky.addColorStop(0.82, "#321013");
  sky.addColorStop(1, ac + "55");
  X.fillStyle = sky; X.fillRect(0, 0, W, H);

  const haze = X.createRadialGradient(W * 0.52, G - 8, 5, W * 0.52, G - 8, 260);
  haze.addColorStop(0, ac + "48"); haze.addColorStop(0.42, "#75131c35"); haze.addColorStop(1, "#05040800");
  X.fillStyle = haze; X.fillRect(0, 0, W, G + 12);

  // Burning horizon and infernal cloud banks.
  X.save();
  X.globalAlpha = 0.2;
  X.fillStyle = "#8e171e";
  X.fillRect(0, G - 42, W, 42);
  X.globalAlpha = 0.52;
  for (let i = 0; i < 7; i++) {
    const x = i * 96 - (cam * 0.06 % 96);
    const pulse = 5 + Math.sin(tm / 18 + i * 1.7) * 3;
    X.fillStyle = i % 2 ? "#5c1015" : "#27070a";
    X.beginPath();
    X.arc(x + 20, G - 38, 26 + pulse, Math.PI, 0);
    X.lineTo(x + 46, G - 20);
    X.lineTo(x - 6, G - 20);
    X.closePath();
    X.fill();
  }
  X.restore();

  // A distant inverted-arch light source differs subtly from circle to circle.
  X.save();
  X.translate(W * 0.76 - cam * 0.08, 82);
  X.globalAlpha = 0.12;
  X.strokeStyle = ac;
  X.lineWidth = 1;
  X.beginPath();
  X.arc(0, 0, 31 + Math.sin(tm / 70) * 1.5, 0, 7);
  X.stroke();
  X.globalAlpha = 0.055;
  X.fillStyle = ac;
  X.beginPath();
  X.moveTo(-3, 0); X.lineTo(3, 0); X.lineTo(58, G - 82); X.lineTo(-58, G - 82); X.closePath();
  X.fill();
  X.restore();

  // Far parallax broken skyline & arches
  for (let i = -1; i < 8; i++) {
    const x = i * 94 - (cam * 0.16 % 94), top = 44 + (i % 3) * 9;
    X.fillStyle = "#1b1017";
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

  // Idle demon sentries stand among blood-stained ruins in the distance.
  X.save();
  for (let i = 0; i < 3; i++) {
    const span = 310;
    const x = ((i * span - cam * 0.12) % (span * 3) + span * 3) % (span * 3) - 40;
    X.save();
    X.translate(x + 110, 154);
    X.scale(1.38, 1.38);
    X.translate(-(x + 110), -154);
    X.translate(0, -16);

    // Broken pillars, hanging chains, and a blood-red wall sigil.
    X.globalAlpha = 0.62;
    X.fillStyle = "#171016";
    X.fillRect(x + 20, 108, 13, 87);
    X.fillRect(x + 14, 105, 25, 5);
    X.fillRect(x + 202, 119, 12, 77);
    X.fillRect(x + 197, 116, 22, 5);
    X.strokeStyle = "#5b1c28";
    X.lineWidth = 2;
    X.beginPath();
    X.moveTo(x + 26, 128); X.lineTo(x + 21, 143); X.lineTo(x + 29, 151);
    X.moveTo(x + 207, 142); X.lineTo(x + 201, 155); X.lineTo(x + 209, 164);
    X.stroke();
    X.globalAlpha = 0.48;
    X.strokeStyle = "#a52b35";
    X.lineWidth = 1;
    X.beginPath(); X.arc(x + 110, 145, 30 + Math.sin(tm / 26 + i) * 2, 0, 7); X.stroke();
    X.beginPath(); X.moveTo(x + 110, 112); X.lineTo(x + 110, 178); X.moveTo(x + 78, 145); X.lineTo(x + 142, 145); X.stroke();

    // Iron rack, riveted braces, and a chain pulley frame the bound figure.
    X.globalAlpha = 0.78;
    X.fillStyle = "#1c1418";
    X.fillRect(x + 86, 113, 4, 82);
    X.fillRect(x + 140, 113, 4, 82);
    X.fillRect(x + 82, 110, 66, 5);
    X.fillRect(x + 84, 192, 62, 4);
    X.strokeStyle = "#66444a";
    X.lineWidth = 1;
    X.strokeRect(x + 90, 116, 50, 73);
    for (const [bx, by] of [[85, 112], [145, 112], [87, 194], [143, 194]]) {
      X.fillStyle = "#b06a52";
      X.beginPath(); X.arc(x + bx, by, 1.4, 0, 7); X.fill();
    }
    X.fillStyle = "#171016";
    X.beginPath(); X.arc(x + 112, 112, 7, 0, 7); X.fill();
    X.strokeStyle = "#a16b58";
    X.beginPath(); X.arc(x + 112, 112, 5, 0, 7); X.stroke();
    X.beginPath(); X.moveTo(x + 112, 107); X.lineTo(x + 112, 117); X.moveTo(x + 107, 112); X.lineTo(x + 117, 112); X.stroke();
    X.strokeStyle = "#39262b";
    X.lineWidth = 2;
    X.beginPath();
    X.moveTo(x + 93, 115); X.lineTo(x + 101, 121); X.lineTo(x + 108, 116);
    X.moveTo(x + 116, 116); X.lineTo(x + 124, 121); X.lineTo(x + 137, 115);
    X.stroke();
    X.fillStyle = "#27161d";
    X.beginPath(); X.arc(x + 150, 128, 6, 0, 7); X.fill();
    X.strokeStyle = "#8b5147";
    X.lineWidth = 1;
    X.beginPath(); X.arc(x + 150, 128, 4, 0, 7); X.stroke();
    const crankAngle = tm / 38 + i;
    X.strokeStyle = "#6b4542";
    X.beginPath();
    X.moveTo(x + 150, 128);
    X.lineTo(x + 150 + Math.cos(crankAngle) * 7, 128 + Math.sin(crankAngle) * 7);
    X.stroke();
    X.fillStyle = "#a36a4e";
    X.fillRect(x + 147 + Math.cos(crankAngle) * 7, 126 + Math.sin(crankAngle) * 7, 3, 3);
    X.strokeStyle = "#352329";
    X.lineWidth = 1.2;
    X.beginPath();
    X.moveTo(x + 150, 134); X.lineTo(x + 147, 145); X.lineTo(x + 143, 151);
    X.moveTo(x + 150, 134); X.lineTo(x + 153, 145); X.lineTo(x + 155, 151);
    X.stroke();
    X.fillStyle = "#090609";
    X.fillRect(x + 97, 199, 31, 4);
    X.fillRect(x + 100, 203, 2, 2);
    X.fillRect(x + 123, 203, 2, 2);
    X.fillStyle = "#721b29";
    X.beginPath(); X.ellipse(x + 112, 199, 11, 1.5, 0, 0, 7); X.fill();
    X.fillStyle = "#a72c38";
    X.fillRect(x + 108, 198, 1, 3);
    X.fillRect(x + 115, 199, 1, 2);

    for (let c = 0; c < 3; c++) {
      const cx = x + 52 + c * 76;
      X.strokeStyle = "#21151a";
      X.lineWidth = 1.5;
      X.beginPath(); X.moveTo(cx, 82 + c % 2 * 12); X.lineTo(cx, 121); X.stroke();
      for (let q = 0; q < 3; q++) X.strokeRect(cx - 2, 86 + q * 8 + c % 2 * 12, 4, 4);
    }
    X.strokeStyle = "#4a3339";
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(x + 91, 121); X.lineTo(x + 91, 143); X.quadraticCurveTo(x + 91, 151, x + 98, 157);
    X.moveTo(x + 132, 121); X.lineTo(x + 132, 144); X.quadraticCurveTo(x + 132, 151, x + 125, 157);
    X.stroke();

    const beat = (tm + i * 24) % 72;
    const thrust = beat < 20
      ? 0.5 - Math.cos((beat / 20) * Math.PI) * 0.5
      : beat < 25 ? 1 : beat < 39 ? 1 - (beat - 25) / 14 : 0;
    const impact = beat >= 21 && beat < 30;
    const recoil = impact ? Math.sin(((beat - 21) / 9) * Math.PI) * 3.5 : 0;
    const victimBob = impact ? Math.sin(((beat - 21) / 9) * Math.PI) * 2.4 : Math.sin(tm / 13 + i) * 1.2;
    const victimX = x + 112 + recoil;
    const victimY = 150 + victimBob;

    // Bound shade and its post remain graphic silhouettes, not close-up gore.
    X.globalAlpha = 0.72;
    X.fillStyle = "#24161a";
    X.fillRect(x + 109, 112, 5, 88);
    X.fillRect(x + 99, 123, 25, 4);
    X.globalAlpha = 0.78;
    X.fillStyle = "#8d1022";
    X.beginPath();
    X.moveTo(x + 109, 158); X.lineTo(x + 103, 153); X.lineTo(x + 108, 155);
    X.lineTo(x + 106, 148); X.lineTo(x + 112, 154); X.lineTo(x + 118, 150);
    X.lineTo(x + 116, 157); X.lineTo(x + 123, 160); X.lineTo(x + 116, 163);
    X.lineTo(x + 119, 170); X.lineTo(x + 112, 166); X.lineTo(x + 106, 171);
    X.lineTo(x + 107, 164); X.lineTo(x + 100, 162); X.closePath(); X.fill();
    X.fillStyle = "#57202b";
    X.beginPath(); X.ellipse(victimX, victimY + 18, 8, 12, recoil * 0.025, 0, 7); X.fill();
    X.fillStyle = "#7b303a";
    X.beginPath(); X.ellipse(victimX, victimY + 18, 6, 9, recoil * 0.025, 0, 7); X.fill();
    X.fillStyle = "#71303b";
    X.beginPath(); X.ellipse(victimX, victimY, 6, 7, 0, 0, 7); X.fill();
    X.fillStyle = "#9b5356";
    X.beginPath(); X.ellipse(victimX - 1, victimY - 1, 3.5, 4.5, -0.15, 0, Math.PI); X.fill();
    X.fillStyle = "#39131c";
    X.beginPath();
    X.moveTo(victimX - 6, victimY + 10);
    X.quadraticCurveTo(victimX, victimY + 7, victimX + 6, victimY + 10);
    X.lineTo(victimX + 7, victimY + 25);
    X.lineTo(victimX + 3, victimY + 23);
    X.lineTo(victimX, victimY + 27);
    X.lineTo(victimX - 3, victimY + 23);
    X.lineTo(victimX - 7, victimY + 25);
    X.closePath(); X.fill();
    X.strokeStyle = "#743039";
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(victimX - 4, victimY + 12); X.lineTo(victimX + 3, victimY + 23);
    X.moveTo(victimX + 4, victimY + 12); X.lineTo(victimX - 3, victimY + 23);
    X.moveTo(victimX - 3, victimY + 12); X.lineTo(victimX + 1, victimY + 15);
    X.moveTo(victimX + 3, victimY + 12); X.lineTo(victimX - 1, victimY + 15);
    X.stroke();
    X.strokeStyle = "#79343b";
    X.lineWidth = 2.5;
    X.beginPath();
    X.moveTo(victimX - 5, victimY + 12); X.quadraticCurveTo(victimX - 11, victimY + 8, x + 98, 158 + victimBob - recoil);
    X.lineTo(x + 91, 157 + victimBob - recoil);
    X.moveTo(victimX + 5, victimY + 12); X.quadraticCurveTo(victimX + 11, victimY + 8, x + 126, 158 + victimBob + recoil);
    X.lineTo(x + 132, 157 + victimBob + recoil);
    X.moveTo(victimX - 5, victimY + 28); X.quadraticCurveTo(victimX - 8, victimY + 34, x + 103 - recoil, 194);
    X.moveTo(victimX + 5, victimY + 28); X.quadraticCurveTo(victimX + 8, victimY + 34, x + 121 + recoil, 194);
    X.stroke();
    X.strokeStyle = "#7f3934";
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(x + 91, 157 + victimBob); X.lineTo(x + 132, 157 + victimBob);
    X.moveTo(victimX - 7, victimY + 17); X.lineTo(victimX + 7, victimY + 17);
    X.stroke();
    X.fillStyle = "#281016";
    X.fillRect(victimX - 2, victimY - 1, 1, 1);
    X.fillRect(victimX + 2, victimY - 1, 1, 1);
    X.fillStyle = "#30252b";
    X.fillRect(x + 88, 155 + victimBob, 5, 4);
    X.fillRect(x + 131, 155 + victimBob, 5, 4);
    X.fillRect(victimX - 5, 191, 5, 4);
    X.fillRect(victimX + 2, 191, 5, 4);
    X.fillStyle = "#8e5947";
    X.fillRect(x + 89, 156 + victimBob, 1, 2);
    X.fillRect(x + 133, 156 + victimBob, 1, 2);
    X.fillRect(victimX - 4, 192, 1, 2);
    X.fillRect(victimX + 3, 192, 1, 2);
    X.strokeStyle = "#7b5144";
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(x + 91, 157 + victimBob); X.lineTo(x + 98, 157 + victimBob - recoil * 0.5);
    X.moveTo(x + 132, 157 + victimBob); X.lineTo(x + 125, 157 + victimBob + recoil * 0.5);
    X.moveTo(victimX - 3, 194); X.lineTo(x + 108, 198);
    X.moveTo(victimX + 4, 194); X.lineTo(x + 116, 198);
    X.stroke();
    X.fillStyle = "#35151b";
    X.fillRect(victimX - 5, victimY + 18, 10, 2);
    X.fillStyle = "#9d5a4a";
    X.fillRect(victimX - 1, victimY - 5, 2, 1);
    X.strokeStyle = "#30151a";
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(victimX - 3, victimY - 2); X.lineTo(victimX - 1, victimY - 2);
    X.moveTo(victimX + 1, victimY - 2); X.lineTo(victimX + 3, victimY - 2);
    X.moveTo(victimX - 1, victimY + 3); X.quadraticCurveTo(victimX, victimY + 4, victimX + 1, victimY + 3);
    X.stroke();

    // One horned demon repeatedly drives a spear toward the silhouette;
    // a second watches. Impact uses stylized splashes rather than visible wounds.
    const attackerX = x + 68 + thrust * 3;
    const armX = attackerX + 16 + thrust * 12;
    const spearTipX = x + 101 + thrust * 12;
    X.globalAlpha = 0.82;
    X.fillStyle = "#10080b";
    X.beginPath(); X.ellipse(attackerX, 178, 11, 23, -0.08 - thrust * 0.12, 0, 7); X.fill();
    X.beginPath(); X.ellipse(attackerX + 2 + thrust * 2, 149, 8, 9, -thrust * 0.08, 0, 7); X.fill();
    X.fillRect(attackerX - 6, 153, 13 + thrust * 2, 20);
    X.fillStyle = "#3e1119";
    X.beginPath();
    X.moveTo(attackerX - 7, 158); X.lineTo(attackerX - 12, 161); X.lineTo(attackerX - 7, 168);
    X.lineTo(attackerX - 2, 165); X.closePath(); X.fill();
    X.beginPath();
    X.moveTo(attackerX + 5, 157); X.lineTo(attackerX + 11, 160); X.lineTo(attackerX + 8, 167);
    X.lineTo(attackerX + 2, 165); X.closePath(); X.fill();
    X.fillStyle = "#71303a";
    X.fillRect(attackerX - 4, 169, 2, 5);
    X.fillRect(attackerX, 171, 2, 5);
    X.fillRect(attackerX + 4, 169, 2, 5);
    X.strokeStyle = "#12070a";
    X.lineWidth = 4;
    X.beginPath();
    X.moveTo(attackerX - 5, 164); X.lineTo(attackerX - 11, 182);
    X.moveTo(attackerX + 4, 161); X.lineTo(attackerX + 11 + thrust * 5, 166 - thrust * 6); X.lineTo(armX, 158);
    X.moveTo(attackerX - 4, 194); X.lineTo(attackerX - 8 - thrust, 202);
    X.moveTo(attackerX + 4, 194); X.lineTo(attackerX + 9 + thrust, 202);
    X.stroke();
    X.fillStyle = "#10080b";
    X.beginPath();
    X.moveTo(attackerX - 4, 143); X.lineTo(attackerX - 12, 131); X.lineTo(attackerX - 1, 138);
    X.moveTo(attackerX + 3, 143); X.lineTo(attackerX + 11, 130); X.lineTo(attackerX + 1, 138);
    X.fill();
    X.strokeStyle = "#2d1218";
    X.lineWidth = 2;
    X.beginPath();
    X.moveTo(attackerX - 8, 154); X.lineTo(attackerX - 14, 150); X.lineTo(attackerX - 17, 155);
    X.moveTo(attackerX + 7, 154); X.lineTo(attackerX + 13, 150); X.lineTo(attackerX + 16, 155);
    X.moveTo(attackerX - 7, 180); X.quadraticCurveTo(attackerX - 19, 183, attackerX - 16, 193);
    X.lineTo(attackerX - 10, 189);
    X.stroke();
    X.fillStyle = "#e34a32";
    X.fillRect(attackerX + 1, 148, 2, 2);
    X.fillStyle = "#54131d";
    X.fillRect(attackerX - 4, 146, 3, 2);
    X.fillRect(attackerX + 4, 146, 3, 2);
    X.fillStyle = "#090609";
    X.beginPath();
    X.moveTo(attackerX - 4, 198); X.lineTo(attackerX - 9 - thrust, 203); X.lineTo(attackerX - 2, 202);
    X.moveTo(attackerX + 4, 198); X.lineTo(attackerX + 10 + thrust, 203); X.lineTo(attackerX + 2, 202);
    X.fill();
    X.strokeStyle = "#8a6e66";
    X.lineWidth = 2;
    X.beginPath(); X.moveTo(armX, 158); X.lineTo(spearTipX, 158); X.stroke();
    X.fillStyle = "#bd6963";
    X.beginPath(); X.moveTo(spearTipX - 2, 156); X.lineTo(spearTipX + 5, 158); X.lineTo(spearTipX - 2, 160); X.fill();
    X.fillStyle = "#ffb56a";
    X.fillRect(armX - 1, 157, 3, 3);
    X.fillStyle = "#9f4940";
    X.fillRect(armX - 7, 164 - thrust * 5, 3, 3);

    // Standing watcher with a horned head and ember eyes.
    const watcherX = x + 164;
    X.fillStyle = "#12080c";
    X.beginPath(); X.ellipse(watcherX, 178, 10, 22, 0, 0, 7); X.fill();
    X.beginPath(); X.arc(watcherX, 149, 8, 0, 7); X.fill();
    X.fillRect(watcherX - 5, 154, 10, 20);
    X.fillStyle = "#32131a";
    X.beginPath();
    X.moveTo(watcherX - 7, 159); X.lineTo(watcherX - 13, 162); X.lineTo(watcherX - 8, 169);
    X.lineTo(watcherX - 2, 166); X.closePath(); X.fill();
    X.beginPath();
    X.moveTo(watcherX + 6, 159); X.lineTo(watcherX + 12, 162); X.lineTo(watcherX + 8, 169);
    X.lineTo(watcherX + 2, 166); X.closePath(); X.fill();
    X.strokeStyle = "#12080c";
    X.lineWidth = 3;
    X.beginPath();
    X.moveTo(watcherX - 4, 163); X.lineTo(watcherX - 10, 179);
    X.moveTo(watcherX + 4, 163); X.lineTo(watcherX + 10, 179);
    X.moveTo(watcherX - 3, 195); X.lineTo(watcherX - 5, 202);
    X.moveTo(watcherX + 3, 195); X.lineTo(watcherX + 5, 202);
    X.stroke();
    X.fillStyle = "#12080c";
    X.beginPath();
    X.moveTo(watcherX - 3, 143); X.lineTo(watcherX - 9, 132); X.lineTo(watcherX - 1, 138);
    X.moveTo(watcherX + 3, 143); X.lineTo(watcherX + 9, 132); X.lineTo(watcherX + 1, 138);
    X.fill();
    X.fillStyle = "#ff7048";
    X.fillRect(watcherX - 3, 148, 2, 2); X.fillRect(watcherX + 2, 148, 2, 2);
    X.fillStyle = "#090609";
    X.beginPath();
    X.moveTo(watcherX - 3, 198); X.lineTo(watcherX - 7, 203); X.lineTo(watcherX - 1, 202);
    X.moveTo(watcherX + 3, 198); X.lineTo(watcherX + 7, 203); X.lineTo(watcherX + 1, 202);
    X.fill();

    if (impact) {
      X.save();
      const age = beat - 21;
      X.globalAlpha = 0.9;
      X.fillStyle = "#851326";
      X.beginPath(); X.ellipse(x + 113, 163, 5, 3.5, -0.2, 0, 7); X.fill();
      X.fillStyle = "#c21f35";
      for (let s = 0; s < 9; s++) {
        const angle = -2.7 + s * 0.68;
        const speed = 0.7 + (s % 3) * 0.27;
        const dx = x + 113 + Math.cos(angle) * (4 + age * speed);
        const dy = 162 + Math.sin(angle) * (3 + age * speed) + age * age * 0.035;
        X.beginPath(); X.ellipse(dx, dy, s % 3 === 0 ? 1.7 : 1.2, 1.5, angle, 0, 7); X.fill();
      }
      X.restore();
    } else if (beat >= 30 && beat < 66) {
      const fall = beat - 30;
      X.save();
      X.globalAlpha = 0.78;
      X.strokeStyle = "#851326";
      X.lineWidth = 1.2;
      X.beginPath();
      X.moveTo(x + 108, 163); X.lineTo(x + 107, Math.min(198, 164 + fall * 0.8));
      X.moveTo(x + 115, 164); X.lineTo(x + 116, Math.min(198, 166 + fall * 0.72));
      X.stroke();
      X.fillStyle = "#d21e35";
      X.beginPath(); X.ellipse(x + 107, Math.min(199, 164 + fall * 0.8), 1.3, 2, 0, 0, 7); X.fill();
      X.beginPath(); X.ellipse(x + 116, Math.min(199, 166 + fall * 0.72), 1.3, 2, 0, 0, 7); X.fill();
      X.restore();
    }

    // Dark rubble keeps the scene grounded without pale details crossing silhouettes.
    X.globalAlpha = 0.55;
    X.fillStyle = "#21141a";
    for (let b = 0; b < 4; b++) {
      const bx = x + 35 + b * 53;
      X.beginPath();
      X.moveTo(bx - 7, 199); X.lineTo(bx - 4, 194); X.lineTo(bx, 197);
      X.lineTo(bx + 4, 193); X.lineTo(bx + 8, 199); X.closePath(); X.fill();
      X.fillRect(bx - 10, 200, 19, 2);
    }
    X.restore();
  }
  X.restore();

  // Hanging chains, iron stakes, and distant damned silhouettes.
  X.save();
  X.lineWidth = 1;
  X.strokeStyle = "#080608";
  X.fillStyle = "#090607";
  for (let i = 0; i < 6; i++) {
    const x = i * 105 - (cam * 0.21 % 105) + 38;
    const length = 34 + (i % 3) * 18 + Math.sin(tm / 60 + i) * 2;
    X.beginPath();
    X.moveTo(x, 9);
    X.lineTo(x, length);
    X.stroke();
    for (let c = 0; c < length / 9; c++) {
      X.strokeRect(x - 3, 12 + c * 9, 6, 5);
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = i * 126 - (cam * 0.14 % 126) + 62;
    X.globalAlpha = 0.22;
    X.fillRect(x - 3, G - 73 - (i % 2) * 15, 6, 48);
    X.beginPath();
    X.arc(x, G - 78 - (i % 2) * 15, 5, 0, 7);
    X.fill();
  }
  X.restore();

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

  // Animated wall braziers cast hot light across the distant torture frames.
  X.save();
  for (let i = 0; i < 5; i++) {
    const x = i * 132 - (cam * 0.18 % 132) + 35;
    const pulse = Math.sin(tm / 3.5 + i * 1.8);
    const flameH = 22 + (pulse + 1) * 10;
    const y = G - 22;
    const glow = X.createRadialGradient(x, y - flameH * 0.4, 1, x, y - flameH * 0.4, 34 + flameH);
    glow.addColorStop(0, "#ff7a3577");
    glow.addColorStop(0.45, "#d8341e44");
    glow.addColorStop(1, "#ff391000");
    X.fillStyle = glow;
    X.beginPath(); X.arc(x, y - flameH * 0.4, 24 + flameH, 0, 7); X.fill();
    X.fillStyle = "#171016"; X.fillRect(x - 9, y, 18, 4);
    X.fillStyle = "#c52d1e";
    X.beginPath(); X.moveTo(x - 10, y); X.quadraticCurveTo(x - 7, y - flameH * 0.58, x - 2, y - flameH); X.quadraticCurveTo(x + 3, y - flameH * 0.78, x + 2, y - flameH * 0.3); X.quadraticCurveTo(x + 10, y - flameH * 0.74, x + 10, y); X.fill();
    X.fillStyle = "#ff8b2f";
    X.beginPath(); X.moveTo(x - 5, y); X.quadraticCurveTo(x - 4, y - flameH * 0.62, x, y - flameH * 0.78); X.quadraticCurveTo(x + 3, y - flameH * 0.48, x + 5, y); X.fill();
    X.fillStyle = "#ffe6a1"; X.fillRect(x - 1, y - 5, 2, 4);
  }
  X.restore();

  // Circle-specific atmospheric silhouettes
  X.save();
  if (ci === 1) {
    X.globalAlpha = 0.28;
    for (let i = 0; i < 18; i++) {
      const x = (i * 61 - tm * 0.18 - cam * 0.12) % (W + 30);
      const y = 54 + (i * 29 + tm * 0.23) % (G - 72);
      X.fillStyle = i % 3 ? "#d4488a" : "#e6a0bd";
      X.save(); X.translate(x, y); X.rotate(tm / 80 + i); X.fillRect(-2, -1, 5, 2); X.restore();
    }
  } else if (ci === 2) {
    X.globalAlpha = 0.42;
    X.fillStyle = "#9ea442";
    for (let i = 0; i < 10; i++) {
      const x = (i * 97 - cam * 0.12) % (W + 40);
      const y = 64 + (i * 17) % 92 + Math.sin(tm / 20 + i) * 5;
      X.beginPath(); X.ellipse(x, y, 4, 1.5, tm / 30 + i, 0, 7); X.fill();
    }
  } else if (ci === 3) {
    X.globalAlpha = 0.18;
    X.strokeStyle = "#ffe07a"; X.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const x = i * 64 - (cam * 0.1 % 64);
      X.beginPath(); X.moveTo(x, G - 38); X.lineTo(x + 8, G - 30); X.lineTo(x + 5, G - 18); X.stroke();
    }
  } else if (ci === 4) {
    X.globalAlpha = 0.24;
    X.strokeStyle = "#ff5a3a"; X.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const x = i * 103 - (cam * 0.15 % 103) + 18;
      X.beginPath(); X.moveTo(x, 68); X.bezierCurveTo(x - 25, 112, x + 28, 142, x - 4, G - 28); X.stroke();
    }
  } else if (ci === 5) {
    X.globalAlpha = 0.14;
    X.fillStyle = "#8c5ac7";
    for (let i = 0; i < 7; i++) {
      const x = i * 88 - (cam * 0.11 % 88) + 20;
      X.fillRect(x, 75, 2, G - 75);
      X.fillRect(x - 12, 88 + i % 3 * 18, 26, 2);
    }
  } else if (ci === 6) {
    X.globalAlpha = 0.22;
    X.strokeStyle = "#d84b32"; X.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const x = i * 124 - (cam * 0.13 % 124) + 25;
      X.beginPath(); X.moveTo(x, 42); X.lineTo(x + 24, 76); X.lineTo(x - 8, 112); X.stroke();
    }
  } else if (ci === 7) {
    X.globalAlpha = 0.16;
    X.fillStyle = "#45bdb0";
    for (let i = 0; i < 8; i++) {
      const x = i * 72 - (cam * 0.1 % 72) + 12;
      X.fillRect(x, 82 + i % 4 * 24, 35, 2);
      X.fillRect(x + 16, 82 + i % 4 * 24 - 7, 2, 16);
    }
  } else if (ci === 8) {
    X.globalAlpha = 0.2;
    X.fillStyle = "#557b91";
    for (let i = 0; i < 22; i++) {
      const x = (i * 53 - tm * 0.12 - cam * 0.09) % (W + 20);
      const y = 30 + (i * 37 + tm * 0.18) % (G - 45);
      X.fillRect(x, y, i % 4 === 0 ? 3 : 1, i % 4 === 0 ? 3 : 1);
    }
  }
  X.restore();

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

  X.save();
  X.globalAlpha = 0.12;
  X.strokeStyle = ac;
  X.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const x = i * 61 - (cam * 0.32 % 61);
    X.beginPath();
    X.moveTo(x, G + 8);
    X.lineTo(x + 14, G + 18);
    X.lineTo(x + 7, G + 30);
    X.stroke();
  }
  X.restore();

  X.save();
  X.globalAlpha = 0.18;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 137 - tm * 0.11 - cam * 0.18) % (W + 100) + (W + 100)) % (W + 100) - 50;
    const y = G + 13 + i * 9;
    X.fillStyle = ac;
    X.beginPath(); X.ellipse(x, y, 44, 3, 0, 0, 7); X.fill();
  }
  X.restore();

  // Glowing fissures and smoke make the ground feel unstable and scorched.
  X.save();
  for (let i = 0; i < 8; i++) {
    const x = i * 73 - (cam * 0.48 % 73) + 18;
    const flicker = 0.45 + 0.25 * Math.sin(tm / 14 + i);
    X.globalAlpha = flicker * 0.32;
    X.strokeStyle = "#ff3217";
    X.lineWidth = 7;
    X.beginPath();
    X.moveTo(x, G + 7);
    X.lineTo(x - 8, G + 17);
    X.lineTo(x + 4, G + 28);
    X.lineTo(x - 5, H - 2);
    X.stroke();
    X.globalAlpha = flicker;
    X.strokeStyle = "#ff5a1f";
    X.lineWidth = 1.5;
    X.beginPath();
    X.moveTo(x, G + 9);
    X.lineTo(x - 7, G + 18);
    X.lineTo(x + 3, G + 29);
    X.lineTo(x - 4, H - 2);
    X.stroke();
    X.globalAlpha = flicker * 0.75;
    X.strokeStyle = "#ffd05a";
    X.lineWidth = 0.7;
    X.beginPath();
    X.moveTo(x, G + 10);
    X.lineTo(x - 6, G + 18);
    X.lineTo(x + 2, G + 28);
    X.stroke();
  }
  X.restore();

  // Dark blood stains and small splashes mark the old stone, without graphic detail.
  X.save();
  for (let i = 0; i < 6; i++) {
    const span = W + 80;
    const x = ((i * 91 - cam * 0.42) % span + span) % span - 40;
    const y = G + 12 + (i % 3) * 15;
    const ripple = 0.8 + Math.sin(tm / 22 + i) * 0.12;
    X.globalAlpha = 0.78;
    X.fillStyle = "#3e0611";
    X.beginPath(); X.ellipse(x, y, 16 * ripple, 4, Math.sin(i) * 0.1, 0, 7); X.fill();
    X.fillStyle = "#751020";
    X.beginPath();
    X.moveTo(x - 15, y); X.quadraticCurveTo(x - 8, y - 5, x - 1, y - 2);
    X.quadraticCurveTo(x + 7, y - 6, x + 15, y); X.quadraticCurveTo(x + 5, y + 4, x - 10, y + 3);
    X.closePath(); X.fill();
    X.globalAlpha = 0.58;
    X.fillStyle = "#c03a40";
    X.beginPath(); X.ellipse(x - 4, y - 1, 5, 1, 0, 0, 7); X.fill();
    for (let s = 0; s < 3; s++) {
      const dropX = x + (s - 1) * (8 + (i % 2) * 3);
      X.globalAlpha = 0.65;
      X.fillStyle = "#76101e";
      X.beginPath(); X.arc(dropX, y - 5 - (s % 2) * 3, 1.4, 0, 7); X.fill();
    }
  }
  X.restore();

  // Molten pockets glow between the broken slabs; bubbles rise and pop.
  X.save();
  for (let i = 0; i < 4; i++) {
    const span = W + 60;
    const x = ((i * 139 - cam * 0.38) % span + span) % span - 30;
    const y = G + 36 + (i % 3) * 11;
    const pulse = 0.72 + Math.sin(tm / 10 + i * 2) * 0.16;
    X.globalAlpha = pulse * 0.68;
    const glow = X.createRadialGradient(x, y, 2, x, y, 39);
    glow.addColorStop(0, "#ff8a28");
    glow.addColorStop(0.55, "#d22a13");
    glow.addColorStop(1, "#3b080600");
    X.fillStyle = glow;
    X.beginPath(); X.ellipse(x, y, 39, 10, 0, 0, 7); X.fill();
    X.globalAlpha = pulse;
    X.fillStyle = "#e43b16";
    X.beginPath(); X.ellipse(x, y, 27, 4.5 + Math.sin(tm / 7 + i) * 1.5, 0, 0, 7); X.fill();
    X.fillStyle = "#ffbf45";
    X.beginPath(); X.ellipse(x + Math.sin(tm / 13 + i) * 7, y, 13, 2, 0, 0, 7); X.fill();
    if ((tm + i * 13) % 46 < 2) {
      X.globalAlpha = 0.7;
      X.fillStyle = "#ff9d35";
      X.beginPath(); X.arc(x + Math.sin(tm + i) * 7, y - 5, 1.5, 0, 7); X.fill();
    }
  }
  X.restore();

}

function drawTitleStorm() {
  const pulse = 0.78 + Math.sin(tm / 12) * 0.12;
  const cx = W * 0.5, cy = 44, rx = 72, ry = 30;
  const aura = X.createRadialGradient(cx, cy, 5, cx, cy, 118);
  aura.addColorStop(0, "#ff411f32");
  aura.addColorStop(0.55, "#a10e1a20");
  aura.addColorStop(1, "#10030800");
  X.fillStyle = aura;
  X.fillRect(cx - 120, 0, 240, 150);

  X.save();
  X.globalAlpha = 0.18 + Math.sin(tm / 7) * 0.06;
  X.strokeStyle = "#ff3b32";
  X.lineWidth = 1.5;
  for (let b = 0; b < 3; b++) {
    const side = b % 2 ? 1 : -1;
    const startX = side < 0 ? 24 + b * 18 : W - 24 - b * 18;
    const startY = 26 + b * 24;
    X.beginPath();
    X.moveTo(startX, startY);
    for (let p = 0; p < 6; p++) {
      X.lineTo(startX + side * (p * 8 + Math.sin(tm / 9 + b + p) * 4), startY + p * 12);
    }
    X.stroke();
  }
  X.restore();

  X.save();
  X.translate(cx, cy);
  X.globalAlpha = pulse;
  const core = X.createRadialGradient(0, 0, 2, 0, 0, rx);
  core.addColorStop(0, "#070307");
  core.addColorStop(0.46, "#19040d");
  core.addColorStop(0.76, "#7f1425");
  core.addColorStop(1, "#f04b2a00");
  X.fillStyle = core;
  X.beginPath(); X.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); X.fill();

  for (let ring = 0; ring < 4; ring++) {
    X.save();
    X.rotate(tm * (ring % 2 ? -0.008 : 0.006) + ring * 0.42);
    X.globalAlpha = 0.48 - ring * 0.08;
    X.strokeStyle = ring % 2 ? "#ff8b3d" : "#df2637";
    X.lineWidth = ring === 0 ? 2 : 1;
    X.beginPath(); X.ellipse(0, 0, rx - ring * 8, ry - ring * 3, 0, 0, Math.PI * 2); X.stroke();
    X.restore();
  }
  for (let strand = 0; strand < 3; strand++) {
    X.globalAlpha = 0.72;
    X.strokeStyle = strand === 1 ? "#ff9c45" : "#eb3540";
    X.lineWidth = strand === 1 ? 1.6 : 1;
    X.beginPath();
    for (let i = 0; i <= 56; i++) {
      const t = i / 56, a = t * Math.PI * 4 + tm * 0.035 + strand * Math.PI * 2 / 3;
      const r = 3 + t * (rx - 9);
      const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.38;
      if (i === 0) X.moveTo(x, y); else X.lineTo(x, y);
    }
    X.stroke();
  }
  X.globalAlpha = 0.9;
  X.fillStyle = "#ffb64d";
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 + tm / 28;
    const x = Math.cos(a) * (rx + 5), y = Math.sin(a) * (ry + 3);
    X.beginPath(); X.moveTo(x, y); X.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
    X.lineTo(x - Math.sin(a) * 2, y + Math.cos(a) * 2); X.closePath(); X.fill();
  }
  X.restore();

  X.save();
  for (let i = 0; i < 13; i++) {
    const x = (i * 43 + tm * (i % 3 + 1) * 0.2) % W;
    const y = G - 8 - (i * 17 % 36);
    const flicker = 0.6 + Math.sin(tm / 5 + i) * 0.25;
    X.globalAlpha = flicker;
    X.fillStyle = i % 3 ? "#f24b20" : "#ffc04a";
    X.beginPath();
    X.moveTo(x - 4, G + 2); X.quadraticCurveTo(x - 7, y + 7, x, y);
    X.quadraticCurveTo(x + 2, y + 9, x + 5, G + 2); X.fill();
  }
  X.globalAlpha = 0.72;
  for (let i = 0; i < 18; i++) {
    const x = (i * 67 + tm * (0.22 + (i % 4) * 0.08)) % W;
    const y = (G - 10 - (tm * (0.18 + (i % 3) * 0.05) + i * 19) % (G - 25));
    X.fillStyle = i % 4 ? "#fa5428" : "#ffb53b";
    X.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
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
function cleHand(e, y, k, ox) {
  const tab = CL_P[e.stagger > 0 ? "hurt" : e.am || "idle"] || CL_P.idle, fi = e.stagger > 0 ? 1 : e.af | 0, q = tab[((fi % tab.length) + tab.length) % tab.length], h = clPts(q).hand;
  return [e.x + ox + e.f * k * (h[0] - 32), y + k * (h[1] - 62)];
}

function drawHeart(x, y, s, col) {
  X.fillStyle = col;
  X.beginPath(); X.arc(x - s * 0.5, y - s * 0.3, s * 0.55, 0, 7); X.arc(x + s * 0.5, y - s * 0.3, s * 0.55, 0, 7); X.fill();
  X.beginPath(); X.moveTo(x - s * 1.02, y - s * 0.05); X.lineTo(x + s * 1.02, y - s * 0.05); X.lineTo(x, y + s * 1.05); X.closePath(); X.fill();
}

function cleFx(e, y, k, ox) {
  const [hx, hy] = cleHand(e, y, k, ox);
  X.save();
  const wz = e.wz;
  if (wz && wz.t > 0) {
    const u = 1 - wz.t / wz.tot, a = wz.a0 + (wz.a1 - wz.a0) * u;
    const tx = hx + e.f * Math.cos(a) * wz.reach, ty = hy + Math.sin(a) * wz.reach, sag = (1 - u) * 9 * (wz.a1 > wz.a0 ? 1 : -1);
    X.globalAlpha = Math.min(1, wz.t / 3 + 0.3);
    for (const [col, lw] of [["#2a1a30", 2.4], ["#9a6a98", 1]]) {
      X.strokeStyle = col; X.lineWidth = lw; X.beginPath(); X.moveTo(hx, hy);
      X.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 - sag - 3, tx, ty); X.stroke();
    }
    if (u > 0.35) { X.fillStyle = "#fff4d0"; X.fillRect(tx - 1.5, ty - 1.5, 3, 3); X.fillStyle = "#ffd070"; X.fillRect(tx - 4, ty - 0.5, 8, 1); X.fillRect(tx - 0.5, ty - 4, 1, 8); }
  }
  if (p.grab && p.grab.e === e && p.grab.snare) {
    const tx = p.x, ty = p.y - 26;
    X.strokeStyle = "#2a1a30"; X.lineWidth = 2.2; X.beginPath(); X.moveTo(hx, hy); X.lineTo(tx, ty); X.stroke();
    X.strokeStyle = "#b83c58"; X.lineWidth = 1; X.beginPath(); X.moveTo(hx, hy); X.lineTo(tx, ty); X.stroke();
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
    X.globalAlpha = a; X.fillStyle = "#cfefff"; X.font = "7px Cinzel,Georgia,serif"; X.textAlign = "center";
    X.fillText("PARRY", e.x, y - e.h - 20);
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
  const y = e.y - (e.fy ? e.fy + Math.sin(tm / 15 + e.x) * 3 : 0) | 0;
  bossArrival(e, y);
  const luc = e.boss && e.luc, ant = e.boss && e.ant, mal = e.boss && e.mal, ger = e.boss && e.ger, fur = e.boss && e.fur, cer = e.boss && e.cer, min = e.boss && e.min, arg = e.boss && e.arg, mid = e.boss && e.mid, hom = e.boss && e.hom, vir = e.boss && e.vir, cle = e.boss && e.cle, plu = e.boss && e.plu;
  if (arg && e.hid) return;
  if (e.boss && (e.mnt || e.nes)) { vioDraw(e); return; }
  const k = luc ? LC_K : ant ? AN_K : mal ? MAL_K : ger ? GER_K : fur ? FU_K : cer ? CB_K : plu ? PL_K : min ? MN_K : arg ? 1 : hom ? 1.3 : vir ? 1.3 : cle ? 1.25 : mid ? (e.mid === 2 ? 1.22 : 1.18) : e.boss ? BD[e.bi].s : 1;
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
    ? (e.stagger > 0 ? mkArg(e.arg, "hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkArg(e.arg, "hurt", 0) : mkArg(e.arg, e.am || "idle", e.af | 0))
    : hom ? (e.stagger > 0 ? mkHom("hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkHom("hurt", 0) : mkHom(e.am || "idle", e.af | 0))
    : vir ? (e.stagger > 0 ? mkVir(0, "hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkVir(0, "hurt", 0) : mkVir(0, e.am || "idle", e.af | 0))
    : cle ? (e.stagger > 0 ? mkCle("hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkCle("hurt", 0) : mkCle(e.am || "idle", e.af | 0))
    : mid ? (e.stagger > 0 ? mkMid(e.mid, "hurt", 1) : (e.hurtT > 0 && !e.mv) ? mkMid(e.mid, "hurt", 0) : mkMid(e.mid, e.am || "idle", e.af | 0))
    : e.boss ? mkB(e.bi, e.m || "idle", fr, e.form, e.skin) : mkE(e.t, e.m || "idle", fr, e.elite, e.vi);
  const ox = arg ? e.f * (8 - s.hx) : hom ? e.f * 6 * k : vir ? e.f * 6 * k : cle ? e.f * 4 * k : 0; // sprite is authored off-centre for sword room; s.hx = in-canvas body shift

  if (arg && (e.am === "dash" || e.am === "air" || (e.vx || 0) !== 0)) {
    X.save();
    X.globalAlpha = 0.28; ds(s, e.x - e.f * 9 + ox, y, e.f, k);
    X.globalAlpha = 0.14; ds(s, e.x - e.f * 18 + ox, y, e.f, k);
    X.restore();
  }

  if (e.boss && !cer && !ger && !mal && !ant && !luc && (arg ? (e.rg || e.arg === 3 || e.am === "dash") : (e.rg || e.form >= 2 || e.chg > 0))) {
    X.save();
    X.globalAlpha = 0.22 + 0.1 * Math.sin(tm / 5);
    X.fillStyle = e.a || "#c22";
    X.beginPath(); X.arc(e.x, y - e.h * 0.5, e.w * 0.8, 0, 7); X.fill();
    X.restore();
  }

  if (!e.boss) {
    const aura = e.t === "wraith" ? "#8f72cf" : e.t === "brute" ? "#f04432" : "#ff5434";
    X.save();
    X.globalAlpha = 0.16 + 0.04 * Math.sin(tm / 7 + e.x);
    X.fillStyle = aura;
    X.beginPath(); X.ellipse(e.x, y - e.h * 0.42, e.w * 1.15, e.h * 0.58, 0, 0, 7); X.fill();
    X.globalAlpha = 0.4;
    X.strokeStyle = aura;
    X.lineWidth = 1;
    X.beginPath(); X.ellipse(e.x, y - e.h * 0.42, e.w * 0.72, e.h * 0.52, 0, Math.PI, Math.PI * 2); X.stroke();
    X.restore();
  }

  if (arg) argDraw(e, y, 0);
  if (hom) homFx(e, y, k, ox);
  if (vir) virGlow(e, y, k, ox);
  if (cle) cleFx(e, y, k, ox);
  if (min) minFx(e);
  if (cer) cerFx(e);
  if (plu) pluFx(e);
  if (fur) furFx(e, y);
  if (ger) gerFx(e, y);
  if (mal) malFx(e, y);
  if (ant) antFx(e);
  if (luc) { lucFx(e); lucTrail(e); }
  const va = vir ? Math.max(0, Math.min(1, e.al ?? 1)) : 1;
  if (va > 0.02) {
    const impact = Math.min(1, Math.max(0, (e.hurtT || 0) / 8));
    X.save();
    if (impact > 0) {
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
    else if (ger) dsGer(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed);
    else if (mal) dsMal(s, e.x, y, e.f, k, e.fl > 0 && !SET.flashRed);
    else ds(s, e.x + ox, y, e.f, k, e.fl > 0 && !SET.flashRed);
    if (va < 1) X.restore();
    X.restore();
  }
  if (!e.boss && e.t !== "imp") {
    const weapon = WT[ET[e.t].wp];
    const weaponAngle = e.m === "atk" ? Math.sin(tm / 2 + e.x) * 0.48 : e.m === "wu" ? -0.72 : Math.sin(tm / 20 + e.x) * 0.06;
    X.save();
    X.translate(e.x + e.f * (e.t === "brute" ? 22 : 24), y - 28);
      X.scale(e.f * 0.38 * weaponScale(weapon), 0.38 * weaponScale(weapon));
    X.rotate(weaponAngle);
    X.drawImage(ws(weapon).cv, -32, -56, 64, 64);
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
  if (!e.boss) {
    X.fillStyle = "#000"; X.fillRect(e.x - 9, y - e.h - 8, 18, 2);
    X.fillStyle = e.elite ? "#e0b030" : "#a11";
    X.fillRect(e.x - 9, y - e.h - 8, 18 * Math.max(0, e.hp) / e.mh, 2);
  }
  if (e.chill > 0) { X.fillStyle = "#8be6f0"; X.fillRect(e.x - 4, y - e.h - 12, 3, 3); }
  if (e.bn > 0) { X.fillStyle = "#f80"; X.fillRect(e.x + 1, y - e.h - 12, 3, 3); }
  if (e.bld > 0) { X.fillStyle = "#c01830"; X.fillRect(e.x - 4, y - e.h - 12, 3, 3); }
  if (e.acd > 0) { X.fillStyle = "#8ee020"; X.fillRect(e.x + 6, y - e.h - 12, 3, 3); }
}

const SW = { claw: [-1.05, 1.65], cleaver: [-2.65, 1.05], scythe: [-2.45, 2.35], spear: [-0.25, 0.25], whip: [-2.8, 2.2], greatsword: [-2.8, 1.15], relic: [-1.6, 2.15] };
const sa = w => {
  const [a, b] = SW[w.k] || SW.relic;
  const t = Math.max(0, Math.min(1, (12 - p.atk) / 12));
  const strike = w.k === "claw" ? Math.min(1, Math.max(0, (t - 0.12) / 0.58)) : Math.min(1, Math.max(0, (t - 0.2) / 0.62));
  const ease = strike * strike * (3 - 2 * strike);
  const weight = w.k === "greatsword" ? 0.18 : w.k === "cleaver" ? 0.1 : w.k === "whip" ? -0.12 : 0.04;
  return a + (b - a) * ease + Math.sin(t * Math.PI) * weight + (t > 0.78 ? (t - 0.78) * 0.45 : 0);
};

function slash(w) {
  const t = Math.max(0, Math.min(1, (12 - p.atk) / 12)), r = w.r + (p.combo === 2 ? 10 : 0);
  const swing = Math.max(0, Math.min(1, (t - 0.18) / 0.68)), fade = Math.max(0, 1 - Math.max(0, t - 0.74) * 3.4);
  const ps = w.ps || [];
  const weaponGlow = { claw: "#c33b4c", cleaver: "#c9aeb0", scythe: "#b9a2c6", spear: "#8bb4c2", whip: "#db6780", greatsword: "#e78546" };
  let pale = "#f4e3cd", crimson = weaponGlow[w.k] || "#b52e45", deep = "#32131d";
  if (w.k === "sword") { const F = w.fx || ["#2a2630", "#9a90a0", "#f4eef8"]; deep = F[0]; crimson = F[1]; pale = F[2]; }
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

function af(i, x, y, f, sx = 1, sy = 1) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * DANTE_SCALE * sx, DANTE_SCALE * sy);
  X.drawImage(ATL, (i % 7) * CW, (i / 7 | 0) * CH, CW, CH, -AXC / 2, -CH / 2, CW / 2, CH / 2);
  X.restore();
}

function dPa() {
  const w = p.w, f = p.f, two = DT_TWO[w.k] ? 1 : 0;
  let st, fr = 0, v = "", t = 0, sx = 1, sy = 1, dx = 0, dy = 0;
  if (p.roll > 0) { st = "dash"; fr = Math.min(4, (14 - p.roll) / 14 * 5 | 0); }
  else if (p.atk > 0) { st = "atk"; v = dtVariant(w); t = Math.max(0, Math.min(0.999, (12 - p.atk) / 12)); fr = t * 8 | 0; }
  else if (p.plunge) { st = "plunge"; v = dtVariant(w); fr = (tm / 4 | 0) & 1; }
  else if (p.parry > 0) { st = "parry"; fr = p.parry > 5 ? 0 : 1; }
  else if (p.guard > 0) { st = "guard"; fr = (tm / 20 | 0) & 1; }
  else if (p.hs > 0) { st = "hurt"; fr = (p.hs > 4 ? 0 : 1) + (p.y < pFloor() ? 2 : 0); }
  else if (p.y < pFloor()) { st = "jump"; fr = p.vy < -6 ? 0 : p.vy < -1.5 ? 1 : p.vy < 1.5 ? 2 : 3; }
  else if (p.ld > 0) st = "land";
  else if (Math.abs(p.vx) > 0.8) { st = p.rn > 25 ? "run" : "walk"; fr = (tm / (p.rn > 25 ? 4 : 6) | 0) & 7; }
  else { st = "idle"; fr = (tm / 14 | 0) & 3; }
  const sp = dtSprite(st, fr, v, two);

  if (p.roll > 0) { sx = 1.04; sy = 0.96; }
  else if (p.atk > 0) { const pulse = Math.sin(t * Math.PI); sx = 1 + 0.03 * pulse; sy = 1 - 0.02 * pulse; }
  else if (p.ld > 0) {
    const impact = p.ld / 6;
    sx = 1 + 0.08 * impact; sy = 1 - 0.12 * impact; dy = 1.2 * impact;
  }

  if (p.atk > 0 || p.plunge) slash(p.atk > 0 && p.extM > 1 ? Object.assign({}, w, { r: w.r * p.extM }) : w);
  X.save();
  if (p.inv > 0 && p.inv % 8 < 3) X.globalAlpha = 0.72;
  if (p.roll > 0) {
    X.globalAlpha *= 0.16; dtBlit(X, sp, p.x - f * 14, p.y, f, sx, sy);
    X.globalAlpha *= 0.55; dtBlit(X, sp, p.x - f * 7, p.y, f, sx, sy);
    X.globalAlpha = 1;
    if (p.inv > 0 && p.inv % 8 < 3) X.globalAlpha = 0.72;
  }
  dtBlit(X, sp, p.x + dx, p.y + dy, f, sx, sy);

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
    let ang;
    if (st === "atk") ang = dtWAng(w, v, (fr + 0.5) / 8);
    else if (st === "plunge") ang = dtWAng(w, v, 0.45);
    else ang = (dtRestAng[st] != null ? dtRestAng[st] : 0.42) + (st === "idle" ? Math.sin(tm / 16 + p.x) * 0.035 : 0);
    X.save();
    const back = st === "idle" || st === "walk" || st === "land" ? 3 : 0;   // the held sword sits a little further behind Dante
    X.translate(p.x + dx + f * (sp.hand[0] * DT_SC * sx - back), p.y + dy + sp.hand[1] * DT_SC * sy);
    X.scale(f * DANTE_SCALE * sx, DANTE_SCALE * sy);
    X.rotate(ang);
    X.scale(0.62 * weaponScale(w), 0.62 * weaponScale(w));
    X.drawImage(ws(w).cv, -32, -56, 64, 64);
    if (w.k === "sword" && SWS.rel) { try { swAura(X, SWS.rel, tm); } catch (e) {} }
    X.restore();
  }
  X.restore();
}

function dP() {
  if (p.hidden) return;
  { dPa(); dShock(); return; }
  const air = p.y < pFloor(), m = p.roll > 0 ? "dash" : p.atk > 0 ? "atk" : air ? "walk" : p.rn > 25 ? "run" : Math.abs(p.vx) > 0.8 ? "walk" : "idle";
  const fr = m === "dash" ? 0 : m === "atk" ? Math.min(7, (12 - p.atk) / 12 * 8 | 0) : air ? 2 : (tm / (m === "run" ? 4 : m === "walk" ? 6 : 12) | 0) & 7;
  if (p.atk > 0) slash(p.w);
  const s = mkP(m, fr);
  ds(s, p.x, p.y, p.f, DANTE_SCALE);
  if (p.w !== FIST) {
    X.save();
    X.translate(p.x + p.f * 10, p.y - 18);
    X.scale(p.f * 0.44 * weaponScale(p.w), 0.44 * weaponScale(p.w));
    X.rotate(p.atk > 0 ? sa(p.w) : Math.sin(tm / 16) * 0.04);
    X.drawImage(ws(p.w).cv, -32, -56, 64, 64);
    X.restore();
  }
  dShock();
  dGuilty();
  dCerPoison();
}

// Midas's grab: a big button prompt, an escape meter that fills with taps, and a crush timer.
function drawGrabPrompt() {
  const g = p.grab;
  if (!g || g.snare || g.min || g.drag || g.mal) return;
  const dv = !!g.dev, jd = !!g.judge, an = !!g.ant, sed = !!g.sed || jd, ac = dv ? "#d8e070" : jd ? "#e8dcf6" : sed ? "#ff7ab8" : "#ffe07a", ac2 = dv ? "#8a9a2a" : jd ? "#a58ad8" : sed ? "#ff3a8c" : "#e0b030";
  const lab = (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, ""), cx = W / 2, cy = 64;
  const pulse = g.pop > 0 ? 1.22 : 1 + Math.sin(tm / 6) * 0.05;
  X.save();
  X.fillStyle = "#0a0405cc"; X.fillRect(cx - 66, cy - 30, 132, 76);
  X.strokeStyle = dv ? "#a6b03a" : jd ? "#cdb8ee" : sed ? "#ff7ab8" : "#c9a227"; X.lineWidth = 1; X.strokeRect(cx - 65.5, cy - 29.5, 131, 75);
  X.textAlign = "center"; X.fillStyle = ac; X.font = "8px Cinzel,Georgia,serif";
  X.fillText(g.lab ? g.lab : dv ? "DEVOURED! MASH TO ESCAPE!" : an ? "CRUSHED! MASH TO ESCAPE!" : g.coil ? "COILED! MASH TO ESCAPE!" : g.fur ? "CARRIED! MASH TO BREAK FREE!" : jd ? "RESIST THE JUDGEMENT!" : sed ? "RESIST HER! MASH!" : "MASH TO BREAK FREE!", cx, cy - 18);
  X.translate(cx, cy + 3); X.scale(pulse, pulse);
  X.fillStyle = g.pop > 0 ? (jd ? "#7a5ab8" : sed ? "#b83c78" : "#b8821c") : (jd ? "#35244f" : sed ? "#5a1038" : "#5a1a10"); X.beginPath(); X.arc(0, 0, 13, 0, 7); X.fill();
  X.strokeStyle = ac; X.lineWidth = 2; X.beginPath(); X.arc(0, 0, 13, 0, 7); X.stroke();
  X.fillStyle = "#fff4d0"; X.font = "bold 12px Cinzel,Georgia,serif"; X.textBaseline = "middle";
  X.fillText(lab.length > 3 ? "⚔" : lab, 0, 1);
  X.restore();
  X.fillStyle = "#000"; X.fillRect(cx - 55, cy + 21, 110, 7);
  X.fillStyle = ac2; X.fillRect(cx - 54, cy + 22, 108 * Math.min(1, g.prog / 100), 5);
  if (g.coil) return;
  if (an) { const k = Math.min(1, g.ticks / 12); X.fillStyle = "#000"; X.fillRect(cx - 55, cy + 31, 110, 3); X.fillStyle = k > 0.6 ? "#ff4040" : "#9ad8ff"; X.fillRect(cx - 54, cy + 31.5, 108 * k, 2); return; }
  X.fillStyle = "#000"; X.fillRect(cx - 55, cy + 31, 110, 3);
  X.fillStyle = g.t / g.max > 0.7 ? "#ff4040" : "#a11"; X.fillRect(cx - 54, cy + 31.5, 108 * Math.max(0, 1 - g.t / g.max), 2);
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
  X.fillText(fragments.length >= 9 ? "Past Lucifer the way down becomes the way up. Dante climbs toward the living world." : "Lucifer has fallen—yet fragments of the Ledger still echo below.", W / 2, 110);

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

  X.fillStyle = "#c9a227"; X.font = "9px Cinzel,Georgia,serif";
  X.fillText(`Slain: ${STATS.kills} · Bosses: ${STATS.bosses} · Parries: ${STATS.parries}`, W / 2, 210);
  X.fillStyle = "#d8c9a3";
  X.fillText(`Press Enter — Begin New Game+ ${ngp + 1}`, W / 2, 234);
}

let grabUI = false;
function draw() {
  if (typeof syncMb === "function") syncMb();
  tm++;
  const gu = !!(p.grab && !p.grab.snare && !p.grab.min && !p.grab.drag);
  if (gu !== grabUI) { grabUI = gu; document.body.classList.toggle("grabbed", grabUI); }
  X.setTransform(2, 0, 0, 2, 0, 0);
  const [nm, bg, ac] = CI[ci];

  X.save();
  if (sh > 0) {
    const sk = (SET.sk ? 1 : 0) * (SET.skInt ?? 1);
    X.translate((R() - 0.5) * sh * sk, (R() - 0.5) * sh * sk);
    sh--;
  }
  drawBackdrop(bg, ac);
  if (st === "title") {
    drawTitleStorm();
    X.restore();
    return;
  }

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
    } else if (hz.type === "cacid") drawCerPool(hz);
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
    X.globalAlpha = 0.7; X.strokeStyle = pt.mn ? HM_C.soul : ac; X.lineWidth = 2;
    X.beginPath(); X.ellipse(pt.x, G - 2, 12 + Math.sin(tm / 4) * 3, 4, 0, 0, 7); X.stroke();
    X.restore();
  }

  // Drops & dynamic additive glow
  for (const d of dr) {
    const y = G - 14 + Math.sin(tm / 10 + d.x) * 2;
    if (d.g) ds(coin(), d.x, y + 14, 1);
    else if (d.o) ds(orb(), d.x, y + 14, 1);
    else if (d.rel) { const ic = relicIcon(d.rel, 1), cc = RELIC[d.rel].c; X.save(); X.globalCompositeOperation = "lighter"; X.globalAlpha = 0.3 + 0.15 * Math.sin(tm / 7); X.fillStyle = cc; X.beginPath(); X.arc(d.x, y + 2, 13, 0, 7); X.fill(); X.restore(); X.drawImage(ic, d.x - 12, y - 8 + Math.sin(tm / 10) * 2); }
    else if (d.it) { const ic = itemIcon(d.it, 1), cc = itemDef(d.it).c; X.save(); X.globalCompositeOperation = "lighter"; X.globalAlpha = 0.22 + 0.1 * Math.sin(tm / 8); X.fillStyle = cc; X.beginPath(); X.arc(d.x, y + 8, 7, 0, 7); X.fill(); X.restore(); X.drawImage(ic, d.x - 8, y + Math.sin(tm / 9 + d.x) * 1.2); }
    else if (d.sc) drawScrollDrop(d, y);
    else {
      X.save();
      X.globalCompositeOperation = "lighter";
      X.globalAlpha = 0.25; X.fillStyle = d.w.c; X.beginPath(); X.arc(d.x, y, 10, 0, 7); X.fill();
      X.restore();
      X.save(); X.translate(d.x, y); X.rotate(0.8); X.scale(0.42 * weaponScale(d.w), 0.42 * weaponScale(d.w));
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
  for (let i = acidRings.length - 1; i >= 0; i--) { const a = acidRings[i]; if (++a.t > 30) { acidRings.splice(i, 1); continue; }
    X.save(); X.globalAlpha = 1 - a.t / 30; X.strokeStyle = "#8ee020"; X.lineWidth = 1.5; X.beginPath(); X.ellipse(a.x, G - 4, 6 + a.t * 2, 2 + a.t * 0.5, 0, 0, 7); X.stroke(); X.restore(); }
  drawCerDead();
  drawPluThrone();
  drawPluDead();
  drawLedges();
  drawCurseDoor();
  drawFurDead();
  drawGerDead();
  drawMalDead();
  antMound();
  drawAntDead();
  lucThrone();
  lucDeadDraw();
  drawVioDead();
  portalDraw();
  en.forEach(e => { if (e.echo) { X.save(); X.filter = "hue-rotate(170deg) saturate(1.3) brightness(1.1)"; dE(e); X.restore(); } else if (e.gld > 0) { X.save(); X.filter = "sepia(1) saturate(6) brightness(1.25) hue-rotate(-8deg)"; dE(e); X.restore(); } else dE(e); });
  drawKit();
  drawShat();
  for (const o of pj) drawProjectile(o);
  lucBoomDraw();
  if (st !== "title") { if (goldStat) dGoldStat(); else dP(); }

  for (const f of fx) {
    X.fillStyle = f.c;
    if (f.t) { X.font = "7.5px Cinzel,Georgia,serif"; X.textAlign = "center"; X.fillText(f.t, f.x, f.y); }
    else X.fillRect(f.x | 0, f.y | 0, 2, 2);
  }
  X.restore();
  { const fa = shatFlash(); if (fa) { X.save(); X.globalAlpha = fa; X.fillStyle = "#fff4ff"; X.fillRect(0, 0, W, H); X.restore(); } }
  lucOverlay();

  // Foreground drifting embers & vignette
  for (let i = 0; i < 44; i++) {
    const x = (i * 97 + tm * 0.28 * (1 + i % 3) - cam * 0.02) % W;
    const y = H - ((tm * (0.32 + (i % 4) * 0.08) + i * 53) % H);
    X.fillStyle = i % 4 === 0 ? "#ffe2a1" : i % 3 === 0 ? "#e64b27" : ac;
    X.globalAlpha = 0.22 + (i % 5) * 0.08;
    X.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
  }
  X.globalAlpha = 0.09;
  X.fillStyle = "#ff3b1f";
  X.fillRect(0, G - 8, W, 8);
  X.globalAlpha = 1;
  X.restore();

  const v = X.createRadialGradient(W / 2, H * 0.48, 82, W / 2, H * 0.48, 300);
  v.addColorStop(0, "#0000");
  v.addColorStop(0.62, "#08020420");
  v.addColorStop(0.84, "#08020477");
  v.addColorStop(1, "#020102ef");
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

  if (p.hp / p.mhp < 0.28) {
    X.save();
    X.globalAlpha = 0.18 + 0.12 * Math.max(0, Math.sin(tm / 10));
    X.strokeStyle = "#df2424";
    X.lineWidth = 4;
    X.strokeRect(2, 2, W - 4, H - 4);
    X.restore();
  }

  // Roll cooldown pip
  X.fillStyle = "#000b"; X.fillRect(128, 8, 36, 8);
  X.fillStyle = p.dc > 0 ? "#666" : "#c9a227";
  X.fillRect(129, 9, 34 * (1 - Math.min(1, p.dc / 40)), 6);
  X.strokeStyle = "#7a5e20"; X.strokeRect(128.5, 8.5, 35, 7);

  slot(6, 21, p.w, "");
  drawKitHud(6, 47);

  // HUD Top-Right (shifted left of #mb button at far top-right)
  X.textAlign = "right"; X.fillStyle = "#d8c9a3"; X.font = "8.5px Cinzel,Georgia,serif";
  X.fillText(`Circle ${RM[ci]} · ${nm} — ${n}/10`, W - hudRX, 14);
  X.fillText((mode === "bossrush" ? `Boss Rush ${bossRushIdx + 1}/18` : mode === "run" ? runHudLine() : mode === "endless" && endless ? `Endless · Wave ${endless.wave}` : `Depth ${lv} / 90`) + (ngp ? ` · NG+${ngp}` : ""), W - hudRX, 25);
  X.fillStyle = "#e0b030";
  X.fillText(`Coins ${p.gd} · ${DIFFS[diff].n}` + (curse ? " · Cursed" : ""), W - hudRX, 36);
  drawTdoorHud();
  if (streak >= 1 && mkShow) drawMultiKill();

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

  // Boss HP bar (bosses have no stagger bar: only a parry staggers them)
  const bosses = en.filter(e => e.boss);
  if (bosses.length === 1) {
    const b = bosses[0];
    const two = !!b.mid || !!b.luc; // Midas: ONE bar with two layers, one per phase. Gold layer on top (phase I), red layer beneath (phase II)
    const half = b.mh / 2;
    X.fillStyle = "#000b"; X.fillRect(130, 245, 220, 9);
    if (two) {
      const f2 = Math.max(0, Math.min(1, b.hp / half));
      const f1 = Math.max(0, Math.min(1, (b.hp - half) / half));
      if (f1 > 0) {                                           // phase I: the gold layer drains, revealing the red layer under it
        X.fillStyle = b.luc ? "#2a78d8" : "#a11"; X.fillRect(131, 246, 218, 7);
        X.fillStyle = b.luc ? "#16407e" : "#6b1010"; X.fillRect(131, 251, 218, 2);
        X.fillStyle = "#d9a520"; X.fillRect(131, 246, 218 * f1, 7);
        X.fillStyle = "#f2cf62"; X.fillRect(131, 246, 218 * f1, 2);
        X.fillStyle = "#8a6a14"; X.fillRect(131, 251, 218 * f1, 2);
      } else {                                                // phase II: the red layer drains
        X.fillStyle = b.luc ? "#2a78d8" : "#a11"; X.fillRect(131, 246, 218 * f2, 7);
        X.fillStyle = b.luc ? "#8fd4ff" : "#d33"; X.fillRect(131, 246, 218 * f2, 2);
      }
    } else {
      X.fillStyle = "#a11"; X.fillRect(131, 246, 218 * Math.max(0, b.hp) / b.mh, 7);
    }
    const ph2 = b.mid === 2 || b.ph === 2;
    X.strokeStyle = two && ph2 ? (b.luc ? "#6bd2ff" : "#ff5265") : "#c9a227"; X.strokeRect(130.5, 245.5, 219, 8);
    if (two) { X.font = "5.5px Cinzel,Georgia,serif"; X.textAlign = "right"; X.fillStyle = ph2 ? (b.luc ? "#8fd4ff" : "#ff8a8a") : "#ffe07a"; X.fillText(ph2 ? "II" : "I", 127, 252); }
    X.fillStyle = "#c9a227"; X.textAlign = "center"; X.font = "8px Cinzel,Georgia,serif";
    X.fillText((b.bossName || BS[ci][n / 5 - 1]) + (two && !b.luc ? ` · Phase ${ph2 ? "II" : "I"}` : "") + (b.stagger > 0 ? " · STAGGERED" : ""), W / 2, 241);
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
  let sty = 54;
  if (p.gold > 0) { X.fillStyle = "#ffe07a"; X.fillText("GOLDEN CURSE · " + Math.ceil(p.gold / 60) + "s", W / 2, sty); sty += 12; }
  if (p.shock > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ffffff" : HOM_GOLD; X.fillText("ELECTROCUTED · " + (p.shock / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.stun > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ffffff" : "#c9b8c8"; X.fillText("STUNNED · " + (p.stun / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.brn > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ffd36a" : "#ff7a26"; X.fillText("BURNING · " + (p.brn / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.bld > 0) { X.fillStyle = (tm >> 2) & 1 ? "#ff6070" : "#b01828"; X.fillText("BLEEDING · " + (p.bld / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.psn > 0) { X.fillStyle = (tm >> 3) & 1 ? "#d8e070" : "#a6b03a"; X.fillText("POISONED · " + (p.psn / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  { const bl = Object.keys(p.buff || {}).filter(k => p.buff[k] > 0); for (const k of bl) { X.fillStyle = "#ffe9a8"; X.fillText(BUFF_N[k] + " · " + Math.ceil(p.buff[k] / 60) + "s", W / 2, sty); sty += 12; } }
  if (p.acid > 0) { X.fillStyle = (tm >> 3) & 1 ? "#c8f060" : "#7ab030"; X.fillText("ACID · " + (p.acid / 60).toFixed(1) + "s", W / 2, sty); sty += 12; }
  if (p.guilty > 0) { X.fillStyle = (tm >> 3) & 1 ? "#ffffff" : "#cdb8ee"; X.fillText("GUILTY · " + (p.guilty / 60).toFixed(1) + "s · cannot damage or parry Minos", W / 2, sty); sty += 12; }
  drawGrabPrompt();
  if (mt > 0) X.fillText(msg, W / 2, 192);
  if (near) drawGroundComparison();
  if (lootNear) X.fillText(lootNear === 2 ? "E — Speak with Virgil’s Echo" : "E — Enter the Endless portal", W / 2, H - 14);

  if (toastCur) {
    X.fillStyle = "#12080ae6"; X.fillRect(W / 2 - 96, 26, 192, 24);
    X.strokeStyle = "#e0b030"; X.strokeRect(W / 2 - 95.5, 26.5, 191, 23);
    X.fillStyle = "#ffe07a"; X.font = "7.5px Cinzel,Georgia,serif";
    X.fillText("ACHIEVEMENT: " + toastCur.n, W / 2, 37);
    X.fillStyle = "#d8c9a3"; X.font = "6.5px Cinzel,Georgia,serif";
    X.fillText(toastCur.d, W / 2, 46);
  }

  if (st === "dead") ov("THOU HAST FALLEN", mode === "endless" ? "The Grinding ends — tap or press Enter (coins are kept)" : mode === "run" ? `The Pilgrimage ends at stage ${run ? run.i + 1 : 0} — tap or press Enter (Embers are kept)` : "Tap the screen or press Enter — retry this trial" + (DIFFS[diff].keepStored ? " (stored weapon kept)" : ""));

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
      if (NP[bestSel]) { const q = npSprite(bestSel, 0, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 6 | 0) & 7); g.drawImage(q.cv, 0, 0, q.cv.width, q.cv.height, -30, 16, 316, 260); return; }
      const s = mkE(bestSel, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 6 | 0) & 7, 0, 0);
      g.drawImage(s.cv, 0, 0, 128, 128, 42, 44, 176, 176);
      return;
    } else if (typeof bestSel === "number" && DISC.bosses[bestSel]) {
      if (bestSel === 17) { const a = mkLuc(0, "idle", (T / 12 | 0) % 6); g.drawImage(a.cv, 0, 0, a.cv.width, a.cv.height, 8, 28, 240, 208); return; }
      if (bestSel === 16) { const a = mkAnt("idle", (T / 12 | 0) % 6); g.drawImage(a.cv, 0, 0, a.cv.width, a.cv.height, 8, 28, 240, 191); return; }
      const s = mkB(bestSel, (T / 30 | 0) % 2 ? "walk" : "idle", (T / 7 | 0) & 7, 1, 0);
      g.drawImage(s.cv, 0, 0, 128, 128, 28, 30, 200, 200);
      return;
    }
  }

  const w = tb === 2 && p.w === FIST ? { k: "relic", c: "#e0b030", r: 48 } : p.w;
  const pt = (T % 44) / 44, dv = w.k === "spear" ? "p" : "h", psc = 3;
  const dsp = tb === 1 ? dtSprite("run", (T / 7 | 0) & 7, "", 0) : tb === 2 ? dtSprite("atk", Math.min(7, pt * 8 | 0), dv, DT_TWO[w.k] ? 1 : 0) : tb === 3 ? dtSprite("dash", 2, "", 0) : dtSprite("idle", (T / 14 | 0) & 3, "", 0);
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
    g.drawImage(ws(w).cv, -32, -56, 64, 64);
  }
  g.restore();
}

// Dante turned to gold by Midas: draw him as usual, then recolour exactly the pixels he changed into shaded gold, with a slow glint.
function dGoldStat() {
  let m = null, before = null, x0 = 0, y0 = 0, w = 0, h = 0;
  try {
    m = X.getTransform();
    const sx = m.a * p.x + m.e, sy = m.d * p.y + m.f;
    x0 = Math.max(0, Math.floor(sx - 44 * m.a)); y0 = Math.max(0, Math.floor(sy - 70 * m.d));
    w = Math.min(C.width - x0, Math.ceil(88 * m.a)); h = Math.min(C.height - y0, Math.ceil(80 * m.d));
    before = X.getImageData(x0, y0, w, h);
  } catch (err) { before = null; }
  dP();
  if (before) {
    try {
      const after = X.getImageData(x0, y0, w, h), a = after.data, b = before.data;
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) {
          const l = (a[i] + a[i + 1] + a[i + 2]) / 3, g = (((i >> 2) % w) + ((i >> 2) / w | 0) * 2 + (tm >> 1)) % 60 < 3 ? 70 : 0;
          a[i] = Math.min(255, l * 1.35 + 70 + g); a[i + 1] = Math.min(255, l * 1.1 + 40 + g); a[i + 2] = Math.min(255, l * 0.35 + 6 + g * 0.6);
        }
      }
      X.putImageData(after, x0, y0);
    } catch (err) { /* keep the normal sprite */ }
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
  X.font = `bold ${n >= 7 ? 17 : n >= 3 ? 14 : 11}px Cinzel,Georgia,serif`;
  X.fillStyle = "#000"; X.fillText(name, 1, 1);
  X.fillStyle = c; X.fillText(name, 0, 0);
  X.shadowBlur = 0;
  if (n >= 2) { X.font = "8px Cinzel,Georgia,serif"; X.fillStyle = "#d8c9a3"; X.fillText(`${n} kills`, 0, 11); }
  const bw = 60, f = Math.max(0, streakT / MK_WINDOW);
  X.fillStyle = "#0008"; X.fillRect(-bw / 2, 15, bw, 2);
  X.fillStyle = c; X.fillRect(-bw / 2, 15, bw * f, 2);
  X.restore();
}
