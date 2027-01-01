// Core simulation, combat, enemy/boss AI, saves, meta-progression, boons, and gamepad polling
const K = {}, P = {}, prevK = {};
const PARRY_CD = 42;   // frames (0.7 s) before another parry can be thrown; a successful parry resets it
let deadT = 0, goldStat = 0;   // goldStat: Dante died to Midas's grab and is drawn as a gold statue
let K_REBIND = null;
let simT = 0;        // simulation steps (60 per second whatever the display refresh rate); use this, not tm, for anything that is not drawing
let drawTicks = 1;   // 60 Hz ticks since the last draw (set by the game loop), so animations run at one speed on every display

function tk(c, d) {
  if (d && !K[c]) P[c] = 1;
  K[c] = d;
}

const key = (...a) => a.some(c => K[c]);
const pr = (...a) => a.some(c => P[c]);

// Every action has the key the player gave it and, unless something else lies there by now, a second one that never changes.
const KEY_TWO = { left: ["ArrowLeft"], right: ["ArrowRight"], jump: ["ArrowUp"], up: ["ArrowUp"], down: ["ArrowDown"], roll: ["ShiftLeft"], atk: ["KeyZ"], parry: ["KeyC"], sk1: ["Digit1"], sk2: ["Digit2"], pause: ["KeyP", "Escape"] };
let actKeys = {};   // worked out once, and anew after a key was changed
function actCodes(act) {
  if (actKeys[act]) return actKeys[act];
  const own = SET.keys[act] || DEF_KEYS[act], used = Object.values(SET.keys);
  return actKeys[act] = [...(own ? [own] : []), ...(KEY_TWO[act] || []).filter(c => !used.includes(c))];
}
const keyAct = act => key(...actCodes(act));
const prAct = act => pr(...actCodes(act));

// Safe storage helpers
function sGet(k, def = null) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } }
let daily = null;   // the Daily Descent under way (src/daily.js)
const CAMP_KEY = /^(inf|infl|infg|infw|infv|inf_ad|infvp|inf_diff|inf_ngp|inf_boons|inf_frags|inf_inv|inf_eq|inf_sw|inf_kit|inf_story)(_s\d)?$/;
function sSet(k, v) { if (daily && CAMP_KEY.test(k)) return; try { localStorage.setItem(k, v); } catch (e) {} }   // a Daily Descent cannot write the campaign

const DEFAULT_SET = {
  sk: 1, skInt: 1.0, hn: 1, dmg: 1, tc: 1, tcScale: 1.0, tcAlpha: 0.85, tcLeft: 0,
  autoPause: 1, volM: 0.8, volS: 0.85, volB: 0.55, volA: 0.7, mute: 0, haptics: 1,
  flashRed: 0, hcProj: 0, sharp: 1, light: 1, cam: 1, way: 2, story: 1,
  text: 1, eyes: 0, mash: 0, speed: 1, teach: 1, rumble: 1, pad: {}, keys: { ...DEF_KEYS }
};
const SET = { ...DEFAULT_SET, keys: { ...DEF_KEYS } };
try {
  const raw = JSON.parse(sGet("infs", "{}"));
  Object.assign(SET, raw);
  SET.keys = { ...DEF_KEYS, ...(raw.keys || {}) };
  for (const a of ["bag", "book"]) if (!(raw.keys || {})[a] && Object.keys(SET.keys).some(q => q !== a && SET.keys[q] === SET.keys[a])) SET.keys[a] = ["KeyN", "KeyM", "KeyG", "KeyH", "KeyT"].find(c => !Object.values(SET.keys).includes(c));   // these two had no key of their own before
} catch (e) {}

// Global account-level meta-progression, achievements, and discovery
const META = { souls: 0, vit: 0, fleet: 0, avarice: 0, temper: 0, vigil: 0 };
try { Object.assign(META, JSON.parse(sGet("inf_meta", "{}"))); } catch (e) {}
// The Soul Forge is gone: permanent stat upgrades no longer exist, so old saves are cleared of them. Base HP is 200 and nothing raises it permanently.
META.vit = META.fleet = META.avarice = META.temper = META.vigil = 0;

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

const NB_HP = 1, NB_DM = 0.75, NB_DM_CIRC = 0.07;   // non-boss balance: softer foes, a few more of them (bosses are untouched)
const FEW = 2.6;                    // how much more each of them leaves behind than when they came in crowds
const chainPay = k => k < 2 ? 0 : [13, 18, 25][k - 2] || 10 * FEW;   // coins for the k-th kill of a chain: as much as that stretch of a chain through a crowd FEW times as large used to bring (3, 4 and so on, up to 10 for each)
let qm = 0, sw = 0, vg = null, vgn = 0, st = "title", lv = 1, ci = 0, n = 1, boss = 0, LW = 480, cam = 0;
let en = [], dr = [], pj = [], fx = [], props = [], portals = [], decals = [], hazards = [];
let ban = 0, msg = "", mt = 0, sh = 0, gate = 0, tm = 0, near = 0, sv = 1, cl = 1;
let va = 0, adUnlock = 0, vp = [];
let hitstop = 0, trans = 0, transNext = null, streak = 0, streakT = 0, hitless = 1;
// Multi-kills: every kill inside the 5 s window raises the chain (taking a hit does not break it, only the clock does).
const MK_WINDOW = 480;
const MK_TIERS = [
  ["", "#d8c9a3"], ["Kill", "#d8c9a3"], ["Double Kill", "#ffe07a"], ["Triple Kill", "#ffc04a"], ["Quadra Kill", "#ff9a3a"],
  ["Omni Kill", "#ff7a3a"], ["Ultra Kill", "#ff5a3a"], ["Bloodbath", "#e8302a"], ["Massacre", "#d01040"],
  ["Rampage", "#d020a0"], ["Carnage", "#b030e0"], ["Inferno", "#ff6a1a"], ["Hellstorm", "#ff3a6a"],
  ["Armageddon", "#9a60ff"], ["Damnation", "#ff2a2a"],
];
const mkName = n => n >= MK_TIERS.length ? "Legion" + (n > MK_TIERS.length ? " ×" + (n - MK_TIERS.length + 1) : "") : MK_TIERS[n][0];
const mkColor = n => MK_TIERS[Math.min(n, MK_TIERS.length - 1)][1];
let mkShow = null;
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
  x: 40, y: G, vx: 0, vy: 0, f: 1, hp: 200, mhp: 200,
  cd: 0, atk: 0, atkDir: "fwd", combo: 0, comboT: 0, plunge: 0,
  roll: 0, inv: 0, hs: 0, gd: 0, gold: 0, chill: 0,
  parry: 0, guard: 0, coyote: 0, jbuf: 0, djUsed: 0, adUsed: 0,
  rn: 0, dc: 0, ld: 0, w: SWD, s: null
};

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
  try { if (typeof lootLoad === "function") lootLoad(); } catch (e) {}   // before loot.js has initialised, its own tail call loads it
  adUnlock = +sGet(slotKey("inf_ad"), 0) || (sv > 20 ? 1 : 0);
  p.gd = +sGet(slotKey("infg"), 0) || 0;
  ngp = +sGet(slotKey("inf_ngp"), 0) || 0;
  // Saves made before difficulty selection were all Extreme; fresh slots start on Normal.
  const sd = sGet(slotKey("inf_diff"), null);
  diff = DIFFS[sd] ? sd : (sv > 1 || cl > 1 || p.gd > 0 ? "extreme" : "normal");
  try {
    p.w = SWD; p.s = null;   // the sword is permanent; relic.js restores its upgrades and relic
  } catch (e) { p.w = SWD; p.s = null; }
  if (typeof kitLoad === "function") kitLoad();
  try { boons = JSON.parse(sGet(slotKey("inf_boons"), "[]")) || []; } catch (e) { boons = []; }
  try { fragments = JSON.parse(sGet(slotKey("inf_frags"), "[]")) || []; } catch (e) { fragments = []; }
  try { vp = JSON.parse(sGet(slotKey("infvp"), "null")) || []; } catch (e) { vp = []; }
  if (!Array.isArray(vp) || vp.length !== 9 || vp.some(a => !Array.isArray(a) || a.length < 2)) {
    vp = makeVisitPlan();
    sSet(slotKey("infvp"), JSON.stringify(vp));
  }
  if (typeof taleLoad === "function") taleLoad();
}

// The trial he stands in is the one to come back to: not while he is on the road to the next one.
const onTrial = () => st === "play" && mode === "descent" && !scene && !(gate && p.x > LW - 36);
function sav() {
  if (mode === "run" || mode === "endless" || mode === "daily") return; // a Pilgrimage / the Endless Grinding never writes the campaign save (src/pilgrim.js)
  sSet(slotKey("inf"), String(sv));
  sSet(slotKey("infl"), String(cl));
  sSet(slotKey("infg"), String(p.gd));
  sSet(slotKey("infw"), JSON.stringify({ w: null, s: null }));
  sSet(slotKey("infv"), String(va));
  sSet(slotKey("inf_ad"), String(adUnlock));
  sSet(slotKey("infvp"), JSON.stringify(vp));
  sSet(slotKey("inf_diff"), diff);
  sSet(slotKey("inf_ngp"), String(ngp));
  sSet(slotKey("inf_boons"), JSON.stringify(boons));
  sSet(slotKey("inf_frags"), JSON.stringify(fragments));
  lootSave();
  if (typeof kitSave === "function") kitSave();
  saveMeta();
}

// Slot data owned by other files (inventory, equipped bar, sword and relics, skills, lore, the story), carried as stored.
const SAVE_EXTRA = ["inf_inv", "inf_eq", "inf_sw", "inf_kit", "inf_lore", "inf_story"];

function exportSave() {
  sav();
  const x = {};
  for (const k of SAVE_EXTRA) x[k] = sGet(slotKey(k));   // null: this slot has none, and where it goes there shall be none either
  return JSON.stringify({
    v: SAVE_V, x, slot: slotIdx, sv, cl,
    gd: mode === "run" && run ? run.stash.gd : p.gd,   // a Pilgrimage has its own purse
    va, adUnlock, vp, diff, ngp, boons, fragments,
    w: null, s: null, META, ACH, STATS, DISC, at: Date.now(), g: { relq: RELQ, days: DAILY.days }
  });
}

function importSave(raw) {
  const o = JSON.parse(raw);
  if (!o || typeof o !== "object") throw new Error("Invalid save JSON");
  sv = Math.max(1, Math.min(90, +o.sv || 1));
  cl = Math.max(1, Math.min(90, +o.cl || 1));
  p.gd = Math.max(0, +o.gd || 0);
  // Some exports lack these fields. A missing one never resets the slot: abilities and fragments are worked out from the depth
  // reached (Virgil falls at 10, Minos at 20, each circle's fragment at its tenth trial), the rest stays as the slot has it.
  const has = k => o[k] !== undefined;
  va = has("va") ? (o.va ? 1 : 0) : (va || sv > 10 ? 1 : 0);
  adUnlock = has("adUnlock") ? (o.adUnlock ? 1 : 0) : (adUnlock || sv > 20 ? 1 : 0);
  if (Array.isArray(o.vp) && o.vp.length === 9) vp = o.vp;
  if (has("ngp")) ngp = Math.max(0, +o.ngp || 0);
  if (Object.keys(DIFFS).includes(o.diff)) diff = o.diff;
  else if (!(o.v >= 3)) diff = "extreme";   // saves made before difficulty selection were all Extreme
  if (Array.isArray(o.boons)) boons = o.boons;
  else if (!(o.v >= 3)) boons = [];
  fragments = Array.isArray(o.fragments) ? o.fragments
    : [...new Set([...fragments, ...CI.map((_, c) => c).filter(c => sv > c * 10 + 10)])].sort((a, b) => a - b);
  p.w = SWD;
  p.s = null;
  if (o.META) { Object.assign(META, o.META); META.vit = META.fleet = META.avarice = META.temper = META.vigil = 0; }   // old saves may still carry the removed stat upgrades
  joinRec(ACH, o.ACH, 1); joinRec(STATS, o.STATS); joinRec(DISC, o.DISC); joinShared(o.g);   // what this device remembers stays (src/saves.js)
  if (o.x && typeof o.x === "object") {   // saves exported before v3 have no x: the slot then keeps its own inventory, sword and skills
    for (const k of SAVE_EXTRA) {
      const s = o.x[k];
      if (s === null) { try { localStorage.removeItem(slotKey(k)); } catch (e) {} continue; }
      if (typeof s !== "string") continue;
      try { JSON.parse(s); } catch (e) { continue; }
      sSet(slotKey(k), s);
    }
    lootLoad();   // also reloads the sword, relics and lore
    kitLoad(); taleLoad(); cloakWear(META.cloak);
  }
  sav();
}

loadSlotData(slotIdx);

const boonCount = id => 0;   // boons were stat upgrades and no longer exist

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

function sp(t, x, forceVar = -1, elite = 0) {
  if (NP[t]) return npSpawn(t, x, forceVar, elite);
  const T = ET[t], ngm = 1 + ngp * 0.35;
  const difficulty = DIFFS[diff];
  const m = (1 + ci * 0.26) * ngm * difficulty.enemyHp * (elite ? 1.8 : 1) * NB_HP;
  const dm = NB_DM * T.dm * (1 + ci * NB_DM_CIRC) * (1 + ngp * 0.25) * (DIFFS[diff]?.dmgIn || 1) * (elite ? 1.25 : 1);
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
  // Bosses scale hard with difficulty; Filippo Argenti (bi 8 and 9) only gets a slight bump and is faster instead.
  const scaledHp = Math.round(hp * ngm * ((bi === 8 || bi === 9) ? difficulty.bossHpArg : difficulty.bossHp));
  Object.assign(e, {
    boss: 1, bi, form: 1, ab: [...d.ab], ai: 0, ct: 85, a: d.a,
    w: Math.round(d.s * 24), h: Math.round(d.s * 44), sp: 0.78 * difficulty.bossSpeed,
    r: Math.round(d.s * 18), dm, c: d.c, hp: scaledHp, mh: scaledHp,
    stagger: 0,
    bossName: name || BS[ci][n / 5 - 1], bossTeam: team || "", skin: skin || 0,
    arrivalAt: tm
  });
  if (bi === 5) e.form = 2;
  if (bi === 9 && ci === 4 && n === 10) e.form = 2;
  if (bi === 8) argInit(e, 1); else if (bi === 9) argInit(e, 2);
  else if (bi === 7) midInit(e, 1);
  else if (bi === 0) homInit(e);
  else if (bi === 1) virInit(e);
  else if (bi === 2) cleInit(e);
  else if (bi === 3) minInit(e);
  else if (bi === 4 || bi === 5) cerInit(e, bi === 4 ? 1 : 2);
  else if (bi === 6) pluInit(e);
  else if (bi === 10 || bi === 11) furInit(e, skin || 0);
  else if (bi === 12) mntInit(e);
  else if (bi === 13) nesInit(e);
  else if (bi === 14) gerInit(e);
  else if (bi === 15) malInit(e);
  else if (bi === 16) antInit(e);
  else if (bi === 17) lucInit(e);
  SFX.bossIntro(bi, ci);
  DISC.bosses[bi] = 1;
  return e;
}

function load(i, full, kp) {
  if (scene) sceneOff();
  COMING = { t: 0, up: st === "dead" ? 1 : 0, d: [], s: 0 }; if (st === "dead") riseT = 26; trialT0 = simT;
  deathLine = ""; argCry = null;
  lv = i; ci = ((i - 1) / 10) | 0; n = (i - 1) % 10 + 1; boss = n % 5 === 0 ? 1 : 0;
  LW = boss ? 540 + i * 4 : dailyLen() || 1300 + i * 50;
  en = []; dr = []; pj = []; fx = []; portals = []; decals = []; bodies = []; goldStat = 0; shat = []; cerDead = []; cerPend = null; pluDead = []; pluThr = null; furDead = []; vioDead = []; gerDead = []; malDead = []; antDead = []; antMd = null; lucDead = []; lucMd = null; lucFlash = 0; lucBoom = []; p.bld = 0;
  hazards = [];   // otherwise a guardian's arena keeps the traps of the trial before it
  gate = 0; cam = 0; camReset(); hitstop = 0; hitless = 1; streak = 0; streakT = 0; mkShow = null;
  windForce = 0; windTimer = 0;
  vg = null; epor = null; // Virgil no longer wanders into trials: his Echo is summoned from the book (src/loot.js)
  if (typeof kitPlaceScroll === "function") kitPlaceScroll();
  terrGen();

  p.mhp = 200 + META.vit * 15 + boonCount("grace") * 20 + kitMaxHp();
  Object.assign(p, {
    x: 40, y: G, vx: 0, vy: 0, roll: 0, inv: 60, atk: 0, cd: 0, hs: 0,
    rn: 0, dc: 0, ld: 0, gold: 0, chill: 0, combo: 0, comboT: 0,
    plunge: 0, pit: null, safeX: 40, parry: 0, guard: 0, coyote: 0, jbuf: 0, djUsed: 0, adUsed: 0, grab: null, hpLag: 0, pcd: 0, shock: 0, guilty: 0, stun: 0, stg: 0, psn: 0, brn: 0, acid: 0, hidden: 0
  });
  movesReset(); teachReset();
  exits = []; arenaReset();

  if (full) {
    p.hp = p.mhp * (i > 1 ? 0.72 : 1);
    if (!kp) { p.w = SWD; p.s = null; }
  } else {
    p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.3);
  }

  if (boss) {
    const bi = ci * 2 + (n > 9 ? 1 : 0), hp = n === 10 ? 330 + ci * 115 : 210 + ci * 72;
    let lead;
    if (ci === 5 && n === 10) {
      const each = Math.round(hp * 0.56 * 0.6);
      lead = spawnBoss(bi, LW - 145, each, "Tisiphone", "furies", 1);
      const a = spawnBoss(bi, LW - 265, each, "Alecto", "furies", 2);
      lead.ab = ["dive", "bolt", "blink"];
      a.ab = ["sting", "breath", "gale"];
    } else if (ci === 2 && n === 10) {
      cerStage(hp); // Gluttony 10: the mire first; Cerberus arrives from behind at mid-arena (src/cerberus.js)
    } else {
      lead = spawnBoss(bi, LW - 120, hp);
    }
    if (BQ[bi] && !cerPend) { if (taleTold !== bi) { say(BQ[bi][0]); BAND.speak(bi, 0); if (bi === 9 && lead) { lead.more = 1; lead.talkT = 1; } } }   // more: Argenti has a second line
    props = [];
    SFX.roar();
  } else {
    bandSpawn(i);
    terrPerch();
    for (const e of en) if (!e.perch && !e.hv) e.x = offPit(e.x, 16);
    for (const q of roadCoins) dr.push({ x: q.x, g: q.g, up: q.up });
    buildHazards();
  }
  buildLamps();

  ban = n === 1 ? 260 : 160;
  qm = boss ? 0 : bandQueue(i);
  sw = 130;
  goalBegin();
  soulPlace(); taleTold = -1; taleOver = 0;
  st = "play";
  seSync(); caeLoad(); achLoad(); alLoad(); caiLoad();
  if (typeof showTitle === "function") document.getElementById("title").hidden = true;
}

