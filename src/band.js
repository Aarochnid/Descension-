// ===== The musicians =====
// Plays what the workshop makes (src/synth.js): the score (src/score.js), the air of each circle, the blows, the steps and the voices.
// The recordings are made in the background while the game runs, the most urgent ones first. Whatever is not ready yet is left out, or falls back
// on the plain sounds of src/audio.js, so nothing ever waits for it.

// ---------- who is made of what, and what he walks on ----------
const SKIN = { imp: "hide", brute: "flesh", wraith: "ghost", succubus: "flesh", hound: "hide", fatdemon: "flesh", golden: "gold", wrath: "hide", gorgon: "hide", centaur: "hide", minotaur: "hide", illusionist: "ghost", fallen: "plate", lesser: "hide" };
const GUARD_SKIN = ["flesh", "ghost", "flesh", "stone", "hide", "bone", "hide", "gold", "flesh", "flesh", "hide", "hide", "hide", "bone", "plate", "hide", "ice", "plate"];
function matter(e) {
  if (!e || typeof e !== "object") return "flesh";
  if (e.boss) return e.luc && e.ph === 2 ? "ice" : GUARD_SKIN[e.bi] || "flesh";
  if (e.t === "imp" && e.vi === 1 || e.t === "brute" && (e.vi === 1 || e.vi === 3)) return "plate";   // the ones in armour
  return e.t === "wraith" && e.vi === 1 ? "ice" : SKIN[e.t] || "flesh";
}
const FLOOR = ["grass", "dust", "mud", "tile", "marsh", "slab", "ash", "rock", "ice"], LEDGE_FLOOR = ["slab", "rock", "rock", "tile", "rock", "slab", "rock", "rock", "ice"];
const ARENA_FLOOR = ["slab", "slab", "tile", "slab", "mud", "marsh", "tile", "tile", "plank", "slab", "slab", "slab", "rock", "ash", "slab", "plank", "slab", "ice"];
function floorNow() {   // what is under Dante's feet
  if (scene) return ["plank", "dust", "mud", "tile", "marsh", "plank", "ash", "rock", "ice"][lastWay];
  if (arn && arn.q) { const T = arn.q.turn || {}; if (arn.e > 0.5 && T.flood) return "marsh"; if (arn.e > 0.5 && T.freeze) return "ice"; return ARENA_FLOOR[arn.bi] || FLOOR[ci]; }
  return (p.onL ? LEDGE_FLOOR : FLOOR)[ci];
}

