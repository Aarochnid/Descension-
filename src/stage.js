// ===== The stage: what each circle puts in Dante's way, and scenery that answers when it is touched =====

// ---------- hazards ----------
// I mist · II wind (the engine) · III bile · IV coin heaps that hide spikes · V fire vents · VI braziers · VII blood geysers · VIII poison · IX ice
function flatSpot(x, w) {   // the nearest place that is level and away from pits
  for (let d = 0; d < 400; d += 12) for (const s of [1, -1]) {
    const a = x + d * s, b = lift(a);
    if (a < 180 || a > LW - 130) continue;
    if (Math.abs(lift(a - w) - b) < 0.5 && Math.abs(lift(a + w) - b) < 0.5 && !pits.some(q => a + w + 16 > q[0] && a - w - 16 < q[1])) return a;
  }
  return null;
}
function buildHazards() {
  hazards = [];
  props = [];
  if (boss) return;
  const ht = CI[ci][3], deep = ci > 4 ? 1 : 0;
  const put = (type, count, w, more) => {
    for (let i = 0; i < count; i++) {
      const x = flatSpot(260 + (i + 0.15 + R() * 0.6) * ((LW - 420) / count), w / 2);
      if (x != null && !hazards.some(h => Math.abs(h.x - x) < (h.w + w) / 2 + 24)) hazards.push(Object.assign({ type, x, w, t: (R() * 120) | 0 }, more ? more(i) : null));
    }
  };
  const long = Math.max(0, Math.round((LW - 1300) / 900));   // longer trials hold more
  if (ht === "mist") for (let i = 0; i < 2 + long; i++) hazards.push({ type: "mist", x: 380 + i * (LW - 500) / (2 + long) + R() * 120, w: 200 + R() * 70, t: (R() * 400) | 0, v: (R() < 0.5 ? -1 : 1) * 0.16 });
  else if (ht === "goldtrap") put("goldtrap", 3 + long, 34, () => ({ arm: 0, cd: 0 }));
  else if (ht === "braziers") put("brazier", 3 + long, 24, () => ({ hp: 1 }));
  else if (ht === "ice") put("ice", 3 + long, 75);
  else if (ht === "wind") { /* the wind itself */ } else put(ht, 2 + deep + long, 36);
  // things that break
  const kinds = ci >= 5 ? ["brazier", "urn", "bonepile"] : ["urn", "bonepile", "brazier"], room = x => x != null && !hazards.some(h => h.type !== "mist" && Math.abs(h.x - x) < h.w / 2 + 18) && !props.some(q => Math.abs(q.x - x) < 34);
  const pc = 3 + long + (R() < 0.6 ? 1 : 0) + (R() < 0.3 ? 1 : 0);
  for (let i = 0; i < pc; i++) {
    const kind = (i === pc - 1 && R() < 0.35) ? "chest" : kinds[(R() * (ht === "braziers" ? 2 : 3) + (ht === "braziers" ? 1 : 0)) | 0], x = flatSpot(220 + i * ((LW - 340) / pc) + R() * 60, 12);
    if (room(x)) props.push({ kind, x, hp: kind === "chest" ? 2 : 1 });
  }
  if (lv > 1) for (let i = 0; i < 1 + long + (R() < 0.5 ? 1 : 0); i++) { const x = flatSpot(420 + i * ((LW - 620) / (2 + long)) + R() * 160, 20); if (room(x) && !ledges.some(L => x > L.x - 16 && x < L.x + L.w + 16)) props.push({ kind: "pillar", x, hp: 3, h: 74 + R() * 34, cr: 0 }); }
}
const inMist = x => hazards.some(h => h.type === "mist" && Math.abs(x - h.x) < h.w * 0.44);

