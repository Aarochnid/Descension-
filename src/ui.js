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

function openBoonModal(nx) {
  goDown(nx, () => load(nx, 1, mode === "run" ? 1 : 0)); return;   // boons (stat upgrades) were removed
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
  const got = ACH_DEFS.filter(a => ACH[a.id]).length;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Achievements (${got} / ${ACH_DEFS.length})</h2>
    <div class="abar"><i style="width:${100 * got / ACH_DEFS.length}%"></i></div>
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
    <p class="muted">Challenge any circle guardian directly or run the full gauntlet of 18 bosses. Best times are for ${DIFFS[diff].n}.</p>
    <div class="rgrid">
      ${BD.map((_, i) => `<button data-ri="${i}" style="--ac:${BD[i].a}"${rushBest(i) ? ' class="won"' : ""}>${i + 1}. ${BS[i >> 1][i & 1]}<br><small>${rushBest(i) ? "Best " + fmtTime(rushBest(i)) : "No time yet"}</small></button>`).join("")}${caeRushBtn()}${achRushBtn()}${alRushBtn()}${caiRushBtn()}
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

// Pause menu tabs. The first is the map of the nine circles (src/map.js), and beneath it what he has done so far.
const prog = () => {
  const hrs = Math.floor(STATS.playSec / 3600), mins = Math.floor((STATS.playSec % 3600) / 60);
  return mapHTML() + `<p class="muted">A gold ring: passed unhurt. A red dot: something was missed there.</p>
  <p>Deepest depth: <b>${sv}</b> / 90 · Coins: <b>${p.gd}</b> · Fragments: <b>${fragments.length}/9</b> · ${DIFFS[diff].n}${ngp ? " · NG+" + ngp : ""}<br>Sword: ${p.w.n}</p>
  <p class="muted">Slain: ${STATS.kills} · Bosses: ${STATS.bosses} · Parries: ${STATS.parries} · Best Endless wave: ${STATS.endBest || 0} · Time: ${hrs}h ${mins}m</p>
  ${boons.length ? `<p><b>Active Boons:</b> ${boons.map(id => BOONS.find(b => b.id === id)?.n || id).join(", ")}</p>` : ""}`;
};

const best = () => {
  const eHtml = EN.map(e => {
    const k = e[2] || e[0].toLowerCase(), seenE = DISC.enemies[k];
    return `<p class='bitem' data-bs='${k}'><b>${seenE ? e[0] : "???"}</b> (${STATS.byEnemy[k] || 0} slain) — ${seenE ? e[1] : "Encounter this demon in Hell to reveal its entry."}</p>`;
  }).join("");
  const bHtml = BD.map((d, i) => {
    const seenB = DISC.bosses[i];
    return `<p class='bitem' data-bb='${i}'><b style='color:${seenB ? d.a : "#777"}'>${seenB ? BS[i >> 1][i & 1] : "???"}</b> <span>Circle ${RM[i >> 1]}, trial ${i & 1 ? 10 : 5} (${STATS.byBoss[i] || 0} defeated)</span><br>${seenB ? BIO[i] + "<br><i>" + [...new Set(d.ab)].map(a => AD[a]).join(", ") + "</i>" : "<i>Undiscovered guardian.</i>"}</p>`;
  }).join("");
  return `<h3>Demons (tap to preview)</h3>${eHtml}<h3>Bosses (tap to preview)</h3>${bHtml}`;
};

const weap = () => `<h3>Sword & Relics</h3>${swTabHTML(0)}
  <h3>Skills</h3>` + Object.values(SK).map(s => `<p><b style="color:${s.c}">${s.g} ${s.n}</b> — ${s.d} (${Math.round(s.cd / 60)} s)</p>`).join("");

const lore = () => { loreReload(); return loreHTML(); };

function saveSet() {
  actKeys = {};
  sSet("infs", JSON.stringify(SET));
  SFX.applyVol();
  ap();
}

function tab(i) {
  const at = MC.contains && MC.contains(document.activeElement) ? [...MC.querySelectorAll("button, input")].indexOf(document.activeElement) : -1, same = tb === i;
  tb = i; if (i !== 3) savePage = "";
  M.querySelectorAll("nav button").forEach((b, j) => b.classList.toggle("on", j === i));
  MC.innerHTML = [prog, best, weap, sett, lore, cloakHTML, helpHTML][i]();
  if (!same) MC.scrollTop = 0; else if (at >= 0) { const q = MC.querySelectorAll("button, input")[at]; if (q) q.focus({ preventScroll: true }); }
  M.dataset.tab = i; if (i === 0) { mapWire(); if (!same) mapSee(); } if (i === 2) swWireIcons(MC); if (i === 5) cloakWire(MC);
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
      const b = inp.previousElementSibling;
      if (b) b.textContent = pct(+inp.value);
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
    if (st !== "title" && mode === "descent") { if (st !== "play" || onTrial()) cl = lv; sav(); }
    mapSel = 0; tab(tb); if (tb === 0) mapSee();   // it opens where he stands
    document.getElementById("mr").focus();
  } else {
    titleSettingsMode = false;
    K_REBIND = null; padBind = ""; savePage = "";
    for (const k in P) delete P[k];
  }
}

