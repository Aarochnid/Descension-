// ===== Virgil's book & Echo, inventory, drops, flasks, Portal Staff, Endless Grinding Mode =====
// Virgil no longer wanders into trials. Beating him (Circle I, Trial 10) earns his book. The book sits in
// the 15-slot inventory; opening it summons Virgil's Echo, who crafts, brews and buys monster drops.

// ---------- materials ----------
// part / organ / essence for every foe; the circle NPCs also carry a rare "unique" fourth material.
const MAT_DEF = {
  imp:         { tier: 0, c: "#c8542a", m: ["Imp Horn", "Imp Gland", "Ember Dust"] },
  brute:       { tier: 0, c: "#8a5a3a", m: ["Brute Hide", "Brute Marrow", "Rage Essence"] },
  wraith:      { tier: 0, c: "#7a9ad8", m: ["Wraith Shroud", "Ectoplasm", "Soul Wisp"] },
  succubus:    { tier: 1, c: "#d04a8a", m: ["Succubus Horn", "Charm Gland", "Lust Essence", "Kiss of Ruin"] },
  hound:       { tier: 2, c: "#ff7a1c", m: ["Hound Fang", "Scorched Liver", "Cinder Essence", "Ember Collar"] },
  fatdemon:    { tier: 2, c: "#7ad63a", m: ["Demon Tusk", "Acid Gland", "Gluttony Essence", "Bloated Stomach"] },
  golden:      { tier: 3, c: "#ffd04a", m: ["Gilded Plate", "Soldier's Heart", "Avarice Essence", "Golden Plume"] },
  wrath:       { tier: 4, c: "#e03a2a", m: ["Wrath Knucklebone", "Boiling Gall", "Fury Essence", "Rage Brand"] },
  gorgon:      { tier: 5, c: "#6ad04a", m: ["Gorgon Scale", "Venom Sac", "Petrify Essence", "Snake Fang"] },
  centaur:     { tier: 6, c: "#c89050", m: ["Centaur Hoof", "Horse Heart", "Wild Essence", "Bowstring Sinew"] },
  minotaur:    { tier: 6, c: "#a86a38", m: ["Minotaur Horn", "Bull Heart", "Labyrinth Essence", "Bronze Nose Ring"] },
  illusionist: { tier: 7, c: "#58b8ff", m: ["Mirage Cloth", "Mind Gland", "Illusion Essence", "Mirror Shard"] },
  fallen:      { tier: 8, c: "#9a9ab8", m: ["Black Feather", "Fallen Heart", "Grace Essence", "Broken Halo"] },
  lesser:      { tier: 8, c: "#d83a32", m: ["Trident Tip", "Imp-Lord Liver", "Malice Essence", "Pitch Blood"] }
};
const MAT_CATS = ["part", "organ", "essence", "unique"];
const MAT_BASE = { part: 4, organ: 7, essence: 9, unique: 26 };
const MAT_CHANCE = { part: 0.56, organ: 0.36, essence: 0.32, unique: 0.15 };   // foes are few, so each one carries more
const MAT_CATN = { part: "Body part", organ: "Organ", essence: "Essence", unique: "Unique" };

const SPECIAL = {
  s_heart: { n: "Imp's Heart",   d: "Portal Staff battery. Dropped by Imps (30%).",         c: "#e0402c", from: "imp" },
  s_spine: { n: "Brute's Spine", d: "Portal Staff shaft. Dropped by Brutes (30%).",         c: "#e8dcb8", from: "brute" },
  s_eye:   { n: "Wraith's Eye",  d: "Portal Staff crown. Dropped by Wraiths (30%).",        c: "#7ad4ff", from: "wraith" },
  s_blood: { n: "Imp's Blood",   d: "Pays for switching Boss Relics at Virgil's Echo. Dropped by Imps (60%).", c: "#b01828", from: "imp", ch: 0.6 },
  orb:     { n: "Blue Orb",      d: "Infinite uses of the Endless portal. Illusionists (9%).", c: "#46aeff" },
  book:    { n: "Virgil's Book", d: "Use it to summon Virgil's Echo, then walk up and speak with him.", c: "#d8b050" },
  staff:   { n: "Portal Staff",  d: "Opens a portal to Endless Grinding Mode.",            c: "#b070ff" }
};
const FLASK = {
  f_heal1: { n: "Lesser Healing Flask",  c: "#e05a6a", d: "Restores 60 HP.",                               need: { organ: 2 } },
  f_heal2: { n: "Greater Healing Flask", c: "#ff2a4a", d: "Restores 130 HP.",                              need: { organ: 3, essence: 2 } },
  f_clean: { n: "Cleansing Flask",       c: "#9af0d0", d: "Cures poison, acid, burning, chill; +30 HP.",   need: { essence: 2, part: 1 } },
  f_fury:  { n: "Flask of Fury",         c: "#ff8a2a", d: "+25% damage dealt for 45 s.",                   need: { part: 2, essence: 1 }, buff: "fury", t: 45 },
  f_haste: { n: "Flask of Haste",        c: "#ffe84a", d: "+25% speed, faster dodges for 45 s.",           need: { essence: 2, organ: 1 }, buff: "haste", t: 45 },
  f_iron:  { n: "Ironhide Flask",        c: "#a8b0c0", d: "-30% damage taken for 45 s.",                   need: { part: 3 }, buff: "iron", t: 45 },
  f_ward:  { n: "Warding Flask",         c: "#c8a0ff", d: "Immune to poison, acid and burning for 60 s.",  need: { essence: 2, part: 2 }, buff: "ward", t: 60 },
  f_fort:  { n: "Flask of Fortune",      c: "#ffd04a", d: "+60% coins from kills for 60 s.",               need: { unique: 1, part: 2 }, buff: "fort", t: 60 }
};
const FLASK_IDS = Object.keys(FLASK);
const BUFF_N = { fury: "Fury", haste: "Haste", iron: "Ironhide", ward: "Warding", fort: "Fortune" };
const INV_MAX = 15, STACK_M = 20, STACK_F = 9;

