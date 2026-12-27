// ===== Foes: few of them, and each with a part to play =====
// A trial holds a handful of bands of two to five. One goes in front and takes the blows, light ones slip round Dante's back, and the rest
// shoot from behind them. They take turns: only so many may strike at once, the others keep their distance, circle and wait.

// ---------- bands ----------
const LIGHT_FOE = { imp: 1, succubus: 1, hound: 1 };
const bulky = e => e.heavy || e.t === "brute";
function partOf(e) {   // f: the front · s: a skirmisher · r: shoots from behind
  const t = e.t, v = e.vi;
  if (t === "imp") return v === 3 ? "r" : "s";
  if (t === "wraith") return v === 1 ? "r" : "s";
  if (t === "golden") return v === 2 ? "r" : "f";
  if (t === "wrath") return v === 1 ? "r" : "f";
  return t === "centaur" || t === "illusionist" ? "r" : t === "succubus" || t === "hound" || t === "fallen" || t === "lesser" ? "s" : "f";
}
const BANDS = ["fss", "ssr", "fr", "fsr", "sss", "ffr", "fssr", "ffsr", "frr"];
const WHO = { f: [["brute", -1]], s: [["imp", 0], ["imp", 1], ["imp", 2], ["wraith", 0], ["wraith", 2], ["wraith", 3]], r: [["imp", 3], ["wraith", 1]] };
function whoFor(part) {   // about half of them belong to the circle
  if (lv < 3) return ["imp", (R() * 2) | 0];
  if (ci > 0 && R() < 0.58) for (let i = 0; i < 8; i++) {
    const t = npPickType(ci), v = t === "wrath" ? (part === "r" ? 1 : 0) : t === "golden" ? (part === "r" ? 2 : (R() * 2) | 0) : -1;
    if (partOf({ t, vi: v }) === part) return [t, v];
  }
  const L = WHO[part]; return L[(R() * L.length) | 0];
}
let bandN = 0;   // how many foes the trial began with
function bandSpawn(i) {
  const bands = Math.max(2, Math.round((LW - 420) / 540)), from = 390, span = LW - 230 - from;
  for (let b = 0; b < bands; b++) {
    const x0 = from + (b + 0.3 + R() * 0.4) * span / bands;
    let form = i < 3 ? "ss" : i < 6 ? ["ss", "fs", "sss"][(R() * 3) | 0] : BANDS[(R() * BANDS.length) | 0];
    if (i >= 3 && R() < 0.5) form += "s";
    if (i >= 40 && R() < 0.4) form += "s";
    const crown = i >= 4 && R() < (curse ? 0.55 : 0.2) ? (R() * form.length) | 0 : -1;
    [...form].forEach((q, j) => {
      const [t, v] = whoFor(q), e = sp(t, Math.max(330, Math.min(LW - 70, x0 + (q === "r" ? 44 + j * 10 : q === "f" ? -16 - j * 8 : j * 24 - 18))), v, j === crown ? 1 : 0);
      e.band = b + 1; e.part = q; e.home = e.x;
      if (t === "centaur" && R() < 0.4) { const L = ledges.find(L => L.y === G - LEDGE_HIGH && !L.loot && !L.cen && Math.abs(L.x + L.w / 2 - e.x) < 300); if (L) { L.cen = 1; e.x = L.x + L.w / 2; e.y = L.y; e.perch = L; e.band = 0; } }
    });
  }
  if (i >= 4 && mode !== "endless" && (n === 3 || n === 8 ? R() < 0.85 : R() < 0.16)) spawnNamed(LW * (0.55 + R() * 0.25));
  bandN = en.length;
}
const bandQueue = i => i < 3 ? 2 : Math.min(11, 4 + Math.ceil(i * 0.07));   // how many more will come

// When most of the trial has fallen, the rest arrive together, on both sides.
function stepReinforce() {
  if (qm <= 0 || --sw > 0) return;
  if (mode === "endless" ? en.length + portals.length >= endlessCap() : en.length + portals.length > Math.max(2, bandN * 0.4)) { sw = 20; return; }
  const k = Math.min(qm, mode === "endless" ? 2 : 2 + (ci > 3 && R() < 0.5 ? 1 : 0)), s0 = R() < 0.5 ? 1 : -1;
  for (let i = 0; i < k; i++) {
    const s = i % 2 ? -s0 : s0, x = offPit(Math.max(60, Math.min(LW - 110, p.x + s * (120 + R() * 90 + i * 20))), 20), nt = npReinf(), r = R();
    portals.push({ x, t: 50 + i * 10, ty: nt || (lv < 3 || r < 0.5 ? "imp" : r < 0.75 ? "brute" : "wraith"), vi: nt ? -1 : (R() * 4) | 0 });
  }
  qm -= k; sw = mode === "endless" ? 60 : 170;
}

