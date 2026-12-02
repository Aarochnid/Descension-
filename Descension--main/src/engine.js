// Core simulation, combat, enemy/boss AI, saves, meta-progression, boons, and gamepad polling
const K = {}, P = {}, prevK = {};
let deadT = 0;
let K_REBIND = null;

function tk(c, d) {
  if (d && !K[c]) P[c] = 1;
  K[c] = d;
}

const key = (...a) => a.some(c => K[c]);
const pr = (...a) => a.some(c => P[c]);

function actCodes(act) {
  const k = SET.keys[act] || DEF_KEYS[act];
  const extra = {
    left: ["ArrowLeft"],
    right: ["ArrowRight"],
    jump: ["ArrowUp"],
    up: ["ArrowUp"],
    down: ["ArrowDown"],
    roll: ["ShiftLeft"],
    atk: ["KeyZ"],
    parry: ["KeyC"],
    use: ["KeyF"],
    pause: ["KeyP"]
  }[act] || [];
  return k ? [k, ...extra] : extra;
}
const keyAct = act => key(...actCodes(act));
const prAct = act => pr(...actCodes(act));

// Safe storage helpers
function sGet(k, def = null) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } }
function sSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

const DEFAULT_SET = {
  sk: 1, skInt: 1.0, hn: 1, dmg: 1, tc: 1, tcScale: 1.0, tcAlpha: 0.85, tcLeft: 0,
  autoPause: 1, volM: 0.8, volS: 0.85, volB: 0.55, mute: 0, haptics: 1,
  flashRed: 0, hcProj: 0, keys: { ...DEF_KEYS }
};
const SET = { ...DEFAULT_SET, keys: { ...DEF_KEYS } };
try {
  const raw = JSON.parse(sGet("infs", "{}"));
  Object.assign(SET, raw);
  SET.keys = { ...DEF_KEYS, ...(raw.keys || {}) };
} catch (e) {}

// Global account-level meta-progression, achievements, and discovery
const META = { souls: 0, vit: 0, fleet: 0, avarice: 0, temper: 0, vigil: 0 };
try { Object.assign(META, JSON.parse(sGet("inf_meta", "{}"))); } catch (e) {}

const ACH = {};
try { Object.assign(ACH, JSON.parse(sGet("inf_ach", "{}"))); } catch (e) {}

const DISC = { enemies: {}, bosses: {} };
try {
  const d = JSON.parse(sGet("inf_disc", "{}"));
  DISC.enemies = d.enemies || {};
  DISC.bosses = d.bosses || {};
} catch (e) {}

const STATS = { kills: 0, deaths: 0, parries: 0, fusions: 0, bosses: 0, playSec: 0, byEnemy: {}, byBoss: {} };
try {
  const st0 = JSON.parse(sGet("inf_stats", "{}"));
  Object.assign(STATS, st0);
  STATS.byEnemy = st0.byEnemy || {};
  STATS.byBoss = st0.byBoss || {};
} catch (e) {}

let slotIdx = +sGet("inf_slot", 0) || 0;
const slotKey = base => slotIdx === 0 ? base : `${base}_s${slotIdx}`;

let qm = 0, sw = 0, vg = null, vgn = 0, st = "title", lv = 1, ci = 0, n = 1, boss = 0, LW = 480, cam = 0;
let en = [], dr = [], pj = [], fx = [], props = [], portals = [], decals = [], hazards = [];
let ban = 0, msg = "", mt = 0, sh = 0, gate = 0, tm = 0, near = 0, sv = 1, cl = 1;
let va = 0, adUnlock = 0, vp = [];
let hitstop = 0, trans = 0, transNext = null, streak = 0, streakT = 0, hitless = 1;
let diff = "normal";
let ngp = 0, mode = "descent", bossRushIdx = 0;
let boons = [], fragments = [];
let toastQueue = [], toastT = 0, toastCur = null;
let paused = 0, tb = 0, bestSel = 0, modalMode = null, boonChoices = [], pendingNextLv = 0;
let windForce = 0, windTimer = 0;
let lastBossDefeated = -1, winTimer = 0;

const makeVisitPlan = () => {
  const count = 2 + (META.vigil > 0 ? 1 : 0);
  return Array.from({ length: 9 }, () => [2, 3, 4, 6, 7, 8, 9].sort(() => R() - 0.5).slice(0, count).sort((a, b) => a - b));
};

const p = {
  x: 40, y: G, vx: 0, vy: 0, f: 1, hp: 100, mhp: 100,
  cd: 0, atk: 0, atkDir: "fwd", combo: 0, comboT: 0, plunge: 0,
  roll: 0, inv: 0, hs: 0, gd: 0, gold: 0, chill: 0,
  parry: 0, guard: 0, coyote: 0, jbuf: 0, djUsed: 0, adUsed: 0,
  rn: 0, dc: 0, ld: 0, w: FIST, s: null
};

function haptic(ms) {
  if (!SET.haptics || typeof navigator === "undefined" || !navigator.vibrate) return;
  try { navigator.vibrate(ms); } catch (e) {}
}

function say(t) { msg = t; mt = 135; }

function unlockAch(id) {
  if (ACH[id]) return;
  const def = ACH_DEFS.find(a => a.id === id);
  if (!def) return;
  ACH[id] = Date.now();
  sSet("inf_ach", JSON.stringify(ACH));
  toastQueue.push(def);
  SFX.ach();
}

function saveMeta() {
  sSet("inf_meta", JSON.stringify(META));
  sSet("inf_stats", JSON.stringify(STATS));
  sSet("inf_disc", JSON.stringify(DISC));
}

function loadSlotData(idx) {
  slotIdx = Math.max(0, Math.min(2, idx | 0));
  sSet("inf_slot", String(slotIdx));
  sv = +sGet(slotKey("inf"), 1) || 1;
  cl = +sGet(slotKey("infl"), 1) || 1;
  va = +sGet(slotKey("infv"), 0) || 0;
  adUnlock = +sGet(slotKey("inf_ad"), 0) || (sv > 20 ? 1 : 0);
  p.gd = +sGet(slotKey("infg"), 0) || 0;
  ngp = +sGet(slotKey("inf_ngp"), 0) || 0;
  // Saves made before difficulty selection were all Extreme; fresh slots start on Normal.
  const sd = sGet(slotKey("inf_diff"), null);
  diff = DIFFS[sd] ? sd : (sv > 1 || cl > 1 || p.gd > 0 ? "extreme" : "normal");
  try {
    const o = JSON.parse(sGet(slotKey("infw"), "null"));
    p.w = (o && o.w) ? o.w : FIST;
    p.s = (o && o.s) ? o.s : null;
  } catch (e) { p.w = FIST; p.s = null; }
  try { boons = JSON.parse(sGet(slotKey("inf_boons"), "[]")) || []; } catch (e) { boons = []; }
  try { fragments = JSON.parse(sGet(slotKey("inf_frags"), "[]")) || []; } catch (e) { fragments = []; }
  try { vp = JSON.parse(sGet(slotKey("infvp"), "null")) || []; } catch (e) { vp = []; }
  if (!Array.isArray(vp) || vp.length !== 9 || vp.some(a => !Array.isArray(a) || a.length < 2)) {
    vp = makeVisitPlan();
    sSet(slotKey("infvp"), JSON.stringify(vp));
  }
}

function sav() {
  sSet(slotKey("inf"), String(sv));
  sSet(slotKey("infl"), String(cl));
  sSet(slotKey("infg"), String(p.gd));
  sSet(slotKey("infw"), JSON.stringify({ w: p.w === FIST ? null : p.w, s: p.s }));
  sSet(slotKey("infv"), String(va));
  sSet(slotKey("inf_ad"), String(adUnlock));
  sSet(slotKey("infvp"), JSON.stringify(vp));
  sSet(slotKey("inf_diff"), diff);
  sSet(slotKey("inf_ngp"), String(ngp));
  sSet(slotKey("inf_boons"), JSON.stringify(boons));
  sSet(slotKey("inf_frags"), JSON.stringify(fragments));
  saveMeta();
}

function exportSave() {
  sav();
  return JSON.stringify({
    v: 2, slot: slotIdx, sv, cl, gd: p.gd, va, adUnlock, vp, diff, ngp, boons, fragments,
    w: p.w === FIST ? null : p.w, s: p.s, META, ACH, STATS, DISC
  });
}

function importSave(raw) {
  const o = JSON.parse(raw);
  if (!o || typeof o !== "object") throw new Error("Invalid save JSON");
  sv = Math.max(1, Math.min(90, +o.sv || 1));
  cl = Math.max(1, Math.min(90, +o.cl || 1));
  p.gd = Math.max(0, +o.gd || 0);
  va = o.va ? 1 : 0;
  adUnlock = o.adUnlock ? 1 : 0;
  if (Array.isArray(o.vp) && o.vp.length === 9) vp = o.vp;
  ngp = Math.max(0, +o.ngp || 0);
  diff = DIFFS[o.diff] ? o.diff : "extreme";
  boons = Array.isArray(o.boons) ? o.boons : [];
  fragments = Array.isArray(o.fragments) ? o.fragments : [];
  p.w = o.w || FIST;
  p.s = o.s || null;
  if (o.META) Object.assign(META, o.META);
  if (o.ACH) Object.assign(ACH, o.ACH);
  if (o.STATS) Object.assign(STATS, o.STATS);
  if (o.DISC) Object.assign(DISC, o.DISC);
  sav();
}

loadSlotData(slotIdx);

const boonCount = id => boons.filter(b => b === id).length;

function mw(k, forceTwo = false) {
  const b = WT[k] || WT.claw;
  const a = Object.keys(PS).sort(() => R() - 0.5);
  const durMult = 1 + META.temper * 0.2;
  const u = Math.round(b.u * durMult);
  const twoChance = 0.35 + boonCount("tithe") * 0.15;
  return {
    ...b,
    d: Math.round(b.d * (1 + ci * 0.12 + ngp * 0.15)),
    u, mu: u,
    lc: Math.round((0.35 + R() * 0.15) * 20) / 20,
    ps: a.slice(0, (forceTwo || R() < twoChance) ? 2 : 1)
  };
}

function heal(a) {
  const prev = p.hp;
  p.hp = Math.min(p.mhp, p.hp + a);
  const gained = p.hp - prev;
  if (SET.hn && gained > 0.4) {
    fx.push({ x: p.x, y: p.y - 56, vx: (R() - 0.5) * 0.4, vy: -0.9, l: 42, c: "#7de07d", t: "+" + Math.round(gained) });
  }
}

function burst(x, y, k, c) {
  for (let i = 0; i < k; i++) fx.push({ x, y, vx: (R() - 0.5) * 3.2, vy: -R() * 3.2, l: 24 + R() * 16, c });
}

function sp(t, x, forceVar = -1, elite = 0) {
  const T = ET[t], ngm = 1 + ngp * 0.35;
  const difficulty = DIFFS[diff];
  const m = (1 + ci * 0.26) * ngm * difficulty.enemyHp * (elite ? 1.8 : 1);
  const dm = T.dm * (1 + ci * 0.12) * (1 + ngp * 0.25) * (DIFFS[diff]?.dmgIn || 1) * (elite ? 1.25 : 1);
  const vi = forceVar >= 0 ? forceVar : (R() * 4 | 0);
  const poise = T.poise * (1 + ci * 0.15) * (vi === 1 && t === "brute" ? 1.6 : 1) * difficulty.enemyPoise * (elite ? 1.5 : 1);
  const e = {
    t, x, y: G, w: T.w, h: T.h,
    sp: T.sp * (vi === 2 && t === "imp" ? 1.15 : 1) * difficulty.enemySpeed,
    dm, r: vi === 3 && t === "brute" ? T.r + 8 : T.r,
    hp: T.hp * m, mh: T.hp * m, poise, mpoise: poise,
    cd: 28, wu: 0, ak: 0, fl: 0, hurtT: 0, f: -1, bt: 0, chg: 0,
    fy: t === "wraith" ? 14 : 0, vi, elite, buff: 0
  };
  en.push(e);
  DISC.enemies[t] = 1;
  return e;
}

