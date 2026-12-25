// ===== The map of the nine circles =====
// The first page of the menu: Hell cut open from the front, as the old illustrators drew it, with ninety places on nine terraces. Choosing one shows what
// is known about it: the task, the best time, whether Dante came through unhurt, and what he left behind. Choosing it again leads there.
// The picture is painted once, a terrace at a time while the page is already open; names, darkness, road and Dante himself are laid over it.
const MAP_W = 600, MAP_H = 492, MAP_X = 300;
const mapRing = k => { const R0 = 238 - k * 13.6; return { y: 110 + k * 42, R: R0, r: R0 * 0.24, w: 13 }; };   // the middle of the ellipse, its two radii, and how wide the terrace is
const mapArc = (c, k, d = 0, back = 0) => { const q = mapRing(k), a = q.R - d; c.ellipse(MAP_X, q.y, a, a * 0.24, 0, back ? 0 : Math.PI, back ? Math.PI : 0, !!back); };   // the far half of a circle, seen from above: left to right, or back
const MAP_AT = [...Array(9)].map((_, k) => {   // where the ten places of a circle lie: the same distance from each other, along the terrace
  const q = mapRing(k), a = q.R - 5, P = []; let L = 0, last = null; const N = 400, lo = Math.PI * 0.945, hi = Math.PI * 0.055, S = [];
  for (let i = 0; i <= N; i++) { const t = lo + (hi - lo) * i / N, x = MAP_X + Math.cos(t) * a, y = q.y - Math.sin(t) * a * 0.24; if (last) L += Math.hypot(x - last[0], y - last[1]); S.push([L, x, y]); last = [x, y]; }
  for (let j = 0; j < 10; j++) { const s = S.find(s => s[0] >= L * j / 9 - 1e-6) || S[N]; P.push([s[1], s[2] - 4]); } return P;
});
const mapPos = i => MAP_AT[((i - 1) / 10) | 0][(i - 1) % 10];

// ---------- what is known about a trial ----------
const bestTime = (l, d = diff) => (STATS.tb && STATS.tb[d + ":" + l]) || 0;
const trialDone = i => i < sv || (i === 90 && (fragments.includes(8) || ngp > 0));   // Lucifer's page: STATS counts for all slots together, the pages for this one
const RELIC_AT = { 30: "cerberus", 40: "midas", 60: "tisiphone", 70: "argenti", 80: "malacoda", 90: "lucifer" };
function mapRecord() {   // Dante leaves a trial of the campaign through its gate
  if (mode !== "descent" || daily) return;
  const k = diff + ":" + lv, old = bestTime(lv), g = goal; STATS.tb = STATS.tb || {};
  if (!old || trialT < old) { STATS.tb[k] = trialT; if (old) toastQueue.push({ what: "BEST TIME", n: fmtTime(trialT), d: `Trial ${lv}: ${fmtTime(old - trialT)} faster than ever before.` }); }
  if (hitless) (STATS.cl = STATS.cl || {})[lv] = 1;
  if (g && g.k === "flood" && !g.wet) (STATS.dry = STATS.dry || {})[lv] = 1;
  saveMeta();
}
// Everything there is to say about trial i: [kind, words]. ok: he has it · miss: he went past it · mut: only told
function mapFacts(i) {
  const F = [], done = trialDone(i), c = ((i - 1) / 10) | 0, k = (i - 1) % 10 + 1, bs = k % 5 === 0, bi = c * 2 + (k > 9 ? 1 : 0), t = bestTime(i), S = SOUL.find(q => q.lv === i), P = bs && TALE[bi] && TALE[bi].pick;
  if (t) F.push(["time", `Best time ${fmtTime(t)}`]); else F.push(["mut", done ? `No time yet on ${DIFFS[diff].n}` : "Not yet passed"]);
  if (STATS.cl && STATS.cl[i]) F.push(["ok", "Passed unhurt"]); else if (done) F.push(["mut", "Never unhurt"]);
  if (goalKind(i) === "flood" && done) F.push(STATS.dry && STATS.dry[i] ? ["ok", "Dry feet"] : ["miss", "Never with dry feet"]);
  if (bs && STATS.byBoss[bi]) F.push(["mut", STATS.byBoss[bi] > 1 ? `Beaten ${STATS.byBoss[bi]} times` : "Beaten once"]);
  if (S && i <= sv) { const v = tale.d[S.id], q = tale.q[S.id]; if (v) F.push(["ok", `${S.short}: ${v > 0 ? "helped" : "robbed"}`]); else if (q != null && S.need) F.push(["miss", `${S.short} is waiting: ${S.need.w} ${q}/${S.need.n}`]); else F.push(done ? ["miss", `${S.short} still waits here`] : ["mut", "Somebody waits here"]); }
  if (P && done) { const v = tale.d[P.id]; F.push(v ? ["ok", v > 0 ? P.good[0] : P.bad[0]] : ["miss", "Something was left undecided"]); }
  if (RELIC_AT[i] && done) F.push(SWS.own.includes(RELIC_AT[i]) ? ["ok", RELIC[RELIC_AT[i]].n] : ["miss", "Its relic is still there"]);
  if (k === 10 && done) F.push(fragments.includes(c) ? ["ok", "A page of the Book of Life"] : ["miss", "A page of the Book of Life is missing"]);
  return F;
}
function mapCircle(c) {   // and about its circle
  const T = [...Array(10)].map((_, j) => c * 10 + j + 1), done = T.filter(trialDone).length, un = T.filter(i => STATS.cl && STATS.cl[i]).length, seen = STATS.named || {};
  const N = NAMED.filter(q => q.c0 === c).map(q => seen[q.n] ? q.n + " beaten" : done ? "someone with a name not yet met" : "").filter(Boolean), M = N.length === 2 && N[0] === N[1] ? ["two with a name not yet met"] : N;
  return `Circle ${RM[c]}: ${done} of 10 passed` + (un ? `, ${un} unhurt` : "") + (M.length ? " · " + M.join(" · ") : "");
}
const mapMissed = i => trialDone(i) && mapFacts(i).some(f => f[0] === "miss");