// ---------- asleep and awake ----------
function foeAsleep(e, ad) {   // until Dante comes near, a band strolls about its place
  if (boss || (ad < 215 && Math.abs(p.y - e.y) < 170)) { foeWake(e); return 0; }
  if (e.home == null) e.home = e.x;
  if (e.sway == null) e.sway = R() * 7;
  const to = e.home + Math.sin(simT / 120 + e.sway) * 24, d = to - e.x, go = Math.abs(d) > 5 && !e.perch && !e.hv;
  if (go) { e.f = Math.sign(d); e.x += e.f * 0.38; }
  e.m = go ? "walk" : "idle"; if (e.nx) { e.ps = e.hv ? "fly" : go ? "walk" : "idle"; e.wf += go ? 0.05 : e.hv ? 0.12 : 0; e.pt = 0; }
  return 1;
}
function foeWake(e) {   // one sees him, and all of them know
  let first = 0;
  for (const o of en) if (!o.boss && !o.hot && (o === e || (e.band && o.band === e.band))) { o.hot = 1; o.alert = 30; o.cd = Math.max(o.cd, 24 + R() * 30); first = 1; }
  if (!first) return;
  SFX.spot && SFX.spot();
  if (e.nm) { say(`${e.nm.n}, ${e.nm.e}`); SFX.roar(); sh = Math.max(sh, 5); }
}