function itemDef(id) {
  if (id.startsWith("m:")) {
    const [, t, i] = id.split(":"), D = MAT_DEF[t], k = +i, cat = MAT_CATS[k];
    return { id, n: D.m[k], cat, c: D.c, kind: "mat", max: STACK_M, v: Math.round(MAT_BASE[cat] * (1 + D.tier * 0.3)), d: `${MAT_CATN[cat]} · sells for ${Math.round(MAT_BASE[cat] * (1 + D.tier * 0.3))}c. Brewing ingredient.`, src: t, k };
  }
  if (FLASK[id]) return { id, n: FLASK[id].n, c: FLASK[id].c, kind: "flask", max: STACK_F, d: FLASK[id].d };
  const S = SPECIAL[id];
  return { id, n: S.n, c: S.c, kind: id === "book" ? "book" : id === "staff" ? "staff" : id === "orb" ? "orb" : "special", max: 1, d: S.d };
}
const SPEC_STACK = { s_heart: 9, s_spine: 9, s_eye: 9, s_blood: 20 };

// ---------- inventory ----------
var inv = [];            // [{ id, n, ch? }]
var bookPend = 0, invSel = 0, epor = null, endless = null, lootNear = 0;
const invMax = id => SPEC_STACK[id] || itemDef(id).max;
function invCount(id) { let c = 0; for (const s of inv) if (s.id === id) c += s.n; return c; }
function invCat(cat) { let c = 0; for (const s of inv) { const d = itemDef(s.id); if (d.kind === "mat" && d.cat === cat) c += s.n; } return c; }
function invRoom(id) {
  let r = 0; const m = invMax(id);
  for (const s of inv) if (s.id === id) r += m - s.n;
  return r + (INV_MAX - inv.length) * m;
}
function invAdd(id, k = 1, extra) {
  if ((id === "book" || id === "orb") && invCount(id)) return 0;   // one of each
  if (invRoom(id) < k) return 0;
  const m = invMax(id);
  while (k > 0) {
    let s = inv.find(q => q.id === id && q.n < m && !extra);
    if (!s) { s = { id, n: 0 }; if (extra) Object.assign(s, extra); inv.push(s); }
    const a = Math.min(k, m - s.n); s.n += a; k -= a;
  }
  invSort(); lootSave();
  return 1;
}
function invTake(id, k = 1) {
  if (invCount(id) < k) return 0;
  for (let i = inv.length - 1; i >= 0 && k > 0; i--) if (inv[i].id === id) { const a = Math.min(k, inv[i].n); inv[i].n -= a; k -= a; if (!inv[i].n) inv.splice(i, 1); }
  lootSave(); return 1;
}
function invTakeCat(cat, k) {   // spends the cheapest materials of a category first
  const list = inv.filter(s => { const d = itemDef(s.id); return d.kind === "mat" && d.cat === cat; }).sort((a, b) => itemDef(a.id).v - itemDef(b.id).v);
  for (const s of list) { while (k > 0 && s.n > 0) { s.n--; k--; } }
  inv = inv.filter(s => s.n > 0); lootSave();
}
function invSort() {
  const rk = s => { const d = itemDef(s.id); return d.kind === "book" ? 0 : d.kind === "staff" ? 1 : d.kind === "orb" ? 2 : d.kind === "special" ? 3 : d.kind === "flask" ? 4 : 5; };
  inv.sort((a, b) => rk(a) - rk(b) || (a.id < b.id ? -1 : 1));
}
var eq = [null, null, null, null];   // the equipped hotbar: ids of flasks / the book / the staff, clickable at the bottom of the screen
function lootSave() {
  try { sSet(slotKey("inf_inv"), JSON.stringify(inv)); sSet(slotKey("inf_eq"), JSON.stringify(eq)); } catch (e) {}
  try { swSave(); } catch (e) {}
}
function lootLoad() {
  let o = []; try { o = JSON.parse(sGet(slotKey("inf_inv"), "[]")); } catch (e) {}
  inv = (Array.isArray(o) ? o : []).filter(s => s && typeof s.id === "string" && s.n > 0 && (SPECIAL[s.id] || FLASK[s.id] || /^m:[a-z]+:[0-3]$/.test(s.id))).slice(0, INV_MAX);
  if (va && !invCount("book")) invAdd("book", 1);    // saves from before the book existed
  invSort();
  let q = []; try { q = JSON.parse(sGet(slotKey("inf_eq"), "[]")); } catch (e) {}
  try { swLoad(); loreReload(); } catch (e) {}
  eq = [0, 1, 2, 3].map(i => (Array.isArray(q) && typeof q[i] === "string" && invCount(q[i]) ? q[i] : null));
}
function lootReset() { try { swReset(); } catch (e) {} inv = []; eq = [null, null, null, null]; bookPend = 0; endless = null; epor = null; p.buff = {}; }
function hasBook() { return invCount("book") > 0; }
function lootToast(id) { const d = itemDef(id); fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.6, l: 40, c: d.c, t: "+ " + d.n }); }

// ---------- drops ----------
function lootDrop(e) {
  if (e.boss || e.lcl || e.mn || daily) return;
  const D = MAT_DEF[e.t]; if (!D) return;
  const mult = e.elite ? 1.8 : 1, tf = e.t, ids = [];
  for (let k = 0; k < D.m.length && ids.length < 3; k++) if (R() < MAT_CHANCE[MAT_CATS[k]] * mult) ids.push(`m:${tf}:${k}`);
  for (const id in SPECIAL) if (SPECIAL[id].from === tf && R() < (SPECIAL[id].ch || 0.3)) ids.push(id);
  if (tf === "illusionist" && !invCount("orb") && R() < 0.09) ids.push("orb");
  ids.forEach((id, i) => dr.push({ x: e.x + (i - (ids.length - 1) / 2) * 12 + (R() - 0.5) * 8, it: id }));
}
function lootPick(d) {   // returns 1 when the item was taken
  if (!invAdd(d.it, 1)) { if (!d.full) { d.full = 1; say("Inventory full (15/15)"); } return 0; }
  SFX.ui(); lootToast(d.it); return 1;
}

