// UI, Menus, Virgil Shop, Boon Picker, Soul Forge, Touch D-pad, Key Rebinding, and 60Hz Game Loop
const M = document.getElementById("m"), MC = document.getElementById("mc");
const TITLE = document.getElementById("title"), PR = document.getElementById("pr"), MODAL = document.getElementById("modal");
let titleSettingsMode = false;

function closeModal() {
  modalMode = null;
  if (MODAL) MODAL.hidden = true;
  if (st === "play") paused = 0;
  for (const k in P) delete P[k];
}

function openVirgilModal() {
  if (!MODAL) return;
  paused = 1; modalMode = "virgil"; MODAL.hidden = false;
  renderVirgilModal();
}

function renderVirgilModal() {
  const canFuse = p.w !== FIST && !!p.s;
  const fuseCost = fc();
  const healCost = 15 + ci * 5;
  const repCost = 12 + ci * 4;
  const refCost = 20 + ci * 10;
  let fusePreview = "Equip one weapon and store another with Q to fuse.";
  if (canFuse) {
    const a = p.w, b = p.s;
    const dmg = Math.round(Math.max(a.d, b.d) + Math.min(a.d, b.d) * 0.28);
    const dur = Math.max(a.mu, b.mu) * 2;
    const pss = [...new Set([...(a.ps || []), ...(b.ps || [])])].slice(0, 3).map(q => PS[q]).join(" · ");
    fusePreview = `Result: <b>${a.n.replace(/ \+\d+$/, "")} +${Math.max(a.fu || 0, b.fu || 0) + 1}</b> · DMG ${dmg} · DUR ${dur} · ${pss || "None"}`;
  }
  MODAL.innerHTML = `<div class="mbox">
    <h2>Virgil’s Guidance</h2>
    <p class="muted">Coins: <b>${p.gd}</b> · Hand: <b>${p.w.n}</b>${p.s ? ` · Stored: <b>${p.s.n}</b>` : ""}</p>
    <p>${fusePreview}</p>
    <div class="macts">
      <button data-v="fuse" ${!canFuse || p.gd < fuseCost ? "disabled" : ""}>Fuse Weapons (${fuseCost} coins)</button>
      <button data-v="heal" ${p.hp >= p.mhp || p.gd < healCost ? "disabled" : ""}>Stygian Draught (+50% HP · ${healCost} coins)</button>
      <button data-v="repair" ${p.w === FIST || p.gd < repCost ? "disabled" : ""}>Temper Hand Weapon (${repCost} coins)</button>
      <button data-v="reforge" ${p.w === FIST || p.gd < refCost ? "disabled" : ""}>Reforge Passives (${refCost} coins)</button>
      <button data-v="close">Continue Descent</button>
    </div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    const a = b.dataset.v;
    if (a === "close") closeModal();
    else { virgilBuy(a); renderVirgilModal(); }
  });
}

function openBoonModal(nx) {
  if (!MODAL) { triggerTransition(() => load(nx)); return; }
  paused = 1; modalMode = "boon"; pendingNextLv = nx;
  boonChoices = [...BOONS].sort(() => R() - 0.5).slice(0, 3);
  MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Blessing of the Descent</h2>
    <p class="muted">Choose one boon to carry into Circle ${RM[((nx - 1) / 10) | 0]}:</p>
    <div class="macts">
      ${boonChoices.map((b, i) => `<button data-bi="${i}"><b>${b.n}</b><br><small>${b.d}</small></button>`).join("")}
    </div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.fuse();
    const chosen = boonChoices[+b.dataset.bi];
    if (chosen) {
      boons.push(chosen.id);
      if (chosen.id === "grace") { p.mhp += 20; heal(25); }
      say(`Boon gained: ${chosen.n}`);
    }
    const target = pendingNextLv;
    closeModal();
    sav();
    triggerTransition(() => load(target));
  });
}

function openForgeModal() {
  if (!MODAL) return;
  modalMode = "forge"; MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Soul Forge</h2>
    <p class="muted">Soul Embers: <b>${META.souls}</b> (earned by slaying demons & bosses across all runs)</p>
    <div class="macts">
      ${META_DEFS.map(d => {
        const lvl = META[d.k] || 0, cost = d.base * (lvl + 1), maxed = lvl >= d.max;
        return `<button data-fk="${d.k}" ${maxed || META.souls < cost ? "disabled" : ""}><b>${d.n} (${lvl}/${d.max})</b> — ${maxed ? "MAXED" : cost + " Souls"}<br><small>${d.d}</small></button>`;
      }).join("")}
      <button data-fk="close">Back</button>
    </div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    const k = b.dataset.fk;
    if (k === "close") { closeModal(); return; }
    const d = META_DEFS.find(x => x.k === k);
    const lvl = META[k] || 0, cost = d.base * (lvl + 1);
    if (lvl < d.max && META.souls >= cost) {
      META.souls -= cost; META[k] = lvl + 1;
      saveMeta(); SFX.fuse(); openForgeModal();
    }
  });
}

function openAchModal() {
  if (!MODAL) return;
  modalMode = "ach"; MODAL.hidden = false;
  const got = Object.keys(ACH).length;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Achievements (${got} / ${ACH_DEFS.length})</h2>
    <div class="alist">
      ${ACH_DEFS.map(a => `<p class="${ACH[a.id] ? "done" : "locked"}"><b>${ACH[a.id] ? "★" : "☆"} ${a.n}</b><br><small>${a.d}</small></p>`).join("")}
    </div>
    <div class="macts"><button id="achClose">Close</button></div>
  </div>`;
  document.getElementById("achClose").onclick = closeModal;
}