// ---- Records: best Boss Rush time per guardian and difficulty, best Endless wave (kept in STATS) ----
let rushT = 0;   // steps spent on the current Boss Rush fight (stops when the gate opens)
const fmtTime = f => { const t = Math.floor(f / 6); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, "0")}.${t % 10}`; };
const rushBest = (idx, d = diff) => (STATS.rush && STATS.rush[d + ":" + idx]) || 0;
function rushRecord() {
  const old = rushBest(bossRushIdx);
  if (old && old <= rushT) { say(`Defeated in ${fmtTime(rushT)} · best ${fmtTime(old)}`); return 0; }
  STATS.rush = STATS.rush || {};
  STATS.rush[diff + ":" + bossRushIdx] = rushT;
  saveMeta();
  say(`Defeated in ${fmtTime(rushT)} — ${old ? "a new best!" : "first record!"}`);
  return 1;
}

function startBossRush(startIdx = 0) {
  if (startIdx === 21) { caiRush(); return; }   // the fourth secret guardian
  if (startIdx === 20) { alRush(); return; }   // the third secret guardian
  if (startIdx === 19) { achRush(); return; }   // the second secret guardian
  if (startIdx === 18) { caeRush(); return; }   // the secret guardian, once found
  mode = "bossrush";
  bossRushIdx = startIdx;
  rushT = 0;
  const trialLv = (startIdx >> 1) * 10 + (startIdx & 1 ? 10 : 5);
  p.w = SWD; p.s = null;
  load(trialLv, 1, 1);
  p.hp = p.mhp;
  say(`Boss Rush ${startIdx + 1} / 18`);
}

let transMid = 0;   // it is dark right now: what is started here follows without a second fade
function triggerTransition(nextFn) {
  if (transMid) { trans = 14; transNext = null; nextFn(); return; }
  trans = trans > 0 && trans <= 14 ? Math.max(15, 28 - trans) : 28;   // while it is still growing light again: from that same brightness back into the dark
  transNext = nextFn;
}

// (weapon breaking and salvaging were removed: Dante's sword is permanent)

// Boss stagger. A boss is staggered ONLY when one of its attacks is parried.
// Duration = DIFFS[diff].parryStagger seconds (Easy 2.0 / Normal 1.5 / Hard 1.2 / Extreme 0.9),
// scaled by how hard the parried attack hits relative to the boss's base damage (d / e.dm, clamped 0.6-1.3).
function staggerBoss(e, d) {
  const secs = DIFFS[diff]?.parryStagger ?? 1.5;
  const ratio = d > 0 && e.dm > 0 ? d / e.dm : 1;
  let frames = Math.round(secs * 60 * Math.max(0.6, Math.min(1.3, ratio)));
  if (e.ant) { // Tough Skin: a stagger is half as long, and he shrugs off another for 5 s afterwards (src/antaeus.js)
    if (e.ent || e.stgCd > 0 || e.stagger > 0) { fx.push({ x: e.x, y: e.y - e.h - 14, vx: 0, vy: -0.7, l: 30, c: "#9ad8ff", t: "RESISTED" }); return; }
    frames = Math.round(frames * ANT_STAG); e.stgCd = frames + ANT_STAG_CD;
  }
  if (!(e.stagger > 0)) {
    fx.push({ x: e.x, y: e.y - e.h - 14, vx: 0, vy: -0.7, l: 45, c: "#ffd86a", t: "STAGGERED!" });
    SFX.bossStagger();
  }
  e.stagger = Math.max(e.stagger || 0, frames);
  e.wu = 0; e.chg = 0;
  cancelBossMove(e);
}

function hit(e, d, cr, kbMult = 1, stunBonus = 1) {
  if (e.dead || e.ghost) return;
  if (e.ach && achParryHit(e)) return;   // Achilles' Special (src/achilles.js)
  if (!e.boss && !e.hot) foeWake(e);
  if (e.nm) d = namedHurt(e, d);
  if (buffOn("fury")) d *= 1.25;
  if (e.feed > 0) {
    e.feed = 0;
    say("You interrupt Cerberus feeding!");
    unlockAch("cerberus_int");
  }
  const dmgOut = d * (DIFFS[diff]?.dmgOut || 1) * (1 + boonCount("fury") * 0.18) * (kitHit ? 1 : kitWeaponMul()) * (e.stagger > 0 ? 1.5 : 1) * (e.ant ? ANT_DR : 1) * (e.blk > 0 ? 0.35 : 1) * (e.arg === 3 ? 1.1 : 1); // Tough Skin: Antaeus takes reduced damage. Violence's Argenti takes 10% more
  const finalD = Math.max(1, Math.round(dmgOut));
  e.hp -= finalD;
  if (e.alx && e.form === 1) e.hp = Math.max(Math.floor(e.mh * 0.4), e.hp); // one blow cannot take horse and man
  if (e.nx && e.orb && e.hp > 0) npOrbHit(e); // striking the Illusionist's orb ends the illusion
  if (e.luc && e.ph === 1 && e.hp < e.mh * 0.5) e.hp = Math.floor(e.mh * 0.5); // layer 1 ends exactly at the transformation
  if (e.luc && e.cl) lcCloneEnd(e, 1); // the real Lucifer was struck: the clones vanish harmlessly
  if (e.mid === 1 && e.hp < e.mh * 0.5) e.hp = Math.floor(e.mh * 0.5); // layer 1 ends exactly at the phase change
  e.fl = cr ? 9 : 5;
  e.hurtT = 8;

  const kb = (p.w.kb || 2.5) * kbMult * (e.boss ? 0.25 : 1);
  e.x = Math.max(10, Math.min(LW - 10, e.x + p.f * kb));

  // Bosses have no poise bar: only a parry staggers them (see staggerBoss). Regular foes still break on poise damage.
  if (!e.boss) {
    const poiseDmg = (finalD * 0.8 + (p.w.ps?.includes("stun") ? 14 : 0)) * stunBonus * (1 + boonCount("poise") * 0.4);
    e.poise = (e.poise ?? e.mpoise) - poiseDmg;
    if (e.poise <= 0) {
      e.poise = e.mpoise;
      e.wu = 0; e.st = Math.max(e.st || 0, 26);
    } else if (e.vi !== 1) {
      e.wu = 0;
    }
  }

  burst(e.x, e.y - e.h / 2, cr ? 8 : 5, cr ? "#ffd86a" : e.ant ? "#cfe6ff" : "#a11");
  if (!e.ant && decals.length < 60) decals.push({ x: e.x + (R() - 0.5) * 14, w: 6 + (R() * 8 | 0), c: "#5a0d0d", k: "stain" });
  if (SET.dmg) {
    fx.push({
      x: e.x + (R() - 0.5) * 10 + (kitHit ? 14 : 0), y: e.y - e.h - 6 - (kitHit ? 7 : 0),   // a relic's or a skill's number stands beside the sword's
      vx: (R() - 0.5) * 0.8, vy: -1.35,
      l: cr ? 42 : 30, c: cr ? "#ffd86a" : "#f2e6d0",
      t: (cr ? "CRIT " : "") + "-" + finalD
    });
  }

  SFX.hit(p.w.k === "cleaver" || p.w.k === "greatsword" || p.combo === 2, cr, e);
  hitstop = Math.max(hitstop, cr ? 6 : p.combo === 2 ? 4 : 2);
  if (cr || p.combo === 2) sh = Math.max(sh, cr ? 5 : 3);
  if (cr) haptic(22); else rumble(0.1, 0.34, 45);

  if (e.hp <= 0) kill(e, cr);
}

function kill(e) {
  if (e.lcl) { lucCloneDie(e); return; } // a Lucifer clone explodes (src/lucifer.js)
  if (e.nm && namedKill(e)) return;
  if (e.mal && malKillGuard(e)) return; // a blow that would end the first Malacoda before he calls his kin does not (src/malacoda.js)
  if (e.ach) { achDeath(e); return; }   // the second secret guardian: no spoils (src/achilles.js)
  if (e.cai) { caiDeath(e); return; }   // the First Murderer: his relic and his cloak (src/achilles.js)
  if (e.alx) { alDeath(e); return; }   // Alexander (src/achilles.js)
  if (e.cae) { caeDeath(e); return; }   // the secret guardian leaves nothing but his lore (src/caesar.js)
  e.dead = 1;
  if (e.nx) npDeath(e);
  if (e.mal) malDeath(e);
  if (e.min) minDeath(e);
  if (e.ant) antDeath(e);
  if (e.luc) lucDeath(e);
  if (e.cer) cerDeath(e);
  if (e.plu) pluDeath(e);
  if (e.mnt || e.nes) vioDeath(e);
  if (e.fur) furDeath(e);
  if (e.ger) gerDeath(e);
  if (e.boss) guardianExit(e);   // Homer, Virgil, Cleopatra, Midas, Argenti (src/ends.js)
  if (e.hom) { // his shades and any lightning still in the air go with him
    for (const o of en) if (o.minion === "homer" && !o.dead) { o.dead = 1; burst(o.x, o.y - 20, 10, HM_C.soul); }
    pj = pj.filter(o => !o.hm);
  }
  if (e.minion) { burst(e.x, e.y - 20, 10, HM_C.soul); return; }
  fallBody(e);
  if (e.nm) namedReward(e);
  if (e.qry) quarryDown(e);
  STATS.kills++;
  STATS.byEnemy[e.t] = (STATS.byEnemy[e.t] || 0) + 1;
  unlockAch("first_blood");

  streak++;
  streakT = MK_WINDOW;           // the multi-kill chain resets 8 seconds after the last kill
  mkShow = { n: streak, t: 0 };
  if (streak >= 3) { SFX.ach && SFX.ach(); sh = Math.max(sh, Math.min(8, streak)); }
  if (streak >= 5) unlockAch("streak_5");
  if (streak >= 2 && !(e.boss && mode === "bossrush")) {
    const bonus = chainPay(streak);
    p.gd += bonus;
    fx.push({ x: e.x, y: e.y - 44, vx: 0, vy: -0.8, l: 45, c: "#ffe07a", t: `+${bonus}c` });
  }

  burst(e.x, e.y - e.h / 2, e.boss ? 28 : 16, "#a11");
  sh = e.boss ? 14 : 3;
  META.souls += e.boss ? 15 + ci * 5 : e.elite ? 10 : 3;

  if (e.boss) {
    STATS.bosses++;
    STATS.byBoss[e.bi] = (STATS.byBoss[e.bi] || 0) + 1;
    if (hitless) unlockAch("hitless_boss");
    if (!SWS.rel) unlockAch("bare_boss");
    if (e.bi === 7) unlockAch("midas_down");
    if (e.bi === 1 && ci === 0 && n === 10 && mode !== "endless" && !daily) {
      va = 1; if (!hasBook()) bookPend = 170;
      unlockAch("limbo_clear");
      say("Virgil joins your descent! Double Jump unlocked!");
    }
    if (e.bi === 3 && ci === 1 && n === 10 && mode !== "endless" && !daily) {
      adUnlock = 1;
      unlockAch("lust_clear");
      say("Minos falls! Air Dash unlocked!");
    }
    if (e.bi === 11) unlockAch("furies_down");
    if (n === 10 && mode !== "endless" && !daily && !fragments.includes(ci)) {
      fragments.push(ci);
      if (fragments.length >= 9) unlockAch("fragments_9");
    }
    if (e.arg) argFarewell(e); else if (BQ[e.bi]) { say(BQ[e.bi][1]); BAND.speak(e.bi, 1); }
  }

  const teamSurvives = e.bossTeam && en.some(o => o !== e && o.bossTeam === e.bossTeam && !o.dead);
  if (e.boss && teamSurvives) {
    // Enrage surviving Fury
    const ally = en.find(o => o !== e && o.bossTeam === e.bossTeam && !o.dead);
    if (ally && !ally.mal) {
      ally.rg = 1; ally.sp *= 1.25; ally.dm *= 1.15; ally.ct = 30;
      say(`${ally.bossName} enters Fury Unbound!`);
      SFX.phase();
    }
  }

  relicOnKill(e); pairKill(e);
  loreOnKill(e); if (!e.echo) taleTask(e.t);   // Boss Relics (src/relic.js). Enemies no longer drop weapons: Dante's sword is permanent.

  lootDrop(e);
  dailyKill(e);
  if (!hasBook() && (e.boss || e.elite || R() < (daily ? 0.16 : 0.6))) dr.push({ x: e.x + 10, o: 1 }); // health orbs only until Virgil's book: flasks heal after that
  const coinMult = (buffOn("fort") ? 1.6 : 1) * (1 + META.avarice * 0.2) * (1 + boonCount("tithe") * 0.4) * (DIFFS[diff]?.coinM || 1) * curseCoinMul();
  const coinCount = e.boss ? (mode === "bossrush" ? 0 : 12) : e.elite ? 5 : 1 + (R() < 0.4 ? 1 : 0);
  const coinVal = Math.max(1, Math.round((e.boss ? 3 + ci : (1 + (ci >> 1)) * FEW) * coinMult));
  for (let k = 0; k < coinCount; k++) { dr.push({ x: e.x + (R() - 0.5) * 32, g: coinVal }); if (swHas("midas") && coinCount && mode !== "bossrush" && R() < 0.30) dr.push({ x: e.x + (R() - 0.5) * 32, g: coinVal }); }   // Midas Palm: +30% gold drop chance
  if (p.gd >= 200) unlockAch("rich");
}

function atk() {
  const w = p.w;
  p.cd = Math.max(5, Math.round(w.cd * 0.78 / (1 + (w.as || 0)) * 100) / 100);   // Attack Speed from the relic shortens the swing cooldown
  p.extM = swExt(); p.lsDone = 0;                                                  // this swing's reach multiplier (relic slash extensions)
  if (p.extM > 1) fx.push({ x: p.x + p.f * 22, y: p.y - 38, vx: 0, vy: -0.4, l: 20, c: "#fff0b0", t: "" });
  p.aid = (p.aid | 0) + 1; // one id per swing (Argenti reads it so he reacts once per attack)
  p.atk = 12;
  p.hitDone = 0; p.hvy = 0; p.lnch = 0; p.skd = 0;
  p.cnt = p.ctr > 0 ? 1 : 0; p.ctr = 0;                                            // the free counter after a perfect parry (src/moves.js)
  if (p.cnt) { p.cd = Math.min(p.cd, 9); p.extM = Math.max(p.extM, 1.25); p.vx = p.f * 3; }
  if (p.extM > 1 && SWS.rel2) pairSwing();
  p.atkDir = keyAct("up") ? "up" : (p.y < pFloor() && keyAct("down")) ? "down" : "fwd";
  if (p.atkDir === "down" && p.y < pFloor()) {
    p.plunge = 1;
    p.vy = 9.8;
  } else {
    p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0;
    p.comboT = 28;
  }
  SFX.swing(w.k);
}

// Juggling: a finisher or an up-attack throws light foes (imps, wraiths, and any foe whose poise just broke) into the air;
// hitting them again while they are up keeps them there. They cannot act until they land.
function juggle(e) {
  if (e.boss) return;
  const air = e.y < G - 2, light = (e.t !== "brute" && !e.heavy) || e.st > 0;
  let vy = 0;
  if (light && p.atkDir === "up" && p.y >= pFloor()) { vy = -7; p.lnch = 1; SFX.launch(); }   // the launcher, also for one caught in mid-hop: keep attack held to go up after it
  else if (air) vy = -3.4;
  else if (light && p.atkDir === "up") vy = -7;
  else if (light && p.combo === 2) vy = -5.6;
  if (!vy) return;
  e.vy = Math.min(e.vy || 0, vy); e.y = Math.min(e.y, G - 1);
  e.st = Math.max(e.st || 0, 24); e.wu = 0; e.ak = 0;
  if (!air) { sh = Math.max(sh, 3); burst(e.x, G - 4, 6, "#6b5a55"); }
}

function resolveAttack(isPlunge = false) {
  if (!isPlunge && p.hitDone) return;
  if (!isPlunge) p.hitDone = 1;
  const w = p.w;

  const extM = p.extM || 1, hv = !isPlunge && p.hvy, cn = !isPlunge && p.cnt;
  const comboMult = isPlunge ? 1.45 : hv ? 3.2 : (p.combo === 2 ? 1.35 : p.combo === 1 ? 1.12 : 1.0) * (cn ? 1.6 : 1);
  const reach = (isPlunge ? w.r + 24 : p.atkDir === "up" ? w.r + 8 : w.r + (p.combo === 2 ? 10 : 0) + (hv ? 18 : 0)) * (isPlunge ? 1 : extM);

  hitProps(reach);
  if (hv) heavyLand(reach);
  p.heavyHit = hv ? 1 : 0;

  for (const e of en) {
    if (e.dead || e.ghost) continue;
    const dx = (e.x - p.x) * p.f;
    const hitHoriz = isPlunge ? Math.abs(e.x - p.x) < reach + e.w / 2 : (dx > -6 && dx < reach + e.w / 2);
    const hitVert = p.atkDir === "up"
      ? (e.y - e.h < p.y + 8 && e.y > p.y - 90)
      : Math.abs(e.y - p.y) < 40;

    if (hitHoriz && hitVert && blow(e, comboMult, isPlunge, hv ? { sure: 1, kb: 2.2, poise: 8 } : cn ? { sure: 1, cr: 1 } : 0)) {
      if (hv) { openFoe(e, 75); if (SWS.rel === "midas") gildFoe(e, e.boss ? 180 : 300); }
      if (cn) fx.push({ x: e.x, y: e.y - e.h - 20, vx: 0, vy: -0.6, l: 40, c: "#fff0b0", t: "COUNTER" });
    }
  }
  p.heavyHit = 0;
}

// One blow of the sword against one enemy: its guard, the Hit Rate, critical hits, and everything the sword does on contact. Returns 1 when it landed.
// o: { sure: cannot miss, cr: surely critical, kb: knock-back, poise: how hard it shakes a foe's stance, flat: does not throw it up }
function blow(e, mult, isPlunge, o) {
  const ps = p.w.ps || [];
  if (e.min && p.guilty > 0) { guiltyDeny("hit"); return 0; } // Guilty: Dante cannot damage Minos
  if (e.arg > 1 && argBlock(e, isPlunge)) return 0; // Argenti dodged or parried this swing
  if (e.mal && malBlock(e, isPlunge)) return 0; // Malacoda: out of reach in the air, or his parry guard (src/malacoda.js)
  if (e.ger && gerBlock(e)) return 0; // Geryon in the air cannot be reached (src/geryon.js)
  if (e.fur && furBlock(e, isPlunge)) return 0; // a Fury in the air, or Alecto's wing guard (src/furies.js)
  // Hit Rate: the swing may simply fail to connect. A miss does nothing at all: no damage, no status, no lifesteal.
  if (!(o && o.sure) && R() >= SWD.hr) { fx.push({ x: e.x, y: e.y - e.h - 6, vx: 0, vy: -0.7, l: 24, c: "#9a9aa8", t: "MISS" }); return 0; }
  // crits: 6% base (22% with the crit trait); a combo finisher always crits a stunned, staggered or burning foe
  const cr = !!(o && o.cr) || R() < (ps.includes("crit") ? 0.22 : 0.06) || (!isPlunge && p.combo === 2 && (e.st > 0 || e.stagger > 0 || e.bn > 0));
  const pierceBoss = (e.boss && ps.includes("pierce")) ? 1.25 : 1;
  const dmg = p.w.d * mult * (cr ? 2 : 1) * (e.boss ? 1 : 1.25) * pierceBoss;
  hit(e, dmg, cr, o && o.kb || (p.combo === 2 ? 1.5 : 1), o && o.poise || 1);
  swOnHit(e, dmg);
  swLifesteal();
  if (!e.dead && !isPlunge && !(o && o.flat)) juggle(e);
  if (!isPlunge && p.y < pFloor() && p.airH < 6) { p.airH++; p.vy = Math.min(p.vy, -1.7); }   // striking in the air keeps him up a little longer

  if (!e.dead && ps.includes("echo") && R() < 0.30) {
    hit(e, dmg * 0.5, false, 0.5, 0.5);
    fx.push({ x: e.x, y: e.y - e.h / 2, vx: 0, vy: -0.6, l: 18, c: "#b9e8ff", t: "ECHO" });
  }
  if (ps.includes("burn")) e.bn = 180;
  if (ps.includes("frost")) e.chill = 120;
  if (ps.includes("stun") && !e.boss) { e.st = 48; e.wu = 0; }

  if (e.dead && ps.includes("reap")) heal(p.mhp * 0.10);
  return 1;
}

// o (optional): { np: ignore the parry window, kb: knockback scale, inv: i-frames granted after the hit }
function hurt(d, s, o) {
  if (seOn()) return;
  if (deathQuiet()) return;   // nothing harms Dante while the last of them dies (src/ends.js)
  if (p.inv > 0 || p.hp <= 0) return;
  if (buffOn("iron")) d *= 0.7;

  // Timed parry check!
  if (p.parry > 0 && !(o && o.np)) {
    const perf = perfectParry(s);
    p.pcd = 0;   // a successful parry refunds the cooldown
    STATS.parries++; dailyAdd(perf ? 60 : 20); taleTask("parry");
    unlockAch("parry_1");
    if (STATS.parries >= 10) unlockAch("parry_10");
    p.inv = 26;
    p.dc = Math.max(0, p.dc - 15);
    sh = 5; hitstop = perf ? 7 : 4;
    burst(p.x + p.f * 12, p.y - 26, 14, "#ffe07a");
    fx.push({ x: p.x - (perf ? p.f * 26 : 0), y: p.y - (perf ? 60 : 54), vx: 0, vy: perf ? -0.5 : -0.9, l: perf ? 46 : 36, c: perf ? "#fff6cc" : "#ffe07a", t: perf ? "PERFECT!" : "PARRY!" });
    SFX.parry();
    haptic(25, 0.3, 1);
    // Stagger nearby melee attackers
    for (const e of en) {
      if (!(o && o.nost) && Math.abs(e.x - p.x) < 65) {
        if (e.boss) {
          // only a boss that is actually mid-attack is staggered by this parry
          if (e.ak > 0 || e.wu > 0 || e.chg > 0 || e.mv) staggerBoss(e, d);
        } else openFoe(e, perf ? 90 : 60);
      }
    }
    return;
  }

  if (kitWardBlock()) return;
  let dmg = d * (1 - boonCount("iron") * 0.18);
  if (p.guard > 0) {
    dmg *= 0.3;
    p.vx = s * 1.5;
    SFX.parry();
    burst(p.x + p.f * 10, p.y - 22, 6, "#aaa");
  } else {
    hitless = 0; if (daily) { daily.hits++; dailyAdd(-30); }
    const kb = o && o.kb != null ? o.kb : 1;
    p.vx = s * 3.2 * kb; p.vy = -3.2 * (kb < 1 ? 0.4 : 1); p.hs = 8; p.atk = 0; p.hitDone = 1;
    sh = 7;
    SFX.hurt();
    haptic(35, Math.min(1, 0.4 + dmg / 45), 0.5);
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

function stepP() {
  if (seOn() && seStepP()) return;
  const l = keyAct("left"), r = keyAct("right"), on = (p.y >= G && !pitAt(p.x)) || !!p.onL;
  const pace = (buffOn("haste") ? 1.25 : 1) * (p.gold > 0 ? 0.58 : 1) * (p.chill > 0 ? 0.65 : 1) * (1 + boonCount("fleet") * 0.15) * arenaPace() * goalPace();
  if (p.gold > 0) p.gold--;
  if (p.chill > 0) p.chill--;
  if (p.shock > 0) p.shock--;
  if (p.stg > 0) p.stg--;
  minStatusTick();
  cerStatusTick();
  npStatusTick();
  furStatusTick();
  malStatusTick();
  if (p.cd > 0) p.cd--;
  if (p.dc > 0) p.dc--;
  if (p.ld > 0) p.ld--;
  if (p.inv > 0) p.inv--;
  if (p.parry > 0) p.parry--;
  if (p.pcd > 0) p.pcd--;
  if (p.comboT > 0) p.comboT--;
  if (on) { p.coyote = 7; p.djUsed = 0; p.adUsed = 0; }
  else if (p.coyote > 0) p.coyote--;
  if (p.jbuf > 0) p.jbuf--;
  if (p.kneel > 0) { alKneelStep(); return; }
  stepMoves(on);
  if (p.grab && stepGrab()) { p.castT = 0; return; }
  if (specHold()) return;
  if (p.fin) { if (stepFin()) return; }
  else if (prAct("use")) { const q = finTarget(); if (q) { finStart(q); return; } }

  if (prAct("jump")) p.jbuf = 7;

  if (p.atk > 0) {
    p.atk--;
    if (p.atk === 5 && !p.plunge) resolveAttack(false);
    if (p.atk === 2 && p.lnch) followUp();
  }

  // Variable jump cut on key release
  const jumpHeld = keyAct("jump") || keyAct("up");
  if (p.vy >= 0) p.flw = 0;
  if (!jumpHeld && p.vy < -3.2 && !p.plunge && !p.flw) p.vy *= 0.62;

  const canRoll = p.dc <= 0 && (on || (adUnlock && !p.adUsed));
  if (prAct("atk") && p.roll > 0 && p.roll < 13 && p.hs <= 0) dashCut();
  if (prAct("roll") && canRoll && p.hs <= 0) {
    p.atk = 0; p.plunge = 0; p.chT = 0; p.skd = 0; p.dcut = 0;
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
  if (prAct("parry") && p.roll <= 0 && p.hs <= 0 && p.pcd <= 0) {   // a missed parry leaves a short cooldown (PARRY_CD frames) so it cannot be spammed
    if (p.guilty > 0) guiltyDeny("parry"); // Minos's judgement: no parrying him
    else {
      p.atk = 0;
      p.parry = 10 + META.fleet; p.pAge = 0; p.chT = 0;
      p.pcd = PARRY_CD;
    }
  }

  if (p.hs > 0 || p.roll > 0 || p.plunge) p.chT = 0;
  if (p.hs > 0) {
    p.hs--; p.vx *= 0.9; p.dcut = 0;
  } else if (p.dcut > 0) {
    stepDashCut();
  } else if (p.roll > 0) {
    p.roll--;
    p.vx = p.f * 5.2 * (buffOn("haste") ? 1.2 : 1) * (1 + boonCount("fleet") * 0.12);
    if (p.y < G && adUnlock) p.vy = 0;
  } else if (p.plunge) {
    p.vx *= 0.7;
  } else {
    const spdMult = p.guard || p.chT > 0 ? 0.45 : 1;
    if (l || r) {
      const nf = l ? -1 : 1;
      if (nf !== p.f) { p.trn = 8; if (on && p.rn > 14 && Math.abs(p.vx) > 2.4) { skidDust(p.f); SFX.skid(); } }   // he turns on his heel (src/render.js draws it); the controls never wait
      p.rn = (p.rn || 0) + 1; p.skd = 0;
      p.f = nf;
      p.vx = p.f * (p.rn > 9 ? 3 : 2.1) * pace * spdMult + windForce;
      if (p.rn === 1) p.ph = 0;
      const ph = p.ph; p.ph += Math.abs(p.vx) / (p.rn > 25 ? 78 : 62);   // the legs are driven by the ground he covers, so his feet do not slide
      if (on && (p.rn === 1 || Math.floor(p.ph * 2 + 0.5) !== Math.floor(ph * 2 + 0.5))) {
        SFX.step();
        fx.push({ x: p.x + p.f * 5, y: p.y - 2, vx: -p.f * 0.4, vy: -0.3, l: 12, c: "#6b5a55" });
      }
      p.ph %= 1;
    } else {
      const inIce = arenaIce() || hazards.some(h => h.type === "ice" && Math.abs(p.x - h.x) < h.w);
      if (p.rn > 14 && on && !inIce && spdMult === 1 && Math.abs(p.vx) > 2.4) { p.skd = 14; SFX.skid(); }   // out of a run he digs his heels in
      if (p.skd > 5 && p.skd % 3 === 0) skidDust(p.f, 2);
      p.rn = 0;
      p.vx = p.vx * (inIce ? 0.94 : p.skd > 0 ? 0.78 : 0.6) + windForce;
      if (p.skd > 0 && p.onL && (p.x + p.vx < p.onL.x + 3 || p.x + p.vx > p.onL.x + p.onL.w - 3)) p.vx = 0;
    }

    if (terrDrop()) {
      // dropped through a ledge
    } else if (p.jbuf > 0 && p.coyote > 0) {
      p.vy = -8.7; p.coyote = 0; p.jbuf = 0;
      SFX.jump();
      burst(p.x, G - 2, 4, "#9a8a7a");
    } else if (prAct("jump") && !on && va && !p.djUsed) {
      p.vy = -7.8; p.djUsed = 1;
      SFX.jump();
      burst(p.x, p.y - 4, 7, "#c9a227");
    }

    // a press during the end of a swing is buffered, so combos chain without frame-perfect timing
    if (prAct("atk")) { if (p.cd <= 0) atk(); else if (p.cd <= 10) p.abuf = 12; }
    else if (p.abuf > 0 && p.cd <= 0 && p.roll <= 0 && p.hs <= 0) { p.abuf = 0; atk(); }
    if (p.abuf > 0) p.abuf--;
    stepCharge(on);
    if (prAct("sk1")) useSkill(0);
    if (prAct("sk2")) useSkill(1);
  }

  const py0 = p.y;
  p.vy += 0.5;
  p.y += p.vy;
  terrStepP(py0);
  if (p.y >= G && !pitStepP()) {
    if (p.plunge) {
      p.plunge = 0;
      sh = 7;
      SFX.land(2);
      burst(p.x, G - 4, 14, "#e0b030");
      resolveAttack(true);
    } else if (p.vy > 3) {
      p.ld = 6;
      SFX.land(1);
    }
    p.y = G; p.vy = 0;
  }
  if (on && !l && !r && !p.roll && p.hs <= 0 && pitAt(p.x + p.vx) && !pitAt(p.x)) p.vx = 0;   // neither the wind nor a slide carries a standing man over the edge
  p.x = Math.max(8, Math.min(LW - 8, p.x + p.vx));
  if (p.pit) p.x = Math.max(p.pit[0] + 6, Math.min(p.pit[1] - 6, p.x));

  near = 0;
  const add = [];
  const mag = 62 + META.avarice * 14;
  dr = dr.filter(d => {
    if (!d.s) { d.s = 1; if (!d.up) d.x = offPit(d.x, 10); }
    if (d.up && Math.abs(G - d.up - p.y) > 40) return 1;   // lying on a ledge
    if (d.it) {
      const dd = p.x - d.x;
      if (Math.abs(dd) < 14) return lootPick(d) ? 0 : 1;
      if (Math.abs(dd) < 44) d.x += Math.sign(dd) * 2;
      return 1;
    }
    if (d.rel) {   // a Boss Relic: collected into the Special inventory, never auto-equipped
      const dd = p.x - d.x;
      if (Math.abs(dd) < 16) { swGrant(d.rel); return 0; }
      if (Math.abs(dd) < 60) d.x += Math.sign(dd) * 1.5;
      return 1;
    }
    if (d.g) {
      const dd = p.x - d.x;
      if (Math.abs(dd) < 14) { p.gd += d.g; SFX.coin(); if (p.gd >= 200) unlockAch("rich"); return 0; }
      if (Math.abs(dd) < mag) d.x += Math.sign(dd) * 3.5;
      return 1;
    }
    if (Math.abs(d.x - p.x) > 16) return 1;
    if (d.sc) { takeScroll(); return 0; }
    if (d.o) { heal(25); SFX.heal(); return 0; }
    return 0;   // enemies no longer drop weapons: any stray one is discarded
  });
  dr.push(...add);

  vgn = 0;
}

// A staggered boss drops whatever move it was in the middle of (and releases Dante if it was holding him).
function cancelBossMove(e) {
  if (e.arg) { e.ripQ = 0; e.ripOn = 0; e.pry = 0; e.dgi = 0; e.rqT = -1; e.hov = 0; e.afx = 0; e.az = null; if (p.grab && p.grab.e === e && p.grab.coil) p.grab = null; }
  if (e.arg && e.mv) { e.mv = 0; e.cmb = 0; e.cn = 0; e.wu = 0; e.hid = 0; e.rec = 24; }
  if (e.mid && e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 24; }
  if (e.hom && e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; }
  if (e.vir && e.mv) {
    if (e.mv === "heal") say("Virgil’s mending is broken!");
    e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; e.ghost = 0; e.al = 1;
  }
  if (e.cle) e.snk = null;
  if (e.cle && e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; }
  if (e.min && e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; }
  if (e.cer) cerCancel(e);
  if (e.plu) pluCancel(e);
  if (e.fur) furCancel(e);
  if (e.ger) gerCancel(e);
  if (e.mal) malCancel(e);
  if (e.cae) caeCancel(e);
  if (e.alx) alCancel(e);
  if (e.cai) caiCancel(e);
  if (e.ach) achCancel(e);
  if (e.ant) antCancel(e);
  if (e.luc) lucCancel(e);
  if (e.mnt || e.nes) vioCancel(e);
  if ((e.mid || e.cle || e.min || e.arg) && p.grab && p.grab.e === e) p.grab = null;
}

// A quicker guardian: every so often its AI takes a second step, so it moves and attacks `rate` faster. Never while it is telling
// a blow (wind-ups and the Fivefold Dash's aim keep their full length), and never two extra steps close together.
const ACH_HASTE = 0.10, CAI_HASTE = 0.08;
const telling = e => e.wu > 0 || (e.cai && e.mv === "five" && e.mi === 1) || e.ent > 0;
function quicken(e, rate, run) {
  run();
  e.hb = Math.min(3, (e.hb || 0) + rate);
  if (e.hbW > 0) e.hbW--;
  else if (e.hb >= 1 && !e.dead && !(e.stagger > 0) && !telling(e)) { e.hb -= 1; e.hbW = 3; run(); }
}

// Ground waves, shockwaves, spikes and hazards belong to the ground and follow it; everything else flies
const PJ_WAVES = new Set(["alfire", "alcres", "awave", "gwave", "lshock", "lwave", "vwave", "goldwave"]);
function pjFlies(o) {
  if (o.col || o.hz || o.sky || PJ_WAVES.has(o.pk)) return false;
  if (o.pk === "thornarc") return true;   // the crescent flies even if it leaves dead level
  if (o.vy === 0 && !o.cg && !o.gv && !o.npk && o.pk !== "arrow" && (o.ar || o.y >= G - 12)) return false;   // argus's blood waves, the shock of a slam
  return Math.abs(o.vx) >= 0.5;
}
// Aim at where Dante is as it leaves, hill, ledge or air, counting the lie of the land. Nothing steers it after.
function pjAim(o) {
  const dx = p.x - o.x, dir = Math.sign(o.vx);
  if (o.ref || o.env || o.harmless || o.nova || o.gv || Math.sign(dx) !== dir || Math.abs(dx) < 16) return;
  const rise = lift(p.x) - lift(o.x);
  if (o.cg) {   // a lobbed thing: the same arc, ending where he stands
    const T = dx / o.vx; o.vy += ((o.pk === "cacid" ? p.y - G : 0) - rise) / T; return;
  }
  const off = o.pk === "arrow" ? o.y - (G - 30) : 0;   // a volley stays side by side
  const want = Math.atan2(p.y - 22 + off - lift(p.x) - (o.y - lift(o.x)), dx);
  const level = Math.abs(o.vy) <= 0.15 * Math.abs(o.vx), base = level ? Math.atan2(0, dir) : Math.atan2(p.y - 22 - o.y, dx);
  const a = Math.atan2(o.vy, o.vx) + (want - base), v = Math.hypot(o.vx, o.vy);   // a fan keeps its spread
  o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v;
}

function stepE(e) {
  if (e.fell) { stepFell(e); return; }
  if (e.lie > 0) { stepDown(e); return; }
  if (e.leap && stepLeap(e)) { if (e.fl > 0) e.fl--; if (e.cd > 0) e.cd--; if (e.hurtT > 0) e.hurtT--; e.bt++; return; }
  if (e.fl > 0) e.fl--;
  if (e.hurtT > 0) e.hurtT--;
  if (e.ak > 0) e.ak--;
  if (e.cd > 0) e.cd--;
  if (e.stagger > 0) e.stagger--;
  if (e.chill > 0) e.chill--;
  e.bt++;
  if (e.plu) pluTick(e);

  const dx = p.x - e.x, ad = Math.abs(dx), dy = Math.abs(p.y - e.y);
  if (e.lcl) { stepLucClone(e); return; } // Lucifer's clones are driven by his AI
  e.m = e.hurtT > 0 ? "hurt" : e.ak > 0 ? "atk" : e.wu > 0 ? "wu" : ad > e.r + e.w / 2 - 4 ? "walk" : "idle";

  if (e.bn > 0) {
    e.bn--;
    if (e.bt % 10 === 0) fx.push({ x: e.x + (R() - 0.5) * 10, y: e.y - R() * e.h, vx: 0, vy: -0.7, l: 14, c: "#ff7828" });
    if (e.bn % 30 === 0 && !(e.min && p.guilty > 0)) {
      e.hp -= 2 + ci + (e.bnx || 0); e.fl = 3;
      if (e.hp <= 0) { kill(e); return; }
    }
  }
  if (e.bld > 0 || e.acd > 0 || e.immT > 0) { if (swTick(e)) return; }
  if (e.gimm > 0) e.gimm--;
  if (e.gld > 0) { e.gld--; if (!e.gld && e.gHold) { e.gHold = 0; e.gimm = GOLD_IMM; } e.m = "hurt"; if (e.gld % 10 === 0) burst(e.x, e.y - e.h * 0.5, 1, "#ffd04a"); return; }   // Midas touch: frozen in gold for a moment (never permanent)
  if (e.st > 0) {
    e.m = "hurt";
    if (!e.boss && (e.vy || e.y < G)) { // juggled: fall, land with a thud
      e.vy = (e.vy || 0) + 0.42; e.y += e.vy; e.st = Math.max(e.st, 2);
      if (e.y >= G) { e.y = G; e.vy = 0; e.st = Math.min(e.st, 14); burst(e.x, G - 3, 5, "#6b5a55"); sh = Math.max(sh, 2); }
      return;
    }
    e.st--; return;
  }
  if (e.stagger > 0) {
    e.m = "hurt";
    cancelBossMove(e);
    if (e.arg && (e.vy || e.y < G)) { // a staggered Argenti still falls if he was airborne
      e.vy += 0.5; e.y += e.vy; e.x = argClamp(e.x + (e.vx || 0) * 0.5);
      if (e.y >= G) { e.y = G; e.vy = 0; e.vx = 0; }
    }
    return;
  }
  if (!e.boss && !e.hot && foeAsleep(e, ad)) return;
  if (e.qry && stepQuarry(e)) return;   // the marked one of a hunt (src/goals.js)
  if (foeHold(e, dx, ad)) return;

  const chillMult = e.chill > 0 ? 0.6 : 1;
  if (e.nx) { stepNpc(e, dx, ad); return; } // circle NPCs (src/npcs.js)

  if (e.ach) { quicken(e, ACH_HASTE, () => stepAch(e, p.x - e.x, Math.abs(p.x - e.x))); return; } // Achilles (src/achilles.js)
  if (e.cai) { quicken(e, CAI_HASTE, () => stepCai(e, p.x - e.x, Math.abs(p.x - e.x))); return; } // the First Murderer (src/achilles.js)
  if (e.alx) { stepAl(e, dx, ad); return; } // Alexander (src/achilles.js)
  if (e.cae) { stepCae(e, dx, ad); return; } // Julius Caesar (src/caesar.js)

  if (e.boss) {
    if (e.gl > 0) { e.gl--; if (!p.roll) p.x += Math.sign(e.x - p.x) * 1.1; if (e.gl % 6 === 0) burst(p.x, p.y - 20, 2, e.a); }
    if (e.bi === 7 && e.mid === 1 && e.form === 1 && e.hp <= e.mh * 0.5) {
      e.form = 2; e.ai = 0;
      e.a = "#ffe07a"; e.c = "#8d6624"; e.dm = Math.round(e.dm * 1.18);
      midInit(e, 2); e.rec = 40;
      sh = 12; hitstop = 6; SFX.phase();
      burst(e.x, e.y - 30, 30, "#e0b030");
      say("Midas sheds his flesh — six golden arms unfurl!");
    }

    if (e.bi === 13 && ci === 6 && n === 10 && e.form === 1 && e.hp <= e.mh * 0.5) {
      if (e.nes && nesCut(e)) { e.hp = Math.max(1, e.hp); return; } // Argenti drops in and cuts Nessus down (src/violence.js)
      e.bi = 9; e.form = 3; e.ab = [...BD[9].ab]; e.ai = 0;
      e.bossName = "Filippo Argenti · Phase III"; e.c = "#541018"; e.a = "#ff5265";
      e.dm = Math.round(e.dm * 1.2); e.chg = 0; e.y = G; e.vy = 0;
      argInit(e, 3);
      e.mh = Math.round(e.mh * DIFFS[diff].bossHpArg / DIFFS[diff].bossHp); // Argenti's health follows his own, smaller difficulty scaling
      e.mh = Math.round(e.mh * 0.8); // Phase III: 20% less health, as he is extremely agile
      e.hp = e.mh; e.stagger = 0; e.rg = 0; e.sm = 0; // Argenti takes over at full health
      sh = 14; hitstop = 8; SFX.phase();
      burst(e.x, e.y - 22, 40, "#c22");
      say("Argenti slays the Centaur and takes his place!");
    }

    if (e.luc && e.ph === 1 && !e.tf && !e.ent && e.hp <= e.mh * 0.5) lucTransformStart(e);
    if (!e.luc && e.bi === 17 && ci === 8 && n === 10 && e.form === 1 && e.hp <= e.mh * 0.5) {
      e.form = 2; e.k = "b"; e.c = "#37080d"; e.a = "#ff3022";
      e.ab = ["breath", "frostnova", "gale", "leap", "slam", "pillars"]; e.ai = 0;
      e.dm = Math.round(e.dm * 1.25); e.sp *= 1.25;
      sh = 16; hitstop = 8; SFX.phase();
      burst(e.x, e.y - 30, 45, "#ff3022");
      say("Lucifer sheds his angelic form!");
    }

    if (!e.rg && e.hp < e.mh * 0.4) { e.rg = 1; e.sp *= e.ant ? 1.08 : 1.35; sh = 10; SFX.phase(); burst(e.x, e.y - 30, 18, e.a); }
    if (!e.sm && e.hp < e.mh / 2) { e.sm = 1; if (e.ab.includes("summon")) AB.summon(e); }
    if (e.arg) { stepArg(e, dx, ad); return; }
    if (e.mid) { stepMid(e, dx, ad); return; }
    if (e.hom) { stepHom(e, dx, ad); return; }
    if (e.vir) { stepVir(e, dx, ad); return; }
    if (e.cle) { stepCle(e, dx, ad); return; }
    if (e.min) { stepMin(e, dx, ad); return; }
    if (e.cer) { stepCer(e, dx, ad); return; }
    if (e.plu) { stepPlu(e, dx, ad); return; }
    if (e.fur) { stepFur(e, dx, ad); return; }
    if (e.ger) { stepGer(e, dx, ad); return; }
    if (e.mal) { stepMal(e, dx, ad); return; }
    if (e.ant) { stepAnt(e, dx, ad); return; }
    if (e.luc) { stepLuc(e, dx, ad); return; }
    if (e.mnt || e.nes) { stepVio(e, dx, ad); return; }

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
    if (e.t === "imp" && e.vi === 2 && e.y >= G && ad > 65 && ad < 130 && e.cd <= 0 && R() < 0.04 && !pitNear(e.x + e.f * 96, 34)) {   // he looks where he will land
      e.vy = -5.8; e.vx = e.f * 3.2; e.cd = 55;
    }
    if (!terrStepE(e, ad) && (e.vy || e.y < G)) {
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
        pj.push({ x: e.x, y: e.y - 24, vx: (Math.sign(dx) || 1) * 2.8, vy: perchAim(e, 2.8), dm: e.dm * 0.85, l: 150, rw: 7, rn: !!e.perch, pk: e.shoot, chill: e.shoot === "ice" });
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
  if (e.perch && e.y >= G) e.perch = null; // knocked off its ledge
  if (e.perch && e.shoot == null && ad > 40) { if (e.cd <= 0 && ad < 260) { e.cd = 95; e.wu = 14; e.shoot = "flame"; } }
  else if (ad > keepDist) e.x += e.f * e.sp * chillMult;
  else if (e.cd <= 0) e.wu = e.boss ? 16 : 18;
  e.x = Math.max(10, Math.min(LW - 10, e.x));
}

// ===== Filippo Argenti: bespoke combo AI =====
// e.arg: 1 = Unknown Inhabitant (Wrath 5), 2 = Argenti (Wrath 10), 3 = Argenti in Violence.
// Each move is a table of sprite-frame durations (4-5 frames), per-frame motion and strike events.
// Combos chain moves; later moves in a combo have shorter wind-ups, and Argenti rests between combos.
const argClamp = x => Math.max(14, Math.min(LW - 14, x));
const argDm = (e, m) => e.dm * m * (e.arg === 3 ? 0.72 : 1);

// ----- What Argenti says while he fights. Text only, through say(); nothing waits for it. One list for each of his three fights. -----
const ARG_TALK = [null, [   // Wrath 5: he does not say who he is
  "...Still.",
  "That stance.",
  "I've seen you swing before.",
  "Not that way. Not again.",
  "Something... on a bridge.",
  "Cold. It was so cold after."
], [   // Wrath 10: now he does
  "You beat me every time. Not this one.",
  "I will not lose to you again.",
  "No bridge to walk away from now.",
  "Look at me. Finish it properly this time.",
  "I've had all of Hell to learn your sword.",
  "Still standing? Good. I want to earn it.",
  "Filippo Argenti does not fall twice."
], [   // Violence
  "You left me on that bridge. You didn't even look back.",
  "I shod my horse in silver. Who were you? A headsman's whelp!",
  "Get up, Dante. I'm not finished hating you.",
  "Once was enough for you. It won't be enough for me.",
  "I'll kill you a hundred times, and then a hundred more.",
  "She would never have chosen you. Never!",
  "All of Hell to run through, and you still couldn't outrun me."
]];
const ARG_LAST_WORD = ["", "...This time.", "There. Now who walks away?", "At last. I've won. Lie there, upstart. You were never my equal."];
const argSaid = [-1, -1, -1, -1];   // the last line used in each fight, so it is never said twice running
let deathLine = "";     // shown over the death screen (src/render.js)
const argWait = k => k === 1 ? 600 + ((Math.random() * 301) | 0) : 360 + ((Math.random() * 241) | 0); // at least 10 s in the first fight, 6-10 s after that. Math.random, so the fight's own dice are not disturbed

function argTalk(e) {
  if (p.hp <= 0 || --e.talkT > 0) return;
  const k = e.arg, L = ARG_TALK[k], was = argSaid[k];
  if (mt > 0) { e.talkT = k < 3 ? 1 : 60; return; }                          // never talk over a message already on screen
  if (e.more) { e.more = 0; say("\"Say my name, Dante.\""); mt = 180; e.talkT = mt + argWait(k); return; }
  if (k === 3 && Math.random() < 0.35) { e.talkT = argWait(k); return; }     // sometimes he says nothing
  let i = (Math.random() * (L.length - (was < 0 ? 0 : 1))) | 0;
  if (was >= 0 && i >= was) i++;
  argSaid[k] = i; say(L[i]); mt = 180;
  e.talkT = mt + argWait(k);                                                  // the gap is counted from when the line leaves
}

// Dante has died (and nothing saved him): if Argenti is still standing, he has the last word.
function argLastWord() {
  const e = en.find(e => e.boss && e.arg && !e.dead);
  deathLine = e ? ARG_LAST_WORD[e.arg] : "";
  if (deathLine) mt = 0;
}

// What he cries out as he goes down in Wrath: large and shaking (src/render.js). Nobody leaves the trial before it has been heard.
const ARG_CRY_T = 170;
let argCry = null;      // { s: the words, t: how long they have been there }
function argFarewell(e) {
  BAND.speak(9 - (e.arg === 1 ? 1 : 0), e.arg === 3 ? 4 : 1);
  if (e.arg === 3) { say(BQ[9][2]); return; }
  argCry = { s: BQ[7 + e.arg][1].replace(/"/g, ""), t: 0 }; mt = 0;
}

function argInit(e, ph) {
  Object.assign(e, { arg: ph, w: 22, h: 42, mv: 0, cmb: 0, cn: 0, rec: ph === 1 ? 50 : 36, hid: 0, am: "idle", af: 0, mhit: 0, apT: 0, lc: -1,
    pry: 0, dgi: 0, dfc: ph === 1 ? 0 : (ph === 2 ? 90 : 60), dfcP: 0, dfcD: 0, dfn: 0, dfT: 0, tire: 0, rqT: -1, rqK: 0, seen: p.aid | 0,
    pfx: 0, az: null, afx: 0, hov: 0, hy: G, rr: 0, coilCd: 240, jsCd: 200, talkT: ph < 3 ? argWait(ph) + 135 : 300 + ((Math.random() * 180) | 0) });
}

function argFx(e, reach) {
  burst(e.x + e.f * Math.min(reach * 0.75, 44), e.y - 14, 7, e.a);
  sh = Math.max(sh, 4);
  SFX.land();
}

function argHit(e, reach, mult, both) {
  if (e.mhit || (p.stg > 0 && !e.ripOn)) return;
  const dx = p.x - e.x;
  if ((dx * e.f > -6 || both) && Math.abs(dx) < reach + e.w / 2 && Math.abs(p.y - e.y) < 42) {
    e.mhit = 1;
    const parried = p.parry > 0 && p.inv <= 0, d = argDm(e, mult);
    hurt(d, Math.sign(dx) || e.f);
    if (parried) staggerBoss(e, d); // a long, extended blade is parried just like a short one
  }
}

// Violence: the thorn-blade stretches as he swings. Returns the longer reach and starts the drawn lash (e.az).
function argReach(e, base, k = 1.6, tot = 9) {
  if (e.arg !== 3) return base;
  const reach = Math.round(base * k);
  e.az = { t: tot, tot, reach, a0: -0.5, a1: 0.3 };
  return reach;
}

// Dash Slash: he is already swinging while he rushes Dante. He stops on contact or once he has run past, so it also repositions him.
function argDash(e, reach, mult) {
  const r = argReach(e, reach, 1.5, 7);
  argHit(e, r, mult);
  const dx = (p.x - e.x) * e.f;
  if (e.mhit || (dx > -22 && dx < 22) || dx < -22) e.mt = 9999;
}

// Violence, coil: the blade lashes out far past its length. Only a roll, a jump or distance avoids it (a parry does nothing).
// A coiled Dante is held and takes damage every 24 frames until he mashes attack to cut free: there is no timer that ends it.
function argCoil(e) {
  const reach = 190;
  e.az = { t: 12, tot: 12, reach, a0: -0.04, a1: 0.04, coil: 1 };
  SFX.cast("blood");
  const dx = p.x - e.x;
  const safe = p.inv > 0 || p.y < G - 30 || p.grab || p.hp <= 0 || !((dx * e.f > -8) && Math.abs(dx) < reach + e.w / 2);
  if (safe) { e.mi = 4; e.mt = 0; e.whiff = 1; return; }
  p.grab = { e, coil: 1, t: 0, prog: 0, max: 1e9, gain: 14 * (DIFFS[diff].grabEase || 1), decay: 0.5, taps: 0, pop: 0, tick: 0 };
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0; p.inv = 0;
  SFX.hurt(); sh = Math.max(sh, 6);
  burst(p.x, p.y - 24, 12, "#ff5265");
  say(`The thorned blade coils around you! ${mashAsk()} to break free!`);
}

function stepCoil(g, e) {
  if (e.mv !== "coil") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  const tx = Math.max(8, Math.min(LW - 8, e.x + e.f * 52));
  p.x += (tx - p.x) * 0.14; p.y = Math.min(G, p.y + 5); p.f = -e.f;
  if (g.pop > 0) g.pop--;
  if (tapped()) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, "#ff5265"); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (++g.tick >= 24) { // continuous damage, until Dante escapes
    g.tick = 0;
    hurt(argDm(e, 0.2), 0, { np: 1, kb: 0, inv: 0 });
    p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 0;
    burst(p.x, p.y - 20, 6, "#c22");
    if (p.hp <= 0) { p.grab = null; return 0; }
  }
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vx = -e.f * 4; p.vy = -4; p.hs = 8;
    e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 64; e.wu = 0; e.az = null; // not a parry: he recoils but is not staggered
    e.coilCd = 420;
    say("You cut free of the thorned coil!");
    SFX.parry(); sh = 8; hitstop = 5;
    burst(p.x, p.y - 20, 18, "#ff5265");
    return 0;
  }
  return 1;
}

// Violence, jump slash: one of three aerial lashes. Reach is a circle around him, so it is dodged by rolling or by staying clear.
// A parry still protects Dante but does not stagger or interrupt him (nost): he is mid-air.
function argAirLash(e) {
  const reach = 150, hx = e.x, hy = e.y - 30, tx = p.x, ty = p.y - 22;
  e.az = { t: 9, tot: 9, reach, aim: [tx, ty] };
  SFX.cast("blood"); sh = Math.max(sh, 3);
  if (p.hp > 0 && p.stg <= 0 && Math.hypot(tx - hx, ty - hy) < reach) {
    const parried = p.parry > 0 && p.inv <= 0;
    hurt(argDm(e, 0.7), Math.sign(p.x - e.x) || e.f, { nost: 1, kb: 0.8 });
    if (parried) fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.8, l: 30, c: "#ffd1d8", t: "UNSHAKEN" });
  }
}

const argWave = (e, y, vx, m, rw) => pj.push({ x: e.x + e.f * 16, y, vx, vy: 0, dm: argDm(e, m), l: 190, rw, pk: "blood", ar: 1 });
const argGround = (e, m) => { for (const s of [-1, 1]) pj.push({ x: e.x, y: G - 4, vx: s * 2.6, vy: 0, dm: argDm(e, m), l: 200, rw: 8, pk: "blood", ar: 1 }); };
const argFan = (e, count) => {
  SFX.cast("blood");
  const oy = G - 30, aim = Math.atan2(p.y - 26 - oy, p.x - e.x), sp0 = (count - 1) / 2;
  for (let k = 0; k < count; k++) {
    const a = aim + (k - sp0) * 0.26;
    pj.push({ x: e.x + e.f * 10, y: oy, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, dm: argDm(e, 0.55), l: 170, rw: 9, pk: "blood", ar: 1 });
  }
};
const argSpike = (x, dl, m, e) => pj.push({ x: argClamp(x), y: G - 30, vx: 0, vy: 0, dm: argDm(e, m), l: dl + 42, n: dl + 42, rw: 11, dl, col: 1, pk: "thornroot", ar: 1 }); // n: starting life, for the drawn root's rise
// Violence: one red crescent wave, slashed at Dante. It can be parried back or dodged, like the bolts it replaces.
const argSlash = e => {
  argFx(e, 40); SFX.cast("blood");
  const oy = G - 30, aim = Math.atan2(p.y - 26 - oy, p.x - e.x);
  pj.push({ x: e.x + e.f * 10, y: oy, vx: Math.cos(aim) * 3.2, vy: Math.sin(aim) * 3.2, dm: argDm(e, 0.55), l: 170, rw: 19, pk: "thornarc", ar: 1, box: e.arg === 2 ? 1 : 0 });   // phase 3 keeps its own reach
};

// Phase 2's Wave: the same red slash laid flat. What is drawn is what hurts.
const argFlat = (e, y, vx, m) => pj.push({ x: e.x + e.f * 16, y, vx, vy: 0, dm: argDm(e, m), l: 190, rw: 14, pk: "argflat", ar: 1 });
// Does a phase 2 slash touch Dante? The flat one by its own narrow band, the crescent by the points of its curve.
function argTouch(o) {
  if (o.pk === "argflat") return Math.abs(o.x - p.x) <= 24 && o.y + 5 >= p.y - 40 && o.y - 5 <= p.y;
  const a = Math.atan2(o.vy, o.vx), c = Math.cos(a), s = Math.sin(a);
  for (const ctrl of [21.25, 5.1]) for (let i = 0; i <= 10; i++) {   // outer and inner edge, as in drawProjectile
    const t = i / 10, u = 1 - t, x = 1.45 * (-9.35 * (u * u + t * t) + 2 * u * t * ctrl), y = 1.45 * 17 * (t * t - u * u);
    const wx = o.x + c * x - s * y, wy = o.y + s * x + c * y;
    if (Math.abs(wx - p.x) <= 7 && wy >= p.y - 40 && wy <= p.y) return true;
  }
  return false;
}

// p: pose; fr: frame durations; hit: first strike frame (wind-up frames before it show the "!" marker);
// mv: forward px/frame; sq: per-frame [pose, frame] override; cy: cycle N frames; gap: preferred start distance.
const ARG_M = {
  chop:  { p: "chop", fr: [20, 11, 4, 8, 14], hit: 2, gap: 36, mv: [0, 0, 2.6, 0, 0],
           ev: { 2: e => { argFx(e, 44); argHit(e, 44, 1.1); } } },
  slash: { p: "slash", fr: [18, 9, 4, 5, 13], hit: 2, gap: 48, mv: [-0.7, 0, 2.4, 1.8, 0],
           ev: { 2: e => { e.rr = argReach(e, 56); argFx(e, e.rr); argHit(e, e.rr, 0.95); } }, ft: { 3: e => argHit(e, e.rr || 56, 0.95) } },
  lunge: { p: "thrust", fr: [22, 7, 7, 12], hit: 2, gap: 96, mv: [0, 0, 6.2, 0],
           ev: { 2: e => { SFX.roar(); } }, ft: { 2: e => argHit(e, 34, 1.05) } },
  quake: { p: "chop", fr: [24, 12, 4, 10, 16], hit: 2, gap: 50, mv: [0, 0, 2, 0, 0],
           ev: { 2: e => { argFx(e, 44); argHit(e, 44, 1.0); argGround(e, 0.65); sh = 8; } } },
  backstep: { p: "walk", rev: 1, fr: [4, 4, 4, 4, 4], mv: [-3.4, -3.4, -3, -2.4, -1.6] },
  wave:  { p: "slash", fr: [16, 8, 4, 5, 13], hit: 2, mv: [-0.5, 0, 1.5, 1, 0],
           ev: { 2: e => { argFx(e, 40); SFX.cast("blood"); if (e.arg === 2) { argFlat(e, G - 12, e.f * 3.5, 0.85); argFlat(e, G - 34, e.f * 3.1, 0.6); return; } argWave(e, G - 12, e.f * 3.5, 0.85, 11); if (e.arg > 1) argWave(e, G - 34, e.f * 3.1, 0.6, 9); } } },
  charge: { sq: [["thrust", 0], ["dash", 0], ["slash", 3], ["slash", 4]], cy: { 1: 4 }, fr: [16, 26, 8, 12], hit: 2, lock: 1, gap: 190, mv: [0, 5.6, 1.5, 0],
            ev: { 1: e => SFX.roar(), 2: e => { argFx(e, 52); argHit(e, 52, 1.0); } },
            ft: { 1: e => { if (!e.mhit && Math.abs(p.x - e.x) < 28 && Math.abs(p.y - e.y) < 42) { e.mt = 9999; } } } },
  blink: { sq: [["dash", 1], ["dash", 2], ["cast", 3]], fr: [7, 6, 8], reset: 1,
           ev: { 0: e => { burst(e.x, e.y - 20, 14, e.a); e.hid = 1; },
                 1: e => { e.x = argClamp(p.x - p.f * 50); e.f = Math.sign(p.x - e.x) || 1; e.hid = 0; burst(e.x, e.y - 20, 16, e.a); SFX.telegraph(); } } },
  leapslam: { sq: [["air", 0], ["air", 2], ["chop", 3], ["chop", 4]], fr: [14, 999, 10, 14], hit: 1, air: 1,
              ev: { 1: e => { e.vy = -9.5; e.vx = Math.max(-4.8, Math.min(4.8, (p.x - e.x) / 38)); SFX.roar(); } },
              land: e => { argFx(e, 50); argHit(e, 50, 1.1, 1); argGround(e, 0.7); sh = 9; } },
  crescent: { p: "cast", fr: [16, 10, 8, 14], hit: 2, ev: { 2: e => e.arg >= 2 ? argSlash(e) : argFan(e, 3) } },
  thornsweep: { p: "slash", fr: [16, 8, 4, 6, 12], hit: 2, gap: 64, mv: [-0.8, 0, 2.6, 2, 0],
                ev: { 2: e => { e.rr = argReach(e, 76, 1.45); argFx(e, e.rr); argHit(e, e.rr, 1.0); SFX.cast("blood"); argSpike(e.x + e.f * 60, 14, 0.7, e); argSpike(e.x + e.f * 96, 22, 0.7, e); } },
                ft: { 3: e => argHit(e, e.rr || 76, 1.0) } },
  spin:  { p: "spin", fr: [14, 6, 6, 6, 12], hit: 1, gap: 44, mv: [0, 1.6, 1.6, 1.6, 0],
           ev: { 1: e => { e.mhit = 0; argFx(e, 50); argHit(e, 50, 0.8, 1); },
                 3: e => { e.mhit = 0; argFx(e, 50); argHit(e, 50, 0.8, 1); SFX.cast("blood"); argWave(e, G - 12, e.f * 3.4, 0.6, 9); argWave(e, G - 12, -e.f * 3.4, 0.6, 9); } } },
  thornburst: { p: "cast", fr: [20, 12, 8, 14], hit: 2,
                ev: { 2: e => { SFX.cast("blood"); for (const o of [-62, 0, 62]) argSpike(p.x + o, 44, 0.85, e); } } },
  pull:  { p: "cast", fr: [14, 10, 8, 12], hit: 2, ev: { 1: e => { e.gl = 60; SFX.cast("verse"); } } },
  // Defensive moves (def: 1). Their protection comes from the e.pry / e.dgi counters, which count down on their own.
  parry:  { def: 1, sq: [["parry", 0], ["parry", 1], ["parry", 2]], fr: [3, 12, 16] },
  // Riposte: the follow-up after a successful parry. He steps in and strikes while Dante is still reeling (Violence: two cuts).
  riposte:  { sq: [["slash", 0], ["slash", 1], ["slash", 3], ["slash", 4]], fr: [9, 5, 5, 12], hit: 2, gap: 120, mv: [2.5, 0, 7, 0],
              ev: { 2: e => { argFx(e, 62); argHit(e, 62, 0.9); } }, ft: { 2: e => argHit(e, 62, 0.9) } },
  riposte3: { sq: [["slash", 0], ["slash", 1], ["slash", 3], ["slash", 1], ["slash", 3], ["slash", 4]], fr: [7, 4, 4, 4, 5, 10], hit: 2, gap: 120, mv: [3.2, 1.5, 8, 0, 6, 0], tel: [0, 1],
              ev: { 2: e => { e.rr = argReach(e, 62, 1.5, 7); argFx(e, e.rr); argHit(e, e.rr, 0.8); }, 4: e => { e.mhit = 0; e.rr = argReach(e, 62, 1.5, 7); argFx(e, e.rr); argHit(e, e.rr, 0.8); } },
              ft: { 2: e => argHit(e, e.rr || 62, 0.8), 4: e => argHit(e, e.rr || 62, 0.8) } },
  // Dash Slash (Wrath 10 and Violence): a short wind-up, then he rushes Dante with the blade already swinging. The Violence version is much faster.
  dslash:  { sq: [["slash", 0], ["slash", 1], ["slash", 3], ["slash", 4], ["idle", 0]], fr: [18, 6, 18, 8, 14], hit: 2, lock: 2, gap: 150, mv: [0, 0, 8.5, 2, 0],
             ev: { 2: e => { SFX.roar(); e.afx = 1; burst(e.x, e.y - 14, 8, e.a); }, 3: e => { e.afx = 0; } }, ft: { 2: e => argDash(e, 50, 1.0) } },
  dslash3: { sq: [["slash", 0], ["slash", 1], ["slash", 3], ["slash", 4], ["idle", 0]], fr: [14, 5, 18, 7, 10], hit: 2, lock: 2, gap: 190, mv: [0, 0, 11.5, 2.5, 0],
             ev: { 2: e => { SFX.roar(); e.afx = 1; burst(e.x, e.y - 14, 8, e.a); }, 3: e => { e.afx = 0; } }, ft: { 2: e => argDash(e, 50, 0.95) } },
  // Teleport Slash: he vanishes (a ring marks where he will be) and strikes the instant he reappears beside Dante.
  teleslash:  { sq: [["dash", 1], ["dash", 2], ["slash", 1], ["slash", 2], ["slash", 4], ["idle", 0]], fr: [7, 12, 6, 4, 8, 14], hit: 3, lock: 3, reset: 0,
                ev: { 0: e => { burst(e.x, e.y - 20, 14, e.a); e.hid = 1; SFX.telegraph(); },
                      2: e => { e.x = argClamp(p.x - p.f * 46); e.f = Math.sign(p.x - e.x) || 1; e.hid = 0; burst(e.x, e.y - 20, 16, e.a); },
                      3: e => { e.rr = argReach(e, 54); argFx(e, e.rr); argHit(e, e.rr, 1.0, 1); } }, ft: { 3: e => argHit(e, e.rr || 54, 1.0, 1) } },
  teleslash3: { sq: [["dash", 1], ["dash", 2], ["slash", 1], ["slash", 2], ["slash", 4], ["idle", 0]], fr: [6, 10, 4, 3, 6, 10], hit: 3, lock: 3, reset: 0,
                ev: { 0: e => { burst(e.x, e.y - 20, 14, e.a); e.hid = 1; SFX.telegraph(); },
                      2: e => { e.x = argClamp(p.x - p.f * 46); e.f = Math.sign(p.x - e.x) || 1; e.hid = 0; burst(e.x, e.y - 20, 16, e.a); },
                      3: e => { e.rr = argReach(e, 54); argFx(e, e.rr); argHit(e, e.rr, 0.95, 1); } }, ft: { 3: e => argHit(e, e.rr || 54, 0.95, 1) } },
  // Coil (Violence): a red lane warns of the lash. Dodge only. Mash attack to cut free; the damage never stops until you do.
  coil: { sq: [["slash", 0], ["slash", 1], ["thrust", 2], ["thrust", 3], ["idle", 0]], fr: [40, 10, 6, 9999, 28], hit: 2, lock: 2, hold: 3, gap: 130,
          ev: { 2: e => argCoil(e) } },
  // Jump Slash (Violence): he leaps and hovers, lashing three times with the extended blade. A parry does not stagger him.
  jumpslash: { sq: [["air", 0], ["air", 1], ["slash", 0], ["slash", 2], ["slash", 1], ["slash", 3], ["slash", 0], ["slash", 2], ["air", 3]], fr: [16, 12, 18, 8, 16, 8, 16, 10, 9999],
               tel: [0, 2, 4, 6], lock: 8, air: 8, gap: 200,
               ev: { 1: e => { SFX.roar(); e.hov = 1; e.hy = G - 78; burst(e.x, G - 6, 12, e.a); },
                     3: e => argAirLash(e), 5: e => argAirLash(e), 7: e => argAirLash(e),
                     8: e => { e.hov = 0; e.vy = 1.5; } },
               land: e => { sh = Math.max(sh, 6); SFX.land(); burst(e.x, G - 4, 12, e.a); } },
  dodge:  { def: 1, sq: [["air", 1], ["air", 2], ["air", 3], ["idle", 0]], fr: [4, 5, 5, 6], mv: [-5, -4.5, -3, 0] },
  vanish: { def: 1, sq: [["dash", 1], ["dash", 2], ["cast", 3]], fr: [3, 3, 8],
            ev: { 0: e => { burst(e.x, e.y - 20, 14, e.a); e.hid = 1; },
                  1: e => { e.x = argClamp(p.x - p.f * 48); e.f = Math.sign(p.x - e.x) || 1; e.hid = 0; burst(e.x, e.y - 20, 16, e.a); } } }
};

const ARG_C = [null,
  [["chop", "slash"], ["lunge", "chop"], ["slash", "backstep", "wave"], ["chop", "chop", "quake"], ["lunge", "slash", "quake"]],
  [["slash", "chop", "wave"], ["blink", "chop", "slash"], ["charge", "chop"], ["leapslam", "crescent"], ["wave", "lunge", "slash"], ["crescent", "blink", "slash", "chop"],
   ["dslash", "slash"], ["teleslash", "chop"], ["wave", "dslash"], ["dslash", "teleslash"]],
  [["pull", "lunge", "spin"], ["crescent", "blink", "thornsweep"], ["leapslam", "thornburst"], ["chop", "chop", "spin"], ["thornburst", "charge", "slash"], ["blink", "spin", "thornsweep", "quake"], ["slash", "thornsweep", "backstep", "crescent"],
   ["dslash3", "spin"], ["teleslash3", "thornsweep"], ["teleslash3", "dslash3"], ["dslash3", "crescent"], ["jumpslash"], ["jumpslash", "teleslash3"], ["coil"], ["teleslash3", "coil"]]
];
const ARG_FAR = new Set(["wave", "crescent", "charge", "blink", "leapslam", "pull", "thornburst", "lunge", "riposte", "riposte3", "dslash", "dslash3", "teleslash", "teleslash3", "jumpslash", "coil"]);

// ----- Argenti's defence: he dodges and parries Dante's swings (Wrath 10 and Violence) -----
// The player's hit lands 7 frames after the swing starts, so Argenti must react inside that window. How fast and how often is per phase:
//   chance: per swing; combo: extra chance on a combo follow-up (he reads the rhythm); parry: share of reactions that are parries;
//   delay: [min, spread] frames before he reacts (Violence reacts almost instantly, so it almost never misses the window);
//   cdP / cdD: cooldown of parry / dodge; lock: gap after any defence; lim: defences before he tires; tired: frames he cannot defend after that;
//   margin: how far outside the swing's reach he still reads it; stance: frames the parry is live; rip: chance to riposte after a parry.
// Anti-spam: only from neutral (never mid-attack or staggered), once per swing, the cooldowns and the tiredness limit above, a grace period at the start,
// and every protection is a short counter that ticks down by itself, so a defence can never get stuck on.
const ARG_DEF = [null, null,
  { chance: 0.6, combo: 0.12, parry: 0.6, delay: [3, 4], cdP: 95, cdD: 75, lock: 40, lim: 3, tired: 150, margin: 6, stance: 14, rip: 0.5, stagger: 60, ripRec: 12, ripMoves: ["riposte"] },
  { chance: 0.74, combo: 0.16, parry: 0.65, delay: [1, 2], cdP: 66, cdD: 54, lock: 28, lim: 3, tired: 120, margin: 20, stance: 12, rip: 0.8, stagger: 60, ripRec: 10, ripMoves: ["riposte3"] }
];
const ARG_DEF_K = { easy: 0.6, normal: 1, hard: 1.1, extreme: 1.2 };

const argNeutral = e => !e.mv && !(e.stagger > 0) && e.y >= G && !e.hid && !e.vy;

// Would Dante's current swing reach Argenti (give or take margin)?
function argThreat(e, margin, plunge) {
  const w = p.w, reach = plunge ? w.r + 24 : p.atkDir === "up" ? w.r + 8 : w.r + (p.combo === 2 ? 10 : 0), dx = (e.x - p.x) * p.f;
  if (plunge) return Math.abs(e.x - p.x) < reach + e.w / 2 + margin;
  const horiz = dx > -6 - margin && dx < reach + e.w / 2 + margin;
  const vert = p.atkDir === "up" ? (e.y - e.h < p.y + 8 && e.y > p.y - 90) : Math.abs(e.y - p.y) < 40;
  return horiz && vert;
}

function argDefStart(e, kind) {
  const D = ARG_DEF[e.arg];
  if (!D || !kind || !argNeutral(e) || e.dfc > 0 || e.tire > 0) return;
  if (kind === "parry") { e.pry = D.stance; e.dfcP = D.cdP; e.pfx = D.stance + (e.arg === 3 ? 24 : 12); argBegin(e, "parry"); } // pfx: how long the parry tell stays on screen
  else { e.dgi = 11; e.dfcD = D.cdD; argBegin(e, e.arg === 3 ? "vanish" : "dodge"); }
  e.dfc = D.lock; e.dfT = 0; e.dfn = (e.dfn || 0) + 1;
  if (e.dfn >= D.lim) { e.tire = D.tired; e.dfn = 0; } // worn out: Dante gets a clean window
}

// Called every frame from stepArg. Counters tick here, then he decides whether to react to a new swing.
function argDefenseThink(e) {
  const D = ARG_DEF[e.arg];
  if (!D) return;
  if (e.pfx > 0) e.pfx--;
  if (e.pry > 0) e.pry--;
  if (e.dgi > 0) e.dgi--;
  if (e.dfc > 0) e.dfc--;
  if (e.dfcP > 0) e.dfcP--;
  if (e.dfcD > 0) e.dfcD--;
  if (e.tire > 0) e.tire--;
  if (++e.dfT > 300) e.dfn = 0;   // a calm spell resets the count
  if (e.rqT >= 0) {                 // a reaction is pending: count down, then act if it is still allowed
    if (--e.rqT <= 0) { const k = e.rqK; e.rqT = -1; if (p.atk > 5 || p.plunge) argDefStart(e, k); }
    return;
  }
  if (!argNeutral(e) || e.dfc > 0 || e.tire > 0 || p.hp <= 0) return;
  const plunge = !!(p.plunge && p.y < G), aid = p.aid | 0;
  if (aid === e.seen || !(plunge || p.atk > 5)) return;   // nothing new, or the swing has already landed
  e.seen = aid;                                            // one decision per swing, whatever it is
  if (!argThreat(e, D.margin, plunge)) return;
  let ch = D.chance * (ARG_DEF_K[diff] ?? 1);
  if (p.comboT > 0 && p.combo > 0 && !plunge) ch += D.combo;
  if (R() >= Math.min(0.95, ch)) return;
  const canP = e.dfcP <= 0 && !plunge, canD = e.dfcD <= 0;
  let kind = plunge ? "dodge" : e.arg === 3 ? (p.combo === 2 && canD ? "dodge" : "parry") : (R() < D.parry ? "parry" : "dodge");
  if (kind === "parry" && !canP) kind = canD ? "dodge" : 0;
  else if (kind === "dodge" && !canD) kind = canP ? "parry" : 0;
  if (!kind) return;
  e.rqK = kind; e.rqT = D.delay[0] + ((R() * (D.delay[1] + 1)) | 0);
  if (e.rqT <= 0) { e.rqT = -1; argDefStart(e, kind); }
}

// Called from resolveAttack when Dante's swing connects with Argenti. Returns 1 if he took no damage.
function argBlock(e, plunge) {
  if (e.dgi > 0) {
    fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.8, l: 28, c: e.a, t: "DODGED" });
    burst(e.x, e.y - 20, 6, e.a);
    return 1;
  }
  if (e.pry > 0 && !plunge) {
    const D = ARG_DEF[e.arg];
    e.pry = 0; e.dgi = 0; e.mv = 0; e.wu = 0; e.hid = 0; e.am = "guard"; e.af = 1;
    // Dante's swing is knocked aside and he is staggered for 1 second (D.stagger). Argenti waits out that stagger plus a reaction beat before any follow-up (ripRec).
    // While Dante is reeling nothing of Argenti's can touch him: his own spikes, waves and fans in the air are swept away, and no move starts until he recovers (p.stg).
    p.stg = D.stagger + 2;
    if (pj.some(o => o.ar)) { for (const o of pj) if (o.ar && o.dl !== 0) burst(o.x, o.y, 3, e.a); pj = pj.filter(o => !o.ar); }
    p.atk = 0; p.combo = 0; p.comboT = 0; p.hitDone = 1; p.cd = Math.max(p.cd, D.stagger);
    p.hs = Math.max(p.hs, D.stagger); p.vx = -p.f * 3.4; p.vy = -2;
    sh = Math.max(sh, 5); hitstop = Math.max(hitstop, 3);
    burst((e.x + p.x) / 2, e.y - 24, 14, "#ffffff"); burst(e.x, e.y - 24, 6, e.a);
    fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.9, l: 34, c: "#ffffff", t: "PARRIED!" });
    SFX.parry();
    e.rec = Math.max(e.rec, D.ripRec);   // a beat after Dante recovers, so whatever follows (a riposte or his next move) can always be avoided
    e.cmb = [...D.ripMoves]; e.cn = 0; e.ripQ = 1; // a successful parry always earns a follow-up strike, and it lands on the staggered Dante
    return 1;
  }
  return 0;
}

function argPick(e, ad) {
  let pool = ARG_C[e.arg].map((c, i) => i).filter(i => i !== e.lc && !(e.coilCd > 0 && ARG_C[e.arg][i].includes("coil")) && !(e.jsCd > 0 && ARG_C[e.arg][i].includes("jumpslash")));
  if (ad > 150) { const far = pool.filter(i => ARG_FAR.has(ARG_C[e.arg][i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...ARG_C[e.arg][e.lc]];
}

function argBegin(e, name) {
  const M = ARG_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.mhit = 0; e.chain = e.cn > 0; e.rr = 0;
  e.ripOn = e.ripQ ? 1 : 0; e.ripQ = 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (name === "jumpslash") e.jsCd = 300;
  if (name === "coil") e.coilCd = 420;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function argEnd(e, M) {
  if (M.def) { e.mv = 0; e.wu = 0; e.hid = 0; return; } // a defensive move never touches the combo or rest bookkeeping
  e.mv = 0; e.wu = 0; e.hid = 0; e.afx = 0; e.hov = 0; e.ripOn = 0;
  e.cn = M.reset ? 0 : (e.cn || 0) + 1;
  if (!e.cmb.length) {
    e.cn = 0;
    e.rec = Math.round([0, 52, 36, 24][e.arg] * 0.9 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown);
  }
}

function argMove(e, dx, ch) {
  const M = ARG_M[e.mv], i = e.mi, hit = M.hit || 0, air = M.air === i, tel = M.tel ? M.tel.includes(i) : i < hit, held = M.hold === i;
  const dur = air ? 9999 : held ? ((p.grab && p.grab.e === e) ? 1e9 : 0) : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && tel ? 0.72 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq ? M.sq[i] : [M.p, M.rev ? M.fr.length - 1 - i : i];
  e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = (e.mt / 5 | 0) % M.cy[i];
  if (air) { e.am = "air"; e.af = e.vy < -3 ? 1 : e.vy < 3 ? 2 : 3; }
  if (e.arg >= 2 && e.mv === "crescent") { e.am = "slash"; e.af = [0, 1, 3, 4][i]; } // Violence swings the blade for it
  e.wu = tel ? 2 : 0;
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
  e.asp = [0, 1, 0.84, 0.72][e.arg] * 0.9 * (e.rg ? 0.88 : 1); // Argenti's attacks run ~10% faster than the base tables
  if (e.az && --e.az.t <= 0) e.az = null;
  if (e.coilCd > 0) e.coilCd--;
  if (e.jsCd > 0) e.jsCd--;
  argTalk(e);
  if (e.hov) { // jump slash: he hangs in the air, drifting over Dante
    e.y += (e.hy - e.y) * 0.18; e.vy = 0;
    e.x = argClamp(e.x + Math.max(-1.8, Math.min(1.8, (p.x - e.x) * 0.05)));
  } else if (e.vy || e.y < G) {
    e.vy += 0.5; e.y += e.vy; e.x = argClamp(e.x + (e.vx || 0));
    if (e.y >= G) {
      e.y = G; e.vy = 0; e.vx = 0;
      const M = e.mv && ARG_M[e.mv];
      if (M && M.air === e.mi) { if (M.land) M.land(e); e.mt = 9999; }
    }
  }
  argDefenseThink(e);
  if (e.mv) { argMove(e, dx, ch); return; }
  if (p.stg > 0 && !e.ripQ) { e.wu = 0; e.f = Math.sign(dx) || 1; e.am = "idle"; e.af = (e.bt / 12 | 0) % 4; return; } // Dante is reeling from the parry: no new move until he has recovered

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
function midInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 56;
  staggerBoss(e, d);
  say("Parried! Midas's flurry is broken!");
}

// Punch number idx (0-based). Only the first `parryN` punches can be parried; later ones ignore the parry window.
function midPunch(e, idx, parryN, mult) {
  const dx = p.x - e.x;
  burst(e.x + e.f * 30, e.y - 34, 3, "#ffe07a");
  if ((dx * e.f > -8) && Math.abs(dx) < 48 + e.mid * 4 + e.w / 2 && Math.abs(p.y - e.y) < 50) {
    const canParry = idx < parryN, parried = canParry && p.parry > 0 && p.inv <= 0 && p.hp > 0;
    hurt(midDm(e, mult), Math.sign(dx) || e.f, { np: !canParry, kb: 0.35, inv: 3 });
    if (parried) midInterrupt(e, midDm(e, mult));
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
const MID_FIST = [0, 19, 23];   // how far ahead of him the fists strike the floor, by form
const midWaves = (e, m, spd) => { const x = midClamp(e.x + e.f * MID_FIST[e.mid]); for (const s of [-1, 1]) pj.push({ x, y: G - 4, vx: s * spd, vy: 0, dm: midDm(e, m), l: 200, rw: 8, pk: "goldwave" }); };
const midSpike = (e, x, dl, m) => pj.push({ x: midClamp(x), y: G - 30, vx: 0, vy: 0, dm: midDm(e, m), l: 32, rw: 11, dl, col: 1, pk: "goldspike" });

function midGrab(e) {
  const dx = p.x - e.x;
  if (dx * e.f > -10 && Math.abs(dx) < 58 + e.w / 2 && Math.abs(p.y - e.y) < 40 && p.inv <= 0 && p.hp > 0 && !p.grab) {
    p.grab = { e, t: 0, prog: 0, max: 190, gain: 14 * (DIFFS[diff].grabEase || 1), decay: 0.55, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    SFX.hurt(); SFX.roar(); sh = 8; hitstop = 5;
    burst(p.x, p.y - 20, 12, "#ffe07a");
    say(`Seized! ${mashAsk()} to break free!`);
  } else { e.mi = 3; e.mt = 0; e.whiff = 1; }
}

// Cleopatra's snare: Dante is reeled in, hauled up, and cleSlam drops him. No mashing; parry or dodge the lash, or stagger her to break free.
function stepSnare(g, e) {
  if (e.mv !== "snare") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  const hx = Math.max(8, Math.min(LW - 8, e.x + e.f * 34));
  if (e.mi <= 2) { p.x += (hx - p.x) * 0.16; p.y = G; }
  else if (e.mi === 3) { p.x = hx; p.y = e.du - e.mt <= 4 ? Math.min(G, p.y + 9) : Math.max(G - 36, p.y - 2.5); }   // hauled up, then down with the whip
  else { p.x = hx; p.y = Math.min(G, p.y + 6); }
  p.f = -e.f;
  return 1;
}

// Cleopatra's seduction: mash attack to fill the meter. If the timer runs out she kills him instantly.
function stepCharm(g, e) {
  if (e.mv !== "seduce") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0; p.y = G;
  p.f = Math.sign(e.x - p.x) || 1;
  const tx = e.x - e.f * 44, d = tx - p.x;
  p.x += Math.sign(d) * Math.min(0.5, Math.abs(d)); // drawn slowly toward her
  if (g.pop > 0) g.pop--;
  if (tapped()) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, "#ff7ab8"); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vx = -e.f * 4; p.vy = -4; p.hs = 8;
    e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 70; e.wu = 0; // not a parry: she recoils (rec) but is not staggered
    say("You shake off her spell!");
    SFX.parry(); sh = 8; hitstop = 5;
    burst(p.x, p.y - 20, 18, "#ff7ab8");
    return 0;
  }
  if (g.t >= g.max) { cleKill(e); return 0; }
  return 1;
}

// Called every frame from stepP while Dante is held. Returns 1 while he stays held (input is consumed by the escape mini-game).
function stepGrab() {
  const g = p.grab, e = g.e;
  if (!e || e.dead || p.hp <= 0 || e.stagger > 0) { p.grab = null; p.hidden = 0; return 0; }
  g.t++;
  if (g.npc) return stepNpcGrab(g, e);
  if (g.min) return stepMinGrab(g, e);
  if (g.cer) return stepCerGrab(g, e);
  if (g.fur) return stepFurGrab(g, e);
  if (g.mal) return stepMalGrab(g, e);
  if (g.ant) return stepAntGrab(g, e);
  if (g.judge) return stepJudge(g, e);
  if (g.snare) return stepSnare(g, e);
  if (g.coil) return stepCoil(g, e);
  if (g.sed) return stepCharm(g, e);
  p.x = Math.max(8, Math.min(LW - 8, e.x + e.f * 32)); p.y = G - 12; p.vx = 0; p.vy = 0; p.f = -e.f;
  p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  if (g.pop > 0) g.pop--;
  if (tapped()) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, "#ffe07a"); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.t % 60 === 0) { hurt(midDm(e, 0.12), 0, { np: 1, kb: 0, inv: 0 }); p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 0; }
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vx = -e.f * 4.2; p.vy = -4.5; p.hs = 8;
    e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 60; e.wu = 0; // not a parry: he recoils (rec) but is not staggered
    say("You tear free of Midas's grip!");
    SFX.parry(); sh = 8; hitstop = 5;
    burst(p.x, p.y - 20, 18, "#ffe07a");
    return 0;
  }
  if (g.t >= g.max) {
    // Failing to resist: Midas turns Dante to solid gold and he dies at once (rendered as a gold statue, see dGoldStat)
    p.grab = null; p.inv = 0; p.vx = 0; p.vy = 0; p.y = G; goldStat = 1;
    say("Midas turns you to solid gold!");
    SFX.hurt(); SFX.roar(); sh = 12; hitstop = 6;
    burst(p.x, p.y - 24, 34, "#ffe07a"); burst(p.x, p.y - 12, 16, "#e0b030");
    hitless = 0; streak = 0;
    p.hp = 0; STATS.deaths++; saveMeta(); deadT = 0; st = "dead";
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
  punch4: { sq: [["punch", 6], ["punch", 7], ["punch", 8], ["punch", 9], ["punch", 10], ["punch", 11], ["punch", 12], ["punch", 13], ["punch", 5]], snap: 1,
    fr: [22, 5, 10, 5, 10, 5, 10, 5, 14], hit: 1, gap: 46, mv: [0, 1.26, 0, 1.26, 0, 1.26, 0, 1.26, 0],
    ev: { 1: e => midPunch(e, 0, 1, 0.4), 3: e => midPunch(e, 1, 1, 0.4), 5: e => midPunch(e, 2, 1, 0.4), 7: e => midPunch(e, 3, 1, 0.4) } },
  slam: { sq: [["slam", 0], ["slam", 1], ["slam", 4], ["slam", 5], ["slam", 2], ["slam", 3]], snap: 1,
    fr: [18, 10, 3, 3, 6, 20], hit: 4, gap: 50,
    ev: { 4: e => { midFx(e, 58); midHit(e, 58, 1.0, 1); midWaves(e, 0.65, 2.4); sh = 8; } } },
  // Phase 2: several gold chunks in two volleys (parryable)
  goldvolley: { sq: [["volley", 0], ["volley", 1], ["volley", 2], ["volley", 3], ["volley", 2], ["volley", 3], ["volley", 4]], fr: [18, 10, 8, 9, 8, 9, 14], hit: 3,
    ev: { 1: e => { SFX.cast("coin"); burst(e.x + e.f * 20, G - 3, 14, "#ffe07a"); }, 3: e => midFan(e, 3, 0.5), 5: e => midFan(e, 4, 0.45) } },
  // Phase 2: six faster punches; the first two can be parried and either parry breaks the rest
  punch6: { sq: [...Array.from({ length: 12 }, (_, i) => ["punch", 8 + i]), ["punch", 7]], snap: 1,   // phase 2 runs at 0.78 speed, so these come to about 9 and 5 ticks
    fr: [14, 6, 11, 6, 11, 6, 11, 6, 11, 6, 11, 6, 14], hit: 1, gap: 50, mv: [0, 0.64, 0, 0.64, 0, 0.64, 0, 0.64, 0, 0.64, 0, 0.64, 0],
    ev: { 1: e => midPunch(e, 0, 2, 0.3), 3: e => midPunch(e, 1, 2, 0.3), 5: e => midPunch(e, 2, 2, 0.3), 7: e => midPunch(e, 3, 2, 0.3), 9: e => midPunch(e, 4, 2, 0.3), 11: e => midPunch(e, 5, 2, 0.3) } },
  slam6: { sq: [["slam", 0], ["slam", 1], ["slam", 4], ["slam", 5], ["slam", 2], ["slam", 3]], snap: 1,
    fr: [10, 6, 3, 3, 6, 14], hit: 4, gap: 56,
    ev: { 4: e => { midFx(e, 66); midHit(e, 66, 1.05, 1); midWaves(e, 0.7, 3.0); midSpike(e, p.x, 34, 0.8); midSpike(e, p.x + e.f * 54, 46, 0.8); sh = 10; } } },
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
    else {
      e.mi = i + 1; e.mt = 0;
      if (M.snap) [e.am, e.af] = M.sq[e.mi];
      if (M.ev && M.ev[e.mi]) M.ev[e.mi](e);
    }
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

// ===== Homer: bespoke staff / storm / fire AI (Limbo 5) =====
// Table-driven like Virgil and Cleopatra. A blind old poet who fights from mid range.
// Moves: staff (three-hit combo, parryable and dodgeable), bolt (lightning from above on a visible marker: dodge only, electrocutes for 1s),
// fire (three thrown fireballs, parryable) and summon (projectile-throwing Rime Shade wraiths).
const homClamp = x => Math.max(28, Math.min(LW - 28, x));
const homDm = (e, m) => e.dm * m;
const HOM_GOLD = "#ffe36a";

function homInit(e) {
  Object.assign(e, { hom: 1, w: 24, h: 56, mv: 0, cmb: [], cn: 0, rec: 90, am: "idle", af: 0, apT: 0, lc: -1, chain: 0, sumCd: 480 });
}

// a minion that is still alive or about to rise
const homKids = () => en.filter(o => o.minion === "homer" && !o.dead).length + portals.filter(pt => pt.mn === "homer").length;

// A parried blow breaks the combo and staggers him.
function homInterrupt(e, d) {
  staggerBoss(e, d);
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 50;
  say("Parried! Homer’s staff glances off your guard!");
}

// Attack 1: one blow of the staff. `last` is the heavy third strike. Dodge it (roll i-frames or distance) or parry it.
function homStrike(e, reach, mult, kb, last) {
  sh = Math.max(sh, last ? 8 : 3); SFX.land();
  burst(e.x + e.f * Math.min(reach, 48), e.y - 8, last ? 12 : 6, "#b9a58a");
  const dx = p.x - e.x;
  if ((dx * e.f > -8) && Math.abs(dx) < reach + e.w / 2 && Math.abs(p.y - e.y) < 36 && p.hp > 0) {
    const parried = p.parry > 0 && p.inv <= 0;
    hurt(homDm(e, mult), Math.sign(dx) || e.f, { kb, inv: last ? 45 : 4 });
    if (parried) homInterrupt(e, homDm(e, mult));
  }
}

// Attack 2: a marker appears under Dante, tracks him for a moment, locks, then lightning falls. Cannot be parried.
// A hit electrocutes him: he is stunned for 1 second (p.hs / p.shock). He is protected for that second, so it costs time, not a chain of hits.
function homBolt(e, idx) {
  if (idx >= (e.rg ? 2 : 1)) return;
  SFX.cast("thunder");
  pj.push({ x: Math.max(20, Math.min(LW - 20, p.x)), y: G - 30, vx: 0, vy: 0, dm: homDm(e, 1.1), l: 18, rw: 11, dl: idx ? 42 : 54, col: 1, np: 1, fol: 1, stun: 60, pk: "hbolt", hm: 1 });
  burst(e.x + e.f * 16, e.y - 66, 10, HOM_GOLD);
}

function shockPlayer(frames) {
  p.hs = Math.max(p.hs, frames); p.shock = frames;
  p.vx = 0; if (p.y >= G) p.vy = 0;
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0;
  p.inv = Math.max(p.inv, frames + 14);
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 5);
  burst(p.x, p.y - 24, 22, HOM_GOLD);
  fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.8, l: 50, c: HOM_GOLD, t: "ELECTROCUTED!" });
  say("Lightning stuns you!");
}

// Attack 3: a fireball from the free hand, aimed at Dante's chest. Parry reflects it back at him.
function homFire(e, idx) {
  SFX.cast("flame");
  const ox = e.x + e.f * 26, oy = G - 34, spd = e.rg ? 3.5 : 3.0;
  const ty = p.y - 26 + (idx === 1 ? 14 : idx === 2 ? -8 : 0);
  const a = Math.atan2(ty - oy, p.x + p.vx * 6 - ox);
  pj.push({ x: ox, y: oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dm: homDm(e, 0.6), l: 210, rw: 9, pk: "flame", hm: 1 });
  burst(ox, oy, 8, "#ff8a2a");
}

// Summon: Rime Shade wraiths (they throw chilling bolts and keep their distance) rise from the mist beside him.
function homSummon(e) {
  const cap = e.rg ? 3 : 2, c = Math.max(0, cap - homKids());
  SFX.roar();
  burst(e.x, e.y - 40, 18, HM_C.soul);
  for (let k = 0; k < c; k++) {
    const side = k % 2 ? 1 : -1;
    portals.push({ x: homClamp(e.x + side * (95 + (k >> 1) * 55)), t: 40, ty: "wraith", vi: 1, mn: "homer" });
  }
  if (c) say("Homer calls the shades of Limbo!");
}

// tel: frames that show the "!" warning; lock: he faces Dante until this frame; mv: forward px per frame
const HOM_M = {
  staff:  { p: "smack", fr: [22, 5, 12, 5, 18, 6, 10, 20], tel: [0, 2, 4], lock: 5, gap: 64, mv: [0, 2.2, 0, 2.2, 0, 2.6, 0, 0],
            ev: { 1: e => homStrike(e, 54, 0.6, 0.5, 0), 3: e => homStrike(e, 54, 0.6, 0.5, 0), 5: e => homStrike(e, 62, 1.0, 1.0, 1) } },
  bolt:   { p: "bolt", fr: [24, 14, 16, 16, 24], tel: [0, 1], lock: 2, ev: { 0: e => { SFX.telegraph(); burst(e.x, e.y - 50, 8, HOM_GOLD); }, 1: e => homBolt(e, 0), 2: e => homBolt(e, 1) } },
  fire:   { p: "fire", fr: [24, 10, 6, 8, 12, 6, 8, 12, 6, 22], tel: [0, 1, 4, 7], lock: 7, ev: { 0: e => SFX.telegraph(), 2: e => homFire(e, 0), 5: e => homFire(e, 1), 8: e => homFire(e, 2) } },
  summon: { p: "summon", fr: [26, 16, 18, 14, 24], tel: [0], lock: 1, ev: { 0: e => SFX.telegraph(), 1: e => { sh = Math.max(sh, 6); SFX.land(); burst(e.x + e.f * 14, G - 4, 14, HM_C.soul); }, 2: e => homSummon(e) } }
};

const HOM_C = [["staff"], ["staff"], ["bolt"], ["fire"], ["fire", "bolt"], ["staff", "bolt"], ["bolt", "staff"], ["fire", "staff"]];
const HOM_CR = [["bolt", "fire"], ["fire", "bolt", "staff"], ["staff", "fire"]]; // added once enraged (< 40% HP)
const HOM_NEAR = new Set(["staff"]);

function homPick(e, ad) {
  if (e.sumCd <= 0 && homKids() < (e.rg ? 3 : 2)) { e.sumCd = e.rg ? 600 : 840; return ["summon"]; }
  const all = e.rg ? [...HOM_C, ...HOM_CR] : HOM_C;
  let pool = all.map((c, i) => i).filter(i => i !== e.lc);
  const near = pool.filter(i => HOM_NEAR.has(all[i][0])), far = pool.filter(i => !HOM_NEAR.has(all[i][0]));
  if (ad < 90 && near.length) pool = near; else if (ad > 170 && far.length) pool = far;
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}

function homBegin(e, name) {
  const M = HOM_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.tel) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function homEnd(e) {
  e.mv = 0; e.wu = 0;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(56 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown); }
}

function homMove(e, dx, ch) {
  const M = HOM_M[e.mv], i = e.mi;
  const dur = Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i === 0 ? 0.8 : 1)));
  if (i < (M.lock ?? 0)) e.f = Math.sign(dx) || e.f;
  e.am = M.p; e.af = i;
  e.wu = M.tel && M.tel.includes(i) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = homClamp(e.x + e.f * v * ch);
  if (e.mv === "bolt" && i >= 1 && i <= 2 && e.bt % 5 === 0) burst(e.x + e.f * 12, e.y - 68 + R() * 6, 2, HOM_GOLD);
  if (e.mv === "fire" && M.tel.includes(i) && e.bt % 4 === 0) burst(e.x + e.f * 14, e.y - 28, 2, "#ff8a2a");
  if (e.mv === "summon" && i >= 2 && i <= 3 && e.bt % 5 === 0) burst(e.x - e.f * 14 + (R() - 0.5) * 8, e.y - 48 - R() * 10, 2, HM_C.soul);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) homEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepHom(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.86 : 1;
  if (e.sumCd > 0) e.sumCd--;
  if (e.mv) { homMove(e, dx, ch); return; }

  e.wu = 0; e.f = Math.sign(dx) || 1;
  const walkSp = e.sp * 0.95 * ch;
  if (e.rec > 0) {
    e.rec--;
    // a slow shuffle toward Dante when he is far; otherwise he stands and leans on the staff
    if (ad > 200) { e.x = homClamp(e.x + e.f * walkSp * 0.8); e.am = "walk"; e.af = (e.bt / 8 | 0) % 6; return; }
    e.am = "idle"; e.af = (e.bt / 11 | 0) % 6;
    return;
  }
  if (!e.cmb.length) { e.cmb = homPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = HOM_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 140) {
    e.x = homClamp(e.x + e.f * walkSp * 1.15); e.am = "walk"; e.af = (e.bt / 6 | 0) % 6;
    return;
  }
  e.apT = 0; e.cmb.shift();
  homBegin(e, nm);
  homMove(e, dx, ch);
}

// ===== Cleopatra: bespoke whip AI (Lust 5) =====
// Table-driven like Virgil/Midas. Moves: whiplash (mid-range crack, parryable), snare (lash catches Dante and slams him; dodge or parry the lash),
// aspstrike (a serpent along the floor that rears and bites; no parry, faster on harder difficulties) and seduce (belly dance: mash attack to resist or she kills him).
const cleClamp = x => Math.max(28, Math.min(LW - 28, x));
const cleDm = (e, m) => e.dm * m;

function cleInit(e) {
  Object.assign(e, { cle: 1, w: 22, h: 58, mv: 0, cmb: [], cn: 0, rec: 60, am: "idle", af: 0, apT: 0, lc: -1, chain: 0, mhit: 0, whiff: 0, wz: 0, sedCd: 480 });
}

// A parried lash recoils on her and breaks whatever she was doing.
function cleInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 56;
  e.snk = null; staggerBoss(e, d);
  say("Parried! Cleopatra’s whip recoils!");
}

// What she says, at the start of a wind-up. Snare and Seduce always speak; the others now and then, 6 s apart at least.
const CLE_SAY = { whiplash: ["Kneel.", "Mind your manners."], snare: ["Come here.", "Closer, my dear."], aspstrike: ["Taste what I tasted.", "My little one is hungry."],
  seduce: ["Look at me. Only me.", "Stay with me a while."], rage: ["I am still a queen!"], kill: ["You were never my king."] };
function cleLine(e, k) {
  if (!CLE_SAY[k]) return;
  if ((k === "whiplash" || k === "aspstrike") && (tm - (e.lineAt ?? -1e9) < 360 || R() < 0.5)) return;
  const pool = CLE_SAY[k].filter(t => t !== e.lastLine), t = pool.length ? pool[(R() * pool.length) | 0] : CLE_SAY[k][0];
  e.line = { t, at: tm, until: tm + 120 }; e.lastLine = t; e.lineAt = tm;
}
const cleKilled = e => { if (p.hp <= 0) cleLine(e, "kill"); };

// One horizontal stroke of the whip at mid range. It can be parried or dodged.
function cleCrack(e, reach, mult, kb, inv) {
  SFX.cast("blood");
  const dx = p.x - e.x;
  if ((dx * e.f > -8) && Math.abs(dx) < reach + e.w / 2 && Math.abs(p.y - e.y) < 34) {
    const parried = p.parry > 0 && p.inv <= 0 && p.hp > 0;
    hurt(cleDm(e, mult), Math.sign(dx) || e.f, { kb, inv });
    if (parried) cleInterrupt(e, cleDm(e, mult)); else cleKilled(e);
  }
}

// Asp Strike: the lash hits the floor and a serpent runs from it. It cannot be parried: leap it as it runs, or dash off when it rears.
const ASP_DMG = 2.25, ASP_SPD = 3.4;   // the old four-lash combo's damage in one bite
function cleAsp(e) {
  const x = e.x + e.f * 46;
  e.snk = { x, f: e.f, st: "race", t: 0, hit: 0 };
  SFX.cast("blood"); sh = Math.max(sh, 4); burst(x, G - 4, 14, "#b8ff5a");
  if (Math.abs(p.x - x) < 22 || (p.x - e.x) * e.f > 0 && (p.x - x) * e.f < 0) e.snk.x = p.x - e.f * 16;   // he stands inside the lash: it comes up at him, rearing first
}
function cleSerpent(e, ch) {
  const s = e.snk, quick = 1 / (DIFFS[diff].attackCooldown || 1); s.t++;
  if (s.st === "race") {
    s.x += s.f * ASP_SPD * quick * ch;
    const ahead = (p.x - s.x) * s.f;
    if (p.y >= G - 6 && ahead <= 22 && ahead > -12) { s.st = "rear"; s.t = 0; SFX.hiss(); }
    else if (ahead < -90 || s.t > 180 || s.x < 0 || s.x > LW) e.snk = null;   // leapt: it runs on and is lost
  } else if (s.st === "rear") {
    if (s.t >= Math.max(14, Math.round(22 / quick))) { s.st = "strike"; s.t = 0; SFX.swing("scythe"); }
  } else {
    const dx = (p.x - s.x) * s.f;
    if (!s.hit && s.t <= 6 && dx > -14 && dx < 32 && p.y > G - 56 && p.inv <= 0 && p.hp > 0) { s.hit = 1; hurt(cleDm(e, ASP_DMG), s.f, { np: 1, kb: 1 }); cleKilled(e); }
    if (s.t >= 15) e.snk = null;
  }
}

// Attack 2, first half: the lash flies out. A grounded, un-rolling Dante is caught and reeled in; a parry makes her recoil.
function cleSnare(e) {
  const reach = 128;
  e.wz = { t: 10, tot: 10, reach, a0: -0.12, a1: 0.1 };
  SFX.cast("blood");
  const dx = p.x - e.x;
  if (!((dx * e.f > -8) && Math.abs(dx) < reach + e.w / 2 && Math.abs(p.y - e.y) < 34 && p.hp > 0 && !p.grab)) { e.mi = 5; e.mt = 0; e.whiff = 1; return; }
  if (p.inv > 0) { e.mi = 5; e.mt = 0; e.whiff = 1; return; } // rolling through the lash dodges it
  if (p.parry > 0) { hurt(0, 0); cleInterrupt(e, cleDm(e, 1)); return; }
  p.grab = { e, snare: 1, t: 0, prog: 0, max: 99, gain: 0, decay: 0, taps: 0, pop: 0 };
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
  SFX.hurt(); sh = Math.max(sh, 5);
  burst(p.x, p.y - 24, 8, "#b83c58");
  say("The whip coils around you!");
}

// Attack 2, second half: slam him into the floor.
function cleSlam(e) {
  if (p.grab && p.grab.e === e && p.grab.snare) {
    p.grab = null; p.y = G; p.inv = 0;
    sh = 10; hitstop = 5; SFX.land();
    burst(p.x, G - 4, 16, "#b83c58");
    hurt(cleDm(e, 1.5), e.f, { np: 1, kb: 1.3 }); cleKilled(e);
  }
}

// Seduce: the dance takes hold of anyone within 280 px. He must mash attack; if the meter does not fill in time she kills him outright.
function cleCharm(e) {
  if (p.hp > 0 && !p.grab && Math.abs(p.x - e.x) < 280) {
    p.grab = { e, sed: 1, t: 0, prog: 0, max: 210, gain: 11 * (DIFFS[diff].grabEase || 1), decay: 0.62, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0; p.inv = 0;
    SFX.roar(); sh = Math.max(sh, 4);
    burst(p.x, p.y - 24, 14, "#ff7ab8");
    say(`Cleopatra’s dance ensnares you! ${mashAsk()} to resist!`);
  } else { e.mi = 2; e.mt = 0; e.whiff = 1; }
}

// He failed to resist.
function cleKill(e) {
  p.grab = null; p.inv = 0;
  burst(p.x, p.y - 24, 30, "#ff7ab8");
  say("Seduced. Cleopatra claims her prize."); cleLine(e, "kill");
  SFX.hurt();
  hitless = 0; streak = 0;
  p.hp = 0; STATS.deaths++; saveMeta(); deadT = 0; st = "dead";
}

// anim: for each step, [pose set, from what share of the step] — the frames of a set are played through its share
const CLE_M = {
  // Attack 1: two level strokes of the whip, the second dragged back, a breath between them. Each can be parried or dodged.
  whiplash: { anim: [[["draw", 0]], [["lash", 0]], [["follow", 0]], [["sweep", 0]], [["settle", 0]]], fr: [18, 7, 22, 9, 20], hit: 2, gap: 100,
    ev: { 2: e => cleCrack(e, 104, 0.9, 0.12, 8), 4: e => cleCrack(e, 104, 0.9, 0.6) } },
  // Attack 2: the lash catches Dante, reels him in, hauls him up and slams him down. Dodge or parry the lash itself.
  snare: { anim: [[["cast", 0]], [["pull", 0]], [["pull", 0.6]], [["lift", 0], ["slam", 0.66]], [["slam", 0]], [["rise", 0]]], fr: [26, 6, 18, 12, 8, 22], hit: 1, gap: 120, ev: { 1: e => cleSnare(e), 4: e => cleSlam(e) } },
  // Attack 3: the Asp Strike. She waits while the serpent is abroad.
  aspstrike: { anim: [[["raise", 0], ["strike", 0.75]], [["strike", 0.99]], [["rise", 0]], [["settle", 0.5]]], fr: [32, 10, 9999, 18], hit: 1, gap: 240, diff: 1, hold: 2, snk: 1, ev: { 1: e => cleAsp(e) } },
  // Seduce: belly dance. The dance frame holds while Dante is charmed.
  seduce: { sq: [["dance", 0], ["dance", 0], ["idle", 0]], cy: { 0: 6, 1: 6 }, fr: [44, 9999, 26], hit: 1, hold: 1, lock: 1, ev: { 0: e => { SFX.telegraph(); burst(e.x, e.y - 30, 10, "#ff7ab8"); }, 1: e => cleCharm(e) } }
};

const CLE_C = [["whiplash"], ["snare"], ["aspstrike"], ["whiplash", "whiplash"], ["whiplash", "snare"], ["whiplash", "aspstrike"], ["snare", "aspstrike"]];
const CLE_CR = [["aspstrike", "whiplash"], ["whiplash", "whiplash", "snare"], ["aspstrike", "snare"]]; // added once enraged (< 40% HP)

function clePick(e, ad) {
  if (e.sedCd <= 0 && ad < 280) { e.sedCd = e.rg ? 600 : 900; return ["seduce"]; }
  const all = e.rg ? [...CLE_C, ...CLE_CR] : CLE_C;
  const pool = all.map((c, i) => i).filter(i => i !== e.lc && !(e.lastMv === "aspstrike" && all[i][0] === "aspstrike"));   // never two serpents running
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}

function cleBegin(e, name) {
  const M = CLE_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.mhit = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1; e.lastMv = name; e.snk = null; cleLine(e, name);
  if (M.hit && name !== "seduce") SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function cleEnd(e) {
  e.mv = 0; e.wu = 0;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(46 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 30 : 0); }
}

function cleMove(e, dx, ch) {
  const M = CLE_M[e.mv], i = e.mi, hit = M.hit || 0;
  const held = M.hold === i;
  const dfs = M.diff ? DIFFS[diff].attackCooldown : 1; // harder difficulties shorten attackCooldown, so the combo gets faster
  const dur = held ? ((M.snk ? e.snk : p.grab && p.grab.e === e) ? 1e9 : 0) : Math.max(2, Math.round(M.fr[i] * e.asp * dfs * (e.chain && i < hit ? 0.75 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  e.du = held ? 24 : dur;
  if (M.anim) {
    const parts = M.anim[i], u = Math.min(1, e.mt / Math.max(1, (held ? 24 : dur) - 1));
    let n = 0; while (parts[n + 1] && u >= parts[n + 1][1]) n++;
    const [set, from] = parts[n], to = parts[n + 1] ? parts[n + 1][1] : 1, len = CL_P[set].length;
    e.am = set; e.af = Math.max(0, Math.min(len - 1, ((u - from) / Math.max(0.01, to - from) * len) | 0));
    if (from >= 0.5 && !parts[n + 1] && parts.length === 1) e.af = Math.max(e.af, (len * from) | 0);
  } else { const sq = M.sq[i]; e.am = sq[0]; e.af = sq[1]; }
  if (M.cy && M.cy[i]) e.af = (e.mt / 5 | 0) % M.cy[i];
  e.wu = i < hit && !(e.mv === "whiplash" && i === 1) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = cleClamp(e.x + e.f * v * ch);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) cleEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepCle(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.85 : 1;
  if (e.rg && !e.raged) { e.raged = 1; cleLine(e, "rage"); }
  if (e.snk) cleSerpent(e, ch);
  if (e.mv) { cleMove(e, dx, ch); return; }

  if (e.sedCd > 0) e.sedCd--;
  e.wu = 0; e.f = Math.sign(dx) || 1;
  const walkSp = e.sp * 1.05 * ch;
  if (e.rec > 0) {
    e.rec--;
    if (ad > 150) { e.x = cleClamp(e.x + e.f * walkSp * 0.8); e.am = "walk"; e.af = (e.bt / 7 | 0) % 6; return; }
    if (ad < 45) { e.x = cleClamp(e.x - e.f * walkSp * 0.5); e.am = "walk"; e.af = (e.bt / 9 | 0) % 6; return; }
    e.am = "idle"; e.af = (e.bt / 11 | 0) % 6;
    return;
  }
  if (!e.cmb.length) { e.cmb = clePick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = CLE_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 120) {
    e.x = cleClamp(e.x + e.f * walkSp); e.am = "walk"; e.af = (e.bt / 6 | 0) % 6;
    return;
  }
  e.apT = 0; e.cmb.shift();
  cleBegin(e, nm);
  cleMove(e, dx, ch);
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
  frostnova: e => { SFX.cast("ice"); for (const [vx, vy] of [[-2.8, -0.5], [-2.2, -1.6], [2.2, -1.6], [2.8, -0.5], [-3.2, 0], [3.2, 0]]) pj.push({ x: e.x, y: G - 24, vx, vy, dm: e.dm * 0.7, l: 140, rw: 8, pk: "ice", chill: 1, nova: 1 }); },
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

// Push overlapping foes apart. Every pair is checked on every step, so positions are read into flat arrays once and written back at the end.
const sepX = [], sepY = [], sepW = [];
function separateFoes() {
  const N = en.length;
  for (let i = 0; i < N; i++) { const e = en[i]; sepX[i] = e.x; sepY[i] = e.y; sepW[i] = e.w; }
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const dy = sepY[i] - sepY[j];
    if (dy > 18 || dy < -18) continue;
    const gap = sepX[j] - sepX[i], min = (sepW[i] + sepW[j]) * 0.42 + 5;
    if (gap < min && gap > -min && !passing(en[i], en[j])) {
      const push = (min - Math.abs(gap)) * 0.52, dir = gap ? Math.sign(gap) : (i % 2 ? 1 : -1);
      sepX[i] -= push * dir; sepX[j] += push * dir;
    }
  }
  for (let i = 0; i < N; i++) if (sepX[i] !== en[i].x && (en[i].y < G || !pitAt(sepX[i]))) en[i].x = sepX[i];   // nobody is shoved into a pit by his own
}

function step() {
  feelShake();

  if (lessonOn()) ; else if (toastT > 0) toastT--;   // a lesson first, then the praise
  else if (toastQueue.length) { toastCur = toastQueue.shift(); toastT = 220; }
  else toastCur = null;

  if (trans > 0) {
    trans--;
    if (trans === 14 && transNext) {
      const fn = transNext; transNext = null; transMid = 1; try { fn(); } finally { transMid = 0; }
    }
    for (const k in P) delete P[k];
    return;
  }
  if (tm % 120 === 0) cloakCheck();
  if (scene) { stepScene(); for (const k in P) delete P[k]; return; }

  if (st !== "play") {
    if (st === "win") winTimer++;
    if (st === "dead" && !deadT && (runDeath() || soulRescue())) return;
    if (st === "dead" && !deadT) argLastWord();
    if (st === "dead") { if (endless && !deadT) endless.diedAt = tm; }
    if (st === "dead") { stepFallen(); deadT++; }
    if (pr("Enter") && !modalMode) {
      if (st === "title") go0();
      else if (st === "dead") {
        if (mode === "bossrush") startBossRush(bossRushIdx);
        else if (mode === "run") runFinish(0);
        else if (mode === "daily") dailyEnd(0);
        else if (mode === "endless") endlessFinish(0);
        else load(lv, 1);
      } else {
        ngp++;
        mode = "descent"; taleReset(); finale = null;
        load(1, 1);
      }
    }
    for (const k in P) delete P[k];
    return;
  }

  simT++;
  if (mode === "bossrush" && !gate) rushT++;
  if (daily) dailySpeed();

  if (hitstop > 0) {
    hitstop--;
    stepFx();
    stepShat();
    // A press made during a short hit-pause is kept and acted on when the world moves again. Long cinematic freezes still swallow input.
    if (hitstop > 8) for (const k in P) delete P[k];
    return;
  }
  if (teachStep()) return;  // a lesson: the world waits (src/teach.js)
  if (slowStep()) return;   // the beat after a perfect parry
  stepShat();
  cerTick();
  stepPluDead();
  stepFurDead();
  stepGerDead();
  stepMalDead();
  stepAntDead();
  stepLucDead();
  stepVioDead();
  stepExits();
  stepArena();
  stepGoal();
  stepCurseDoor();
  stepTdoor();
  stepKit();

  if (simT % 60 === 0) STATS.playSec++;
  if (streakT > 0) { streakT--; if (streakT === 0) streak = 0; }
  if (mkShow) { mkShow.t++; if (mkShow.t > 150 && streak === 0) mkShow = null; }

  // Circle-specific hazards
  if (CI[ci][3] === "wind") {
    windTimer++;
    if (windTimer % 240 === 120) windForce = (R() < 0.5 ? -1 : 1) * 0.45;
    if (windTimer % 240 === 210) windForce = 0;
  } else windForce = 0;

  stepHazards();
  stepProps();
  stepChains();

  // Spawn portals
  portals = portals.filter(pt => {
    pt.t--;
    if (pt.t <= 0) {
      if (pt.mn === "homer" && !en.some(o => o.hom && !o.dead)) return false; // Homer fell: his shades never rise
      const e = sp(pt.ty, pt.x, pt.vi ?? -1, pt.el || 0);
      e.hot = 1;
      if (pt.mn) e.minion = pt.mn;
      if (pt.mn === "cerberus") cerImp(e);
      if (pt.mn === "plutus") pluBrute(e);
      burst(pt.x, G - 10, 12, "#8c2638");
      return false;
    }
    return true;
  });

  stepP();
  en = en.filter(e => !e.dead);
  foeDirector();
  en.forEach(stepE);
  stepBodies();

  separateFoes();
  pitFoes();
  if (pitFade > 0) pitFade--;

  // Projectiles (supports parry reflection via o.ref)
  pj = pj.filter(o => {
    if (o.dl > 0) {
      o.dl--;
      if (o.fol && o.dl > 16) o.x = Math.max(20, Math.min(LW - 20, o.x + Math.max(-2, Math.min(2, p.x - o.x)))); // the marker tracks Dante, then locks
      if (o.dl === 0 && o.pk === "hbolt") { sh = Math.max(sh, 9); SFX.cast("thunder"); burst(o.x, G - 6, 18, HOM_GOLD); }
      return 1;
    }
    const flies = pjFlies(o);
    if (flies && !o.seen) { o.seen = 1; pjAim(o); }
    // o.y is measured from the ground under the shot (it is drawn lifted by lift(o.x)); taking up the change in the
    // ground keeps a flying shot on a straight line on screen, so that a slope in its way is something it runs into
    const under = flies ? lift(o.x) : 0;
    o.x += o.vx; o.y += o.vy;
    if (flies) o.y += lift(o.x) - under;
    if (o.cg) o.vy += o.cg;
    if (o.gv) {
      o.vy += 0.12;
      if (o.y >= G) { o.gv = 0; o.vx = o.vy = 0; o.y = G - 4; o.l = 150; o.rw = 18; }
    }
    if (o.pk === "mdebris" && o.y > G) { minDebrisLand(o); return 0; }
    if (o.pk === "adebris" && o.y > G) { antDebrisLand(o); return 0; }
    if (o.pk === "aboulder" && o.y > G - 14) { antBoulderBreak(o); return 0; }
    if (o.pk === "cacid" && o.y > G - 2) { cerAcidLand(o); return 0; }
    if (o.pk === "pcoin" && o.y > G - 2) { pluCoinLand(o); return 0; }
    if (flies && o.y >= G - 1 && o.x > 0 && o.x < LW) { burst(o.x, G - 2, 7, o.chill ? "#bfe8ff" : o.pk === "flame" || o.pk === "fbolt" || o.pk === "mfire" ? "#ffb060" : "#e8d8b8", "chip"); return 0; }
    if (--o.l <= 0 || o.x < 0 || o.x > LW || (o.rn && o.y > G)) return 0;
    if (o.harmless) return 1;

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

    if (!(o.ar && p.stg > 0) && (o.box || o.pk === "argflat" ? argTouch(o) : (o.hz ? Math.abs(o.y - (p.y - 20)) < o.rw + 16 : Math.abs(o.x - p.x) < o.rw + 4) && (o.col || (o.y > p.y - 52 && o.y < p.y + 4)))) {
      if (o.pk === "aboulder" && p.parry > 0 && p.inv <= 0) { hurt(o.dm, 0, { nost: 1 }); antBoulderBreak(o, 1); return 0; } // a parry shatters the boulder: no reflect, no stagger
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
      const hp0 = p.hp;
      hurt(o.dm * (o.cut || 1), Math.sign(p.x - o.x) || 1, o.np ? { np: 1 } : undefined);
      if ((o.psn || o.acid) && p.hp < hp0 && p.hp > 0) npProjHit(o);
      if (o.stun && p.hp < hp0 && p.hp > 0) (o.pk === "mdebris" ? minStun(o.stun) : shockPlayer(o.stun));
      if (o.brn && o.fu && p.hp < hp0 && p.hp > 0) furBurn(o.fu);
      if (o.launch && p.hp < hp0 && p.hp > 0) gerLaunch(o);
      if (o.mb && p.hp < hp0 && p.hp > 0) malBurn(o.ge);
      if (o.lc && p.hp < hp0 && p.hp > 0) lucHit(o);
      if (o.pk === "aboulder") antBoulderBreak(o);
      if (!o.col && !o.gv) return 0;
    }
    return 1;
  });

  caeTick(); achTick(); alTick(); caiTick();
  stepFx();
  stepWeather();

  stepReinforce();

  if (mode !== "endless" && !AL.on && goalOpen()) {
    if (!gate) {
      gate = 1;
      if (!goal || goal.k === "slay") say("The gate opens…");
      if (mode === "bossrush") rushRecord();
      terrGateOpen();
      SFX.gate();
      if (hitless && !boss && !(goal && goal.k === "flood")) {
        p.gd += 8 + ci * 2;
        fx.push({ x: p.x, y: p.y - 62, vx: 0, vy: -0.7, l: 60, c: "#ffe07a", t: "HITLESS TRIAL!" });
      }
    }
    if (p.x > LW - 36 && mode !== "endless" && !argCry) {
      tdoorExit(); mapRecord();
      goalExit();
      if (mode === "daily") {
        dailyNext();
      } else if (mode === "run") {
        runNext();
      } else if (mode === "bossrush") {
        if (bossRushIdx >= 17) {
          st = "win"; winTimer = 0; finale = null; unlockAch("win_90");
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
          tellEnd(() => { st = "win"; winTimer = 0; });
        } else if (boss && n === 5 && typeof openSkillModal === "function") {
          p.hp = p.mhp;
          tellAfter(() => openSkillModal(nx));
        } else if (boss && n === 10 && typeof openBoonModal === "function") {
          p.hp = p.mhp;
          tellAfter(() => openBoonModal(nx));
        } else {
          if (boss) p.hp = p.mhp;
          tellBefore(nx, () => load(nx));
        }
      }
    }
  }

  stepCamera();
  if (simT % 60 === 0 && onTrial()) { cl = lv; sav(); }

  lootStep();
  if (ban > 0) ban--;
  if (argCry) { if (++argCry.t > ARG_CRY_T) argCry = null; } else if (mt > 0) mt--;
  for (const k in P) delete P[k];
}