// ---------- flasks & buffs ----------
function flaskUse(id) {
  const F = FLASK[id]; if (!F || !invCount(id)) return 0;
  if (id === "f_heal1" || id === "f_heal2") { if (p.hp >= p.mhp) { say("Already at full health"); return 0; } heal(id === "f_heal1" ? 60 : 130); }
  else if (id === "f_clean") { p.psn = 0; p.acid = 0; p.brn = 0; p.chill = 0; heal(30); }
  else { p.buff = p.buff || {}; p.buff[F.buff] = F.t * 60; say(`${BUFF_N[F.buff]} — ${F.t} s`); }
  invTake(id, 1); SFX.heal(); burst(p.x, p.y - 24, 14, F.c);
  return 1;
}
function eqKind(id) { const d = itemDef(id); return d && (d.kind === "flask" || d.kind === "book" || d.kind === "staff"); }
function eqToggle(id) {
  const at = eq.indexOf(id);
  if (at >= 0) { eq[at] = null; lootSave(); return 0; }
  const f = eq.indexOf(null);
  if (f < 0 || !eqKind(id)) { say(f < 0 ? "All four equip slots are full" : "That cannot be equipped"); return 0; }
  eq[f] = id; lootSave(); return 1;
}
function eqUse(i) {
  if (st !== "play" || paused || modalMode) return;
  const id = eq[i]; if (!id) return;
  if (!invCount(id)) { eq[i] = null; lootSave(); return; }
  const d = itemDef(id);
  if (d.kind === "flask") flaskUse(id);
  else if (d.kind === "book") openEcho();
  else if (d.kind === "staff") staffUse();
  if (!invCount(id)) { eq[i] = null; lootSave(); }
}
function quickHeal() {
  if (p.hp >= p.mhp) { say("Already at full health"); return; }
  const miss = p.mhp - p.hp;
  const order = miss >= 110 ? ["f_heal2", "f_heal1"] : ["f_heal1", "f_heal2"];
  for (const id of order) if (invCount(id)) { flaskUse(id); return; }
  say("No healing flask");
}
function lootTick() {
  if (!p.buff) p.buff = {};
  for (const k in p.buff) if (p.buff[k] > 0) p.buff[k]--;
  if (p.buff.ward > 0) { p.psn = 0; p.acid = 0; p.brn = 0; }
}
const buffOn = k => p.buff && p.buff[k] > 0;

// ---------- crafting, brewing, selling ----------
function canCraft(need) {
  for (const k in need) {
    if (MAT_CATS.includes(k)) { if (invCat(k) < need[k]) return 0; }
    else if (invCount(k) < need[k]) return 0;
  }
  return 1;
}
function craftPay(need) { for (const k in need) { if (MAT_CATS.includes(k)) invTakeCat(k, need[k]); else invTake(k, need[k]); } }
const STAFF_NEED = { s_heart: 1, s_spine: 1, s_eye: 1 };
function craftStaff() {
  if (invCount("staff")) { say("You already carry a Portal Staff"); return 0; }
  if (!canCraft(STAFF_NEED)) return 0;
  craftPay(STAFF_NEED);
  if (!invAdd("staff", 1, { ch: 3 })) { for (const k in STAFF_NEED) invAdd(k, 1); say("Inventory full"); return 0; }
  SFX.fuse(); say("Virgil's Echo crafts a Portal Staff"); return 1;
}
function brew(id) {
  const F = FLASK[id]; if (!F || !canCraft(F.need)) return 0;
  if (invRoom(id) < 1 && !(Object.keys(F.need).reduce((a, k) => a + F.need[k], 0) > 1)) { say("Inventory full"); return 0; }
  const before = inv.map(s => ({ ...s }));
  craftPay(F.need);
  if (!invAdd(id, 1)) { inv = before; lootSave(); say("Inventory full"); return 0; }
  SFX.fuse(); return 1;
}
function sellItem(id, k) {
  const d = itemDef(id); if (d.kind !== "mat") return 0;
  k = Math.min(k, invCount(id)); if (!k) return 0;
  invTake(id, k); p.gd += d.v * k; SFX.coin();
  return d.v * k;
}