function spawnBoss(bi, x, hp, name, team, skin) {
  const d = BD[bi], e = sp("brute", x, 0, 0);
  const ngm = 1 + ngp * 0.4;
  const difficulty = DIFFS[diff];
  const dm = (18 + ci * 2) * (1 + ngp * 0.25) * (DIFFS[diff]?.dmgIn || 1);
  const scaledHp = Math.round(hp * ngm * difficulty.bossHp);
  Object.assign(e, {
    boss: 1, bi, form: 1, ab: [...d.ab], ai: 0, ct: 85, a: d.a,
    w: Math.round(d.s * 24), h: Math.round(d.s * 44), sp: 0.78 * difficulty.bossSpeed,
    r: Math.round(d.s * 18), dm, c: d.c, hp: scaledHp, mh: scaledHp,
    poise: 90 + ci * 18, mpoise: 90 + ci * 18, stagger: 0,
    bossName: name || BS[ci][n / 5 - 1], bossTeam: team || "", skin: skin || 0
  });
  if (bi === 5) e.form = 2;
  if (bi === 9 && ci === 4 && n === 10) e.form = 2;
  if (bi === 8) argInit(e, 1); else if (bi === 9) argInit(e, 2);
  else if (bi === 7) midInit(e, 1);
  else if (bi === 1) virInit(e);
  DISC.bosses[bi] = 1;
  return e;
}

function buildHazards() {
  hazards = [];
  if (boss) return;
  const ht = CI[ci][3];
  if (ht === "bile" || ht === "ice" || ht === "vents" || ht === "geyser" || ht === "poison") {
    const cnt = 2 + (ci > 4 ? 1 : 0);
    for (let i = 0; i < cnt; i++) {
      const x = 260 + i * ((LW - 420) / cnt) + R() * 80;
      hazards.push({ type: ht, x, w: ht === "ice" ? 75 : 36, t: (R() * 120) | 0 });
    }
  }
  // Breakable props
  props = [];
  const kinds = ci >= 5 ? ["brazier", "urn", "bonepile"] : ["urn", "bonepile", "brazier"];
  const pCount = 2 + (R() < 0.6 ? 1 : 0) + (R() < 0.3 ? 1 : 0);
  for (let i = 0; i < pCount; i++) {
    const kind = (i === pCount - 1 && R() < 0.28) ? "chest" : kinds[(R() * kinds.length) | 0];
    props.push({ kind, x: 220 + i * ((LW - 340) / pCount) + R() * 50, hp: kind === "chest" ? 2 : 1 });
  }
}

function load(i, full, kp) {
  lv = i; ci = ((i - 1) / 10) | 0; n = (i - 1) % 10 + 1; boss = n % 5 === 0 ? 1 : 0;
  LW = boss ? 540 + i * 4 : 1300 + i * 50;
  en = []; dr = []; pj = []; fx = []; portals = []; decals = [];
  gate = 0; cam = 0; hitstop = 0; hitless = 1; streak = 0; streakT = 0;
  windForce = 0; windTimer = 0;
  vg = !boss && va && vp[ci]?.includes(n) ? { x: (LW * 0.42) | 0 } : null;

  p.mhp = 100 + 10 * (((i - 1) / 5) | 0) + META.vit * 15 + boonCount("grace") * 20;
  Object.assign(p, {
    x: 40, y: G, vx: 0, vy: 0, roll: 0, inv: 60, atk: 0, cd: 0, hs: 0,
    rn: 0, dc: 0, ld: 0, gold: 0, chill: 0, combo: 0, comboT: 0,
    plunge: 0, parry: 0, guard: 0, coyote: 0, jbuf: 0, djUsed: 0, adUsed: 0, grab: null
  });

  if (full) {
    p.hp = p.mhp * (i > 1 ? 0.72 : 1);
    if (!kp) {
      if (DIFFS[diff]?.keepStored && p.s) {
        p.w = p.s;
        p.s = null;
      } else {
        p.w = FIST;
        p.s = null;
      }
    }
  } else {
    p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.3);
  }

  if (boss) {
    const bi = ci * 2 + (n > 9 ? 1 : 0), hp = n === 10 ? 330 + ci * 115 : 210 + ci * 72;
    let lead;
    if (ci === 5 && n === 10) {
      const each = Math.round(hp * 0.56);
      lead = spawnBoss(bi, LW - 145, each, "Tisiphone", "furies", 1);
      const a = spawnBoss(bi, LW - 265, each, "Alecto", "furies", 2);
      lead.ab = ["dive", "bolt", "blink"];
      a.ab = ["sting", "breath", "gale"];
    } else {
      lead = spawnBoss(bi, LW - 120, hp);
    }
    if (BQ[bi]) say(BQ[bi][0]);
    if (p.w === FIST && !p.s) {
      // Boss starter grace chest on retry with bare fists
      props = [{ kind: "chest", x: 115, hp: 1, starter: 1 }];
    } else {
      props = [];
    }
    SFX.roar();
  } else {
    const c = Math.min(48, Math.ceil(i * 0.65) + 5);
    const wChoices = Object.keys(WT);
    for (let k = 0; k < c; k++) {
      const r = R();
      const ty = i < 3 || r < 0.48 ? "imp" : r < 0.78 ? "brute" : "wraith";
      const elite = (i >= 4 && k === Math.floor(c * 0.65) && R() < 0.65) ? 1 : 0;
      sp(ty, 300 + k * (LW - 480) / c + R() * 40, -1, elite);
    }
    buildHazards();
    // Occasional starter weapon drop on level 1
    if (i === 1 && p.w === FIST && !p.s) {
      dr.push({ x: 185, w: mw(wChoices[(R() * 3) | 0]) });
    }
  }

  ban = n === 1 ? 260 : 160;
  qm = boss ? 0 : Math.min(26, Math.ceil(i * 0.32) + 3);
  sw = 130;
  st = "play";
  if (typeof showTitle === "function") document.getElementById("title").hidden = true;
}

function startBossRush(startIdx = 0) {
  mode = "bossrush";
  bossRushIdx = startIdx;
  const trialLv = (startIdx >> 1) * 10 + (startIdx & 1 ? 10 : 5);
  p.w = mw(["claw", "scythe", "cleaver", "spear"][startIdx % 4], true);
  p.s = mw("greatsword", true);
  load(trialLv, 1, 1);
  p.hp = p.mhp;
  say(`Boss Rush ${startIdx + 1} / 18`);
}

function triggerTransition(nextFn) {
  trans = 28;
  transNext = nextFn;
}

function brk() {
  burst(p.x + p.f * 10, p.y - 14, 14, "#c9a227");
  say(p.w.n + " shatters!");
  SFX.shatter();
  haptic(45);
  p.w = FIST;
}

function salvageWeapon() {
  if (p.w === FIST) return say("Nothing to salvage in hand");
  const gain = 4 + ci * 2 + (p.w.fu || 0) * 5;
  p.gd += gain;
  burst(p.x, p.y - 24, 12, "#e0b030");
  SFX.coin();
  say(`Salvaged ${p.w.n} (+${gain} coins)`);
  p.w = p.s || FIST;
  p.s = null;
}

function hit(e, d, cr, kbMult = 1, stunBonus = 1) {
  if (e.dead || e.ghost) return;
  if (e.feed > 0) {
    e.feed = 0;
    say("You interrupt Cerberus feeding!");
    unlockAch("cerberus_int");
  }
  const dmgOut = d * (DIFFS[diff]?.dmgOut || 1) * (1 + boonCount("fury") * 0.18) * (e.stagger > 0 ? 1.5 : 1);
  const finalD = Math.max(1, Math.round(dmgOut));
  e.hp -= finalD;
  if (e.mid === 1 && e.hp < e.mh * 0.5) e.hp = Math.floor(e.mh * 0.5); // layer 1 ends exactly at the phase change
  e.fl = cr ? 9 : 5;
  e.hurtT = 8;

  const kb = (p.w.kb || 2.5) * kbMult * (e.boss ? 0.25 : 1);
  e.x = Math.max(10, Math.min(LW - 10, e.x + p.f * kb));

  const poiseDmg = (finalD * 0.8 + (p.w.ps?.includes("stun") ? 14 : 0)) * stunBonus * (1 + boonCount("poise") * 0.4);
  e.poise = (e.poise ?? e.mpoise) - poiseDmg;
  if (e.poise <= 0) {
    e.poise = e.mpoise;
    if (e.boss) {
      e.stagger = 95;
      e.wu = 0; e.chg = 0;
      fx.push({ x: e.x, y: e.y - e.h - 14, vx: 0, vy: -0.7, l: 45, c: "#ffd86a", t: "STAGGERED!" });
    } else {
      e.wu = 0; e.st = Math.max(e.st || 0, 26);
    }
  } else if (!e.boss && e.vi !== 1) {
    e.wu = 0;
  }

  burst(e.x, e.y - e.h / 2, cr ? 8 : 5, cr ? "#ffd86a" : "#a11");
  if (decals.length < 40) decals.push({ x: e.x + (R() - 0.5) * 14, w: 6 + (R() * 8 | 0), c: "#5a0d0d" });
  if (SET.dmg) {
    fx.push({
      x: e.x + (R() - 0.5) * 10, y: e.y - e.h - 6,
      vx: (R() - 0.5) * 0.8, vy: -1.35,
      l: cr ? 42 : 30, c: cr ? "#ffd86a" : "#f2e6d0",
      t: (cr ? "CRIT " : "") + "-" + finalD
    });
  }

  SFX.hit(p.w.k === "cleaver" || p.w.k === "greatsword" || p.combo === 2, cr);
  hitstop = Math.max(hitstop, cr ? 4 : p.combo === 2 ? 3 : 2);
  if (cr) haptic(22);

  if (e.hp <= 0) kill(e, cr);
}