function toTitle() {
  if (scene) sceneOff(); trans = 0; transNext = null;   // otherwise the next trial would begin behind the title
  if (typeof run !== "undefined" && run) { runFinish(0); return; } // leaving a Pilgrimage ends it
  if (daily) { dailyEnd(0); return; }                             // and so does leaving a Daily Descent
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
  apSeeing();
  fitHud();
}

// Keep the text at the top right clear of the two round buttons in the corner (they are bigger on touch screens). In a scene only the menu button is there.
function fitHud() {
  const box = id => document.getElementById(id)?.getBoundingClientRect?.(), c = box("c"), k = c ? c.width / W : 0; if (!k) return;
  const past = (id, low) => { const b = box(id); return b && b.width && b.bottom > c.top && b.top < c.top + low * k ? Math.ceil((c.right - b.left) / k) + 4 : 0; }, mb = past("mb", 56);
  hudRX = Math.max(14, mb, past("ivb", 56)); hintRX = Math.max(8, past("mb", 12));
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

M.querySelectorAll("nav button").forEach((b, i) => b.onclick = () => { SFX.unlock(); SFX.ui(); savePage = ""; tab(i); });
document.getElementById("mr").onclick = () => { SFX.unlock(); SFX.ui(); menu(0); };
document.getElementById("mq").onclick = () => { SFX.unlock(); SFX.ui(); if (st !== "title" && mode === "descent") cl = lv; sav(); toTitle(); };
document.getElementById("mb").onpointerdown = e => { e.preventDefault(); SFX.unlock(); SFX.ui(); menu(!paused); };

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}