// ---------- the guardians' throats ----------
// f0: pitch; size: small numbers are giants; rough, breath, slow, wide (how far the voice rises and falls), ring (metal in it), notes (chanted, not spoken),
// n: the voices beside the first, as [pitch, seconds late, loudness]. cry: when he rages; hit: when he strikes.
const THROATS = [
  { f0: 116, size: 0.97, rough: 0.12, breath: 0.12, slow: 1.3, wide: 0.12, vib: 0.012, notes: [0, 3, 5, 3, 2, 0, -2, 0], cry: "aeide thea", hit: "hah" },                    // Homer sings his lines on the notes of the lyre
  { f0: 106, size: 1, rough: 0.04, breath: 0.2, slow: 1.18, wide: 0.16, n: [[1, 0.14, 0.2]], cry: "onward", hit: "hm" },                                                   // Virgil: calm, with the echo of a shade
  { f0: 208, size: 1.15, rough: 0.05, breath: 0.6, slow: 1.25, wide: 0.34, n: [[1.004, 0.1, 0.35], [1.5, 0.21, 0.12]], cry: "ahahah", hit: "hsa" },                        // Cleopatra whispers across the wind
  { f0: 63, size: 0.8, rough: 0.2, breath: 0.05, slow: 1.45, wide: 0.08, ring: 0.12, n: [[1.5, 0, 0.4], [0.5, 0.02, 0.5]], cry: "guilty", hit: "hrm" },                    // Minos: a bench of judges in one throat of marble
  { f0: 76, size: 0.72, rough: 0.8, breath: 0.2, slow: 0.95, wide: 0.34, n: [[1.19, 0.07, 0.7], [0.8, 0.13, 0.8]], cry: "rrau rau rau", hit: "rrau" },                     // Cerberus: three throats, never together
  { f0: 56, size: 0.62, rough: 0.95, breath: 0.35, slow: 1.15, wide: 0.34, n: [[1.26, 0.1, 0.7], [0.75, 0.17, 0.9]], cry: "graaou raur grau", hit: "grau" },               // and fed, and rotting
  { f0: 168, size: 0.9, rough: 0.5, breath: 0.05, slow: 0.8, wide: 0.5, vib: 0.03, cry: "aleppe aleppe", hit: "kek" },                                                     // Plutus clucks
  { f0: 96, size: 0.92, rough: 0.1, breath: 0.03, slow: 1.25, wide: 0.12, ring: 0.5, n: [[2.005, 0, 0.2]], cry: "mine mine", hit: "hah" },                                 // Midas: a voice already turning to metal
  { f0: 90, size: 0.84, rough: 0.55, breath: 0.15, slow: 1, wide: 0.28, lazy: 0.45, cry: "raagh", hit: "hah" },                                                            // the Unknown Inhabitant, with his mouth full of the marsh
  { f0: 114, size: 0.92, rough: 0.72, breath: 0.12, slow: 0.84, wide: 0.55, cry: "dante", hit: "hrah" },                                                                   // Filippo Argenti shouts
  { f0: 242, size: 1.12, rough: 0.45, breath: 0.2, slow: 1, wide: 0.55, n: [[1.012, 0.05, 0.5]], cry: "eiyah", hit: "hya" },                                               // Megaera
  { f0: 222, size: 1.14, rough: 0.35, breath: 0.2, slow: 1, wide: 0.45, n: [[1.335, 0.16, 0.8]], cry: "eiyah iyah", hit: "hya" },                                          // Alecto and Tisiphone: one voice runs after the other
  { f0: 58, size: 0.66, rough: 0.85, breath: 0.25, slow: 1.3, wide: 0.38, cry: "mouaargh", hit: "hruh" },                                                                  // the Minotaur bellows
  { f0: 90, size: 0.82, rough: 0.3, breath: 0.35, slow: 1.05, wide: 0.16, ring: 0.16, cry: "hold", hit: "ha" },                                                            // Nessus: dry, out of a hollow chest
  { f0: 126, size: 1.02, rough: 0.05, breath: 0.3, slow: 1.12, wide: 0.32, n: [[0.5, 0.03, 0.5], [1.5, 0.11, 0.2]], cry: "hassaah", hit: "hss" },                          // Geryon: an honest voice, and the snake below it
  { f0: 142, size: 0.94, rough: 0.5, breath: 0.08, slow: 0.78, wide: 0.65, vib: 0.02, cry: "malebranche", hit: "heh" },                                                    // Malacoda mocks
  { f0: 45, size: 0.56, rough: 0.4, breath: 0.2, slow: 1.7, wide: 0.16, n: [[0.5, 0.04, 0.6]], cry: "ouurgh", hit: "houh" },                                               // Antaeus: a mountain speaks
  { f0: 98, size: 0.95, rough: 0.03, breath: 0.15, slow: 1.35, wide: 0.06, notes: [0, 0, -1, 0, 3, 2, 0, -1], n: [[0.5, 0, 0.7], [1.5, 0.05, 0.35], [2.003, 0.08, 0.25]], cry: "kneel", hit: "hm" },   // Lucifer: a choir that used to sing elsewhere
];
// Voices without a name: [throat, what it says]
const CRIES = {
  sigh:  [{ f0: 168, size: 1, breath: 1, slow: 3.2, wide: 0.4 }, "ha"],
  sigh2: [{ f0: 118, size: 0.95, breath: 0.95, slow: 3.6, wide: 0.35 }, "oh"],
  moan:  [{ f0: 232, size: 1.1, breath: 0.75, slow: 4.2, wide: 0.5, vib: 0.01 }, "oau"],
  bark:  [{ f0: 74, size: 0.72, rough: 0.8, breath: 0.2, slow: 1.1, wide: 0.4, n: [[1.19, 0.12, 0.6]] }, "rau rau"],
  shout: [{ f0: 136, size: 0.96, rough: 0.75, breath: 0.15, slow: 1.5, wide: 0.6 }, "argh"],
  wail:  [{ f0: 196, size: 1.04, rough: 0.2, breath: 0.35, slow: 3.8, wide: 0.6, vib: 0.012 }, "aiou"],
  laugh: [{ f0: 150, size: 0.94, rough: 0.5, breath: 0.12, slow: 0.95, wide: 0.7 }, "heh heh heh ha ha"],
  roar0: [{ f0: 82, size: 0.76, rough: 0.9, breath: 0.3, slow: 1.7, wide: 0.4 }, "graur"],
  roar1: [{ f0: 98, size: 0.82, rough: 0.85, breath: 0.25, slow: 1.5, wide: 0.5 }, "raagh"],
  roar2: [{ f0: 70, size: 0.7, rough: 0.95, breath: 0.3, slow: 1.6, wide: 0.35 }, "hrour"],
};
function voiceOrder(k) {   // "v|3|0": guardian 3, his first line (1: his last, 2: his rage, 3: a blow); "y|sigh": one of the nameless
  const [t, a, b] = k.split("|"); if (t === "y") return ["y", ...CRIES[a]];
  const q = THROATS[a]; if (b < 2 || b > 3) return ["v", q, BQ[a][b > 3 ? 2 : b]];   // 4: a second farewell
  return ["v", { ...q, notes: null, rough: Math.min(1, (q.rough || 0) + (b < 3 ? 0.25 : 0.1)), wide: (q.wide || 0.1) * 1.3 + 0.12, slow: (q.slow || 1) * (b < 3 ? 2 : 1.15) }, b < 3 ? q.cry : q.hit];
}