function kill(e) {
  e.dead = 1;
  STATS.kills++;
  STATS.byEnemy[e.t] = (STATS.byEnemy[e.t] || 0) + 1;
  unlockAch("first_blood");

  streak++;
  streakT = 240;
  if (streak >= 5) unlockAch("streak_5");
  if (streak >= 3) {
    const bonus = Math.min(10, streak);
    p.gd += bonus;
    fx.push({ x: e.x, y: e.y - 44, vx: 0, vy: -0.8, l: 45, c: "#ffe07a", t: `${streak}× STREAK +${bonus}c` });
  }

  burst(e.x, e.y - e.h / 2, e.boss ? 28 : 16, "#a11");
  sh = e.boss ? 14 : 3;
  META.souls += e.boss ? 15 + ci * 5 : e.elite ? 4 : 1;

  if (e.boss) {
    STATS.bosses++;
    STATS.byBoss[e.bi] = (STATS.byBoss[e.bi] || 0) + 1;
    if (hitless) unlockAch("hitless_boss");
    if (p.w === FIST) unlockAch("bare_boss");
    if (e.bi === 7) unlockAch("midas_down");
    if (e.bi === 1 && ci === 0 && n === 10) {
      va = 1;
      unlockAch("limbo_clear");
      say("Virgil joins your descent! Double Jump unlocked!");
    }
    if (e.bi === 3 && ci === 1 && n === 10) {
      adUnlock = 1;
      unlockAch("lust_clear");
      say("Minos falls! Air Dash unlocked!");
    }
    if (e.bi === 11) unlockAch("furies_down");
    if (n === 10 && !fragments.includes(ci)) {
      fragments.push(ci);
      if (fragments.length >= 9) unlockAch("fragments_9");
    }
    if (BQ[e.bi]) say(BQ[e.bi][1]);
  }

  const teamSurvives = e.bossTeam && en.some(o => o !== e && o.bossTeam === e.bossTeam && !o.dead);
  if (e.boss && teamSurvives) {
    // Enrage surviving Fury
    const ally = en.find(o => o !== e && o.bossTeam === e.bossTeam && !o.dead);
    if (ally) {
      ally.rg = 1; ally.sp *= 1.25; ally.dm *= 1.15; ally.ct = 30;
      say(`${ally.bossName} enters Fury Unbound!`);
      SFX.phase();
    }
  }

  if (e.boss && !teamSurvives) {
    const relicName = e.bossTeam === "furies" ? BS[ci][n / 5 - 1] : (e.bossName || BS[ci][n / 5 - 1]);
    const bd = BD[e.bi] || {};
    const relicPassives = ["leech", bd.pk === "ice" ? "frost" : bd.pk === "coin" ? "crit" : "burn"];
    dr.push({
      x: e.x,
      w: {
        n: relicName + "’s Relic",
        d: Math.round(25 * (1 + ci * 0.12 + ngp * 0.15)),
        k: "relic",
        rk: bd.rk || "relic",
        r: 50, cd: 22, u: 18 + META.temper * 2, mu: 18 + META.temper * 2,
        kb: 6.0, c: bd.a || "#e0b030", lc: 0.4,
        ps: relicPassives
      }
    });
  } else if (!e.boss && (e.elite || R() < 0.6)) {
    const pool = e.t === "brute" ? (R() < 0.35 ? "greatsword" : "cleaver")
               : e.t === "wraith" ? (R() < 0.35 ? "spear" : "scythe")
               : (R() < 0.25 ? "whip" : "claw");
    dr.push({ x: e.x, w: mw(pool, !!e.elite) });
  }

  if (e.boss || e.elite || R() < 0.3) dr.push({ x: e.x + 10, o: 1 });
  const coinMult = (1 + META.avarice * 0.2) * (1 + boonCount("tithe") * 0.4) * (DIFFS[diff]?.coinM || 1);
  const coinCount = e.boss ? 12 : e.elite ? 5 : 1 + (R() < 0.4 ? 1 : 0);
  const coinVal = Math.max(1, Math.round((e.boss ? 3 + ci : 1 + (ci >> 1)) * coinMult));
  for (let k = 0; k < coinCount; k++) dr.push({ x: e.x + (R() - 0.5) * 32, g: coinVal });
  if (p.gd >= 200) unlockAch("rich");
}

function atk() {
  const w = p.w;
  const swift = (w.ps?.includes("swift") ? 0.78 : 1);
  p.cd = Math.max(5, Math.round(w.cd * 0.78 * swift));
  p.atk = 12;
  p.hitDone = 0;
  p.atkDir = keyAct("up") ? "up" : (p.y < G && keyAct("down")) ? "down" : "fwd";
  if (p.atkDir === "down" && p.y < G) {
    p.plunge = 1;
    p.vy = 9.8;
  } else {
    p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0;
    p.comboT = 28;
  }
  SFX.swing(w.k);
}

function hitProps(reach) {
  props = props.filter(pr => {
    const dx = (pr.x - p.x) * p.f;
    if (dx > -10 && dx < reach + 12 && Math.abs(p.y - G) < 38) {
      pr.hp--;
      burst(pr.x, G - 14, 7, "#c9a227");
      SFX.hit(0, 0);
      if (pr.hp <= 0) {
        if (pr.kind === "chest") {
          const pool = Object.keys(WT);
          dr.push({ x: pr.x, w: mw(pool[(R() * pool.length) | 0], true) });
          dr.push({ x: pr.x + 8, g: 5 + ci * 2 });
          say("Chest opened!");
        } else {
          if (R() < 0.35) dr.push({ x: pr.x, o: 1 });
          for (let k = 0; k < 2; k++) dr.push({ x: pr.x + (R() - 0.5) * 14, g: 2 + ci });
        }
        return false;
      }
    }
    return true;
  });
}

function resolveAttack(isPlunge = false) {
  if (!isPlunge && p.hitDone) return;
  if (!isPlunge) p.hitDone = 1;
  const w = p.w, ps = w.ps || [];
  let h = 0;

  const baseD = w === FIST ? (FIST.d + ci * 1.5) : w.d;
  const comboMult = isPlunge ? 1.45 : p.combo === 2 ? 1.35 : p.combo === 1 ? 1.12 : 1.0;
  const reach = isPlunge ? w.r + 24 : p.atkDir === "up" ? w.r + 8 : w.r + (p.combo === 2 ? 10 : 0);

  hitProps(reach);

  for (const e of en) {
    if (e.dead || e.ghost) continue;
    const dx = (e.x - p.x) * p.f;
    const hitHoriz = isPlunge ? Math.abs(e.x - p.x) < reach + e.w / 2 : (dx > -6 && dx < reach + e.w / 2);
    const hitVert = p.atkDir === "up"
      ? (e.y - e.h < p.y + 8 && e.y > p.y - 90)
      : Math.abs(e.y - p.y) < 40;

    if (hitHoriz && hitVert) {
      const cr = ps.includes("crit") && R() < 0.22;
      const pierceBoss = (e.boss && ps.includes("pierce")) ? 1.25 : 1;
      const dmg = baseD * comboMult * (cr ? 2 : 1) * (e.boss ? 1 : 1.25) * pierceBoss;
      hit(e, dmg, cr, p.combo === 2 ? 1.5 : 1, ps.includes("pierce") ? 2 : 1);
      h++;

      if (!e.dead && ps.includes("echo") && R() < 0.30) {
        hit(e, dmg * 0.5, false, 0.5, 0.5);
        fx.push({ x: e.x, y: e.y - e.h / 2, vx: 0, vy: -0.6, l: 18, c: "#b9e8ff", t: "ECHO" });
      }
      if (ps.includes("burn")) e.bn = 180;
      if (ps.includes("frost")) e.chill = 120;
      if (ps.includes("stun") && !e.boss) { e.st = 48; e.wu = 0; }

      const leechChance = 0.22 + (ps.includes("leech") ? w.lc : 0) + boonCount("vamp") * 0.15;
      if (R() < Math.min(0.92, leechChance)) {
        const extra = leechChance > 0.92 ? 0.02 : 0;
        heal(p.mhp * (0.045 + extra));
      }
      if (e.dead && ps.includes("reap")) heal(p.mhp * 0.10);
    }
  }

  if (h && w !== FIST && !(ps.includes("sturdy") && R() < 0.5)) {
    w.u--;
    if (w.u === 2 || w.u === 1) say(`${w.n} is about to shatter!`);
    if (w.u <= 0) brk();
  }
}

// o (optional): { np: ignore the parry window, kb: knockback scale, inv: i-frames granted after the hit }
function hurt(d, s, o) {
  if (p.inv > 0 || p.hp <= 0) return;

  // Timed parry check!
  if (p.parry > 0 && !(o && o.np)) {
    STATS.parries++;
    unlockAch("parry_1");
    if (STATS.parries >= 10) unlockAch("parry_10");
    p.inv = 26;
    p.dc = Math.max(0, p.dc - 15);
    sh = 5; hitstop = 4;
    burst(p.x + p.f * 12, p.y - 26, 14, "#ffe07a");
    fx.push({ x: p.x, y: p.y - 54, vx: 0, vy: -0.9, l: 36, c: "#ffe07a", t: "PARRY!" });
    SFX.parry();
    haptic(25);
    // Stagger nearby melee attackers
    for (const e of en) {
      if (Math.abs(e.x - p.x) < 65) {
        if (e.boss) {
          e.poise -= 45;
          if (e.poise <= 0) { e.stagger = 95; e.poise = e.mpoise; e.wu = 0; e.chg = 0; }
        } else {
          e.st = 60; e.wu = 0;
        }
      }
    }
    return;
  }

  let dmg = d * (1 - boonCount("iron") * 0.18);
  if (p.guard > 0) {
    dmg *= 0.3;
    p.vx = s * 1.5;
    SFX.parry();
    burst(p.x + p.f * 10, p.y - 22, 6, "#aaa");
  } else {
    hitless = 0;
    streak = 0;
    const kb = o && o.kb != null ? o.kb : 1;
    p.vx = s * 3.2 * kb; p.vy = -3.2 * (kb < 1 ? 0.4 : 1); p.hs = 8; p.atk = 0; p.hitDone = 1;
    sh = 7;
    SFX.hurt();
    haptic(35);
    burst(p.x, p.y - 14, 9, "#c22");
  }

  p.inv = o && o.inv != null ? o.inv : 45;
  p.hp -= Math.max(1, Math.round(dmg));
  if (p.hp <= 0) {
    p.hp = 0;
    STATS.deaths++;
    saveMeta();
    deadT = 0;
    st = "dead";
  }
}

// Gamepad polling
const gpPrev = {};
function pollGamepad() {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return;
  const gps = navigator.getGamepads();
  const gp = gps && Array.from(gps).find(g => g && g.connected);
  if (!gp) return;

  const map = [
    [gp.axes[0] < -0.35 || gp.buttons[14]?.pressed, SET.keys.left],
    [gp.axes[0] > 0.35 || gp.buttons[15]?.pressed, SET.keys.right],
    [gp.axes[1] < -0.5 || gp.buttons[12]?.pressed, SET.keys.up],
    [gp.axes[1] > 0.5 || gp.buttons[13]?.pressed, SET.keys.down],
    [gp.buttons[0]?.pressed, SET.keys.jump],
    [gp.buttons[2]?.pressed || gp.buttons[5]?.pressed, SET.keys.atk],
    [gp.buttons[1]?.pressed || gp.buttons[7]?.value > 0.4, SET.keys.roll],
    [gp.buttons[4]?.pressed || gp.buttons[6]?.value > 0.4, SET.keys.parry],
    [gp.buttons[3]?.pressed, SET.keys.use],
    [gp.buttons[8]?.pressed, SET.keys.swap],
    [gp.buttons[9]?.pressed, SET.keys.pause]
  ];
  for (const [down, code] of map) {
    const was = !!gpPrev[code];
    if (down !== was) {
      if (code === SET.keys.pause && down) { if (typeof menu === "function") menu(!paused); }
      else tk(code, down ? 1 : 0);
      gpPrev[code] = !!down;
    }
  }
}