// ---------- the book scene (Virgil gives Dante his book) ----------
function bookScene() {
  if (!MODAL || hasBook()) return;
  paused = 1; modalMode = "bookgift"; MODAL.hidden = false;
  const lines = [
    "“You struck true, Dante. Few have the will to strike their guide.”",
    "“Take this. Every verse of the descent I have ever walked is written within.”",
    "“Open it, and my Echo will answer: I shall craft, brew, and trade for what the dead leave behind.”",
    "“Go down. I will be with you, in the margins.”"
  ];
  MODAL.innerHTML = `<div class="mbox" style="text-align:center;width:min(92vw,420px)">
    <h2>Virgil’s Gift</h2>
    <canvas id="bkc" width="320" height="170" style="width:100%;image-rendering:pixelated;background:#0a0710;border:1px solid #4a3a2a"></canvas>
    <p id="bkt" class="muted" style="min-height:64px;margin:8px 0"></p>
    <div class="macts"><button id="bkn" class="primary">Continue</button></div>
  </div>`;
  const cv = document.getElementById("bkc"), g = cv.getContext("2d"), tx = document.getElementById("bkt"), btn = document.getElementById("bkn");
  let t0 = 0, li = 0, ch = 0, done = 0, raf = 0;
  const ic = itemIcon("book", 4);
  const frame = () => {
    if (modalMode !== "bookgift") return;
    t0++;
    g.clearRect(0, 0, 320, 170);
    const gr = g.createRadialGradient(160, 110, 4, 160, 110, 120); gr.addColorStop(0, "rgba(216,176,80,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 320, 170);
    g.fillStyle = "#1a1220"; g.fillRect(0, 140, 320, 30);
    // Dante (left) and Virgil (right) as simple silhouettes
    const sil = (x, c, robe, laurel) => { g.fillStyle = c; g.fillRect(x - 8, 92, 16, 48); g.fillStyle = robe; g.fillRect(x - 10, 110, 20, 30); g.fillStyle = "#d8b08a"; g.beginPath(); g.arc(x, 84, 8, 0, 7); g.fill(); if (laurel) { g.strokeStyle = "#7ab04a"; g.lineWidth = 2; g.beginPath(); g.arc(x, 82, 9, 3.6, 5.8); g.stroke(); } };
    sil(70, "#5a1a1a", "#7a1c1c", 1); sil(250, "#3a3a52", "#5a5a7a", 1);
    const rise = Math.min(1, t0 / 60), bob = Math.sin(t0 / 14) * 3;
    const bx = 250 - 90 * rise, by = 100 - 6 * rise + bob;
    g.save(); g.globalAlpha = 0.5 + 0.3 * Math.sin(t0 / 8); g.fillStyle = "#ffe07a"; g.beginPath(); g.arc(bx, by, 22, 0, 7); g.fill(); g.restore();
    g.drawImage(ic, bx - ic.width / 2, by - ic.height / 2);
    if (t0 % 3 === 0 && !done) { if (ch < lines[li].length) ch++; }
    tx.textContent = lines[li].slice(0, ch);
    btn.textContent = ch >= lines[li].length ? (li >= lines.length - 1 ? "Take the book" : "Continue") : "…";
    raf = requestAnimationFrame(frame);
  };
  btn.onclick = () => {
    SFX.unlock(); SFX.ui();
    if (ch < lines[li].length) { ch = lines[li].length; return; }
    if (li < lines.length - 1) { li++; ch = 0; return; }
    done = 1; cancelAnimationFrame(raf);
    if (!hasBook()) { if (!invAdd("book", 1)) { inv.pop(); invAdd("book", 1); } }
    closeModal(); say("Virgil’s Book added to your inventory"); SFX.fuse(); lootSave(); sav();
  };
  frame();
}

// ---------- icons ----------
const ICC = {};
function itemIcon(id, z) {
  z = z || 2; const key = id + "@" + z; if (ICC[key]) return ICC[key];
  const S = 16, cv = document.createElement("canvas"); cv.width = S * z; cv.height = S * z;
  const g = cv.getContext("2d"); g.scale(z, z); g.imageSmoothingEnabled = false;
  const d = itemDef(id), c = d.c, r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const circ = (x, y, rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
  if (d.kind === "mat") {
    const cat = d.cat;
    if (cat === "part") { g.fillStyle = "#1a1210"; g.beginPath(); g.moveTo(3, 13); g.lineTo(7, 2); g.lineTo(13, 6); g.lineTo(11, 14); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(4, 12); g.lineTo(7, 4); g.lineTo(12, 7); g.lineTo(10, 13); g.closePath(); g.fill(); r(6, 5, 2, 4, "#ffffff55"); }
    else if (cat === "organ") { circ(8, 8.5, 6, "#1a1210"); circ(8, 8.5, 5, c); circ(6.5, 6.5, 1.8, "#ffffff66"); r(7, 1, 2, 3, "#1a1210"); r(8, 4, 1, 2, c); }
    else if (cat === "essence") { g.fillStyle = "#1a1210"; g.beginPath(); g.moveTo(8, 1); g.bezierCurveTo(14, 8, 12, 15, 8, 15); g.bezierCurveTo(4, 15, 2, 8, 8, 1); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(8, 3); g.bezierCurveTo(12, 8, 11, 13, 8, 13.5); g.bezierCurveTo(5, 13.5, 4, 8, 8, 3); g.fill(); r(6, 7, 1.5, 3, "#ffffff88"); }
    else { g.fillStyle = "#1a1210"; g.beginPath(); g.moveTo(8, 0.5); g.lineTo(15, 8); g.lineTo(8, 15.5); g.lineTo(1, 8); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(8, 2.5); g.lineTo(13, 8); g.lineTo(8, 13.5); g.lineTo(3, 8); g.closePath(); g.fill(); g.fillStyle = "#ffffff77"; g.beginPath(); g.moveTo(8, 2.5); g.lineTo(3, 8); g.lineTo(8, 8); g.closePath(); g.fill(); r(7, 6, 2, 2, "#fff"); }
  } else if (d.kind === "flask") {
    r(6, 1, 4, 2, "#8a6a3a"); r(6, 3, 4, 3, "#c8d8e0"); g.fillStyle = "#1a1a24"; g.beginPath(); g.moveTo(6, 6); g.lineTo(2, 13); g.lineTo(3, 15); g.lineTo(13, 15); g.lineTo(14, 13); g.lineTo(10, 6); g.closePath(); g.fill();
    g.fillStyle = c; g.beginPath(); g.moveTo(5.5, 8.5); g.lineTo(3, 13); g.lineTo(4, 14); g.lineTo(12, 14); g.lineTo(13, 13); g.lineTo(10.5, 8.5); g.closePath(); g.fill(); r(5, 10, 2, 2, "#ffffff77");
  } else if (id === "book") {
    r(2, 2, 12, 13, "#1a0e08"); r(3, 3, 10, 11, "#6a2418"); r(3, 3, 2, 11, "#4a160e"); r(6, 5, 5, 1, "#d8b050"); r(6, 8, 5, 1, "#d8b050"); r(6, 11, 4, 1, "#d8b050"); r(12, 3, 1, 11, "#d8c8a0"); circ(8.5, 7, 0.1, c);
  } else if (id === "staff") {
    g.strokeStyle = "#1a1210"; g.lineWidth = 3; g.beginPath(); g.moveTo(3, 15); g.lineTo(10, 5); g.stroke(); g.strokeStyle = "#e8dcb8"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, 15); g.lineTo(10, 5); g.stroke();
    circ(11, 4.5, 4.2, "#1a1210"); circ(11, 4.5, 3.2, "#e8f4ff"); circ(11, 4.5, 1.6, "#7a4aff"); circ(11, 4.5, 0.7, "#10102a"); circ(5.8, 12, 1.5, "#e0402c");
  } else if (id === "orb") { circ(8, 8, 7, "#102a4a"); circ(8, 8, 6, "#46aeff"); circ(6, 6, 2.2, "#d8f4ff"); circ(10, 10, 1.4, "#2a7ad8"); }
  else if (id === "s_heart") { circ(6, 6, 3.6, "#1a1010"); circ(10, 6, 3.6, "#1a1010"); g.fillStyle = "#1a1010"; g.beginPath(); g.moveTo(2, 7); g.lineTo(8, 15); g.lineTo(14, 7); g.fill(); circ(6, 6, 2.8, c); circ(10, 6, 2.8, c); g.fillStyle = c; g.beginPath(); g.moveTo(3.4, 7.4); g.lineTo(8, 13.5); g.lineTo(12.6, 7.4); g.fill(); r(5, 4.5, 2, 1.5, "#ffffff77"); }
  else if (id === "s_spine") { for (let i = 0; i < 5; i++) { r(5, 1 + i * 3, 6, 2.5, "#1a1410"); r(5.6, 1.4 + i * 3, 4.8, 1.6, c); r(3, 2 + i * 3, 2, 1, c); r(11, 2 + i * 3, 2, 1, c); } }
  else if (id === "s_eye") { g.fillStyle = "#101820"; g.beginPath(); g.ellipse(8, 8, 7.5, 5.5, 0, 0, 7); g.fill(); g.fillStyle = "#e8f0f8"; g.beginPath(); g.ellipse(8, 8, 6.4, 4.4, 0, 0, 7); g.fill(); circ(8, 8, 3.2, c); circ(8, 8, 1.4, "#0a1018"); r(9, 6.4, 1.4, 1.4, "#fff"); }
  else if (id === "s_blood") {   // a small phial with a drop above it
    r(6, 6, 4, 2, "#8a6a3a"); circ(8, 11.3, 4.4, "#1a1014"); circ(8, 11.3, 3.5, "#3a2028"); g.fillStyle = c; g.beginPath(); g.arc(8, 11.3, 3.5, 0.15, 2.99); g.fill(); r(6, 9, 1, 3, "#ffffff66");
    g.fillStyle = "#1a1014"; g.beginPath(); g.moveTo(8, -0.4); g.quadraticCurveTo(11.4, 4.2, 8, 5.4); g.quadraticCurveTo(4.6, 4.2, 8, -0.4); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(8, 1); g.quadraticCurveTo(10, 4, 8, 4.6); g.quadraticCurveTo(6, 4, 8, 1); g.fill();
  }
  ICC[key] = cv; return cv;
}

// ---------- modal styles ----------
(function () {
  try { if (typeof document === "undefined" || !document.head || !document.createElement) return; } catch (e) { return; }
  const s = document.createElement("style");
  s.textContent = `
  #ivb{position:fixed;top:max(6px,env(safe-area-inset-top));right:calc(max(8px,env(safe-area-inset-right)) + 54px);z-index:6;width:42px;height:42px;border:0;border-radius:50%;background:#1a0f10cc;color:#e8d8b0;cursor:pointer;font:700 12px/1 serif;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1px #5a3a2a inset}
  #eqb{position:fixed;left:50%;bottom:max(4px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:6;display:flex;gap:3px;pointer-events:none}
  @media (hover:hover) and (pointer:fine){#eqb{left:auto;right:calc(var(--fx,0px) + 10px);bottom:calc(var(--fy,0px) + 9px);transform:none;gap:4px}#eqb .eqs{width:var(--eq,40px)!important;height:var(--eq,40px)!important}#eqb .eqs canvas{width:68%!important;height:68%!important}#eqb .eqs i{font-size:10px!important;color:#d8c08a}#eqb .eqs:not(:has(canvas)){opacity:.55}}
  #eqb .eqs{pointer-events:auto;position:relative;width:32px;height:32px;border:1px solid #6a4a3a;border-radius:5px;background:#140b0ccc;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center}
  #eqb .eqs canvas{width:22px;height:22px;image-rendering:pixelated}
  #eqb .eqs b{position:absolute;right:3px;bottom:1px;font:700 9px/1 sans-serif;color:#ffe9a8;text-shadow:0 1px 2px #000}
  #eqb .eqs i{position:absolute;left:3px;top:1px;font:normal 7px/1 sans-serif;color:#a89070}
  #eqb .eqs:active{transform:scale(.92)}
    #ivb canvas{width:28px;height:28px;image-rendering:pixelated}
  #ivb:active{transform:scale(.92)}
  @media (hover:none) and (pointer:coarse) and (min-width:740px){#eqb .eqs{width:40px;height:40px}#eqb .eqs canvas{width:28px;height:28px}#eqb .eqs i{font-size:9px}}
  @media (hover:none) and (pointer:coarse){#eqb.high{bottom:auto;top:calc(max(4px,env(safe-area-inset-top)) + 4px)}#eqb.high .eqs:not(:has(canvas)){display:none}}   /* before a guardian: clear of his bar */
  body.scene #ivb,body.scene #eqb{display:none}
  @media (hover:none) and (pointer:coarse){#ivb{width:54px;height:54px;right:calc(max(8px,env(safe-area-inset-right)) + 68px)}}
  .ivg{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:8px 0}
  .ivg .slot{position:relative;aspect-ratio:1;background:#120c0e;border:1px solid #4a3030;border-radius:4px;display:flex;align-items:center;justify-content:center;padding:0;min-height:44px}
  .ivg .slot.sel{border-color:#e8c060;background:#2a1a14}
  .ivg .slot canvas{width:70%;image-rendering:pixelated}
  .ivg .slot b{position:absolute;right:3px;bottom:1px;font-size:11px;color:#fff;text-shadow:0 0 3px #000}
  .ivd{min-height:54px;font-size:13px;text-align:left;background:#0d0809;border:1px solid #3a2626;border-radius:4px;padding:6px 8px;margin-bottom:6px}
  .ivr{display:flex;gap:6px;flex-wrap:wrap}.ivr button{flex:1;min-width:84px}
  .ecl{display:flex;flex-direction:column;gap:5px;max-height:44vh;overflow:auto;margin:6px 0}
  .ecl button{text-align:left;display:flex;gap:8px;align-items:center}.ecl button canvas{width:26px;image-rendering:pixelated;flex:none}
  .ecl small{opacity:.8}
  .rstat{background:#0d0809;border:1px solid #3a2626;border-radius:4px;padding:6px 8px;margin-bottom:6px;text-align:left}
  .rchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.rchip{background:#1a1012;border:1px solid #3a2626;border-radius:3px;padding:1px 6px;font-size:12.5px}.rchip i{font-style:normal;opacity:.6;margin-right:4px}
  .rpair{margin:6px 0;padding:6px 9px;border:1px solid;border-radius:4px;background:#1a0e10;font-size:13px;text-align:left}.rl .ra{display:flex;flex-direction:column;gap:4px}
  .rnote{margin:2px 0 6px;font-size:12.5px;opacity:.8;text-align:left}
  .rl{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:start;background:#0d0809;border:1px solid #3a2626;border-radius:4px;padding:6px 8px;margin-bottom:5px;text-align:left}
  .rl.lock{opacity:.55}.rl.act{background:#150c0e}
  .rl .ri b{font-size:13px}.rl .ri em{font-style:normal;font-size:10px;margin-left:6px;opacity:.85;text-transform:uppercase;letter-spacing:.5px}.rl .ri em.no{opacity:.5}
  .rl ul{margin:2px 0 0;padding-left:13px;font-size:12.5px;opacity:.9;line-height:1.35}.rl .rs{margin-top:2px;font-size:12.5px;opacity:.88;line-height:1.4}.rl .muted{font-size:12.5px}
  .rl .ra{align-self:center;min-width:64px;text-align:center}.rl .ra button{display:flex;flex-direction:column;align-items:center;gap:0;padding:4px 8px;min-width:64px;font-size:12px}.rl .ra button small{font-size:9.5px;opacity:.75}
  .rl>canvas,.rl>span,.rl>div:first-child{width:30px;height:30px}
  .tabs{display:flex;gap:4px}.tabs button{flex:1}`;
  try { document.head.appendChild(s); } catch (e) {}
})();

// ---------- inventory modal ----------
function openInvModal() {
  if (!MODAL || st !== "play" || (modalMode && modalMode !== "inv")) return;
  paused = 1; modalMode = "inv"; MODAL.hidden = false; renderInv();
}
function renderInv() {
  if (invSel >= inv.length) invSel = Math.max(0, inv.length - 1);
  const sel = inv[invSel], d = sel && itemDef(sel.id);
  let slots = "";
  for (let i = 0; i < INV_MAX; i++) {
    const s = inv[i];
    slots += `<button class="slot${i === invSel ? " sel" : ""}" data-i="${i}" ${s ? "" : "style='opacity:.55'"}>${s ? `<span data-ic="${s.id}"></span>${s.n > 1 ? `<b>${s.n}</b>` : ""}` : ""}</button>`;
  }
  let acts = "";
  if (sel) {
    if (d.kind === "flask") acts += `<button data-a="drink">Drink</button>`;
    if (eqKind(sel.id)) acts += `<button data-a="equip">${eq.includes(sel.id) ? "Unequip" : "Equip"}</button>`;
    if (d.kind === "book") acts += `<button data-a="echo" class="primary">Open the Book</button>`;
    if (d.kind === "staff") acts += `<button data-a="staff">Open Portal${invCount("orb") ? " (∞)" : ` (${sel.ch} left)`}</button>`;
    if (d.kind === "mat") acts += `<button data-a="trash">Discard 1</button>`;
    if (d.kind === "special" || d.kind === "flask") acts += `<button data-a="trash">Discard 1</button>`;
  }
  const buffs = Object.keys(p.buff || {}).filter(k => p.buff[k] > 0).map(k => `${BUFF_N[k]} ${(p.buff[k] / 60) | 0}s`).join(" · ");
  const tabs = `<div class="tabs"><button data-it="0" class="${invTab === 0 ? "on" : ""}">Pack ${inv.length}/${INV_MAX}</button><button data-it="1" class="${invTab === 1 ? "on" : ""}">Special ${SWS.own.length}/${RELIC_IDS.length}</button></div>`;
  const packBody = `<div class="ivg">${slots}</div>
    <p class="muted" style="margin:2px 0">Equipped (bottom bar): ${eq.map(x => x ? itemDef(x).n : "—").join(" · ")}</p>
    <div class="ivd">${sel ? `<b style="color:${d.c}">${d.n}</b>${sel.n > 1 ? " ×" + sel.n : ""}<br><span class="muted">${d.d}</span>` : "<span class='muted'>Empty. Monster drops, flasks and key items collect here.</span>"}</div>`;
  MODAL.innerHTML = `<div class="mbox" style="width:min(94vw,440px)">
    <h2>Inventory</h2>
    <p class="muted" style="margin:0">Coins: <b>${p.gd}</b> · HP ${Math.ceil(p.hp)} / ${p.mhp}${buffs ? " · " + buffs : ""}</p>
    ${tabs}
    ${invTab === 0 ? packBody : `<div class="ecl" style="max-height:46vh;overflow:auto"><p class="muted" style="margin:2px 0">Boss Relics are kept here, apart from your pack. They are awakened at Virgil’s Echo.</p>${swTabHTML(false)}</div>`}
    <div class="ivr">${invTab === 0 ? acts : ""}${endless ? `<button data-a="leave">Leave the Grinding</button>` : ""}<button data-a="close">Close</button></div>
  </div>`;
  MODAL.querySelectorAll("[data-it]").forEach(b => b.onclick = () => { SFX.unlock(); SFX.ui(); invTab = +b.dataset.it; renderInv(); });
  MODAL.querySelectorAll("[data-ic]").forEach(sp => sp.replaceWith(itemIcon(sp.dataset.ic, 3)));
  swWireIcons(MODAL);
  MODAL.querySelectorAll("button.slot").forEach(b => b.onclick = () => { SFX.unlock(); SFX.ui(); invSel = +b.dataset.i; renderInv(); });
  MODAL.querySelectorAll("[data-a]").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    const a = b.dataset.a;
    if (a === "close") { closeModal(); return; }
    if (a === "drink" && sel) { flaskUse(sel.id); }
    else if (a === "equip" && sel) { eqToggle(sel.id); }
    else if (a === "echo") { openEcho(); return; }
    else if (a === "staff") { staffUse(); return; }
    else if (a === "trash" && sel) { invTake(sel.id, 1); }
    else if (a === "leave") { closeModal(); endlessFinish(2); return; }
    renderInv();
  });
}

