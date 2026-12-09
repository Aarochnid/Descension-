// ===== Loadout (Dead Cells pass 2): two skill slots + stat scrolls =====
// Skills: two slots (keys U / I, gamepad stick clicks, touch buttons "I" / "II"), each with its own cooldown.
//   A new skill is offered after every mid-circle boss (trial 5): pick 1 of 3, choose the slot, or skip.
// Scrolls: two per circle (trials 3 and 8, once per save), each raises one stat:
//   Wrath (+12% weapon damage), Cunning (+20% skill damage, -8% skill cooldown, max -40%), Faith (+15 max HP).
// Saved per slot in "inf_kit"; reset with boons on a new game.

var SK = {
  brimstone: { n: "Brimstone Flask", d: "Hurl a flask that bursts in fire: damage and burning", cd: 360, c: "#ff7a2a", g: "🜂" },
  chains:    { n: "Chains of Dis",   d: "Drag the nearest foe to you and stun it",           cd: 480, c: "#9aa6b8", g: "⛓" },
  ward:      { n: "Ward of Faith",   d: "A halo that blocks the next 2 hits (8 s)",           cd: 720, c: "#ffe07a", g: "✠" },
  frost:     { n: "Cocytus Sigil",   d: "Frost burst: damages and chills every foe near you", cd: 600, c: "#9ad8ff", g: "❄" },
  phantom:   { n: "Phantom Blade",   d: "A ghost sword strikes the nearest foe 6 times",      cd: 780, c: "#cdb8ee", g: "†" },
  quake:     { n: "Earthshatter",    d: "Slam: waves run both ways and launch light foes",    cd: 540, c: "#c9a48c", g: "≋" }
};
var SCROLLS = {
  wrath:   { n: "Scroll of Wrath",   d: "+12% weapon damage",                    c: "#e8452a" },
  cunning: { n: "Scroll of Cunning", d: "+20% skill damage · -8% skill cooldown", c: "#b07ae8" },
  faith:   { n: "Scroll of Faith",   d: "+15 Max HP · heal 15",                   c: "#3ad0c0" }
};
var SCROLL_TRIALS = [3, 8];

// var + function declarations: engine.js (loaded earlier in the same script) calls kitLoad() while restoring a save slot.
function kitNew() { return { k: [null, null], cd: [0, 0], sc: { wrath: 0, cunning: 0, faith: 0 }, got: [] }; }
var kit = kitNew();
var kitFx = [];     // live skill effects: flask, quake waves, phantom blade, chain, frost ring
var kitHit = 0;     // 1 while a skill (not the weapon) is dealing damage

function kitLoad() {
  kit = kitNew();
  if (!SK) return;   // called before this file ran; the call at the bottom loads it
  try {
    const o = JSON.parse(sGet(slotKey("inf_kit"), "null"));
    if (o) {
      kit.k = [SK[o.k?.[0]] ? o.k[0] : null, SK[o.k?.[1]] ? o.k[1] : null];
      for (const s in kit.sc) kit.sc[s] = Math.max(0, o.sc?.[s] | 0);
      kit.got = Array.isArray(o.got) ? o.got.filter(Number.isFinite) : [];
    }
  } catch (e) {}
}
function kitSave() { if (mode === "run") return; sSet(slotKey("inf_kit"), JSON.stringify({ k: kit.k, sc: kit.sc, got: kit.got })); }
function kitReset() { kit = kitNew(); kitFx = []; kitSave(); }

function kitWeaponMul() { return 1 + kit.sc.wrath * 0.12; }
function kitMaxHp() { return kit.sc.faith * 15; }
function kitCdMul() { return 1 - Math.min(0.4, kit.sc.cunning * 0.08); }
function kitDmg(base) { return base * (1 + ci * 0.25 + ngp * 0.15) * (1 + kit.sc.cunning * 0.2); }

function kitStrike(e, d, kb = 0.4) {
  if (!e || e.dead || e.ghost) return;
  kitHit = 1;
  try { hit(e, d, false, kb, 1.2); } finally { kitHit = 0; }
}
function kitFoes() { return en.filter(e => !e.dead && !e.ghost && e.hp > 0); }
function kitNearest(range) {
  let best = null, bd = range;
  for (const e of kitFoes()) { const dd = Math.abs(e.x - p.x); if (dd < bd) { bd = dd; best = e; } }
  return best;
}