function openBossRushModal() {
  if (!MODAL) return;
  modalMode = "rush"; MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Boss Rush</h2>
    <p class="muted">Challenge any circle guardian directly or run the full gauntlet of 18 bosses.</p>
    <div class="rgrid">
      ${BD.map((_, i) => `<button data-ri="${i}">${i + 1}. ${BS[i >> 1][i & 1]}</button>`).join("")}
    </div>
    <div class="macts" style="margin-top:8px"><button data-ri="close">Back</button></div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    const ri = b.dataset.ri;
    closeModal();
    if (ri !== "close") {
      document.body.classList.remove("title-screen");
      TITLE.hidden = true;
      startBossRush(+ri);
    }
  });
}

// Pause menu tabs
const prog = () => {
  const hrs = Math.floor(STATS.playSec / 3600), mins = Math.floor((STATS.playSec % 3600) / 60);
  return `<p>Deepest depth: <b>${sv}</b> / 90 · Coins: <b>${p.gd}</b> · Fragments: <b>${fragments.length}/9</b> · ${DIFFS[diff].n}${ngp ? " · NG+" + ngp : ""}<br>Hand: ${p.w.n}${p.s ? " · Stored: " + p.s.n : ""}</p>
  <p class="muted">Slain: ${STATS.kills} · Bosses: ${STATS.bosses} · Parries: ${STATS.parries} · Fusions: ${STATS.fusions} · Time: ${hrs}h ${mins}m</p>
  ${boons.length ? `<p><b>Active Boons:</b> ${boons.map(id => BOONS.find(b => b.id === id)?.n || id).join(", ")}</p>` : ""}
  <p class="muted">Pick any unlocked trial to jump there. <b>V</b> marks Virgil’s planned visits.</p>` +
  CI.map((c, k) => `<div class='row'><span style='color:${c[2]}'>${RM[k]} ${c[0]}</span>` +
    [...Array(10)].map((_, j) => {
      const i = k * 10 + j + 1;
      const isV = va && vp[k]?.includes(j + 1) && j % 5 !== 4;
      return `<button data-l='${i}' class='${i === lv ? "cur" : ""}'${i > sv ? " disabled" : ""}>${j % 5 === 4 ? "☠" : (j + 1) + (isV ? "ᵛ" : "")}</button>`;
    }).join("") + "</div>").join("");
};