// ---------- Virgil's Echo ----------
var echoTab = 0, invTab = 0;
function openEcho() {   // the Book only SUMMONS the Echo into the world; no menu opens by itself
  if (st !== "play") return;
  if (boss) { say("Virgil’s Echo cannot reach you in a guardian’s arena"); return; }
  if (modalMode === "inv") closeModal();
  if (vg && vg.echo) { say(`Virgil’s Echo is already here. Walk up and press ${cap("use")}`); return; }
  vg = { x: Math.max(30, Math.min(LW - 30, p.x + 60)), echo: 1 };
  burst(vg.x, G - 24, 16, "#b8d8ff"); SFX.cast && SFX.cast("ice");
  say(`Virgil’s Echo appears. Walk up and press ${cap("use")}`);
}
function dismissEcho() { if (vg && vg.echo) { burst(vg.x, G - 24, 12, "#b8d8ff"); vg = null; } }
function openEchoMenu() {
  if (!MODAL || st !== "play" || !vg || !vg.echo) return;
  paused = 1; modalMode = "echo"; MODAL.hidden = false;
  renderEcho();
}
function renderEcho() {
  const T = ["Sword", "Relics", "Craft & Brew", "Sell", "Pack"];
  let body = "";
  if (echoTab === 0) {
    const up = swUpCost();
    body = `<div class="rl act" style="grid-template-columns:34px 1fr"><span data-swd="1"></span><div class="ri"><b>${SWS.rel ? RELIC[SWS.rel].n : "Plain steel"}</b><em class="on">Equipped</em><div class="rs">Upgrade level ${SWS.lv} / ${SW_MAX} · +${SW_STEP}% base damage per level</div></div></div>${swStatsHTML()}<button data-w="up" ${!up || p.gd < up ? "disabled" : ""}><b>${up ? `Upgrade the sword · ${up} coins` : "Sword at maximum"}</b></button>`;
  } else if (echoTab === 1) {
    body = swTabHTML(true);
  } else if (echoTab === 2) {
    const row = (id, label, desc, ok) => `<button data-c="${id}" ${ok ? "" : "disabled"}><span data-ic="${id === "staff" ? "staff" : id}"></span><span><b>${label}</b><br><small>${desc}</small></span></button>`;
    const needTxt = need => Object.keys(need).map(k => MAT_CATS.includes(k) ? `${need[k]} ${MAT_CATN[k].toLowerCase()}${need[k] > 1 && k !== "essence" ? "s" : ""} (${invCat(k)})` : `${SPECIAL[k].n} (${invCount(k)})`).join(", ");
    body += row("staff", "Portal Staff", `${needTxt(STAFF_NEED)} — opens the Endless portal`, canCraft(STAFF_NEED) && !invCount("staff"));
    for (const id of FLASK_IDS) body += row(id, FLASK[id].n, `${FLASK[id].d} · ${needTxt(FLASK[id].need)}`, canCraft(FLASK[id].need));
  } else if (echoTab === 3) {
    const mats = inv.filter(s => itemDef(s.id).kind === "mat");
    body = mats.length ? mats.map(s => { const d = itemDef(s.id); return `<button data-s="${s.id}"><span data-ic="${s.id}"></span><span><b>${d.n}</b> ×${s.n}<br><small>${d.v}c each · ${MAT_CATN[d.cat]}</small></span></button>`; }).join("") +
      `<button data-s="ALL"><b>Sell every material</b> <small>(${mats.reduce((a, s) => a + s.n * itemDef(s.id).v, 0)}c)</small></button>` : `<p class="muted">You carry no materials to sell. Monster drops will appear here.</p>`;
  } else {
    body = `<p class="muted">Your pack holds ${inv.length} / ${INV_MAX} items.</p><button data-w="pack"><b>Open the inventory</b></button>`;
  }
  MODAL.innerHTML = `<div class="mbox" style="width:min(94vw,460px)">
    <h2>Virgil’s Echo</h2>
    <p class="muted" style="margin:0">Coins: <b>${p.gd}</b> · Pack ${inv.length} / ${INV_MAX}</p>
    <div class="tabs">${T.map((t, i) => `<button data-t="${i}" class="${i === echoTab ? "on" : ""}">${t}</button>`).join("")}</div>
    <div class="ecl">${body}</div>
    <div class="macts"><button data-x="close">Leave Virgil</button></div>
  </div>`;
  MODAL.querySelectorAll("[data-ic]").forEach(sp => sp.replaceWith(itemIcon(sp.dataset.ic, 2)));
  swWireIcons(MODAL);
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    const D = b.dataset;
    if (D.r) { swSwitch(D.r === "none" ? null : D.r); sav(); renderEcho(); return; }
    if (D.r2) { swPair(D.r2 === "none" ? null : D.r2); sav(); renderEcho(); return; }
    if (D.x) { closeModal(); return; }
    if (D.t != null) echoTab = +D.t;
    else if (D.c) { D.c === "staff" ? craftStaff() : brew(D.c); }
    else if (D.s) { if (D.s === "ALL") for (const s of inv.slice()) { if (itemDef(s.id).kind === "mat") sellItem(s.id, s.n); } else sellItem(D.s, 1); sav(); }
    else if (D.w === "up") { swUpgrade(); sav(); }
    else if (D.w === "pack") { closeModal(); openInvModal(); return; }
    renderEcho();
  });
}