function stepP() {
  const l = keyAct("left"), r = keyAct("right"), on = p.y >= G;
  const pace = (p.gold > 0 ? 0.58 : 1) * (p.chill > 0 ? 0.65 : 1) * (1 + boonCount("fleet") * 0.15);
  if (p.gold > 0) p.gold--;
  if (p.chill > 0) p.chill--;
  if (p.cd > 0) p.cd--;
  if (p.dc > 0) p.dc--;
  if (p.ld > 0) p.ld--;
  if (p.inv > 0) p.inv--;
  if (p.parry > 0) p.parry--;
  if (p.comboT > 0) p.comboT--;
  if (on) { p.coyote = 7; p.djUsed = 0; p.adUsed = 0; }
  else if (p.coyote > 0) p.coyote--;
  if (p.jbuf > 0) p.jbuf--;
  if (p.grab && stepGrab()) return;

  if (prAct("jump")) p.jbuf = 7;

  if (p.atk > 0) {
    p.atk--;
    if (p.atk === 5 && !p.plunge) resolveAttack(false);
  }

  // Variable jump cut on key release
  const jumpHeld = keyAct("jump") || keyAct("up");
  if (!jumpHeld && p.vy < -3.2 && !p.plunge) p.vy *= 0.62;

  const canRoll = p.dc <= 0 && (on || (adUnlock && !p.adUsed));
  if (prAct("roll") && canRoll && p.hs <= 0) {
    p.atk = 0; p.plunge = 0;
    p.roll = 14;
    p.inv = 16;
    p.dc = Math.max(18, 40 - META.fleet * 4 - boonCount("fleet") * 6);
    if (!on) { p.adUsed = 1; p.vy = 0; }
    SFX.roll();
    if (boonCount("flame") > 0) {
      for (const e of en) if (Math.abs(e.x - p.x) < 55) e.bn = 150;
      burst(p.x, p.y - 16, 10, "#ff6830");
    }
  }

  p.guard = keyAct("parry") && p.roll <= 0 && p.atk <= 0 && p.hs <= 0 ? 1 : 0;
  if (prAct("parry") && p.roll <= 0 && p.hs <= 0) {
    p.atk = 0;
    p.parry = 10 + META.fleet;
  }

  if (p.hs > 0) {
    p.hs--; p.vx *= 0.9;
  } else if (p.roll > 0) {
    p.roll--;
    p.vx = p.f * 5.2 * (1 + boonCount("fleet") * 0.12);
    if (p.y < G && adUnlock) p.vy = 0;
  } else if (p.plunge) {
    p.vx *= 0.7;
  } else {
    const spdMult = p.guard ? 0.45 : 1;
    if (l || r) {
      p.rn = (p.rn || 0) + 1;
      p.f = l ? -1 : 1;
      p.vx = p.f * (p.rn > 25 ? 2.85 : 1.75) * pace * spdMult + windForce;
      if (on && p.rn % 14 === 1) {
        SFX.step();
        fx.push({ x: p.x - p.f * 4, y: G - 2, vx: -p.f * 0.4, vy: -0.3, l: 12, c: "#6b5a55" });
      }
    } else {
      p.rn = 0;
      const inIce = hazards.some(h => h.type === "ice" && Math.abs(p.x - h.x) < h.w);
      p.vx = p.vx * (inIce ? 0.94 : 0.6) + windForce;
    }

    if (p.jbuf > 0 && p.coyote > 0) {
      p.vy = -8.7; p.coyote = 0; p.jbuf = 0;
      SFX.jump();
      burst(p.x, G - 2, 4, "#9a8a7a");
    } else if (prAct("jump") && !on && va && !p.djUsed) {
      p.vy = -7.8; p.djUsed = 1;
      SFX.jump();
      burst(p.x, p.y - 4, 7, "#c9a227");
    }

    if (prAct("atk") && p.cd <= 0) atk();
    if (prAct("swap")) {
      const a = p.w === FIST ? null : p.w;
      p.w = p.s || FIST; p.s = a;
      SFX.ui();
      say(p.w.n + " in hand");
    }
    if (prAct("salvage")) salvageWeapon();
  }

  p.vy += 0.5;
  p.y += p.vy;
  if (p.y >= G) {
    if (p.plunge) {
      p.plunge = 0;
      sh = 7;
      SFX.land();
      burst(p.x, G - 4, 14, "#e0b030");
      resolveAttack(true);
    } else if (p.vy > 3) {
      p.ld = 6;
      SFX.land();
    }
    p.y = G; p.vy = 0;
  }
  p.x = Math.max(8, Math.min(LW - 8, p.x + p.vx));

  near = 0;
  const add = [];
  const mag = 62 + META.avarice * 14;
  dr = dr.filter(d => {
    if (d.g) {
      const dd = p.x - d.x;
      if (Math.abs(dd) < 14) { p.gd += d.g; SFX.coin(); if (p.gd >= 200) unlockAch("rich"); return 0; }
      if (Math.abs(dd) < mag) d.x += Math.sign(dd) * 3.5;
      return 1;
    }
    if (Math.abs(d.x - p.x) > 16) return 1;
    if (d.o) { heal(25); SFX.heal(); return 0; }
    if (p.w === FIST) { p.w = d.w; SFX.ui(); say("Wielding " + d.w.n); return 0; }
    if (!p.s) { p.s = d.w; SFX.ui(); say(d.w.n + " stored"); return 0; }
    near = d;
    if (prAct("use")) { add.push({ x: d.x, w: p.w }); p.w = d.w; SFX.ui(); return 0; }
    return 1;
  });
  dr.push(...add);

  vgn = !near && vg && Math.abs(p.x - vg.x) < 58;
  if (vgn && prAct("use")) openVirgilModal();
}

function stepE(e) {
  if (e.fl > 0) e.fl--;
  if (e.hurtT > 0) e.hurtT--;
  if (e.ak > 0) e.ak--;
  if (e.cd > 0) e.cd--;
  if (e.stagger > 0) e.stagger--;
  if (e.chill > 0) e.chill--;
  e.bt++;

  const dx = p.x - e.x, ad = Math.abs(dx), dy = Math.abs(p.y - e.y);
  e.m = e.hurtT > 0 ? "hurt" : e.ak > 0 ? "atk" : e.wu > 0 ? "wu" : ad > e.r + e.w / 2 - 4 ? "walk" : "idle";

  if (e.bn > 0) {
    e.bn--;
    if (e.bt % 10 === 0) fx.push({ x: e.x + (R() - 0.5) * 10, y: e.y - R() * e.h, vx: 0, vy: -0.7, l: 14, c: "#ff7828" });
    if (e.bn % 30 === 0) {
      e.hp -= 2 + ci; e.fl = 3;
      if (e.hp <= 0) { kill(e); return; }
    }
  }
  if (e.st > 0) { e.st--; e.m = "hurt"; return; }
  if (e.stagger > 0) {
    e.m = "hurt";
    if (e.arg && e.mv) { e.mv = 0; e.cmb = 0; e.cn = 0; e.wu = 0; e.hid = 0; e.rec = 24; }
    if (e.mid && e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 24; }
    if (e.vir && e.mv) {
      if (e.mv === "heal") say("Virgil’s mending is broken!");
      e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; e.ghost = 0; e.al = 1;
    }
    if (e.mid && p.grab && p.grab.e === e) p.grab = null;
    if (e.arg && (e.vy || e.y < G)) { // a staggered Argenti still falls if he was airborne
      e.vy += 0.5; e.y += e.vy; e.x = argClamp(e.x + (e.vx || 0) * 0.5);
      if (e.y >= G) { e.y = G; e.vy = 0; e.vx = 0; }
    }
    return;
  }
  if (!e.boss && !e.hot) { if (ad > 270) { e.m = "idle"; return; } e.hot = 1; }

  const chillMult = e.chill > 0 ? 0.6 : 1;

  if (e.boss) {
    if (e.gl > 0) { e.gl--; if (!p.roll) p.x += Math.sign(e.x - p.x) * 1.1; if (e.gl % 6 === 0) burst(p.x, p.y - 20, 2, e.a); }
    if (e.bi === 5 && e.feed > 0) {
      e.feed--; e.m = "wu";
      if (e.feed % 8 === 0) burst(e.x + (R() - 0.5) * 18, G - 5, 4, "#a83a48");
      if (e.feed === 0) {
        const healAmt = Math.round(e.mh * 0.16);
        e.hp = Math.min(e.mh, e.hp + healAmt);
        say("Cerberus devours the flesh and regenerates!");
        burst(e.x, G - 8, 20, "#a83a48");
      }
    } else if (e.bi === 5 && (e.feasts || 0) < 2 && e.hp < e.mh * 0.82 && e.bt % 300 === 0) {
      e.feed = 52; e.feasts = (e.feasts || 0) + 1;
      say("Cerberus is feeding — strike to interrupt!");
      SFX.telegraph();
    }

    if (e.bi === 7 && e.mid === 1 && e.form === 1 && e.hp <= e.mh * 0.5) {
      e.form = 2; e.ai = 0;
      e.a = "#ffe07a"; e.c = "#8d6624"; e.dm = Math.round(e.dm * 1.18);
      midInit(e, 2); e.rec = 40;
      sh = 12; hitstop = 6; SFX.phase();
      burst(e.x, e.y - 30, 30, "#e0b030");
      say("Midas sheds his flesh — six golden arms unfurl!");
    }

    if (e.bi === 13 && ci === 6 && n === 10 && e.form === 1 && e.hp <= e.mh * 0.5) {
      e.bi = 9; e.form = 3; e.ab = [...BD[9].ab]; e.ai = 0;
      e.bossName = "Filippo Argenti · Phase III"; e.c = "#541018"; e.a = "#ff5265";
      e.dm = Math.round(e.dm * 1.2); e.chg = 0; e.y = G; e.vy = 0;
      argInit(e, 3);
      e.hp = e.mh; e.poise = e.mpoise; e.stagger = 0; e.rg = 0; e.sm = 0; // Argenti takes over at full health
      sh = 14; hitstop = 8; SFX.phase();
      burst(e.x, e.y - 22, 40, "#c22");
      say("Argenti slays the Centaur and takes his place!");
    }

    if (e.bi === 17 && ci === 8 && n === 10 && e.form === 1 && e.hp <= e.mh * 0.5) {
      e.form = 2; e.k = "b"; e.c = "#37080d"; e.a = "#ff3022";
      e.ab = ["breath", "frostnova", "gale", "leap", "slam", "pillars"]; e.ai = 0;
      e.dm = Math.round(e.dm * 1.25); e.sp *= 1.25;
      sh = 16; hitstop = 8; SFX.phase();
      burst(e.x, e.y - 30, 45, "#ff3022");
      say("Lucifer sheds his angelic form!");
    }

    if (!e.rg && e.hp < e.mh * 0.4) { e.rg = 1; e.sp *= 1.35; sh = 10; SFX.phase(); burst(e.x, e.y - 30, 18, e.a); }
    if (!e.sm && e.hp < e.mh / 2) { e.sm = 1; if (e.ab.includes("summon")) AB.summon(e); }
    if (e.feed > 0) return;
    if (e.arg) { stepArg(e, dx, ad); return; }
    if (e.mid) { stepMid(e, dx, ad); return; }
    if (e.vir) { stepVir(e, dx, ad); return; }

    if (e.vy || e.y < G) {
      e.vy += 0.5; e.y += e.vy;
      e.x = Math.max(20, Math.min(LW - 20, e.x + e.f * (e.lv || 3)));
      if (e.y >= G) { e.y = G; e.vy = 0; AB.slam(e); }
      return;
    }

    if (e.chg <= 0 && e.wu <= 0 && --e.ct <= 0) {
      e.ct = e.rg ? 78 : 118;
      e.f = Math.sign(dx) || 1;
      const abName = e.ab[e.ai++ % e.ab.length];
      if (AB[abName]) AB[abName](e);
    }
  } else {
    // Variant-specific non-boss AI twists
    if (e.t === "imp" && e.vi === 2 && e.y >= G && ad > 65 && ad < 130 && e.cd <= 0 && R() < 0.04) {
      e.vy = -5.8; e.vx = e.f * 3.2; e.cd = 55;
    }
    if (e.vy || e.y < G) {
      e.vy += 0.45; e.y += e.vy; e.x += (e.vx || 0);
      if (e.y >= G) { e.y = G; e.vy = 0; e.vx = 0; }
    }
    if ((e.t === "imp" && e.vi === 3) || (e.t === "wraith" && e.vi === 1)) {
      if (ad > 60 && ad < 220 && e.cd <= 0) {
        e.cd = 95; e.wu = 14; e.shoot = e.t === "wraith" ? "ice" : "flame";
      }
    }
    if (e.t === "wraith" && e.vi === 2 && ad > 100 && e.cd <= 0 && R() < 0.015) {
      burst(e.x, e.y - 24, 8, "#a78ab4");
      e.x = Math.max(20, Math.min(LW - 20, p.x - p.f * 45));
      e.cd = 80;
    }
    if (e.t === "wraith" && e.vi === 3 && e.bt % 90 === 0) {
      for (const o of en) if (o !== e && Math.abs(o.x - e.x) < 90) o.buff = 60;
    }
  }

  if (e.chg > 0) {
    e.x += e.f * (n > 9 ? 4.4 : 3.5) * chillMult;
    e.chg--;
    if (e.bt % 4 === 0) burst(e.x, e.y - 18, 2, e.a || "#c22");
    if (ad < e.w / 2 + 8 && dy < 26) hurt(e.dm, e.f);
    if (e.x < 12 || e.x > LW - 12) e.chg = 0;
    return;
  }

  if (e.wu > 0) {
    if (e.wu === 12) SFX.telegraph();
    if (--e.wu === 0) {
      e.cd = Math.round((e.boss ? 36 : e.elite ? 36 : 42) * DIFFS[diff].attackCooldown);
      e.ak = 10;
      if (e.shoot) {
        pj.push({ x: e.x, y: e.y - 24, vx: (Math.sign(dx) || 1) * 2.8, vy: 0, dm: e.dm * 0.85, l: 150, rw: 7, pk: e.shoot, chill: e.shoot === "ice" });
        SFX.cast(e.shoot);
        e.shoot = null;
        return;
      }
      if (e.wd) burst(e.x + e.f * e.r * e.wd * 0.7, e.y - 24, 8, "#ddd");
      if (ad < e.r * (e.wd || 1) + e.w / 2 && dy < 42) {
        hurt(e.dm * (e.buff > 0 ? 1.2 : 1), Math.sign(dx));
        if (e.gn) e.hp = Math.min(e.mh, e.hp + e.dm * 2);
      }
      e.wd = e.gn = 0;
    }
    return;
  }

  if (e.buff > 0) e.buff--;
  e.f = Math.sign(dx) || 1;
  const keepDist = (e.shoot || (e.t === "wraith" && e.vi === 1)) ? 110 : (e.r + e.w / 2 - 4);
  if (ad > keepDist) e.x += e.f * e.sp * chillMult;
  else if (e.cd <= 0) e.wu = e.boss ? 16 : 18;
  e.x = Math.max(10, Math.min(LW - 10, e.x));
}