// Called from stepP when a skill key is pressed.
function useSkill(i) {
  const id = kit.k[i];
  if (!id) { say("No skill in slot " + (i ? "II" : "I")); return 0; }
  if (kit.cd[i] > 0) { SFX.ui(); return 0; }
  if (p.hs > 0 || p.grab || p.stun > 0) return 0;
  const sk = SK[id];
  let ok = 1;
  if (id === "brimstone") {
    kitFx.push({ k: "flask", x: p.x + p.f * 10, y: p.y - 26, vx: p.f * 4.6, vy: -2.4, l: 120 });
    SFX.swing("claw");
  } else if (id === "chains") {
    const e = kitNearest(190);
    if (!e) { say("No foe in reach"); ok = 0; }
    else {
      kitFx.push({ k: "chain", e, l: 14 });
      kitStrike(e, kitDmg(7), 0);
      if (!e.boss) { e.st = Math.max(e.st || 0, 90); e.wu = 0; e.pullTo = p.x + p.f * 26; }
      SFX.parry();
    }
  } else if (id === "ward") {
    p.ward = 2; p.wardT = 480;
    SFX.heal();
    burst(p.x, p.y - 30, 12, sk.c);
  } else if (id === "frost") {
    kitFx.push({ k: "ring", x: p.x, y: p.y - 20, l: 24 });
    for (const e of kitFoes()) if (Math.abs(e.x - p.x) < 92) {
      kitStrike(e, kitDmg(10), 0.6);
      e.chill = Math.max(e.chill || 0, 240);
      if (!e.boss) e.st = Math.max(e.st || 0, 40);
    }
    SFX.cast();
  } else if (id === "phantom") {
    kitFx.push({ k: "blade", x: p.x, y: p.y - 40, n: 6, t: 10, l: 600 });
    SFX.cast();
  } else if (id === "quake") {
    for (const s of [-1, 1]) kitFx.push({ k: "wave", x: p.x, s, l: 44, hit: new Set() });
    sh = Math.max(sh, 6);
    SFX.land();
    burst(p.x, G - 4, 16, sk.c);
  }
  if (ok) { kit.cd[i] = Math.round(sk.cd * kitCdMul()); haptic(15); }
  return ok;
}

// Ward of Faith: called at the top of hurt(); true = the hit was blocked.
function kitWardBlock() {
  if (!(p.ward > 0 && p.wardT > 0)) return 0;
  p.ward--; p.inv = 30;
  SFX.parry();
  burst(p.x, p.y - 26, 10, SK.ward.c);
  fx.push({ x: p.x, y: p.y - 54, vx: 0, vy: -0.9, l: 32, c: SK.ward.c, t: "WARDED" });
  return 1;
}

function stepKit() {
  for (let i = 0; i < 2; i++) if (kit.cd[i] > 0) kit.cd[i]--;
  if (p.wardT > 0 && --p.wardT === 0) p.ward = 0;
  for (const e of en) if (e.pullTo != null) {
    if (e.dead || e.boss) { e.pullTo = null; continue; }
    const dd = e.pullTo - e.x;
    e.x += Math.sign(dd) * Math.min(Math.abs(dd), 9);
    if (Math.abs(dd) < 2) e.pullTo = null;
  }
  for (const o of kitFx) {
    o.l--;
    if (o.k === "flask") {
      o.x += o.vx; o.y += o.vy; o.vy += 0.22;
      const tgt = kitFoes().find(e => Math.abs(e.x - o.x) < e.w / 2 + 4 && o.y > e.y - e.h - 12 && o.y < e.y + 4);
      if (o.y >= G - 2 || tgt || o.x < 0 || o.x > LW) {
        for (const e of kitFoes()) if (Math.abs(e.x - o.x) < 48) { kitStrike(e, kitDmg(14), 0.8); e.bn = Math.max(e.bn || 0, 180); }
        burst(o.x, Math.min(o.y, G - 4), 18, SK.brimstone.c);
        kitFx.push({ k: "boom", x: o.x, y: Math.min(o.y, G - 6), l: 18 });
        sh = Math.max(sh, 4); SFX.fire?.();
        o.l = 0;
      }
    } else if (o.k === "wave") {
      o.x += o.s * 5;
      for (const e of kitFoes()) if (!o.hit.has(e) && Math.abs(e.x - o.x) < 12 && e.y >= G - 24) {
        o.hit.add(e);
        kitStrike(e, kitDmg(12), 0.5);
        if (!e.boss && e.t !== "brute") { e.vy = -6; e.st = Math.max(e.st || 0, 40); }
      }
      if (tm % 3 === 0) burst(o.x, G - 2, 2, SK.quake.c);
    } else if (o.k === "blade") {
      const e = kitNearest(220);
      const tx = e ? e.x - p.f * 4 : p.x - p.f * 16, ty = e ? e.y - e.h * 0.6 : p.y - 40;
      o.x += (tx - o.x) * 0.18; o.y += (ty - o.y) * 0.18;
      if (--o.t <= 0) {
        o.t = 20;
        if (e && Math.abs(e.x - o.x) < 30) { kitStrike(e, kitDmg(6), 0.2); o.n--; SFX.swing("scythe"); }
        if (o.n <= 0) o.l = 0;
      }
    }
  }
  kitFx = kitFx.filter(o => o.l > 0);
}