const BRZ_T = 210;   // a brazier flares every 3.5 s, after a warning
function stepHazards() {
  for (const hz of hazards) {
    hz.t++;
    const dx = p.x - hz.x, on = p.y >= G - 4 && !p.onL;
    if (hz.type === "bile" || hz.type === "poison") {
      if (Math.abs(dx) < hz.w * 0.5 && on && hz.t % 45 === 0) hurt(4 + ci, 0);
    } else if ((hz.type === "vents" || hz.type === "geyser") && hz.t % 150 === 100) {
      pj.push({ x: hz.x, y: G - 20, vx: 0, vy: 0, dm: 8 + ci * 2, l: 70, rw: 11, dl: 36, col: 1, pk: hz.type === "geyser" ? "gore" : "flame", env: 1 });
    } else if (hz.type === "cacid") cerPool(hz);   // Cerberus's acid pools
    else if (hz.type === "mist") { hz.x += hz.v; if (hz.x < 160 || hz.x > LW - 160) hz.v *= -1; if (Math.abs(dx) < hz.w * 0.4 && on && !p.roll && Math.abs(p.vx) > 1) p.x -= p.vx * 0.16; }
    else if (hz.type === "goldtrap") {
      if (hz.cd > 0) hz.cd--;
      if (hz.arm > 0) { if (--hz.arm === 0) goldTrapFire(hz); }
      else if (hz.cd <= 0 && ((on && Math.abs(dx) < 15) || en.some(e => !e.dead && !e.boss && e.y >= G - 2 && (e.st > 0 || e.hurtT > 0) && Math.abs(e.x - hz.x) < 15))) { hz.arm = 24; hz.cd = 230; SFX.click(); burst(hz.x, G - 4, 5, "#e0b030"); }
    } else if (hz.type === "brazier") stepBrazier(hz, dx, on);
    else if (hz.type === "pyre") {   // burning oil from a brazier that was knocked over
      if (hz.t % 14 === 0) { if (!hz.foe) for (const e of en) if (!e.dead && !e.boss && Math.abs(e.x - hz.x) < hz.w * 0.6 && e.y >= G - 30) e.bn = Math.max(e.bn || 0, 120); if (Math.abs(dx) < hz.w * 0.42 && on) hurt(5 + ci, 0, { kb: 0.3 }); }
      if (hz.t % 5 === 0) burst(hz.x + (R() - 0.5) * hz.w, G - 3, 1, "#ff8a2a", "ember");
      hz.life--;
    }
  }
  if (hazards.some(hz => hz.life <= 0)) hazards = hazards.filter(hz => !(hz.life <= 0));
}
function goldTrapFire(hz) {
  SFX.cast("coin"); sh = Math.max(sh, 4);
  for (const o of [-9, 9]) pj.push({ x: hz.x + o, y: G - 30, vx: 0, vy: 0, dm: 9 + ci * 2, l: 32, rw: 10, dl: 2, col: 1, pk: "goldspike", env: 1 });
  for (let i = 0; i < 2; i++) dr.push({ x: hz.x + (R() - 0.5) * 40, g: 1 + ci });
  burst(hz.x, G - 8, 12, "#ffe07a");
}
function stepBrazier(hz, dx, on) {
  const k = hz.t % BRZ_T;
  if (k === BRZ_T - 46) SFX.telegraph();
  if (k === 0) { SFX.cast("flame"); burst(hz.x, G - 44, 16, "#ff8a2a", "ember"); flashLight(hz.x, G - 44, 120, "fire", 20); for (const s of [-1, 1]) pj.push({ x: hz.x, y: G - 46, vx: s * 1.9, vy: -2.2, dm: 8 + ci * 2, l: 120, rw: 8, rn: 1, cg: 0.13, pk: "flame", env: 1 }); }
}
// Struck by a blade, a brazier topples the way it was hit and its oil burns there; a pillar cracks, and falls at the third blow.
function hitBraziers(reach) {
  for (const hz of hazards) if (hz.type === "brazier") { const dx = (hz.x - p.x) * p.f; if (dx > -10 && dx < reach + 10 && Math.abs(p.y - G) < 44) toppleBrazier(hz, p.f); }
}
function toppleBrazier(hz, s) {
  hazards = hazards.filter(h => h !== hz);
  const x = Math.max(20, Math.min(LW - 20, hz.x + s * 40));
  hazards.push({ type: "pyre", x, w: 62, t: 0, life: 260 });
  SFX.clang(); SFX.cast("flame"); sh = Math.max(sh, 6);
  burst(x, G - 6, 26, "#ff8a2a", "ember"); burst(hz.x, G - 30, 6, "#544149", "chip");
  flashLight(x, G - 16, 150, "fire", 24); mark(x, "scorch", 30);
  for (const e of en) if (!e.dead && (e.x - hz.x) * s > -8 && (e.x - hz.x) * s < 74 && e.y >= G - 40) { kitStrike(e, 16 + ci * 6, 1); if (!e.dead) { e.bn = Math.max(e.bn || 0, 180); if (!e.boss) { e.st = Math.max(e.st || 0, 40); e.wu = 0; } } }
}

