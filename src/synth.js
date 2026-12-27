// ===== The workshop of sounds =====
// The game brings no sound files. Every note of the score, every blow, step, wind and voice is a short recording that is worked out here, from
// nothing but arithmetic. SYNTH stands alone (it uses no other part of the game), so that its source can also run in a background worker;
// where there is no worker, the makers work in small slices between two pictures: they are generators that stop again and again.
const SYNTH = function () {
  const SR = 24000, TAU = Math.PI * 2, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = seed => { let a = (seed * 7919 + 13) | 0 || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return a / 2147483648; }; };   // -1 to 1, the same every time
  const pk = (f, at, w, g) => { const d = (f - at) / w; return g * Math.exp(-d * d); };   // a hump in the spectrum: what makes a violin a violin, and an "ah" an "ah"
  function biq(type, f, q, S) {
    const w = TAU * Math.min(f, S * 0.45) / S, s = Math.sin(w), c = Math.cos(w), a = s / (2 * q), n = 1 / (1 + a), a1 = -2 * c * n, a2 = (1 - a) * n;
    let b0, b1, b2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    if (type === "lp") { b1 = (1 - c) * n; b0 = b2 = b1 / 2; } else if (type === "hp") { b1 = -(1 + c) * n; b0 = b2 = -b1 / 2; } else { b0 = a * n; b1 = 0; b2 = -b0; }
    return x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  }
  const TN = 2048;
  function period(f0, amp, S) {   // one period of a tone, from the loudness of each overtone
    const t = new Float32Array(TN + 1);
    for (let n = 1; n < 90 && n * f0 < S * 0.44; n++) {
      const a = amp(n, n * f0); if (a < 0.0004) continue;
      const w = TAU * n / TN, sw = Math.sin(w), cw = Math.cos(w); let s = Math.sin(n * n * 0.37), c = Math.cos(n * n * 0.37);
      for (let i = 0; i < TN; i++) { t[i] += a * s; const q = s * cw + c * sw; c = c * cw - s * sw; s = q; }
    }
    t[TN] = t[0]; return t;
  }

  // ---------- makers of notes ----------
  // Bowed, blown and sung: several players, never quite together.
  function* sustain(out, f0, o, S) {
    const r = rnd(Math.round(f0) + (o.seed || 1)), T = period(f0, o.amp, S), T2 = o.amp2 ? period(f0, o.amp2, S) : null, V = [], B = 32, k = TN / S;
    for (let v = 0; v < (o.n || 1); v++) V.push({ p: (r() + 1) * TN / 2, d: r() * (o.det || 0), w: (o.vr || 5.2) * (1 + r() * 0.08), h: r() * 3, a: r() * 3 });
    const air = o.air ? biq("bp", o.airHz || f0 * 2, 1.2, S) : null, g0 = 1 / Math.sqrt(V.length);
    for (let i = 0; i < out.length; i += B) {
      const t = i / S, e = Math.min(out.length, i + B), vd = (o.vib || 0) * Math.min(1, Math.max(0, (t - (o.vdel || 0)) / 0.5)), m2 = T2 ? o.open(t) : 0;
      for (const q of V) {
        const inc = f0 * Math.pow(2, (q.d + vd * Math.sin(TAU * q.w * t + q.h) + 2.5 * Math.sin(t * 1.7 + q.a)) / 1200) * k, g = g0 * (1 + (o.flut || 0.05) * Math.sin(TAU * q.w * t + q.h + 1)); let p = q.p;
        for (let j = i; j < e; j++) { const a = p | 0, f = p - a; let s = T[a] + (T[a + 1] - T[a]) * f; if (m2) s += (T2[a] + (T2[a + 1] - T2[a]) * f - s) * m2; out[j] += s * g; p += inc; if (p >= TN) p -= TN; }
        q.p = p;
      }
      if (air) for (let j = i; j < e; j++) out[j] += air(r()) * o.air;
      if (!(i & 4095)) yield;
    }
  }
  // A plucked string: a burst of noise that runs round and round and grows softer (Karplus and Strong).
  function* pluck(out, f0, o, S) {
    const r = rnd(Math.round(f0) + 5);
    for (const [m, vol] of o.str || [[1, 1]]) {
      const f = f0 * m, P = S / f, d = Math.min(0.5, (o.damp || 0.5) * Math.min(1, 330 / f + 0.25)), L = Math.max(2, Math.floor(P - d - 0.1)), D = P - d - L, C = (1 - D) / (1 + D), g = Math.pow(10, -3 / (f * o.t60));
      const b = new Float32Array(L), src = new Float32Array(L), at = Math.max(1, Math.round(L * o.pos)); let y = 0, mean = 0;
      for (let i = 0; i < L; i++) { y += (r() - y) * o.br; src[i] = y; }
      for (let i = 0; i < L; i++) { b[i] = src[i] - 0.9 * src[(i - at + L) % L]; mean += b[i] / L; }
      for (let i = 0; i < L; i++) b[i] -= mean;
      let i = 0, last = 0, x1 = 0, y1 = 0;
      for (let s = 0; s < out.length; s++) {
        const v = b[i]; out[s] += v * vol; const lp = g * ((1 - d) * v + d * last); last = v;
        const ap = C * lp + x1 - C * y1; x1 = lp; y1 = ap; b[i] = ap; if (++i === L) i = 0;
        if (!(s & 8191)) yield;
      }
    }
    if (o.knock) { const q = biq("bp", 420, 1.2, S); for (let s = 0; s < 0.06 * S; s++) out[s] += q(r()) * Math.exp(-s / (S * 0.009)) * o.knock; }
  }
  // Struck metal, glass, wood and bone: a handful of tones that fade at their own pace. list: [ratio, loudness, seconds to silence, seconds late]
  function* modes(out, f0, o, S) {
    const r = rnd(Math.round(f0) + 9);
    for (const [m, a, t60, late] of o.list) {
      const f = f0 * m; if (f > S * 0.45) continue;
      const w = TAU * f / S, d = Math.pow(10, -3 / (t60 * S)), k = 2 * d * Math.cos(w), d2 = d * d, at = ((late || 0) * S) | 0; let y1 = 0, y0 = a * Math.sin(w);
      const n = Math.min(out.length - at, (t60 * 1.2 * S) | 0), up = (o.up || 0) * S;
      for (let s = 0; s < n; s++) { const y = y0; out[at + s] += up && s < up ? y * s / up : y; y0 = k * y0 - d2 * y1; y1 = y; if (!(s & 8191)) yield; }
    }
    if (o.tick) { const q = biq("hp", o.tickHz || 2500, 0.8, S); for (let s = 0; s < 0.04 * S; s++) out[s] += q(r()) * Math.exp(-s / (S * 0.005)) * o.tick; }
  }
  // Drums and blows: a falling tone, a skin, a rattle.
  function* drum(out, f0, o, S) {
    const r = rnd(o.seed || 3), n = out.length, nf = o.nz ? biq(o.nt || "lp", o.nf || 1200, o.nq || 0.8, S) : null; let p = 0;
    for (let s = 0; s < n; s++) {
      const t = s / S; let y = 0;
      if (o.f0) { p += TAU * (o.f1 + (o.f0 - o.f1) * Math.exp(-t / (o.fall || 0.04))) / S; y += Math.sin(p) * Math.exp(-t / o.len0) * (o.lo || 1); if (o.ov) y += o.ov * Math.sin(p * 1.59) * Math.exp(-t / (o.len0 * 0.5)); }
      if (nf) { let e = 0; if (o.hits) for (const h of o.hits) e += t >= h ? Math.exp(-(t - h) / o.nl) : 0; else e = o.rise ? Math.pow(Math.min(1, t / o.rise), 2) * Math.exp(-Math.max(0, t - o.rise) / o.nl) : Math.exp(-t / o.nl); y += nf(r()) * e * o.nz; }
      out[s] += y; if (!(s & 8191)) yield;
    }
  }

  // ---------- the orchestra ----------
  // len: seconds recorded; step: a new recording every so many semitones (those between are played a little faster or slower); sr: dull tones need fewer samples.
  const sing = (list, floor) => (n, f) => { let a = floor; for (const [c, w, g] of list) a += pk(f, c, w, g); return a * Math.pow(n, -0.5); };
  const AH = [[700, 150, 1], [1150, 190, 0.7], [2600, 320, 0.2], [3300, 380, 0.13]], OO = [[330, 120, 1], [760, 170, 0.3], [2300, 320, 0.03]], OH = [[480, 140, 1], [880, 180, 0.55], [2500, 320, 0.05]];
  const bow = (f1, f2, f3, hi) => (n, f) => (0.22 + pk(f, f1, 130, 0.9) + pk(f, f2, 170, 0.8) + pk(f, f3, 380, 0.6) + pk(f, 2700, 900, hi)) / n * (f > 5200 ? 0.3 : 1);
  const PIPES = { 1: 0.9, 2: 0.8, 3: 0.32, 4: 0.5, 6: 0.2, 8: 0.26, 12: 0.07, 16: 0.06 };
  const INS = {
    harp:   { mk: pluck, len: 2.4, step: 4, rel: 0.5, t60: 3.2, br: 0.42, pos: 0.29 },
    lyre:   { mk: pluck, len: 1.7, step: 4, rel: 0.3, t60: 1.9, br: 0.66, pos: 0.13, knock: 0.05 },
    lute:   { mk: pluck, len: 1.4, step: 4, rel: 0.25, t60: 1.5, br: 0.72, pos: 0.17, knock: 0.12 },
    cemb:   { mk: pluck, len: 1.5, step: 4, rel: 0.12, t60: 1.9, br: 1, pos: 0.09, damp: 0.3, str: [[1, 0.8], [2.002, 0.5]] },
    cimb:   { mk: pluck, len: 2.0, step: 4, rel: 0.4, t60: 2.4, br: 0.85, pos: 0.11, damp: 0.4, str: [[0.9985, 0.7], [1.0017, 0.7]], knock: 0.08 },
    pizz:   { mk: pluck, len: 0.7, step: 5, rel: 0.1, t60: 0.5, br: 0.4, pos: 0.24, knock: 0.2 },
    bass:   { mk: pluck, sr: 12000, len: 1.8, step: 5, rel: 0.12, t60: 2.2, br: 0.4, pos: 0.2, knock: 0.06 },
    bell:   { mk: modes, len: 4.5, step: 6, rel: 1.5, tick: 0.12, list: [[0.5, 0.5, 5], [1, 0.8, 3.6], [1.19, 0.55, 3], [1.5, 0.3, 2.4], [2, 0.7, 2], [2.52, 0.25, 1.4], [2.66, 0.2, 1.2], [3.01, 0.24, 1], [4.17, 0.2, 0.7], [5.43, 0.12, 0.5]] },
    box:    { mk: modes, len: 1.8, step: 5, rel: 0.5, tick: 0.1, list: [[1, 1, 1.8], [2.01, 0.1, 0.9], [5.4, 0.3, 0.5], [8.93, 0.12, 0.25]] },
    marim:  { mk: modes, len: 0.8, step: 6, rel: 0.2, tick: 0.12, tickHz: 900, list: [[1, 1, 0.7], [3.93, 0.3, 0.2], [9.8, 0.1, 0.08]] },
    gong:   { mk: modes, sr: 12000, len: 5, step: 12, rel: 2, up: 0.03, list: [[1, 0.7, 5], [1.47, 0.5, 4.4], [1.93, 0.45, 3.8], [2.31, 0.4, 3.4], [2.78, 0.36, 3], [3.35, 0.32, 2.4], [3.9, 0.3, 2.2], [4.72, 0.26, 1.8], [5.6, 0.2, 1.4], [6.9, 0.16, 1], [8.3, 0.12, 0.8]] },
    timp:   { mk: modes, sr: 12000, len: 1.6, step: 5, rel: 0.4, tick: 0.3, tickHz: 300, list: [[1, 1, 1.5], [1.5, 0.55, 1], [1.98, 0.35, 0.8], [2.44, 0.2, 0.6], [3.2, 0.1, 0.3]] },
    glass:  { mk: sustain, sr: 12000, len: 4.2, step: 6, rel: 1.4, att: 0.5, n: 2, det: 4, vr: 3.1, vib: 3, flut: 0.16, air: 0.02, amp: n => [0, 1, 0.16, 0.05, 0.02][n] || 0 },
    viol:   { mk: sustain, len: 3.4, step: 5, rel: 0.25, att: 0.09, n: 1, vib: 17, vdel: 0.25, vr: 5.6, flut: 0.1, air: 0.03, airHz: 3200, amp: bow(290, 480, 950, 0.9) },
    str:    { mk: sustain, sr: 16000, len: 4.2, step: 5, rel: 0.6, att: 0.22, n: 5, det: 11, vib: 9, vr: 5.3, air: 0.02, airHz: 3000, amp: bow(320, 560, 1000, 0.5) },
    cello:  { mk: sustain, sr: 12000, len: 3.6, step: 5, rel: 0.3, att: 0.07, n: 3, det: 8, vib: 8, vr: 5, air: 0.03, airHz: 1800, amp: bow(190, 420, 820, 0.35) },
    ah:     { mk: sustain, sr: 12000, len: 4.6, step: 4, rel: 0.9, att: 0.45, n: 5, det: 14, vib: 14, vr: 5.4, flut: 0.08, air: 0.03, airHz: 2600, amp: sing(AH, 0.012) },
    oo:     { mk: sustain, sr: 12000, len: 4.6, step: 4, rel: 1, att: 0.55, n: 4, det: 12, vib: 11, vr: 5.1, flut: 0.08, air: 0.03, airHz: 900, amp: sing(OO, 0.008) },
    monk:   { mk: sustain, sr: 12000, len: 4, step: 4, rel: 0.5, att: 0.16, n: 4, det: 16, vib: 5, vr: 4.6, air: 0.02, airHz: 700, amp: sing(OH, 0.02) },
    organ:  { mk: sustain, len: 4, step: 6, rel: 0.25, att: 0.05, n: 2, det: 3, flut: 0.01, air: 0.02, amp: n => PIPES[n] || 0 },
    reed:   { mk: sustain, len: 3.2, step: 5, rel: 0.16, att: 0.06, n: 1, vib: 14, vdel: 0.35, vr: 5.3, air: 0.05, airHz: 1500, amp: (n, f) => (n & 1 ? 1 : 0.7) * Math.pow(n, -0.5) * (pk(f, 1000, 480, 1) + pk(f, 2900, 700, 0.3) + 0.12) },
    shawm:  { mk: sustain, len: 2.6, step: 5, rel: 0.1, att: 0.035, n: 2, det: 6, vib: 9, vdel: 0.3, vr: 5.8, air: 0.04, airHz: 2400, amp: (n, f) => Math.pow(n, -0.35) * (pk(f, 1300, 520, 1) + pk(f, 3000, 800, 0.55) + 0.1) },
    flute:  { mk: sustain, sr: 12000, len: 3.2, step: 6, rel: 0.2, att: 0.08, n: 1, vib: 7, vdel: 0.3, vr: 4.9, flut: 0.14, air: 0.12, amp: n => [0, 1, 0.34, 0.15, 0.05, 0.03][n] || 0 },
    horn:   { mk: sustain, sr: 12000, len: 3.4, step: 5, rel: 0.3, att: 0.08, n: 3, det: 7, vib: 4, flut: 0.03, amp: (n, f) => Math.pow(n, -1.1) * (pk(f, 380, 300, 1) + pk(f, 800, 320, 0.4) + 0.06), amp2: (n, f) => Math.pow(n, -0.7) * (pk(f, 420, 340, 1) + pk(f, 1300, 700, 0.5) + 0.05), open: t => 0.75 * Math.min(1, t / 0.12) * Math.exp(-t / 1.6) + 0.1 },
    brass:  { mk: sustain, len: 2.6, step: 5, rel: 0.14, att: 0.03, n: 3, det: 9, vib: 5, vdel: 0.4, flut: 0.03, amp: (n, f) => Math.pow(n, -1.1) * (f < 4500 ? 1 : 0.2), amp2: (n, f) => Math.pow(n, -0.45) * (pk(f, 1100, 900, 1) + 0.2) * (f < 5000 ? 1 : 0.3), open: t => Math.min(1, t / 0.06) * (0.35 + 0.55 * Math.exp(-t / 0.5)) },
    gurdy:  { mk: sustain, sr: 16000, len: 4, step: 6, rel: 0.2, att: 0.1, n: 3, det: 8, vib: 3, flut: 0.03, air: 0.05, airHz: 2200, amp: (n, f) => Math.pow(n, -0.4) * (pk(f, 620, 300, 1) + pk(f, 1700, 500, 0.45) + pk(f, 3100, 600, 0.2) + 0.08) },
    // drums (always at their own pitch)
    boom:   { mk: drum, sr: 12000, len: 0.9, drum: 1, f0: 118, f1: 41, fall: 0.05, len0: 0.24, nz: 0.35, nt: "lp", nf: 500, nl: 0.03 },
    taiko:  { mk: drum, sr: 12000, len: 1.1, drum: 1, f0: 150, f1: 66, fall: 0.03, len0: 0.26, ov: 0.35, nz: 0.7, nt: "lp", nf: 900, nl: 0.035 },
    dum:    { mk: drum, sr: 12000, len: 0.6, drum: 1, f0: 170, f1: 92, fall: 0.02, len0: 0.13, ov: 0.3, nz: 0.3, nt: "lp", nf: 1300, nl: 0.02 },
    tek:    { mk: drum, len: 0.2, drum: 1, f0: 520, f1: 410, fall: 0.01, len0: 0.02, nz: 1.2, nt: "bp", nf: 2600, nq: 1.2, nl: 0.022 },
    snare:  { mk: drum, len: 0.32, drum: 1, f0: 230, f1: 180, fall: 0.02, len0: 0.05, nz: 1.1, nt: "bp", nf: 2300, nq: 0.5, nl: 0.06 },
    shake:  { mk: drum, len: 0.16, drum: 1, nz: 1, nt: "hp", nf: 5200, nl: 0.028 },
    tick:   { mk: drum, len: 0.12, drum: 1, f0: 2300, f1: 2100, fall: 0.01, len0: 0.008, nz: 0.6, nt: "hp", nf: 4000, nl: 0.006 },
    wood:   { mk: drum, len: 0.2, drum: 1, f0: 900, f1: 820, fall: 0.01, len0: 0.03, ov: 0.6, nz: 0.4, nt: "bp", nf: 1500, nq: 1, nl: 0.01 },
    clap:   { mk: drum, len: 0.3, drum: 1, nz: 1.4, nt: "bp", nf: 1500, nq: 0.8, nl: 0.05, hits: [0, 0.011, 0.024] },
    swell:  { mk: drum, len: 2.4, drum: 1, nz: 1, nt: "hp", nf: 4200, nq: 0.6, nl: 0.35, rise: 1.7 },
    crash:  { mk: drum, len: 2.2, drum: 1, nz: 1, nt: "hp", nf: 3400, nq: 0.6, nl: 0.5 },
    anvil:  { mk: modes, len: 1.2, drum: 1, own: 620, tick: 0.4, list: [[1, 0.6, 1], [1.83, 0.5, 0.8], [2.71, 0.45, 0.7], [3.96, 0.4, 0.5], [5.3, 0.3, 0.35], [7.1, 0.2, 0.25]] },
    coins:  { mk: modes, len: 0.7, drum: 1, own: 2100, tick: 0.3, list: [[1, 0.6, 0.6], [1.34, 0.5, 0.5], [2.1, 0.5, 0.35], [3.3, 0.35, 0.2]] },
    chain:  { mk: drum, len: 0.5, drum: 1, nz: 1.2, nt: "bp", nf: 3600, nq: 2.4, nl: 0.025, hits: [0, 0.05, 0.09, 0.15, 0.24] },
    drip:   { mk: drum, len: 0.25, drum: 1, f0: 700, f1: 1700, fall: 0.05, len0: 0.05 },
  };
  // Same loudness for all: the loudest tenth of a second is brought to one level, and no peak may clip.
  function even(d, S, want = 0.2) {
    const w = Math.min(d.length, (S / 10) | 0); let best = 1e-6, peak = 1e-6;
    for (let i = 0; i < d.length; i += w >> 1) { let s = 0; const e = Math.min(d.length, i + w); for (let j = i; j < e; j++) { s += d[j] * d[j]; const a = Math.abs(d[j]); if (a > peak) peak = a; } best = Math.max(best, Math.sqrt(s / w)); }
    const g = Math.min(want / best, 0.96 / peak); for (let i = 0; i < d.length; i++) d[i] *= g;
    return d;
  }
  const soften = d => { const n = Math.min(200, d.length >> 2); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d; };   // no click at the end
  const insRoot = (name, midi) => { const q = INS[name]; return q.drum ? 60 : Math.round(midi / q.step) * q.step; };   // the recording nearest to a note
  function* note(name, root) {
    const q = INS[name], S = q.sr || SR, out = new Float32Array((q.len * S) | 0);
    yield* q.mk(out, q.drum ? q.own || 100 : hz(root), q, S); return { d: soften(even(out, S)), sr: S };
  }

  // ---------- blows: every material answers the blade in its own way ----------
  const BLOW = {
    flesh: { len: 0.24, drum: { f0: 190, f1: 52, fall: 0.03, len0: 0.05, nz: 1.5, nt: "lp", nf: 950, nl: 0.03, hits: [0, 0.018] } },
    hide:  { len: 0.24, drum: { f0: 150, f1: 58, fall: 0.03, len0: 0.05, nz: 1.6, nt: "bp", nf: 1500, nq: 0.6, nl: 0.02 } },
    bone:  { len: 0.3, drum: { f0: 170, f1: 80, fall: 0.02, len0: 0.022, lo: 0.5, nz: 0.8, nt: "bp", nf: 2700, nq: 0.8, nl: 0.008, hits: [0, 0.017, 0.04] }, f: 840, list: [[1, 0.6, 0.1], [1.67, 0.5, 0.08], [2.51, 0.42, 0.06], [3.6, 0.25, 0.045], [1.22, 0.4, 0.09, 0.02], [2.1, 0.32, 0.06, 0.042]] },
    plate: { len: 0.6, drum: { f0: 180, f1: 70, fall: 0.02, len0: 0.04, lo: 0.7, nz: 0.7, nt: "hp", nf: 3200, nl: 0.008 }, f: 432, list: [[1, 0.35, 0.6], [1.59, 0.42, 0.55], [2.35, 0.4, 0.5], [3.56, 0.34, 0.38], [5.17, 0.26, 0.28], [7.3, 0.2, 0.2], [10.1, 0.12, 0.12]] },
    gold:  { len: 0.9, drum: { f0: 160, f1: 70, fall: 0.02, len0: 0.03, lo: 0.4, nz: 0.35, nt: "hp", nf: 4200, nl: 0.006 }, f: 587, list: [[1, 0.4, 1.1], [2.006, 0.42, 1], [2.68, 0.24, 0.8], [4.04, 0.24, 0.6], [6.1, 0.16, 0.4], [9.2, 0.08, 0.2]] },
    ice:   { len: 0.5, drum: { f0: 190, f1: 90, fall: 0.015, len0: 0.02, lo: 0.4, nz: 1, nt: "hp", nf: 4200, nl: 0.011, hits: [0, 0.022, 0.055] }, f: 1900, list: [[1, 0.4, 0.25], [1.42, 0.36, 0.22], [2.06, 0.3, 0.18], [2.93, 0.24, 0.13], [1.77, 0.26, 0.16, 0.04], [2.5, 0.22, 0.14, 0.085], [3.4, 0.16, 0.1, 0.13], [2.2, 0.14, 0.12, 0.19]] },
    stone: { len: 0.35, drum: { f0: 150, f1: 48, fall: 0.03, len0: 0.055, nz: 1.4, nt: "bp", nf: 1100, nq: 0.6, nl: 0.02, hits: [0, 0.03, 0.07, 0.12] } },
    ghost: { len: 0.5, drum: { f0: 480, f1: 210, fall: 0.12, len0: 0.13, lo: 0.32, nz: 1.6, nt: "bp", nf: 760, nq: 1.4, nl: 0.07 }, f: 415, list: [[1, 0.1, 0.5], [1.5, 0.08, 0.45]] },
    wood:  { len: 0.25, drum: { f0: 170, f1: 90, fall: 0.02, len0: 0.03, nz: 0.8, nt: "bp", nf: 1600, nl: 0.01 }, f: 320, list: [[1, 0.7, 0.12], [2.45, 0.45, 0.09], [4, 0.28, 0.06]] },
  };
  // ---------- steps: heel and toe on each floor ----------
  const STEP = {
    grass: { drum: { f0: 110, f1: 60, fall: 0.02, len0: 0.02, lo: 0.4, nz: 0.9, nt: "bp", nf: 2100, nq: 0.5, nl: 0.016, hits: [0, 0.035, 0.06] } },
    dust:  { drum: { f0: 120, f1: 60, fall: 0.02, len0: 0.025, lo: 0.6, nz: 1, nt: "lp", nf: 900, nl: 0.022, hits: [0, 0.045] } },
    mud:   { drum: { f0: 130, f1: 330, fall: 0.05, len0: 0.035, lo: 0.5, nz: 1.3, nt: "bp", nf: 620, nq: 0.9, nl: 0.026, hits: [0, 0.07] } },
    tile:  { drum: { f0: 170, f1: 80, fall: 0.01, len0: 0.018, lo: 0.6, nz: 0.4, nt: "hp", nf: 3000, nl: 0.004, hits: [0, 0.05] }, f: 980, list: [[1, 0.32, 0.05], [1.8, 0.2, 0.035], [1.1, 0.2, 0.045, 0.05], [4.1, 0.07, 0.25, 0.05]] },
    marsh: { drum: { f0: 180, f1: 420, fall: 0.06, len0: 0.045, lo: 0.4, nz: 1.4, nt: "bp", nf: 1000, nq: 0.6, nl: 0.034, hits: [0, 0.055, 0.09] } },
    slab:  { drum: { f0: 150, f1: 70, fall: 0.012, len0: 0.022, lo: 0.8, nz: 0.5, nt: "bp", nf: 1700, nq: 0.8, nl: 0.007, hits: [0, 0.055] }, f: 620, list: [[1, 0.3, 0.06], [2.1, 0.16, 0.04], [1.08, 0.18, 0.06, 0.055]] },
    ash:   { drum: { f0: 100, f1: 60, fall: 0.02, len0: 0.02, lo: 0.4, nz: 1.1, nt: "hp", nf: 2400, nq: 0.6, nl: 0.01, hits: [0, 0.018, 0.04, 0.058, 0.075] } },
    rock:  { drum: { f0: 150, f1: 70, fall: 0.015, len0: 0.024, lo: 0.7, nz: 1, nt: "bp", nf: 1500, nq: 0.6, nl: 0.011, hits: [0, 0.03, 0.055] } },
    ice:   { drum: { f0: 130, f1: 80, fall: 0.015, len0: 0.018, lo: 0.4, nz: 1.2, nt: "hp", nf: 3400, nq: 0.7, nl: 0.012, hits: [0, 0.02, 0.05] }, f: 2600, list: [[1, 0.1, 0.08], [1.5, 0.07, 0.07, 0.05]] },
    plank: { drum: { f0: 150, f1: 85, fall: 0.02, len0: 0.028, nz: 0.6, nt: "bp", nf: 1200, nq: 0.8, nl: 0.01, hits: [0, 0.05] }, f: 250, list: [[1, 0.5, 0.09], [2.3, 0.3, 0.07], [1.05, 0.3, 0.08, 0.05]] },
  };
  function* blow(q, v, len, loud) {   // v: one of several, so that no two blows sound alike
    const out = new Float32Array((len * SR) | 0), k = 1 + v * 0.055, d = q.drum; yield* drum(out, 0, { ...d, f0: d.f0 * k, f1: d.f1 * k, nf: d.nf * (1 + v * 0.09), seed: v + 3, hits: d.hits && d.hits.map((h, i) => h * (1 + (i * 7 + v * 3) % 5 * 0.09)) }, SR);
    if (q.list) yield* modes(out, q.f * k, { list: q.list.map((m, i) => [m[0] * (1 + ((i * 5 + v * 7) % 9 - 4) * 0.004), m[1] * (1 - (i + v) % 3 * 0.18), m[2], m[3]]) }, SR);
    return { d: soften(even(out, SR, loud)), sr: SR };
  }

  // ---------- the air of a circle: recordings that run in a ring ----------
  const ring = (d, S, cross) => { const n = (cross * S) | 0, L = d.length - n, out = d.slice(0, L); for (let i = 0; i < n; i++) { const a = i / n; out[i] = d[i] * Math.sqrt(a) + d[L + i] * Math.sqrt(1 - a); } return out; };   // the end flows into the beginning
  const AIR = {
    wind: { S: 12000, len: 9, *mk(d, S, r) {   // a stream of air that rises and falls, with a whistle in it now and then
      let a = 0, b = 0, y1 = 0, y2 = 0, w1 = 0, w2 = 0; for (let i = 0; i < d.length; i++) {
        const t = i / S * TAU / 9, g = 0.55 + 0.25 * Math.sin(t * 2) + 0.2 * Math.sin(t * 5 + 1), n = r(); a += (n - a) * 0.3;
        const f = 2 * Math.sin(Math.PI * (260 + 260 * g) / S); y1 += f * y2; const h = a - y1 - 0.9 * y2; y2 += f * h;   // a filter that wanders
        const fw = 2 * Math.sin(Math.PI * (900 + 420 * Math.sin(t * 3 + 2)) / S); w1 += fw * w2; const hw = a - w1 - 0.06 * w2; w2 += fw * hw;
        d[i] = (y2 * 1.1 + y1 * 0.8) * g + w2 * 0.05 * Math.pow(Math.max(0, Math.sin(t * 4 + 0.6)), 2) * g; if (!(i & 8191)) yield; } } },
    howl: { S: 12000, len: 9, *mk(d, S, r) {   // the same over ice: thin and high
      let a = 0, w1 = 0, w2 = 0, v1 = 0, v2 = 0; for (let i = 0; i < d.length; i++) {
        const t = i / S * TAU / 9; a += (r() - a) * 0.5; const fw = 2 * Math.sin(Math.PI * (1250 + 330 * Math.sin(t * 2) + 160 * Math.sin(t * 5)) / S); w1 += fw * w2; w2 += fw * (a - w1 - 0.05 * w2);
        const fv = 2 * Math.sin(Math.PI * (420 + 90 * Math.sin(t * 3 + 1)) / S); v1 += fv * v2; v2 += fv * (a - v1 - 0.4 * v2); d[i] = w2 * 0.1 * (0.5 + 0.5 * Math.sin(t * 3)) + v2 * 0.5 * (0.6 + 0.4 * Math.sin(t * 2 + 2)); if (!(i & 8191)) yield; } } },
    rain: { S: SR, len: 5, *mk(d, S, r) {
      const lo = biq("bp", 1300, 0.4, S), hi = biq("hp", 4200, 0.6, S); for (let i = 0; i < d.length; i++) { const n = r(); d[i] = lo(n) * 0.5 + hi(n) * 0.1; if (!(i & 8191)) yield; }
      for (let k = 0; k < 520; k++) { const at = ((r() + 1) / 2 * (d.length - 900)) | 0, f = 1400 + (r() + 1) * 2200, a = 0.12 + (r() + 1) * 0.2, w = TAU * f / S; for (let i = 0; i < 500; i++) d[at + i] += Math.sin(w * i) * Math.exp(-i / 60) * a; if (!(k & 63)) yield; } } },
    fire: { S: 16000, len: 6, *mk(d, S, r) {
      let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += (r() - a) * 0.09; b += (a - b) * 0.2; d[i] = b * (0.8 + 0.2 * Math.sin(i / S * TAU / 6 * 7)); if (!(i & 8191)) yield; }
      for (let k = 0; k < 130; k++) { const at = ((r() + 1) / 2 * (d.length - 600)) | 0, q = biq("bp", 1300 + (r() + 1) * 2300, 1.5, S), v = Math.pow((r() + 1) / 2, 3) * 2.4; for (let i = 0; i < 260; i++) d[at + i] += q(i < 40 ? r() : 0) * Math.exp(-i / 60) * v; } } },
    boil: { S: 12000, len: 7, *mk(d, S, r) {   // mire, blood and pitch: bubbles that rise and burst
      let a = 0; for (let i = 0; i < d.length; i++) { a += (r() - a) * 0.05; d[i] = a * 0.35; if (!(i & 8191)) yield; }
      for (let k = 0; k < 95; k++) { const len = 500 + (r() + 1) * 550, at = ((r() + 1) / 2 * (d.length - len - 4)) | 0, f0 = 120 + (r() + 1) * 150, v = 0.1 + Math.pow((r() + 1) / 2, 2) * 0.4; let p = 0; for (let i = 0; i < len; i++) { const u = i / len; p += TAU * f0 * (1 + u * u * 1.5) / S; d[at + i] += Math.sin(p) * Math.sin(u * Math.PI) * v * (u > 0.92 ? 1.6 : 1); } if (!(k & 15)) yield; } } },
    crowd: { S: 12000, len: 9, *mk(d, S, r) {   // many voices far away, none of them clear
      for (let v = 0; v < 9; v++) { let p = 0, x1 = 0, x2 = 0, z1 = 0, z2 = 0, f1 = 500, f2 = 1100, t1 = 500, t2 = 1100, g = 0, tg = 0; const f0 = 95 + v * 19; for (let i = 0; i < d.length; i++) {
        if (!(i % 1700)) { const k = ((r() + 1) * 2.5) | 0; t1 = [700, 480, 330, 520, 360][k] * (1 + r() * 0.05); t2 = [1150, 880, 2100, 1700, 760][k]; tg = r() > -0.25 ? 0.5 + r() * 0.4 : 0; }
        g += (tg - g) * 0.0012; f1 += (t1 - f1) * 0.001; f2 += (t2 - f2) * 0.001; p += f0 * (1 + 0.05 * Math.sin(i / 5100 + v)) / S; if (p > 1) p -= 1; const s = (p * 2 - 1) * 0.6 + r() * 0.5;
        const a = 2 * Math.sin(Math.PI * f1 / S), b = 2 * Math.sin(Math.PI * f2 / S); x1 += a * x2; x2 += a * (s - x1 - 0.22 * x2); z1 += b * z2; z2 += b * (s - z1 - 0.14 * z2); d[i] += (x2 + z2 * 0.5) * g * 0.2; if (!(i & 8191)) yield; } } } },
    hush: { S: 16000, len: 8, *mk(d, S, r) {   // whispering, close by, in no language
      for (let v = 0; v < 4; v++) { let x1 = 0, x2 = 0, f = 2000, t = 2000, g = 0, tg = 0; for (let i = 0; i < d.length; i++) {
        if (!(i % (1350 + v * 170))) { t = 1300 + (r() + 1) * 1900; tg = r() > -0.35 ? 0.4 + r() * 0.35 : 0; } g += (tg - g) * 0.004; f += (t - f) * 0.002; const a = 2 * Math.sin(Math.PI * f / S); x1 += a * x2; x2 += a * (r() - x1 - 0.3 * x2); d[i] += x2 * g * 0.2; if (!(i & 8191)) yield; } } } },
    roll: { S: 8000, len: 8, *mk(d, S, r) {   // great weights rolling somewhere below
      let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / S * TAU / 8; a += (r() - a) * 0.07; b += (a - b) * 0.12; d[i] = b * (0.55 + 0.45 * Math.sin(t * 9)) * (0.6 + 0.4 * Math.sin(t * 2 + 1)); if (!(i & 8191)) yield; } } },
  };
  function* air(kind) { const q = AIR[kind], d = new Float32Array(((q.len + 0.6) * q.S) | 0); yield* q.mk(d, q.S, rnd(kind.length * 31 + kind.charCodeAt(0))); return { d: even(ring(d, q.S, 0.6), q.S, 0.16), sr: q.S, loop: 1 }; }

  // ---------- thunder ----------
  // The crack of the bolt, then the same clap again and again from farther up the cloud, each darker than the last. v: 0 and 1 close by, 2 far away
  function* thunder(v) {
    const S = 16000, d = new Float32Array((v > 1 ? 6 : 5.4) * S | 0), r = rnd(v * 17 + 5), claps = [];
    for (let i = 0; i < 15; i++) { const at = v > 1 ? 0.25 + i * 0.27 + r() * 0.16 : i ? 0.1 + Math.pow(i / 15, 1.25) * 3.6 + r() * 0.12 : 0.03; claps.push([Math.max(0, at), (0.55 + r() * 0.4) * Math.exp(-at * (v > 1 ? 0.32 : 0.55)), 0.16 + (r() + 1) * 0.22]); }
    let a = 0, b = 0, c = 0, env = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / S; if (!(i & 15)) { let e = 0; for (const [at, g, l] of claps) if (t > at) e += g * Math.min(1, (t - at) / 0.025) * Math.exp(-(t - at) / l); env += (e - env) * 0.3; }
      const k = v > 1 ? 0.045 : 0.05 + 0.3 * Math.exp(-t * 2.6), n = r(); a += (n - a) * k; b += (a - b) * k; c += (b - c) * 0.004;   // darker and darker; c: what is too low to hear
      d[i] = (b - c) * env * 3 / Math.sqrt(k); if (!(i & 8191)) yield;
    }
    if (v < 2) { const hi = biq("hp", 1500, 0.7, S); for (const [at, g, l] of [[0, 1, 0.018], [0.045 + v * 0.02, 0.8, 0.03], [0.11, 0.55, 0.05], [0.19 + v * 0.03, 0.3, 0.09]]) for (let i = 0, o = at * S | 0; i < 0.4 * S; i++) d[o + i] += hi(r()) * Math.exp(-i / (S * l)) * g * 1.5; }
    for (let i = 0, n = S | 0; i < n; i++) d[d.length - 1 - i] *= i / n;
    return { d: even(d, S), sr: S };
  }

  // ---------- voices ----------
  // A throat: a buzz (or breath) that passes through four hollows, which move from sound to sound. The letters of the line decide where they move, so that
  // the voice keeps the rhythm of the words, though no one could write them down.
  const VOW = { a: [740, 1150, 2500], e: [500, 1750, 2500], i: [310, 2200, 2950], o: [470, 860, 2400], u: [330, 780, 2250], y: [320, 1950, 2700] };
  const MUTE = { m: [250, 1000, 2100], n: [260, 1450, 2350], l: [360, 1150, 2650], r: [370, 1220, 1620], w: [310, 660, 2200] };
  function letters(text) {   // [hollows, buzz, breath, breath at hz, seconds, accent]
    const L = [], t = text.toLowerCase().normalize("NFD").replace(/[^a-z .,;:!?\u2014\u2026-]/g, ""); let first = 1;
    for (let i = 0; i < t.length; i++) {
      const c = t[i], n = t[i + 1] || " ", b = t[i - 1] || " "; if (c === n && c !== ".") continue;
      const two = c + n;
      if (two === "th") { L.push([VOW.e, 0.15, 0.3, 4600, 0.06]); i++; } else if (two === "sh" || two === "ch") { L.push([VOW.i, 0, 0.6, 2700, 0.09]); i++; } else if (two === "ph") { L.push([VOW.u, 0, 0.3, 4200, 0.07]); i++; }
      else if (VOW[c]) { if (c === "e" && n === " " && /[a-z]/.test(b) && !VOW[b] && t[i - 2] && t[i - 2] !== " ") continue; L.push([VOW[c], 1, 0.04, 1500, first ? 0.15 : 0.105, first]); first = 0; }
      else if (MUTE[c]) L.push([MUTE[c], c === "m" || c === "n" ? 0.5 : 0.72, 0, 1500, c === "r" ? 0.07 : 0.06]);
      else if ("sz".includes(c)) L.push([VOW.i, c === "z" ? 0.35 : 0, 0.5, 5200, 0.08]); else if ("fv".includes(c)) L.push([VOW.u, c === "v" ? 0.4 : 0, 0.24, 4200, 0.06]);
      else if ("bdg".includes(c)) L.push([[210, c === "b" ? 800 : c === "d" ? 1700 : 1300, 2300], 0.25, 0, 1000, 0.04], [VOW.e, 0.7, 0.2, c === "d" ? 3200 : 1200, 0.015]);
      else if ("ptkcqx".includes(c)) L.push([VOW.e, 0, 0, 1000, 0.045], [VOW.e, 0, 0.75, c === "t" ? 4000 : c === "p" ? 900 : 2000, 0.025]);
      else if (c === "h" || c === "j") L.push([VOW.a, 0.1, 0.4, 1400, 0.055]);
      else if (c === " ") { L.push([VOW.e, 0.06, 0, 1000, 0.03]); first = 1; } else if (",;:-\u2014".includes(c)) { L.push([VOW.a, 0, 0, 1000, 0.13]); first = 1; } else { L.push([VOW.a, 0, 0, 1000, 0.2, c === "?" ? -1 : 0]); first = 1; }
    }
    return L;
  }
  // q: f0 pitch, size of the throat (small numbers: a giant), rough, breath, slow, wide (how far the pitch moves), vib, n: other voices beside the first [pitch, seconds late, loudness], ring: metal in the voice, notes: chanted on these steps
  function* voice(q, text) {
    const L = letters(text), S = 16000, k = q.slow || 1; let sec = 0.12; for (const l of L) sec += l[4] * k; const all = [[1, 0, 1], ...(q.n || [])], out = new Float32Array(((sec + 0.35 + Math.max(...all.map(v => v[1]))) * S) | 0), r = rnd(Math.round(q.f0 * 3) + text.length);
    for (const [mul, late, vol] of all) {
      let at = (late * S) | 0, p = 0, jit = 0, shim = 1, v = 0, br = 0, sub = 0, tone = 0, note = 0, prev = 0; const F = [600, 1200, 2500, 3500], Z = [0, 0, 0, 0, 0, 0, 0, 0], G = [1, 0.62, 0.34, 0.16], BW = [90, 120, 190, 280]; let nz1 = 0, nz2 = 0;
      const size = q.size || 1, n0 = L.length; let C = [];
      for (let li = 0; li <= n0; li++) {
        const l = L[li] || [VOW.a, 0, 0, 1000, 0.12], len = (l[4] * k * S) | 0, end = at + len; if (l[5] === 1) note++;
        const fall = 1 + (q.wide || 0.1) * (0.6 - 1.4 * li / n0), acc = l[5] === 1 ? 1 + (q.wide || 0.1) * 0.7 : 1, up = q.notes ? Math.pow(2, q.notes[note % q.notes.length] / 12) : fall * acc;
        for (; at < end && at < out.length; at++) {
          if (!(at & 31)) {
            const e = 0.07; for (let j = 0; j < 3; j++) F[j] += (l[0][j] * size - F[j]) * e * (q.lazy || 1) * 1.6; F[3] = 3500 * size; v += (l[1] - v) * 0.12; br += (l[2] - br) * 0.16; tone += (up - tone) * (tone ? 0.05 : 1);
            C = F.map((f, j) => { const w = TAU * Math.min(f, S * 0.45) / S, R0 = Math.exp(-Math.PI * BW[j] * (q.open || 1) / S); return [2 * R0 * Math.cos(w), -R0 * R0, (1 - R0) * 2 * G[j]]; }); if (!(at & 8191)) yield;
          }
          const f = q.f0 * mul * tone * (1 + (q.vib || 0) * Math.sin(at / S * TAU * 5.4)) * (1 + jit); p += f / S;
          if (p >= 1) { p -= 1; jit = r() * 0.012 * (1 + (q.rough || 0) * 4); shim = 1 + r() * 0.3 * (q.rough || 0); sub ^= 1; }
          const o = 0.62, g = p < o ? Math.sin(p / o * Math.PI * 0.5) ** 2 : Math.max(0, 1 - (p - o) / (0.16 + 0.1 * (q.breath || 0))) ** 2, n = r(), buzz = (g - prev) * 9; prev = g;
          const w2 = 2 * Math.sin(Math.PI * Math.min(l[3], S * 0.2) / S); nz1 += w2 * nz2; nz2 += w2 * (n - nz1 - 0.7 * nz2);
          const src = buzz * v * shim * (1 - (q.breath || 0) * 0.75) * (sub ? 1 : 1 - (q.rough || 0) * 0.55) + n * v * ((q.breath || 0) * 0.55 + (q.rough || 0) * 0.3 * g); let y = 0;
          for (let j = 0; j < 4; j++) { const c = C[j], a = c[2] * src + c[0] * Z[j * 2] + c[1] * Z[j * 2 + 1]; Z[j * 2 + 1] = Z[j * 2]; Z[j * 2] = a; y += a; }
          y += nz2 * br * 0.28; if (q.ring) y *= 1 - q.ring + q.ring * 1.6 * Math.sin(at / S * TAU * q.f0 * 5.1); out[at] += y * vol;
        }
      }
    }
    return { d: soften(even(out, S)), sr: S };
  }

  // ---------- orders ----------
  // "i|harp|60" a note, "h|bone|1" a blow, "s|mud|2" a step, "a|rain" the air, "t|2" thunder, ["v…", throat, text] a voice
  const make = k => { if (Array.isArray(k)) return voice(k[1], k[2]); const [t, n, v] = k.split("|"); return t === "i" ? note(n, +v) : t === "h" ? blow(BLOW[n], +v, BLOW[n].len, 0.2) : t === "s" ? blow(STEP[n], +v, STEP[n].len || 0.2, 0.14) : t === "t" ? thunder(+n) : air(n); };
  const run = g => { let q; do q = g.next(); while (!q.done); return q.value; };
  return { INS, BLOW, STEP, AIR, insRoot, make, run, letters };
};
const SYN = SYNTH();
