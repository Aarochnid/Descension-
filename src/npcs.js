// ===== Circle NPCs: stats, spawning, AI, grabs and drawing =====
// Default foes (Imp, Brute, Wraith) still appear in every circle. These are added on top, by circle:
//   II Succubus · III Hell Hound, Fat Demon · IV Golden Soldiers · V Wraths · VI Gorgons ·
//   VII Centaurs, Minotaurs · VIII Succubus, Illusionists · IX Succubus, Illusionists, Fallen Angels, Lesser Malacodas
// Each carries e.nx = 1 and is driven from stepNpc (hooked in stepE after the stagger / stun checks).
const NP = {
  succubus:    { n: "Succubus",       hp: 26, sp: 1.95, w: 14, h: 40, dm: 7,  r: 24, poise: 10, vars: 4, fall: 0 },
  hound:       { n: "Hell Hound",     hp: 24, sp: 2.2,  w: 28, h: 24, dm: 7,  r: 24, poise: 9,  vars: 1 },
  fatdemon:    { n: "Fat Demon",      hp: 95, sp: 0.5,  w: 38, h: 56, dm: 13, r: 30, poise: 40, vars: 1, heavy: 1 },
  golden:      { n: "Golden Soldier", hp: 42, sp: 0.95, w: 16, h: 44, dm: 10, r: 34, poise: 18, vars: 3 },
  wrath:       { n: "Wrath",          hp: 50, sp: 1.0,  w: 18, h: 36, dm: 20, r: 28, poise: 20, vars: 2 },
  gorgon:      { n: "Gorgon",         hp: 62, sp: 0.8,  w: 22, h: 50, dm: 11, r: 34, poise: 24, vars: 1 },
  centaur:     { n: "Centaur",        hp: 50, sp: 1.5,  w: 34, h: 46, dm: 10, r: 30, poise: 22, vars: 1 },
  minotaur:    { n: "Minotaur",       hp: 85, sp: 0.9,  w: 26, h: 50, dm: 16, r: 30, poise: 34, vars: 1, heavy: 1 },
  illusionist: { n: "Illusionist",    hp: 36, sp: 1.0,  w: 14, h: 50, dm: 8,  r: 60, poise: 10, vars: 1 },
  fallen:      { n: "Fallen Angel",   hp: 54, sp: 1.7,  w: 18, h: 52, dm: 14, r: 32, poise: 20, vars: 1, fly: 62 },
  lesser:      { n: "Lesser Malacoda", hp: 26, sp: 1.9, w: 14, h: 34, dm: 8,  r: 36, poise: 8,  vars: 1, fly: 46 }
};
const NP_AURA = { succubus: "#d04a8a", hound: "#ff7a1c", fatdemon: "#7ad63a", golden: "#ffd04a", wrath: "#e03a2a", gorgon: "#6ad04a", centaur: "#c89050", minotaur: "#a86a38", illusionist: "#58b8ff", fallen: "#8a8aa8", lesser: "#d83a32" };
const NP_CIRC = [
  [],
  [["succubus", 1]],
  [["hound", 3], ["fatdemon", 1.4]],
  [["golden", 1]],
  [["wrath", 1]],
  [["gorgon", 1]],
  [["centaur", 1], ["minotaur", 1]],
  [["succubus", 1], ["illusionist", 1.2]],
  [["succubus", 1], ["illusionist", 1], ["fallen", 1.4], ["lesser", 1.4]]
];
const NP_KEYS = Object.keys(NP);

function npPickType(c) {
  const L = NP_CIRC[Math.min(c, 8)] || [];
  if (!L.length) return null;
  let t = 0; for (const q of L) t += q[1];
  let r = R() * t; for (const q of L) { r -= q[1]; if (r <= 0) return q[0]; }
  return L[0][0];
}

function npSpawn(t, x, forceVar, elite) {
  const T = NP[t], ngm = 1 + ngp * 0.35, df = DIFFS[diff];
  const m = (1 + ci * 0.26) * ngm * df.enemyHp * (elite ? 1.8 : 1) * NB_HP;
  const dm = NB_DM * T.dm * (1 + ci * 0.12) * (1 + ngp * 0.25) * (df.dmgIn || 1) * (elite ? 1.25 : 1);
  const vi = forceVar >= 0 ? forceVar : (t === "wrath" ? (R() < 0.55 ? 0 : 1) : t === "golden" ? (R() * 3 | 0) : (R() * T.vars | 0));
  const poise = T.poise * (1 + ci * 0.15) * df.enemyPoise * (elite ? 1.5 : 1);
  const e = {
    t, x, y: G, w: T.w, h: T.h, sp: T.sp * df.enemySpeed, dm, r: T.r, hp: T.hp * m, mh: T.hp * m, poise, mpoise: poise,
    cd: 40 + (R() * 40 | 0), wu: 0, ak: 0, fl: 0, hurtT: 0, f: -1, bt: 0, chg: 0, fy: 0, vi, elite, buff: 0,
    nx: 1, heavy: T.heavy, ps: "idle", pt: 0, mk: null, mt: 0, wf: 0, hv: T.fly || 0, sedCd: 200 + (R() * 200 | 0)
  };
  if (T.fly) e.y = G - T.fly;
  en.push(e);
  DISC.enemies[t] = 1;
  return e;
}