// ===== Filippo Argenti: bespoke combo AI =====
// e.arg: 1 = Unnamed Demon (Wrath 5), 2 = Argenti (Wrath 10), 3 = Argenti in Violence.
// Each move is a table of sprite-frame durations (4-5 frames), per-frame motion and strike events.
// Combos chain moves; later moves in a combo have shorter wind-ups, and Argenti rests between combos.
const argClamp = x => Math.max(14, Math.min(LW - 14, x));
const argDm = (e, m) => e.dm * m * (e.arg === 3 ? 0.82 : 1);

function argInit(e, ph) {
  Object.assign(e, { arg: ph, w: 22, h: 42, mv: 0, cmb: 0, cn: 0, rec: ph === 1 ? 50 : 36, hid: 0, am: "idle", af: 0, mhit: 0, apT: 0, lc: -1 });
}

function argFx(e, reach) {
  burst(e.x + e.f * Math.min(reach * 0.75, 44), e.y - 14, 7, e.a);
  sh = Math.max(sh, 4);
  SFX.land();
}

function argHit(e, reach, mult, both) {
  if (e.mhit) return;
  const dx = p.x - e.x;
  if ((dx * e.f > -6 || both) && Math.abs(dx) < reach + e.w / 2 && Math.abs(p.y - e.y) < 42) {
    e.mhit = 1;
    hurt(argDm(e, mult), Math.sign(dx) || e.f);
  }
}

const argWave = (e, y, vx, m, rw) => pj.push({ x: e.x + e.f * 16, y, vx, vy: 0, dm: argDm(e, m), l: 190, rw, pk: "blood" });
const argGround = (e, m) => { for (const s of [-1, 1]) pj.push({ x: e.x, y: G - 4, vx: s * 2.6, vy: 0, dm: argDm(e, m), l: 200, rw: 8, pk: "blood" }); };
const argFan = (e, count) => {
  SFX.cast("blood");
  const oy = G - 30, aim = Math.atan2(p.y - 26 - oy, p.x - e.x), sp0 = (count - 1) / 2;
  for (let k = 0; k < count; k++) {
    const a = aim + (k - sp0) * 0.26;
    pj.push({ x: e.x + e.f * 10, y: oy, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, dm: argDm(e, 0.55), l: 170, rw: 9, pk: "blood" });
  }
};
const argSpike = (x, dl, m, e) => pj.push({ x: argClamp(x), y: G - 30, vx: 0, vy: 0, dm: argDm(e, m), l: dl + 42, rw: 11, dl, col: 1, pk: "blood" });

// p: pose; fr: frame durations; hit: first strike frame (wind-up frames before it show the "!" marker);
// mv: forward px/frame; sq: per-frame [pose, frame] override; cy: cycle N frames; gap: preferred start distance.
const ARG_M = {
  chop:  { p: "chop", fr: [20, 11, 4, 8, 14], hit: 2, gap: 36, mv: [0, 0, 2.6, 0, 0],
           ev: { 2: e => { argFx(e, 44); argHit(e, 44, 1.1); } } },
  slash: { p: "slash", fr: [18, 9, 4, 5, 13], hit: 2, gap: 48, mv: [-0.7, 0, 2.4, 1.8, 0],
           ev: { 2: e => { argFx(e, 56); argHit(e, 56, 0.95); } }, ft: { 3: e => argHit(e, 56, 0.95) } },
  lunge: { p: "thrust", fr: [22, 7, 7, 12], hit: 2, gap: 96, mv: [0, 0, 6.2, 0],
           ev: { 2: e => { SFX.roar(); } }, ft: { 2: e => argHit(e, 34, 1.05) } },
  quake: { p: "chop", fr: [24, 12, 4, 10, 16], hit: 2, gap: 50, mv: [0, 0, 2, 0, 0],
           ev: { 2: e => { argFx(e, 44); argHit(e, 44, 1.0); argGround(e, 0.65); sh = 8; } } },
  backstep: { p: "walk", rev: 1, fr: [4, 4, 4, 4, 4], mv: [-3.4, -3.4, -3, -2.4, -1.6] },
  wave:  { p: "slash", fr: [16, 8, 4, 5, 13], hit: 2, mv: [-0.5, 0, 1.5, 1, 0],
           ev: { 2: e => { argFx(e, 40); SFX.cast("blood"); argWave(e, G - 12, e.f * 3.5, 0.85, 11); if (e.arg > 1) argWave(e, G - 34, e.f * 3.1, 0.6, 9); } } },
  charge: { sq: [["thrust", 0], ["dash", 0], ["slash", 3], ["slash", 4]], cy: { 1: 4 }, fr: [16, 26, 8, 12], hit: 2, lock: 1, gap: 190, mv: [0, 5.6, 1.5, 0],
            ev: { 1: e => SFX.roar(), 2: e => { argFx(e, 52); argHit(e, 52, 1.0); } },
            ft: { 1: e => { if (!e.mhit && Math.abs(p.x - e.x) < 28 && Math.abs(p.y - e.y) < 42) { e.mt = 9999; } } } },
  blink: { sq: [["dash", 1], ["dash", 2], ["cast", 3]], fr: [7, 6, 8], reset: 1,
           ev: { 0: e => { burst(e.x, e.y - 20, 14, e.a); e.hid = 1; },
                 1: e => { e.x = argClamp(p.x - p.f * 50); e.f = Math.sign(p.x - e.x) || 1; e.hid = 0; burst(e.x, e.y - 20, 16, e.a); SFX.telegraph(); } } },
  leapslam: { sq: [["air", 0], ["air", 2], ["chop", 3], ["chop", 4]], fr: [14, 999, 10, 14], hit: 1, air: 1,
              ev: { 1: e => { e.vy = -9.5; e.vx = Math.max(-4.8, Math.min(4.8, (p.x - e.x) / 38)); SFX.roar(); } },
              land: e => { argFx(e, 50); argHit(e, 50, 1.1, 1); argGround(e, 0.7); sh = 9; } },
  crescent: { p: "cast", fr: [16, 10, 8, 14], hit: 2, ev: { 2: e => argFan(e, e.arg === 3 ? 5 : 3) } },
  thornsweep: { p: "slash", fr: [16, 8, 4, 6, 12], hit: 2, gap: 64, mv: [-0.8, 0, 2.6, 2, 0],
                ev: { 2: e => { argFx(e, 76); argHit(e, 76, 1.0); SFX.cast("blood"); argSpike(e.x + e.f * 60, 14, 0.7, e); argSpike(e.x + e.f * 96, 22, 0.7, e); } },
                ft: { 3: e => argHit(e, 76, 1.0) } },
  spin:  { p: "spin", fr: [14, 6, 6, 6, 12], hit: 1, gap: 44, mv: [0, 1.6, 1.6, 1.6, 0],
           ev: { 1: e => { e.mhit = 0; argFx(e, 50); argHit(e, 50, 0.8, 1); },
                 3: e => { e.mhit = 0; argFx(e, 50); argHit(e, 50, 0.8, 1); SFX.cast("blood"); argWave(e, G - 12, e.f * 3.4, 0.6, 9); argWave(e, G - 12, -e.f * 3.4, 0.6, 9); } } },
  thornburst: { p: "cast", fr: [20, 12, 8, 14], hit: 2,
                ev: { 2: e => { SFX.cast("blood"); for (const o of [-62, 0, 62]) argSpike(p.x + o, 44, 0.85, e); } } },
  pull:  { p: "cast", fr: [14, 10, 8, 12], hit: 2, ev: { 1: e => { e.gl = 60; SFX.cast("verse"); } } }
};

const ARG_C = [null,
  [["chop", "slash"], ["lunge", "chop"], ["slash", "backstep", "wave"], ["chop", "chop", "quake"], ["lunge", "slash", "quake"]],
  [["slash", "chop", "wave"], ["blink", "chop", "slash"], ["charge", "chop"], ["leapslam", "crescent"], ["wave", "lunge", "slash"], ["crescent", "blink", "slash", "chop"]],
  [["pull", "lunge", "spin"], ["crescent", "blink", "thornsweep"], ["leapslam", "thornburst"], ["chop", "chop", "spin"], ["thornburst", "charge", "slash"], ["blink", "spin", "thornsweep", "quake"], ["slash", "thornsweep", "backstep", "crescent"]]
];
const ARG_FAR = new Set(["wave", "crescent", "charge", "blink", "leapslam", "pull", "thornburst", "lunge"]);