// ---------- taking turns ----------
const TURNS = { easy: [1, 1], normal: [2, 1], hard: [2, 2], extreme: [3, 2] };   // how many may strike, and shoot, at one time
const foeBusy = e => e.wu > 0 || e.ak > 0 || e.chg > 0 || !!e.mk || e.charging > 0 || !!(p.grab && p.grab.e === e);
function foeDirector() {
  const A = [];
  let strike = 0, shoot = 0;
  for (const e of en) {
    // weight: a landing, a follow-through
    const air = e.y < G - 1 && !e.hv;
    if (e.wasAir && !air && !e.fell) { e.sq = 12; if (bulky(e) && !e.boss) { sh = Math.max(sh, 3); burst(e.x, G - 3, 6, WC[ci].dust, "dust"); } }
    e.wasAir = air; if (e.sq > 0) e.sq--;
    if (e.ak > 0) e.fol = 16; else if (e.fol > 0) e.fol--;
    if (e.alert > 0) e.alert--;
    if (e.boss || e.dead || e.fell || !e.hot || e.minion) continue;
    if (!e.part) e.part = partOf(e);
    if (e.sway == null) e.sway = R() * 7;
    if (e.flk > 0) e.flk--;
    if (e.dgC > 0) e.dgC--;
    A.push(e);
    if (e.nm) stepNamed(e);
    const busy = foeBusy(e);
    if (e.tok > 0) {
      e.tok--; if (busy) { e.did = 1; e.tok = Math.max(e.tok, 8); }
      if ((e.did && !busy) || e.tok <= 0 || e.st > 8) { e.tok = 0; e.did = 0; e.brk = 1; e.wait = 0; }
    } else { if (e.brk > 0) e.brk++; e.wait = (e.wait || 0) + 1; }
    if (e.tok > 0) { if (e.part === "r") shoot++; else strike++; }
    if (!boss && !(e.tok > 0) && !busy && e.cd < 4) e.cd = 4;   // nobody strikes out of turn, not even from the air or from a ledge
  }
  if (boss || !A.length) return;
  const [ms, mr] = TURNS[diff] || TURNS.normal, breath = A.length < 3 ? 16 : 62;
  for (const e of A) if (e.brk > breath) e.brk = 0;
  for (const far of [0, 1]) {
    let free = far ? mr - shoot : ms + (A.length > 8 ? 1 : 0) - strike;
    while (free-- > 0) {
      let best = null, bs = -1e9;
      for (const e of A) {
        if (e.tok > 0 || e.brk > 0 || e.st > 0 || e.cd > 40 || (e.part === "r") !== !!far || Math.abs(e.x - p.x) > (far ? 330 : 270)) continue;
        if (!far && !e.hv && !LIGHT_FOE[e.t] && e.t !== "wraith" && pitBetween(e.x, p.x)) continue;   // it could not reach him
        const s = e.wait - Math.abs(e.x - p.x) * 0.5 + ((e.x - p.x) * p.f < 0 ? 18 : 0);
        if (s > bs) { bs = s; best = e; }
      }
      if (!best) break;
      best.tok = 170; best.did = 0; best.cd = Math.min(best.cd, 8);
    }
  }
  if (simT % 12) return;
  // places: the front stands closest, the skirmishers beside it, those who shoot well behind
  const L = [], Q = [];
  for (const e of A) if (!e.hv && !e.perch && !e.orb) (e.x < p.x ? L : Q).push(e);
  const big = L.length > Q.length ? L : Q, small = big === L ? Q : L;
  if (big.length - small.length >= 2 && p.y >= G - 12) {   // someone slips round his back (those who shoot stay behind the others)
    const e = big.find(e => e.part === "s" && (LIGHT_FOE[e.t] || e.t === "wraith") && !(e.tok > 0) && !(e.flk > 0) && !(e.st > 0) && !e.leap && e.y >= G && !foeBusy(e) && Math.abs(e.x - p.x) < 130);
    if (e) { const to = p.x + (big === L ? 1 : -1) * (58 + R() * 22); if (!pitAt(to) && to > 24 && to < LW - 24) { foeLeap(e, to, 62); e.flk = 260; big.splice(big.indexOf(e), 1); small.push(e); } }
  }
  for (const S of [L, Q]) {
    const s = S === L ? -1 : 1; let near = 0, far = 0;
    S.sort((a, b) => (a.part === "f" ? 0 : 1) - (b.part === "f" ? 0 : 1) || Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    for (const e of S) e.slot = p.x + s * (e.part === "r" ? 148 + 28 * far++ : 64 + 26 * near++);
  }
}
// Two that change places slip past each other instead of shoving (called from separateFoes).
function passing(a, b) { if (a.qry && a.flee || b.qry && b.flee) return 1; if (boss || a.slot == null || b.slot == null) return 0; const u = a.tok > 0 && a.part !== "r" ? p.x : a.slot, v = b.tok > 0 && b.part !== "r" ? p.x : b.slot; return (u - v) * (a.x - b.x) < 0; }
function pitBetween(a, b) {   // the pit nearest to a, on the way to b
  let r = null; for (const q of pits) if ((a <= q[0] + 2 && b >= q[1] - 2) || (b <= q[0] + 2 && a >= q[1] - 2)) if (!r || Math.min(Math.abs(q[0] - a), Math.abs(q[1] - a)) < Math.min(Math.abs(r[0] - a), Math.abs(r[1] - a))) r = q;
  return r;
}
// Called from stepE. Returns 1 when this foe only keeps its place this time.
function foeHold(e, dx, ad) {
  if (boss || e.boss || e.minion || e.perch || e.hv || e.orb || e.vy || e.y < G || foeBusy(e)) return 0;
  let to = e.slot;
  const q = e.t !== "wraith" && pitBetween(e.x, p.x);
  if (q) {   // a pit lies between them: light ones leap over it when their turn comes, the rest stand back from the edge and leave him room to land
    if (e.tok > 0 && e.part === "r") return 0;
    const s = dx < 0 ? 1 : -1, near = s > 0 ? q[1] : q[0], far = s > 0 ? q[0] : q[1];
    if (e.tok > 0 && LIGHT_FOE[e.t] && Math.abs(e.x - near) < 84 && Math.abs(p.x - far) < 140 && Math.abs(p.x - far) > 18) { foeLeap(e, far - s * 26, 40); return 1; }
    to = near + s * (64 + (e.sway || 0) * 6);
  } else if (e.tok > 0 || to == null) return 0;
  e.prs = ad < 36 ? (e.prs || 0) + 1 : 0;
  if (e.prs > 32 && !q) { e.prs = 0; e.tok = 100; e.did = 0; e.brk = 0; return 0; }   // cornered, it does not wait
  if (p.atk > 8 && ad < 54 && dx * p.f < 0 && LIGHT_FOE[e.t] && !(e.dgC > 0)) { e.dgC = 170; const to = e.x - Math.sign(dx) * 48; if (R() < 0.42 && !pitAt(to) && to > 20 && to < LW - 20) { const f = e.f; foeLeap(e, to, 12); e.f = f; e.leap.keep = 1; return 1; } }
  const d = to + Math.sin(simT / 38 + (e.sway || 0)) * 7 - e.x, v = e.sp * (e.chill > 0 ? 0.6 : 1) * (ad > 200 ? 1.2 : 0.86), go = Math.abs(d) > 7;
  e.f = Math.sign(dx) || 1;
  if (go) e.x = Math.max(10, Math.min(LW - 10, e.x + Math.sign(d) * Math.min(Math.abs(d), v)));
  e.m = go ? "walk" : "idle"; if (e.nx) { e.ps = go ? "walk" : "idle"; e.pt = 0; if (go) e.wf += v * 0.12; e.alive = e.bt; }
  if (e.buff > 0) e.buff--;
  return 1;
}

// ---------- foes with a name ----------
// Two for every circle: rare, larger, each with a trick of its own, and a reward that is never in doubt.
//   rise: gets up again once · blink: struck twice, it is behind him · rally: drives the others on, and they shield it · feed: devours its own
//   thief: takes his coins and runs · burn: the ground burns where it walks · frost: the cold around it slows him · thorn: turns every blow from the front
//   split: at half its strength it is two · quake: its blows run along the ground
const NAMED = [
  { n: "Palinurus", e: "the Unburied", t: "wraith", v: 0, k: "rise", c: "#9fd8ff", c0: 0 },
  { n: "Elpenor", e: "who fell drunk to his death", t: "imp", v: 0, k: "blink", c: "#c9b8ff", c0: 0 },
  { n: "Sychaeus", e: "the Betrayed", t: "wraith", v: 2, k: "blink", c: "#ff8ac4", c0: 1 },
  { n: "Iarbas", e: "the Spurned King", t: "brute", v: 2, k: "rally", c: "#ff6a9a", c0: 1 },
  { n: "Erysichthon", e: "the Never-Filled", t: "fatdemon", v: 0, k: "feed", c: "#b6f04a", c0: 2 },
  { n: "Lycaon", e: "the Wolf King", t: "hound", v: 0, k: "split", c: "#ff9a4a", c0: 2 },
  { n: "Crassus", e: "the Gold-Drinker", t: "golden", v: 1, k: "thorn", c: "#ffd860", c0: 3 },
  { n: "Pygmalion", e: "of Tyre, who killed for treasure", t: "golden", v: 0, k: "thief", c: "#ffe88a", c0: 3 },
  { n: "Phlegyas", e: "the Temple-Burner", t: "wrath", v: 0, k: "burn", c: "#ff7a2a", c0: 4 },
  { n: "Amata", e: "the Raging Queen", t: "wraith", v: 3, k: "rally", c: "#ff5a4a", c0: 4 },
  { n: "Photinus", e: "the Denier", t: "gorgon", v: 0, k: "split", c: "#a0e070", c0: 5 },
  { n: "Julian", e: "the Apostate", t: "wraith", v: 1, k: "rise", c: "#c9a0ff", c0: 5 },
  { n: "Attila", e: "the Scourge of the Earth", t: "minotaur", v: 0, k: "quake", c: "#ff6a4a", c0: 6 },
  { n: "Rinier", e: "the Highwayman", t: "centaur", v: 0, k: "thief", c: "#ffb070", c0: 6 },
  { n: "Rubicante", e: "the Red and Furious", t: "lesser", v: 0, k: "burn", c: "#ff4a2a", c0: 7 },
  { n: "Scarmiglione", e: "of the tangled hair", t: "lesser", v: 0, k: "blink", c: "#70e0b0", c0: 7 },
  { n: "Ganelon", e: "who sold Roland", t: "fallen", v: 0, k: "blink", c: "#9ad8ff", c0: 8 },
  { n: "Alberigo", e: "of the Evil Fruit", t: "brute", v: 1, k: "frost", c: "#bff0ff", c0: 8 },
];
function spawnNamed(x, q) {
  const own = NAMED.filter(q => q.c0 === ci), seen = daily ? {} : STATS.named || {};   // a Daily Descent is the same for everyone
  q = q || own.find(q => !seen[q.n] && R() < 0.6) || own[(R() * own.length) | 0];
  const e = sp(q.t, offPit(Math.max(360, Math.min(LW - 120, x)), 24), q.v, 1);
  e.nm = q; e.hp = e.mh = e.mh * 2.3; e.mpoise = e.poise = e.mpoise * 2; e.dm *= 1.12; e.big = 1.22; e.h = Math.round(e.h * 1.2); e.w = Math.round(e.w * 1.12);
  e.part = partOf(e); e.home = e.x; e.trk = 0;
  const near = en.find(o => o.band && Math.abs(o.x - e.x) < 240); e.band = near ? near.band : 90;
  if (!near) for (const s of [-1, 1]) { const o = sp(R() < 0.6 ? "imp" : "wraith", offPit(e.x + s * 40, 16), -1, 0); o.band = 90; o.home = o.x; }
  return e;
}
const kinOf = (e, r) => en.filter(o => o !== e && !o.dead && !o.boss && !o.fell && Math.abs(o.x - e.x) < r);
function stepNamed(e) {
  const k = e.nm.k, dx = p.x - e.x, ad = Math.abs(dx); e.trk++;
  if (e.st > 0 || e.leap) return;
  if (k === "blink" && e.nmH >= 2 && e.y >= G - (e.hv || 0) - 6) {
    e.nmH = 0; burst(e.x, e.y - e.h / 2, 12, e.nm.c, "wisp"); e.x = offPit(Math.max(24, Math.min(LW - 24, p.x - p.f * 48)), 14); e.f = Math.sign(p.x - e.x) || 1;
    burst(e.x, e.y - e.h / 2, 12, e.nm.c, "wisp"); SFX.cast("verse"); e.wu = 0; e.tok = 90; e.did = 0; e.cd = 6; e.mk = null;
  } else if (k === "rally" && e.trk % 420 === 90 && !foeBusy(e)) {
    const o = kinOf(e, 330); if (!o.length) return;
    for (const q of o) { q.buff = 300; q.brk = 0; q.wait = 99; burst(q.x, q.y - q.h / 2, 5, e.nm.c, "ember"); }
    SFX.roar(); sh = Math.max(sh, 5); fx.push({ x: e.x, y: e.y - e.h - 18, vx: 0, vy: -0.5, l: 50, c: e.nm.c, t: "TO ME!" });
  } else if (k === "feed" && e.hp < e.mh * 0.6 && e.trk > 240 && !foeBusy(e)) {
    const o = kinOf(e, 170).filter(q => !q.nm && !q.hv && q.y >= G).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
    if (!o) return;
    if (Math.abs(o.x - e.x) > 30) { e.x += Math.sign(o.x - e.x) * 1.5; return; }
    e.trk = 0; o.dead = 1; e.hp = Math.min(e.mh, e.hp + e.mh * 0.28); burst(o.x, o.y - 20, 18, "#a11"); SFX.gulp ? SFX.gulp() : SFX.roar(); fx.push({ x: e.x, y: e.y - e.h - 16, vx: 0, vy: -0.6, l: 46, c: "#b6f04a", t: "DEVOURED" });
  } else if (k === "thief") {
    if (e.flee > 0) { e.flee--; e.x = Math.max(20, Math.min(LW - 20, e.x - Math.sign(dx) * 2.1)); e.f = -Math.sign(dx) || 1; e.tok = 0; e.brk = 1; e.cd = Math.max(e.cd, 10); }
    else if (e.phw > p.hp && ad < 62 && (e.ak > 0 || e.fol > 6) && p.gd > 0) { const t = Math.min(p.gd, 10 + ci * 6); p.gd -= t; e.purse = (e.purse || 0) + t; e.flee = 150; SFX.coin(); fx.push({ x: p.x, y: p.y - 60, vx: 0, vy: -0.7, l: 46, c: "#ffd860", t: `-${t} coins` }); }
    e.phw = p.hp;
  } else if (k === "burn" && e.trk % 46 === 0 && Math.abs(e.x - (e.lastF ?? -99)) > 26) { e.lastF = e.x; if (!pitAt(e.x)) hazards.push({ type: "pyre", x: e.x, w: 34, t: 0, life: 130, foe: 1 }); }
  else if (k === "frost" && ad < 84 && Math.abs(p.y - e.y) < 70) { p.chill = Math.max(p.chill || 0, 4); if (e.trk % 7 === 0) burst(e.x + (R() - 0.5) * 120, G - R() * 40, 1, "#d8f4ff", "ice"); }
  else if (k === "quake" && e.ak === 9 && !e.wv) { e.wv = 30; AB.slam({ x: e.x, dm: e.dm * 0.7 }); mark(e.x + e.f * 24, "crack", 26); quake(e.x, 0.8); }
  if (e.wv > 0) e.wv--;
}
function namedHurt(e, d) {   // what a blow really does to it
  const k = e.nm.k, front = (p.x - e.x) * e.f > 0;
  e.nmH = (e.nmH || 0) + 1;
  if (k === "thorn" && front && !p.heavyHit && !p.fin && !(e.st > 0)) { fx.push({ x: e.x, y: e.y - e.h - 14, vx: 0, vy: -0.6, l: 26, c: e.nm.c, t: "TURNED" }); SFX.clang(0.6); p.vx = -p.f * 2; return d * 0.2; }
  if (k === "rally" && !p.fin && kinOf(e, 260).length) return d * 0.55;
  if (k === "split" && !e.halved && e.hp - d < e.mh * 0.5) {
    e.halved = 1; const o = sp(e.t, offPit(e.x + p.f * 44, 16), e.vi, 1); Object.assign(o, { hp: e.mh * 0.4, mh: e.mh * 0.4, big: 1.05, band: e.band, hot: 1, st: 24, vy: -5, y: G - 2, nm: { ...e.nm, k: "" }, copy: 1 });
    burst(e.x, e.y - e.h / 2, 20, e.nm.c, "wisp"); fx.push({ x: e.x, y: e.y - e.h - 18, vx: 0, vy: -0.5, l: 50, c: e.nm.c, t: "TWO OF HIM" }); SFX.phase();
  }
  return d;
}
function namedKill(e) {   // returns 1 when it is not dead yet
  if (e.nm.k !== "rise" || e.risen || e.cause === "pit") return 0;
  e.risen = 1; e.hp = 1; e.lie = 110; e.ghost = 1; e.wu = 0; e.ak = 0; e.st = 0; e.bn = 0; e.y = Math.min(G, e.y); e.vy = 0; e.mk = null; burst(e.x, e.y - 20, 16, e.nm.c, "wisp"); SFX.land();
  return 1;
}
function stepDown(e) {
  if (e.y < G) e.y = Math.min(G, e.y + 4);
  if (e.lie % 9 === 0) burst(e.x + (R() - 0.5) * 30, G - 4, 1, e.nm.c, "wisp");
  if (--e.lie > 0) { e.m = "hurt"; e.ps = "hurt"; return; }
  e.ghost = 0; e.hp = e.mh * 0.5; e.cd = 20; burst(e.x, e.y - e.h / 2, 24, e.nm.c, "wisp"); flashLight(e.x, e.y - 24, 90, "soul", 20); SFX.phase(); say(`${e.nm.n} rises again.`);
}
function namedReward(e) {
  if (e.copy) return;
  STATS.named = STATS.named || {}; STATS.named[e.nm.n] = (STATS.named[e.nm.n] || 0) + 1;
  if (Object.keys(STATS.named).length >= 9) unlockAch("names_9");
  for (let i = 0; i < 9; i++) dr.push({ x: e.x + (R() - 0.5) * 60, g: 3 + ci * 2 });
  if (e.purse) for (let i = 0; i < 6; i++) dr.push({ x: e.x + (R() - 0.5) * 50, g: Math.ceil(e.purse * 1.5 / 6) });
  const D = MAT_DEF[e.t]; dr.push({ x: e.x - 12, it: `m:${e.t}:${D.m.length - 1}` }, { x: e.x + 12, it: FLASK_IDS[(R() * FLASK_IDS.length) | 0] });
  META.souls += 6 + ci; p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.12);
  fx.push({ x: e.x, y: e.y - e.h - 24, vx: 0, vy: -0.4, l: 90, c: "#ffe07a", t: `${e.nm.n.toUpperCase()} FALLS` }); SFX.ach();
}