// Extra circle NPCs on a normal trial, on top of the default foes
function npLevelSpawn(c) {
  const kind = NP_CIRC[Math.min(ci, 8)];
  if (!kind || !kind.length) return;
  const cnt = Math.min(26, Math.max(3, Math.round(c * 0.6)));
  for (let k = 0; k < cnt; k++) {
    const t = npPickType(ci);
    const x = 360 + R() * (LW - 560);
    if (t === "centaur") {
      const hi = (typeof ledges !== "undefined" ? ledges : []).filter(L => L.y === G - LEDGE_HIGH && !L.cen);
      if (hi.length && R() < 0.6) { const L = hi[(R() * hi.length) | 0]; L.cen = 1; const e = npSpawn(t, L.x + L.w / 2, -1, 0); e.y = L.y; e.perch = L; continue; }
    }
    npSpawn(t, x, -1, (lv >= 4 && R() < 0.1) ? 1 : 0);
  }
}
function npReinf() { return ci > 0 && R() < (mode === "endless" ? 0.55 : 0.3) ? npPickType(ci) : null; }

// ---------- statuses ----------
function npPoison(frames, d, who) {
  if (!(p.psn > 0)) say((who || "The poison") + " seeps into you!");
  p.psn = Math.max(p.psn || 0, frames); p.psnD = Math.max(p.psnD || 0, Math.max(1, Math.round(d)));
}
function npAcid(frames, d) {
  if (!(p.acid > 0)) say("Acid eats at your skin!");
  p.acid = Math.max(p.acid || 0, frames); p.acidD = Math.max(p.acidD || 0, Math.max(1, Math.round(d)));
}
function npStatusTick() {
  if (!(p.acid > 0)) { p.acidD = 0; return; }
  p.acid--;
  if (p.hp > 0 && p.acid % 30 === 0) {
    const d = p.acidD || 3;
    if (p.hp - d <= 0) { p.inv = 0; p.parry = 0; hurt(d, 0, { np: 1, kb: 0, inv: 0 }); }
    else { p.hp -= d; fx.push({ x: p.x + (R() - 0.5) * 8, y: p.y - 40, vx: 0, vy: -0.7, l: 26, c: "#b6f04a", t: "-" + d }); }
    burst(p.x, p.y - 18, 3, "#b6f04a");
  }
  if (p.acid % 9 === 0) fx.push({ x: p.x + (R() - 0.5) * 12, y: p.y - 8 - R() * 24, vx: 0, vy: -0.4, l: 16, c: "#b6f04a" });
}

// ---------- helpers ----------
const npClamp = x => Math.max(14, Math.min(LW - 14, x));
const npFace = (e, dx) => { e.f = Math.sign(dx) || e.f; };
function npHit(e, reach, mult, o, after) {   // a melee strike in front of the foe; returns 1 when it landed
  const dx = p.x - e.x;
  if (Math.abs(dx) < reach + 5 && Math.abs(p.y - e.y) < 44 && dx * e.f > -12) {
    const hp0 = p.hp;
    hurt(e.dm * mult * (e.buff > 0 ? 1.2 : 1), Math.sign(dx) || e.f, o);
    if (p.hp < hp0) { if (after && p.hp > 0) after(e); return 1; }
  }
  return 0;
}
function npShot(e, kind, vx, vy, mult, o) {
  pj.push(Object.assign({ x: e.x + e.f * 14, y: e.y - e.h * 0.55, vx: e.f * vx, vy: vy || 0, dm: e.dm * mult, l: 180, rw: 6, npk: kind, pk: "npk", rn: !!e.perch }, o || {}));
}
function npProjHit(o) {
  if (o.psn) npPoison(o.psn, o.psnD || 2, "Venom");
  if (o.acid) npAcid(o.acid, o.acidD || 3);
}

// A move: wind-up (wu frames, e.ps = wps), the strike on the first frame after it, an attack pose for ak frames, then recovery.
function npStart(e, m) { e.mk = m; e.mt = 0; e.f = Math.sign(p.x - e.x) || e.f; }
function npRun(e) {
  const m = e.mk; if (!m) return 0;
  const t = e.mt++;
  if (m.tick) m.tick(e, t);
  if (t < m.wu) {
    e.ps = m.wps || "wu"; e.pt = m.wu > 1 ? t / (m.wu - 1) : 0;
    if (t === Math.max(0, m.wu - 14)) SFX.telegraph();
    if (m.face !== 0 && t < m.wu - 8) e.f = Math.sign(p.x - e.x) || e.f;
    if (m.wmv) e.x = npClamp(e.x + e.f * m.wmv);
  } else if (t < m.wu + m.ak) {
    const k = t - m.wu;
    e.ps = m.aps || "atk"; e.pt = m.ak > 1 ? k / (m.ak - 1) : 0; e.ak = 2;
    if (k === 0 && m.hit) m.hit(e, 0);
    if (m.hits) for (let i = 0; i < m.hits.length; i++) if (k === m.hits[i] && (i || !m.hit)) m.hitN ? m.hitN(e, i) : m.hit(e, i);
    if (m.mv) e.x = npClamp(e.x + e.f * (typeof m.mv === "function" ? m.mv(e, k) : m.mv));
    if (m.during) m.during(e, k);
  } else if (t < m.wu + m.ak + m.rec) {
    e.ps = m.rps || "idle"; e.pt = 0;
  } else {
    e.mk = null; if (m.end) m.end(e);
    e.cd = Math.round((m.cd || 40) * DIFFS[diff].attackCooldown);
  }
  return 1;
}
function npInterrupt(e) {
  if (e.mk && e.mk.cancel) e.mk.cancel(e);
  e.mk = null; e.mt = 0; e.charging = 0;
  if (p.grab && p.grab.e === e && p.grab.npc) npGrabEnd(e, 0);
}

