// ===== Dante's permanent sword and the seven Boss Relics =====
// The sword is always in hand, never drops, never breaks. Its damage is upgraded at Virgil's Echo; a Boss Relic changes how it looks and
// fights. Dante can wear two at once: the first gives the sword its look, the drawbacks of the second count half, and each of the
// fifteen pairs has a power of its own (PAIR, below). Every modifier is ADDITIVE on top of the base value (Hit Rate 80%, lifesteal 25% / 4% max HP).
// Hit Rate is the chance a swing connects with a foe. A swing that misses does nothing: no damage, no on-hit effects, no lifesteal.

var SWS = { lv: 0, rel: null, rel2: null, own: [] };   // upgrade level, the two relics worn, relics ever acquired (never lost)
const SW_BASE = { d: 13, r: 44, cd: 22, kb: 4.5, hr: 80, lsc: 25, lsh: 4 };
const SW_MAX = 10, SW_STEP = 10;                  // +10% base damage per upgrade level
const SW_EXT = { med: 0.30, high: 0.50 };         // slash extension tiers: reach bonus
const SW_SWITCH = { gold: 100, blood: 3 };        // price of switching to / reactivating a relic (Imp's Blood is an Imp drop)

// mod values are percentage points added to the base. dmg = % of base damage, dmgx = a final multiplier.
const RELIC = {
  midas: {
    n: "Midas Palm", boss: "Midas", how: "Defeat Midas", c: "#e8b020", fx: ["#5a3a04", "#e0a010", "#fff0a0"],
    mod: { dmg: 4, as: 2, hr: -11, lsc: -1, lsh: -1 },
    lines: ["Slightly higher base damage (+4%)", "Attack speed +2%", "+30% gold drops", "Every 5 hits: 10% chance to turn the foe to gold (2 s, bosses 1 s)", "Lifesteal chance -1%, healing -1%", "Hit Rate -11%"]
  },
  cerberus: {
    n: "Cerberus Tooth", boss: "Cerberus (second form)", how: "Defeat the second form of Cerberus", c: "#8ee020", fx: ["#143a06", "#7ad020", "#e4ff90"],
    mod: { dmg: -1.2, hr: 0, lsc: 4, lsh: 12 },
    lines: ["25% on hit: Acidic damage for 3 s", "5% on hit: Acid Spray around the foe", "Lifesteal chance +4%, healing +12%", "Base damage -1.2%"]
  },
  tisiphone: {
    n: "Venom of the Flaming Viper", boss: "Tisiphone", how: "Defeat Tisiphone", c: "#ff7a1c", fx: ["#5a1004", "#ff5a1a", "#ffe08a"],
    mod: { as: 1.5, hr: -12.3 },
    lines: ["5 hits on one foe ignite it for 5 s", "20% per slash: medium-range extension", "Attack speed +1.5%", "Hit Rate -12.3%", "Cannot burn foes that are immune to fire"]
  },
  argenti: {
    n: "Crimson Thorned Flesh", boss: "Filippo Argenti (final form)", how: "Defeat Filippo Argenti in his final form", c: "#c02038", fx: ["#3a0610", "#b01a30", "#ff8a94"],
    mod: { dmg: 5, as: -1.5, hr: -7.5, lsc: 10, lsh: 16 },
    lines: ["Base damage +5%", "10% on hit: Bleeding for 7 s", "25.7% per slash: high-medium-range extension", "Lifesteal chance +10%, healing +16%", "Attack speed -1.5%", "Hit Rate -7.5%"]
  },
  malacoda: {
    n: "Chained Blade", boss: "Malacoda", how: "Defeat the last Malacoda", c: "#9a9088", fx: ["#26221e", "#8a8078", "#d8d0c4"],
    mod: { dmg: -6.5, as: 1.3, hr: -10 },
    ext: { chance: 30, bonus: 15 },
    lines: ["30% per slash: extended slash, medium and high extensions +15%", "10% on hit: Bleeding", "10% on hit: Burning", "Attack speed +1.3%", "Base damage -6.5%", "Hit Rate -10%"]
  },
  lucifer: {
    n: "Fallen Angel's Light", boss: "Lucifer", how: "Defeat Lucifer", c: "#ffe58a", fx: ["#7a5a10", "#ffd860", "#ffffff"],
    mod: { dmgx: 1.5, as: 3, hr: 10, lsc: 20, lsh: 20 },
    lines: ["Base damage ×1.5", "15% on hit: Burning for 7 s", "Hit Rate +10% (90%)", "Lifesteal 45% chance, 24% max HP", "Attack speed +3%"]
  },
  cain: {   // solo: worn alone, never as one of a pair
    n: "Relic of the First Murderer", boss: "The First Murderer", how: "Nobody down here will speak of it", c: "#4a90ff", fx: ["#10205c", "#3a78f0", "#d8ecff"], solo: 1,
    mod: { dmg: 6, as: 5, hr: -6, lsc: 9.4, lsh: 14.7 },
    lines: ["Base damage +6%", "29% on hit: Burning for 4 s", "Hold attack: a dash slice that deals high damage", "Lifesteal chance +9.4%, healing +14.7%", "Attack speed +5%", "Hit Rate -6%", "Worn alone: never with a second relic"]
  }
};
const RELIC_IDS = ["midas", "cerberus", "tisiphone", "argenti", "malacoda", "lucifer", "cain"];
const swSolo = k => !!(k && RELIC[k].solo);   // a relic that suffers no other beside it
const pct1 = x => Math.round(x * 10) / 10;

function swRelic() { return SWS.rel ? RELIC[SWS.rel] : null; }
const swWorn = () => SWS.rel ? SWS.rel2 ? [SWS.rel, SWS.rel2] : [SWS.rel] : [];
const swHas = k => SWS.rel === k || SWS.rel2 === k;
function swMods() {   // the two relics' numbers together
  const m = { dmg: 0, as: 0, hr: 0, lsc: 0, lsh: 0, dmgx: 1 };
  swWorn().forEach((k, i) => { const q = RELIC[k].mod; for (const n in q) if (n === "dmgx") m.dmgx *= i ? 1 + (q.dmgx - 1) / 2 : q.dmgx; else m[n] += i && q[n] < 0 ? q[n] / 2 : q[n]; });
  return m;
}
// Recompute the sword's live statistics from the upgrade level and the active relic.
function swRecalc() {
  const R0 = swRelic(), m = swMods(), lv = Math.min(SW_MAX, SWS.lv | 0);
  let dm = (1 + lv * SW_STEP / 100) * (1 + (m.dmg || 0) / 100);
  dm *= m.dmgx;
  SWD.d = SW_BASE.d * dm;
  SWD.hr = Math.max(0, Math.min(100, pct1(SW_BASE.hr + (m.hr || 0)))) / 100;
  SWD.lsc = Math.max(0, Math.min(100, pct1(SW_BASE.lsc + (m.lsc || 0)))) / 100;
  SWD.lsh = Math.max(0, pct1(SW_BASE.lsh + (m.lsh || 0))) / 100;
  SWD.as = (m.as || 0) / 100;
  SWD.cd = SW_BASE.cd; SWD.r = SW_BASE.r; SWD.kb = SW_BASE.kb;
  SWD.rel = SWS.rel; SWD.rk = "sword_" + (SWS.rel || "base"); SWD.c = R0 ? R0.c : "#a99eaa";
  SWD.n = R0 ? R0.n : "Dante's Sword"; SWD.fx = R0 ? R0.fx : null;
}
const swHitRatePct = () => pct1(SWD.hr * 100);
const swLsPct = () => [pct1(SWD.lsc * 100), pct1(SWD.lsh * 100)];
const swUpCost = () => SWS.lv >= SW_MAX ? 0 : 1000 * (SWS.lv + 1);   // 1000, 2000 … 10000

