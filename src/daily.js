// ===== The Daily Descent =====
// Every calendar day has five trials of its own: the same land, foes, goals, sword, relics and skills for everyone who plays on that date.
// Chance only has a seed while a trial is laid out (seeded() in data.js), so nothing a player does can change what the next one finds.
// The campaign is not touched: while a daily runs its save cannot be written (sSet in engine.js), and afterwards it is simply read again.
// daily = { key, plan, i, s: score, log, hits, from, v: the slowest speed it was played at } while one is under way.
const DAILY = { days: {} };       // per device: date -> { s: best score, v: its speed if it was a slower one, n: attempts, d: all five done, m: mark beaten }
try { const o = JSON.parse(sGet("inf_daily", "null")); if (o && o.days && typeof o.days === "object") DAILY.days = o.days; } catch (e) {}

const dayKey = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
const dayDate = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const dayName = (k, long = 1) => dayDate(k).toLocaleDateString("en-GB", long ? { weekday: "long", day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" });
const daySeed = k => { let h = 2166136261; for (const c of "descension " + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };
const num = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ",");

// What a day holds. The guardian decides how deep it goes; four trials lead down to him, one of each kind.
function dayPlan(k) {
  const seed = daySeed(k), r = wRng(seed), g = 1 + ((r() * 17) | 0), gc = g >> 1, cs = [];
  const take = a => a.splice((r() * a.length) | 0, 1)[0];
  const most = gc === 0 ? 4 : gc < 4 ? 2 : 1;   // near the top there are fewer circles to choose from
  while (cs.length < 4) { const c = (r() * (gc + 1)) | 0; if (cs.filter(q => q === c).length < most) cs.push(c); }
  cs.sort((a, b) => a - b);
  const kinds = ["slay", "altar", "flood", "hunt"], left = {};
  const st = cs.map((c, i) => ({ c, lv: c * 10 + take(left[c] = left[c] || [2, 3, 4, 6, 7, 8, 9]), goal: take(kinds), len: 1750 + i * 150 }));
  st.push({ c: gc, lv: g * 5 + 5, goal: "boss", bi: g });
  const pair = Object.keys(PAIR)[(r() * 15) | 0], sk = Object.keys(SK), buff = ["f_fury", "f_haste", "f_iron", "f_ward"][(r() * 4) | 0];
  const plan = { key: k, seed, st, pair, rel: pair.split("+"), sk: [take(sk), take(sk)], flask: { f_heal1: 2, [buff]: 1 } };
  plan.mark = Math.round((8000 + gc * 250 + r() * 800) / 50) * 50;   // Virgil's mark: the score to beat. A steady walk through all five comes close to it
  return plan;
}

// ---------- the run ----------
function dailyStart(k = dayKey()) {
  if (mode === "descent" || st === "title") sav();   // the campaign as it stands; it is read back afterwards
  const plan = dayPlan(k), day = DAILY.days[k] = DAILY.days[k] || { s: 0, n: 0, d: 0, m: 0 };
  day.n++; dailySave();
  daily = { key: k, plan, i: 0, s: 0, log: [], hits: 0, from: 0, pop: 0 };
  mode = "daily"; diff = "normal"; ngp = 0; boons = []; va = 1; adUnlock = 1; endless = null;
  p.w = SWD; p.s = null; p.gd = 0; p.buff = {}; bookPend = 0;
  kit = kitNew(); kit.k = plan.sk.slice(); kitFx = [];
  SWS = { lv: 0, rel: plan.rel[0], rel2: plan.rel[1], own: plan.rel.slice(), used: [] };
  inv = []; eq = [null, null, null, null]; for (const id in plan.flask) invAdd(id, plan.flask[id]);
  dailyLoad();
  p.hp = p.mhp;
  say(`${dayName(k, 0)}. Virgil’s mark is ${num(plan.mark)}.`);
}
const dailyLen = () => mode === "daily" && daily ? daily.plan.st[daily.i].len : 0;
function dailyLoad() {
  const D = daily, s = D.plan.st[D.i];
  SWS.lv = Math.min(SW_MAX, Math.round(s.c * 2.4)); swRecalc();   // the sword grows as the foes do
  goalNext = s.goal === "boss" ? null : s.goal; D.from = D.s; kit.cd = [0, 0];
  seeded(D.plan.seed + (D.i + 1) * 7919, () => load(s.lv, 0, 1));
}
function dailyAdd(n) { if (!daily || st !== "play") return; daily.s = Math.max(0, daily.s + Math.round(n)); daily.pop = 26; }
const dailySpeed = () => { const v = SET.speed || 1; if (v < (daily.v || 1)) daily.v = v; };   // everyone may play it as slowly as he likes, but a score that is passed on says so
const speedNote = v => v && v < 1 ? `at ${pct(v)} speed` : "";
function dailyKill(e) {
  if (!daily || e.minion || e.lcl) return;
  dailyAdd((e.boss ? 900 : e.nm && !e.copy ? 200 : e.qry ? 200 : e.elite ? 60 : 20) + (streak >= 3 && !e.boss ? 10 * Math.min(8, streak) : 0));
}
// How long a trial may take before its reward for speed is gone, in steps.
const dailyPar = s => (s.goal === "boss" ? 150 : s.goal === "flood" ? 50 : s.goal === "altar" ? 105 : 120) * 60;
function dailyNext() {   // out through the gate
  const D = daily, s = D.plan.st[D.i];
  dailyAdd(400 + 500 * Math.max(0, 1 - trialT / dailyPar(s)) + (hitless ? 250 : 0));
  D.log.push({ lv: s.lv, goal: s.goal, t: trialT, s: D.s - D.from, clean: hitless });
  if (++D.i < D.plan.st.length) { triggerTransition(dailyLoad); return; }
  dailyAdd(500 + 500 * p.hp / p.mhp + 60 * (invCount("f_heal1") + invCount("f_heal2")));
  dailyEnd(1);
}
function dailyEnd(won) {
  const D = daily; if (!D) return;
  const k = D.key, day = DAILY.days[k] || (DAILY.days[k] = { s: 0, n: 1, d: 0, m: 0 }), best = D.s > day.s;
  if (!won && D.i < D.plan.st.length && D.s > D.from) D.log.push({ lv: D.plan.st[D.i].lv, goal: D.plan.st[D.i].goal, t: trialT, s: D.s - D.from, fell: 1 });
  if (best) { day.s = D.s; if (D.v < 1) day.v = D.v; else delete day.v; day.log = D.log.map(q => [q.lv, q.s, q.fell ? 1 : 0]); }
  if (won) { day.d = 1; unlockAch("daily_1"); }
  if (D.s >= D.plan.mark) { if (won) unlockAch("daily_mark"); day.m = 1; }
  dailySave();
  daily = null; mode = "descent"; st = "title"; endless = null; goal = null; p.buff = {};
  loadSlotData(slotIdx);
  toTitle();
  dailyResult(D, won, best);
}
function dailySave() {
  const ks = Object.keys(DAILY.days).sort(); while (ks.length > 60) delete DAILY.days[ks.shift()];
  sSet("inf_daily", JSON.stringify(DAILY));
}
// Days in a row, counted back from today (or from yesterday, while today is still open).
function dayStreak(k = dayKey()) {
  let t = dayDate(k), c = 0; const on = () => (DAILY.days[dayKey(t)] || {}).s > 0, back = () => { t = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1, 12); };
  if (!on()) back(); while (on()) { c++; back(); } return c;
}

// ---------- the page ----------
const dayStage = s => s.goal === "boss" ? BS[s.c][s.lv % 10 ? 0 : 1] : { slay: "Slay", altar: "Altar", flood: "Flood", hunt: "Hunt" }[s.goal];
function dayText(k) {   // what a player sends to another
  const plan = dayPlan(k), d = DAILY.days[k]; if (!d || !d.s) return "";
  return `Descension · Daily Descent · ${dayName(k, 0)}\nScore ${num(d.s)}${d.v ? " " + speedNote(d.v) : ""} · Virgil’s mark ${num(plan.mark)}${d.s >= plan.mark ? " beaten" : ""}\n` +
    (d.log || []).map(([l, s, fell]) => { const q = plan.st.find(q => q.lv === l); return `${RM[((l - 1) / 10) | 0]} ${q ? dayStage(q) : l}: ${num(s)}${fell ? " (fell)" : ""}`; }).join("\n");
}
function dayWeek(k) {   // the last seven days as small columns
  const out = []; let t = dayDate(k);
  for (let i = 0; i < 7; i++) { const q = dayKey(t), d = DAILY.days[q]; out.unshift([t.toLocaleDateString("en-GB", { weekday: "short" }), d ? d.s : 0, d ? d.m : 0]); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1, 12); }
  const top = Math.max(1, ...out.map(q => q[1]));
  return `<div class="dweek">${out.map(([n, s, m]) => `<div title="${num(s)}"><i style="height:${Math.round(34 * s / top)}px" class="${m ? "m" : ""}"></i><small>${n}</small></div>`).join("")}</div>`;
}
const dayPath = (plan, log) => `<div class="dpath">${plan.st.map((s, i) => { const q = log && log[i]; return `<div class="${q ? (q.fell ? "fell" : "done") : ""}"><b>${RM[s.c]}</b><span>${dayStage(s)}</span><small>${q ? num(q.s) : CI[s.c][0]}</small></div>`; }).join("")}</div>`;
function openDailyModal() {
  if (!MODAL) return;
  const k = dayKey(), plan = dayPlan(k), d = DAILY.days[k], str = dayStreak(k), P2 = PAIR[plan.pair];
  modalMode = "daily"; MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>The Daily Descent</h2>
    <p class="muted">${dayName(k)} · the same five trials for everyone today</p>
    ${dayPath(plan)}
    <p><b style="color:${P2.c}">${P2.n}</b> <small>${plan.rel.map(q => RELIC[q].n).join(" + ")} · ${plan.sk.map(q => SK[q].n).join(" and ")}</small></p>
    <p>Virgil’s mark <b class="dnum">${num(plan.mark)}</b> · Your best today <b class="dnum">${d && d.s ? num(d.s) : "—"}</b>${d && d.s && d.v ? " " + speedNote(d.v) : ""}${str > 1 ? ` · ${str} days in a row` : ""}</p>
    ${dayWeek(k)}
    <div class="macts"><button data-x="go" class="primary">DESCEND</button>${d && d.s ? `<button data-x="copy">Copy my result</button>` : ""}<button data-x="close">Back</button></div>
  </div>`;
  dailyWire(k);
}
function dailyWire(k) {
  MODAL.querySelectorAll("button").forEach(b => b.onclick = () => {
    SFX.unlock(); SFX.ui();
    if (b.dataset.x === "copy") { dayCopy(b, k); return; }
    closeModal();
    if (b.dataset.x === "go") { document.body.classList.remove("title-screen"); TITLE.hidden = true; dailyStart(); }
  });
}
function dayCopy(b, k) {
  const text = dayText(k), show = () => { b.outerHTML = `<textarea class="dcopy" readonly rows="8">${text}</textarea>`; const a = MODAL.querySelector(".dcopy"); if (a && a.select) a.select(); };
  try { const q = navigator.clipboard && navigator.clipboard.writeText(text); if (q && q.then) q.then(() => { b.textContent = "Copied"; }, show); else show(); } catch (e) { show(); }
}
function dailyResult(D, won, best) {
  if (!MODAL) return;
  const m = D.plan.mark, over = D.s - m;
  modalMode = "daily"; MODAL.hidden = false;
  MODAL.innerHTML = `<div class="mbox">
    <h2>${won ? "The Day Is Done" : "The Day Is Lost"}</h2>
    <p class="muted">${dayName(D.key)}</p>
    <p class="dscore">${num(D.s)}</p>
    ${D.v < 1 ? `<p class="muted">Played ${speedNote(D.v)}.</p>` : ""}
    <p>${over >= 0 ? `Virgil’s mark of ${num(m)} is beaten by ${num(over)}.` : `${num(-over)} short of Virgil’s mark (${num(m)}).`}${best ? " <b>Your best today.</b>" : ` Your best today is ${num(DAILY.days[D.key].s)}.`}</p>
    ${dayPath(D.plan, D.log)}
    <div class="macts"><button data-x="go" class="primary">Again</button><button data-x="copy">Copy my result</button><button data-x="close">Back</button></div>
  </div>`;
  dailyWire(D.key);
}
function drawDailyHud() {   // in place of the coins
  const D = daily, over = D.s >= D.plan.mark; if (D.pop > 0) D.pop -= drawTicks;
  X.fillStyle = over ? "#a8f0b0" : D.pop > 0 ? "#fff0b0" : "#e0b030";
  X.fillText(`Score ${num(D.s)} · mark ${num(D.plan.mark)}`, W - hudRX, 36);
}