// ---------- weight: how a body leans into what it does ----------
const easeS = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const stance = { dx: 0, dy: 0, r: 0, sx: 1, sy: 1 };
function foeFrame(e, fr) {   // which drawing of a common foe: a strike runs through all of its own
  const m = e.m || "idle";
  if (m === "wu") { const u = 1 - e.wu / 18; return ["wu", u < 0.8 ? Math.min(4, u * 6 | 0) : 4 + ((tm / 2 | 0) & 1)]; }
  if (m === "atk") return ["atk", Math.min(5, (10 - Math.min(10, e.ak)) * 0.75 | 0)];
  if (e.fol > 0 && (m === "idle" || m === "walk")) return ["fol", Math.min(3, (16 - e.fol) / 4 | 0)];
  return [m, fr];
}
function foeStance(e) {   // r: lean towards the way it faces
  const q = stance, big = bulky(e) ? 1.35 : 1, wu = e.mk ? (e.mt < e.mk.wu ? e.mt / e.mk.wu : -1) : e.wu > 0 ? 1 - e.wu / 18 : -1;
  q.dx = q.dy = q.r = 0; q.sx = q.sy = 1;
  if (e.lf == null) e.lf = e.f;
  if (e.lf !== e.f) { e.lf = e.f; e.trn = 9; }
  if (e.trn > 0) { q.sx *= 1 - 0.55 * Math.sin(e.trn / 9 * Math.PI); e.trn = Math.max(0, e.trn - drawTicks); }
  if (e.st > 0 || e.hurtT > 0 || e.stagger > 0) {   // struck: thrown back, then stumbling to find its feet
    const k = Math.min(1, (e.hurtT || 0) / 8); q.r = -0.26 * k * (2 - big); q.dx = -3 * k; q.sx += 0.07 * k; q.sy -= 0.1 * k;
    if (e.st > 0 && e.y >= G) { q.r += Math.sin(tm * 0.3 + e.x) * 0.11 * Math.min(1, e.st / 20); q.dy = Math.abs(Math.sin(tm * 0.3)) * 1.2; }
    if (e.st > 0 && e.y < G) q.r = -0.5 + Math.sin(tm * 0.2) * 0.2;
  } else if (wu >= 0) {   // gathers itself: down and back
    const k = easeS(wu * 1.25); q.r = -0.15 * k * big; q.dx = -3.4 * k * big; q.sy = 1 - 0.09 * k; q.sx *= 1 + 0.05 * k; if (wu > 0.75) q.dx += Math.sin(tm * 2.1) * 0.6;
  } else if (e.ak > 0) {  // the blow, with the whole body behind it
    const u = 1 - Math.min(10, e.ak) / 10, k = easeS(u / 0.35); q.r = -0.15 + 0.4 * k; q.dx = 8 * k * big; q.sx *= 1 + 0.09 * k; q.sy = 1 - 0.04 * k;
  } else if (e.fol > 0) { // carried on by its own weight, then back
    const k = easeS(e.fol / 16); q.r = 0.25 * k; q.dx = 8 * k * big; q.dy = 1.4 * k;
  } else if (e.m === "walk" || e.ps === "walk") { const s = Math.sin(tm / (big > 1 ? 7 : 5) + e.x * 0.02); q.r = 0.05 + 0.035 * s * big; q.dy = -Math.abs(s) * (big > 1 ? 1.6 : 0.8); if (big > 1 && s > 0.97 && drawTicks) burst(e.x, G - 2, 1, WC[ci].dust, "dust"); }
  else q.sy = 1 + 0.018 * Math.sin(tm / 15 + e.x);
  if (e.leap) { const u = e.leap.t / e.leap.T; q.r = e.leap.keep ? -0.2 : 0.3 - u * 0.5; q.sy = 1 + 0.12 * Math.sin(u * Math.PI); q.sx *= 1 - 0.08 * Math.sin(u * Math.PI); }
  if (e.sq > 0) { const k = e.sq / 12; q.sy *= 1 - 0.24 * k; q.sx *= 1 + 0.17 * k; }
  if (e.lie > 0) { q.r = -1.45 * easeS(Math.min(1, (110 - e.lie) / 12, e.lie / 16)); q.dy = -4; }
  return q;
}
function withStance(e, y, fn) { const q = foeStance(e); X.save(); X.translate(e.x + q.dx * e.f, y + q.dy); X.rotate(q.r * e.f); X.scale(q.sx, q.sy); X.translate(-e.x, -y); fn(q); X.restore(); }
function drawAlert(e, y) {   // it has just seen him
  const a = Math.min(1, e.alert / 10), top = y - e.h - (e.nm ? 36 : 22) - (e.alert > 24 ? (30 - e.alert) : 5);
  X.save(); X.globalAlpha = a; X.fillStyle = "#140608"; X.fillRect(e.x - 2.2, top - 1, 4.4, 11.4); X.fillStyle = "#ffe07a"; X.fillRect(e.x - 1.2, top, 2.4, 5.6); X.fillRect(e.x - 1.2, top + 7, 2.4, 2.4); X.restore();
}
function drawNameplate(e, y) {
  const q = e.nm || e.qry;
  X.textAlign = "center"; X.font = FONT(6.5, 1); X.lineWidth = 2; X.strokeStyle = "#080306dd"; X.strokeText(q.n, e.x, y - 5); X.fillStyle = q.c; X.fillText(q.n, e.x, y - 5);
  X.fillStyle = "#000c"; X.fillRect(e.x - 22, y - 2, 44, 4); X.fillStyle = "#6a1414"; X.fillRect(e.x - 21, y - 1, 42, 2); X.fillStyle = q.c; X.fillRect(e.x - 21, y - 1, 42 * Math.max(0, e.hp) / e.mh, 2);
}