function argPick(e, ad) {
  let pool = ARG_C[e.arg].map((c, i) => i).filter(i => i !== e.lc);
  if (ad > 150) { const far = pool.filter(i => ARG_FAR.has(ARG_C[e.arg][i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...ARG_C[e.arg][e.lc]];
}

function argBegin(e, name) {
  const M = ARG_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.mhit = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function argEnd(e, M) {
  e.mv = 0; e.wu = 0; e.hid = 0;
  e.cn = M.reset ? 0 : (e.cn || 0) + 1;
  if (!e.cmb.length) {
    e.cn = 0;
    e.rec = Math.round([0, 52, 36, 24][e.arg] * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown);
  }
}

function argMove(e, dx, ch) {
  const M = ARG_M[e.mv], i = e.mi, hit = M.hit || 0, air = M.air === i;
  const dur = air ? 9999 : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.72 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq ? M.sq[i] : [M.p, M.rev ? M.fr.length - 1 - i : i];
  e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = (e.mt / 5 | 0) % M.cy[i];
  if (air) { e.am = "air"; e.af = e.vy < -3 ? 1 : e.vy < 3 ? 2 : 3; }
  e.wu = i < hit ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = argClamp(e.x + e.f * v * ch);
  if (M.ft && M.ft[i]) M.ft[i](e);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) argEnd(e, M);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepArg(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = [0, 1, 0.84, 0.72][e.arg] * (e.rg ? 0.88 : 1);
  if (e.vy || e.y < G) {
    e.vy += 0.5; e.y += e.vy; e.x = argClamp(e.x + (e.vx || 0));
    if (e.y >= G) {
      e.y = G; e.vy = 0; e.vx = 0;
      const M = e.mv && ARG_M[e.mv];
      if (M && M.air === e.mi) { if (M.land) M.land(e); e.mt = 9999; }
    }
  }
  if (e.mv) { argMove(e, dx, ch); return; }

  e.wu = 0; e.f = Math.sign(dx) || 1;
  const walkSp = e.sp * [0, 0.95, 1.2, 1.5][e.arg] * ch;
  if (e.rec > 0) {
    e.rec--;
    if (ad > 70) { e.x = argClamp(e.x + e.f * walkSp * 0.7); e.am = "walk"; e.af = (e.bt / 7 | 0) % 5; }
    else { e.am = "idle"; e.af = (e.bt / 12 | 0) % 4; }
    return;
  }
  if (!e.cmb || !e.cmb.length) { e.cmb = argPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = ARG_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 110) {
    e.x = argClamp(e.x + e.f * walkSp); e.am = "walk"; e.af = (e.bt / 6 | 0) % 5;
    return;
  }
  e.apT = 0; e.cmb.shift();
  argBegin(e, nm);
  argMove(e, dx, ch);
}

// ===== Midas: bespoke combo AI =====
// e.mid: 1 = human form (Greed 10), 2 = monstrous six-armed form (below half health).
// Same table-driven approach as Argenti: sprite frame durations, per-frame strike events, combos with rests between.
const midClamp = x => Math.max(16, Math.min(LW - 16, x));
const midDm = (e, m) => e.dm * m;
const midFx = (e, reach) => { burst(e.x + e.f * Math.min(reach * 0.7, 44), e.y - 12, 8, "#ffe07a"); sh = Math.max(sh, 4); SFX.land(); };

function midInit(e, ph) {
  Object.assign(e, { mid: ph, w: 24, h: ph === 1 ? 60 : 68, mv: 0, cmb: [], cn: 0, rec: ph === 1 ? 50 : 34, am: "idle", af: 0, mhit: 0, apT: 0, lc: -1, chain: 0, whiff: 0 });
}

// A normal one-shot melee hit (parry works the usual way).
function midHit(e, reach, mult, both) {
  if (e.mhit) return;
  const dx = p.x - e.x;
  if ((dx * e.f > -6 || both) && Math.abs(dx) < reach + e.w / 2 && Math.abs(p.y - e.y) < 46) {
    e.mhit = 1;
    hurt(midDm(e, mult), Math.sign(dx) || e.f);
  }
}

// A successful parry on an early punch breaks the whole flurry and leaves Midas reeling.
function midInterrupt(e) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 56;
  e.stagger = Math.max(e.stagger, 42);
  e.poise = e.mpoise;
  say("Parried! Midas's flurry is broken!");
}

// Punch number idx (0-based). Only the first `parryN` punches can be parried; later ones ignore the parry window.
function midPunch(e, idx, parryN, mult) {
  const dx = p.x - e.x;
  burst(e.x + e.f * 30, e.y - 34, 3, "#ffe07a");
  if ((dx * e.f > -8) && Math.abs(dx) < 48 + e.mid * 4 + e.w / 2 && Math.abs(p.y - e.y) < 50) {
    const canParry = idx < parryN, parried = canParry && p.parry > 0 && p.inv <= 0 && p.hp > 0;
    hurt(midDm(e, mult), Math.sign(dx) || e.f, { np: !canParry, kb: 0.35, inv: 3 });
    if (parried) midInterrupt(e);
  }
}

const midChunk = (e, m, vx, vy, y) => pj.push({ x: e.x + e.f * 22, y, vx: e.f * vx, vy, dm: midDm(e, m), l: 190, rw: 11, gold: 1, pk: "goldchunk" });
const midFan = (e, count, m) => {
  SFX.cast("coin");
  const oy = G - 40, aim = Math.atan2(p.y - 26 - oy, p.x - e.x), mid0 = (count - 1) / 2;
  for (let k = 0; k < count; k++) {
    const a = aim + (k - mid0) * 0.2;
    pj.push({ x: e.x + e.f * 20, y: oy, vx: Math.cos(a) * 3.1, vy: Math.sin(a) * 3.1, dm: midDm(e, m), l: 190, rw: 10, gold: 1, pk: "goldchunk" });
  }
};
const midWaves = (e, m, spd) => { for (const s of [-1, 1]) pj.push({ x: e.x, y: G - 4, vx: s * spd, vy: 0, dm: midDm(e, m), l: 200, rw: 8, pk: "goldwave" }); };
const midSpike = (e, x, dl, m) => pj.push({ x: midClamp(x), y: G - 30, vx: 0, vy: 0, dm: midDm(e, m), l: 32, rw: 11, dl, col: 1, pk: "goldspike" });

function midGrab(e) {
  const dx = p.x - e.x;
  if (dx * e.f > -10 && Math.abs(dx) < 58 + e.w / 2 && Math.abs(p.y - e.y) < 40 && p.inv <= 0 && p.hp > 0 && !p.grab) {
    p.grab = { e, t: 0, prog: 0, max: 190, gain: 14 * (DIFFS[diff].grabEase || 1), decay: 0.55, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    SFX.hurt(); SFX.roar(); sh = 8; hitstop = 5;
    burst(p.x, p.y - 20, 12, "#ffe07a");
    say("Seized! Mash " + (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, "") + " to break free!");
  } else { e.mi = 3; e.mt = 0; e.whiff = 1; }
}

// Called every frame from stepP while Dante is held. Returns 1 while he stays held (input is consumed by the escape mini-game).
function stepGrab() {
  const g = p.grab, e = g.e;
  if (!e || e.dead || p.hp <= 0 || e.stagger > 0) { p.grab = null; return 0; }
  g.t++;
  p.x = Math.max(8, Math.min(LW - 8, e.x + e.f * 32)); p.y = G - 12; p.vx = 0; p.vy = 0; p.f = -e.f;
  p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  if (g.pop > 0) g.pop--;
  if (prAct("atk")) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, "#ffe07a"); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.t % 60 === 0) { hurt(midDm(e, 0.12), 0, { np: 1, kb: 0, inv: 0 }); p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 0; }
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vx = -e.f * 4.2; p.vy = -4.5; p.hs = 8;
    e.stagger = 55; e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 60; e.wu = 0;
    say("You tear free of Midas's grip!");
    SFX.parry(); sh = 8; hitstop = 5;
    burst(p.x, p.y - 20, 18, "#ffe07a");
    return 0;
  }
  if (g.t >= g.max) {
    p.grab = null; p.inv = 0;
    say("Crushed in the golden grip!");
    hurt(midDm(e, 1.5), e.f, { np: 1, kb: 1.5 });
    burst(p.x, p.y - 20, 18, "#ffe07a");
    return 0;
  }
  return 1;
}

// p: pose; fr: frame durations; hit: first strike frame (earlier frames show the "!" marker);
// mv: forward px/frame; sq: per-frame [pose, frame] override; cy: cycle N frames; gap: preferred start distance.
const MID_M = {
  // Phase 1: grabs the floor, turns it to gold and hurls it (parryable)
  goldthrow: { p: "gather", fr: [24, 12, 10, 8, 16], hit: 4,
    ev: { 1: e => { SFX.cast("coin"); burst(e.x + e.f * 24, G - 3, 14, "#ffe07a"); sh = Math.max(sh, 3); },
          4: e => { SFX.cast("coin"); burst(e.x + e.f * 24, G - 46, 8, "#ffe07a"); midChunk(e, 0.8, 3.4, 0, G - 46); } } },
  // Phase 1: four fast punches; only the first can be parried, and a parry breaks the flurry
  punch4: { p: "punch", fr: [22, 7, 7, 7, 7, 14], hit: 1, gap: 46, mv: [0, 0.9, 0.9, 0.9, 0.9, 0],
    ev: { 1: e => midPunch(e, 0, 1, 0.4), 2: e => midPunch(e, 1, 1, 0.4), 3: e => midPunch(e, 2, 1, 0.4), 4: e => midPunch(e, 3, 1, 0.4) } },
  slam: { p: "slam", fr: [26, 8, 6, 20], hit: 2, gap: 50,
    ev: { 2: e => { midFx(e, 58); midHit(e, 58, 1.0, 1); midWaves(e, 0.65, 2.4); sh = 8; } } },
  // Phase 2: several gold chunks in two volleys (parryable)
  goldvolley: { sq: [["volley", 0], ["volley", 1], ["volley", 2], ["volley", 3], ["volley", 2], ["volley", 3], ["volley", 4]], fr: [18, 10, 8, 9, 8, 9, 14], hit: 3,
    ev: { 1: e => { SFX.cast("coin"); burst(e.x + e.f * 20, G - 3, 14, "#ffe07a"); }, 3: e => midFan(e, 3, 0.5), 5: e => midFan(e, 4, 0.45) } },
  // Phase 2: six faster punches; the first two can be parried and either parry breaks the rest
  punch6: { p: "punch", fr: [14, 5, 5, 5, 5, 5, 5, 14], hit: 1, gap: 50, mv: [0, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0],
    ev: { 1: e => midPunch(e, 0, 2, 0.3), 2: e => midPunch(e, 1, 2, 0.3), 3: e => midPunch(e, 2, 2, 0.3), 4: e => midPunch(e, 3, 2, 0.3), 5: e => midPunch(e, 4, 2, 0.3), 6: e => midPunch(e, 5, 2, 0.3) } },
  slam6: { p: "slam", fr: [16, 6, 6, 14], hit: 2, gap: 56,
    ev: { 2: e => { midFx(e, 66); midHit(e, 66, 1.05, 1); midWaves(e, 0.7, 3.0); midSpike(e, p.x, 34, 0.8); midSpike(e, p.x + e.f * 54, 46, 0.8); sh = 10; } } },
  // Phase 2: lunges with a long arm and seizes Dante; he must mash the attack button to break free
  grab: { sq: [["reach", 0], ["reach", 1], ["hold", 0], ["idle", 0]], cy: { 2: 2 }, fr: [26, 8, 9999, 24], hit: 1, gap: 105, hold: 2, mv: [0, 5, 0, 0],
    ev: { 1: e => SFX.roar(), 2: e => midGrab(e) } }
};

const MID_C = [null,
  [["goldthrow"], ["punch4"], ["slam"], ["goldthrow", "punch4"], ["punch4", "slam"], ["slam", "goldthrow"]],
  [["goldvolley"], ["punch6"], ["slam6"], ["grab"], ["goldvolley", "punch6"], ["punch6", "slam6"], ["slam6", "grab"], ["goldvolley", "grab"], ["punch6", "grab"]]
];
const MID_FAR = new Set(["goldthrow", "goldvolley", "grab"]);

function midPick(e, ad) {
  let pool = MID_C[e.mid].map((c, i) => i).filter(i => i !== e.lc);
  if (ad > 150) { const far = pool.filter(i => MID_FAR.has(MID_C[e.mid][i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...MID_C[e.mid][e.lc]];
}

function midBegin(e, name) {
  const M = MID_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.mhit = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function midEnd(e) {
  e.mv = 0; e.wu = 0;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) {
    e.cn = 0;
    e.rec = Math.round([0, 54, 30][e.mid] * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 34 : 0);
  }
}

function midMove(e, dx, ch) {
  const M = MID_M[e.mv], i = e.mi, hit = M.hit || 0;
  const held = M.hold === i;
  const dur = held ? ((p.grab && p.grab.e === e) ? 1e9 : 0) : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.75 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq ? M.sq[i] : [M.p, i];
  e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = (e.mt / 5 | 0) % M.cy[i];
  e.wu = i < hit ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = midClamp(e.x + e.f * v * ch);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) midEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepMid(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = [0, 1, 0.78][e.mid] * (e.rg ? 0.88 : 1);
  if (e.mv) { midMove(e, dx, ch); return; }

  e.wu = 0; e.f = Math.sign(dx) || 1;
  const walkSp = e.sp * [0, 1, 1.3][e.mid] * ch;
  if (e.rec > 0) {
    e.rec--;
    if (ad > 80) { e.x = midClamp(e.x + e.f * walkSp * 0.7); e.am = "walk"; e.af = (e.bt / 7 | 0) % 5; }
    else { e.am = "idle"; e.af = (e.bt / 12 | 0) % 4; }
    return;
  }
  if (!e.cmb.length) { e.cmb = midPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = MID_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 120) {
    e.x = midClamp(e.x + e.f * walkSp); e.am = "walk"; e.af = (e.bt / 6 | 0) % 5;
    return;
  }
  e.apT = 0; e.cmb.shift();
  midBegin(e, nm);
  midMove(e, dx, ch);
}

// ===== Virgil: bespoke spellcaster AI (Limbo 10) =====
// A ranged boss. Same table-driven approach as Midas/Argenti: sprite frame durations, per-frame strike events, combos with rests between.
// Moves: hexbolt (5 slowing bolts, parryable), staffslam (floor shockwave, jump-only, unparryable), smite (light from above),
// heal (tome mends 10% max HP, broken by a stagger) and tele (vanishes, untargetable, reappears elsewhere).
const virClamp = x => Math.max(28, Math.min(LW - 28, x));
const virDm = (e, m) => e.dm * m;
const VIR_BLUE = "#78b8ff";

function virInit(e) {
  Object.assign(e, { vir: 1, w: 22, h: 60, mv: 0, cmb: [], cn: 0, rec: 70, am: "idle", af: 0, apT: 0, lc: -1, chain: 0, al: 1, ghost: 0, healCd: 420 });
}

// Attack 1: a fan of five verse-bolts. Dante is slowed if one lands. Parry reflects them; they can also be dodged.
function virBolts(e) {
  SFX.cast("verse");
  const ox = e.x + e.f * 18, oy = G - 40, aim = Math.atan2(p.y - 26 - oy, p.x - ox);
  for (let k = 0; k < 5; k++) {
    const a = aim + (k - 2) * 0.17;
    pj.push({ x: ox, y: oy, vx: Math.cos(a) * 2.7, vy: Math.sin(a) * 2.7, dm: virDm(e, 0.5), l: 200, rw: 8, pk: "vbolt", chill: 1 });
  }
  burst(ox, oy, 10, VIR_BLUE);
}

// Attack 2: the staff hits the floor; a blue shockwave runs both ways. Only a jump clears it: no parry, and a roll's i-frames do not count.
function virShock(e) {
  const bx = e.x + e.f * 24;
  sh = Math.max(sh, 8); SFX.land();
  burst(bx, G - 4, 16, VIR_BLUE);
  for (const s of [-1, 1]) pj.push({ x: bx, y: G - 4, vx: s * 2.5, vy: 0, dm: virDm(e, 0.9), l: 190, rw: 9, pk: "vwave", np: 1, nr: 1 });
}

// Attack 3: light falls from above on Dante's position after a visible delay (two strikes, three when enraged).
function virSmite(e, idx) {
  if (idx >= (e.rg ? 3 : 2)) return;
  SFX.cast("verse");
  pj.push({ x: Math.max(20, Math.min(LW - 20, p.x)), y: G - 30, vx: 0, vy: 0, dm: virDm(e, 1.0), l: 16, rw: 12, dl: 40, col: 1, pk: "vsmite" });
}

// Casting: the tome heals him by 10% of his max health.
function virHeal(e) {
  const amt = Math.round(e.mh * 0.10);
  e.hp = Math.min(e.mh, e.hp + amt);
  burst(e.x, e.y - 30, 24, "#9fd0ff"); SFX.cast("verse");
  fx.push({ x: e.x, y: e.y - e.h - 14, vx: 0, vy: -0.8, l: 50, c: "#9fd0ff", t: "+" + amt });
  say("Virgil mends himself!");
}

// Teleport: reappear 120-230 px from Dante, preferring the side he is already on.
function virTele(e) {
  burst(e.x, e.y - 30, 20, VIR_BLUE);
  const dir0 = Math.sign(e.x - p.x) || 1;
  let nx = null;
  for (let t = 0; t < 8 && nx === null; t++) {
    const x = p.x + (t % 2 ? -dir0 : dir0) * (120 + R() * 110);
    if (x > 40 && x < LW - 40) nx = x;
  }
  e.x = nx === null ? Math.max(40, Math.min(LW - 40, LW - p.x)) : nx;
  e.f = Math.sign(p.x - e.x) || 1;
  burst(e.x, e.y - 30, 20, VIR_BLUE);
  SFX.cast("verse");
}

// al: [from, to] opacity per frame (teleport fades out and back in); ghost = untargetable while nearly invisible
const VIR_M = {
  hexbolt:   { p: "bolts", fr: [24, 10, 8, 8, 8, 16], hit: 2, gap: 300, ev: { 2: e => virBolts(e) } },
  staffslam: { p: "slam", fr: [28, 10, 6, 12, 20], hit: 2, gap: 150, ev: { 2: e => virShock(e) } },
  smite:     { p: "smite", fr: [24, 12, 10, 16, 16, 16, 22], hit: 3, ev: { 3: e => virSmite(e, 0), 4: e => virSmite(e, 1), 5: e => virSmite(e, 2) } },
  heal:      { p: "heal", fr: [18, 22, 22, 22, 14], hit: 0, lock: 9, tick: e => { if (e.bt % 7 === 0) burst(e.x + (R() - 0.5) * 18, e.y - 14 - R() * 30, 2, "#9fd0ff"); }, ev: { 4: e => virHeal(e) } },
  tele:      { p: "tele", fr: [8, 8, 10, 8, 10], hit: 0, lock: 9, al: [[1, 0.55], [0.55, 0], [0, 0], [0, 0.6], [0.6, 1]], ev: { 0: e => { SFX.cast("verse"); burst(e.x, e.y - 24, 10, VIR_BLUE); }, 2: e => virTele(e) } }
};

const VIR_C = [["hexbolt"], ["staffslam"], ["smite"], ["tele", "hexbolt"], ["tele", "smite"], ["hexbolt", "staffslam"], ["staffslam", "tele", "hexbolt"], ["smite", "hexbolt"]];
const VIR_CR = [["tele", "smite", "hexbolt"], ["hexbolt", "smite"], ["staffslam", "tele", "smite"]]; // added once enraged (< 40% HP)
const VIR_NEAR = new Set(["tele", "staffslam"]);

function virPick(e, ad) {
  // wounded and off cooldown: he retreats, then mends himself (a stagger breaks the channel)
  if (e.healCd <= 0 && e.hp <= e.mh * 0.88) { e.healCd = 840; return ["tele", "heal"]; }
  const all = e.rg ? [...VIR_C, ...VIR_CR] : VIR_C;
  let pool = all.map((c, i) => i).filter(i => i !== e.lc);
  const near = pool.filter(i => VIR_NEAR.has(all[i][0])), far = pool.filter(i => !VIR_NEAR.has(all[i][0]));
  if (ad < 85 && near.length) pool = near; else if (ad > 150 && far.length) pool = far;
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}

function virBegin(e, name) {
  const M = VIR_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function virEnd(e) {
  e.mv = 0; e.wu = 0; e.ghost = 0; e.al = 1;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(52 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown); }
}

function virMove(e, dx) {
  const M = VIR_M[e.mv], i = e.mi, hit = M.hit || 0;
  const dur = Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.75 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  e.am = M.p; e.af = i;
  e.wu = i < hit ? 2 : 0;
  if (M.al) { const a = M.al[i], t = e.mt / dur; e.al = a[0] + (a[1] - a[0]) * t; e.ghost = e.al < 0.3 ? 1 : 0; }
  if (M.tick) M.tick(e);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) virEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepVir(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.86 : 1;
  if (e.healCd > 0) e.healCd--;
  if (e.mv) { virMove(e, dx); return; }

  e.wu = 0; e.ghost = 0; e.al = 1; e.f = Math.sign(dx) || 1;
  const walkSp = e.sp * 0.95 * ch;
  if (e.rec > 0) {
    e.rec--;
    // a caster keeps his distance: back away when crowded, close in when far
    if (ad < 90 && virClamp(e.x - e.f * walkSp) === e.x - e.f * walkSp) { e.x -= e.f * walkSp; e.am = "walk"; e.af = (e.bt / 7 | 0) % 6; return; }
    if (ad > 240) { e.x = virClamp(e.x + e.f * walkSp * 0.8); e.am = "walk"; e.af = (e.bt / 7 | 0) % 6; return; }
    e.am = "idle"; e.af = (e.bt / 10 | 0) % 6;
    return;
  }
  if (!e.cmb.length) { e.cmb = virPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = VIR_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 120) {
    e.x = virClamp(e.x + e.f * walkSp); e.am = "walk"; e.af = (e.bt / 6 | 0) % 6;
    return;
  }
  e.apT = 0; e.cmb.shift();
  virBegin(e, nm);
  virMove(e, dx);
}

const bossPK = e => BD[e.bi]?.pk || "flame";

const AB = {
  slam: e => { sh = 8; SFX.land(); for (const s of [-1, 1]) pj.push({ x: e.x, y: G - 4, vx: s * 2.3, vy: 0, dm: e.dm * 0.8, l: 210, rw: 7, pk: bossPK(e) }); },
  charge: e => { e.chg = 40; SFX.roar(); },
  summon: e => {
    const c = Math.min(1 + (ci >> 2), 4 - en.length);
    const ty = ci >= 7 ? "wraith" : "imp";
    for (let k = 0; k < c; k++) {
      portals.push({ x: Math.max(40, Math.min(LW - 40, e.x + (k % 2 ? 1 : -1) * (70 + k * 35))), t: 40, ty, vi: ci % 4 });
    }
  },
  bolt: e => { SFX.cast(bossPK(e)); pj.push({ x: e.x, y: G - 30, vx: e.f * 3.2, vy: 0, dm: e.dm * 0.8, l: 200, rw: 9, pk: bossPK(e) }); },
  fire3: e => {
    SFX.cast("flame");
    const originY = G - 30;
    const aim = Math.atan2(p.y - 26 - originY, p.x - e.x);
    for (const spread of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const angle = aim + spread;
      pj.push({
        x: e.x, y: originY, vx: Math.cos(angle) * 3.2, vy: Math.sin(angle) * 3.2,
        dm: e.dm * 0.58, l: 170, rw: 10, pk: "flame"
      });
    }
  },
  arrows: e => { SFX.cast("arrow"); for (const y of [16, 30, 46]) pj.push({ x: e.x, y: G - y, vx: e.f * 3.8, vy: 0, dm: e.dm * 0.6, l: 200, rw: 7, pk: "arrow" }); },
  rain: e => { SFX.cast(bossPK(e)); for (let k = 0; k < 8; k++) pj.push({ x: p.x + (k - 4) * 34 + R() * 20, y: -10 - k * 26, vx: 0, vy: 3, dm: e.dm * 0.6, l: 200, rw: 9, rn: 1, pk: bossPK(e) }); },
  coinrain: e => { SFX.cast("coin"); for (let k = 0; k < 9; k++) pj.push({ x: p.x + (k - 4) * 28 + R() * 14, y: -10 - k * 20, vx: 0, vy: 3.1, dm: e.dm * 0.5, l: 200, rw: 8, rn: 1, gold: 1, pk: "coin" }); },
  sting: e => { SFX.cast("venom"); pj.push({ x: e.x, y: G - 40, vx: e.f * 3.2, vy: -5, dm: e.dm * 0.7, l: 300, rw: 9, gv: 1, pk: "venom" }); },
  breath: e => { SFX.cast(bossPK(e)); for (let k = 0; k < 7; k++) pj.push({ x: e.x, y: G - 28 - R() * 14, vx: e.f * (2.8 + R() * 2), vy: (R() - 0.5) * 0.8, dm: e.dm * 0.45, l: 34, rw: 10, pk: bossPK(e), chill: bossPK(e) === "ice" }); },
  pillars: e => { SFX.cast(bossPK(e)); for (const o of [-70, 0, 70]) pj.push({ x: Math.max(20, Math.min(LW - 20, p.x + o)), y: G - 30, vx: 0, vy: 0, dm: e.dm, l: 96, rw: 12, dl: 54, col: 1, pk: bossPK(e) }); },
  frostnova: e => { SFX.cast("ice"); for (const [vx, vy] of [[-2.8, -0.5], [-2.2, -1.6], [2.2, -1.6], [2.8, -0.5], [-3.2, 0], [3.2, 0]]) pj.push({ x: e.x, y: G - 24, vx, vy, dm: e.dm * 0.7, l: 140, rw: 8, pk: "ice", chill: 1 }); },
  bloodwave: e => { SFX.cast("blood"); for (const s of [-1, 1]) pj.push({ x: e.x, y: G - 10, vx: s * 3.6, vy: 0, dm: e.dm * 0.8, l: 170, rw: 11, pk: "blood" }); },
  gale: e => { e.gl = 70; SFX.cast("verse"); },
  blink: e => { burst(e.x, e.y - 30, 12, e.a); e.x = Math.max(30, Math.min(LW - 30, p.x - p.f * 90)); e.f = Math.sign(p.x - e.x) || 1; burst(e.x, e.y - 30, 12, e.a); },
  leap: e => { e.vy = -9; e.lv = 3; },
  dive: e => { e.vy = -8; e.lv = 5; },
  sweep: e => { e.wu = 26; e.wd = 2.4; },
  whip: e => { e.wu = 26; e.wd = 3.2; },
  fork: e => { e.wu = 26; e.wd = 2.8; },
  gnaw: e => { e.wu = 18; e.wd = 1.3; e.gn = 1; },
  goldtouch: e => { SFX.cast("coin"); for (const v of [-0.42, 0, 0.42]) pj.push({ x: e.x, y: G - 34, vx: e.f * 3.1, vy: v, dm: e.dm * 0.55, l: 180, rw: 10, gold: 1, pk: "coin" }); }
};

const fc = () => (30 + 15 * ci) * (2 ** Math.max(p.w.fu || 0, (p.s && p.s.fu) || 0));

function fuse() {
  const a = p.w, b = p.s;
  if (a === FIST || !b) return say("Virgil: bring me two weapons, Dante");
  if (p.gd < fc()) return say("Virgil: " + fc() + " coins are needed");
  p.gd -= fc();
  const m = Math.max(a.mu, b.mu) * 2, f = Math.max(a.fu || 0, b.fu || 0) + 1;
  p.w = {
    ...a, fu: f,
    n: a.n.replace(/ \+\d+$/, "") + " +" + f,
    d: Math.round(Math.max(a.d, b.d) + Math.min(a.d, b.d) * 0.28),
    r: Math.max(a.r, b.r),
    cd: Math.min(a.cd, b.cd),
    mu: m, u: m,
    lc: Math.min(0.6, Math.max(a.lc || 0, b.lc || 0) + 0.05),
    ps: [...new Set([...(a.ps || []), ...(b.ps || [])])].slice(0, 3)
  };
  p.s = null;
  STATS.fusions++;
  unlockAch("fuse_1");
  if (f >= 3) unlockAch("fuse_3");
  burst(p.x, p.y - 30, 26, "#e0b030");
  sh = 4;
  SFX.fuse();
  say("Virgil fuses your weapons: " + p.w.n);
}

function virgilBuy(item) {
  if (item === "fuse") { fuse(); return; }
  if (item === "heal") {
    const cost = 15 + ci * 5;
    if (p.gd < cost) return say(`Need ${cost} coins`);
    if (p.hp >= p.mhp) return say("Health is already full");
    p.gd -= cost; heal(p.mhp * 0.5); SFX.heal();
    say("Virgil’s draught restores your vigor!");
  } else if (item === "repair") {
    const cost = 12 + ci * 4;
    if (p.w === FIST) return say("Hold a weapon to temper");
    if (p.gd < cost) return say(`Need ${cost} coins`);
    p.gd -= cost; p.w.u = p.w.mu; SFX.fuse();
    say(`${p.w.n} restored to full durability!`);
  } else if (item === "reforge") {
    const cost = 20 + ci * 10;
    if (p.w === FIST) return say("Hold a weapon to reforge");
    if (p.gd < cost) return say(`Need ${cost} coins`);
    p.gd -= cost;
    const keys = Object.keys(PS).sort(() => R() - 0.5);
    p.w.ps = keys.slice(0, (p.w.ps?.length || 1));
    SFX.fuse();
    say(`Reforged passives: ${p.w.ps.map(q => PS[q]).join(" · ")}`);
  }
}

function step() {
  pollGamepad();

  if (toastT > 0) toastT--;
  else if (toastQueue.length) { toastCur = toastQueue.shift(); toastT = 220; }
  else toastCur = null;

  if (trans > 0) {
    trans--;
    if (trans === 14 && transNext) {
      const fn = transNext; transNext = null; fn();
    }
    for (const k in P) delete P[k];
    return;
  }

  if (st !== "play") {
    if (st === "win") winTimer++;
    if (st === "dead") deadT++;
    if (pr("Enter") && !modalMode) {
      if (st === "title") go0();
      else if (st === "dead") {
        if (mode === "bossrush") startBossRush(bossRushIdx);
        else load(lv, 1);
      } else {
        ngp++;
        mode = "descent";
        load(1, 1);
      }
    } else if (st === "title" && pr("KeyN")) {
      mode = "descent";
      load(1, 1);
    }
    for (const k in P) delete P[k];
    return;
  }

  if (hitstop > 0) {
    hitstop--;
    fx.forEach(f => { f.x += f.vx; f.y += f.vy; f.vy += f.t ? 0 : 0.15; f.l--; });
    fx = fx.filter(f => f.l > 0);
    for (const k in P) delete P[k];
    return;
  }

  if (tm % 60 === 0) STATS.playSec++;
  if (streakT > 0) { streakT--; if (streakT === 0) streak = 0; }

  // Circle-specific hazards
  if (CI[ci][3] === "wind") {
    windTimer++;
    if (windTimer % 240 === 120) windForce = (R() < 0.5 ? -1 : 1) * 0.45;
    if (windTimer % 240 === 210) windForce = 0;
  } else windForce = 0;

  for (const hz of hazards) {
    hz.t++;
    if (hz.type === "bile" || hz.type === "poison") {
      if (Math.abs(p.x - hz.x) < hz.w * 0.5 && p.y >= G - 4 && hz.t % 45 === 0) {
        hurt(4 + ci, 0);
      }
    } else if ((hz.type === "vents" || hz.type === "geyser") && hz.t % 150 === 100) {
      pj.push({ x: hz.x, y: G - 20, vx: 0, vy: 0, dm: 8 + ci * 2, l: 70, rw: 11, dl: 36, col: 1, pk: "flame" });
    }
  }

  // Spawn portals
  portals = portals.filter(pt => {
    pt.t--;
    if (pt.t <= 0) {
      const e = sp(pt.ty, pt.x, pt.vi ?? -1, 0);
      e.hot = 1;
      burst(pt.x, G - 10, 12, "#8c2638");
      return false;
    }
    return true;
  });

  stepP();
  en = en.filter(e => !e.dead);
  en.forEach(stepE);

  // Separate overlapping enemies
  for (let i = 0; i < en.length; i++) for (let j = i + 1; j < en.length; j++) {
    const a = en[i], b = en[j];
    if (Math.abs(a.y - b.y) > 18) continue;
    const gap = b.x - a.x, min = (a.w + b.w) * 0.42 + 5;
    if (Math.abs(gap) < min) {
      const push = (min - Math.abs(gap)) * 0.52, dir = gap ? Math.sign(gap) : (i % 2 ? 1 : -1);
      a.x -= push * dir; b.x += push * dir;
    }
  }

  // Projectiles (supports parry reflection via o.ref)
  pj = pj.filter(o => {
    if (o.dl > 0) { o.dl--; return 1; }
    o.x += o.vx; o.y += o.vy;
    if (o.gv) {
      o.vy += 0.12;
      if (o.y >= G) { o.gv = 0; o.vx = o.vy = 0; o.y = G - 4; o.l = 150; o.rw = 18; }
    }
    if (--o.l <= 0 || o.x < 0 || o.x > LW || (o.rn && o.y > G)) return 0;

    if (o.ref) {
      for (const e of en) {
        if (e.ghost) continue;
        if (Math.abs(o.x - e.x) < o.rw + e.w / 2 && Math.abs(o.y - (e.y - e.h / 2)) < 36) {
          hit(e, o.dm * 1.8, true, 1.2, 1.5);
          return 0;
        }
      }
      return 1;
    }

    if (Math.abs(o.x - p.x) < o.rw + 4 && (o.col || (o.y > p.y - 52 && o.y < p.y + 4))) {
      if (p.parry > 0 && !o.col && !o.gv && !o.np) {
        o.ref = 1;
        o.vx = -o.vx * 1.6 || p.f * 4;
        o.vy = -o.vy;
        o.l = 120;
        hurt(o.dm, 0); // triggers parry reward
        return 1;
      }
      if (o.gold) { p.gold = 180; say("Midas’s golden touch slows you!"); }
      if (o.chill) { if (o.pk === "vbolt" && !(p.chill > 0)) say("Virgil’s verse slows your steps!"); p.chill = 120; }
      if (o.nr && p.roll > 0) p.inv = 0; // a roll's i-frames do not clear this one: only a jump does
      hurt(o.dm, Math.sign(p.x - o.x) || 1, o.np ? { np: 1 } : undefined);
      if (!o.col && !o.gv) return 0;
    }
    return 1;
  });

  fx.forEach(f => { f.x += f.vx; f.y += f.vy; f.vy += f.t ? 0 : 0.15; f.l--; });
  fx = fx.filter(f => f.l > 0);

  if (qm > 0 && --sw <= 0 && en.length < 10 + ci) {
    sw = 78; qm--;
    const r = R(), x = Math.max(60, Math.min(LW - 120, p.x + (R() < 0.7 ? 1 : -1) * (150 + R() * 170)));
    const ty = lv < 3 || r < 0.48 ? "imp" : r < 0.78 ? "brute" : "wraith";
    portals.push({ x, t: 45, ty, vi: (R() * 4) | 0 });
  }

  if (!en.length && !portals.length && !qm) {
    if (!gate) {
      gate = 1;
      say("The gate opens…");
      SFX.gate();
      if (hitless && !boss) {
        p.gd += 8 + ci * 2;
        fx.push({ x: p.x, y: p.y - 62, vx: 0, vy: -0.7, l: 60, c: "#ffe07a", t: "HITLESS TRIAL!" });
      }
    }
    if (p.x > LW - 36) {
      if (mode === "bossrush") {
        if (bossRushIdx >= 17) {
          st = "win"; winTimer = 0; unlockAch("win_90");
        } else {
          bossRushIdx++;
          triggerTransition(() => startBossRush(bossRushIdx));
        }
      } else {
        const nx = Math.min(90, lv + 1);
        sv = Math.max(sv, nx);
        cl = nx;
        sav();
        if (lv === 90) {
          unlockAch("win_90");
          st = "win";
          winTimer = 0;
        } else if (boss && n === 10 && typeof openBoonModal === "function") {
          p.hp = p.mhp;
          openBoonModal(nx);
        } else {
          if (boss) p.hp = p.mhp;
          triggerTransition(() => load(nx));
        }
      }
    }
  }

  cam += (Math.max(0, Math.min(LW - W, p.x - W / 2)) - cam) * 0.12;
  if (tm % 60 === 0 && mode === "descent") { cl = lv; sav(); }

  if (ban > 0) ban--;
  if (mt > 0) mt--;
  for (const k in P) delete P[k];
}
