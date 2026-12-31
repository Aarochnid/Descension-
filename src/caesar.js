// ===== Julius Caesar: the first secret guardian (Circle I · Limbo) =====
// A Red Lantern hangs in one Limbo trial of each save (4, 6, 7, 8 or 9). Break it, and it falls and shatters and he comes.
// He has three attacks (Spear Throw, Lunge, Triple Slash) and a Special (the Quake, then the Throw). Nothing else.
// Hooks: engine.js (load → caeLoad, kill → caeDeath, stepE → stepCae, cancelBossMove → caeCancel, step → caeTick, startBossRush),
// render.js (dE → caeDraw, caeDrawWorld), stage.js (hitProps → caeHitLantern), ui.js (Boss Rush list), lore.js (his entry).

const CAE_C = { bronze: "#8a6a42", dark: "#4e3820", lite: "#c9a060", gold: "#e0bc62", red: "#8e1a22", dred: "#560c12", lred: "#b8343e", skin: "#a29c96", shade: "#6c665f", bone: "#ddd6cc", wood: "#6a4a30", void: "#1a1216" };
const CAE_SP = 78;                     // the spear, butt to tip
const CAE_LANT = [4, 6, 7, 8, 9];      // the trials it may hang in (never 5)
const CAE = { lan: null, sp: null, dead: [], wave: null, rush: 0, tk: 0 };
const caeKey = k => slotKey("cae_" + k);
const caeFound = () => sGet(caeKey("found")) === "1";
function caeLv() {   // fixed once per save, so the same trial keeps the lantern until it is broken
  let v = +sGet(caeKey("lv"), 0);
  if (!CAE_LANT.includes(v)) { v = CAE_LANT[R() * CAE_LANT.length | 0]; sSet(caeKey("lv"), String(v)); }
  return v;
}
const caeDm = (e, m) => e.dm * m;
const caeSfx = (k, ...a) => { try { SFX[k] && SFX[k](...a); } catch (x) {} };