const best = () => {
  const eHtml = EN.map(e => {
    const k = e[0].toLowerCase(), seenE = DISC.enemies[k];
    return `<p class='bitem' data-bs='${k}'><b>${seenE ? e[0] : "???"}</b> (${STATS.byEnemy[k] || 0} slain) — ${seenE ? e[1] : "Encounter this demon in Hell to reveal its entry."}</p>`;
  }).join("");
  const bHtml = BD.map((d, i) => {
    const seenB = DISC.bosses[i];
    return `<p class='bitem' data-bb='${i}'><b style='color:${seenB ? d.a : "#777"}'>${seenB ? BS[i >> 1][i & 1] : "???"}</b> <span>Circle ${RM[i >> 1]}, trial ${i & 1 ? 10 : 5} (${STATS.byBoss[i] || 0} defeated)</span><br>${seenB ? BIO[i] + "<br><i>" + [...new Set(d.ab)].map(a => AD[a]).join(", ") + "</i>" : "<i>Undiscovered guardian.</i>"}</p>`;
  }).join("");
  return `<h3>Demons (tap to preview)</h3>${eHtml}<h3>Bosses (tap to preview)</h3>${bHtml}`;
};

const weap = () => `<h3>Weapons</h3>` + Object.values(WT).map(w => `<p><b style='color:${w.c}'>${w.n}</b> — damage ${w.d}, reach ${w.r}, ${w.u} uses</p>`).join("") +
  `<p>Fists scale with your depth (+1.5 DMG per circle) and never shatter. Bosses drop unique circle relics.</p>
  <h3>Passives</h3>` + Object.keys(PS).map(k => `<p><b>${PS[k]}</b> — ${PD[k]}</p>`).join("") +
  `<h3>Combat & Virgil</h3><p><b>Combo:</b> 3-hit chain; hold Up+Attack for aerial targets; Down+Attack mid-air for Plunge slam.<br><b>Parry:</b> Tap ${SET.keys.parry} right before impact to negate damage, stagger foes (bosses are staggered only by parries), and reflect bolts.<br><b>Virgil:</b> Fuses weapons, heals, tempers durability, or reforges passives (next fusion: ${fc()} coins).</p>`;

const sett = () => {
  const toggles = [
    ["sk", "Screen shake"], ["hn", "Heal numbers"], ["dmg", "Damage numbers"],
    ["tc", "Touch controls"], ["tcLeft", "Left-handed touch"], ["haptics", "Haptics (mobile)"],
    ["autoPause", "Auto-pause on blur"], ["flashRed", "Reduced hit-flash"], ["hcProj", "High-contrast projectiles"], ["mute", "Mute all audio"]
  ].map(([k, t]) => `<button data-s='${k}'>${t}: ${SET[k] ? "On" : "Off"}</button>`).join("");

  const slider = ([k, t, mn, mx, stp]) => `<label class="sl"><span>${t}: ${Math.round((SET[k] ?? 1) * 100)}%</span><input type="range" min="${mn}" max="${mx}" step="${stp}" value="${SET[k] ?? 1}" data-sl="${k}"></label>`;
  const btnSliders = [["tcAlpha", "Button Opacity", 0.2, 1, 0.05], ["tcScale", "Button Size", 0.7, 1.35, 0.05]].map(slider).join("");
  const sliders = [
    ["volM", "Master Vol", 0, 1, 0.05], ["volS", "SFX Vol", 0, 1, 0.05], ["volB", "Music Vol", 0, 1, 0.05],
    ["skInt", "Shake Intensity", 0, 1.5, 0.25]
  ].map(slider).join("");

  const keys = Object.keys(DEF_KEYS).map(act => `<button data-kb="${act}">${act.toUpperCase()}: ${SET.keys[act] || DEF_KEYS[act]}</button>`).join("");

  return `<h3>On-screen Buttons</h3><div class="sgrid">${btnSliders}</div>
  <h3>Options</h3><div class="tgrid">${toggles}</div>
  <h3>Audio & Effects</h3><div class="sgrid">${sliders}</div>
  <h3>Key Bindings (tap to rebind)</h3><div class="tgrid">${keys}</div>
  <h3>Saves & Window</h3>
  <div class="tgrid">
    ${[0, 1, 2].map(i => `<button data-slot="${i}" class="${slotIdx === i ? "on" : ""}">Slot ${i + 1}</button>`).join("")}
    <button data-s="fs">Toggle Fullscreen (F11)</button>
    <button data-s="exp">Export Save</button>
    <button data-s="imp">Import Save</button>
    <button data-s="rs">Reset Slot ${slotIdx + 1}</button>
  </div>`;
};