// ----- drawing (world space; X is the 2D context) -----
function drawKit() {
  if (p.ward > 0 && p.wardT > 0) {
    X.save(); X.globalAlpha = 0.55 + 0.2 * Math.sin(tm / 6); X.strokeStyle = SK.ward.c; X.lineWidth = 1.5;
    X.beginPath(); X.ellipse(p.x, p.y - 52, 9, 3, 0, 0, 7); X.stroke();
    X.globalAlpha = 0.15; X.fillStyle = SK.ward.c; X.beginPath(); X.arc(p.x, p.y - 22, 22, 0, 7); X.fill();
    X.restore();
  }
  for (const o of kitFx) {
    X.save();
    if (o.k === "flask") {
      X.fillStyle = "#3a1a0a"; X.fillRect(o.x - 3, o.y - 4, 6, 7);
      X.fillStyle = SK.brimstone.c; X.globalAlpha = 0.8; X.beginPath(); X.arc(o.x, o.y - 5, 3, 0, 7); X.fill();
    } else if (o.k === "boom") {
      X.globalCompositeOperation = "lighter"; X.globalAlpha = o.l / 18;
      X.fillStyle = SK.brimstone.c; X.beginPath(); X.arc(o.x, o.y, 48 * (1 - o.l / 22), 0, 7); X.fill();
    } else if (o.k === "ring") {
      X.globalAlpha = o.l / 24; X.strokeStyle = SK.frost.c; X.lineWidth = 3;
      X.beginPath(); X.ellipse(o.x, o.y, 92 * (1 - o.l / 30), 30 * (1 - o.l / 30), 0, 0, 7); X.stroke();
    } else if (o.k === "wave") {
      X.globalAlpha = Math.min(1, o.l / 12); X.fillStyle = SK.quake.c;
      for (let k = 0; k < 4; k++) X.fillRect(o.x - o.s * k * 6 - 2, G - 6 - (3 - k) * 3, 4, 6 + (3 - k) * 3);
    } else if (o.k === "blade") {
      X.globalCompositeOperation = "lighter"; X.globalAlpha = 0.75;
      X.translate(o.x, o.y); X.rotate(Math.sin(tm / 5) * 0.5 + (p.f > 0 ? 0.6 : -0.6));
      X.fillStyle = SK.phantom.c; X.fillRect(-1.5, -16, 3, 22); X.fillRect(-6, 4, 12, 2.5);
    } else if (o.k === "chain" && o.e) {
      X.globalAlpha = o.l / 14; X.strokeStyle = SK.chains.c; X.lineWidth = 2; X.setLineDash?.([3, 2]);
      X.beginPath(); X.moveTo(p.x, p.y - 24); X.lineTo(o.e.x, o.e.y - o.e.h / 2); X.stroke();
    }
    X.restore();
  }
}

function drawScrollDrop(d, y) {
  const c = "#e8d9a8";
  X.save();
  X.globalCompositeOperation = "lighter"; X.globalAlpha = 0.25 + 0.1 * Math.sin(tm / 8);
  X.fillStyle = "#ffe07a"; X.beginPath(); X.arc(d.x, y, 12, 0, 7); X.fill();
  X.restore();
  X.fillStyle = c; X.fillRect(d.x - 6, y - 5, 12, 10);
  X.fillStyle = "#8a6a2a"; X.fillRect(d.x - 7, y - 6, 2, 12); X.fillRect(d.x + 5, y - 6, 2, 12);
  X.fillStyle = "#7a1124"; X.fillRect(d.x - 1, y - 1, 2, 2);
}