// ---------- the sprite ----------
function caePar(pose, fr) {
  const T = Math.PI * 2;
  switch (pose) {
    case "idle": { const s = Math.sin(fr / 6 * T); return { bob: s * 0.8, legs: 0, lean: 0, hx: 9, hy: -31, a: 0.02, cape: s * 1.5, arm2: 0 }; }
    case "walk": { const s = Math.sin(fr / 6 * T); return { bob: Math.abs(s) * -1.2, legs: s, lean: 1.5, hx: 9, hy: -31, a: 0.04, cape: -2 + s, arm2: -s * 0.6 }; }
    case "run": { const s = Math.sin(fr / 6 * T); return { bob: Math.abs(s) * -2, legs: s * 1.5, lean: 5, hx: 12, hy: -29, a: 1.25, cape: -8 + s * 2, arm2: -s, run: 1, rot: 0.1 }; }
    case "throw": return [  // raise, draw back, release, follow through
      { bob: 0, lean: -1, hx: 7, hy: -52, a: -0.15, cape: -2 }, { bob: 0, lean: -4, hx: -4, hy: -50, a: -1.3, cape: -4 },
      { bob: 0, lean: 6, hx: 16, hy: -42, a: 1.5, cape: -6, rot: 0.1 }, { bob: 0, lean: 7, hx: 20, hy: -38, a: 1.55, cape: -7, nosp: 1, rot: 0.12 }][fr] || { nosp: 1 };
    case "empty": { const s = Math.sin(fr / 6 * T); return { bob: s * 0.8, lean: 0, hx: 14, hy: -34, a: 0, cape: s * 1.5, nosp: 1 }; }
    case "catch": return [{ bob: 0, lean: 3, hx: 20, hy: -36, a: 1.5, cape: -5 }, { bob: 0, lean: 1, hx: 14, hy: -34, a: 0.9, cape: -2 }, { bob: 0, lean: 0, hx: 9, hy: -31, a: 0.02, cape: 0 }][fr] || { hx: 9, hy: -31, a: 0 };
    case "lunge": return [  // a slow draw back, the thrust, the long reach, the pull
      { bob: 2, lean: -5, hx: -6, hy: -27, a: 1.5, cape: -3, crouch: 3, rot: -0.1 }, { bob: 2, lean: -7, hx: -9, hy: -27, a: 1.5, cape: -2, crouch: 4, rot: -0.14 },
      { bob: 0, lean: 8, hx: 24, hy: -28, a: 1.55, cape: -9, rot: 0.2 }, { bob: 0, lean: 6, hx: 28, hy: -28, a: 1.55, cape: -8, rot: 0.16 }][fr] || { hx: 9, hy: -31, a: 0 };
    case "kick": return [{ bob: 0, lean: 2, hx: 26, hy: -28, a: 1.55, cape: -5, kick: 0.4 }, { bob: 0, lean: -2, hx: 26, hy: -28, a: 1.55, cape: -3, kick: 1 }, { bob: 0, lean: 0, hx: 16, hy: -30, a: 1.2, cape: -2, kick: 0.3 }][fr] || { hx: 9, hy: -31, a: 0 };
    case "slash": return [  // the raise, then three strokes
      { bob: 0, lean: -3, hx: 2, hy: -46, a: -0.9, cape: -3, rot: -0.06 }, { bob: 0, lean: 3, hx: 15, hy: -34, a: 1.9, cape: -6, rot: 0.1 },
      { bob: 0, lean: 4, hx: 6, hy: -36, a: -1.6, cape: -7, rot: 0.1 }, { bob: 1, lean: 5, hx: 14, hy: -48, a: 2.6, cape: -8, rot: 0.16 }][fr] || { hx: 9, hy: -31, a: 0 };
    case "slam": return [  // the spear lifted, then the butt driven into the ground
      { bob: -1, lean: -1, hx: 7, hy: -60, a: 0.02, cape: -1 }, { bob: -2, lean: -2, hx: 7, hy: -68, a: -0.03, cape: 0 }, { bob: 2, lean: 3, hx: 9, hy: -29, a: 0.02, cape: -6, crouch: 2 },
      { bob: 1, lean: 1, hx: 9, hy: -31, a: 0.02, cape: -3, crouch: 1 }][fr] || { hx: 9, hy: -31, a: 0 };
    case "grab": return [{ bob: 0, lean: 3, hx: 18, hy: -34, a: 1.5, cape: -4, pin: 1 }, { bob: 0, lean: -3, hx: 6, hy: -56, a: 0.9, cape: -4, pin: 1 }, { bob: 0, lean: 4, hx: 18, hy: -40, a: 1.2, cape: -8, nosp: 0 }][fr] || { hx: 9, hy: -31, a: 0 };
    case "butt": return [{ bob: 1, lean: -3, hx: 2, hy: -33, a: -1.55, cape: -2, crouch: 1, rot: -0.06 }, { bob: 0, lean: 7, hx: 22, hy: -31, a: -1.55, cape: -8, rot: 0.14 }][fr] || { hx: 9, hy: -31, a: 0 };   // the butt of the spear driven forward
    case "hurt": return { bob: 1, lean: -6, hx: 4, hy: -30, a: -0.3, cape: 3, rot: -0.18 };
    case "fallen": return [   // dying: down to his knees, then bent over, the empty hand reaching below the floor
      { bob: 4, lean: 3, hx: 14, hy: -22, a: 0, cape: 2, crouch: 6, nosp: 1, bare: 1, legs: 0.3 }, { bob: 8, lean: 9, hx: 19, hy: -12, a: 0, cape: 1, crouch: 10, nosp: 1, bare: 1, legs: 0.5, rot: 0.14 },
      { bob: 10, lean: 13, hx: 23, hy: -3, a: 0, cape: 0, crouch: 11, nosp: 1, bare: 1, legs: 0.6, rot: 0.3 }][fr];
  }
  return caePar("idle", 0);
}
function caeSpearDraw(c, hx, hy, a) {   // the grip is 40% along its length from the butt; a = 0 is straight up, positive leans forward
  const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, bx = hx - dx * CAE_SP * 0.4, by = hy - dy * CAE_SP * 0.4, tx = bx + dx * CAE_SP, ty = by + dy * CAE_SP;
  ln(c, bx, by, tx - dx * 12, ty - dy * 12, 1.8, CAE_C.wood);
  for (const k of [0.04, 0.5, 0.58, 0.66, 0.8]) ln(c, bx + dx * CAE_SP * k - nx * 1.6, by + dy * CAE_SP * k - ny * 1.6, bx + dx * CAE_SP * k + nx * 1.6, by + dy * CAE_SP * k + ny * 1.6, 1.4, CAE_C.gold);
  const hbx = tx - dx * 13, hby = ty - dy * 13;   // the leaf-shaped bronze head
  c.fillStyle = CAE_C.lite; c.beginPath(); c.moveTo(hbx, hby); c.quadraticCurveTo(hbx + nx * 4.6 + dx * 4, hby + ny * 4.6 + dy * 4, tx, ty); c.quadraticCurveTo(hbx - nx * 4.6 + dx * 4, hby - ny * 4.6 + dy * 4, hbx, hby); c.fill();
  c.fillStyle = CAE_C.bronze; c.beginPath(); c.moveTo(hbx, hby); c.lineTo(tx, ty); c.lineTo(hbx - nx * 2.2 + dx * 5, hby - ny * 2.2 + dy * 5); c.closePath(); c.fill();
  c.fillStyle = CAE_C.gold; c.beginPath(); c.arc(hbx, hby, 1.6, 0, 7); c.fill();
  c.fillStyle = CAE_C.skin; c.beginPath(); c.arc(hx, hy, 2.8, 0, 7); c.fill();   // the fist
}
function caePaint(c, pose, fr) {
  const o = Object.assign({ bob: 0, legs: 0, lean: 0, cape: 0, arm2: 0, hx: 9, hy: -31, a: 0 }, caePar(pose, fr));
  c.save();
  if (o.rot) { c.translate(0, -24); c.rotate(o.rot); c.translate(0, 24); }
  const lean = o.lean, cr = o.crouch || 0, by = o.bob || 0;
  // the cape: red, tattered, behind him and streaming away
  const cp = o.cape;
  pg(c, CAE_C.dred, -6, -45 + by, 7, -45 + by, 8 + cp * 0.5, -22, 6 + cp, -8, 3 + cp, -12, 0 + cp * 1.1, -2, -4 + cp * 1.2, -9, -8 + cp * 1.3, -4, -12 + cp * 1.4, -14, -10 + cp * 0.4, -30);
  pg(c, CAE_C.red, -5, -44 + by, 4, -44 + by, 6 + cp * 0.4, -22, 2 + cp * 0.9, -12, -2 + cp, -5, -7 + cp * 1.2, -13, -9 + cp * 0.3, -30);
  // legs: greaves with a round plate at each knee
  const L = o.legs, k = o.kick || 0;
  const leg = (sx, ph, fwd) => {
    const hx0 = sx * 3.4, kx = hx0 + ph * 5 + (fwd ? 0 : 0), ky = -13 + Math.max(0, -ph) * -4 + cr, fx = kx + ph * 3 + (fwd ? k * 20 : 0), fy = Math.min(0, -2 - Math.max(0, ph) * 5 + (fwd ? -k * 8 : 0));
    ln(c, hx0, -24 + by, kx, ky, 4.6, CAE_C.skin); ln(c, kx, ky, fx, fy - 3, 4.4, CAE_C.bronze);
    c.fillStyle = CAE_C.lite; c.beginPath(); c.arc(kx + 0.4, ky, 2.6, 0, 7); c.fill(); c.fillStyle = CAE_C.gold; c.beginPath(); c.arc(kx + 0.4, ky, 1, 0, 7); c.fill();
    rc(c, CAE_C.dark, fx - 3, fy - 3, 8, 3.2);
  };
  leg(-1, -L, 0); leg(1, L, 1);
  // the skirt of bronze straps
  pg(c, CAE_C.dred, -8, -26 + by, 8, -26 + by, 9, -13, -9, -13);
  for (let i = -3; i <= 3; i++) { const x = i * 2.5 + lean * 0.1; pg(c, CAE_C.bronze, x - 1.1, -26 + by, x + 1.1, -26 + by, x + 1, -13 + cr * 0.3, x, -11 + cr * 0.3, x - 1, -13 + cr * 0.3); rc(c, CAE_C.gold, x - 0.4, -22 + by, 0.8, 0.8); }
  // the cuirass, a sculpted bronze chest
  pg(c, CAE_C.bronze, -7 + lean * 0.4, -45 + by, 7 + lean * 0.4, -45 + by, 6 + lean * 0.1, -27 + by, -6, -27 + by);
  pg(c, CAE_C.lite, -5 + lean * 0.4, -44 + by, 0 + lean * 0.4, -44 + by, 0, -28 + by, -4, -28 + by);
  rc(c, CAE_C.dark, -0.4 + lean * 0.2, -43 + by, 0.8, 15); for (const y of [-39, -35, -31]) rc(c, CAE_C.dark, -5 + lean * 0.2, y + by, 10, 0.7);
  rc(c, CAE_C.gold, -6, -27.5 + by, 12, 1.4);
  // pauldrons: layered plates
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? CAE_C.lite : CAE_C.bronze; c.beginPath(); c.ellipse(sx * 7.4 + lean * 0.4, -44 + by + i * 1.7, 4.4 - i * 0.4, 2.2, 0, 0, 7); c.fill(); }
  // the off arm hangs; the spear arm reaches to the grip
  const ax = 7.4 + lean * 0.4, ay = -43 + by;
  ln(c, -ax, ay, -ax - 1 + o.arm2 * 3, -29 + by, 3.4, CAE_C.skin); c.fillStyle = CAE_C.skin; c.beginPath(); c.arc(-ax - 1 + o.arm2 * 3, -27.5 + by, 2.5, 0, 7); c.fill();
  ln(c, ax, ay, o.hx, o.hy + by * 0.5, 3.6, CAE_C.skin); rc(c, CAE_C.bronze, (ax + o.hx) / 2 - 2, (ay + o.hy) / 2 - 1.4, 4, 3);
  // the neck, the skull and its laurel
  rc(c, CAE_C.shade, -2 + lean * 0.5, -48 + by, 4, 4);
  const hx = lean * 0.6, hy = -52 + by;
  c.fillStyle = CAE_C.bone; c.beginPath(); c.ellipse(hx, hy, 5, 5.6, 0, 0, 7); c.fill();
  rc(c, CAE_C.shade, hx - 3.4, hy + 3.6, 6.8, 2.6); rc(c, CAE_C.void, hx - 3, hy - 1.4, 2.2, 2.6); rc(c, CAE_C.void, hx + 0.8, hy - 1.4, 2.2, 2.6); rc(c, CAE_C.void, hx - 0.5, hy + 1.8, 1, 1.6);
  if (!o.bare) for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { c.fillStyle = CAE_C.gold; c.beginPath(); c.ellipse(hx + sx * (3.9 + i * 0.4), hy - 5.4 + i * 1.1, 1.5, 0.65, sx * (-0.9 + i * 0.3), 0, 7); c.fill(); }
  c.fillStyle = CAE_C.gold; c.beginPath(); c.arc(-1.2 + lean * 0.4, -46.4 + by, 1.8, 0, 7); c.fill(); c.fillStyle = CAE_C.dark; c.beginPath(); c.arc(-1.2 + lean * 0.4, -46.4 + by, 0.8, 0, 7); c.fill();   // the brooch
  if (!o.nosp) caeSpearDraw(c, o.hx, o.hy + by * 0.5, o.a); else { c.fillStyle = CAE_C.skin; c.beginPath(); c.arc(o.hx, o.hy + by * 0.5, 2.8, 0, 7); c.fill(); }
  c.restore();
}
const caeSpr = (pose, fr) => mkSprite("CAE" + pose + fr, 160, 140, 80, 120, c => { caePaint(c, pose, fr); return [0, 0]; }, { hi: 1.12, lo: 0.74, out: [30, 14, 18], white: "rgba(255,240,220,0.8)" });
const CAE_FR = { idle: 6, walk: 6, run: 6, throw: 4, empty: 6, catch: 3, lunge: 4, kick: 3, slash: 4, slam: 4, grab: 3, butt: 2, hurt: 1, fallen: 3 };
function caeDrawAt(x, y, f, pose, fr, k = 1, al = 1) {
  const s = caeSpr(pose, fr % CAE_FR[pose]);
  X.save(); if (al < 1) X.globalAlpha *= al; X.translate(x | 0, y | 0); X.scale(f * k, k); blit(X, s, -80, -120, 0); X.restore();
}