// ---------- things that break ----------
const PROP_C = { urn: "#8a5a44", bonepile: "#d8c9a3", chest: "#7a4a2a", brazier: "#ff8a2a" };
function hitProps(reach) {
  caeHitLantern(reach);
  hitBraziers(reach);
  props = props.filter(pr => {
    const dx = (pr.x - p.x) * p.f;
    if (pr.gone || dx <= -10 || dx >= reach + 12 || Math.abs(p.y - G) >= 38) return true;
    if (pr.sec) { alStrikeTree(pr); return true; }   // the trunk that hides him
    pr.hp--;
    if (pr.kind === "pillar") { crackPillar(pr, p.f); return true; }
    burst(pr.x, G - 14, 9, PROP_C[pr.kind]);
    SFX.smash(pr.kind);
    if (pr.hp > 0) return true;
    breakProp(pr);
    return false;
  });
}
function breakProp(pr) {
  if (pr.cai) caiCrack(pr);
  if (pr.kind === "chest") { dr.push({ x: pr.x, g: 6 + ci * 2 }); dr.push({ x: pr.x + 8, g: 5 + ci * 2 }); say("Chest opened!"); return; }
  if (!hasBook() && R() < 0.35) dr.push({ x: pr.x, o: 1 });
  for (let k = 0; k < 2; k++) dr.push({ x: pr.x + (R() - 0.5) * 14, g: 2 + ci });
  if (pr.kind === "brazier") { flashLight(pr.x, G - 16, 80, "fire", 16); mark(pr.x, "scorch", 14); }
}
function crackPillar(pr, s) {
  pr.cr++; pr.sk = 8; sh = Math.max(sh, 3); SFX.smash("stone");
  burst(pr.x, G - 26 - R() * 24, 10, WC[ci].led[1], "chip"); burst(pr.x, G - 20, 4, WC[ci].dust, "dust");
  if (pr.cr >= 3) fellPillar(pr, s);
}
function fellPillar(pr, s) {   // it comes down on whoever stands on the far side
  if (pr.fall) return;
  pr.fall = { s, t: 0 }; SFX.cast("stone");
}
function stepProps() {
  for (const pr of props) {
    if (pr.sk > 0) pr.sk--;
    if (!pr.fall || pr.gone) continue;
    const f = pr.fall; f.t++;
    if (f.t === 26) {
      pr.gone = 1; sh = Math.max(sh, 10); SFX.land(); SFX.smash("stone");
      for (let d = 10; d < pr.h; d += 12) { burst(pr.x + f.s * d, G - 3, 5, WC[ci].led[1], "chip"); burst(pr.x + f.s * d, G - 3, 2, WC[ci].dust, "dust"); }
      mark(pr.x + f.s * pr.h * 0.5, "crack", pr.h * 0.6);
      for (const e of en) if (!e.dead && (e.x - pr.x) * f.s > -6 && (e.x - pr.x) * f.s < pr.h + 8 && e.y >= G - 46) { kitStrike(e, 30 + ci * 10, 1.4); if (!e.dead && !e.boss) { e.st = Math.max(e.st || 0, 60); e.wu = 0; } }
      if ((p.x - pr.x) * f.s > 4 && (p.x - pr.x) * f.s < pr.h && p.y >= G - 40 && f.foe) hurt(14 + ci * 3, f.s);
    }
  }
}
// A heavy blow on the floor at x: pillars near it crack, chains and lamps swing, dust falls.
function quake(x, k = 1) {
  for (const pr of props) if (pr.kind === "pillar" && !pr.sec && !pr.fall && Math.abs(pr.x - x) < 90 * k) { pr.cr++; pr.sk = 10; burst(pr.x, G - 40, 6, WC[ci].led[1], "chip"); if (pr.cr >= 3) { fellPillar(pr, Math.sign(p.x - pr.x) || 1); pr.fall.foe = 1; } }
  for (const L of ledges) if (Math.abs(L.x + L.w / 2 - x) < 220 * k) L.sv = (L.sv || 0) + (R() - 0.5) * 1.6 * k;
  for (const q of lamps) if (Math.abs(q.x - x) < 240 * k) q.v += (R() - 0.5) * 0.09 * k;
  for (let i = 0; i < 6 * k; i++) burst(x + (R() - 0.5) * 200, G - 150 - R() * 40, 1, WC[ci].dust, "chip");
}