// ---------- the air ----------
const AIRS = [   // what blows, falls, boils and whispers in each circle, and how loudly
  { hush: 0.5, wind: 0.26 }, { wind: 0.9, howl: 0.3 }, { rain: 0.5, boil: 0.34 }, { roll: 0.9, crowd: 0.2 }, { boil: 0.6, crowd: 0.26 },
  { fire: 0.62, hush: 0.22 }, { fire: 0.42, boil: 0.5 }, { boil: 0.5, crowd: 0.24 }, { howl: 0.75, wind: 0.3 },
];
const AIR_ELSE = { title: { wind: 0.42, fire: 0.2 }, gut: { boil: 0.75, roll: 0.35 } };   // the title, and the inside of Cerberus, where there is no sky
const FAR = [   // and now and then, a long way off: [recordings, loudness, speed from, to, seconds between at least, at most]
  [["y|sigh", "y|sigh2"], 0.4, 0.86, 1.12, 6, 14], [["y|moan", "y|wail"], 0.32, 0.8, 1.15, 8, 17], [["y|bark"], 0.4, 0.8, 0.95, 12, 26], [["i|chain|60", "i|coins|60"], 0.16, 0.5, 0.85, 5, 13],
  [["y|shout", "y|wail"], 0.24, 0.8, 1.1, 8, 18], [["h|stone|1", "y|sigh2"], 0.36, 0.3, 0.42, 9, 20], [["y|wail", "y|shout"], 0.24, 0.8, 1.05, 9, 19], [["y|laugh"], 0.26, 0.85, 1.2, 10, 22], [["h|ice|0", "h|ice|1", "h|ice|2"], 0.85, 0.13, 0.26, 4, 11],
];
const FAR_ELSE = { title: [["y|wail", "y|moan"], 0.15, 0.72, 0.95, 13, 28] };
const ROOMS = [0.42, 0.4, 0.5, 0.72, 0.5, 0.85, 0.48, 0.74, 0.66];   // how much of an echo each circle gives back