MC.onclick = e => {
  let b = e.target.closest("[data-l],[data-m],[data-s],[data-kb],[data-pb],[data-slot],[data-bs],[data-bb],[data-ch],[data-sv]");
  if (!b && e.target.closest("#map")) b = MC.querySelector(`[data-m="${mapNear(e)}"]`);
  if (!b) return;
  SFX.unlock(); SFX.ui();
  const d = b.dataset, go = d.l ? +d.l : d.m ? mapClick(b, e) : 0;   // a trial to go to
  if (d.m) { if (!go) return; b = MC.querySelector("#mapCard [data-l]") || b; }
  if ((go || d.slot !== undefined || /^(exp|imp|rs)$/.test(d.s || "")) && (mode === "run" || mode === "endless" || mode === "daily")) { b.textContent = "Leave this run first"; return; }   // none of them writes the campaign save
  if (go) { mode = "descent"; if (st === "title") { document.body.classList.remove("title-screen"); TITLE.hidden = true; } menu(0); tellBefore(go, () => load(go, 1, 1)); }
  else if (d.bs) { bestSel = d.bs; }
  else if (d.bb !== undefined) { bestSel = +d.bb; }
  else if (d.ch) { nextChoice(d.ch); saveSet(); tab(3); }
  else if (d.kb) { tab(3); padBind = ""; K_REBIND = d.kb; bindAsk(`[data-kb="${d.kb}"]`, "Press a key"); }
  else if (d.pb) { tab(3); K_REBIND = null; padBind = d.pb; padBindT = 420; bindAsk(`[data-pb="${d.pb}"]`, "Press a button"); }
  else if (d.s === "keys0") { SET.keys = { ...DEF_KEYS }; saveSet(); tab(3); }
  else if (d.s === "pad0") { SET.pad = {}; saveSet(); tab(3); }
  else if (d.sv) saveAct(d.sv);
  else if (d.slot !== undefined) { if (+d.slot !== slotIdx) { sav(); loadSlotData(+d.slot); if (st !== "title") { saveDone(); return; } } tab(3); showTitle(); }   // in mid-trial the other slot begins at the title, or the two would be mixed
  else if (d.s === "fs") toggleFullscreen();
  else if (d.s === "exp") savesOpen("out");
  else if (d.s === "imp") savesOpen("in");
  else if (d.s === "rs") {
    if (d.c) {
      sv = cl = 1; va = 0; lootReset(); lootSave(); adUnlock = 0; vp = makeVisitPlan(); p.gd = 0; p.w = SWD; p.s = null; boons = []; fragments = []; ngp = 0; kitReset(); taleReset(1); diff = "normal";
      sav(); toTitle();
    } else { d.c = 1; b.textContent = "Tap again to erase Slot " + (slotIdx + 1); }
  }
};
MC.oninput = e => { if (e.target.id === "saveText" && savePage === "in") saveRead(e.target.value); };
MC.onkeydown = e => { if (e.target.id === "saveCode" && e.key === "Enter") saveAct("fetch"); };
function bindAsk(q, text) { const b = MC.querySelector(q), v = b && b.querySelector("b"); if (v) { v.textContent = text; b.classList.add("ask"); } }