const lore = () => `<h3>Book of Life Fragments (${fragments.length} / 9)</h3>
  <p>${CI.map((c, k) => fragments.includes(k) ? `<b style='color:${c[2]}'>[${RM[k]} ${c[0]}]</b>` : `[${RM[k]} ?]`).join(" · ")}</p>
  <h3>The Descent</h3>` + PRO.map(t => `<p>${t}</p>`).join("") +
  `<h3>The Nine Circles</h3>` + CI.map((c, k) => `<p><b style='color:${c[2]}'>${RM[k]} · ${c[0]}</b><br>${CL[k]}<br><i>Guarded by ${BS[k][0]} and ${BS[k][1]}.</i></p>`).join("");

function saveSet() {
  sSet("infs", JSON.stringify(SET));
  SFX.applyVol();
  ap();
}

function tab(i) {
  tb = i;
  M.querySelectorAll("nav button").forEach((b, j) => b.classList.toggle("on", j === i));
  MC.innerHTML = [prog, best, weap, sett, lore][i]();
  MC.querySelectorAll("input[data-sl]").forEach(inp => {
    // While dragging a button slider, fade the menu away so the real buttons can be seen changing.
    if (/^tc(Alpha|Scale)$/.test(inp.dataset.sl)) {
      const peek = on => () => M.classList.toggle("peek", on);
      inp.addEventListener("pointerdown", peek(true)); inp.addEventListener("touchstart", peek(true), { passive: true });
      for (const ev of ["pointerup", "pointercancel", "touchend", "change", "blur"]) inp.addEventListener(ev, peek(false));
    }
    inp.oninput = () => {
      SET[inp.dataset.sl] = +inp.value;
      saveSet();
      const spn = inp.previousElementSibling;
      if (spn) spn.textContent = spn.textContent.replace(/:.*/, `: ${Math.round(+inp.value * 100)}%`);
    };
  });
}

function menu(o) {
  paused = o ? 1 : 0;
  M.hidden = !o;
  const titleSettings = !!o && titleSettingsMode && st === "title";
  M.classList.toggle("title-settings", titleSettings);
  M.querySelectorAll("nav button").forEach((b, i) => { b.hidden = titleSettings && i !== 3; });
  document.getElementById("mr").textContent = titleSettings ? "Back to Title" : "Resume";
  document.getElementById("mq").hidden = titleSettings;
  document.getElementById("mb").setAttribute("aria-expanded", o ? "true" : "false");
  if (o) {
    if (st !== "title" && mode === "descent") { cl = lv; sav(); }
    tab(tb);
    document.getElementById("mr").focus();
  } else {
    titleSettingsMode = false;
    K_REBIND = null;
    for (const k in P) delete P[k];
  }
}

function toTitle() {
  if (typeof run !== "undefined" && run) { runFinish(0); return; } // leaving a Pilgrimage ends it
  en = []; dr = []; pj = []; fx = []; props = []; portals = [];
  vg = null; st = "title"; mode = "descent";
  menu(0);
  showTitle();
}

function ap() {
  document.body.classList.toggle("notc", !SET.tc);
  document.body.classList.toggle("tc-left", !!SET.tcLeft);
  document.documentElement.style.setProperty("--tc-scale", String(SET.tcScale ?? 1));
  document.documentElement.style.setProperty("--tc-alpha", String(SET.tcAlpha ?? 0.85));
  fitHud();
}

// Keep the HUD's top-right text clear of the pause button (it is bigger on touch screens).
function fitHud() {
  const c = document.getElementById("c")?.getBoundingClientRect?.(), b = document.getElementById("mb")?.getBoundingClientRect?.();
  if (!c || !b || !c.width || !b.width) return;
  hudRX = Math.max(14, Math.ceil((c.right - b.left) / (c.width / W)) + 4);
}
// The pause button is shown everywhere except the title screen (showTitle hides it; this brings it back once a run starts).
function syncMb() {
  const b = document.getElementById("mb");
  if (!b) return;
  const h = st === "title";
  if (b.hidden !== h) { b.hidden = h; if (!h) fitHud(); }
}
addEventListener("resize", fitHud);
addEventListener("orientationchange", fitHud);