const BAND = (() => {
  // ---------- the store ----------
  const bank = new Map(), line = [], making = new Map(), ROOM = 64e6;   // ready: name -> { b, n, t }; waiting: [name, urgency]; ROOM: bytes
  let hand = null, slice = null, weight = 0, clock = 0;
  const orderOf = k => k[0] === "v" || k[0] === "y" ? voiceOrder(k) : k;
  function hire() {   // a helper in the background; without one the work is done here, in slices of a few thousandths of a second
    hand = 0; if (typeof Worker !== "function") return;
    try {
      const w = new Worker("data:text/javascript," + encodeURIComponent(`const S=(${SYNTH})();onmessage=e=>{const[k,o]=e.data,q=S.run(S.make(o));postMessage([k,q.d,q.sr],[q.d.buffer])}`));
      w.onmessage = e => store(...e.data);
      w.onerror = () => { hand = 0; w.terminate(); for (const k of making.keys()) line.unshift([k, 0]); making.clear(); };
      hand = w;
    } catch (e) { hand = 0; }
  }
  function store(k, d, sr) {
    making.delete(k); const c = SFX.desk(1); if (!c) return; let b;
    try { b = c.ctx.createBuffer(1, d.length, sr); } catch (e) {   // an old browser that takes no low sample rates
      const m = Math.ceil(24000 / sr), u = new Float32Array(d.length * m); for (let i = 0; i < u.length; i++) { const a = i / m | 0, f = i / m - a; u[i] = d[a] + ((d[a + 1] || 0) - d[a]) * f; }
      d = u; b = c.ctx.createBuffer(1, d.length, sr * m);
    }
    b.getChannelData(0).set(d); bank.set(k, { b, n: d.length * 4, t: clock }); weight += d.length * 4;
    if (weight > ROOM) for (const [o, q] of [...bank].sort((x, y) => x[1].t - y[1].t)) { if (weight < ROOM * 0.8 || q.t > clock - 1800) break; bank.delete(o); weight -= q.n; }   // what has not been heard for longest goes first
  }
  function want(k, u = 1) {   // the recording, or nothing yet: then it is made. u: how urgent, 0 is now
    const q = bank.get(k); if (q) { q.t = clock; return q; }
    if (making.has(k)) return null;
    const i = line.findIndex(o => o[0] === k); if (i >= 0) { if (line[i][1] <= u) return null; line.splice(i, 1); }
    let j = line.length; while (j > 0 && line[j - 1][1] > u) j--; line.splice(j, 0, [k, u]); return null;
  }
  function serve() {
    if (hand === null) hire();
    if (hand) { while (making.size < 2 && line.length) { const [k] = line.shift(); making.set(k, 1); hand.postMessage([k, orderOf(k)]); } return; }
    for (const end = performance.now() + 3; performance.now() < end;) {
      if (!slice) { if (!line.length) return; const [k] = line.shift(); making.set(k, 1); slice = [k, SYN.make(orderOf(k))]; }
      const q = slice[1].next(); if (q.done) { const k = slice[0]; slice = null; store(k, q.value.d, q.value.sr); }
    }
  }

  // ---------- one recording, once ----------
  const R1 = Math.random, near = (v, x) => v * (1 - x + 2 * x * R1());   // R1: the sound never touches the dice of the game
  const placeOf = x => x == null ? 0 : Math.max(-0.7, Math.min(0.7, (x - cam - W / 2) / W * 1.3));
  function play(k, { g = 1, rate = 1, pan = 0, at = 0, to, far = 0, u = 0 } = {}) {
    const D = SFX.desk(); if (!D) return null; const q = want(k, u); if (!q) return null;
    const c = D.ctx, s = c.createBufferSource(), v = c.createGain(); let end = v; s.buffer = q.b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v);
    if (pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = pan; v.connect(end); }
    end.connect(to || D.sfx); if (far) { const w = c.createGain(); w.gain.value = far; end.connect(w); w.connect(D.rev); }
    s.start(c.currentTime + at); return { s, v, T: q.b.duration / rate };
  }
  let lastV = 0; const some = n => { let v = R1() * n | 0; if (v === lastV) v = (v + 1) % n; return lastV = v; };   // never the same one twice in a row
  const blow = (e, heavy, crit) => play(`h|${matter(e)}|${some(3)}`, { g: near(heavy || crit ? 1.05 : 0.8, 0.08), rate: near(heavy ? 0.86 : 1, 0.05), pan: placeOf(e && e.x) });
  const step = (heavy, soft) => play(`s|${floorNow()}|${some(4)}`, { g: near(heavy ? 1.1 : 0.42, 0.14) * (soft || 1), rate: near(heavy ? 0.78 : 1, 0.06) });
  const slam = () => play(`h|stone|${some(3)}`, { g: 0.8, rate: near(0.52, 0.06), far: 0.3 });

  // ---------- voices ----------
  let vox = null, later = null, gruntAt = 0, cryAt = 0;
  function hush(D) { if (vox && vox.end > D.ctx.currentTime) vox.v.gain.setTargetAtTime(0, D.ctx.currentTime, 0.04); vox = null; }
  function speak(bi, w, o = {}) {
    const D = SFX.desk(); if (!D || !THROATS[bi]) return; const k = `v|${bi}|${w}`, now = D.ctx.currentTime;
    if (later && later.w < 2 && w > 1) return;
    if (!want(k, 0)) { if (w < 3) later = { bi, w, till: now + 2.5 }; return; }
    if (vox && vox.end > now && vox.w < w && vox.w < 2) return;   // nobody interrupts his own line
    hush(D); const q = play(k, { g: [1.15, 1.15, 1.1, 0.62, 1.15][w], rate: w > 1 ? near(1, 0.07) : 1, to: D.vox, far: 0.35 }); if (q) vox = { ...q, w, end: now + q.T };
  }
  const chief = () => en.find(e => e.boss && !e.dead && !(e.eph < 3 && (e.plu || e.ant || e.luc)));
  const speaking = now => later && later.w < 2 || vox && vox.w < 2 && vox.end > now;
  function cry() { const D = SFX.desk(), b = D && chief(); if (!b) return 0; const now = D.ctx.currentTime; if (speaking(now)) return 1; if (now < cryAt) return 0; cryAt = now + 5; speak(b.bi, 2); return 1; }
  function grunt() { const D = SFX.desk(), b = D && chief(); if (!b || D.ctx.currentTime < gruntAt || R1() < 0.45) return; gruntAt = D.ctx.currentTime + 1.5; speak(b.bi, 3); }
  const growl = () => play(`y|roar${some(3)}`, { g: 0.5, rate: near(1.05, 0.12), far: 0.25, u: 1 });

  // ---------- the score ----------
  const AHEAD = 0.35; let cur = null, hot = 0, awake = 0; const old = [];
  const songOf = id => id === "title" ? TITLE_SONG : id === "stars" ? STARS_SONG : (id[0] === "c" ? CIRCLE_SONGS : GUARDIAN_SONGS)[+id.slice(1)];
  const needs = (s, bars, lay) => { const L = new Set(); for (let b = 0; b < bars; b++) for (const n of barNotes(s, b)) if (s.p[n[5]][1] <= lay) L.add(`i|${n[0]}|${SYN.insRoot(n[0], n[1])}`); return [...L]; };
  function begin(D, id) {
    const c = D.ctx, s = songOf(id), bus = c.createGain(); bus.gain.value = 0; bus.connect(D.mus);
    const lay = [0, 1, 2, 3].map(() => { const g = c.createGain(); g.gain.value = 0; g.connect(bus); return g; });
    const seat = s.p.map(q => { if (!c.createStereoPanner) return lay[q[1]]; const n = c.createStereoPanner(); n.pan.value = q[6] * 0.8; n.connect(lay[q[1]]); return n; });
    const first = needs(s, 2, id[0] === "g" ? 2 : 1); for (const k of first) want(k, 1); for (const k of songNeeds(s)) want(k, 3);
    if (id[0] === "g") for (const k of closing(s)) want(k, 3);
    cur = { id, s, bus, lay, seat, lvl: [0, 0, 0, 0], first, bar: 0, at: 0, notes: null, k: 0, st: 0, rage: 0 };
  }
  function leave(D, T) { if (!cur) return; const now = D.ctx.currentTime; cur.bus.gain.cancelScheduledValues(now); cur.bus.gain.setTargetAtTime(0, now, T); old.push([cur.bus, now + T * 6 + 0.5]); old.sort((a, b) => a[1] - b[1]); cur = null; }
  function strike(D, q, ins, midi, t, long, vol, out) {   // one note
    const I = SYN.INS[ins], root = SYN.insRoot(ins, midi), r = want(`i|${ins}|${root}`, 2); if (!r) return;
    const c = D.ctx, s = c.createBufferSource(), g = c.createGain(), rate = I.drum ? near(1, 0.012) : Math.pow(2, (midi + q.rage - root) / 12), att = I.att || 0.002, rel = I.rel || 0.05;
    s.buffer = r.b; s.playbackRate.value = rate; if (!I.drum) t += R1() * 0.012;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(near(vol, 0.07), t + att);
    s.connect(g); g.connect(out); s.start(t);
    if (!I.drum && (I.att || I.len <= 1.6)) { const e = t + Math.max(att, Math.min(long, r.b.duration / rate - rel - 0.05)); g.gain.setTargetAtTime(0, e, rel * 0.35); s.stop(e + rel * 2.2); }   // the bow leaves the string (only after start: a browser insists on that)
  }
  function score(D, m) {
    const now = D.ctx.currentTime, id = m.song;
    if ((cur ? cur.id : null) !== id) { if (cur) { if (m.fell && cur.at) close(D, cur); leave(D, m.fell ? 0.1 : cur.id[0] === id?.[0] ? 0.25 : 0.5); } if (id) begin(D, id); }
    while (old.length && old[0][1] < now) old.shift()[0].disconnect();
    if (!cur) return; const q = cur;
    if (!q.at) { if (q.first.some(k => !bank.has(k))) return; q.at = now + 0.12; q.bus.gain.setValueAtTime(0, now); q.bus.gain.linearRampToValueAtTime(q.s.lv || 1, now + (id[0] === "g" ? 0.1 : 1.4)); }
    // the layers: the fight comes in when somebody wakes, and stays a little after the last one has fallen
    if (m.heat > 0) awake = now + 2.4; hot = now < awake ? Math.max(m.heat, 0.35) : 0;
    const want4 = m.dead ? [0.7, 0, 0, 0] : m.boss ? [1, 1, 1, m.rage ? 1 : 0] : m.calm ? [0.8, 0, 0, 0] : [hot ? 0.9 : 1, hot ? 0.82 : 1, hot && (q.s.hf || 1.6) * (0.5 + 0.5 * hot), 0];
    want4.forEach((v, i) => { if (Math.abs(v - q.lvl[i]) > 0.02 || !v && q.lvl[i]) { q.lay[i].gain.setTargetAtTime(v, now, v > q.lvl[i] ? 0.18 : 0.7); q.lvl[i] = v; } });
    for (let guard = 0; guard < 400; guard++) {
      if (!q.notes) { q.rage = m.rage && !m.dead ? 1 : 0; q.st = stepTime(q.s, q.rage); q.notes = barNotes(q.s, q.bar).sort((a, b) => a[2] - b[2]); q.k = 0; }
      const n = q.notes[q.k], t = q.at + (n ? n[2] : q.s.bar) * q.st;
      if (t < now - 0.08) { q.at += now - t + 0.03; continue; }   // the game stood still for a moment: the music waits for it, instead of rushing after
      if (t > now + AHEAD) return;
      if (!n) { q.at = t; q.bar++; q.notes = null; continue; }
      q.k++; if (q.lvl[q.s.p[n[5]][1]] > 0) strike(D, q, n[0], n[1], Math.max(t, now + 0.004), n[3] * q.st, n[4], q.seat[n[5]]);
    }
  }
  // A guardian has fallen: three chords in his own key, the last one in the light, and then nothing but the air.
  const LAST = s => { const pad = (s.p.find(q => (q[2] === "~" || q[2] === "5") && typeof q[0] === "string") || ["str"])[0], d = i => midiOf(s, i), k = s.k; return [
    [0, 0.6, [[pad, d(3), 0.36], [pad, d(5), 0.3], [pad, d(7), 0.3], ["cello", d(3) - 12, 0.5], ["timp", d(3) - 12, 0.5]]], [0.62, 0.66, [[pad, d(4), 0.36], [pad, k + 11, 0.3], [pad, d(8), 0.3], ["cello", d(4) - 12, 0.5], ["timp", d(4) - 12, 0.55]]],
    [1.34, 4.4, [[pad, k, 0.4], [pad, k + 4, 0.3], [pad, k + 7, 0.32], [pad, k + 12, 0.26], ["cello", k - 12, 0.55], ["timp", k - 12, 0.7], ["ah", k + 12, 0.3], ["ah", k + 16, 0.22], ["bell", k + 12, 0.3], ["gong", k - 12, 0.34], ["boom", 60, 0.7]]]]; };
  const closing = s => [...new Set(LAST(s).flatMap(([, , L]) => L.map(([i, m]) => `i|${i}|${SYN.insRoot(i, m)}`)))];
  function close(D, q) {
    const c = D.ctx, now = c.currentTime + 0.1, bus = c.createGain(); bus.gain.value = q.s.lv || 1; bus.connect(D.mus); old.push([bus, now + 9]); old.sort((a, b) => a[1] - b[1]);
    for (const [at, long, L] of LAST(q.s)) for (const [ins, m, v] of L) strike(D, { rage: 0 }, ins, m, now + at, long, v, bus);
  }

  // ---------- the air ----------
  const loops = new Map(); let farAt = 0, farCi = -1;
  function air(D, m) {
    const now = D.ctx.currentTime, L = AIRS[m.air] || AIR_ELSE[m.air] || {}, blow1 = Math.abs(gust);
    for (const k in L) if (!loops.has(k)) {
      const q = want("a|" + k, 2); if (!q) continue; const c = D.ctx, s = c.createBufferSource(), g = c.createGain(), n = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      s.buffer = q.b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(n); n.connect(D.air); s.start(now, R1() * q.b.duration); loops.set(k, { s, g, n, v: 0, off: 0 });
    }
    if (clock % 5) return;
    for (const [k, q] of loops) {
      const windy = k === "wind" || k === "howl", v = (L[k] || 0) * (windy ? 0.4 + 0.9 * blow1 : 1); if (L[k]) want("a|" + k);
      if (Math.abs(v - q.v) > 0.01 || !v && q.v) { q.g.gain.setTargetAtTime(v, now, windy ? 0.3 : 0.9); q.v = v; }
      if (windy) { q.s.playbackRate.setTargetAtTime(0.92 + 0.3 * blow1, now, 0.4); if (q.n.pan) q.n.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, -gust * 0.6)), now, 0.4); }   // it comes from where it blows
      if (v) q.off = 0; else if (!q.off) q.off = now + 5; else if (now > q.off) { q.s.stop(); q.n.disconnect(); loops.delete(k); }
    }
    // far away, now and then
    const F = FAR[m.air] || FAR_ELSE[m.air]; if (!F || m.pause) return; if (farCi !== m.air) { farCi = m.air; farAt = now + 3 + R1() * 4; for (const k of F[0]) want(k, 3); }
    if (now < farAt) return; const k = F[0][R1() * F[0].length | 0]; farAt = now + F[4] + R1() * (F[5] - F[4]);
    play(k, { g: near(F[1], 0.25), rate: F[2] + R1() * (F[3] - F[2]), pan: R1() * 1.6 - 0.8, to: D.air, far: 0.7, u: 3 });
  }

  // ---------- once for every picture ----------
  let wasRoom = -1, wasDuck = -1, wasMuf = -1, wasAsk = "";
  function tick(m) {
    clock++; const D = SFX.desk(); if (!D) return; serve(); const now = D.ctx.currentTime;
    if (later) { if (now > later.till) later = null; else if (bank.has(`v|${later.bi}|${later.w}`)) { const q = later; later = null; speak(q.bi, q.w); } }
    score(D, m); air(D, m);
    const talk = vox && vox.end > now && vox.w < 2, duck = (m.pause ? 0.45 : 1) * (talk ? 0.62 : 1), muf = m.pause ? 900 : m.dead ? 520 : 18000;
    if (duck !== wasDuck) D.duck.gain.setTargetAtTime(wasDuck = duck, now, 0.15); if (muf !== wasMuf) D.muf.frequency.setTargetAtTime(wasMuf = muf, now, 0.12);
    if (m.room !== wasRoom) D.wet.gain.setTargetAtTime(ROOMS[wasRoom = m.room] || 0.5, now, 0.5);
    // what this trial will need: the ground, everybody's hide, and the guardian's voice, also that of the next trial's
    const ask = m.ask; if (ask !== wasAsk) { wasAsk = ask; for (const k of m.need()) want(k, 2); }
  }
  return { tick, blow, step, slam, speak, cry, grunt, growl, play, want, state: () => ({ cur, bank, line, making, loops, old, vox, weight, hand, clock }) };
})();

