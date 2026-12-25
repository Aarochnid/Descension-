// The score and its players (src/score.js, src/band.js): the notation is sound, the layers follow the fight, and every guardian, blow, step and wind is heard
// when it should be. A pretended sound card notes down what is played; synth-test.cjs listens to the recordings themselves.
const { vm, ctx } = require('./harness.cjs');

// The card is as strict as a real browser: it refuses what a browser refuses, because one such error inside a frame stops the whole game.
const num = (what, ...L) => { for (const v of L) if (typeof v !== 'number' || !isFinite(v)) throw new TypeError(what + ': not a finite number: ' + v); }, time = (what, t) => { num(what, t); if (t < 0) throw new RangeError(what + ': a time before the beginning: ' + t); };
class Param {
  constructor(v = 0) { this.v = v; } get value() { return this.v; } set value(v) { num('value', v); this.v = v; }
  setValueAtTime(v, t) { num('setValueAtTime', v); time('setValueAtTime', t); this.v = v; return this; } linearRampToValueAtTime(v, t) { num('linearRamp', v); time('linearRamp', t); this.v = v; return this; }
  exponentialRampToValueAtTime(v, t) { num('exponentialRamp', v); time('exponentialRamp', t); if (!v) throw new RangeError('an exponential ramp cannot reach 0'); this.v = v; return this; }
  setTargetAtTime(v, t, k) { num('setTarget', v, k); time('setTarget', t); if (k < 0) throw new RangeError('a negative time constant'); this.v = v; return this; } cancelScheduledValues(t) { time('cancel', t); return this; }
}
const node = o => ({ out: [], connect(n) { this.out.push(n); return n; }, disconnect() { this.out = []; this.cut = 1; }, ...o });
class Card {
  constructor() { this.currentTime = 0; this.sampleRate = 48000; this.state = 'running'; this.destination = node(); this.log = []; ctx.CARD = this; }
  createGain() { return node({ gain: new Param(1) }); }
  createBiquadFilter() { return node({ frequency: new Param(350), Q: new Param(1), detune: new Param() }); }
  createDynamicsCompressor() { return node({ threshold: new Param(), ratio: new Param(), attack: new Param(), release: new Param(), knee: new Param() }); }
  createConvolver() { return node({}); }
  createStereoPanner() { return node({ pan: new Param() }); }
  createOscillator() { return node({ frequency: new Param(440), detune: new Param(), start() {}, stop() {} }); }
  createBuffer(c, n, sr) { if (!(n > 0) || sr < 3000) throw new Error('NotSupportedError: ' + n + ' samples at ' + sr); const d = new Float32Array(Math.min(n, 64)); return { length: n, sampleRate: sr, duration: n / sr, getChannelData: () => ({ length: n, set() {}, fill() {}, __proto__: d }) }; }
  createBufferSource() { const s = node({ playbackRate: new Param(1), start: (t = 0, off = 0) => { time('start', t); time('start', off); if (s.at != null) throw new Error('InvalidStateError: started twice'); if (!s.buffer) throw new Error('started without a recording'); s.at = t; this.log.push(s); }, stop: (t = 0) => { time('stop', t); if (s.at == null) throw new Error('InvalidStateError: cannot call stop without calling start first'); s.end = t; } }); return s; }
  resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); }
}
class Helper {   // makes everything at once: one second of nothing
  constructor(url) { if (!/^data:text\/javascript,/.test(url)) throw new Error('the page only allows helpers from a data: address'); ctx.HELPERS = (ctx.HELPERS || 0) + 1; new vm.Script(decodeURIComponent(url.slice(21))); }
  postMessage([k, o]) { ctx.ORDERS.push(k); if (ctx.LAZY) return; this.onmessage({ data: [k, { length: 72000, __proto__: Float32Array.prototype }, 24000] }); } terminate() {}
}
ctx.ORDERS = []; ctx.AudioContext = Card; ctx.Worker = Helper;

vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const ALL = [...CIRCLE_SONGS.map((s, i) => ['circle ' + (i + 1), s]), ...GUARDIAN_SONGS.map((s, i) => ['guardian ' + (i + 1), s]), ['title', TITLE_SONG], ['stars', STARS_SONG]];

  // ---------- what is written ----------
  ok(CIRCLE_SONGS.length === 9 && GUARDIAN_SONGS.length === 18, 'a song for each circle and each guardian');
  const shapes = new Set();
  for (const [nm, s] of ALL) {
    ok(MODES[s.m] && s.k > 35 && s.k < 60 && s.bpm > 40 && s.bpm < 200, nm + ': key, mode and pace'); ok(s.lv > 0.4 && s.lv < 2, nm + ' has a measured level');
    for (const m of s.mot) ok(m.length === s.bar, nm + ': the motif ' + m + ' fills its bar'); for (const q of s.seq) { ok(q.length === s.ch.length, nm + ': the order ' + q + ' fits the chords'); for (const c of q) ok(s.mot[+c], nm + ': there is a motif ' + c); }
    for (const q of s.p) { for (const i of [].concat(q[0])) ok(!i || SYN.INS[i], nm + ': nobody plays the ' + i); ok(q[1] >= 0 && q[1] <= 3 && Math.abs(q[6]) <= 1, nm + ': layer and seat'); if (q[2] !== 'm' && q[2] !== 'k') ok(q[3].length % s.bar === 0, nm + ': the pattern ' + q[3] + ' fits the bar'); }
    let mel = 0; for (let b = 0; b < s.ch.length * 4; b++) for (const [i, m, at, len, v, pi] of barNotes(s, b)) { ok(m > 20 && m < 100, nm + ': ' + i + ' plays ' + m); ok(at >= 0 && at < s.bar && len > 0 && v > 0 && v < 1, nm + ': a note inside its bar'); if (s.p[pi][1] === 1) mel++; }
    ok(mel > 20, nm + ' has a melody'); shapes.add(s.k + s.m + s.ch + s.mot.join());
    const lay = new Set(s.p.map(q => q[1])); if (nm[0] === 'c') ok(lay.has(2), nm + ' can fight'); if (nm[0] === 'g') ok(lay.has(2) && lay.has(3), nm + ' can fight and rage');
  }
  ok(shapes.size === ALL.length - 0, 'no song is written twice'); const bands = CIRCLE_SONGS.map(s => s.p.filter(q => q[1] < 2).flatMap(q => q[0]).filter(Boolean)); for (let i = 0; i < 9; i++) for (let j = 0; j < i; j++) ok(new Set(bands[i]).size !== new Set([...bands[i], ...bands[j]]).size || new Set(bands[j]).size !== new Set([...bands[i], ...bands[j]]).size, 'circles ' + i + ' and ' + j + ' do not share one band');
  ok(THROATS.length === 18 && new Set(THROATS.map(q => q.f0 + '/' + q.size)).size === 18, 'eighteen different throats'); for (let i = 0; i < 18; i++) for (const w of [0, 1, 2, 3]) { const o = voiceOrder('v|' + i + '|' + w); ok(SYN.letters(o[2]).some(q => q[1] > 0.3 || q[2] > 0.3), 'guardian ' + i + ' has something to say (' + w + ')'); }

  // ---------- what is played ----------
  SFX.unlock(); const D = SFX.desk(); ok(D, 'the desk is there'); const S = BAND.state;
  const nameOf = s => { for (const [k, q] of S().bank) if (q.b === s.buffer) return k; return '?'; };
  function pass(sec, each) { const from = CARD.log.length; for (let t = 0; t < sec; t += 1 / 60) { CARD.currentTime += 1 / 60; if (each) each(); SFX.tick(0); } return CARD.log.slice(from); }
  const seat = s => { const c = S().cur; if (!c) return -1; let n = s.out[0]?.out[0]; for (let i = 0; i < 3 && n; i++) { const l = c.lay.indexOf(n); if (l >= 0) return l; n = n.out[0]; } return -1; };
  const layers = L => { const c = [0, 0, 0, 0]; for (const s of L) { const l = seat(s); if (l >= 0) c[l]++; } return c; };
  const trial = (l, m = 'descent') => { mode = m; goalNext = 'slay'; load(l, 1, 0); st = 'play'; paused = 0; };

  st = 'title'; let L = pass(20); ok(HELPERS === 1, 'one helper is hired'); ok(S().cur.id === 'title' && layers(L)[0] > 10 && layers(L)[1] > 4, 'the title is played'); ok(S().loops.has('wind'), 'with a little wind');
  trial(3); for (const e of en) e.hot = 0; L = pass(20); ok(S().cur.id === 'c0', 'the first circle has its song'); let q = layers(L); ok(q[0] > 10 && q[1] > 3 && !q[2] && !q[3], 'nobody is awake, so nobody drums: ' + q);
  for (const e of en) e.hot = 1; L = pass(12); q = layers(L); ok(q[2] > 6, 'they wake, and the drums come in: ' + q); ok(!q[3], 'but no rage'); en = []; pass(6); q = layers(pass(12)); ok(!q[2] && q[0] > 5, 'the last one falls, and it is quiet again: ' + q);
  const bar = S().cur.bar; trial(4); for (const e of en) e.hot = 0; pass(4); ok(S().cur.id === 'c0' && S().cur.bar >= bar, 'the next trial does not begin the song again');
  paused = 1; pass(1); ok(D.duck.gain.value < 0.5 && D.muf.frequency.value < 2000, 'paused, it goes behind a door'); paused = 0; pass(1); ok(D.duck.gain.value === 1 && D.muf.frequency.value > 9000, 'and comes back');
  st = 'dead'; L = pass(10); q = layers(L); ok(q[0] > 2 && !q[1] && !q[2] && D.muf.frequency.value < 900, 'over the dead only the ground goes on: ' + q); st = 'play'; pass(1); ok(D.muf.frequency.value > 9000, 'until he stands up');
  for (let i = 0; i < 9; i++) { trial(i * 10 + 2); pass(8); ok(S().cur.id === 'c' + i && S().cur.at > 0, 'circle ' + (i + 1) + ' plays'); for (const k in AIRS[i]) ok(S().loops.has(k), 'circle ' + (i + 1) + ': ' + k); ok([...S().loops.keys()].every(k => AIRS[i][k] || S().loops.get(k).off), 'and nothing of the one before'); ok(!FAR[i][0].some(k => !S().bank.has(k)), 'circle ' + (i + 1) + ': what is far away'); }
  { trial(12); pass(5); gust = 0; pass(1); const a = S().loops.get('wind').v; gust = 1; pass(1); ok(S().loops.get('wind').v > a * 2, 'the wind of Lust swells with the gusts'); gust = 0; }

  // ---------- the guardians ----------
  for (let i = 0; i < 18; i++) {
    const l = (i >> 1) * 10 + (i & 1 ? 10 : 5); ORDERS.length = 0; trial(l); if (cerPend) { p.x = cerPend.x + 5; for (let k = 0; k < 30 && cerPend; k++) { p.hp = p.mhp; p.inv = 9; step(); } } const b = en.find(e => e.boss); ok(b && b.bi === i, 'guardian ' + (i + 1) + ' is there');
    let L = pass(1.5); ok(L.some(s => nameOf(s) === 'v|' + i + '|0'), BS[i >> 1][i & 1] + ' says his line'); if (b.eph === 0) { ok(!layers(pass(6))[2], 'he sleeps'); b.eph = 3; }
    L = pass(9); q = layers(L); ok(S().cur.id === 'g' + i && q[0] > 3 && q[1] > 0 && q[2] > 4 && !q[3], BS[i >> 1][i & 1] + ' has a song of his own: ' + q); const slow = S().cur.st;
    b.hp = b.mh * 0.3; b.rg = 1; SFX.phase(); L = pass(9); q = layers(L); ok(q[3] > 2 && S().cur.st < slow, 'and rages: ' + q); ok(L.some(s => nameOf(s) === 'v|' + i + '|2') || CARD.log.slice(-L.length - 3).some(s => nameOf(s) === 'v|' + i + '|2'), 'with a cry');
    let hits = 0; for (let k = 0; k < 24; k++) { const n = CARD.log.length; SFX.telegraph(); hits += CARD.log.slice(n).some(s => nameOf(s) === 'v|' + i + '|3'); pass(0.5); } ok(hits > 1 && hits < 9, 'his blows are heard before they fall, but not each time: ' + hits);
    en = []; const n0 = CARD.log.length; BAND.speak(i, 1); pass(4); L = CARD.log.slice(n0); ok(L.some(s => nameOf(s) === 'v|' + i + '|1'), 'his last words'); ok(L.filter(s => /timp|gong|bell/.test(nameOf(s))).length > 2, 'three chords close it'); ok(!S().cur, 'the song is over'); L = pass(6).map(nameOf).filter(k => k[0] === 'i' && !/chain|coins/.test(k)); ok(!L.length, 'and then there is only the air: ' + L.slice(0, 4)); ok(S().loops.size > 0, 'but there is air');
  }
  trial(90); BAND.speak(17, 0); { pass(0.3); const n = CARD.log.length; SFX.roar(); SFX.telegraph(); ok(!CARD.log.slice(n).some(s => /^v/.test(nameOf(s))), 'nobody shouts across his own line'); }
  st = 'win'; pass(10); ok(S().cur.id === 'stars', 'and at last the stars'); st = 'play';
  ok(S().weight < 80e6, 'the store does not grow for ever: ' + (S().weight / 1e6 | 0) + ' MB'); ok(S().old.length < 4, 'songs that have faded are put away');

  // ---------- blows and steps ----------
  const heard = f => { const n = CARD.log.length; f(); return CARD.log.slice(n).map(nameOf); };
  const MAT = { imp: ['hide', 'plate'], brute: ['flesh', 'plate'], wraith: ['ghost', 'ice'], golden: ['gold', 'gold'] };
  trial(3); for (const t in MAT) for (const v of [0, 1]) { const e = { t, vi: v, x: p.x }; for (let k = 0; k < 3; k++) BAND.want('h|' + matter(e) + '|' + k); pass(0.1); ok(heard(() => SFX.hit(0, 0, e))[0].startsWith('h|' + MAT[t][v] + '|'), t + ' ' + v + ' sounds of ' + MAT[t][v]); }
  ok(new Set(GUARD_SKIN).size >= 7, 'the guardians are made of many things'); for (const m of [...GUARD_SKIN, ...Object.values(SKIN)]) ok(SYN.BLOW[m], 'there is a blow on ' + m); for (const f of [...FLOOR, ...LEDGE_FLOOR, ...ARENA_FLOOR]) ok(SYN.STEP[f], 'there is a step on ' + f);
  const seen = new Set(); for (let i = 0; i < 9; i++) { trial(i * 10 + 3); pass(0.2); p.onL = null; const k = heard(() => BAND.step())[0]; ok(k && k.startsWith('s|' + FLOOR[i] + '|'), 'circle ' + (i + 1) + ' underfoot: ' + k); seen.add(k.split('|')[1]); } ok(seen.size === 9, 'nine floors, nine sounds');
  { trial(3); pass(0.2); let last = ''; for (let k = 0; k < 40; k++) { const h = heard(() => BAND.step())[0]; ok(h !== last, 'no two steps alike in a row'); last = h; } }

  // ---------- when it is not ready, or not allowed ----------
  LAZY = 1; { const n = CARD.log.length; SFX.hit(1, 1, { t: 'nobody', x: 0 }); BAND.speak(3, 0); BAND.play('h|wood|7'); pass(1); ok(S().line.length + S().making.size > 0, 'it is ordered'); ok(S().making.size <= 2, 'two at a time'); }
  { S().line.length = 0; BAND.want('i|harp|44', 3); BAND.want('a|roll2', 2); BAND.want('h|bone|9', 0); ok(S().line[0][0] === 'h|bone|9' && S().line[2][0] === 'i|harp|44', 'the most urgent comes first'); BAND.want('i|harp|44', 0); ok(S().line.length === 3 && S().line[1][0] === 'i|harp|44', 'and an order can become urgent'); S().line.length = 0; }
  const d0 = R1 => 0; { let n = 0; const keep = rng; rng = () => { n++; return 0.5; }; pass(3); BAND.step(); BAND.blow(null, 1); rng = keep; ok(!n, 'the sound never touches the dice of the game'); }
  CARD.state = 'suspended'; { const n = CARD.log.length; ok(!SFX.desk() && SFX.desk(1), 'asleep, nobody plays'); BAND.step(); BAND.speak(0, 0); SFX.tick(1); ok(CARD.log.length === n, 'and nothing is started'); }
}`, ctx, { filename: 'score-test' });
console.log('Score and players -> ok');