M.querySelectorAll("nav button").forEach((b, i) => b.onclick = () => { SFX.unlock(); SFX.ui(); tab(i); });
document.getElementById("mr").onclick = () => { SFX.unlock(); SFX.ui(); menu(0); };
document.getElementById("mq").onclick = () => { SFX.unlock(); SFX.ui(); if (st !== "title" && mode === "descent") cl = lv; sav(); toTitle(); };
document.getElementById("mb").onpointerdown = e => { e.preventDefault(); SFX.unlock(); SFX.ui(); menu(!paused); };

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}

MC.onclick = e => {
  const b = e.target.closest("[data-l],[data-s],[data-kb],[data-slot],[data-bs],[data-bb]");
  if (!b) return;
  SFX.unlock(); SFX.ui();
  const d = b.dataset;
  if (d.l) { mode = "descent"; menu(0); load(+d.l, 1, 1); }
  else if (d.bs) { bestSel = d.bs; }
  else if (d.bb !== undefined) { bestSel = +d.bb; }
  else if (d.kb) { K_REBIND = d.kb; b.textContent = `${d.kb.toUpperCase()}: Press key…`; }
  else if (d.slot !== undefined) { sav(); loadSlotData(+d.slot); tab(3); showTitle(); }
  else if (d.s === "fs") toggleFullscreen();
  else if (d.s === "exp") {
    const code = exportSave();
    navigator.clipboard?.writeText(code).catch(() => {});
    prompt("Copy your Descension save JSON:", code);
  } else if (d.s === "imp") {
    const raw = prompt("Paste Descension save JSON:");
    if (raw) { try { importSave(raw); tab(0); showTitle(); } catch (err) { alert("Invalid save JSON"); } }
  } else if (d.s === "rs") {
    if (d.c) {
      sv = cl = 1; va = 0; adUnlock = 0; vp = makeVisitPlan(); p.gd = 0; p.w = FIST; p.s = null; boons = []; fragments = []; ngp = 0; kitReset(); diff = "normal";
      sav(); toTitle();
    } else { d.c = 1; b.textContent = "Tap again to erase Slot " + (slotIdx + 1); }
  } else if (d.s) {
    SET[d.s] = SET[d.s] ? 0 : 1;
    saveSet();
    tab(3);
  }
};

// Keyboard handling + rebind + fullscreen shortcut
onkeydown = e => {
  SFX.unlock();
  if (K_REBIND) {
    e.preventDefault();
    SET.keys[K_REBIND] = e.code;
    K_REBIND = null;
    saveSet();
    tab(3);
    return;
  }
  if (e.code === "F11" || (e.altKey && e.code === "Enter")) {
    e.preventDefault();
    toggleFullscreen();
    return;
  }
  if (e.code === (SET.keys.pause || "Escape") || e.code === "KeyP") {
    if (modalMode) closeModal();
    else menu(!paused);
    return;
  }
  if (ban > 30 && (e.code === "Enter" || e.code === "Space")) ban = 25;
  tk(e.code, 1);
  if (/Space|Arrow/.test(e.code)) e.preventDefault();
};
onkeyup = e => tk(e.code, 0);