function swSave() { try { sSet(slotKey("inf_sw"), JSON.stringify(SWS)); } catch (e) {} }
function swLoad() {
  let o = null; try { o = JSON.parse(sGet(slotKey("inf_sw"), "null")); } catch (e) {}
  SWS = { lv: 0, rel: null, rel2: null, own: [] };
  if (o && typeof o === "object") {
    SWS.lv = Math.max(0, Math.min(SW_MAX, o.lv | 0));
    SWS.own = Array.isArray(o.own) ? o.own.filter(k => RELIC[k]) : [];
    SWS.used = Array.isArray(o.used) ? o.used.filter(k => SWS.own.includes(k)) : [];
    const worn = k => k && RELIC[k] && SWS.own.includes(k) ? k : null;
    SWS.rel = worn(o.rel); SWS.rel2 = SWS.rel && o.rel2 !== o.rel ? worn(o.rel2) : null; if (swSolo(SWS.rel) || swSolo(SWS.rel2)) SWS.rel2 = null;
  }
  swRecalc();
}
function swReset() { SWS = { lv: 0, rel: null, rel2: null, own: [] }; swRecalc(); swSave(); }

// ---------- relics: acquiring, switching, upgrading ----------
function swGrant(k) {   // the relic goes into the Special inventory; it is NOT activated: Dante must do that at Virgil's Echo
  if (!RELIC[k] || SWS.own.includes(k)) return 0;
  SWS.own.push(k); swSave(); lootSave();
  say(`${RELIC[k].n} added to your Special inventory — summon Virgil to awaken it`);
  fx.push({ x: p.x, y: p.y - 70, vx: 0, vy: -0.5, l: 120, c: RELIC[k].c, t: RELIC[k].n.toUpperCase() });
  burst(p.x, p.y - 26, 26, RELIC[k].c); SFX.fuse && SFX.fuse();
  return 1;
}
function swDropRelic(e, k) { if (!SWS.own.includes(k) && !dr.some(d => d.rel === k)) { dr.push({ x: e.x, rel: k }); say(`${RELIC[k].n} falls from the guardian`); } }
function swCanSwitch() { return p.gd >= SW_SWITCH.gold && invCount("s_blood") >= SW_SWITCH.blood; }
function swPay(k) {   // the first awakening of a new relic is free
  if (!SWS.own.includes(k)) return 0;
  if (SWS.used && SWS.used.includes(k) && !swCanSwitch()) { say(`Needs ${SW_SWITCH.gold} coins and ${SW_SWITCH.blood} Imp’s Blood`); return 0; }
  if (SWS.used && SWS.used.includes(k)) { p.gd -= SW_SWITCH.gold; invTake("s_blood", SW_SWITCH.blood); }
  SWS.used = SWS.used || []; if (!SWS.used.includes(k)) SWS.used.push(k);
  return 1;
}
function swPair(k) {   // the second relic; null takes it off (free)
  if (k === SWS.rel2 || (k && (!SWS.rel || k === SWS.rel))) return 0;
  if (k && (swSolo(k) || swSolo(SWS.rel))) { say(`${RELIC[swSolo(k) ? k : SWS.rel].n} is worn alone`); return 0; }
  if (k && !swPay(k)) return 0;
  SWS.rel2 = k; swRecalc(); swSave(); lootSave();
  const q = swPairing();
  if (q) { unlockAch("pair_1"); say(`${q.n}: ${q.t}`); }
  burst(p.x, p.y - 26, 18, k ? RELIC[k].c : "#a99eaa"); SFX.fuse && SFX.fuse();
  return 1;
}
function swSwitch(k) {   // k = relic id, or null for the plain sword (free)
  if (k === SWS.rel) return 0;
  if (k && k === SWS.rel2) SWS.rel2 = SWS.rel;   // the two change places
  else if (k && !swPay(k)) return 0;
  if (!k || swSolo(k)) SWS.rel2 = null;
  SWS.rel = k; swRecalc(); swSave(); lootSave();
  if (k) unlockAch("relic_1");
  burst(p.x, p.y - 26, 18, k ? RELIC[k].c : "#a99eaa"); SFX.fuse && SFX.fuse();
  say(k ? `${RELIC[k].n} awakened` : "The sword returns to plain steel");
  return 1;
}
function swUpgrade() {
  const c = swUpCost();
  if (!c || p.gd < c) return 0;
  p.gd -= c; SWS.lv++; swRecalc(); swSave();
  if (SWS.lv >= 10) unlockAch("sword_10");
  burst(p.x, p.y - 26, 14, "#e0b030"); SFX.fuse && SFX.fuse();
  say(`Sword upgraded: damage ${SWD.d.toFixed(1)}`);
  return 1;
}
// Which boss death hands over which relic (campaign only; Boss Rush and Endless echoes do not award relics).
function relicOnKill(e) {
  if (!e.boss || e.echo || e.lcl || mode !== "descent") return;
  if (e.mid === 2) swDropRelic(e, "midas");
  else if (e.cer === 2) swDropRelic(e, "cerberus");
  else if (e.fur === 2) swDropRelic(e, "tisiphone");
  else if (e.arg === 3) swDropRelic(e, "argenti");
  else if (e.mal && !en.some(o => o !== e && o.mal && !o.dead)) swDropRelic(e, "malacoda");
  else if (e.luc) swDropRelic(e, "lucifer");
}