// Keyboard handling + rebind + fullscreen shortcut
onkeydown = e => {
  SFX.unlock(); setHands("key");
  if (K_REBIND) { e.preventDefault(); keyBindTo(e.code); return; }
  if (e.code === "F11" || (e.altKey && e.code === "Enter")) {
    e.preventDefault();
    toggleFullscreen();
    return;
  }
  if (actCodes("pause").includes(e.code)) { if (!e.repeat) escKey(); return; }
  if (menuKey(e)) return;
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
// and to go on in a scene
document.addEventListener("pointerdown", e => {
  if (!scene || paused || modalMode || !M.hidden || e.target.closest("#mb, #m, #modal")) return;
  e.preventDefault(); SFX.unlock();
  const b = document.getElementById("c").getBoundingClientRect(); if (sceneTap((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H)) return;
  tk("Enter", 1); const up = () => { tk("Enter", 0); for (const k of ["pointerup", "pointercancel"]) document.removeEventListener(k, up); }; for (const k of ["pointerup", "pointercancel"]) document.addEventListener(k, up);   // a finger that stays down skips
});
// and to begin again after the end
document.addEventListener("pointerdown", e => {
  if (st !== "win" || scene || paused || modalMode || !M.hidden || winTimer < 60 || trans || e.target.closest("#mb, #m, #modal")) return;
  e.preventDefault(); SFX.unlock(); tk("Enter", 1); setTimeout(() => tk("Enter", 0), 80);
});

// Auto-save & auto-pause on background/blur
const svx = () => { if (st === "play" && mode === "descent") { if (onTrial()) cl = lv; sav(); } };
addEventListener("pagehide", svx);
addEventListener("blur", () => {
  for (const c in K) K[c] = 0;   // a key let go in another window would stay down for ever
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
function goBack() {   // false: there is nothing to go back from, and the app may close
  if (st === "title" && !modalMode && M.hidden && PR.hidden && document.getElementById("playPanel").hidden) return false;
  escKey(); return true;
}
addEventListener("descension-back", goBack);
// Whatever is touched last decides how the game names its buttons.
document.addEventListener("pointerdown", e => { if (e.pointerType === "touch") setHands("touch"); else if (hands === "touch") setHands("key"); }, true);

// Title screen wiring
PR.innerHTML = `<div><h2>The Descent</h2>${PRO.map(t => `<p>${t}</p>`).join("")}<p class='go'>Tap or press any button to descend</p></div>`;
let seen = +sGet("infp", 0) || 0;

function renderDiffRow() {
  const row = document.getElementById("diffRow");
  row.innerHTML = DIFF_ORDER.map(k => `<button data-df="${k}" class="${k === diff ? "on" : ""}">${DIFFS[k].n.replace(" Hardcore", "")}</button>`).join("");
  document.getElementById("diffDesc").textContent = DIFFS[diff].d;
  row.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    diff = b.dataset.df;
    sSet(slotKey("inf_diff"), diff);
    renderDiffRow(); showPlay();
  });
}
// The page behind PLAY, written afresh: after a slot or a difficulty is chosen he stays on it.
function showPlay() {
  showTitle();
  document.getElementById("mainActions").hidden = true;
  document.getElementById("playPanel").hidden = false;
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
  document.getElementById("mapBtn").hidden = !hasProgress;
  const at = l => saveWhere({ cl: l });
  cont.innerHTML = `CONTINUE<small>${at(cl)}</small>`;
  { const b = document.getElementById("newGame"); b.textContent = hasProgress ? "START OVER" : "BEGIN THE DESCENT"; b.dataset.sure = ""; b.classList.toggle("primary", !hasProgress); }
  document.querySelectorAll("#slotRow button").forEach(b => {   // how far each descent has come
    const i = +b.dataset.sl, w = i === slotIdx ? (hasProgress ? { sv, cl, diff } : null) : slotLook(i);
    b.innerHTML = `<b>Slot ${RM[i]}</b><small>${w ? `${at(w.cl)}<br>${(DIFFS[w.diff] || DIFFS.normal).n.replace(" Hardcore", "")}` : "Empty"}</small><i style="width:${w ? Math.max(3, Math.min(100, w.sv / 90 * 100)) : 0}%"></i>`;
  });
  const put = (id, t) => { const q = document.getElementById(id); if (q) q.textContent = t; }, day = DAILY.days[dayKey()];
  put("wayDaily", day && day.s ? `Today’s best ${num(day.s)}` : "Five trials, new every day");
  put("wayPilgrim", RELQ.runs ? `Best stage ${RELQ.best} / ${RUN_STAGES.length}` : `${RUN_STAGES.length} stages, death ends the run`);
  put("wayRush", `${BD.filter((_, i) => rushBest(i)).length} / ${BD.length} beaten on ${DIFFS[diff].n}`);
  put("wayMap", `Deepest depth ${sv} / 90`);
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
  if (seen) tellBefore(cl, () => load(cl, 1, 1));
  else { paused = 1; PR.hidden = false; }
}

function pro() {
  seen = 1; sSet("infp", "1");
  document.body.classList.remove("title-screen");
  PR.hidden = true; TITLE.hidden = true; paused = 0;
  for (const k in P) delete P[k];
  if (cl === 1 && mode === "descent") goDown(1, () => load(1, 1, 1)); else tellBefore(cl, () => load(cl, 1, 1));
}

document.getElementById("newGame").onclick = () => {
  SFX.unlock(); SFX.ui();
  const b = document.getElementById("newGame");
  if (!document.getElementById("continueGame").hidden && !b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "THE STORY STARTS OVER. SURE?"; return; }   // what he has decided and learnt in this slot would be gone
  document.body.classList.remove("title-screen");
  cl = 1; boons = []; kitReset(); taleReset(1); mode = "descent"; TITLE.hidden = true;
  if (seen) goDown(1, () => load(1, 1, 0));
  else { paused = 1; PR.hidden = false; }
};
document.getElementById("playBtn").onclick = () => {
  SFX.unlock(); SFX.ui(); showPlay();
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
document.getElementById("dailyBtn").onclick = () => { SFX.unlock(); SFX.ui(); openDailyModal(); };
document.getElementById("bossRushBtn").onclick = () => { SFX.unlock(); SFX.ui(); openBossRushModal(); };
{ const fb = document.getElementById("forgeBtn"); if (fb) fb.remove(); }
document.getElementById("mapBtn").onclick = () => { SFX.unlock(); SFX.ui(); tb = 0; menu(1); };
document.getElementById("achBtn").onclick = () => { SFX.unlock(); SFX.ui(); openAchModal(); };
document.getElementById("introGame").onclick = () => { SFX.unlock(); SFX.ui(); paused = 1; PR.hidden = false; };
document.getElementById("menuHelp").onclick = () => {
  SFX.unlock(); SFX.ui(); tb = 6; menu(1);
};
document.getElementById("moveSave").onclick = () => { openTitleSettings(); savesOpen(slotLook(slotIdx) ? "out" : "in"); };

document.querySelectorAll("#slotRow button").forEach(b => b.onclick = () => {
  SFX.unlock(); SFX.ui(); sav(); loadSlotData(+b.dataset.sl); showPlay();
});

PR.onclick = pro;

// Pre-render common sprites and finish loading immediately once ready
const LT = [];
for (let t = 0; t < 24; t++) LT.push(() => dtSprite("walk", t / 3, "", 0), () => dtSprite("run", t / 3, "", 0));   // every drawing dtNow() can ask for in the first moments
for (let t = 0; t < 16; t++) LT.push(() => dtSprite("idle", t / 4, "", 0));
for (let t = 0; t < 13; t++) LT.push(() => dtSprite("jump", t / 4, "", 0));
for (const v of ["h", "v"]) for (let t = 0; t < 12; t++) LT.push(() => dtSprite("atk", Math.min(7.99, t * 2 / 3), v, 0));
for (let t = 0; t < 6; t++) LT.push(() => dtSprite("land", t / 6, "", 0), () => dtSprite("skid", t / 6, "", 0));
for (let t = 0; t < 9; t++) LT.push(() => dtSprite("dash", t / 2, "", 0));
for (let t = 0; t < 3; t++) LT.push(() => dtSprite("front", t, "", 0));
for (const ty of ["imp", "brute", "wraith"]) for (const [m, k] of [["idle", 8], ["walk", 8], ["wu", 6], ["atk", 6], ["fol", 4], ["hurt", 1]]) for (let t = 0; t < k; t++) LT.push(() => mkE(ty, m, t));
for (const k in WT) LT.push(() => ws({ k, c: WT[k].c }));
LT.push(() => ws({ k: "relic", c: "#e0b030" }), orb, coin, () => gt(0), () => gt(1), () => fl(0), () => fl(1), () => fl(2));

const LD = document.getElementById("ld"), LB = LD.querySelector("i");
let li = 0, ldWait = 0;
{ const L = TIPS(); document.getElementById("lt").textContent = L[(R() * L.length) | 0]; }

function ldr() {
  for (const e = Math.min(LT.length, li + 10); li < e; li++) LT[li]();
  const f = li / LT.length;
  LB.style.width = f * 100 + "%";
  if (f < 1 || (!fontsIn && ++ldWait < 120)) {   // two seconds at most for the typeface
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
fitPicture();
addEventListener("resize", () => setTimeout(fitPicture, 60));   // after the page has laid itself out again
oncontextmenu = e => { if (!/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) e.preventDefault(); };   // a held finger on a text field must be able to paste

// Clean 60Hz fixed-timestep game loop
let last = 0, acc = 0;
function loop(t) {
  if (!last) last = t;
  picWatch(t - last);
  pollGamepad();
  acc += Math.min(50, Math.max(0, t - last)) * (st === "play" && !scene && !trans ? SET.speed || 1 : 1);
  last = t;
  drawTicks = 0;
  while (acc >= STEP_MS) {
    if (!paused) step();
    acc -= STEP_MS;
    drawTicks++;
  }
  draw();
  if (!M.hidden) { dm(); if (tb === 0) mapTick(); }
  SFX.tick(st === "play" && !paused && !scene && p.hp / p.mhp < 0.28);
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
document.addEventListener("pointerout", ev => { if (ev.target.closest && ev.target.closest("button") === lastHoverBtn && lastHoverBtn && !lastHoverBtn.contains(ev.relatedTarget)) lastHoverBtn = null; });
