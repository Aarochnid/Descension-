// Comfort: size of the text, colours for eyes that see some of them only weakly, a slower game, held instead of tapped buttons. None of it may change what
// happens in the game, and all of it has to be found in the settings.
const { vm, ctx, rafs, timers, getEl, assert, readSrc } = require('./harness.cjs');
const run = c => vm.runInContext(c, ctx);

// ---- the colours: three matrices in template.html ----
const html = readSrc('template.html'), eyes = {};
for (const [, i, v] of html.matchAll(/<filter id="eye(\d)" color-interpolation-filters="linearRGB"><feColorMatrix values="([^"]+)"/g)) eyes[i] = v.trim().split(/\s+/).map(Number);
assert.deepEqual(Object.keys(eyes), ['1', '2', '3'], 'one for red, one for green, one for blue');
for (const i in eyes) {
  const M = eyes[i]; assert.equal(M.length, 20); assert.deepEqual(M.slice(15), [0, 0, 0, 1, 0], 'nothing becomes transparent');
  for (let r = 0; r < 3; r++) { assert(Math.abs(M[r * 5] + M[r * 5 + 1] + M[r * 5 + 2] - 1) < 1e-9, `eye${i}: grey stays grey`); assert.equal(M[r * 5 + 3] + M[r * 5 + 4], 0); }
}
// How such an eye sees a colour (Machado, Oliveira, Fernandes 2009, severity 1), and how far apart two of them are for it (OKLab x 100).
const SIM = {
  1: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  2: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  3: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]
};
const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), hex = h => [1, 3, 5].map(i => lin(parseInt(h.substr(i, 2), 16) / 255));
const mul = (M, c) => M.map(r => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]), clip = c => c.map(v => Math.min(1, Math.max(0, v)));
const lab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const far = (a, b) => { const u = lab(a), v = lab(b); return 100 * Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); };
const PAIRS = [   // what must never be taken for one another: a warning and the ground it lies on, poison and blood, a hand to help and one that strikes
  ['#ff4040', '#8a9a2a'], ['#ff7048', '#5a6a5c'], ['#ff7048', '#a8782c'], ['#ff4040', '#5a2a1c'], ['#ff4040', '#6a1c18'], ['#ff7048', '#2c6a5c'], ['#c8202a', '#5a5a20'], ['#c8202a', '#7a8830'], ['#ffe07a', '#b8cc58'], ['#ff7a26', '#e0b030'],
  ['#ff7a26', '#a6b03a'], ['#ff7ab8', '#9ad8ff'], ['#d4488a', '#9a5ae0'], ['#3ad0c0', '#9ad8ff'], ['#a11a1a', '#2a1a10'], ['#7de07d', '#ee5555'], ['#9ad65a', '#9ad8ff'], ['#8ad070', '#7ab0e0'], ['#ffe07a', '#ffc4de'], ['#9af0d0', '#d8f4ff']
].map(q => q.map(hex));
for (const i of [1, 2, 3]) {
  const M = [0, 1, 2].map(r => eyes[i].slice(r * 5, r * 5 + 3)), see = c => clip(mul(SIM[i], c)), short = d => d.filter(([now, full]) => now < Math.min(7.4, full - 12)).length;
  const before = PAIRS.map(([a, b]) => [far(see(a), see(b)), far(a, b)]), after = PAIRS.map(([a, b]) => [far(see(clip(mul(M, a))), see(clip(mul(M, b)))), far(a, b)]);
  assert.equal(short(after), 0, `eye${i}: every pair can be told apart: ` + after.map(q => q[0].toFixed(1)).join(' ')); assert(Math.min(...after.map(q => q[0])) > Math.min(...before.map(q => q[0])), `eye${i}: the closest pair moves apart`);
  if (i < 3) assert(short(before) > 0, 'without it some could not');
}
console.log('colours: grey stays grey, every signal can be told from its ground -> ok');