// ---------- the swing: reach extension, Hit Rate, status effects, lifesteal ----------
// Chooses this swing's reach multiplier (1 = normal). Tiers: medium +30%, high-medium +50%; the Chained Blade adds +15% to each.
function relicExt(k) {
  const add = k === "malacoda" ? RELIC[k].ext.bonus / 100 : 0;
  if (k === "tisiphone" && R() < 0.20) return 1 + SW_EXT.med;
  if (k === "argenti" && R() < 0.257) return 1 + SW_EXT.high;
  if (k === "malacoda" && R() < RELIC[k].ext.chance / 100) return 1 + (R() < 0.5 ? SW_EXT.med : SW_EXT.high) + add;
  return 1;
}
function swExt() {
  let x = 1; for (const k of swWorn()) x = Math.max(x, relicExt(k));
  const q = swPairing(); if (x === 1 && q && q.ext && R() < q.ext) x = 1 + SW_EXT.med;
  return x;
}
const SW_IMM = {
  burn: e => e.t === "hound" || e.t === "wrath" || e.t === "lesser" || !!e.mal || e.fur === 2 || e.fur === 3,
  acid: e => e.t === "fatdemon" || !!e.cer,
  bleed: e => e.t === "wraith" || !!e.luc,
};
function swStatus(e, kind, frames) {
  if (e.dead || e.lcl) return 0;
  if (SW_IMM[kind] && SW_IMM[kind](e)) {
    if (!(e.immT > 0)) { e.immT = 70; fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.5, l: 30, c: "#9a9aa8", t: "IMMUNE" }); }
    return 0;
  }
  if (kind === "burn") { e.bn = Math.max(e.bn || 0, frames); e.bnx = e.boss ? Math.max(1, Math.round(e.mh * 0.003)) : Math.max(1, Math.round(e.mh * 0.02)); }
  else if (kind === "bleed") e.bld = Math.max(e.bld || 0, frames);
  else if (kind === "acid") e.acd = Math.max(e.acd || 0, frames);
  return 1;
}
function swDot(e, frac, min, col) {
  const d = Math.max(min, Math.round(e.mh * frac));
  e.hp -= d; e.fl = 3;
  burst(e.x, e.y - e.h * 0.5, 2, col);
  return e.hp <= 0;
}
// per-frame ticking of the sword's damage-over-time statuses and the gold touch; returns 1 when the foe died
function swTick(e) {
  if (e.immT > 0) e.immT--;
  if (e.bld > 0) {
    e.bld--;
    if (e.bt % 12 === 0) fx.push({ x: e.x + (R() - 0.5) * 8, y: e.y - R() * e.h * 0.6, vx: 0, vy: 0.6, l: 16, c: "#b01428" });
    if (e.bld % 30 === 0) { const q = swPairing(); if (q && q.bleed) q.bleed(e); if (swDot(e, (e.boss ? 0.004 : 0.02) * (q && q.dot || 1), 2, "#b01428")) { kill(e); return 1; } }
  }
  if (e.acd > 0) {
    e.acd--;
    if (e.bt % 9 === 0) fx.push({ x: e.x + (R() - 0.5) * 10, y: e.y - R() * e.h, vx: 0, vy: -0.3, l: 14, c: "#8ee020" });
    if (e.acd % 30 === 0) { const q = swPairing(); if (swDot(e, (e.boss ? 0.004 : 0.025) * (q && q.dot || 1), 2, "#8ee020")) { kill(e); return 1; } }
  }
  return 0;
}
function swGold(e) {   // the Midas touch: a short, never permanent, golden stillness
  if (e.lcl || e.dead || e.gld > 0 || e.ent) return;
  if (p.grab && p.grab.e === e) return;
  e.gld = e.boss ? 60 : 120;
  e.wu = 0; e.chg = 0;
  burst(e.x, e.y - e.h / 2, 12, "#ffd04a");
  fx.push({ x: e.x, y: e.y - e.h - 10, vx: 0, vy: -0.6, l: 40, c: "#ffd04a", t: "GOLD" });
}
function swAcidSpray(src) {
  burst(src.x, src.y - src.h / 2, 16, "#8ee020");
  fx.push({ x: src.x, y: src.y - src.h - 12, vx: 0, vy: -0.6, l: 36, c: "#8ee020", t: "ACID SPRAY" });
  acidRings.push({ x: src.x, t: 0 });
  for (const o of en) {
    if (o === src || o.dead || o.ghost || Math.abs(o.x - src.x) > 64 || Math.abs(o.y - src.y) > 44) continue;
    if (swStatus(o, "acid", 180)) { o.hp -= Math.max(1, Math.round(SWD.d * 0.4)); o.fl = 4; if (o.hp <= 0) kill(o); }
  }
}
var acidRings = [];
function drawAcidRings() {   // each ring spreads along the ground, rising and falling with it, and breaks over pits
  for (let i = acidRings.length - 1; i >= 0; i--) {
    const a = acidRings[i]; if (++a.t > 30) { acidRings.splice(i, 1); continue; }
    const rx = 6 + a.t * 2, ry = 2 + a.t * 0.5;
    X.save(); X.globalAlpha = 1 - a.t / 30; X.strokeStyle = "#8ee020"; X.lineWidth = 1.5; X.beginPath();
    for (let k = 0, pen = 0; k <= 48; k++) {
      const t = k / 48 * 6.283, x = a.x + Math.cos(t) * rx;
      if (pitAt(x)) { pen = 0; continue; }
      X[pen ? "lineTo" : "moveTo"](x, G - 4 - lift(x) + Math.sin(t) * ry); pen = 1;
    }
    X.stroke(); X.restore();
  }
}

// A successful hit landed on e (damage dealt = d): the active relic's on-hit effects
function swOnHit(e, d) {
  p.shc = (p.shc | 0) + 1;
  const q = swPairing();
  for (const k of swWorn()) relicHit(k, e, q);
  if (q && q.hit && !e.dead) q.hit(e, d);
}
function relicHit(k, e, q) {
  if (k === "midas") { if (p.shc % (q ? 3 : 5) === 0 && R() < (q ? 0.16 : 0.10)) swGold(e); }   // with a second relic the gold comes more readily
  else if (k === "cerberus") { if (R() < 0.25) swStatus(e, "acid", 180); if (R() < 0.05) swAcidSpray(e); }
  else if (k === "tisiphone") { e.bks = (e.bks | 0) + 1; if (e.bks >= 5) { e.bks = 0; if (swStatus(e, "burn", 300)) fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.6, l: 30, c: "#ff7a1c", t: "IGNITED" }); } }
  else if (k === "argenti") { if (R() < 0.10) swStatus(e, "bleed", 420); }
  else if (k === "malacoda") { if (R() < 0.10) swStatus(e, "bleed", 300); if (R() < 0.10) swStatus(e, "burn", 300); }
  else if (k === "lucifer") { if (R() < 0.15) swStatus(e, "burn", 420); }
  else if (k === "cain") { if (R() < 0.29) swStatus(e, "burn", 240); }
}