// ---------- the grabs: Succubus seduction, Gorgon constriction, Fat Demon swallow ----------
function npGrabStart(e, kind) {
  p.grab = { e, npc: kind, t: 0, prog: 0, max: 1e9, gain: (kind === "swal" ? 0 : 13) * (DIFFS[diff].grabEase || 1), decay: 0.45, taps: 0, pop: 0, tick: 0,
    lab: kind === "sed" ? "SEDUCED! MASH TO ESCAPE!" : kind === "coil" ? "CONSTRICTED! MASH TO ESCAPE!" : "SWALLOWED! MASH TO WRIGGLE FREE!", ph: 0 };
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0; p.inv = 0; p.vx = 0; p.vy = 0;
  if (kind === "swal") p.hidden = 1;
  SFX.hurt(); sh = Math.max(sh, 5);
  e.mk = null;
}
function npGrabEnd(e, escaped) {
  const g = p.grab;
  if (!g || g.e !== e) return;
  p.grab = null; p.hidden = 0;
  if (g.npc === "swal") { // spat out in front of the demon
    p.x = Math.max(12, Math.min(LW - 12, e.x + e.f * 46)); p.y = G; p.vx = e.f * 4; p.vy = -3.4; p.hs = 8; p.inv = 40;
    burst(p.x, p.y - 20, 12, "#b6f04a");
  } else if (escaped) {
    p.inv = 60; p.vx = -e.f * 4.2; p.vy = -4.5; p.hs = 8;
    burst(p.x, p.y - 20, 16, g.npc === "sed" ? "#ff7ab8" : "#9ad65a");
    SFX.parry(); sh = 7; hitstop = 4;
    say(g.npc === "sed" ? "You shake the succubus off!" : "You tear free of the coils!");
  }
  e.lift = 0; e.fy = 0;
  if (g.npc === "sed") { e.sedCd = 420; e.st = 34; e.x = npClamp(e.x - e.f * 26); }
  if (g.npc === "coil") { e.coilCd = 420; e.st = 26; }
  if (g.npc === "swal") { e.swCd = 420; e.mk = null; }
}
// Dante's side of the grab (called from stepGrab). Returns 1 while he is still held.
function stepNpcGrab(g, e) {
  if (e.st > 0 || e.stagger > 0) { npGrabEnd(e, g.npc !== "swal"); return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0;
  if (g.pop > 0) g.pop--;
  if (g.npc === "sed") {            // she clings to his front and dances; her only harm is keeping him pinned
    p.x += (e.x - p.x) * 0.2; p.y = G; p.f = e.x >= p.x ? 1 : -1; e.f = -p.f; e.x = p.x + p.f * 2; e.y = G; e.lift = 14;
    if (g.t % 24 === 0) fx.push({ x: p.x + (R() - 0.5) * 16, y: p.y - 44, vx: 0, vy: -0.7, l: 30, c: "#ff7ab8", t: "♥" });
  } else if (g.npc === "coil") {
    p.x += (e.x + e.f * 22 - p.x) * 0.25; p.y = G; p.f = -e.f;
    if (++g.tick >= 45) { g.tick = 0; const hp0 = p.hp; p.inv = 0; hurt(e.dm * 0.3, 0, { np: 1, kb: 0, inv: 0 }); p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 0; npPoison(240, e.dm * 0.14, "The Gorgon"); burst(p.x, p.y - 20, 5, "#7ad04a"); if (p.hp <= 0) { p.grab = null; return 0; } }
  } else {
    p.x = e.x + e.f * 8; p.y = G; p.inv = Math.max(p.inv, 1);
  }
  if (g.npc !== "swal" && prAct("atk")) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, g.npc === "sed" ? "#ff7ab8" : "#9ad65a"); }
  if (g.npc === "swal" && prAct("atk")) { g.t += 4; g.taps++; g.pop = 5; }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.npc !== "swal" && g.prog >= 100) { npGrabEnd(e, 1); e.mk = null; return 0; }
  return 1;
}

// ---------- per-type AI ----------
const NPAI = {};

// shared ground approach / retreat; returns the distance after moving
function npWalk(e, dir, spd) {
  e.x = npClamp(e.x + dir * spd); e.ps = "walk"; e.wf += Math.abs(spd) * 0.12; e.pt = 0;
}

