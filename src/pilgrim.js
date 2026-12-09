// ===== Pilgrimage (Dead Cells pass 3): roguelite runs + permanent unlocks =====
// A separate mode; the 90-trial campaign and its save slots are untouched.
// A run walks all nine circles in 36 stages (per circle: trials 2 and 7, the mid boss at 5, the guardian at 10).
// Dante starts with bare fists (or an unlocked starting weapon), no skills, no scrolls, no boons.
//   every normal stage holds a scroll · every boss offers a skill · each circle's guardian grants a boon.
// Death ends the run. Embers earned (1 per stage cleared, +3 per boss) are kept and spent in the Reliquary
// on permanent unlocks: four more skills for the pool, a starting weapon, starting scrolls, and one revival per run.
// While a run is active the campaign save (sav, kitSave) is not written; the campaign state is restored afterwards.

var RUN_STAGES = (() => { const a = []; for (let c = 0; c < 9; c++) for (const t of [2, 5, 7, 10]) a.push(c * 10 + t); return a; })();
var RUN_BASE_SKILLS = ["brimstone", "ward"];
var RELQ_DEFS = [
  { k: "sk_chains",  n: "Chains of Dis",      d: "adds the skill to the Pilgrimage pool",          cost: 6,  max: 1 },
  { k: "sk_frost",   n: "Cocytus Sigil",      d: "adds the skill to the Pilgrimage pool",          cost: 6,  max: 1 },
  { k: "sk_phantom", n: "Phantom Blade",      d: "adds the skill to the Pilgrimage pool",          cost: 8,  max: 1 },
  { k: "sk_quake",   n: "Earthshatter",       d: "adds the skill to the Pilgrimage pool",          cost: 8,  max: 1 },
  { k: "weapon",     n: "Pilgrim’s Arms",     d: "start each run with a random weapon",           cost: 8,  max: 1 },
  { k: "scroll",     n: "Inherited Wisdom",   d: "start each run with +1 scroll per rank (you choose)", cost: 10, max: 3 },
  { k: "revive",     n: "Beatrice’s Mercy",   d: "once per run, rise again at half health",       cost: 15, max: 1 }
];

var RELQ = { embers: 0, best: 0, runs: 0 };
var run = null;   // { i: stage index, embers, revived, stash }

function relqLoad() { try { const o = JSON.parse(sGet("inf_relq", "null")); if (o) RELQ = Object.assign({ embers: 0, best: 0, runs: 0 }, o); } catch (e) {} }
function relqSave() { sSet("inf_relq", JSON.stringify(RELQ)); }
function runSkillPool() { return Object.keys(SK).filter(k => RUN_BASE_SKILLS.includes(k) || RELQ["sk_" + k]); }

function runStart() {
  run = { i: 0, embers: 0, revived: 0, stash: { boons: boons.slice(), w: p.w, s: p.s, gd: p.gd, mode } };
  mode = "run";
  boons = []; kit = kitNew(); kitFx = [];
  p.w = RELQ.weapon ? mw(["claw", "scythe", "spear", "whip", "cleaver"][(R() * 5) | 0]) : FIST; p.s = null; p.gd = 0;
  RELQ.runs++; relqSave();
  load(RUN_STAGES[0], 1, 1);
  p.hp = p.mhp;
  say("The Pilgrimage begins. Death ends it.");
  if (RELQ.scroll > 0) runStartScrolls(RELQ.scroll);
}

function runStartScrolls(nLeft) {
  if (nLeft <= 0 || !MODAL) return;
  takeScroll();
  // after this scroll closes, offer the next one
  const keep = MODAL.querySelectorAll("button");
  keep.forEach(b => { const f = b.onclick; b.onclick = () => { f(); runStartScrolls(nLeft - 1); }; });
}

// Called when Dante walks out of a cleared stage.
function runNext() {
  run.embers += boss ? 4 : 1;
  run.i++;
  if (run.i >= RUN_STAGES.length) { runFinish(1); return; }
  const nx = RUN_STAGES[run.i], wasBoss = boss, guardian = boss && n === 10;
  if (wasBoss) p.hp = p.mhp;
  const go = () => {
    if (guardian && typeof openBoonModal === "function") openBoonModal(nx);   // boon, then the next stage
    else triggerTransition(() => load(nx, 1, 1));
  };
  if (wasBoss) runSkillOffer(go); else go();
}