// ---------- two relics worn together ----------
// hit(e, d): on every blow that lands · ext: extra chance of an extended slash · swing(): when a slash is extended · bleed(e): each time a wound bleeds
// dot: acid and bleeding hurt this much more · kill(e): when a foe falls
const extended = () => p.extM > 1 && p.atk > 0;
function pairBurst(e, d, r, col, kind, name) {   // a blast around the foe that was struck
  burst(e.x, e.y - e.h / 2, 20, col, kind); flashLight(e.x, e.y - e.h / 2, r * 2, kind === "blood" ? "fire" : "gold", 16); sh = Math.max(sh, 5); SFX.fire && SFX.fire();
  if (name) fx.push({ x: e.x, y: e.y - e.h - 14, vx: 0, vy: -0.6, l: 36, c: col, t: name });
  for (const o of en.slice()) if (!o.dead && !o.ghost && !o.lcl && Math.abs(o.x - e.x) < r + o.w / 2 && Math.abs(o.y - e.y) < 60) kitStrike(o, d * (o === e ? 1 : 0.7), 0.3);
}
const PAIR = {
  "cerberus+midas": { n: "Aqua Regia", c: "#c8e040", t: "acid eats gold: a golden foe takes half again as much from every blow", hit(e, d) { if (e.gld > 0) { swStatus(e, "acid", 240); kitStrike(e, d * 0.5, 0); } } },
  "midas+tisiphone": { n: "Molten Crown", c: "#ffb030", t: "a burning foe may turn to gold, and what dies golden breaks into coins", hit(e) { if (e.bn > 0 && R() < (e.boss ? 0.04 : 0.14)) swGold(e); }, kill(e) { if (e.gld > 0 && mode !== "bossrush") for (let i = 0; i < 4; i++) dr.push({ x: e.x + (R() - 0.5) * 40, g: 2 + (ci >> 1) }); } },
  "argenti+midas": { n: "Blood Money", c: "#f0a040", t: "wounds bleed coins", bleed(e) { if (R() < 0.3 && (e.coinB | 0) < 6 && mode !== "bossrush") { e.coinB = (e.coinB | 0) + 1; dr.push({ x: e.x + (R() - 0.5) * 20, g: 1 + (ci >> 1) }); } } },
  "malacoda+midas": { n: "Gilded Chains", c: "#e8c860", t: "an extended slash may gild whatever it touches", hit(e) { if (extended() && R() < (e.boss ? 0.10 : 0.35)) swGold(e); } },
  "lucifer+midas": { n: "Crown of Dawn", c: "#ffe9a0", t: "a golden foe that is struck bursts into light", hit(e, d) { if (e.gld > 0 && !(e.dawn > simT)) { e.dawn = simT + 90; pairBurst(e, d * 0.8, 74, "#fff0b0", "spark", "DAWN"); } } },
  "cerberus+tisiphone": { n: "Caustic Fire", c: "#d0e030", t: "acid on a burning foe explodes", hit(e, d) { if (e.acd > 0 && e.bn > 0) { e.acd = 0; e.bn = 1; pairBurst(e, d * 1.9, 56, "#c8f040", "ember", "CAUSTIC"); } } },
  "argenti+cerberus": { n: "Rot", c: "#a0b040", t: "wounds fester: acid and bleeding hurt 60% more, and one brings the other", dot: 1.6, hit(e) { if (e.bld > 0 && R() < 0.3) swStatus(e, "acid", 180); else if (e.acd > 0 && R() < 0.3) swStatus(e, "bleed", 240); } },
  "cerberus+malacoda": { n: "Venom Chain", c: "#a8d850", t: "an extended slash may spray acid", hit(e) { if (extended() && R() < 0.4) swAcidSpray(e); } },
  "cerberus+lucifer": { n: "Holy Venom", c: "#e0f0a0", t: "a foe that dies in acid gives you back 6% of your health", kill(e) { if (e.acd > 0) heal(p.mhp * 0.06); } },
  "argenti+tisiphone": { n: "Boiling Blood", c: "#ff5a30", t: "a foe that burns and bleeds boils over", hit(e, d) { if (e.bld > 0 && e.bn > 0) { e.bld = 0; e.bn = 1; pairBurst(e, d * 2, 52, "#ff5030", "blood", "BOILING"); } } },
  "malacoda+tisiphone": { n: "Whip of the Furies", c: "#ff8a30", t: "slashes extend more often, and an extended slash sets fire", ext: 0.15, hit(e) { if (extended()) swStatus(e, "burn", 180); } },
  "lucifer+tisiphone": { n: "Sunfire", c: "#ffd060", t: "a burning foe that dies passes its fire to all near it", kill(e) { if (e.bn > 0) for (const o of en) if (o !== e && !o.dead && Math.abs(o.x - e.x) < 96) swStatus(o, "burn", 300); } },
  "argenti+malacoda": { n: "Barbed Chain", c: "#c86070", t: "an extended slash always wounds, and drags the foe closer", hit(e) { if (extended()) { swStatus(e, "bleed", 300); if (!e.boss) e.x = offPit(e.x + Math.sign(p.x - e.x) * Math.min(16, Math.max(0, Math.abs(e.x - p.x) - 20)), 8); } } },
  "argenti+lucifer": { n: "Crimson Halo", c: "#ff9aa0", t: "at full health every blow carries light: 35% more damage", hit(e, d) { if (p.hp >= p.mhp) kitStrike(e, d * 0.35, 0); } },
  "lucifer+malacoda": { n: "Morning Star", c: "#fff0b0", t: "an extended slash throws a blade of light through everything before you", swing() { lightWave(SWD.d * 1.1); } },
};
const swPairing = () => SWS.rel && SWS.rel2 ? PAIR[[SWS.rel, SWS.rel2].sort().join("+")] : null;
function pairSwing() { const q = swPairing(); if (q && q.swing) q.swing(); }
function pairKill(e) { const q = swPairing(); if (q && q.kill && !e.lcl) q.kill(e); }

// Lifesteal, rolled on a successful hit; at most one activation per swing
function swLifesteal() {
  if (p.lsDone || R() >= SWD.lsc) return;
  p.lsDone = 1;
  const a = p.mhp * SWD.lsh;
  heal(a);
  fx.push({ x: p.x, y: p.y - 62, vx: 0, vy: -0.8, l: 34, c: "#e05a6a", t: "LIFESTEAL" });
}