// ---------- Portal Staff and the Endless portal ----------
function staffUse() {
  const s = inv.find(q => q.id === "staff");
  if (!s) return;
  if (boss || mode !== "descent") { say("The staff only answers in an ordinary trial"); renderInv(); return; }
  if (epor) { say("A portal is already open"); renderInv(); return; }
  if (!invCount("orb")) { s.ch = (s.ch == null ? 3 : s.ch) - 1; if (s.ch <= 0) invTake("staff", 1); }
  lootSave();
  epor = { x: Math.max(40, Math.min(LW - 40, p.x + p.f * 52)), t: 0 };
  closeModal(); SFX.fuse(); say(`A portal tears open. Press ${cap("use")} to enter the Endless Grinding`);
  burst(epor.x, G - 24, 24, "#a070ff");
}

// ---------- Endless Grinding Mode ----------
function endlessCap() { return Math.min(16, 6 + (endless ? endless.wave : 0)); }
function endlessStart() {
  const stash = { lv, hp: p.hp, w: p.w, s: p.s, mode, ngp };
  endless = { wave: 1, kills: 0, gold0: p.gd, best: 0, stash, theme: lv % 5 === 0 ? Math.max(1, lv - 1) : lv, clearT: 0 };
  mode = "endless"; epor = null;
  endlessWave();
  say("The Endless Grinding begins. Leave from the inventory, or fall.");
}
function endlessWave() {
  const E = endless, w = E.wave, isBoss = w % 5 === 0, hp0 = p.hp;
  let L = E.theme;
  if (isBoss) { const k = (w / 5 - 1) % 18; L = (k >> 1) * 10 + (k & 1 ? 10 : 5); }
  load(L, 0, 0);
  p.hp = Math.min(p.mhp, hp0 + (w > 1 ? p.mhp * 0.2 : 0));
  vg = null; epor = null; qm = 0; portals = []; gate = 1;          // no gate: waves chain automatically
  const hpMul = 1 + (w - 1) * 0.07;
  if (isBoss) {
    for (const b of en) if (b.boss) {
      b.hp *= 1 + w * 0.05; b.mh = b.hp; b.echo = 1;
      const base = b.bossName || (BS[ci] && BS[ci][n === 10 ? 1 : 0]) || "Guardian";
      b.bossName = "Echo of " + base.replace(/^Echo of /, "");
    }
    qm = Math.min(10, 2 + w / 5); sw = 120;
    say(`Wave ${w} — ${en.find(b => b.boss)?.bossName || "Echo"}`);
  } else {
    en = [];
    const total = Math.min(40, 5 + Math.ceil(w * 1.6)), first = Math.min(total, endlessCap());
    const spawn = () => {
      const np = ci > 0 && R() < 0.5 ? npPickType(ci) : null, x = 260 + R() * (LW - 360);
      const t = np || (R() < 0.5 ? "imp" : R() < 0.6 ? "brute" : "wraith");
      const e = sp(t, x, -1, w >= 4 && R() < 0.08 ? 1 : 0);
      e.hp *= hpMul; e.mh = e.hp; return e;
    };
    for (let i = 0; i < first; i++) spawn();
    endless.spawn = spawn;
    qm = total - first; sw = 90;
    say(`Wave ${w} — ${total} foes`);
  }
  E.clearT = 0; E.waveBoss = isBoss; E.cleared = 0;
}
function endlessStep() {
  const E = endless; if (!E) return;
  if (!E.cleared && !en.length && !portals.length && !qm && !cerPend) {
    E.cleared = 1; E.clearT = 0;
    fx.push({ x: p.x, y: p.y - 66, vx: 0, vy: -0.6, l: 70, c: "#ffe07a", t: `WAVE ${E.wave} CLEARED` });
    E.best = E.wave;
  }
  if (E.cleared && ++E.clearT > 150) { E.wave++; triggerTransition(() => endlessWave()); E.cleared = 0; E.clearT = -999; }
}
function endlessFinish(how) {   // 0 = fell, 2 = left
  const E = endless; if (!E) return;
  const S = E.stash, earned = p.gd - E.gold0, wave = Math.max(0, E.wave - (E.cleared ? 0 : 1));
  const record = wave > (STATS.endBest || 0);
  if (record) { STATS.endBest = wave; saveMeta(); }
  endless = null; mode = S.mode || "descent"; epor = null; st = "play"; deadT = 0;
  const hpBack = how === 0 ? Math.max(30, S.hp * 0.7) : Math.min(p.mhp, Math.max(p.hp, 1));
  load(S.lv, 0, 0);
  p.hp = Math.min(p.mhp, hpBack); vg = null;
  sav();
  if (!MODAL) return;
  paused = 1; modalMode = "endover"; MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox"><h2>${how === 0 ? "The Grinding Claims You" : "You Leave the Grinding"}</h2>
    <p class="muted">Waves cleared: <b>${wave}</b>${record ? " (new best!)" : ` (best ${STATS.endBest || 0})`} · Net coins: <b style="color:#ffd04a">${earned >= 0 ? "+" : ""}${earned}</b></p>
    <div class="macts"><button class="primary" data-x="1">Return to the Descent</button></div></div>`;
  MODAL.querySelector("button").onclick = () => { SFX.unlock(); SFX.ui(); closeModal(); };
}
function portalStep() {
  if (!epor) return 0;
  epor.t++;
  const near = Math.abs(p.x - epor.x) < 26;
  if (near && prAct("use")) { epor = null; triggerTransition(() => endlessStart()); return 1; }
  return near;
}
function portalDraw() {
  if (!epor) return;
  const x = epor.x, y = G - 26, t = tm / 12;
  X.save();
  X.globalCompositeOperation = "lighter";
  for (let i = 0; i < 4; i++) { X.globalAlpha = 0.25 + i * 0.1; X.strokeStyle = i % 2 ? "#7a4aff" : "#58b8ff"; X.lineWidth = 3 - i * 0.5; X.beginPath(); X.ellipse(x, y, 13 - i * 2.4 + Math.sin(t + i) * 1.2, 26 - i * 4, 0, 0, 7); X.stroke(); }
  X.globalAlpha = 0.35; X.fillStyle = "#3a1a8a"; X.beginPath(); X.ellipse(x, y, 11, 24, 0, 0, 7); X.fill();
  X.restore();
  if (tm % 4 === 0) fx.push({ x: x + (R() - 0.5) * 16, y: y + (R() - 0.5) * 40, vx: 0, vy: -0.3, l: 18, c: R() < 0.5 ? "#a070ff" : "#58b8ff" });
}

// ---------- per-frame hook, keys, HUD button ----------
function bagKey() { if (modalMode === "inv") closeModal(); else if (st === "play" && !modalMode && !paused && !scene) openInvModal(); }
function bookKey() { if (modalMode === "echo") closeModal(); else if (st === "play" && !modalMode && !paused && !scene && hasBook()) { if (vg && vg.echo) dismissEcho(); else openEcho(); } }
function lootStep() {
  lootTick();
  if (prAct("heal") && !modalMode) quickHeal();
  if (bookPend > 0 && --bookPend === 0 && !en.some(e => e.boss && !e.dead)) bookScene();
  if (mode === "endless") endlessStep();
  const near = portalStep();
  lootNear = near ? 1 : 0;
  if (vg && vg.echo && !near) {
    if (boss) vg = null;
    else if (Math.abs(p.x - vg.x) < 34) { lootNear = 2; if (!modalMode && !paused && prAct("use")) openEchoMenu(); }
  }
  if (!lootNear && soulStep()) lootNear = 3;
}
try { if (typeof document !== "undefined") {
  const b = document.createElement("button");
  b.id = "ivb"; b.setAttribute("aria-label", "Inventory"); b.appendChild(itemIcon("book", 2));
  b.onpointerdown = e => { e.preventDefault(); SFX.unlock(); SFX.ui(); if (modalMode === "inv") closeModal(); else openInvModal(); };
  document.body.appendChild(b);
  const bar = document.createElement("div"); bar.id = "eqb";
  document.body.appendChild(bar);
  let sig = "";
  setInterval(() => {
    const play = st === "play" && !(MODAL && !MODAL.hidden);
    const echoOpen = modalMode === "echo";
    b.style.visibility = (st !== "play" || (modalMode && modalMode !== "inv") || echoOpen) ? "hidden" : "";   // it keeps its place, and the text beside it too
    bar.style.display = play ? "" : "none"; bar.className = boss ? "high" : "";
    const sg = eq.map(x => x ? x + ":" + invCount(x) : "-").join("|");
    if (sg === sig) return;
    sig = sg; bar.innerHTML = "";
    eq.forEach((id, i) => {
      const k = document.createElement("button"); k.className = "eqs"; k.setAttribute("aria-label", "Equipped slot " + (i + 1));
      if (id) {
        k.appendChild(itemIcon(id, 2));
        const n = invCount(id); if (n > 1) { const c = document.createElement("b"); c.textContent = n; k.appendChild(c); }
      }
      const h = document.createElement("i"); h.textContent = i + 3; k.appendChild(h);
      k.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); SFX.unlock(); eqUse(i); };
      bar.appendChild(k);
    });
  }, 120);
  window.addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || "")) return;
    if (K_REBIND) return;
    if (e.code === (SET.keys.bag || DEF_KEYS.bag)) bagKey();
    else if (e.code === (SET.keys.book || DEF_KEYS.book)) bookKey();
    else if (/^Digit[3-6]$/.test(e.code)) eqUse(+e.code.slice(5) - 3);
  });
} } catch (e) {}

try { lootLoad(); } catch (e) {}