// ---- the page gets what is chosen ----
const css = {}; ctx.CSS_SET = (k, v) => { css[k] = v; };
run(`document.documentElement.style.setProperty = CSS_SET;`);
for (const [k, v, prop, want] of [['eyes', 0, '--eyes', 'none'], ['eyes', 2, '--eyes', 'url(#eye2)'], ['text', 1.3, '--txt', '1.3'], ['text', 1, '--txt', '1']]) { run(`SET.${k} = ${v}; ap();`); assert.equal(css[prop], want, k + ' ' + v); }
assert(/#c, \.eyes i \{ filter: var\(--eyes\); \}/.test(readSrc('styles.css')), 'the filter lies on the picture and on the samples in the settings');
run(`SET.eyes = 0; ap();`);
const page = run('sett()');
for (const k of ['speed', 'mash', 'teach', 'text', 'eyes']) assert(page.includes(`data-ch="${k}"`), k + ' is on the settings page');

// ---- text ----
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  for (const [t, a, b] of [[1, 'bold 10px Cinzel', '10px'], [1.15, 'bold 11.5px Cinzel', '11.5px'], [1.3, 'bold 13px Cinzel', '13px']]) { SET.text = t; ok(FONT(10, 1).startsWith(a) && READ(10).startsWith(b), t + ': ' + FONT(10, 1)); grow(0, 0, () => { ok(READ(10).startsWith('10px'), 'what is drawn larger as a whole is not made larger twice'); grow(5, 5, () => ok(TS() === 1, '')); }); ok(TS() === t && grown === 0, 'and afterwards it is as before'); }
  // a fight, a guardian, a death and every kind of notice, at every size
  for (const t of [1, 1.15, 1.3]) for (const l of [3, 35, 60]) { SET.text = t; mode = 'descent'; load(l, 1, 1); st = 'play'; paused = 0; say('He who would pass must first be weighed, and nobody has yet been found light enough for the gate.'); p.brn = p.psn = p.stun = 60; toastCur = { n: 'A name', d: 'What was done for it, told in rather more words than will fit on a single line.' }; toastT = 99; drawTicks = 1; for (let i = 0; i < 4; i++) { step(); draw(); } st = 'dead'; draw(); st = 'play'; ok(grown === 0, 'nothing stays enlarged'); }
  SET.text = 1; p.brn = p.psn = p.stun = 0; toastCur = null; toastT = 0;
}`, ctx, { filename: 'comfort-test' });
console.log('text: three sizes, never enlarged twice -> ok');

// ---- speed: only the fight is slower ----
let now = 1000;
const frame = () => { const q = rafs.splice(0); now += 1000 / 60; for (const f of q) f(now); };
let n = 0; const ld = getEl('ld'); let out = 0; ld.classList.add = c => { if (c === 'out') out = 1; }; while (!out && n++ < 2000) frame(); for (const f of timers.splice(0)) f();
const steps = (frames, what) => { const a = run(what); for (let i = 0; i < frames; i++) frame(); return run(what) - a; };
run(`SET.autoPause = 0; mode = 'descent'; load(1, 1, 1); st = 'play'; paused = 0; trans = 0; hitstop = 0;`);
for (const [v, lo, hi] of [[1, 118, 122], [0.8, 94, 98], [0.5, 58, 62]]) { run(`SET.speed = ${v}; p.hp = p.mhp; en = [];`); const k = steps(120, 'simT'); assert(k >= lo && k <= hi, `at ${v} two seconds are ${k} steps`); }
run(`SET.speed = 0.5; playScene([{ T: 9999, say: 'x', paint() {}, draw() {} }], () => {});`);
{ let i = 0; while (!run('!!scene') && i++ < 60) frame(); assert(run('!!scene')); const k = steps(60, 'scene.t'); assert(k >= 57, 'the story is told at its own speed: ' + k); run('sceneOff(); trans = 0; transNext = null;'); }
run(`load(1, 1, 1); paused = 1;`); assert.equal(steps(30, 'simT'), 0, 'and paused is paused');
console.log('speed: 120, 96 and 60 steps in two seconds, scenes at full speed -> ok');

// ---- the Daily Descent may be played more slowly, and says so ----
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); }, k = '2026-12-25';
  const play = speeds => { paused = 0; dailyStart(k); trans = 0; for (const v of speeds) { SET.speed = v; for (let i = 0; i < 5; i++) { st = 'play'; hitstop = 0; step(); } } dailyAdd(1000); const s = daily.s; dailyEnd(0); return s; };
  delete DAILY.days[k]; SET.speed = 1; const a = play([1, 1]); ok(a > 0 && !DAILY.days[k].v && !dayText(k).includes('speed'), 'at full speed there is nothing to say: ' + dayText(k)); closeModal();
  delete DAILY.days[k]; play([1, 0.7, 1]); ok(DAILY.days[k].v === 0.7, 'the slowest moment counts'); ok(dayText(k).split('\\n')[1].includes('at 70% speed'), dayText(k)); ok(MODAL.innerHTML.includes('Played at 70% speed'), 'the result says it as well'); closeModal();
  SET.speed = 1; DAILY.days[k].s = 1; play([1]); ok(!DAILY.days[k].v && !dayText(k).includes('speed'), 'a better one at full speed takes its place'); closeModal(); openDailyModal(); closeModal();
}`, ctx, { filename: 'comfort-test' });
console.log('daily: a slower speed is written beside the score -> ok');
console.log('PASS comfort');