// ---------- the sword's picture ----------
// Painted at the weapon-sprite scale used by ws() (64 x 64 canvas units; the hand holds the grip near (32, 50), the blade points up).
function swPaint(c, key) {
  const PAL = {
    base:      { b: ["#463e44", "#7c727a", "#a99eaa"], g: "#6e646c", gr: "#1b1318", gl: "#4a3640", po: "#7a7078" },
    midas:     { b: ["#85560a", "#d49a18", "#ffe170"], g: "#e6b422", gr: "#33220a", gl: "#8a6418", po: "#f0c030" },
    cerberus:  { b: ["#403c40", "#767078", "#a8a2a8"], g: "#66605a", gr: "#18140f", gl: "#3a4a24", po: "#7a7a70" },
    tisiphone: { b: ["#3e363a", "#6e6068", "#9c8a90"], g: "#6a5658", gr: "#1b1214", gl: "#5a2a1e", po: "#80605a" },
    argenti:   { b: ["#463e44", "#7c727a", "#a99eaa"], g: "#6e646c", gr: "#1b1318", gl: "#4a3640", po: "#7a7078" },
    malacoda:  { b: ["#403a40", "#767078", "#aaa4aa"], g: "#6a645e", gr: "#1c1814", gl: "#3a3430", po: "#8a8278" },
    lucifer:   { b: ["#e0b848", "#ffe9a0", "#fffdf0"], g: "#ffd860", gr: "#e8d49a", gl: "#fff2c0", po: "#fff0b0" },
    cain:      { b: ["#1b1920", "#35323c", "#5e5a68"], g: "#4c4954", gr: "#0d0b10", gl: "#302c38", po: "#8a8794" },
  }[key] || null;
  const P = PAL || { b: ["#463e44", "#7c727a", "#a99eaa"], g: "#6e646c", gr: "#1b1318", gl: "#4a3640", po: "#7a7078" };
  const out = "#120c10";
  // outline
  rc(c, out, 27.5, 4, 9, 38);
  rc(c, out, 20, 41, 24, 5); rc(c, out, 29, 44, 6, 14); c.fillStyle = out; c.beginPath(); c.arc(32, 57.5, 3.4, 0, 7); c.fill();
  // grip with a braided wrap
  rc(c, P.gr, 30, 45, 4, 11);
  for (let y = 46; y < 56; y += 2) { rc(c, P.gl, 30 + ((y >> 1) & 1), y, 3, 1); }
  // pommel
  c.fillStyle = P.po; c.beginPath(); c.arc(32, 57.5, 2.6, 0, 7); c.fill(); rc(c, P.b[0], 30.6, 58.4, 2.8, 1);
  // crossguard: a plain bar with capped ends
  rc(c, P.g, 21, 42.5, 22, 2.6); rc(c, P.g, 21, 41.6, 2, 4.4); rc(c, P.g, 41, 41.6, 2, 4.4); rc(c, P.b[2], 22, 42.5, 20, 0.8); rc(c, P.b[0], 29, 41.8, 6, 4);
  // blade
  rc(c, P.b[1], 28.5, 5.5, 7, 36.1);
  rc(c, P.b[0], 28.5, 5.5, 3.5, 36.1);
  rc(c, P.b[2], 32.6, 5.5, 2.9, 36.1);
  ln(c, 32, 40, 32, 9, 1.1, P.b[0]);                         // the fuller
  if (key === "base" || key === "cerberus" || key === "tisiphone" || key === "argenti" || key === "malacoda") {   // weathered steel
    for (const [x, y, w, h] of [[29, 34, 1.4, 4], [33.4, 26, 1.4, 5], [30, 20, 1.2, 3], [34, 36, 1.2, 3], [29.6, 12, 1.2, 2]]) rc(c, P.b[0], x, y, w, h);
    rc(c, P.b[2], 34, 14, 1.2, 4); rc(c, P.b[2], 29.6, 28, 1.2, 3);
  }
  if (key === "midas") {
    for (const [x, y, w, h] of [[29.4, 36, 1.6, 4], [33.6, 28, 1.4, 6], [30, 18, 1.4, 5]]) rc(c, "#fff6b0", x, y, w, h);
    for (const [x, y] of [[32, 8], [34, 24], [29, 30]]) rc(c, "#ffffff", x, y, 1.4, 1.4);
  } else if (key === "cerberus") {
    for (const [x1, y1, x2, y2] of [[29, 40, 34, 32], [34, 30, 29, 22], [30, 20, 35, 12]]) ln(c, x1, y1, x2, y2, 1.9, "#8ee020");
    for (const [x, y, l] of [[22, 46, 4], [29, 46, 6], [36, 46, 5], [41, 46, 3]]) { rc(c, "#7ad020", x, y, 1.4, l); rc(c, "#d4ff70", x, y + l, 1.4, 1.6); }
    rc(c, "#8ee020", 28.6, 38, 1.2, 6); rc(c, "#b8f850", 34.6, 24, 1.2, 8); rc(c, "#8ee020", 32.4, 18, 1.2, 4);
  } else if (key === "tisiphone") {
    for (let y = 40, i = 0; y > 12; y -= 5.5, i++) {
      const w = 1.6 + (i % 3) * 0.9;
      pg(c, "#ff5a1a", 28.4, y, 26.2 - w, y - 4, 28.8, y - 7 - (i % 2) * 2);
      pg(c, "#ff5a1a", 35.6, y - 2, 37.8 + w, y - 6, 35.2, y - 9 - ((i + 1) % 2) * 2);
      pg(c, "#ffc040", 28.8, y - 1, 27.4, y - 3.4, 29, y - 5);
      pg(c, "#ffe890", 35.2, y - 3, 36.4, y - 5.6, 35, y - 7);
    }
    pg(c, "#ff5a1a", 28.6, 8, 29.6, 3, 31, 8); pg(c, "#ff5a1a", 31.4, 8, 33, 2, 34.4, 8); pg(c, "#ffd060", 29.6, 8, 30.4, 5, 31, 8);
  } else if (key === "argenti") {
    for (let y = 40; y > 12; y -= 5) {
      ln(c, 27.6, y, 36.4, y - 5, 1.5, "#8a1424"); ln(c, 36.4, y, 27.6, y - 5, 1.5, "#b01a30");
      pg(c, "#c82a40", 27, y - 1, 24.8, y - 3, 27.6, y - 3); pg(c, "#c82a40", 37, y - 1, 39.2, y - 3, 36.4, y - 3);
      rc(c, "#ff8a94", 31.4, y - 3.4, 1.2, 1.2);
    }
    rc(c, "#7a1020", 28, 41, 8, 1.4);
  } else if (key === "malacoda") {
    // a chain wound round the grip and a loop hanging beside the blade
    for (let i = 0; i < 4; i++) { c.strokeStyle = "#1c1814"; c.lineWidth = 2.2; c.strokeRect(29.4, 46 + i * 2.6, 5.2, 2.2); c.strokeStyle = "#aaa298"; c.lineWidth = 1; c.strokeRect(29.4, 46 + i * 2.6, 5.2, 2.2); }
    const pts = [[35, 44], [40, 42], [44, 38], [46, 32], [45, 26], [42, 21], [39, 22], [38, 27], [39, 33], [41, 38]];
    pts.forEach(([x, y], i) => { c.strokeStyle = "#16120f"; c.lineWidth = 2.6; c.strokeRect(x - 1.7, y - 1.2 + (i % 2) * 0.6, 3.6, i % 2 ? 2.4 : 3.4); c.strokeStyle = i % 2 ? "#8e867c" : "#c4bcb0"; c.lineWidth = 1.1; c.strokeRect(x - 1.7, y - 1.2 + (i % 2) * 0.6, 3.6, i % 2 ? 2.4 : 3.4); });
  } else if (key === "lucifer") {
    for (let y = 38, i = 0; y > 10; y -= 6, i++) { ln(c, 29, y, 35, y - 4, 1.2, "#ffc840"); ln(c, 35, y, 29, y - 4, 1.2, "#ffe070"); }
    rc(c, "#ffffff", 32.2, 7, 1.2, 33);
    rc(c, "#ffffff", 22, 43, 20, 0.9);
  } else if (key === "cain") {   // dark steel, split from guard to point by a crack of blue fire
    ln(c, 30.4, 40, 30.4, 8, 0.8, "#4c4856"); ln(c, 34.4, 39, 34.4, 10, 0.7, "#24212a");
    const Z = [[33.6, 41], [34.6, 37], [32.4, 34], [29.4, 31], [33.4, 28.4], [34.8, 25], [31.6, 21.6], [29.6, 18.6], [33.2, 16], [34.2, 12.6], [31, 9.6], [33.2, 5.6]];
    for (const [w, col] of [[2.4, "#2348b8"], [1.4, "#4a90ff"], [0.6, "#b4dcff"]]) for (let i = 1; i < Z.length; i++) ln(c, Z[i - 1][0], Z[i - 1][1], Z[i][0], Z[i][1], w, col);
    for (const [x, y, s] of [[29.2, 31, -1], [35, 25, 1], [29.4, 18.6, -1], [34.6, 12.6, 1], [35, 36.6, 1]]) { pg(c, "#2348b8", x, y + 1.6, x + s * 4, y - 1.6, x + s * 3.6, y - 5.4, x + s * 1.8, y - 2.2, x, y - 1.6); pg(c, "#4a90ff", x, y + 0.8, x + s * 2.8, y - 1.4, x + s * 2.8, y - 3.6, x, y - 0.8); }
    for (const [x, s] of [[21, -1], [43, 1]]) { pg(c, "#4a90ff", x - 1, 43, x + s * 2.6, 40, x + s * 1.8, 37.6, x + 1, 42); rc(c, "#b4dcff", x - 0.5, 42.6, 1.2, 1.2); }
    ln(c, 31, 46, 33, 50, 0.9, "#4a90ff"); rc(c, "#b8b4c2", 31, 56.2, 1.4, 1.2);
  }
}
const swIconCache = {};
function swIcon(key, z) {   // a small picture of the sword (or of one relic's sword) for the menus
  const k = (key || "base") + z; if (swIconCache[k]) return swIconCache[k];
  const o = { k: "sword", rk: "sword_" + (key || "base"), c: key ? RELIC[key].c : "#a99eaa" };
  const cv = document.createElement("canvas"); cv.width = cv.height = 16 * z;
  const g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
  g.translate(8 * z, 8 * z); g.rotate(0.785); blit(g, ws(o), -9.2 * z, -10.6 * z, 0, 18.4 * z / 64);
  return swIconCache[k] = cv;
}

