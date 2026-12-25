// The workshop of sounds (src/synth.js): every kind of recording can be made, is neither silent nor too loud, has the right pitch and no holes in its loops.
// TEST_PART=a|b makes one half only.
const { vm, ctx } = require('./harness.cjs'), part = process.env.TEST_PART || 'ab';
ctx.PART = part;
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const look = (k, o) => { const q = SYN.run(SYN.make(o || k)), d = q.d; let peak = 0, sum = 0, dc = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; if (!(v > -9 && v < 9)) throw new Error(k + ': not a number at ' + i); peak = Math.max(peak, Math.abs(v)); sum += v * v; dc += v; } ok(peak <= 1 && peak > 0.05, k + ': peak ' + peak.toFixed(2)); ok(Math.sqrt(sum / d.length) > 0.004, k + ' is nearly silent'); ok(Math.abs(dc / d.length) < 0.02, k + ' leans to one side'); if (!q.loop) ok(Math.abs(d[d.length - 1]) < 0.02, k + ' ends with a click'); return q; };
  // how far the sound is from the note it should be, in hundredths of a semitone
  const off = (q, f0) => { const d = q.d, S = q.sr, s = Math.min(d.length - 5000, 0.25 * S | 0), P = S / f0 * Math.max(1, Math.round(f0 / 160)); let best = -2, at = 0; for (let k = -60; k <= 60; k += 2) { const lag = P * Math.pow(2, k / 1200), L = lag | 0, f = lag - L; let x = 0, a = 0, b = 0; for (let i = 0; i < 2600; i++) { const u = d[s + i], v = d[s + i + L] * (1 - f) + d[s + i + L + 1] * f; x += u * v; a += u * u; b += v * v; } const c = x / Math.sqrt(a * b + 1e-12); if (c > best) { best = c; at = -k; } } return [at, best]; };
  if (PART.includes('a')) {
    for (const k in SYN.INS) { const I = SYN.INS[k], root = SYN.insRoot(k, 57), q = look('i|' + k + '|' + root); if (!I.drum && !/bell|gong|timp|box|marim/.test(k)) { const [c, sure] = off(q, 440 * Math.pow(2, (root - 69) / 12)); ok(sure > 0.6 && Math.abs(c) <= 14, k + ' is out of tune: ' + c + ' (' + sure.toFixed(2) + ')'); } }
    for (const k in SYN.BLOW) for (const v of [0, 2]) look('h|' + k + '|' + v); for (const k in SYN.STEP) for (const v of [0, 3]) look('s|' + k + '|' + v);
    const a = SYN.run(SYN.make('h|bone|0')).d, b = SYN.run(SYN.make('h|bone|0')).d, c = SYN.run(SYN.make('h|bone|1')).d; ok(a.length === b.length && a.every((v, i) => v === b[i]), 'the same order gives the same recording'); ok(a.some((v, i) => Math.abs(v - c[i]) > 0.02), 'and another number another one');
  }
  if (PART.includes('b')) {
    for (const k in SYN.AIR) { const q = look('a|' + k), d = q.d, n = d.length; ok(q.loop && n / q.sr > 4, k + ' runs in a ring'); let step = 0; for (let i = 1; i < 4000; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1])); ok(Math.abs(d[0] - d[n - 1]) <= step * 1.5 + 0.02, k + ': the end does not meet the beginning'); }
    for (let i = 0; i < 18; i++) for (const w of [i % 2, 2, 3]) { const q = look('guardian ' + i + ' ' + w, voiceOrder('v|' + i + '|' + w)), s = q.d.length / q.sr; ok(w > 1 ? s < 5.5 : s > 1.2 && s < 11, 'guardian ' + i + ' speaks for ' + s.toFixed(1) + ' s (' + w + ')'); }
    for (const k in CRIES) look(k, voiceOrder('y|' + k));
  }
}`, ctx, { filename: 'synth-test' });
console.log('Workshop of sounds -> ok (' + part + ')');