// ---------- chains and lamps ----------
let lamps = [];   // { x, y: where the lamp hangs, l: length of its chain, a: angle, v: speed }
function buildLamps() {
  lamps = [];
  if (boss) return;
  const step = 330 + (ci % 3) * 40;
  for (let x = 260 + R() * 140; x < LW - 160; x += step * (0.75 + R() * 0.6)) if (!ledges.some(L => x > L.x - 20 && x < L.x + L.w + 20 && L.y < G - 60)) lamps.push({ x, l: 96 + R() * 34, a: 0, v: 0 });
}
const lampAt = q => [q.x + Math.sin(q.a) * q.l, G - 190 + Math.cos(q.a) * q.l];
const LAMP_PAL = ["soul", "blood", "venom", "gold", "fire", "soul", "fire", "venom", "ice"];
function stepChains() {
  const fast = Math.abs(p.vx) + Math.abs(p.vy) * 0.6;
  for (const q of lamps) {
    if (Math.abs(q.x - p.x) > 600) continue;
    const [lx, ly] = lampAt(q);
    if (Math.abs(p.x - lx) < 22 && p.y - 60 < ly + 16 && fast > 1) q.v += p.vx * 0.0026;
    if (p.atk === 5 && Math.abs(p.x + p.f * 20 - lx) < 34 && p.y - 72 < ly + 12) { q.v += p.f * 0.055; burst(lx, ly + 6, 4, "#ffb040", "ember"); SFX.clang(0.4); }
    q.v += -Math.sin(q.a) * 0.0052 + gust * 0.0016; q.v *= 0.985; q.a += q.v;
  }
  for (const L of ledges) {
    if (p.onL === L && !L.was) { L.dv = (L.dv || 0) + 1.5; L.sv = (L.sv || 0) + p.vx * 0.25; }
    L.was = p.onL === L ? 1 : 0;
    if (Math.abs(p.x - (L.x + L.w / 2)) < L.w / 2 + 10 && fast > 1 && p.y > L.y - 110 && p.y < L.y + 40) L.sv = (L.sv || 0) + p.vx * 0.012;
    L.sv = ((L.sv || 0) - (L.sw || 0) * 0.03 + gust * 0.05) * 0.95; L.sw = (L.sw || 0) + L.sv;
    L.dv = ((L.dv || 0) - (L.dip || 0) * 0.16) * 0.82; L.dip = (L.dip || 0) + L.dv;
  }
}