// ---------- the page ----------
let mapSel = 0, mapDown = 0;
function mapClass(i) { const k = (i - 1) % 10 + 1; return [k % 5 === 0 ? "gd" : "", i > sv ? "lock" : trialDone(i) ? "done" : "open", STATS.cl && STATS.cl[i] ? "pure" : "", mapMissed(i) ? "miss" : "", i === mapHere() ? "here" : "", i === mapSel ? "sel" : ""].filter(Boolean).join(" "); }
const mapHere = () => st === "title" ? cl : Math.min(lv, sv);
const mapHTML = () => {
  if (!(mapSel > 0 && mapSel <= sv)) mapSel = mapHere();
  const B = []; for (let i = 1; i <= 90; i++) { const [x, y] = mapPos(i), k = (i - 1) % 10 + 1; B.push(`<button data-m="${i}" class="${mapClass(i)}" style="left:${(x / MAP_W * 100).toFixed(2)}%;top:${(y / MAP_H * 100).toFixed(2)}%" aria-label="Trial ${i}, ${CI[((i - 1) / 10) | 0][0]} ${k}${i > sv ? ", not yet reached" : trialDone(i) ? ", passed" : ""}"${i > sv ? " disabled" : ""}>${k % 5 === 0 ? "☠" : k}</button>`); }
  return `<div class="map" id="map"><canvas id="mapC" width="1200" height="${MAP_H * 2}" aria-hidden="true"></canvas>${B.join("")}</div><div class="mapcard" id="mapCard">${mapCard(mapSel)}</div>`;
};
function mapCard(i) {
  const c = ((i - 1) / 10) | 0, k = (i - 1) % 10 + 1, bs = k % 5 === 0, bi = c * 2 + (k > 9 ? 1 : 0), who = DISC.bosses[bi] || trialDone(i) ? BS[c][k > 9 ? 1 : 0] : "A guardian";
  return `<div class="mh"><p><b style="color:${CI[c][2]}">${RM[c]} · ${CI[c][0]} ${k}</b> <span>${bs ? who : GOAL_NAME[goalKind(i)]}</span></p><button data-l="${i}">${i === mapHere() && st !== "title" ? "Begin it again" : "Go there"}</button></div>
  <p class="mf">${mapFacts(i).map(([q, t]) => `<span class="${q}">${t}</span>`).join("")}</p><p class="muted">${mapCircle(c)}</p>`;
}
function mapPick(i) {   // choose a place and show what is known about it
  if (!(i >= 1 && i <= sv) || i === mapSel) return; const was = mapSel; mapSel = i;
  for (const j of [was, i]) { const b = MC.querySelector(`[data-m="${j}"]`); if (b) b.className = mapClass(j); }
  const q = document.getElementById("mapCard"); if (q) q.innerHTML = mapCard(i);
}
function mapClick(b, e) {   // a finger or the mouse chooses first and goes there the second time; with keys the place that has the focus is chosen already
  const i = +b.dataset.m; if (e.detail && mapDown !== i) { mapPick(i); return 0; } mapPick(i); return i;
}
function mapNear(e) {   // beside the buttons: the nearest one is meant
  const r = document.getElementById("map").getBoundingClientRect(), x = (e.clientX - r.left) / r.width * MAP_W, y = (e.clientY - r.top) / r.height * MAP_H; let b = 0, d = 26;
  for (let i = 1; i <= sv; i++) { const q = mapPos(i), v = Math.hypot(q[0] - x, q[1] - y); if (v < d) { d = v; b = i; } } return b;
}
function mapMove(at, dx, dy) {   // the arrows follow the terraces. Returns the button to go to, or null if they lead away from the map
  const i = +at.dataset.m, j = dx ? i + dx : i + dy * 10; if (dx && (j < 1 || j > sv)) return at; if (j < 1 || j > sv) return dy > 0 ? MC.querySelector("#mapCard [data-l]") : null;
  return MC.querySelector(`[data-m="${j}"]`);
}
function mapSee() {   // the chosen place comes into view, above the card
  const b = MC.querySelector(`[data-m="${mapSel}"]`), h = document.getElementById("mapCard"); if (b && h) MC.scrollTop = Math.max(0, b.offsetTop - (MC.clientHeight - h.offsetHeight) * 0.6);
}
function mapWire() {
  const m = document.getElementById("map"); if (!m) return; mapT = 0;
  m.addEventListener("focusin", e => { const i = e.target.dataset && +e.target.dataset.m; if (i) mapPick(i); });
  m.addEventListener("pointerdown", () => { mapDown = mapSel; }, true);
}