// Multi-touch buttons + sliding horizontal D-pad (#tpad)
const ptrMap = new Map();
const tpad = document.getElementById("tpad");
if (tpad) {
  let padPid = null;
  const updatePad = (x, y) => {
    const rect = tpad.getBoundingClientRect();
    const rel = (x - rect.left) / Math.max(1, rect.width);
    // slide the thumb to the bottom of the pad (or below it) to hold Down: drop through ledges, down-air
    const down = y != null && (y - rect.top) / Math.max(1, rect.height) > 0.74;
    tk(SET.keys.down || DEF_KEYS.down, down ? 1 : 0);
    tpad.dataset.down = down ? "1" : "";
    tk(SET.keys.left, rel < 0.45 ? 1 : 0);
    tk(SET.keys.right, rel > 0.55 ? 1 : 0);
    tpad.dataset.dir = rel < 0.45 ? "L" : rel > 0.55 ? "R" : "";
  };
  tpad.onpointerdown = e => { e.preventDefault(); SFX.unlock(); padPid = e.pointerId; tpad.setPointerCapture?.(e.pointerId); updatePad(e.clientX, e.clientY); };
  tpad.onpointermove = e => { if (e.pointerId === padPid) updatePad(e.clientX, e.clientY); };
  const stopPad = e => { if (e.pointerId === padPid) { padPid = null; tk(SET.keys.left, 0); tk(SET.keys.right, 0); tk(SET.keys.down || DEF_KEYS.down, 0); tpad.dataset.dir = ""; tpad.dataset.down = ""; } };
  tpad.onpointerup = tpad.onpointercancel = stopPad;
}

document.querySelectorAll("#t [data-act]").forEach(b => {
  const act = b.dataset.act;
  const code = () => SET.keys[act] || DEF_KEYS[act];
  b.onpointerdown = e => {
    e.preventDefault();
    SFX.unlock();
    ptrMap.set(e.pointerId, code());
    tk(code(), 1);
    b.classList.add("active");
  };
  const rel = e => {
    const c = ptrMap.get(e.pointerId) || code();
    ptrMap.delete(e.pointerId);
    tk(c, 0);
    b.classList.remove("active");
  };
  b.onpointerup = b.onpointercancel = b.onpointerleave = rel;
});

// Tap anywhere on the screen to retry after dying
document.addEventListener("pointerdown", e => {
  if (st !== "dead" || modalMode || !M.hidden || deadT < 45) return;
  if (e.target.closest("#mb, #m, #modal, #t")) return;
  e.preventDefault();
  SFX.unlock();
  tk("Enter", 1); setTimeout(() => tk("Enter", 0), 80);
});

// Auto-save & auto-pause on background/blur
const svx = () => { if (st === "play" && mode === "descent") { cl = lv; sav(); } };
addEventListener("pagehide", svx);
addEventListener("blur", () => {
  svx();
  SFX.setSuspended(true);
  if (SET.autoPause && st === "play" && !paused && !modalMode) menu(1);
});
addEventListener("focus", () => SFX.setSuspended(false));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    svx(); SFX.setSuspended(true);
    if (SET.autoPause && st === "play" && !paused && !modalMode) menu(1);
  } else {
    SFX.setSuspended(false);
  }
});

// Android hardware back button bridge
addEventListener("descension-back", () => {
  if (modalMode) closeModal();
  else if (!PR.hidden) pro();
  else if (st === "play") menu(!paused);
});

// Title screen wiring
PR.innerHTML = `<div><h2>The Descent</h2>${PRO.map(t => `<p>${t}</p>`).join("")}<p class='go'>Tap or press Enter to descend</p></div>`;
let seen = +sGet("infp", 0) || 0;

function renderDiffRow() {
  const row = document.getElementById("diffRow");
  row.innerHTML = DIFF_ORDER.map(k => `<button data-df="${k}" class="${k === diff ? "on" : ""}">${DIFFS[k].n.replace(" Hardcore", "")}</button>`).join("");
  document.getElementById("diffDesc").textContent = DIFFS[diff].d;
  row.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    diff = b.dataset.df;
    sSet(slotKey("inf_diff"), diff);
    renderDiffRow();
  });
}

function showTitle() {
  if (st !== "title") return;
  document.body.classList.add("title-screen");
  TITLE.hidden = false;
  document.getElementById("mb").hidden = true;
  document.getElementById("mainActions").hidden = false;
  document.getElementById("playPanel").hidden = true;
  const cont = document.getElementById("continueGame");
  const hasProgress = sv > 1 || cl > 1 || p.gd > 0;
  cont.hidden = !hasProgress;
  cont.textContent = `CONTINUE · LEVEL ${cl} (SLOT ${slotIdx + 1})`;
  document.querySelectorAll("#slotRow button").forEach(b => b.classList.toggle("on", +b.dataset.sl === slotIdx));
  renderDiffRow();
}