// ---------- drawing ----------
const propSprite = (kind, c) => mkSprite("prop" + kind + c, 64, 64, 0, 0, g => {
  const [top, face, body, dark] = WC[c].led;
  if (kind === "urn") {
    pg(g, "#3c2620", 23, 60, 20, 47, 25, 38, 39, 38, 44, 47, 41, 60); pg(g, "#6a4436", 25, 59, 22, 47, 27, 40, 34, 40, 32, 59); pg(g, "#8a5c48", 25, 54, 23, 47, 27, 42, 29, 42, 27, 54);
    rc(g, "#c9a227", 23, 44, 19, 2); rc(g, "#7a5c14", 23, 46, 19, 1); rc(g, "#2a1814", 25, 36, 14, 3); rc(g, "#8a5c48", 26, 35, 12, 2); for (let i = 0; i < 4; i++) rc(g, "#c9a227", 26 + i * 4, 50, 2, 2);
  } else if (kind === "brazier") {
    ln(g, 23, 60, 29, 46, 2.4, "#241c20"); ln(g, 41, 60, 35, 46, 2.4, "#241c20"); ln(g, 32, 60, 32, 48, 2.4, "#3c3238"); pg(g, "#544149", 20, 43, 44, 43, 38, 51, 26, 51); pg(g, "#8a6a72", 20, 43, 44, 43, 43, 45, 21, 45); rc(g, "#2a1c20", 27, 49, 10, 2);
  } else if (kind === "chest") {
    rc(g, "#3a2014", 17, 46, 30, 14); pg(g, "#5a3420", 17, 46, 19, 39, 45, 39, 47, 46); rc(g, "#7a4a2a", 18, 48, 28, 3); rc(g, "#c9a227", 17, 45, 30, 2); for (const x of [20, 41]) rc(g, "#8a6a14", x, 39, 3, 21); rc(g, "#e0b030", 30, 44, 4, 7); rc(g, "#1a0c04", 31.4, 47, 1.4, 2.4);
  } else {   // bones
    pg(g, "#5a5048", 17, 60, 24, 49, 33, 45, 42, 50, 48, 60); ln(g, 19, 58, 34, 52, 2.6, "#cbbd9a"); ln(g, 44, 58, 30, 50, 2.4, "#b0a284"); ln(g, 25, 60, 40, 56, 2.2, "#e0d4b4");
    for (const [x, y, s] of [[27, 49, 5], [38, 54, 4.4], [22, 56, 3.8]]) { g.fillStyle = "#e4d8b8"; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); rc(g, "#e4d8b8", x - s * 0.6, y + s * 0.5, s * 1.2, s * 0.8); rc(g, "#1a1410", x - s * 0.55, y - s * 0.2, s * 0.42, s * 0.5); rc(g, "#1a1410", x + s * 0.15, y - s * 0.2, s * 0.42, s * 0.5); }
  }
}, LOOK, "butt");
// The standing stones of a circle: column, worn rock, rib, gold post, tower stump, obelisk, thorn trunk, chained post, ice.
function pillarSprite(c, cr, h) {
  const hh = Math.round(h / 12) * 12;
  return mkSprite(`pil${c}|${cr}|${hh}`, 60, 130, 30, 124, g => {
    const [top, face, body, dark] = WC[c].led, w = 10, r = wRng(c * 7 + 1);
    const col = (x0, x1, k) => { g.fillStyle = k; g.fillRect(x0, -hh, x1 - x0, hh); };
    if (c === 2) { for (const s of [-1, 1]) { g.strokeStyle = s < 0 ? "#a89a72" : "#d8cca0"; g.lineWidth = 7; g.beginPath(); g.moveTo(s * 5, 0); g.quadraticCurveTo(s * 17, -hh * 0.5, s * 2, -hh); g.stroke(); } g.fillStyle = "#6a5c3a"; g.fillRect(-12, -6, 24, 6); }
    else if (c === 1 || c === 6) { const a = c === 6 ? ["#2a120c", "#4a2416", "#6a3a22"] : [dark, body, face]; wPoly(g, a[0], [-13, 0, -8, -hh * 0.4, -10, -hh * 0.8, -3, -hh, 7, -hh * 0.94, 9, -hh * 0.5, 14, 0]); wPoly(g, a[1], [-9, 0, -4, -hh * 0.42, -5, -hh * 0.8, 0, -hh * 0.96, 5, -hh * 0.9, 6, -hh * 0.5, 9, 0]); wLine(g, a[2], 1.6, [-6, -3, -3, -hh * 0.45, -3, -hh * 0.85]); if (c === 6) for (let i = 0; i < 5; i++) { const y = -hh * (0.25 + i * 0.16), s = i % 2 ? 1 : -1; wLine(g, a[1], 2.4, [s * 4, y, s * 15, y - 12]); wLine(g, a[1], 1.2, [s * 11, y - 8, s * 17, y - 6]); } }
    else if (c === 8) { wPoly(g, "#2c5f86", [-14, 0, -4, -hh, 3, -hh * 0.86, 14, 0]); wPoly(g, "#7ab8d6", [-12, 0, -4, -hh, -1, -hh * 0.4, -3, 0]); wPoly(g, "#4f8fb6", [2, 0, 1, -hh * 0.6, 3, -hh * 0.84, 10, 0]); wLine(g, "#eafaff", 1.2, [-4, -hh, -2, -hh * 0.4, -4, 0]); }
    else {
      col(-w, w, body); col(-w, -w * 0.3, face); col(w * 0.5, w, dark);
      if (c === 0 || c === 3) { g.fillStyle = dark; for (let x = -w + 3; x < w; x += 4) g.fillRect(x, -hh + 8, 0.9, hh - 14); }
      if (c === 4 || c === 7) { g.fillStyle = dark; for (let y = -hh + 10; y < 0; y += 10) { g.fillRect(-w, y, 2 * w, 1); g.fillRect(((y / 10) | 0) % 2 ? -3 : 4, y, 1, 10); } }
      if (c === 5) { g.fillStyle = "#ff7a3a"; for (let y = -hh + 16; y < -12; y += 15) { g.fillRect(-2, y, 4, 1.4); g.fillRect(-0.7, y - 3, 1.4, 7); } }
      if (c === 7) { g.strokeStyle = "#0c2422"; g.lineWidth = 1.6; for (let y = -hh * 0.7; y < -20; y += 24) { g.beginPath(); g.ellipse(0, y, w + 2, 3, 0, 0, 7); g.stroke(); } }
      g.fillStyle = top; g.fillRect(-w - 4, -hh, 2 * w + 8, 4); g.fillStyle = face; g.fillRect(-w - 3, -hh + 4, 2 * w + 6, 4); g.fillStyle = face; g.fillRect(-w - 4, -7, 2 * w + 8, 7); g.fillStyle = top; g.fillRect(-w - 4, -7, 2 * w + 8, 1.6);
    }
    g.strokeStyle = "#080406"; g.lineWidth = 1.5; for (let k = 0; k < cr * 2; k++) { let x = (r() - 0.5) * 12, y = -hh * (0.25 + r() * 0.5); g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 9; y += 4 + r() * 5; g.lineTo(x, y); } g.stroke(); }
  }, LOOK, "butt");
}
function drawProp(pr) {
  if (pr.kind !== "pillar") {
    ds(propSprite(pr.kind, 0), pr.x, G, 1);
    if (pr.cai) caiEyes(pr);
    if (pr.kind === "brazier") { flame(pr.x, G - 17, 22, "fire", pr.x); glow(pr.x, G - 26, 34, "#ff8a3a", 0.4); }
    return;
  }
  if (pr.split != null) { alDrawSplit(pr); return; }
  const s = pillarSprite(ci, Math.min(2, pr.cr), pr.h), hh = Math.round(pr.h / 12) * 12, jx = pr.sk > 0 ? Math.sin(pr.sk * 2.4) * 1.4 : 0;
  X.save(); X.translate(pr.x + jx, G + 1);
  if (pr.gone) { X.beginPath(); X.moveTo(-30, 4); X.lineTo(-30, -14); X.lineTo(-8, -11); X.lineTo(-3, -17); X.lineTo(4, -10); X.lineTo(9, -15); X.lineTo(30, -12); X.lineTo(30, 4); X.clip(); }   // the stump
  else if (pr.fall) { const k = pr.fall.t / 26; X.rotate(pr.fall.s * k * k * 1.5); }
  blit(X, s, -30, -124);
  X.restore();
  if (pr.gone) { X.save(); X.translate(pr.x + pr.fall.s * (hh * 0.55 + 8), G + 2); X.rotate(pr.fall.s * 1.55); X.beginPath(); X.rect(-30, -hh * 0.5, 60, hh * 0.24); X.rect(-30, -hh * 0.2, 60, hh * 0.3); X.clip(); blit(X, s, -30, -124 + hh * 0.5); X.restore(); }
}
function drawHazards() {
  for (const hz of hazards) {
    if (hz.x + hz.w < cam - 60 || hz.x - hz.w > cam + W + 60) continue;
    onLand(hz.x, () => {
      const x = hz.x, w = hz.w;
      if (hz.type === "bile" || hz.type === "poison") {
        const a = hz.type === "bile" ? ["#2c3410", "#7d8f2a", "#c8d860"] : ["#0a3a34", "#1f9a86", "#8affe0"];
        X.fillStyle = a[0]; X.beginPath(); X.ellipse(x, G + 2, w / 2 + 4, 4.4, 0, 0, 7); X.fill();
        X.fillStyle = a[1]; X.beginPath(); X.ellipse(x, G + 1.4, w / 2, 3, 0, 0, 7); X.fill(); glow(x, G, w * 0.7, a[1], 0.4);
        X.fillStyle = a[2]; for (let i = 0; i < 5; i++) { const t = (tm / 46 + i * 0.37 + x) % 1, bx = x + Math.sin(i * 2.7 + x) * w * 0.38; X.globalAlpha = 1 - t; X.beginPath(); X.arc(bx, G + 0.5 - t * 3, 0.8 + t * 2, 0, 7); X.fill(); } X.globalAlpha = 1;
      } else if (hz.type === "ice") {
        X.fillStyle = "#e8fbff"; X.beginPath(); X.ellipse(x, G + 1, w * 0.6, 2.6, 0, 0, 7); X.fill(); X.fillStyle = "#9fdcf4"; X.beginPath(); X.ellipse(x, G + 1.6, w * 0.55, 1.8, 0, 0, 7); X.fill();
        X.fillStyle = "#ffffff"; const t = (tm * 0.6 + x) % (w * 1.6) - w * 0.4; if (Math.abs(t - w * 0.3) < w * 0.5) X.fillRect(x - w * 0.5 + t, G + 0.6, 12, 0.8);
      } else if (hz.type === "vents" || hz.type === "geyser") {
        const c = hz.type === "vents" ? ["#1a0806", "#ff7a2a"] : ["#2a0608", "#d01828"], heat = Math.max(0, 1 - Math.abs((hz.t % 150) - 118) / 40);
        X.fillStyle = "#3a2622"; X.beginPath(); X.moveTo(x - 17, G + 1); X.lineTo(x - 9, G - 5); X.lineTo(x + 9, G - 5); X.lineTo(x + 17, G + 1); X.fill(); X.fillStyle = c[0]; X.beginPath(); X.ellipse(x, G - 5, 8, 2, 0, 0, 7); X.fill();
        X.fillStyle = c[1]; X.globalAlpha = 0.4 + heat * 0.6; X.beginPath(); X.ellipse(x, G - 5, 5.5, 1.2, 0, 0, 7); X.fill(); X.globalAlpha = 1; glow(x, G - 7, 18 + heat * 22, c[1], 0.35 + heat * 0.5);
        for (let i = 0; i < 3; i++) { const t = (tm / 60 + i / 3) % 1; X.globalAlpha = (1 - t) * 0.3; X.drawImage(puff(hz.type === "vents" ? "#6a5048" : "#8a3038"), x - 6 - t * 6, G - 14 - t * 34, 12 + t * 12, 12 + t * 12); } X.globalAlpha = 1;
      } else if (hz.type === "goldtrap") {
        const up = hz.arm > 0 ? Math.sin(hz.arm * 1.9) * 0.8 : 0;
        X.fillStyle = "#4a3410"; X.fillRect(x - 17, G - 1, 34, 3); X.fillStyle = "#7a5a1a"; X.fillRect(x - 15, G - 1.6 + (hz.cd > 0 ? 1.4 : 0), 30, 1.6);
        for (let i = 0; i < 15; i++) { const a = x - 12 + ((i * 7) % 25), b = G - 2 - Math.max(0, 6 - Math.abs(a - x) * 0.45) * ((i % 3) / 2.4) + up; X.fillStyle = "#7a5212"; X.beginPath(); X.ellipse(a, b, 3, 1.7, 0, 0, 7); X.fill(); X.fillStyle = i % 4 ? "#e0b030" : "#ffe88a"; X.beginPath(); X.ellipse(a, b - 0.5, 2.5, 1.2, 0, 0, 7); X.fill(); }
        if (((tm + x) | 0) % 70 < 9) { X.fillStyle = "#ffffff"; X.fillRect(x - 3.4, G - 8, 6.8, 0.8); X.fillRect(x - 0.4, G - 11, 0.8, 6.8); }
        if (hz.arm > 0) glow(x, G - 6, 34, "#ffd040", 0.8);
      } else if (hz.type === "brazier") {
        const k = hz.t % BRZ_T, hot = k > BRZ_T - 46 ? (k - BRZ_T + 46) / 46 : 0;
        LITE = litBy(x, G - 20, 1); blit(X, standSprite(), x - 20, G - 58); LITE = null;
        flame(x, G - 38, 24 + hot * 22 + Math.sin(tm / 3) * hot * 3, hot > 0 ? "fire" : "soul", x); glow(x, G - 48, 46 + hot * 40, hot > 0 ? "#ff8a3a" : "#9a6aff", 0.4 + hot * 0.4);
      } else if (hz.type === "pyre") {
        const a = Math.min(1, hz.life / 40); X.fillStyle = "#1a0a06"; X.beginPath(); X.ellipse(x, G + 1, w * 0.55, 3, 0, 0, 7); X.fill();
        for (let i = 0; i < 6; i++) flame(x + (i - 2.5) * w * 0.17, G + 2, (12 + 9 * Math.abs(Math.sin(i * 2.1 + tm / 15))) * a, "fire", i * 3);
        X.save(); X.translate(x - 14, G - 2); X.rotate(1.45); blit(X, standSprite(), -20, -30, 0, 0.8); X.restore();
      } else if (hz.type === "cacid") drawCerPool(hz);
    });
  }
}
const standSprite = () => mkSprite("stand", 40, 60, 0, 0, g => {
  ln(g, 9, 58, 18, 44, 2.6, "#1c1418"); ln(g, 31, 58, 22, 44, 2.6, "#1c1418"); rc(g, "#3c3238", 18, 24, 4, 34); rc(g, "#6a5a62", 18, 24, 1.4, 34); rc(g, "#5a4a52", 15, 36, 10, 3); pg(g, "#4a3a42", 7, 16, 33, 16, 27, 26, 13, 26); pg(g, "#8a7078", 7, 16, 33, 16, 32, 18, 8, 18); for (let i = 0; i < 4; i++) pg(g, "#6a5a62", 8 + i * 7, 16, 10 + i * 7, 11, 12 + i * 7, 16);
}, LOOK, "butt");
function drawLamps() {
  for (const q of lamps) {
    if (Math.abs(q.x - cam - W / 2) > W / 2 + 90) continue;
    const up = lift(q.x), [x, y] = lampAt(q), y0 = G - 190 - up;
    chainTo(q.x, y0, x, y - up);
    if (y0 > -camY) chainTo(q.x, -camY - 8, q.x, y0);
    X.save(); X.translate(x, y - up); X.rotate(-q.a);
    const [top, face, body, dark] = WC[ci].led;
    X.fillStyle = dark; X.fillRect(-6.4, 0, 12.8, 2.6); X.fillStyle = face; X.fillRect(-5.4, 0, 10.8, 1); X.fillStyle = dark; X.fillRect(-5.4, 2, 1.4, 11); X.fillRect(4, 2, 1.4, 11); X.fillRect(-0.6, 2, 1.2, 11); X.fillRect(-6.4, 12.4, 12.8, 2.4); X.beginPath(); X.moveTo(-3, 0); X.lineTo(0, -4.6); X.lineTo(3, 0); X.fill();
    flame(0, 12.4, 10, LAMP_PAL[ci], q.x); X.restore();
    glow(x, y + 7 - up, 30, LIGHT_C[LAMP_PAL[ci]], 0.5);
  }
}
// The mist of Limbo lies in front of whoever stands in it.
function drawMist() {
  for (const hz of hazards) if (hz.type === "mist" && Math.abs(hz.x - cam - W / 2) < W / 2 + hz.w) {
    const cv = puff("#c4d0d2"), n = 9;
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, r = (1 - u * u * 0.6) * 44 + Math.sin(tm / 50 + i * 2) * 5, x = hz.x + u * hz.w * 0.46 + Math.sin(tm / 70 + i) * 7, y = G - 20 - (1 - u * u) * 16 + Math.cos(tm / 60 + i * 1.7) * 5 - lift(x); X.globalAlpha = 0.62 * Math.max(0.08, 1 - teachA * 1.6); X.drawImage(cv, x - r * 1.35, y - r, r * 2.7, r * 2); }
    X.globalAlpha = 1;
  }
}
// A foe in the mist is only a pair of eyes until Dante is close. e.vl eases from 0 (seen) to 1 (hidden).
function veil(e) {
  const want = !e.boss && Math.abs(e.x - p.x) > 74 && inMist(e.x) && !(e.hurtT > 0) ? 1 : 0;
  e.vl = (e.vl || 0) + (want - (e.vl || 0)) * Math.min(1, 0.09 * Math.max(1, drawTicks));
  if (e.vl < 0.6) return 0;
  if ((tm / 7 + e.x | 0) % 23) { const y = e.y - e.h * 0.84; for (const d of [-1.6, 2]) { glow(e.x + e.f * 2 + d, y, 4, "#ff8a4a", 0.9); X.fillStyle = "#ffe0b0"; X.fillRect(e.x + e.f * 2 + d - 0.5, y - 0.5, 1, 1); } }
  return 1;
}