// ---------- relic icons: the relic items themselves (not the swords) — drops, Special inventory, Echo ----------
const relicIconCache = {};
function relicPaint(c, k) {   // 24 x 24 units
  const f = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const ell = (col, x, y, rx, ry, rot, a0, a1) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, a0 || 0, a1 == null ? 7 : a1); c.fill(); };
  const stroke = (col, w, fn) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "butt"; c.beginPath(); fn(); c.stroke(); };
  if (k === "midas") {   // a golden hand, melting at the wrist
    f("#6a4308", 8, 11, 9, 8); f("#d49a18", 9, 11, 7, 7); f("#f0c030", 10, 12, 5, 4);
    [[8, 4, 2, 8], [11, 2, 2, 10], [14, 3, 2, 9], [17, 6, 2, 7]].forEach(([x, y, w, h]) => { f("#6a4308", x - 0.7, y - 0.7, w + 1.4, h + 1.4); f("#e6b422", x, y, w, h); f("#fff0a0", x, y, 0.8, h - 1); });
    f("#6a4308", 4.6, 11.6, 5, 3); ell("#e6b422", 6, 13, 3, 1.5, -0.6); f("#fff0a0", 5.5, 12.4, 2, 0.8);
    f("#5a4a42", 8, 19, 9, 2); f("#a08878", 8.5, 19.2, 8, 0.8);
    f("#d49a18", 9, 21, 2, 3); f("#d49a18", 13, 21, 2, 2); f("#f0c030", 16, 20, 1.5, 4); f("#e6b422", 11.5, 20, 1.5, 2);
    f("#fff6b0", 12, 13, 1.2, 1.2);
  } else if (k === "cerberus") {   // a curved fang slick with acid
    stroke("#3a2a20", 7, () => c.arc(18, 5, 13, 1.35, 3.1)); stroke("#d8c8a8", 5, () => c.arc(18, 5, 13, 1.4, 3.05)); stroke("#f4ecd4", 1.6, () => c.arc(18, 5, 12, 1.5, 2.9));
    f("#3a2a20", 12, 2, 10, 8); f("#c8b490", 13, 3, 8, 6); f("#8a7258", 15, 4, 5, 3);
    for (const [x, y, w, h] of [[8, 8, 1.4, 9], [10, 13, 3, 1.4], [14, 6, 1.4, 5], [17, 8, 1.4, 6], [18, 12, 2, 8], [13, 9, 6, 1.4]]) f("#8ee020", x, y, w, h);
    f("#d4ff70", 9, 17, 1.6, 1.6); f("#8ee020", 19, 19, 1.6, 4); f("#d4ff70", 11, 11, 2, 2);
  } else if (k === "tisiphone") {   // the flaming viper
    stroke("#ff5a1a", 7, () => { c.moveTo(8, 7); c.bezierCurveTo(18, 7, 18, 13, 11, 14); c.bezierCurveTo(4, 15, 6, 22, 16, 21); });
    stroke("#2e2220", 5, () => { c.moveTo(8, 7); c.bezierCurveTo(18, 7, 18, 13, 11, 14); c.bezierCurveTo(4, 15, 6, 22, 16, 21); });
    stroke("#6a5048", 1.4, () => { c.moveTo(9, 6); c.bezierCurveTo(17, 6, 17, 12, 11, 13); });
    f("#ff5a1a", 3, 3, 9, 8); f("#3a2a28", 4, 4, 7, 6); f("#ff9a30", 4, 4, 2, 2); f("#ffe890", 4.4, 4.4, 1, 1); f("#8a1020", 4, 8, 5, 1.6); f("#fff0d0", 4.6, 8, 1, 1); f("#fff0d0", 7.6, 8, 1, 1);
    for (const [x, y] of [[5, 1], [8, 0], [11, 2], [18, 16], [3, 17], [19, 10], [14, 23]]) { f("#ff6a1a", x, y, 1.6, 2.6); f("#ffd060", x + 0.3, y + 1, 0.9, 1.4); }
  } else if (k === "argenti") {   // crimson flesh bound in thorns
    ell("#5a0c18", 12, 12, 6.4, 9.4, 0.15); ell("#b01a30", 12, 12, 5, 8, 0.15); ell("#e84860", 10.6, 9, 1.8, 3.4, 0.2); f("#ff8a94", 10, 8, 1, 2);
    stroke("#7a5a44", 1.8, () => { c.moveTo(4, 5); c.bezierCurveTo(18, 7, 6, 12, 19, 15); }); stroke("#a88868", 1, () => { c.moveTo(4, 5); c.bezierCurveTo(18, 7, 6, 12, 19, 15); });
    stroke("#7a5a44", 1.8, () => { c.moveTo(19, 4); c.bezierCurveTo(5, 8, 18, 13, 6, 20); }); stroke("#a88868", 1, () => { c.moveTo(19, 4); c.bezierCurveTo(5, 8, 18, 13, 6, 20); });
    for (const [x, y, a] of [[5, 5, 0], [19, 5, 1], [16, 10, 1], [8, 11, 0], [19, 15, 1], [7, 19, 0], [14, 16, 1], [11, 3, 0], [12, 22, 0]]) { f("#d02840", x - 1, y - 1, 2, 2); f("#ff6a7a", a ? x + 1 : x - 3, y - 2, 2, 1); f("#ff6a7a", a ? x : x - 1, y - 3.5, 1, 2); }
  } else if (k === "malacoda") {   // a broken blade shard bound in chains
    c.save(); c.translate(12, 12); c.rotate(0.6); f("#3a2e24", -3, -10.5, 6, 21); f("#8a6a48", -2.2, -9.5, 4.4, 19); f("#d0a878", 0.6, -9.5, 1.4, 19); f("#4a3a2e", -2.6, -10.5, 5.2, 2); c.restore();
    const links = [[5, 4, 0], [10, 2, 1], [16, 4, 0], [20, 9, 1], [19, 16, 0], [14, 20, 1], [8, 20, 0], [4, 15, 1], [6, 9, 0]];
    links.forEach(([x, y, o]) => { const w = o ? 3 : 4.4, h = o ? 4.4 : 3; c.lineWidth = 2.2; c.strokeStyle = "#1c1814"; c.strokeRect(x - w / 2, y - h / 2, w, h); c.lineWidth = 1; c.strokeStyle = o ? "#8e867c" : "#cfc6b8"; c.strokeRect(x - w / 2, y - h / 2, w, h); });
    for (const [x, y] of [[8, 6], [13, 12], [11, 18]]) { c.lineWidth = 2.2; c.strokeStyle = "#1c1814"; c.strokeRect(x - 1.5, y - 2.2, 3, 4.4); c.lineWidth = 1; c.strokeStyle = "#cfc6b8"; c.strokeRect(x - 1.5, y - 2.2, 3, 4.4); }
  } else if (k === "lucifer") {   // a halo, a blade and spread wings
    c.globalCompositeOperation = "source-over";
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c.save(); c.translate(12 + s * 3, 11 + i * 0.6); c.rotate(s * (-0.9 + i * 0.5)); ell("#fff2c8", s * 5, 0, 6.2 - i * 0.5, 1.5, 0); ell("#d8b070", s * 5, 0.6, 5.2 - i * 0.5, 0.7, 0); c.restore(); }
    for (const s of [-1, 1]) { c.save(); c.translate(12 + s * 4, 4); c.rotate(s * 0.5); ell("#ffe9a0", 0, 0, 1.2, 4, 0); c.restore(); }
    stroke("#ffd860", 1.6, () => c.arc(12, 9, 3.6, 0, 7)); stroke("#fffbe0", 0.6, () => c.arc(12, 9, 3.6, 0, 7));
    f("#ffe9a0", 11.2, 1, 1.6, 22); f("#ffffff", 11.7, 2, 0.6, 20); f("#ffe9a0", 9, 3, 6, 1); f("#ffd860", 10.4, 16, 3.2, 6); f("#fff6c8", 11.4, 14, 1.2, 8);
    for (const [x, y] of [[3, 7], [21, 8], [6, 19], [19, 20], [12, 0.5]]) { f("#fffbe0", x - 0.4, y - 1.6, 0.8, 3.2); f("#fffbe0", x - 1.6, y - 0.4, 3.2, 0.8); }
  } else if (k === "cain") {   // a heart of coal, still beating, with blue fire in its veins
    const poly = (col, ...v) => { c.fillStyle = col; c.beginPath(); c.moveTo(v[0], v[1]); for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]); c.fill(); };
    for (const [x, y, h, s] of [[4.6, 11, 7, -1], [8, 7, 6.6, -0.5], [13, 6, 6, 0.4], [18.6, 9, 7.6, 0.8], [20.4, 14, 6, 1]]) { poly("#2348b8", x - 1.8, y, x + s - 0.8, y - h * 0.55, x + s * 1.4, y - h, x + s + 1, y - h * 0.5, x + 1.8, y); poly("#4a90ff", x - 0.9, y, x + s * 0.8, y - h * 0.62, x + 0.9, y); }
    f("#141218", 7, 2.6, 4, 6); f("#6e6a76", 7.8, 2.6, 2.4, 5); f("#a09ca8", 7.8, 2.6, 2.4, 1.1); f("#141218", 12, 1.6, 4.4, 7); f("#5c5864", 12.8, 1.8, 2.8, 6); f("#a09ca8", 12.8, 1.8, 2.8, 1.1); f("#141218", 16.4, 5, 3.6, 4); f("#5c5864", 16.6, 5.6, 2.8, 2.4);
    poly("#141218", 4, 11, 6.4, 6.8, 11, 6.2, 16, 6, 20, 9, 20.6, 14, 17.4, 19, 12.8, 23.4, 8, 20, 4.4, 15.6);
    poly("#2e2b34", 5, 11.2, 7, 7.8, 11, 7.2, 15.6, 7, 19, 9.6, 19.6, 13.8, 16.6, 18.2, 12.8, 22, 8.6, 19.2, 5.4, 15.2);
    poly("#48444f", 6.4, 11, 8, 8.8, 11, 8.4, 10.6, 12, 8.6, 16, 6.8, 14.4); f("#6e6a76", 7.6, 9.8, 2, 1.2);
    for (const [w, col] of [[1.7, "#2348b8"], [1, "#4a90ff"], [0.45, "#c4e4ff"]]) for (const L of [[12.4, 7.6, 11.4, 11, 13.6, 14, 11.8, 17.4, 12.8, 21], [11.4, 11, 7.8, 12.6, 7, 15], [13.6, 14, 17, 12.6, 18.6, 10], [11.8, 17.4, 9.2, 18.2], [13.2, 15.4, 16.4, 16.6]]) stroke(col, w, () => { c.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]); });
  }
}
function relicIcon(key, z) {
  const ck = key + z; if (relicIconCache[ck]) return relicIconCache[ck];
  const cv = document.createElement("canvas"); cv.width = cv.height = 24 * z;
  const g = cv.getContext("2d"); g.imageSmoothingEnabled = false; g.scale(z, z); relicPaint(g, key);
  return relicIconCache[ck] = cv;
}
// live glow on the blade, drawn in the weapon's own coordinates (sprite pixel (sx, sy) sits at (sx - 32, sy - 50))
function swAura(g, key, t) {
  if (!key) return;
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const pix = (sx, sy, w, col, al) => { g.globalAlpha = al; g.fillStyle = col; g.fillRect(sx - 32 - w / 2, sy - 56 - w / 2, w, w); };
  if (key === "lucifer") {
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.045 + i * 0.77) % 1, sy = 6 + ((i * 11 + t * 0.35) % 40), sx = 32 + Math.sin(i * 2.3 + t * 0.03) * 7 * (0.4 + ph);
      const a = Math.sin(ph * 3.1416);
      pix(sx, sy, 1.6, "#fffbe0", a); if (a > 0.6) { pix(sx - 2, sy, 1, "#ffe070", a * 0.8); pix(sx + 2, sy, 1, "#ffe070", a * 0.8); pix(sx, sy - 2, 1, "#ffe070", a * 0.8); pix(sx, sy + 2, 1, "#ffe070", a * 0.8); }
    }
    pix(32, 22, 9, "#ffe58a", 0.1 + 0.05 * Math.sin(t * 0.1));
  } else if (key === "tisiphone") {
    for (let i = 0; i < 10; i++) {
      const up = ((t * 0.7 + i * 7) % 18), sy = 40 - (i * 3.7) % 34 - up * 0.5, sx = 32 + (h(i, Math.floor(t / 5)) - 0.5) * 9;
      pix(sx, sy, 1.6 + h(i, 3) * 1.4, up < 8 ? "#ffd060" : "#ff6a1a", 1 - up / 20);
    }
  } else if (key === "cerberus") {
    for (let i = 0; i < 5; i++) { const sy = 14 + ((t * 0.55 + i * 17) % 46), sx = 28 + (i * 5) % 9; pix(sx, sy, 1.4, "#a8f040", 0.9 - (sy - 14) / 60); }
  } else if (key === "argenti") {
    for (let i = 0; i < 4; i++) { const sy = 38 - ((t * 0.3 + i * 11) % 30); pix(29 + (i * 4) % 8, sy, 1.2, "#ff7a8a", 0.8 - (38 - sy) / 50); }
  } else if (key === "midas") {
    const sy = 40 - ((t * 0.6) % 46); pix(32, sy, 2, "#ffffff", 0.9); pix(32, sy + 3, 1, "#fff0a0", 0.6);
  } else if (key === "malacoda") {
    if (h(1, Math.floor(t / 7)) > 0.82) pix(40 + h(2, Math.floor(t / 7)) * 5, 26 + h(3, Math.floor(t / 7)) * 10, 1.2, "#e0d8cc", 0.9);
  } else if (key === "cain") {
    for (let i = 0; i < 9; i++) { const up = (t * 0.6 + i * 5) % 14, sy = 38 - i * 3.6 - up * 0.6, sx = 32 + (i % 2 ? 4.6 : -4.6) + (h(i, Math.floor(t / 5)) - 0.5) * 3; pix(sx, sy, 1.2 + h(i, 3), up < 6 ? "#b4dcff" : "#4a90ff", 1 - up / 15); }
    pix(32, 24, 9, "#4a90ff", 0.08 + 0.05 * Math.sin(t * 0.13));
  }
  g.globalAlpha = 1;
}