// ---------- the lantern ----------
function caeLoad() {   // called when a trial is loaded
  CAE.lan = null; CAE.sp = null; CAE.dead = []; CAE.wave = null; CAE.rush = 0;
  if (typeof seOn === "function" && seOn()) return;
  if (mode !== "descent" || daily || ci !== 0 || caeFound() || !CAE_LANT.includes(lv) || lv !== caeLv()) return;
  CAE.lan = { x: Math.round(LW * (0.38 + R() * 0.3)), y: G - 74, vy: 0, st: "hang", t: 0 };
}
function caeHitLantern(reach) {   // a blow of the player's: reaching up and out
  const l = CAE.lan; if (!l || l.st !== "hang") return;
  const dx = (l.x - p.x) * p.f;
  if (dx > -14 && dx < reach + 14 && Math.abs((p.y - 26) - l.y) < 34) {
    l.st = "fall"; l.vy = 0; burst(l.x, l.y, 8, "#ff4a3a"); caeSfx("smash", "pot"); caeSfx("hit", false, false);
  }
}
function caeSummon(x, quiet) {   // he arrives out of the red light
  const e = sp("brute", x, 0, 0), mh = Math.round(792 * (mode === "bossrush" ? 1 : CAE_RUN_HP) * (DIFFS[diff]?.bossHp || 1));
  Object.assign(e, {
    boss: 1, bi: 18, cae: 1, form: 1, ab: [], ai: 0, ct: 0, a: "#d8b45a", c: "#8e1a22", w: 30, h: 60, sp: 2.3 * (DIFFS[diff]?.bossSpeed || 1), r: 60,
    dm: (22 + ci * 2) * (DIFFS[diff]?.dmgIn || 1), hp: mh, mh, stagger: 0, bossName: "Julius Caesar", bossTeam: "", skin: 0, arrivalAt: tm,
    mv: 0, mi: 0, mt: 0, rec: 60, ent: 70, al: 0, f: -1, am: "idle", af: 0, aw: 0, nAtk: 0, nosp: 0, ghost: 1, poise: 1e9, mpoise: 1e9
  });
  CAE.sp = null;
  gate = 0; qm = qm || 0;
  if (!quiet) { sh = Math.max(sh, 6); caeSfx("roar"); }
  return e;
}
const CAE_RUN_HP = 0.75, CAE_SPEAR_BACK = 0.05;   // health in a regular run (Boss Rush keeps it all) · what his own spear costs him
function caeSpearHome(e, s) {   // a perfectly parried spear strikes its owner: damage, the ordinary stagger, then back to his hand
  const d = Math.round(e.mh * CAE_SPEAR_BACK);
  e.hp = Math.max(0, e.hp - d); e.flash = 8; e.hurtT = 8; sh = Math.max(sh, 7); hitstop = Math.max(hitstop, 5); caeSfx("hit", true, false);
  burst(s.x, s.y, 14, "#ffe9a0"); fx.push({ x: e.x, y: e.y - 70, vx: 0, vy: -0.8, l: 40, c: "#ffd86a", t: "-" + d });
  if (e.hp <= 0) { CAE.sp = null; kill(e); return; }
  e.mv = 0; e.mi = 0; e.mt = 0; e.tw = 0; e.cmb = []; e.wu = 0; e.rec = 30; e.ghost = 0; e.al = 1;
  staggerBoss(e, caeDm(e, 1.7));
  s.mode = "off"; s.ot = 0; s.vx = -Math.sign(s.vx || 1) * 3.5; s.vy = -6;   // it springs off him
}
function caeTick() {
  CAE.tk++;
  const l = CAE.lan;
  if (l) {
    l.t++;
    if (l.st === "fall") {
      l.vy += 0.42; l.y += l.vy;
      if (l.y >= G - 9) {   // it shatters on the floor
        l.st = "gone"; l.t = 0; sh = Math.max(sh, 5); caeSfx("smash", "stone");
        burst(l.x, G - 8, 22, "#ff4a3a"); burst(l.x, G - 8, 12, "#e0bc62"); decals && mark && mark(l.x, "scorch", 12);
        sSet(caeKey("found"), "1"); CAE.sum = { x: l.x, t: 0 };
      }
    } else if (l.st === "gone" && CAE.sum) {
      const s = CAE.sum; s.t++;
      if (s.t % 8 === 0) fx.push({ x: s.x + (R() - 0.5) * 30, y: G - 6, vx: 0, vy: -1.2 - R(), l: 36, c: "#d02a2a", t: 0 });
      if (s.t === 70) { caeSummon(s.x); CAE.sum = null; CAE.lan = null; }
    }
  }
  const e = en.find(o => o.cae && !o.dead);
  // the spear, whenever it is out of his hand
  const s = CAE.sp;
  if (s && !e) CAE.sp = null;
  else if (s) {
    s.t++;
    const hx = e.x + e.f * 12, hy = e.y - 34;
    if (s.mode === "fly") {
      const under = lift(s.x);
      s.x += s.vx; s.y += s.vy + lift(s.x + s.vx) - under;   // straight over the hills (see the shots in src/engine.js)
      if (s.y >= G - 2) { s.y = G - 2; s.mode = "ret"; burst(s.x, G - 2, 8, "#e8d8b8", "chip"); }
      if (s.t % 2 === 0) fx.push({ x: s.x - s.vx * 2, y: s.y, vx: 0, vy: 0, l: 8, c: "#e0bc62", t: 0 });
      if (p.hp > 0 && Math.abs(s.x - p.x) < 13 && Math.abs(s.y - (p.y - 24)) < 22 && !(p.inv > 0 && p.inv < 900 && p.roll > 0)) {
        const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
        const perf = parried && p.pAge < (PERFECT[diff] || 5);   // the engine's own perfect-parry window, read before hurt() spends it
        hurt(caeDm(e, 1.7), Math.sign(s.vx) || 1, { nost: 1, np: 0 });
        if (perf) { s.mode = "back"; s.t = 0; fx.push({ x: s.x, y: s.y - 10, vx: 0, vy: -0.7, l: 40, c: "#fff6cc", t: "DEFLECTED!" }); burst(s.x, s.y, 10, "#fff6cc"); }
        else if (parried) {   // it is turned aside: no harm to him, and it goes home
          s.mode = "ret"; s.vx = 0; fx.push({ x: s.x, y: s.y - 10, vx: 0, vy: -0.7, l: 40, c: "#ffd86a", t: "DEFLECTED!" }); burst(s.x, s.y, 8, "#ffe9a0");
        } else if (p.hp < hp0 && p.hp > 0) {   // it pierces
          s.mode = "pin"; s.vx = s.vy = 0; caeBleed(e); sh = Math.max(sh, 6);
          e.cmb = []; e.mv = "pierce"; e.mi = 0; e.mt = 0;
        }
      }
      if (s.mode === "fly" && (s.x < 6 || s.x > LW - 6 || s.t > 140)) { s.mode = "ret"; }
    } else if (s.mode === "back") {   // deflected: it flies at him
      const dx = e.x - s.x, dy = e.y - 34 - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 12);
      s.x += dx / d * v; s.y += dy / d * v; s.vx = dx / d * 12; s.vy = dy / d * 12;
      if (d < 14) caeSpearHome(e, s);
    } else if (s.mode === "off") {
      s.x += s.vx; s.y += s.vy; s.vy += 0.6;
      if (++s.ot >= 14) s.mode = "ret";
    } else if (s.mode === "pin") {
      if (e.mv !== "pierce") s.mode = "ret";
    }
    if (s.mode === "ret") {   // called back to his hand
      const dx = hx - s.x, dy = hy - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 13);
      s.x += dx / d * v; s.y += dy / d * v; s.vx = dx / d * 13; s.vy = dy / d * 13;
      if (d < 16) { CAE.sp = null; e.nosp = 0; e.catchT = 16; caeSfx("hit", true, false); burst(hx, hy, 6, "#e0bc62"); }
    }
  }
  if (CAE.wave) { CAE.wave.t++; if (CAE.wave.t > 40) CAE.wave = null; }
  CAE.dead = CAE.dead.filter(d => ++d.t < 320);
}
function caeBleed(e) {
  if (!(p.bld > 0)) say("You are bleeding!");
  p.bld = 120; p.bldD = Math.max(1, Math.round(caeDm(e, 0.05)));
}