// ---------- the picture ----------
let mapPic = null, mapT = 0;   // { cv, c, at: painters done }
const mapSpot = (k, u, d = 11) => { const q = mapRing(k), a = q.R - d, t = Math.PI * (1 - u); return [MAP_X + Math.cos(t) * a, q.y - Math.sin(t) * a * 0.24]; };   // u from 0 to 1 along a terrace, d in from its outer edge
function mapAlong(k, r, n, fn, a = 0.05, b = 0.95) { for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + 0.5 + (r() - 0.5) * 0.5) / n, [x, y] = mapSpot(k, u, 2.5); fn(x, y, r, u, i); } }
const mapFlame = (c, x, y, h, A = "#e8481c", B = "#ffc050") => { for (const [col, s] of [[A, 1], [B, 0.55]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h * s); c.bezierCurveTo(x + h * 0.1 * s, y - h * 0.62 * s, x + h * 0.34 * s, y - h * 0.4 * s, x + h * 0.22 * s, y - h * 0.08 * s); c.quadraticCurveTo(x, y + h * 0.06, x - h * 0.22 * s, y - h * 0.08 * s); c.bezierCurveTo(x - h * 0.32 * s, y - h * 0.38 * s, x - h * 0.02 * s, y - h * 0.55 * s, x, y - h * s); c.fill(); } };
const MAP_ART = [
  (c, r) => {   // Limbo: bare trees round the noble castle
    mapAlong(0, r, 26, (x, y, r, u) => { if (Math.abs(u - 0.5) > 0.12) wTree(c, r, x, y, 17 + r() * 11, r() < 0.5 ? "#1c2725" : "#2b3936", (r() - 0.5) * 0.9, 1.5, 3); });
    const [x, y] = mapSpot(0, 0.5, 2); fSpot(c, x, y - 12, 46, "#ffe0a0", 0.35); for (let i = 0; i < 3; i++) { c.fillStyle = ["#4a5b58", "#3b4a48", "#2c3937"][i]; c.fillRect(x - 40 + i * 6, y - 6 - i * 4, 80 - i * 12, 8 + i * 4); for (let m = x - 40 + i * 6; m < x + 38 - i * 6; m += 3.4) c.fillRect(m, y - 7.6 - i * 4, 1.8, 2); }
    for (const [d, h, w] of [[-30, 14, 5], [-20, 20, 5], [-10, 25, 5.4], [0, 32, 7.4], [11, 26, 5.4], [21, 19, 5], [31, 13, 5]]) wTower(c, x + d, y, w, h, "#24302f", "#62756f", "#ffdf9a");
  },
  (c, r) => {   // Lust: the storm that carries them
    c.lineCap = "round"; for (let i = 0; i < 44; i++) { const u = r(), [x, y] = mapSpot(1, u), l = 16 + r() * 44, h = 4 + r() * 27; c.globalAlpha = 0.25 + r() * 0.4; c.strokeStyle = ["#e08ab4", "#8a3a64", "#ffd0e4"][i % 3]; c.lineWidth = 0.6 + r() * 0.8; c.beginPath(); c.moveTo(x - l / 2, y - h); c.bezierCurveTo(x - l / 6, y - h - 6, x + l / 6, y - h + 5, x + l / 2, y - h - 2); c.stroke(); } c.globalAlpha = 1; c.lineCap = "butt";
    mapAlong(1, r, 15, (x, y, r, u, i) => wDrift(c, i % 3 ? "#1a0814" : "#f0b8d0", x, y - 9 - r() * 15, 0.27 + r() * 0.12, -0.2 + r() * 0.4));
  },
  (c, r) => {   // Gluttony: rain and mire
    mapAlong(2, r, 12, (x, y, r) => { wEll(c, "#1c1c0a", x, y + 1, 9 + r() * 6, 2.6); wShade(c, x, y + 1, 13 + r() * 5, r() < 0.6 ? "curl" : "reach", r() < 0.4 ? "#a6a45c" : "#14140a", r() < 0.5 ? 1 : -1, 1.35); });
    const [x, y] = mapSpot(2, 0.5, 2); wEll(c, "#12120a", x, y - 6, 17, 9); for (const [d, h, f] of [[-13, 17, -1], [1, 23, 1], [14, 17, 1]]) { wLine(c, "#12120a", 5.4, [x + d * 0.5, y - 9, x + d, y - h]); wEll(c, "#12120a", x + d, y - h, 4.6, 3.8); wPoly(c, "#12120a", [x + d, y - h - 2, x + d + f * 9.5, y - h + 0.6, x + d + f * 2, y - h + 3.4]); for (const s of [-2, 1.4]) wPoly(c, "#12120a", [x + d + s - 1.4, y - h - 3, x + d + s, y - h - 7, x + d + s + 1.6, y - h - 3]); c.fillStyle = "#ffcc50"; c.fillRect(x + d + f * 1.6, y - h - 1, 1.3, 1.2); }   // three heads look up
    c.strokeStyle = "#c4c47c"; c.lineWidth = 0.55; for (let i = 0; i < 210; i++) { const u = 0.02 + r() * 0.96, [x, y] = mapSpot(2, u), h = 2 + r() * 34; c.globalAlpha = 0.18 + r() * 0.35; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x - 2.4, y - h + 7); c.stroke(); } c.globalAlpha = 1;
  },
  (c, r) => {   // Greed: a hall of columns, gold, and the stones that two crowds roll
    mapAlong(3, r, 13, (x, y, r, u, i) => { c.fillStyle = "#6e5020"; c.fillRect(x - 2.4, y - 29, 4.8, 29); c.fillStyle = "#d8a640"; c.fillRect(x - 2.4, y - 29, 1.3, 29); c.fillStyle = "#a87c30"; c.fillRect(x - 4, y - 31, 8, 2.6); c.fillRect(x - 3.6, y - 2, 7.2, 2.4); });
    mapAlong(3, r, 7, (x, y, r, u, i) => { if (i % 2) { wEll(c, "#2c1c08", x, y - 6.5, 7, 7); wEll(c, "#7a5a28", x - 1.6, y - 8, 4.6, 4.6); wShade(c, x - 13, y, 15, "push", "#1a1006", 1, 1.3); wShade(c, x + 13, y, 15, "push", "#1a1006", -1, 1.3); } else for (let j = 0; j < 46; j++) { const v = (r() - 0.5) * 2, h = (1 - Math.abs(v)) * 9 * r(); wEll(c, r() < 0.4 ? "#fff0a0" : r() < 0.5 ? "#c08a24" : "#f0c040", x + v * 14, y - h, 1.7, 1); } }, 0.1, 0.9);
  },
  (c, r) => {   // Wrath: the marsh before the red towers
    mapAlong(4, r, 15, (x, y, r, u, i) => { wTower(c, x, y, 6.4 + r() * 3, 17 + r() * 14, "#2c0d0a", "#a8482c", i % 2 ? "#ffd070" : 0, i % 3 ? 0 : 1); });
    c.fillStyle = "#1c0906"; mapAlong(4, r, 30, (x, y, r) => c.fillRect(x - 6, y - 7 - r() * 3, 12, 11)); mapAlong(4, r, 5, (x, y) => mapFlame(c, x, y - 21, 11), 0.12, 0.88);
    mapAlong(4, r, 13, (x, y, r) => { wShade(c, x, y + 3, 12 + r() * 4, "reach", r() < 0.35 ? "#d08868" : "#0c0403", r() < 0.5 ? 1 : -1, 1.3); }); c.strokeStyle = "#e08a5a"; c.lineWidth = 0.7; mapAlong(4, r, 26, (x, y, r) => { c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x - 6, y + 2); c.lineTo(x + 5, y + 2); c.stroke(); }); c.globalAlpha = 1;
  },
  (c, r) => {   // Heresy: open tombs, and fire in every one
    mapAlong(5, r, 11, (x, y, r, u, i) => { fSpot(c, x, y - 10, 20, "#ff8a3a", 0.5); mapFlame(c, x - 3, y - 7, 15 + r() * 7); mapFlame(c, x + 4, y - 7, 10 + r() * 6); wTomb(c, x, y + 1, 0.42 + r() * 0.06, "#3a2a56", "#a88ad0", "#120a20"); });
  },
  (c, r) => {   // Violence: the river of blood, the wood of thorns, the sand under a rain of fire
    mapAlong(6, r, 9, (x, y, r) => { wEll(c, "#a01418", x, y - 1, 13, 4); wEll(c, "#e84838", x - 2, y - 2, 6, 0.9); if (r() < 0.75) wShade(c, x, y, 13, "reach", "#1a0504", 1, 1.3); }, 0.04, 0.32);
    mapAlong(6, r, 11, (x, y, r) => wTree(c, r, x, y, 21 + r() * 9, r() < 0.6 ? "#170806" : "#4a2014", (r() - 0.5) * 1.6, 2, 4), 0.34, 0.66);
    const [hx, hy] = mapSpot(6, 0.43, 3); wHarpy(c, hx, hy - 22, 0.4, "#0c0404", 1);
    c.lineCap = "round"; for (let i = 0; i < 74; i++) { const u = 0.68 + r() * 0.29, [x, y] = mapSpot(6, u), h = r() * 34; c.strokeStyle = i % 3 ? "#ff8a30" : "#ffe08a"; c.lineWidth = 0.9; c.globalAlpha = 0.5 + r() * 0.5; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x - 0.8, y - h - 3 - r() * 3); c.stroke(); } c.globalAlpha = 1; c.lineCap = "butt"; mapAlong(6, r, 6, (x, y, r) => wShade(c, x, y, 13, r() < 0.5 ? "walk" : "curl", "#1a0504", -1, 1.3), 0.69, 0.96);
  },
  (c, r) => {   // Fraud: bridges over ten ditches
    mapAlong(7, r, 10, (x, y, r, u, i) => { wEll(c, "#04100f", x, y + 1, 11, 4.4); fSpot(c, x, y - 2, 12, i % 2 ? "#3ad0c0" : "#ff9a40", 0.45); if (i % 2) mapFlame(c, x, y + 1, 12, "#1c8a80", "#b0fff0"); else wShade(c, x, y + 1, 11, "reach", "#0a1b1a", 1, 1.3);
      c.lineWidth = 4.4; c.strokeStyle = "#2a4c48"; c.beginPath(); c.ellipse(x, y + 1, 13.4, 19, 0, Math.PI, 0); c.stroke(); c.lineWidth = 1.1; c.strokeStyle = "#8ad0c4"; c.beginPath(); c.ellipse(x, y + 1, 15.4, 21, 0, Math.PI, 0); c.stroke(); });
  },
  (c, r) => {   // Treachery: giants on the rim, and needles of ice
    mapAlong(8, r, 34, (x, y, r) => { const h = 7 + r() * 22, w = 2 + r() * 2.4, l = (r() - 0.5) * 6; wPoly(c, "#3a7098", [x - w, y + 1, x + l, y - h, x + w, y + 1]); wPoly(c, "#dff4ff", [x - w, y + 1, x + l, y - h, x - w * 0.1, y + 1]); });
    for (const [u, f] of [[0.15, 1], [0.85, -1]]) { const [x, y] = mapSpot(8, u, 2); wGiant(c, x, y + 1, 0.5, "#0e2436", "#a8d8f0", f); }
  }
];
function mapWall(c, k, r) {   // the rock behind a terrace, its floor and its edge
  const q = mapRing(k), Q = WC[k], [top, face, body, dark] = Q.led, y0 = k ? mapRing(k - 1).y : q.y - 27, peak = y0 - (k ? mapRing(k - 1).r : q.r);
  const path = () => { c.beginPath(); if (k) mapArc(c, k - 1, mapRing(k - 1).w); else c.ellipse(MAP_X, y0, q.R, q.r, 0, Math.PI, 0); c.lineTo(MAP_X + q.R, q.y); mapArc(c, k, 0, 1); c.closePath(); };
  c.save(); path(); c.fillStyle = wFall(c, peak, q.y, [[peak, dark], [peak + (q.y - peak) * 0.5, body], [q.y, dark]]); c.fill(); c.clip();
  fSpot(c, MAP_X, q.y - q.r * 0.7, q.R * 0.95, Q.haze, 0.5, 0.42); for (let i = 0; i < 230; i++) { const u = r(), [x, y] = mapSpot(k, u, 0), l = 8 + r() * 30, h = r() * 12; c.globalAlpha = 0.16 + r() * 0.3; c.strokeStyle = i % 3 ? dark : face; c.lineWidth = 0.6 + r() * 0.9; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + (r() - 0.5) * 4, y - h - l / 2, x + (r() - 0.5) * 3, y - h - l); c.stroke(); }
  for (const s of [-1, 1]) { const g = c.createLinearGradient(MAP_X + s * q.R, 0, MAP_X + s * q.R * 0.55, 0); g.addColorStop(0, "#050203"); g.addColorStop(1, "#05020300"); c.globalAlpha = 0.75; c.fillStyle = g; c.fillRect(s < 0 ? MAP_X - q.R - 4 : MAP_X + q.R * 0.5, peak - 4, q.R * 0.5 + 4, q.y - peak + 8); }
  c.globalAlpha = 1; c.restore();
  const g = c.createLinearGradient(MAP_X - q.R, 0, MAP_X + q.R, 0); g.addColorStop(0, body); g.addColorStop(0.5, top); g.addColorStop(1, body); c.fillStyle = g; c.beginPath(); mapArc(c, k, 0); mapArc(c, k, q.w, 1); c.closePath(); c.fill();
  c.strokeStyle = dark; c.lineWidth = 2.4; c.beginPath(); mapArc(c, k, q.w + 0.6); c.stroke();
}
function mapEarth(c) {   // the sky, the dark wood and the gate, and the rock into which it is all cut
  const r = wRng(31); c.fillStyle = wFall(c, 0, 90, [[0, "#070a14"], [50, "#1c2436"], [90, "#5a5058"]]); c.fillRect(0, 0, MAP_W, 110);
  for (let i = 0; i < 46; i++) { c.globalAlpha = 0.3 + r() * 0.6; c.fillStyle = "#e8e4d0"; c.fillRect(r() * MAP_W, r() * 44, 0.9, 0.9); } c.globalAlpha = 1; fSpot(c, 512, 26, 40, "#d8d4b8", 0.35); wEll(c, "#ece4c4", 512, 26, 9, 9); wEll(c, "#131a29", 516.5, 23.5, 8.4, 8.4);
  c.fillStyle = "#2a2a34"; c.beginPath(); c.moveTo(0, 90); for (let x = 0; x <= MAP_W; x += 12) c.lineTo(x, 60 - Math.abs(Math.sin(x * 0.013 + 1)) * 17 - Math.sin(x * 0.047) * 4); c.lineTo(MAP_W, 110); c.lineTo(0, 110); c.fill();
  const y = 83; c.fillStyle = wFall(c, y, MAP_H, [[y, "#3a2a22"], [y + 26, "#241612"], [MAP_H * 0.6, "#160c0b"], [MAP_H, "#0a0506"]]); c.fillRect(0, y, MAP_W, MAP_H - y);
  for (let i = 0; i < 34; i++) { const yy = y + 12 + i * 12 + r() * 5; c.globalAlpha = 0.35; c.strokeStyle = i % 3 ? "#5a3e30" : "#080405"; c.lineWidth = 0.7 + r() * 0.8; c.beginPath(); c.moveTo(0, yy); for (let x = 0; x <= MAP_W; x += 30) c.lineTo(x, yy + Math.sin(x * 0.02 + i) * 4 + (r() - 0.5) * 2); c.stroke(); } c.globalAlpha = 1;
  for (let i = 0; i < 70; i++) { const s = r() < 0.5 ? r() * 150 : MAP_W - r() * 150, yy = y + 14 + r() * (MAP_H - y - 20), w = 3 + r() * 9; c.globalAlpha = 0.5; wEll(c, "#0d0706", s, yy, w, w * 0.55); wEll(c, "#4a342a", s - 0.8, yy - 1, w * 0.8, w * 0.3); } c.globalAlpha = 1;
  for (const [x, yy, k] of [[20, 232, 1], [566, 176, 0.9], [92, 352, 0.8], [520, 330, 1], [562, 438, 0.8], [36, 446, 1]]) { wEll(c, "#b8a488", x, yy, 5 * k, 4.6 * k); c.fillStyle = "#b8a488"; c.fillRect(x - 2.6 * k, yy + 3 * k, 5.2 * k, 3 * k); wEll(c, "#160c0b", x - 1.9 * k, yy + 0.4 * k, 1.4 * k, 1.5 * k); wEll(c, "#160c0b", x + 1.9 * k, yy + 0.4 * k, 1.4 * k, 1.5 * k); }   // who never found the way down
  c.fillStyle = "#121a14"; c.fillRect(0, y - 2, 64, 4); c.fillRect(MAP_W - 64, y - 2, 64, 4);
  for (let i = 0; i < 17; i++) wTree(c, r, 2 + i * 2.6 + r() * 3, y + 1, 34 + r() * 24, i % 3 ? "#0a100d" : "#16211a", (r() - 0.5) * 0.8, 2.4, 3); for (let i = 0; i < 9; i++) wTree(c, r, 546 + i * 6, y + 1, 16 + r() * 16, "#10160f", (r() - 0.5) * 0.8, 1.5, 3);
  c.fillStyle = "#191210"; c.fillRect(47, y - 31, 5, 32); c.fillRect(62, y - 31, 5, 32); wPoly(c, "#191210", [43, y - 30, 57, y - 42, 71, y - 30]); c.fillStyle = "#c08a40"; c.fillRect(47, y - 31, 1.2, 32); c.fillRect(62, y - 31, 1.2, 32); wLine(c, "#c08a40", 1, [43, y - 30, 57, y - 42, 71, y - 30]); fSpot(c, 57, y - 10, 17, "#ff7a30", 0.8);   // Per me si va
}
function mapIce(c) {   // the lake at the bottom, and the one who is caught in it
  const q = mapRing(8), r = wRng(99), a = q.R - q.w - 1, y = q.y; c.save(); c.beginPath(); c.ellipse(MAP_X, y, a, a * 0.27, 0, 0, 7); c.fillStyle = wFall(c, y - 28, y + 32, [[y - 28, "#1c4460"], [y, "#7ab8d8"], [y + 32, "#16364e"]]); c.fill(); c.clip();
  for (let i = 0; i < 34; i++) { let x = MAP_X + (r() - 0.5) * a * 2, yy = y + (r() - 0.5) * 56; c.strokeStyle = i % 2 ? "#e8f8ff" : "#1c4a68"; c.globalAlpha = 0.6; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, yy); for (let j = 0; j < 3; j++) c.lineTo(x += (r() - 0.5) * 40, yy += (r() - 0.5) * 9); c.stroke(); } c.globalAlpha = 1; for (let i = 0; i < 15; i++) { const x = MAP_X + (r() - 0.5) * a * 1.6, yy = y + 4 + r() * 20; if (Math.abs(x - MAP_X) > 40) { wEll(c, "#0e2436", x, yy, 2.4, 2.1); wEll(c, "#b8dcee", x - 0.6, yy - 0.6, 1.2, 1); } } c.restore();
  fSpot(c, MAP_X, y - 4, 60, "#d8f4ff", 0.55); const D = "#0a1622";
  for (const f of [-1, 1]) for (const [l, h, d] of [[50, -30, 0], [58, -14, 4], [46, 2, 8]]) { c.fillStyle = D; c.beginPath(); c.moveTo(MAP_X + f * 3, y - 9 + d); c.quadraticCurveTo(MAP_X + f * l * 0.5, y + h - 12 + d, MAP_X + f * l, y + h + d); for (let j = 1; j <= 4; j++) c.quadraticCurveTo(MAP_X + f * l * (1 - j * 0.21), y + h * (1 - j * 0.2) + 9 + d, MAP_X + f * l * (1 - j * 0.24), y + h * (1 - j * 0.24) + 3 + d); c.closePath(); c.fill(); c.strokeStyle = "#a8d8f0"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(MAP_X + f * 3, y - 9 + d); c.quadraticCurveTo(MAP_X + f * l * 0.5, y + h - 12 + d, MAP_X + f * l, y + h + d); c.stroke(); }
  wPoly(c, D, [MAP_X - 9, y + 14, MAP_X - 7, y - 6, MAP_X - 11, y - 16, MAP_X - 4, y - 20, MAP_X + 4, y - 20, MAP_X + 11, y - 16, MAP_X + 7, y - 6, MAP_X + 9, y + 14]); wEll(c, D, MAP_X, y - 25, 4.6, 5.6); for (const f of [-1, 1]) { wPoly(c, D, [MAP_X + f * 2, y - 28, MAP_X + f * 7, y - 37, MAP_X + f * 4.6, y - 26]); c.fillStyle = "#ffe07a"; c.fillRect(MAP_X + f * 1.9 - 0.7, y - 26, 1.4, 1.4); }
}
function mapFrame(c) {   // the edges fall into the dark, and a double line runs round it
  const g = c.createRadialGradient(MAP_X, MAP_H * 0.46, 190, MAP_X, MAP_H * 0.5, 400); g.addColorStop(0, "#05020300"); g.addColorStop(1, "#050203e0"); c.fillStyle = g; c.fillRect(0, 0, MAP_W, MAP_H);
  c.strokeStyle = "#a8822c"; c.lineWidth = 1.6; c.strokeRect(1.5, 1.5, MAP_W - 3, MAP_H - 3); c.lineWidth = 0.6; c.strokeRect(5, 5, MAP_W - 10, MAP_H - 10); for (const [x, y] of [[5, 5], [MAP_W - 5, 5], [5, MAP_H - 5], [MAP_W - 5, MAP_H - 5]]) { wPoly(c, "#120809", [x - 5, y, x, y - 5, x + 5, y, x, y + 5]); wPoly(c, "#d8a840", [x - 3, y, x, y - 3, x + 3, y, x, y + 3]); }
}
const MAP_JOBS = [mapEarth, ...MAP_ART.map((art, k) => c => { const r = wRng(700 + k * 13); mapWall(c, k, r); art(c, r); }), mapIce, mapFrame];
function mapPaint() {   // one part of it in every picture
  if (!mapPic) { const cv = document.createElement("canvas"); cv.width = MAP_W * 2; cv.height = MAP_H * 2; const c = cv.getContext("2d"); c.scale(2, 2); c.fillStyle = "#050203"; c.fillRect(0, 0, MAP_W, MAP_H); mapPic = { cv, c, at: 0 }; }
  const q = mapPic; if (q.at < MAP_JOBS.length) { q.c.save(); MAP_JOBS[q.at++](q.c); q.c.restore(); }
}
function mapTick() {   // while the page is open
  const cv = document.getElementById("mapC"); if (!cv) return; mapPaint(); if (mapT++ % 3 && mapPic.at >= MAP_JOBS.length) return;
  const g = cv.getContext("2d"), here = mapHere(), last = ((sv - 1) / 10) | 0, q = mapRing(last); g.setTransform(2, 0, 0, 2, 0, 0); g.globalAlpha = 1; g.drawImage(mapPic.cv, 0, 0, MAP_W, MAP_H);
  if (last < 8) {   // where he has not been yet nothing can be made out
    g.save(); g.beginPath(); g.ellipse(MAP_X, q.y, q.R - q.w, (q.R - q.w) * 0.24, 0, Math.PI, 0); g.lineTo(MAP_X + q.R, q.y + 26); g.lineTo(MAP_W, q.y + 40); g.lineTo(MAP_W, MAP_H); g.lineTo(0, MAP_H); g.lineTo(0, q.y + 40); g.lineTo(MAP_X - q.R, q.y + 26); g.closePath(); g.clip();
    g.fillStyle = wFall(g, q.y - q.r, q.y + 50, [[q.y - q.r, "#05020370"], [q.y + 50, "#050203e4"]]); g.fillRect(7, 0, MAP_W - 14, MAP_H - 7); g.restore();
  }
  g.lineJoin = "round"; for (const [col, w] of [["#0a0405c0", 3.4], ["#e0b040", 1.3]]) { g.strokeStyle = col; g.lineWidth = w; for (let c = 0; c <= last; c++) { g.beginPath(); for (let j = 0; j < 10 && c * 10 + j + 1 <= sv; j++) { const [x, y] = MAP_AT[c][j]; if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } }   // the road he has walked
  for (let c = 0; c < 9; c++) {
    const [x, y] = MAP_AT[c][0], T = [...Array(10)].map((_, j) => c * 10 + j + 1), done = T.filter(trialDone).length; g.globalAlpha = c <= last ? 1 : 0.4;   // its name stands before the first place, what is done of it after the last
    g.textAlign = "right"; for (const [s, n, dy, col] of [[RM[c], 12, 1, "#e8c878"], [CI[c][0], 10.5, 11.5, CI[c][2]]]) { g.font = `600 ${n}px Cinzel,Georgia,serif`; g.lineWidth = 2.8; g.strokeStyle = "#0a0405d8"; g.strokeText(s, x - 16, y + dy); g.fillStyle = col; g.fillText(s, x - 16, y + dy); }
    if (done) { g.textAlign = "left"; g.font = "600 10.5px Cinzel,Georgia,serif"; const q = MAP_AT[c][9]; g.strokeText(`${done}/10`, q[0] + 18, q[1] + 4); g.fillStyle = done === 10 ? "#ffe07a" : "#c8b48c"; g.fillText(`${done}/10`, q[0] + 18, q[1] + 4); }
  } g.globalAlpha = 1;
  if (here <= sv) { const [x, y] = mapPos(here), s = dtSprite("idle", (tm / 3.5 | 0) % 16 / 4, "", 0); g.save(); g.globalCompositeOperation = "lighter"; fSpot(g, x, y - 16, 25, "#ffb060", 0.5 + 0.12 * Math.sin(tm / 11)); g.restore(); g.save(); g.translate(x, y - 9); g.imageSmoothingEnabled = true; dtBlit(g, s, 0, 0, 1, 1, 1, 0.56, "#ffd9a0"); g.restore(); }
}