// ---------- menus: the sword and the relics (shown in Virgil's Echo and in the inventory's Special tab) ----------
function swStatsHTML() {
  const [lc, lh] = swLsPct(), as = pct1(SWD.as * 100);
  const chip = (l, v) => `<span class="rchip"><i>${l}</i>${v}</span>`;
  return `<div class="rstat"><b>Dante’s Sword</b><div class="rchips">${chip("Damage", SWD.d.toFixed(1))}${chip("Hit Rate", swHitRatePct() + "%")}${chip("Lifesteal", lc + "% · " + lh + "% HP")}${chip("Atk Speed", (as >= 0 ? "+" : "") + as + "%")}</div></div>`;
}
function relicCardHTML(k, act) {
  const R0 = RELIC[k], own = SWS.own.includes(k), on = swHas(k), first = !(SWS.used && SWS.used.includes(k)), ok = first || swCanSwitch() ? "" : "disabled";
  const cost = first ? "free" : SW_SWITCH.gold + "c + " + SW_SWITCH.blood + " blood";
  const tag = on ? `<em class="on" style="color:${R0.c}">${SWS.rel === k ? "Worn first" : "Worn second"}</em>` : own ? `<em>Owned</em>` : `<em class="no">Not found</em>`;
  const body = own ? `<div class="rs">${R0.lines.join(" · ")}</div>` : `<div class="muted">${R0.how}</div>`;
  let btn = "";
  if (own && !on) {
    if (act) btn = `<button data-r="${k}" ${ok}>${first ? "Awaken" : SWS.rel ? "Switch" : "Reactivate"}<small>${cost}</small></button>` + (SWS.rel && !R0.solo && !swSolo(SWS.rel) ? `<button data-r2="${k}" ${ok}>${SWS.rel2 ? "As second" : "Add second"}<small>${cost}</small></button>` : "");
    else btn = `<small class="muted">at Virgil</small>`;
  } else if (act && k === SWS.rel2) btn = `<button data-r="${k}">Make first<small>free</small></button><button data-r2="none">Take off<small>free</small></button>`;
  return `<div class="rl${on ? " act" : ""}${own ? "" : " lock"}" style="${on ? `border-color:${R0.c}` : ""}"><span data-sw="${own ? k : "lock"}"></span><div class="ri"><b style="color:${own ? R0.c : "#8a8090"}">${own ? R0.n : "Unknown Relic"}</b>${tag}${body}</div><div class="ra">${btn}</div></div>`;
}
function swTabHTML(act) {
  let h = swStatsHTML();
  const q = swPairing();
  if (q) h += `<div class="rpair" style="border-color:${q.c}"><b style="color:${q.c}">${q.n}:</b> ${q.t}.</div>`;
  h += `<p class="rnote">Two relics can be worn: the first shapes the sword, the second one’s drawbacks count half, and every pair has a power of its own · first awakening free · a change costs ${SW_SWITCH.gold} coins + ${SW_SWITCH.blood} Imp’s Blood (you carry ${invCount("s_blood")})</p>`;
  const steel = `<div class="rl${!SWS.rel ? " act" : ""}" style="${!SWS.rel ? "border-color:#a99eaa" : ""}"><span data-sw="base"></span><div class="ri"><b>Plain steel</b>${!SWS.rel ? `<em class="on" style="color:#a99eaa">Active</em>` : ""}<div class="rs">Hit Rate 80% · Lifesteal 25% / 4% max HP</div></div><div class="ra">${act && SWS.rel ? `<button data-r="none">Sheathe<small>free</small></button>` : ""}</div></div>`;
  const rank = k => k === SWS.rel ? 0 : k === SWS.rel2 ? 1 : SWS.own.includes(k) ? 2 : 3, order = RELIC_IDS.slice().sort((x, y) => rank(x) - rank(y));
  if (!SWS.rel) h += steel;
  for (const k of order) { h += relicCardHTML(k, act); if (k === (SWS.rel2 || SWS.rel)) h += steel; }
  return h;
}
function swWireIcons(root) {
  root.querySelectorAll("[data-swd]").forEach(sp => { const cv = swIcon(SWS.rel, 2), n = document.createElement("canvas"); n.width = cv.width; n.height = cv.height; n.getContext("2d").drawImage(cv, 0, 0); n.style.cssText = "width:30px;height:30px;image-rendering:pixelated"; sp.replaceWith(n); });
  root.querySelectorAll("[data-sw]").forEach(sp => { const k = sp.dataset.sw; if (k === "lock") { const q = document.createElement("div"); q.textContent = "?"; q.style.cssText = "width:30px;height:30px;border:1px dashed #5a5060;color:#7a7080;display:flex;align-items:center;justify-content:center;border-radius:4px"; sp.replaceWith(q); } else { const cv = (k === "base" ? swIcon(null, 2) : relicIcon(k, 2)); cv.style.cssText = "width:30px;height:30px;image-rendering:pixelated"; sp.replaceWith(cv.cloneNode ? (() => { const n = document.createElement("canvas"); n.width = cv.width; n.height = cv.height; n.getContext("2d").drawImage(cv, 0, 0); n.style.cssText = cv.style.cssText; return n; })() : cv); } });
}
try { swRecalc(); } catch (e) {}