// ---------- his fighting ----------
function caeStrike(e, inRange, mult, o) {   // one blow: hurt() with the rules of the engine; a parried blow staggers him
  if (p.hp <= 0 || !inRange) return 0;
  const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(caeDm(e, mult), Math.sign(p.x - e.x) || e.f, Object.assign({ nost: 1 }, o));
  if (parried) {
    e.mv = 0; e.cmb = []; e.wu = 0; e.rec = 50; e.mi = 0;
    staggerBoss(e, caeDm(e, mult)); say("Parried!");
    return 0;
  }
  return p.hp < hp0 ? 1 : 0;
}
const caeReach = (e, r, dy = 56) => { const dx = (p.x - e.x) * e.f; return dx > -12 && dx < r && Math.abs(p.y - e.y) < dy; };
function caeCancel(e) { e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.am = "hurt"; if (CAE.sp && CAE.sp.mode === "pin") CAE.sp.mode = "ret"; }
function caeGoMove(e, name) { e.mv = name; e.mi = 0; e.mt = 0; e.nAtk++; }

function caeRabble(e) {   // the other foes in the hall hate him; he does not seek them, and he cuts down any that come close
  for (const o of en) {
    if (o === e || o.dead || o.boss) continue;
    const d = Math.abs(o.x - e.x);
    if (d < 190 && d > 26) o.x += Math.sign(e.x - o.x) * Math.min(1.6, (o.sp || 1.2) * 0.8);
    if (d <= 46 && (o.ct = (o.ct || 0)) <= 0) { o.ct = 50; e.hp -= Math.max(1, o.dm * 0.25); fx.push({ x: e.x, y: e.y - 56, vx: 0, vy: -0.6, l: 20, c: "#cfc6b8", t: "-" + Math.max(1, Math.round(o.dm * 0.25)) }); }
    if (o.ct > 0) o.ct--;
    if (d < 62 && (e.slayCd = e.slayCd || 0) <= 0 && !e.mv) { e.slayCd = 26; e.poke = 10; e.f = Math.sign(o.x - e.x) || e.f; }
    if (e.poke === 5 && d < 70) { o.dead = 1; burst(o.x, o.y - 14, 12, "#9a8a7a"); caeSfx("hit", true, false); }
  }
  if (e.slayCd > 0) e.slayCd--;
  if (e.poke > 0) e.poke--;
}
function caeThrow(e, aimAt) {
  const sx = e.x + e.f * 14, sy = e.y - 44, tx = p.x, ty = p.y - 24 - (lift(p.x) - lift(sx)), d = Math.max(60, Math.hypot(tx - sx, ty - sy)), v = 12;
  CAE.sp = { x: sx, y: sy, vx: (tx - sx) / d * v, vy: (ty - sy) / d * v, mode: "fly", t: 0 };
  if (Math.sign(CAE.sp.vx) !== e.f) { CAE.sp.vx = e.f * v; CAE.sp.vy = 0; }
  e.nosp = 1; caeSfx("swing"); sh = Math.max(sh, 2);
}
function caeBlinkTo(e) {   // anywhere in the hall, well away from the player
  const side = R() < 0.5 ? -1 : 1; let x = p.x + side * (150 + R() * 120);
  if (x < 70 || x > LW - 70) x = p.x - side * (150 + R() * 120);
  e.x = Math.max(60, Math.min(LW - 60, x)); if (Math.abs(e.x - p.x) < 110) e.x = Math.max(60, Math.min(LW - 60, p.x + (p.x > LW / 2 ? -1 : 1) * 160));
  e.f = Math.sign(p.x - e.x) || e.f; burst(e.x, e.y - 30, 10, "#e0bc62"); caeSfx("land");
}
function caeMove(e, dx) {
  e.mt++;
  const m = e.mv, f = e.f;
  if (m === "throw") {   // 0 raise · 1 draw back · 2 release · 3 wait for the spear and take it
    const w = e.tw || 10;
    if (e.mi === 0) { e.am = "throw"; e.af = 0; if (e.mt === 1 && !e.tw) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); } if (e.mt >= w) { e.mi = 1; e.mt = 0; } }
    else if (e.mi === 1) { e.am = "throw"; e.af = 1; if (!e.tw) e.f = Math.sign(dx) || e.f; if (e.mt >= w) { e.mi = 2; e.mt = 0; caeThrow(e); } }
    else if (e.mi === 2) { e.am = "throw"; e.af = 2; if (e.mt >= 8) { e.mi = 3; e.mt = 0; } }
    else { e.am = e.nosp ? "empty" : "catch"; e.af = 0; if (!e.nosp && !(e.catchT > 0)) { e.mv = 0; e.tw = 0; e.rec = 22; e.mi = 0; } }
    return;
  }
  if (m === "blink") {   // he vanishes and is somewhere else: out of reach, and where he wants to be
    e.am = "empty"; e.af = 0; e.nosp = 0;
    if (e.mi === 0) { e.al = Math.max(0, 1 - e.mt / 9); e.ghost = 1; if (e.mt === 1) { caeSfx("telegraph"); burst(e.x, e.y - 30, 8, "#e0bc62"); } if (e.mt >= 10) { e.mi = 1; e.mt = 0; caeBlinkTo(e); } }
    else { e.al = Math.min(1, e.mt / 9); e.ghost = 1; e.am = "idle"; e.af = 0; if (e.mt >= 10) { e.ghost = 0; e.al = 1; e.mv = 0; e.mi = 0; e.rec = 8; e.rp = 6 + R() * 10; } }
    return;
  }
  if (m === "butt") {   // the player has stayed too close: the butt of the spear drives him back
    if (e.mi === 0) { e.am = "butt"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); fx.push({ x: e.x, y: e.y - 76, vx: 0, vy: -0.5, l: 36, c: "#ffd86a", t: "!" }); } if (e.mt >= 24) { e.mi = 1; e.mt = 0; e.wu = 0; } return; }
    e.am = "butt"; e.af = 1;
    if (e.mt === 3) {
      caeSfx("land"); burst(e.x + f * 50, e.y - 30, 6, "#e0bc62");
      if (caeReach(e, 68) && caeStrike(e, 1, 0.4, { np: 0 })) { p.vx = f * 10; p.vy = -3.2; p.hs = 14; p.atk = 0; p.roll = 0; sh = Math.max(sh, 5); }
      if (!e.mv) return;
    }
    if (e.mt >= 18) { e.mv = 0; e.rec = 26; e.mi = 0; }
    return;
  }
  if (m === "pierce") {   // the spear is in him: he is there, takes it, and throws him behind
    const s = CAE.sp;
    if (!s) { e.mv = 0; e.rec = 30; return; }
    p.hs = Math.max(p.hs, 2); p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.parry = 0; p.x = s.x; p.y = Math.min(G, s.y + 24);
    if (e.mi === 0) {   // the blink to the spear
      e.am = "empty"; e.al = Math.max(0, 1 - e.mt / 8);
      if (e.mt >= 8) { e.x = s.x - Math.sign(s.x - e.x || e.f) * 20; e.f = Math.sign(s.x - e.x) || e.f; e.al = 1; e.mi = 1; e.mt = 0; burst(e.x, e.y - 30, 10, "#e0bc62"); caeSfx("land"); }
    } else if (e.mi === 1) { e.am = "grab"; e.af = 0; if (e.mt >= 10) { e.mi = 2; e.mt = 0; } }
    else if (e.mi === 2) { e.am = "grab"; e.af = 1; if (e.mt >= 10) { e.mi = 3; e.mt = 0; } }
    else {
      e.am = "grab"; e.af = 2; CAE.sp = null; e.nosp = 0;
      p.vx = -e.f * 8.5; p.vy = -9; p.hs = 16; p.y = Math.min(p.y, G - 2); p.grab = null;
      sh = Math.max(sh, 8); caeSfx("land"); burst(p.x, p.y - 20, 10, "#b01828");
      e.mv = 0; e.rec = 36; e.mi = 0;
    }
    return;
  }
  if (m === "lunge") {   // 0 the slow draw back · 1 the thrust · 2 the kick that frees the spear
    if (e.mi === 0) { e.am = "lunge"; e.af = e.mt < 18 ? 0 : 1; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); } if (e.mt >= 32) { e.mi = 1; e.mt = 0; e.wu = 0; } }
    else if (e.mi === 1) {
      e.am = "lunge"; e.af = 2 + (e.mt > 5 ? 1 : 0); if (e.mt < 7) e.x += f * 7.5;
      if (e.mt === 4) {
        caeSfx("hit", true, false); burst(e.x + f * 70, e.y - 28, 5, "#e0bc62");
        if (caeReach(e, 82)) { if (caeStrike(e, 1, 1.5)) { caeBleed(e); e.mi = 2; e.mt = 0; return; } }
        if (!e.mv) return;   // parried
      }
      if (e.mt >= 14) { e.mv = 0; e.rec = 28; e.mi = 0; }
    } else {
      e.am = "kick"; e.af = e.mt < 6 ? 0 : e.mt < 16 ? 1 : 2;
      p.hs = Math.max(p.hs, 2); p.vx = 0; p.vy = 0; p.x = e.x + f * 52; p.y = G - 14;
      if (e.mt === 8) { p.vx = f * 10; p.vy = -4.5; p.hs = 14; p.y = G - 4; sh = Math.max(sh, 6); caeSfx("land"); burst(p.x, p.y - 20, 8, "#b01828"); }
      if (e.mt >= 17) { e.mv = 0; e.rec = 32; e.mi = 0; }
    }
    return;
  }
  if (m === "slash") {   // a slightly slow raise, then three strokes with a little delay before each
    if (e.mi === 0) { e.am = "slash"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); } if (e.mt >= 26) { e.mi = 1; e.mt = 0; e.wu = 0; e.sn = 0; } }
    else {
      const k = e.sn || 0;   // 0..2: the stroke
      if (e.mt < 11) { e.am = "slash"; e.af = k === 0 ? 0 : k === 1 ? 1 : 2; if (e.mt === 1) e.f = Math.sign(dx) || e.f; e.wu = e.mt > 6 ? 1 : 0; }
      else {
        e.wu = 0; e.am = "slash"; e.af = k + 1;
        if (e.mt === 12) e.x += f * 9;
        if (e.mt === 14) {
          caeSfx("swing"); burst(e.x + f * 48, e.y - 30, 5, "#e0bc62");
          if (caeReach(e, 70) && (caeStrike(e, 1, 0.75), !e.mv)) return;
        }
        if (e.mt >= 20) { e.sn = k + 1; e.mt = 0; if (e.sn >= 3) { e.mv = 0; e.rec = 30; e.mi = 0; } }
      }
    }
    return;
  }
  if (m === "quake") {   // the butt of the spear into the ground: nothing to dodge, the player is thrown up; then the throw
    if (e.mi === 0) { e.am = "slam"; e.af = e.mt < 16 ? 0 : 1; e.wu = 1; if (e.mt === 1) { caeSfx("telegraph"); fx.push({ x: e.x, y: e.y - 70, vx: 0, vy: -0.5, l: 40, c: "#ffd86a", t: "!" }); } if (e.mt >= 38) { e.mi = 1; e.mt = 0; e.wu = 0; } }
    else if (e.mi === 1) {
      e.am = "slam"; e.af = e.mt < 12 ? 2 : 3;
      if (e.mt === 3) {
        sh = 16; hitstop = Math.max(hitstop, 4); caeSfx("land"); burst(e.x + f * 10, G - 4, 24, "#8a7a64"); CAE.wave = { x: e.x, t: 0 };
        if (p.hp > 0 && Math.abs(p.x - e.x) < 380 && p.y >= G - 30) {
          p.roll = 0; p.atk = 0; p.parry = 0; p.grab = null; p.vy = -11.5; p.vx = Math.sign(p.x - e.x) * 1.5; p.hs = 30; p.y = G - 2;
          fx.push({ x: p.x, y: p.y - 40, vx: 0, vy: -0.8, l: 40, c: "#fff", t: "THROWN!" });
        }
      }
      if (e.mt >= 22) { e.mv = "throw"; e.mi = 0; e.mt = 0; e.tw = 8; e.f = Math.sign(p.x - e.x) || e.f; }
    }
    return;
  }
  e.mv = 0;
}
function stepCae(e, dx, ad) {
  e.al = e.al == null ? 1 : e.al; e.f = e.f || -1;
  if (e.catchT > 0) e.catchT--;
  if (e.ent > 0) {   // out of the red light
    e.ent--; e.ghost = 1; e.al = 1 - e.ent / 70; e.am = "idle"; e.af = (tm / 9 | 0) % 6; e.f = Math.sign(dx) || e.f;
    if (e.ent === 0) { e.ghost = 0; e.al = 1; burst(e.x, e.y - 30, 18, "#d02a2a"); sh = Math.max(sh, 8); caeSfx("land"); }
    return;
  }
  e.ghost = 0; e.y = G; e.wu = e.mv ? e.wu : 0;
  caeRabble(e);
  if (e.mv) { caeMove(e, dx); return; }
  e.f = Math.sign(dx) || e.f;
  if (e.nosp) { e.am = "empty"; e.af = (tm / 9 | 0) % 6; return; }          // his spear is away and he waits for it
  if (e.catchT > 0) { e.am = "catch"; e.af = e.catchT > 10 ? 0 : e.catchT > 5 ? 1 : 2; return; }
  if (e.poke > 0) { e.am = "lunge"; e.af = e.poke > 5 ? 2 : 3; return; }
  if (e.rec > 0) { e.rec--; e.am = "idle"; e.af = (tm / 9 | 0) % 6; return; }
  const d = Math.abs(dx), away = -(Math.sign(dx) || 1);
  e.roamT = (e.roamT || 0) + 1;
  if (d < 76) e.close = (e.close || 0) + 1; else e.close = Math.max(0, (e.close || 0) - 2);
  if (!e.closeMax) e.closeMax = 120 + (R() * 120 | 0);   // two to four seconds too close
  if (e.close >= e.closeMax) { e.close = 0; e.closeMax = 0; e.roamT = 0; caeGoMove(e, "butt"); return; }
  if (e.nAtk > 0 && e.nAtk % 4 === 0 && !e.didSp) { e.didSp = 1; caeGoMove(e, "quake"); return; }
  const wallBehind = (away < 0 && e.x < 80) || (away > 0 && e.x > LW - 80);
  if (e.rp == null) e.rp = 40 + R() * 50;
  if (e.roamT > e.rp) {   // time to act: close, a stroke; at a distance, the spear
    e.rp = 40 + R() * 60; e.roamT = 0; e.didSp = 0;
    if (d < 115) caeGoMove(e, R() < 0.5 ? "lunge" : "slash"); else { caeGoMove(e, "throw"); e.tw = 0; }
    return;
  }
  if ((d < 100 && R() < 0.012) || (wallBehind && d < 150 && R() < 0.08)) { e.mv = "blink"; e.mi = 0; e.mt = 0; return; }   // he does not stay to be struck
  const v = e.sp * (e.chill > 0 ? 0.6 : 1);
  if (d < 150 && !wallBehind) { e.x += away * v * 0.95; e.am = "walk"; e.af = (tm / 6 | 0) % 6; }   // backs away, always watching
  else if (d > 250) { e.x += Math.sign(dx) * v * 1.7; e.am = "run"; e.af = (tm / 4 | 0) % 6; }
  else { e.x += Math.sin(tm / 45 + e.bi) * 0.5; e.am = "idle"; e.af = (tm / 9 | 0) % 6; }
  e.x = Math.max(24, Math.min(LW - 24, e.x));
}