// A skill offer that continues with `then` instead of loading the next campaign level.
function runSkillOffer(then) {
  if (!MODAL) { then(); return; }
  const pool = runSkillPool().filter(k => !kit.k.includes(k)).sort(() => R() - 0.5).slice(0, 3);
  if (!pool.length) { then(); return; }
  paused = 1; modalMode = "skill";
  const full = kit.k[0] && kit.k[1];
  const slotBtns = i => full
    ? [0, 1].map(s => `<button data-si="${i}" data-slot="${s}"><b>Replace ${SK[kit.k[s]].n}</b></button>`).join("")
    : `<button data-si="${i}" data-slot="${kit.k[0] ? 1 : 0}"><b>Take it</b></button>`;
  MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>Spoils of the Guardian</h2>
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
    closeModal();
    then();
  });
}

// Death in a run: revive once if unlocked, otherwise the run ends. Returns 1 if Dante was revived.
function runDeath() {
  if (mode !== "run" || !run) return 0;
  if (RELQ.revive && !run.revived) {
    run.revived = 1; st = "play"; p.hp = Math.round(p.mhp * 0.5); p.inv = 120; deadT = 0;
    burst(p.x, p.y - 30, 30, "#ffe07a"); SFX.heal();
    fx.push({ x: p.x, y: p.y - 60, vx: 0, vy: -0.6, l: 70, c: "#ffe07a", t: "BEATRICE’S MERCY" });
    say("Beatrice’s mercy lifts you up. It will not come again this run.");
    return 1;
  }
  return 0;
}

function runFinish(won) {
  if (!run) return;
  const stage = run.i + (won ? 0 : 1), got = run.embers + (won ? 20 : 0);
  RELQ.embers += got; RELQ.best = Math.max(RELQ.best, won ? RUN_STAGES.length : run.i); relqSave();
  const S = run.stash; run = null;
  boons = S.boons; p.w = S.w; p.s = S.s; p.gd = S.gd; kitLoad(); kitFx = [];
  closeModal();
  if (typeof toTitle === "function") toTitle();
  if (MODAL) {
    modalMode = "runover"; MODAL.hidden = false;
    MODAL.innerHTML = `<div class="mbox">
      <h2>${won ? "The Pilgrimage Is Complete" : "The Pilgrimage Ends"}</h2>
      <p class="muted">${won ? "You walked all nine circles in one life." : `You fell at stage ${stage} of ${RUN_STAGES.length}.`}</p>
      <p><b style="color:#ffb060">+${got} Embers</b> · ${RELQ.embers} total · best ${RELQ.best} / ${RUN_STAGES.length}</p>
      <div class="macts"><button data-r="relq">Reliquary</button><button data-r="close">Back</button></div>
    </div>`;
    MODAL.querySelectorAll("button").forEach(b => b.onclick = () => { SFX.unlock(); SFX.ui(); closeModal(); if (b.dataset.r === "relq") openReliquary(); });
  }
}

function openReliquary() {
  if (!MODAL) return;
  modalMode = "relq"; MODAL.hidden = false;
  const row = d => {
    const lvl = RELQ[d.k] || 0, maxed = lvl >= d.max, cost = d.cost * (lvl + 1);
    return `<button data-k="${d.k}" ${maxed || RELQ.embers < cost ? "disabled" : ""}><b>${d.n}${d.max > 1 ? ` (${lvl}/${d.max})` : lvl ? " ✓" : ""}</b><br><small>${d.d}${maxed ? "" : ` · ${cost} Embers`}</small></button>`;
  };
  MODAL.innerHTML = `<div class="mbox">
    <h2>The Reliquary</h2>
    <p class="muted">Embers: <b style="color:#ffb060">${RELQ.embers}</b> · runs ${RELQ.runs} · best stage ${RELQ.best} / ${RUN_STAGES.length}</p>
    <div class="rgrid">${RELQ_DEFS.map(row).join("")}</div>
    <div class="macts" style="margin-top:8px"><button data-k="start" class="primary">BEGIN A PILGRIMAGE</button><button data-k="close">Back</button></div>
  </div>`;
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    const k = b.dataset.k;
    if (k === "close") { closeModal(); return; }
    if (k === "start") {
      closeModal();
      document.body.classList.remove("title-screen"); TITLE.hidden = true;
      runStart();
      return;
    }
    const d = RELQ_DEFS.find(x => x.k === k), lvl = RELQ[k] || 0, cost = d.cost * (lvl + 1);
    if (d && lvl < d.max && RELQ.embers >= cost) { RELQ.embers -= cost; RELQ[k] = lvl + 1; relqSave(); SFX.fuse(); }
    openReliquary();
  });
}

function runHudLine() { return `Pilgrimage ${run ? run.i + 1 : 0} / ${RUN_STAGES.length} · Embers ${run ? run.embers : 0}`; }

relqLoad();