// ---------- how they fall ----------
// The body stays for a moment, and what happens to it is the work of the last blow: thrown by a finisher, folded over its own knees, cut in two,
// burnt from the head down, broken like ice or gold, or gone like a breath.
let bodies = [];
const sTint = (s, key, col) => s[key] || (s[key] = sCopy(s, (g, w, h) => { g.globalCompositeOperation = "source-atop"; g.fillStyle = col; g.fillRect(0, 0, w, h); }));
function blitPart(s, ox, oy, a, b, c, d, src) { if (!s.w) return; const cv = src || s.cv, w = cv.width, h = cv.height; X.drawImage(cv, a * w, b * h, (c - a) * w, (d - b) * h, ox + s.bx + a * s.w, oy + s.by + b * s.h, (c - a) * s.w, (d - b) * s.h); }
function fallBody(e) {
  if (e.boss || e.lcl || e.cause === "pit" || e.orb) return;
  const wisp = e.t === "wraith" || e.t === "illusionist" || e.t === "fallen", dir = Math.sign(e.x - p.x) || p.f, hard = p.combo === 2 || p.heavyHit || p.plunge;
  const how = e.cause || (e.gld > 0 || e.t === "golden" ? "gold" : e.chill > 0 && ci !== 8 || e.chill > 60 ? "ice" : p.cut ? "cut" : e.bn > 0 ? "burn" : wisp ? "wisp" : bulky(e) && !hard ? "fold" : "thrown");
  const s = e.nx ? npSprite(e.t, e.vi, "hurt", 0) : mkE(e.t, "dead", 0, e.elite, e.vi);
  const b = { s, ax: e.nx ? NPAX : 32, ay: e.nx ? NPAY : 62, k: e.big || 1, x: e.x, y: e.y - (e.fy || 0), f: e.f, how, dir, t: 0, r: 0, vx: 0, vy: 0, vr: 0, h: e.h, big: bulky(e), T: 90 };
  if (how === "thrown") { const m = (hard ? 1.35 : 1) * (b.big ? 0.7 : 1); b.vx = dir * (2.4 + R() * 1.8) * m; b.vy = -(2.8 + R() * 1.6) * m; b.vr = dir * (0.1 + R() * 0.1); b.T = 100; }
  else if (how === "ice" || how === "gold") {
    b.bits = []; b.T = 84; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) b.bits.push({ a: i / 4, b: j / 5, x: 0, y: 0, vx: dir * (0.6 + R() * 2.2) + (R() - 0.5) * 1.6, vy: -1 - R() * 3 - (4 - j) * 0.4, r: 0, vr: (R() - 0.5) * 0.3 });
    burst(e.x, e.y - e.h / 2, 14, how === "ice" ? "#d8f4ff" : "#ffd860", how === "ice" ? "ice" : "chip"); SFX.shatter();
  } else if (how === "cut") { b.vx = dir * 2; b.vy = -2.8; b.vr = dir * 0.09; b.T = 76; burst(e.x, e.y - e.h * 0.55, 16, "#a11"); }
  else if (how === "burn") { b.T = 54; flashLight(e.x, e.y - 20, 90, "fire", 26); }
  else if (how === "wisp") { b.T = 46; burst(e.x, e.y - e.h / 2, 14, "#c0a0ff", "wisp"); }
  bodies.push(b);
  const w = !e.nx && foeWeaponPic(e.t, e.vi);
  if (w) {   // what it carried flies out of its hand
    const m = how === "wisp" ? 0.6 : 1;
    bodies.push({ s: w, ax: 40, ay: 32, k: b.k, x: e.x + e.f * 20, y: e.y - 26, f: e.f, how: "thrown", dir, t: 0, r: 0, vx: dir * (1.2 + R() * 1.6) * m, vy: -3.4 - R() * 1.4, vr: dir * (0.18 + R() * 0.14), h: 14, big: 0, T: 80 });
  }
  while (bodies.length > 20) bodies.shift();
}
function stepBodies() {
  for (const b of bodies) {
    b.t++;
    if (b.bits) { for (const q of b.bits) { q.vy += 0.24; q.x += q.vx; q.y += q.vy; q.r += q.vr; const fl = G - b.y + b.h * (0.9 - q.b); if (q.y > fl && !pitAt(b.x + q.x)) { q.y = fl; q.vy *= -0.32; q.vx *= 0.6; q.vr *= 0.5; } } continue; }
    if (b.how === "thrown" || b.how === "cut") {
      const floor = b.how === "cut" ? G + b.h * 0.42 : G;   // the upper half lies lower than its feet would
      if (b.y < floor || b.vy < 0 || pitAt(b.x)) {
        b.vy += 0.3; b.x = Math.max(8, Math.min(LW - 8, b.x + b.vx)); b.y += b.vy; b.r += b.vr;
        if (b.y >= floor && !pitAt(b.x)) { b.y = floor; if (b.vy > 2.4 && !b.bn1) { b.bn1 = 1; b.vy *= -0.34; b.vx *= 0.55; burst(b.x, G - 3, 5, WC[ci].dust, "dust"); if (b.big) sh = Math.max(sh, 3); } else { b.vy = 0; b.vx = 0; b.rest = 1; } }
        if (b.y > G + 90) b.t = b.T;
      }
      if (b.rest) { const to = Math.round(b.r / Math.PI - 0.5 * b.dir) * Math.PI + b.dir * Math.PI / 2; b.r += (to - b.r) * 0.3; }
    } else if (b.how === "fold") { if (b.t === 34) { sh = Math.max(sh, 4); burst(b.x + b.dir * 14, G - 3, 9, WC[ci].dust, "dust"); SFX.land(); quake(b.x, 0.4); } }
    else if (b.how === "burn") { const y = b.y - b.h * (1 - b.t / b.T); if (b.t % 2 === 0) burst(b.x + (R() - 0.5) * 18, y, 1, "#ff8a2a", "ember"); if (b.t % 5 === 0) burst(b.x + (R() - 0.5) * 14, y, 1, "#3a3034", "ash"); }
    else if (b.how === "wisp" && b.t % 4 === 0) burst(b.x + (R() - 0.5) * 16, b.y - b.h * 0.6 - b.t * 0.5, 1, "#c0a0ff", "wisp");
    if (b.t === b.T - 24 && b.how !== "burn" && b.how !== "wisp") burst(b.x, Math.min(G, b.y) - 5, 7, "#4a3a3c", "ash");
  }
  if (bodies.some(b => b.t >= b.T)) bodies = bodies.filter(b => b.t < b.T);
}
function drawBodies() {
  for (const b of bodies) {
    if (Math.abs(b.x - cam - W / 2) > W / 2 + 60) continue;
    onLand(b.x, () => {
      const { s, ax, ay, k } = b, fade = Math.min(1, (b.T - b.t) / 24), u = b.t / b.T;
      X.save(); X.globalAlpha = fade;
      if (b.bits) {
        const src = b.how === "ice" ? sTint(s, "ti", "#c4ecffb0") : sTint(s, "tg", "#ffcf4ab0"), cw = s.w / 4, ch = s.h / 5;
        for (const q of b.bits) { X.save(); X.translate(b.x + (s.bx - ax + (q.a + 0.125) * s.w) * b.f * k + q.x, b.y + (s.by - ay + (q.b + 0.1) * s.h) * k + q.y); X.rotate(q.r); X.scale(b.f * k, k); if (s.w) X.drawImage(src, q.a * src.width, q.b * src.height, src.width / 4, src.height / 5, -cw / 2, -ch / 2, cw, ch); X.restore(); }
      } else if (b.how === "thrown") { const m = b.h * 0.45; X.translate(b.x, b.y - (b.rest ? 7 : m)); X.rotate(b.r); X.scale(b.f * k, k); blit(X, s, -ax, -ay + m / k); }
      else if (b.how === "cut") {
        X.save(); X.translate(b.x, b.y - b.h * 0.62); X.rotate(b.r); X.scale(b.f * k, k); blitPart(s, -ax, -ay + b.h * 0.62 / k, 0, 0, 1, 0.52); X.restore();
        const q = easeS(b.t / 26); X.translate(b.x0 ?? (b.x0 = b.x), G); X.rotate(-b.dir * q * 0.5); X.scale(b.f * k, k * (1 - q * 0.45)); blitPart(s, -ax, -ay, 0, 0.52, 1, 1);
      } else if (b.how === "fold") { const a = easeS(b.t / 14), c = Math.max(0, Math.min(1, (b.t - 16) / 18)); X.translate(b.x + b.f * c * 6, b.y); X.rotate(b.f * (0.12 * a + 1.36 * c * c)); X.scale(b.f * k, k * (1 - 0.2 * a + 0.1 * c)); blit(X, s, -ax, -ay); }
      else if (b.how === "burn") { X.globalAlpha = 1; const cut = u; X.translate(b.x + Math.sin(b.t * 1.7) * 0.7, b.y); X.scale(b.f * k, k); blitPart(s, -ax, -ay, 0, cut, 1, 1, sTint(s, "tb", `rgba(18,8,6,${0.82})`)); if (s.w) { X.globalCompositeOperation = "lighter"; X.fillStyle = "#ff9a3a"; X.globalAlpha = 0.8; X.fillRect(-ax + s.bx + s.w * 0.2, -ay + s.by + cut * s.h, s.w * 0.6, 1.2); } }
      else { X.globalAlpha = (1 - u) * 0.85; X.translate(b.x, b.y - b.t * 0.5); X.scale(b.f * k * (1 - u * 0.55), k * (1 + u * 0.7)); blit(X, s, -ax, -ay); }
      X.restore();
    });
  }
}