function openTitleSettings() {
  SFX.unlock(); SFX.ui();
  titleSettingsMode = true;
  menu(1);
  tab(3);
}

function showExitFallback() {
  modalMode = "exit";
  MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Leave Descension</h2>
    <p class="muted">This browser does not allow the game to close its own tab. Close this tab or window to exit.</p>
    <div class="macts"><button id="exitReturn">Return to the Descent</button></div>
  </div>`;
  document.getElementById("exitReturn").onclick = closeModal;
}

function exitGame() {
  SFX.unlock(); SFX.ui(); sav();
  if (typeof window.close === "function") window.close();
  if (!window.closed) showExitFallback();
}

function go0() {
  document.body.classList.remove("title-screen");
  TITLE.hidden = true; mode = "descent";
  if (seen) load(cl, 1, 1);
  else { paused = 1; PR.hidden = false; }
}

function pro() {
  seen = 1; sSet("infp", "1");
  document.body.classList.remove("title-screen");
  PR.hidden = true; TITLE.hidden = true; paused = 0;
  for (const k in P) delete P[k];
  load(cl, 1, 1);
}

document.getElementById("newGame").onclick = () => {
  SFX.unlock(); SFX.ui();
  document.body.classList.remove("title-screen");
  cl = 1; boons = []; kitReset(); mode = "descent"; TITLE.hidden = true;
  if (seen) load(1, 1, 0);
  else { paused = 1; PR.hidden = false; }
};
document.getElementById("playBtn").onclick = () => {
  SFX.unlock(); SFX.ui();
  document.getElementById("mainActions").hidden = true;
  document.getElementById("playPanel").hidden = false;
};
document.getElementById("playBack").onclick = () => {
  SFX.unlock(); SFX.ui();
  document.getElementById("playPanel").hidden = true;
  document.getElementById("mainActions").hidden = false;
};
document.getElementById("settingsBtn").onclick = openTitleSettings;
document.getElementById("exitBtn").onclick = exitGame;
document.getElementById("continueGame").onclick = () => { SFX.unlock(); SFX.ui(); go0(); };
document.getElementById("pilgrimBtn").onclick = () => { SFX.unlock(); SFX.ui(); openReliquary(); };
document.getElementById("bossRushBtn").onclick = () => { SFX.unlock(); SFX.ui(); openBossRushModal(); };
document.getElementById("forgeBtn").onclick = () => { SFX.unlock(); SFX.ui(); openForgeModal(); };
document.getElementById("achBtn").onclick = () => { SFX.unlock(); SFX.ui(); openAchModal(); };
document.getElementById("introGame").onclick = () => { SFX.unlock(); SFX.ui(); paused = 1; PR.hidden = false; };
document.getElementById("menuHelp").onclick = () => {
  SFX.unlock(); SFX.ui(); menu(1);
  MC.innerHTML = `<h3>How to Play</h3>
  <p><b>Move:</b> ${SET.keys.left} / ${SET.keys.right} or Arrow keys · <b>Jump / Double Jump:</b> ${SET.keys.jump} / ${SET.keys.up}</p>
  <p><b>Attack / Combo:</b> ${SET.keys.atk} (hold Up for high swing, Down in air for Plunge)</p>
  <p><b>Roll / Air Dash:</b> ${SET.keys.roll} · <b>Parry / Guard:</b> ${SET.keys.parry}</p>
  <p><b>Swap Ground / Virgil:</b> ${SET.keys.use} · <b>Swap Stored:</b> ${SET.keys.swap} · <b>Salvage:</b> ${SET.keys.salvage}</p>
  <p>Controllers & Touch D-Pad are supported automatically. Defeat Virgil in Circle I to unlock Double Jump & weapon fusion, and Minos in Circle II to unlock Air Dash.</p>`;
};

document.querySelectorAll("#slotRow button").forEach(b => b.onclick = () => {
  SFX.unlock(); SFX.ui(); sav(); loadSlotData(+b.dataset.sl); showTitle();
});

PR.onclick = pro;
addEventListener("keydown", e => { if (!PR.hidden && (e.code === "Enter" || e.code === "Space")) pro(); });

// Pre-render common sprites and finish loading immediately once ready
const LT = [];
for (const m of ["idle", "walk", "run", "dash"]) for (let t = 0; t < 8; t++) LT.push(() => mkP(m, t));
for (const ty of ["imp", "brute", "wraith"]) for (const m of ["idle", "walk", "wu", "atk", "hurt"]) for (let t = 0; t < 8; t++) LT.push(() => mkE(ty, m, t));
for (const k in WT) LT.push(() => ws({ k, c: WT[k].c }));
LT.push(() => ws({ k: "relic", c: "#e0b030" }), orb, coin, () => gt(0), () => gt(1), () => fl(0), () => fl(1), () => fl(2));

const LD = document.getElementById("ld"), LB = LD.querySelector("i"), t0 = performance.now();
let li = 0;
document.getElementById("lt").textContent = [
  "Fists never shatter and grow stronger in deeper circles.",
  "Tap Parry just before impact to stagger demons and reflect bolts.",
  "Hold Down + Attack in mid-air for a crushing Plunge slam.",
  "Defeat Virgil in Limbo for Double Jump; defeat Minos in Lust for Air Dash.",
  "Interrupt Cerberus when it feeds on the flesh floor."
][(R() * 5) | 0];

function ldr() {
  for (const e = Math.min(LT.length, li + 10); li < e; li++) LT[li]();
  const f = li / LT.length;
  LB.style.width = f * 100 + "%";
  if (f < 1 || (!atlOK && performance.now() - t0 < 2500)) {
    requestAnimationFrame(ldr);
  } else {
    LD.classList.add("out");
    setTimeout(() => { LD.remove(); showTitle(); }, 350);
  }
}

ap();
showTitle();
requestAnimationFrame(ldr);

const C = document.getElementById("c"), X = C.getContext("2d");
X.imageSmoothingEnabled = false;
oncontextmenu = e => e.preventDefault();

// Clean 60Hz fixed-timestep game loop
let last = 0, acc = 0;
function loop(t) {
  if (!last) last = t;
  acc += Math.min(50, Math.max(0, t - last));
  last = t;
  while (acc >= STEP_MS) {
    if (!paused) step();
    acc -= STEP_MS;
  }
  draw();
  if (!M.hidden) dm();
  const leadBoss = en.find(e => e.boss);
  SFX.tickMusic(ci, !!boss, !!leadBoss?.rg, st === "play" && !paused, p.hp / p.mhp < 0.28);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);


// ===== Main-menu background: plays MENU_BG on #menuBgC while the title screen is open =====
(() => {
  if (typeof MENU_BG === "undefined" || !MENU_BG.length) return;   // frames are generated by the build (tests load the sources directly)
  const cv = document.getElementById("menuBgC"), ttl = document.getElementById("title");
  if (!cv || !ttl) return;
  const g = cv.getContext("2d"), imgs = MENU_BG.map(u => { const i = new Image(); i.src = u; return i; });
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = -1, t0 = 0;
  const loop = ts => {
    requestAnimationFrame(loop);
    if (ttl.hidden) { t0 = 0; return; }
    if (!t0) t0 = ts;
    const k = still ? 0 : Math.floor((ts - t0) / MENU_BG_MS) % imgs.length, im = imgs[k];
    if (k === last || !im.complete || !im.naturalWidth) return;
    // cover-fit: fill the screen, crop the overflow (the hooded figure stays on the right)
    const W = cv.width, H = cv.height;
    g.imageSmoothingEnabled = false;
    g.drawImage(im, 0, 0, W, H);
    last = k;
  };
  requestAnimationFrame(loop);
})();

// soft tick when the pointer moves onto a menu button
let lastHoverBtn = null;
document.addEventListener("pointerover", ev => {
  const b = ev.target.closest && ev.target.closest("#title button, #mp button, .mbox button");
  if (!b || b === lastHoverBtn || b.disabled || ev.pointerType === "touch") return;
  lastHoverBtn = b; SFX.hover();
});
document.addEventListener("pointerout", ev => { if (ev.target.closest && ev.target.closest("button") === lastHoverBtn && !lastHoverBtn.contains(ev.relatedTarget)) lastHoverBtn = null; });