// HUD (screen space): two skill boxes under the weapon slots, plus scroll counts.
function drawKitHud(x, y) {
  const keys = [SET.keys.sk1 || DEF_KEYS.sk1, SET.keys.sk2 || DEF_KEYS.sk2].map(k => k.replace(/^Key|^Digit/, ""));
  for (let i = 0; i < 2; i++) {
    const bx = x + i * 28, id = kit.k[i], sk = id && SK[id];
    X.fillStyle = "#080405b8"; X.fillRect(bx, y, 24, 24);
    X.strokeStyle = sk ? (kit.cd[i] > 0 ? "#6a5a3a" : sk.c) : "#3a3030"; X.strokeRect(bx + 0.5, y + 0.5, 24, 24);
    if (sk) {
      X.fillStyle = sk.c; X.font = "13px Georgia,serif"; X.textAlign = "center";
      X.fillText(sk.g, bx + 12, y + 17);
      if (kit.cd[i] > 0) {
        const f = kit.cd[i] / Math.max(1, Math.round(sk.cd * kitCdMul()));
        X.fillStyle = "#000a"; X.fillRect(bx + 1, y + 1 + 23 * (1 - f), 23, 23 * f);
        X.fillStyle = "#d8c9a3"; X.font = "7px Cinzel,Georgia,serif"; X.fillText(Math.ceil(kit.cd[i] / 60), bx + 12, y + 15);
      }
    }
    X.fillStyle = "#9b8c76"; X.font = "6px Cinzel,Georgia,serif"; X.textAlign = "left";
    X.fillText(keys[i], bx + 2, y + 7);
  }
  X.textAlign = "left"; X.font = "6.5px Cinzel,Georgia,serif";
  ["wrath", "cunning", "faith"].forEach((s, i) => {
    X.fillStyle = SCROLLS[s].c; X.fillText(s[0].toUpperCase() + s.slice(1) + " " + kit.sc[s], x + 60, y + 6 + i * 8);
  });
}

// ----- modals -----
function openSkillModal(nx) {
  if (!MODAL) { triggerTransition(() => load(nx)); return; }
  paused = 1; modalMode = "skill"; pendingNextLv = nx;
  const pool = Object.keys(SK).filter(k => !kit.k.includes(k)).sort(() => R() - 0.5).slice(0, 3);
  const full = kit.k[0] && kit.k[1];
  const slotBtns = i => full
    ? [0, 1].map(s => `<button data-si="${i}" data-slot="${s}"><b>Replace ${SK[kit.k[s]].n}</b></button>`).join("")
    : `<button data-si="${i}" data-slot="${kit.k[0] ? 1 : 0}"><b>Take it</b></button>`;
  MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>A Relic of the Fallen</h2>
    <p class="muted">Choose a skill${full ? " and the slot it replaces" : ""}:</p>
    <div class="macts">
      ${pool.map((k, i) => `<div class="skc"><b style="color:${SK[k].c}">${SK[k].g} ${SK[k].n}</b><br><small>${SK[k].d} · ${Math.round(SK[k].cd / 60)} s</small><div>${slotBtns(i)}</div></div>`).join("")}
      <button data-skip="1"><small>Leave them</small></button>
    </div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock();
    if (!b.dataset.skip) {
      const k = pool[+b.dataset.si], s = +b.dataset.slot;
      if (k != null && (s === 0 || s === 1)) { kit.k[s] = k; kit.cd[s] = 0; SFX.fuse(); say(`Skill gained: ${SK[k].n}`); }
    }
    kitSave();
    const target = pendingNextLv;
    closeModal();
    sav();
    triggerTransition(() => load(target));
  });
}

function takeScroll() {
  if (!kit.got.includes(lv)) kit.got.push(lv);
  if (!MODAL) { kit.sc.wrath++; kitSave(); return; }
  paused = 1; modalMode = "scroll";
  MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>A Scroll of Power</h2>
    <p class="muted">Read it to strengthen one virtue:</p>
    <div class="macts">
      ${Object.keys(SCROLLS).map(s => `<button data-sc="${s}"><b style="color:${SCROLLS[s].c}">${SCROLLS[s].n} (${kit.sc[s]} → ${kit.sc[s] + 1})</b><br><small>${SCROLLS[s].d}</small></button>`).join("")}
    </div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.fuse();
    applyScroll(b.dataset.sc);
    closeModal();
  });
}

function applyScroll(s) {
  if (!SCROLLS[s]) return;
  kit.sc[s]++;
  if (s === "faith") { p.mhp += 15; heal(15); }
  say(`${SCROLLS[s].n}: ${SCROLLS[s].d}`);
  kitSave(); sav();
}

// load() hook: place this trial's scroll if it has not been taken on this save.
function kitPlaceScroll() {
  kitFx = [];
  if (boss) return;
  if (mode === "run") { dr.push({ x: (LW * 0.55) | 0, sc: 1 }); return; } // a Pilgrimage: a scroll in every stage
  if (mode !== "descent" || !SCROLL_TRIALS.includes(n) || kit.got.includes(lv)) return;
  dr.push({ x: (LW * 0.55) | 0, sc: 1 });
}

kitLoad();