NPAI.succubus = (e, dx, ad, cm) => {
  if (e.sedCd > 0) e.sedCd--;
  if (p.grab && p.grab.e === e && p.grab.npc === "sed") { e.ps = "sp"; e.pt = 0; return; }
  if (npRun(e)) return;
  npFace(e, dx);
  if (e.cd <= 0 && ad < 140 && e.sedCd <= 0 && !p.grab && p.hp > 0 && R() < (ad < 60 ? 0.3 : 0.07)) {
    npStart(e, { wu: 26, wps: "cast", ak: 30, aps: "sp2", rec: 30, cd: 50, mv: 6.4, face: 0,
      hit: (e) => { SFX.cast("verse"); },
      during(e, k) {   // she launches herself at him: if she connects she climbs on
        if (p.grab || p.inv > 0 || p.roll > 0 || p.hp <= 0) return;
        if (Math.abs(p.x - e.x) < 16 && Math.abs(p.y - e.y) < 42) { npGrabStart(e, "sed"); e.mk = null; e.ps = "sp"; say("A succubus climbs onto you! Mash " + (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, "") + "!"); }
      },
      tick(e, t) { if (t < 26 && t % 5 === 0) fx.push({ x: e.x + e.f * 10, y: e.y - 40, vx: e.f * 0.6, vy: -0.6, l: 26, c: "#ff7ab8", t: "♥" }); } });
    e.sedCd = 300; return;
  }
  if (ad < e.r + 10 && e.cd <= 0) {
    npStart(e, { wu: 14, ak: 8, rec: 14, cd: 36, mv: 1.6, hit: (e) => { SFX.cast("blood"); npHit(e, 28, 1.0); }, hits: [5], hitN: (e) => npHit(e, 28, 0.7) });
    return;
  }
  if (ad > e.r) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.hound = (e, dx, ad, cm) => {
  if (npRun(e)) return;
  npFace(e, dx);
  const bite = (e) => npHit(e, 24, 1.0, null, () => npPoison(240, e.dm * 0.3, "The Hell Hound's bite"));
  if (e.cd <= 0 && ad < 30) { npStart(e, { wu: 10, ak: 8, rec: 12, cd: 30, aps: "bite", hit: bite, hits: [3], hitN: bite }); return; }
  if (e.cd <= 0 && ad < 95 && ad > 40) {
    let done = 0;
    npStart(e, { wu: 18, ak: 15, aps: "bite", rec: 22, cd: 44, mv: 5.8, face: 0,
      during(e, k) { if (!done && Math.abs(p.x - e.x) < 26 && Math.abs(p.y - e.y) < 40) { if (bite(e) || p.inv > 0) done = 1; } } });
    return;
  }
  if (ad > 26) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.fatdemon = (e, dx, ad, cm) => {
  if (e.swCd > 0) e.swCd--;
  if (p.grab && p.grab.e === e && p.grab.npc === "swal") return npSwalTick(e, p.grab);
  if (npRun(e)) return;
  npFace(e, dx);
  if (e.cd <= 0 && ad < 66 && e.swCd <= 0 && !p.grab && R() < 0.05) {
    npStart(e, { wu: 30, wps: "sp", ak: 10, aps: "sp2", rec: 26, cd: 40, mv: 3.2, face: 0,
      hit(e) { SFX.roar(); },
      during(e, k) {
        if (p.grab || p.inv > 0 || p.roll > 0 || p.hp <= 0) return;
        if (Math.abs(p.x - e.x) < 34 && Math.abs(p.y - e.y) < 42) { npGrabStart(e, "swal"); e.mk = null; e.ps = "chew"; say("The Fat Demon swallows you whole!"); }
      } });
    e.swCd = 300; return;
  }
  if (e.cd <= 0 && ad < e.r + 14) {
    npStart(e, { wu: 26, ak: 10, rec: 26, cd: 46, mv: 1, hit(e) { sh = Math.max(sh, 4); burst(e.x + e.f * 24, G - 3, 8, "#7a6a60"); npHit(e, 40, 1.0, undefined, () => npAcid(120, e.dm * 0.14)); } });
    return;
  }
  if (ad > e.r) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};
function npSwalTick(e, g) {   // inside the demon: chew, then spit him out coated in acid
  e.ps = g.t < 70 ? "chew" : "spit"; e.pt = g.t < 70 ? 0 : Math.min(1, (g.t - 70) / 16); e.wf = (g.t / 6) | 0;
  if (g.t % 14 === 0 && g.t < 70) { sh = Math.max(sh, 2); burst(e.x + e.f * 6, e.y - 26, 3, "#b6f04a"); }
  if (g.t === 70) SFX.roar();
  if (g.t >= 86) {
    const early = e.st > 0;
    npGrabEnd(e, 0);
    p.inv = 0; hurt(e.dm * 0.8, e.f, { np: 1, kb: 1.6, inv: 30 });
    npAcid(300, e.dm * 0.2 + ci);   // 5 seconds of acid
    sh = 9; hitstop = 5; burst(p.x, p.y - 20, 18, "#b6f04a");
  }
}

NPAI.golden = (e, dx, ad, cm) => {
  if (e.blk > 0) e.blk--;
  if (npRun(e)) return;
  npFace(e, dx);
  const v = e.vi;
  if (v === 2) {   // archer: keeps its distance and shoots golden arrows
    if (ad < 90 && e.x > 40 && e.x < LW - 40) { npWalk(e, -e.f, e.sp * 1.1 * cm); return; }
    if (e.cd <= 0 && ad < 330) { npStart(e, { wu: 28, ak: 8, rec: 16, cd: 70, hit(e) { npShot(e, "arrow", 4.0, 0, 0.9, { rw: 5 }); SFX.cast("coin"); } }); return; }
    if (ad > 220) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
    return;
  }
  if (v === 1 && p.atk > 0 && ad < 70 && e.blk <= 0 && R() < 0.12) e.blk = 22;   // sword soldiers raise the shield against a swing
  const reach = v === 0 ? 50 : 32;
  if (e.cd <= 0 && ad < reach + 12) {
    if (v === 0) npStart(e, { wu: 22, ak: 8, rec: 20, cd: 48, mv: 2.2, hit(e) { npHit(e, 50, 1.1); } });
    else npStart(e, { wu: 18, ak: 20, rec: 18, cd: 50, mv: 0.8, hit(e) { npHit(e, 32, 0.8); }, hits: [0, 12], hitN(e, i) { npHit(e, 34, 0.9); } });
    return;
  }
  if (ad > reach - 4) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.wrath = (e, dx, ad, cm) => {
  if (npRun(e)) return;
  npFace(e, dx);
  if (e.vi === 1) {   // thrower: heaves balls of fire from range, swats anyone who closes in
    if (e.cd <= 0 && ad < 55) { npStart(e, { wu: 16, ak: 8, rec: 16, cd: 40, hit(e) { npHit(e, 38, 1.1, undefined); } }); return; }
    if (ad < 90) { npWalk(e, -e.f, e.sp * 0.9 * cm); return; }
    if (e.cd <= 0 && ad < 280) { npStart(e, { wu: 34, wps: "cast", ak: 8, rec: 20, cd: 80, hit(e) { npShot(e, "fire", 3.1, perchAim(e, 3.1) || -0.4, 1.35, { rw: 9, cg: 0.012, l: 170 }); SFX.cast("flame"); } }); return; }
    if (ad > 200) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
    return;
  }
  if (e.cd <= 0 && ad < e.r + 14) {
    if (R() < 0.35) npStart(e, { wu: 14, ak: 8, rec: 16, cd: 34, mv: 2, hit(e) { npHit(e, 30, 1.0); } });
    else npStart(e, { wu: 32, ak: 12, rec: 30, cd: 56, mv: 2.4, hit(e) { sh = Math.max(sh, 5); burst(e.x + e.f * 28, G - 3, 10, "#a64"); npHit(e, 40, 1.7, { kb: 1.8 }); } });
    return;
  }
  if (ad > e.r) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.gorgon = (e, dx, ad, cm) => {
  if (e.coilCd > 0) e.coilCd--;
  if (p.grab && p.grab.e === e && p.grab.npc === "coil") { e.ps = "sp"; e.pt = 0; e.wf = (e.bt / 8) | 0; return; }
  if (npRun(e)) return;
  npFace(e, dx);
  const pois = (e) => npPoison(240, e.dm * 0.2, "The Gorgon");
  if (e.cd <= 0 && ad < 66 && e.coilCd <= 0 && !p.grab && R() < 0.4) {
    npStart(e, { wu: 24, ak: 10, aps: "sp", rec: 28, cd: 46, mv: 2.5, face: 0,
      hit(e) { SFX.roar(); },
      during(e, k) {
        if (p.grab || p.inv > 0 || p.roll > 0 || p.hp <= 0) return;
        if (Math.abs(p.x - e.x) < 46 && Math.abs(p.y - e.y) < 42) { npGrabStart(e, "coil"); e.mk = null; e.ps = "sp"; say("The Gorgon coils around you! Mash " + (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, "") + "!"); }
      } });
    e.coilCd = 240; return;
  }
  if (e.cd <= 0 && ad < e.r + 14) { npStart(e, { wu: 20, ak: 8, rec: 18, cd: 44, mv: 1.4, hit(e) { npHit(e, 38, 1.0, undefined, pois); } }); return; }
  if (e.cd <= 0 && ad > 90 && ad < 300) {
    npStart(e, { wu: 28, wps: "cast", aps: "atk", ak: 8, rec: 22, cd: 70, hit(e) { SFX.cast("poison"); npShot(e, "venom", 2.7, perchAim(e, 2.7), 0.85, { rw: 7, psn: 240, psnD: Math.max(1, Math.round(e.dm * 0.16)) }); } });
    return;
  }
  if (ad > e.r) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.centaur = (e, dx, ad, cm) => {
  if (npRun(e)) return;
  npFace(e, dx);
  const shoot = { wu: 30, ak: 8, rec: 16, cd: 90, hit(e) { npShot(e, "arrow", 4.2, perchAim(e, 4.2), 0.95, { rw: 5 }); SFX.cast("ice"); } };
  if (e.cd <= 0 && ad < 52 && Math.abs(p.y - e.y) < 40) {   // the kick: shoves Dante away. It can be parried.
    npStart(e, { wu: 16, wps: "kick", aps: "kick", ak: 8, rec: 22, cd: 60, face: 0,
      hit(e) { burst(e.x + e.f * 24, e.y - 12, 8, "#c9a070"); SFX.land(); const hp0 = p.hp; npHit(e, 48, 0.9, { kb: 0.2 }); if (p.hp < hp0 || p.inv > 0) { p.vx = e.f * 8.5; p.vy = -2.2; p.hs = 10; } } });
    return;
  }
  if (e.perch) {   // holds its ledge and rains arrows down
    e.ps = "idle";
    if (e.cd <= 0 && ad < 330) npStart(e, shoot);
    return;
  }
  if (ad < 120 && e.x > 40 && e.x < LW - 40) { npWalk(e, -e.f, e.sp * 1.15 * cm); return; }
  if (e.cd <= 0 && ad < 360) { npStart(e, shoot); return; }
  if (ad > 240) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.minotaur = (e, dx, ad, cm) => {
  if (e.stagger > 0) return;
  if (e.charging) {
    e.ps = "charge"; e.wf += 0.35; e.pt = 0;
    e.x += e.f * 6.4 * cm; e.charging--;
    if (e.bt % 4 === 0) burst(e.x - e.f * 10, G - 3, 2, "#8a7a68");
    if (!p.grab && p.hp > 0 && Math.abs(p.x - e.x) < 24 && Math.abs(p.y - e.y) < 42) {
      const hp0 = p.hp; hurt(e.dm * 1.5, e.f, { kb: 2.2 });
      if (p.hp < hp0) { p.vx = e.f * 8; p.vy = -4; e.charging = 0; e.rest = 36; sh = 9; hitstop = 5; burst(p.x, p.y - 20, 14, "#c22"); }
    }
    if (e.x < 22 || e.x > LW - 22) { e.x = npClamp(e.x); e.charging = 0; e.stagger = 80; sh = 10; hitstop = 4; burst(e.x + e.f * 14, e.y - 28, 16, "#a89a86"); say("The Minotaur crashes into the wall!"); SFX.land(); }
    if (!e.charging && !e.stagger) e.rest = 30;
    return;
  }
  if (e.rest > 0) { e.rest--; e.ps = "idle"; return; }
  if (npRun(e)) return;
  npFace(e, dx);
  if (e.cd <= 0 && ad > 100 && ad < 320 && R() < (ad > 160 ? 0.12 : 0.05)) {
    npStart(e, { wu: 38, wps: "wu", ak: 1, rec: 0, cd: 60, face: 0, hit(e) { e.charging = 70; e.f = Math.sign(p.x - e.x) || e.f; SFX.roar(); } });
    return;
  }
  if (e.cd <= 0 && ad < e.r + 12) { npStart(e, { wu: 22, ak: 10, rec: 22, cd: 40, mv: 2, hit(e) { npHit(e, 36, 1.05, { kb: 1.4 }); } }); return; }
  if (ad > e.r) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};

NPAI.illusionist = (e, dx, ad, cm) => {
  if (e.illCd > 0) e.illCd--;
  if (e.orb) {   // the illusion: he is nothing but a drifting blue orb
    e.ps = "idle"; e.pt = 0;
    e.y = G - 30 + Math.sin(e.bt / 14) * 4; e.h = 16; e.w = 14;
    const away = ad < 170 ? -Math.sign(dx) : ad > 300 ? Math.sign(dx) : 0;
    e.x = npClamp(e.x + away * 0.9);
    return;
  }
  e.y = G; e.h = NP.illusionist.h; e.w = NP.illusionist.w;
  if (npRun(e)) return;
  npFace(e, dx);
  const others = en.filter(o => o !== e && !o.dead && !o.boss && !o.minion && !o.orb && Math.abs(o.x - e.x) < 420).length;
  if (e.cd <= 0 && (e.illCd | 0) <= 0 && others >= 1 && !boss) {
    npStart(e, { wu: 40, wps: "cast", ak: 1, aps: "sp", rec: 6, cd: 30, face: 0, hit(e) { npIllusion(e); } });
    return;
  }
  if (e.cd <= 0 && ad < 260) { npStart(e, { wu: 26, wps: "cast", ak: 8, aps: "atk", rec: 16, cd: 80, hit(e) { SFX.cast("ice"); npShot(e, "arcane", 3.0, perchAim(e, 3.0), 0.95, { rw: 7 }); } }); return; }
  if (ad < 120) { npWalk(e, -e.f, e.sp * 1.05 * cm); return; }
  if (ad > 210) npWalk(e, e.f, e.sp * cm); else e.ps = "idle";
};
function npIllusion(e) {
  e.orb = 1; e.illCd = 500;
  burst(e.x, e.y - 24, 20, "#58b8ff"); SFX.cast("ice"); sh = Math.max(sh, 3);
  say("An illusion falls — the Illusionist and its kin vanish! Strike the blue orb!");
  npRefreshInvis();
}
function npRefreshInvis() {
  const casters = en.filter(o => o.nx && o.orb && !o.dead);
  for (const o of en) o.invis = (casters.length && !o.boss && !o.dead && !(o.nx && o.orb)) ? 1 : 0;
}
function npOrbHit(e) {   // the orb was struck: the illusion ends at once and the Illusionist blinks away
  e.orb = 0; e.h = NP.illusionist.h; e.w = NP.illusionist.w; e.y = G; e.illCd = 420; e.cd = 50;
  burst(e.x, e.y - 24, 18, "#58b8ff");
  npRefreshInvis();
  const side = p.x < LW / 2 ? 1 : -1;
  e.x = npClamp(p.x + side * (240 + R() * 140));
  burst(e.x, e.y - 24, 14, "#58b8ff"); SFX.telegraph();
  fx.push({ x: p.x, y: p.y - 56, vx: 0, vy: -0.8, l: 40, c: "#9ad8ff", t: "REVEALED!" });
}
function npDeath(e) {
  if (p.grab && p.grab.e === e && p.grab.npc) npGrabEnd(e, 0);
  if (e.orb) { e.orb = 0; npRefreshInvis(); }
  e.invis = 0;
}

// flying foes: stay aloft, descend only to strike
function npFlyAI(e, dx, ad, cm, o) {
  const target = G - e.hv;
  if (!e.mk) {
    e.ps = "fly"; e.wf = (e.bt / 8) | 0; e.pt = 0;
    if (e.y > target + 2 || e.y < target - 2) e.y += (target - e.y) * 0.08;   // climbs back to altitude after a strike / a fall
    npFace(e, dx);
    e.sw = (e.sw || 0) + 0.025;
    const want = p.x + Math.sin(e.sw + e.x * 0.01) * o.orbit;
    const d = want - e.x;
    e.x = npClamp(e.x + Math.max(-1, Math.min(1, d / 20)) * e.sp * cm);
    e.y += Math.sin(e.bt / 11) * 0.25;
    if (e.cd <= 0 && Math.abs(dx) < o.range && e.y <= target + 6) npStart(e, o.dive(e));
  }
}
NPAI.fallen = (e, dx, ad, cm) => {
  if (npRun(e)) return;
  let hitDone = 0;
  npFlyAI(e, dx, ad, cm, { orbit: 90, range: 170, dive: () => ({
    wu: 26, wps: "wu", ak: 24, aps: "dive", rec: 26, rps: "fly", cd: 70, face: 0,
    tick(e, t) { if (t < 20) { e.f = Math.sign(p.x - e.x) || e.f; e.y += (G - 70 - e.y) * 0.1; } },
    hit(e) { SFX.roar(); hitDone = 0; e.dvx = (p.x - e.x) / 16; },
    during(e, k) {   // the dive: sweeps down along a line to Dante and cuts as it passes
      if (k < 16) { e.x = npClamp(e.x + (e.dvx || 0)); e.y += ((G - 6) - e.y) * 0.22; }
      if (!hitDone && k >= 4 && Math.abs(p.x - e.x) < 34 && Math.abs(p.y - e.y) < 40) { hitDone = 1; npHit(e, 36, 1.15); }
    },
    end(e) { e.dvx = 0; } }) });
};
NPAI.lesser = (e, dx, ad, cm) => {
  if (npRun(e)) return;
  let hitDone = 0;
  npFlyAI(e, dx, ad, cm, { orbit: 70, range: 150, dive: () => ({
    wu: 18, wps: "wu", ak: 18, aps: "dive", rec: 22, rps: "fly", cd: 55, face: 0,
    tick(e, t) { if (t < 14) { e.f = Math.sign(p.x - e.x) || e.f; } },
    hit(e) { hitDone = 0; e.dvx = (p.x - e.x) / 12; SFX.cast("blood"); },
    during(e, k) {
      if (k < 12) { e.x = npClamp(e.x + (e.dvx || 0)); e.y += ((G - 4) - e.y) * 0.3; }
      if (!hitDone && k >= 3 && Math.abs(p.x - e.x) < 38 && Math.abs(p.y - e.y) < 40) { hitDone = 1; npHit(e, 40, 1.0); }
    },
    end(e) { e.dvx = 0; } }) });
};

// ---------- entry point from stepE ----------
function stepNpc(e, dx, ad) {
  const cm = e.chill > 0 ? 0.6 : 1;
  if (e.alive != null && e.bt - e.alive > 1) npInterrupt(e);   // stunned / staggered in between: the move is lost
  e.alive = e.bt;
  if (e.perch && e.y >= G) e.perch = null;
  if (e.buff > 0) e.buff--;
  if (e.cd > 0 && !e.mk) { /* cooldown already ticks in stepE */ }
  e.ak = Math.max(0, e.ak);
  NPAI[e.t](e, dx, ad, cm);
  if (!NP[e.t].fly && e.t !== "centaur" && !e.perch && !e.lift) e.y = Math.min(e.y, G);
  e.x = Math.max(10, Math.min(LW - 10, e.x));
}

// ---------- drawing ----------
function npFrame(e, ps) {
  const n = NPN[ps] || 4;
  if (ps === "walk") return (e.wf | 0) % 8;
  if (ps === "idle") return ((tm + (e.x | 0)) / 14 | 0) % 4;
  if (ps === "wu" || ps === "atk" || ps === "kick" || ps === "dive" || ps === "bite" || ps === "spit") return Math.min(n - 1, Math.floor((e.pt || 0) * n));
  if (ps === "hurt") return (e.hurtT >> 2) & 1;
  return ((e.bt / 7) | 0) % n;
}
function npcDraw(e) {
  if (e.invis) return;
  if (e.orb) { npOrbDraw(e); return; }
  let ps = e.ps || "idle";
  const hurt = e.hurtT > 0 || e.st > 0 || e.stagger > 0;
  if (hurt && !(p.grab && p.grab.e === e)) ps = "hurt";
  // aura, like every regular foe
  if (!e.nopaura) {
    const aura = NP_AURA[e.t], cy = e.y - e.h * 0.45;
    X.save();
    X.globalAlpha = 0.14 + 0.04 * Math.sin(tm / 7 + e.x); X.fillStyle = aura;
    X.beginPath(); X.ellipse(e.x, cy, e.w * 0.95, e.h * 0.55, 0, 0, 7); X.fill();
    X.restore();
  }
  const s = npSprite(e.t, e.vi, ps, npFrame(e, ps));
  dsNp(s, e.x, e.y - (e.lift || 0), e.f, e.fl > 0 && !SET.flashRed, null, 1);
  if (e.blk > 0) { X.save(); X.globalAlpha = 0.5; X.strokeStyle = "#ffe07a"; X.lineWidth = 1.5; X.beginPath(); X.arc(e.x + e.f * 10, e.y - 24, 11, -1.2, 1.2); X.stroke(); X.restore(); }
  if (e.t === "hound" && ps !== "hurt") for (let i = 0; i < 1; i++) if (tm % 5 === 0) fx.push({ x: e.x - e.f * 6 + (R() - 0.5) * 6, y: e.y - 20 - R() * 4, vx: -e.f * 0.3, vy: -0.8, l: 14, c: R() < 0.5 ? "#ff7a1c" : "#ffd04a" });
  if (e.t === "gorgon" && p.grab && p.grab.e === e && p.grab.npc === "coil") {   // the tail wound around Dante
    X.save(); X.strokeStyle = "#35622e"; X.lineWidth = 4;
    for (let i = 0; i < 3; i++) { X.beginPath(); X.ellipse(p.x, p.y - 6 - i * 9, 11, 3.2, 0, 0.1, Math.PI - 0.1); X.stroke(); }
    X.strokeStyle = "#8ac05a"; X.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) { X.beginPath(); X.ellipse(p.x, p.y - 6 - i * 9, 11, 3.2, 0, 0.3, Math.PI - 0.3); X.stroke(); }
    X.restore();
  }
  if (e.mk && e.mt < e.mk.wu && e.t !== "succubus") { X.fillStyle = (tm & 2) ? "#ffd86a" : "#ff4040"; X.fillRect(e.x - 1, e.y - e.h - 14 - (e.lift || 0), 2, 5); X.fillRect(e.x - 1, e.y - e.h - 7 - (e.lift || 0), 2, 2); }
  if (e.mk && e.mt < e.mk.wu && e.t === "succubus") { X.fillStyle = "#ff7ab8"; X.fillRect(e.x - 1, e.y - e.h - 12, 2, 5); X.fillRect(e.x - 1, e.y - e.h - 5, 2, 2); }
}
function npOrbDraw(e) {
  const y = e.y - 8 + Math.sin(tm / 9) * 2, r = 7 + Math.sin(tm / 6) * 0.8;
  X.save();
  X.globalAlpha = 0.28; X.fillStyle = "#58b8ff"; X.beginPath(); X.arc(e.x, y, r + 7, 0, 7); X.fill();
  X.globalAlpha = 0.5; X.beginPath(); X.arc(e.x, y, r + 3, 0, 7); X.fill();
  X.globalAlpha = 1; X.fillStyle = e.fl > 0 ? "#ffffff" : "#46aeff"; X.beginPath(); X.arc(e.x, y, r, 0, 7); X.fill();
  X.fillStyle = "#d8f4ff"; X.beginPath(); X.arc(e.x - 2.2, y - 2.4, r * 0.4, 0, 7); X.fill();
  X.strokeStyle = "rgba(160,220,255,0.6)"; X.lineWidth = 1; X.beginPath(); X.ellipse(e.x, y, r + 5, 3, tm / 20, 0, 7); X.stroke();
  X.restore();
}
function npProjDraw(o) {
  const a = Math.atan2(o.vy, o.vx);
  X.save(); X.translate(o.x, o.y);
  if (o.npk === "arrow") {
    X.rotate(a); X.fillStyle = "#6a4a28"; X.fillRect(-8, -0.5, 14, 1); X.fillStyle = "#f4d878"; X.beginPath(); X.moveTo(8, 0); X.lineTo(4, -2.2); X.lineTo(4, 2.2); X.fill();
    X.fillStyle = "#c33"; X.fillRect(-9, -1.6, 3, 1); X.fillRect(-9, 0.6, 3, 1);
  } else if (o.npk === "fire") {
    X.fillStyle = "rgba(255,90,30,0.3)"; X.beginPath(); X.arc(0, 0, 11, 0, 7); X.fill();
    X.fillStyle = "#e8281c"; X.beginPath(); X.arc(0, 0, 7, 0, 7); X.fill(); X.fillStyle = "#ffb040"; X.beginPath(); X.arc(-1.5, -1.5, 3.6, 0, 7); X.fill();
    if (tm % 3 === 0) fx.push({ x: o.x, y: o.y, vx: -o.vx * 0.1, vy: -0.3, l: 12, c: "#ff7a1c" });
  } else if (o.npk === "venom") {
    X.fillStyle = "rgba(160,230,60,0.3)"; X.beginPath(); X.arc(0, 0, 9, 0, 7); X.fill();
    X.fillStyle = "#6ab42a"; X.beginPath(); X.arc(0, 0, 5.5, 0, 7); X.fill(); X.fillStyle = "#d6f06a"; X.beginPath(); X.arc(-1.4, -1.4, 2.2, 0, 7); X.fill();
    if (tm % 3 === 0) fx.push({ x: o.x, y: o.y, vx: 0, vy: 0.3, l: 14, c: "#9ad65a" });
  } else {
    X.fillStyle = "rgba(90,190,255,0.3)"; X.beginPath(); X.arc(0, 0, 10, 0, 7); X.fill();
    X.fillStyle = "#46aeff"; X.beginPath(); X.arc(0, 0, 5.5, 0, 7); X.fill(); X.fillStyle = "#e0f6ff"; X.beginPath(); X.arc(-1.5, -1.5, 2.2, 0, 7); X.fill();
    if (tm % 3 === 0) fx.push({ x: o.x, y: o.y, vx: 0, vy: 0, l: 12, c: "#7ad4ff" });
  }
  X.restore();
}