// What the music is about right now.
function moodNow() {
  const road = !!scene, B = en.filter(e => e.boss && !e.dead), b = B.find(e => e.bi != null);
  const m = { song: "c" + ci, heat: 0, boss: 0, rage: 0, calm: 0, fell: 0, dead: st === "dead" ? 1 : 0, pause: paused && st !== "title" ? 1 : 0, room: ci, air: road || wWeather == null ? ci : wWeather < 0 ? "gut" : wWeather, ask: st + lv + (b ? b.bi : ""), need: trialNeeds };
  if (st === "title") { m.song = "title"; m.air = "title"; m.pause = 0; return m; }
  if (road) { const c = scene.ci ?? lastWay; m.song = scene.song || "c" + c; m.air = m.room = c; return m; }
  if (st === "win") { m.song = "stars"; m.air = null; return m; }
  if (!boss) { let n = 0; for (const e of en) if (e.hot && !e.dead && !e.fell) n++; m.heat = Math.min(1, n / 4); return m; }
  if (b) { m.song = "g" + (b.songBi ?? b.bi); m.calm = b.eph < 3 && (b.plu || b.ant || b.luc) ? 1 : 0; m.boss = !m.calm; m.rage = B.some(e => e.rg || e.agg || e.hp < e.mh * 0.4) ? 1 : 0; }
  else if (!cerPend) { m.song = null; m.fell = 1; }   // he has fallen
  return m;
}
function trialNeeds() {
  const L = new Set(["y|roar0", "y|roar1", "y|roar2"]); if (st === "title") return new Set(["t|0", "t|1", "i|gong|36", "s|slab|0", "s|slab|1", "s|slab|2", "h|plate|0", "h|plate|1", "i|chain|60"]);
  for (let v = 0; v < 4; v++) { L.add(`s|${floorNow()}|${v}`); if (!boss && ledges.length) L.add(`s|${LEDGE_FLOOR[ci]}|${v}`); }
  for (const e of en) for (let v = 0; v < 3; v++) L.add(`h|${matter(e)}|${v}`);
  for (let v = 0; v < 3; v++) L.add(`h|stone|${v}`);
  for (const k of ["i|bell|48", "i|gong|36", "h|plate|0"]) L.add(k);   // for his own death
  const say = bi => { for (const w of [0, 3, 2, 1]) L.add(`v|${bi}|${w}`); };
  if (cerPend) say(5); for (const e of en) if (e.boss && e.bi != null) say(e.bi);
  if (!boss && n % 5 === 4 && mode === "descent") L.add(`v|${ci * 2 + (n > 5 ? 1 : 0)}|0`);   // the one who waits behind the next gate
  return L;
}