// ---------- drawing ----------
function caeDraw(e) {
  if (e.dead) return;
  const al = e.al == null ? 1 : e.al, hurt = e.stagger > 0 || e.st > 0;
  const pose = hurt ? "hurt" : e.am || "idle";
  if (e.wu > 0 && !hurt) { X.save(); X.globalAlpha = 0.6; X.strokeStyle = "#ff7048"; X.setLineDash([4, 3]); X.lineWidth = 1.5; X.beginPath(); X.ellipse(e.x, G - 3, 26, 4, 0, 0, 7); X.stroke(); X.restore(); }
  X.save(); X.globalAlpha = 0.28 * al; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, 18, 4, 0, 0, 7); X.fill(); X.restore();
  if (e.ent > 0) {   // the red light he steps out of
    X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(e.x, e.y - 30, 4, e.x, e.y - 30, 60); g.addColorStop(0, "rgba(255,70,50," + (0.55 * (e.ent / 70)) + ")"); g.addColorStop(1, "rgba(120,10,20,0)"); X.fillStyle = g; X.fillRect(e.x - 64, e.y - 96, 128, 110); X.restore();
  }
  caeDrawAt(e.x, e.y, e.f, pose, hurt ? 0 : e.af | 0, 1, al * (e.flash > 0 && (tm >> 1) & 1 ? 0.8 : 1));
  if (e.hurtT > 0) { X.save(); X.globalAlpha = 0.35 * e.hurtT / 8; X.globalCompositeOperation = "lighter"; caeDrawAt(e.x, e.y, e.f, pose, hurt ? 0 : e.af | 0, 1, 1); X.restore(); }
}
function caeDrawWorld() {   // the lantern, the spear in the air, the quake, the fallen
  const l = CAE.lan;
  if (l && l.st !== "gone") {
    const sw = l.st === "hang" ? Math.sin(tm / 40 + l.x) * 3 : 0, x = l.x + sw;
    if (l.st === "hang") { X.strokeStyle = "#3a2018"; X.lineWidth = 1; X.beginPath(); X.moveTo(l.x, -4); X.lineTo(x, l.y - 12); X.stroke(); }
    X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(x, l.y, 2, x, l.y, 46); g.addColorStop(0, "rgba(255,60,40,0.45)"); g.addColorStop(1, "rgba(255,40,20,0)"); X.fillStyle = g; X.fillRect(x - 50, l.y - 50, 100, 100); X.restore();
    rc(X, CAE_C.gold, x - 5, l.y - 12, 10, 2.5); rc(X, CAE_C.gold, x - 5, l.y + 9, 10, 2.5);
    X.fillStyle = CAE_C.red; X.beginPath(); X.ellipse(x, l.y - 1, 8, 10, 0, 0, 7); X.fill();
    X.fillStyle = CAE_C.lred; X.beginPath(); X.ellipse(x - 2, l.y - 3, 3.4, 6, 0, 0, 7); X.fill();
    X.fillStyle = "#ffd070"; X.fillRect(x - 1, l.y - 4, 2, 6); for (const dy of [-6, 2]) rc(X, CAE_C.dred, x - 7, l.y + dy, 14, 0.8);
    rc(X, CAE_C.gold, x - 0.5, l.y + 11, 1, 6);
  }
  if (CAE.sum) {   // the red circle that opens where it broke
    const s = CAE.sum, q = Math.min(1, s.t / 70);
    X.save(); X.globalAlpha = 0.7 * q; X.strokeStyle = "#d02a2a"; X.lineWidth = 1.5; X.beginPath(); X.ellipse(s.x, G - 2, 10 + q * 40, 3 + q * 8, 0, 0, 7); X.stroke(); X.globalAlpha = 0.4 * q; X.beginPath(); X.ellipse(s.x, G - 2, 4 + q * 22, 2 + q * 5, 0, 0, 7); X.stroke(); X.restore();
  }
  const s = CAE.sp;
  if (s) {
    const a = Math.atan2(s.vy, s.vx || (s.mode === "pin" ? 1 : 0.001)), ang = s.mode === "pin" ? (en.find(o => o.cae)?.f > 0 ? 1.1 : -1.1) : a;
    X.save(); X.translate(s.x, s.y); X.rotate(ang);
    X.fillStyle = CAE_C.wood; X.fillRect(-CAE_SP * 0.55, -1, CAE_SP * 0.8, 2); for (const k of [-0.2, 0.05, 0.1, 0.16]) rc(X, CAE_C.gold, CAE_SP * k - 1, -1.6, 2, 3.2);
    X.fillStyle = CAE_C.lite; X.beginPath(); X.moveTo(CAE_SP * 0.25, 0); X.quadraticCurveTo(CAE_SP * 0.3, -4.6, CAE_SP * 0.45, 0); X.quadraticCurveTo(CAE_SP * 0.3, 4.6, CAE_SP * 0.25, 0); X.fill();
    X.restore();
  }
  const w = CAE.wave;
  if (w) {   // the ground answers him
    const q = w.t / 40; X.save(); X.globalAlpha = 0.7 * (1 - q); X.strokeStyle = "#e8d8b0"; X.lineWidth = 2;
    for (const k of [0, 0.18]) { const r = Math.max(0, q - k) * 380; X.beginPath(); X.ellipse(w.x, G - 2, r, r * 0.06 + 1, 0, 0, 7); X.stroke(); }
    X.restore();
  }
  drawCaeDead();
}
function caeDeath(e) {   // no spoils: the lore of him, and nothing more
  e.dead = 1; CAE.sp = null; p.grab = null;
  CAE.dead.push({ x: e.x, y: e.y, f: e.f, t: 0 });
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 6); burst(e.x, e.y - 30, 28, "#c9a060"); caeSfx("roar");
  loreUnlock(u => u.cae); skGrant("caesar");
  if (mode !== "bossrush") sSet(caeKey("down"), "1");
}

// ---------- Boss Rush ----------
function caeRushBtn() {
  if (!caeFound()) return "";
  const b = typeof rushBest === "function" ? rushBest(18) : 0;
  return `<button data-ri="18" style="grid-column:1/-1">19. Julius Caesar · Secret<br><small>${b ? "Best " + fmtTime(b) : "No time yet"}</small></button>`;
}
function caeRush() {
  mode = "bossrush"; bossRushIdx = 18; rushT = 0; p.w = SWD; p.s = null;
  load(5, 1, 1); en = []; qm = 0; portals = []; goal = null; cerPend = null;
  p.hp = p.mhp; CAE.lan = null;
  const e = caeSummon(LW - 160, 1); e.ent = 40;
  say("Boss Rush 19 / 19");
}
