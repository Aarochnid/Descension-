// The page's own start: the loading screen must close, the title must follow, and the game's loop must run on real key presses.
// (Every other suite calls the simulation directly, so none of them would notice a page that never gets past its loading screen.)
const { vm, ctx, rafs, timers, getEl, assert, readSrc, files } = require('./harness.cjs');
const run = c => vm.runInContext(c, ctx);
let now = 1000;
const frame = () => { const q = rafs.splice(0); now += 1000 / 60; for (const f of q) f(now); return q.length; };

// ---- the loading screen ----
let out = 0, gone = 0;
const ld = getEl('ld'); ld.classList.add = c => { if (c === 'out') out = 1; }; ld.remove = () => { gone = 1; };
const jobs = run('LT.length'); assert(jobs > 100, 'the loader paints the common figures');
let n = 0; while (!out && n < 2000) { frame(); n++; }
assert(out, 'the loading screen fades once everything is painted');
for (const f of timers.splice(0)) f();
assert(gone, 'and is taken away');
assert.equal(run('li'), jobs, 'every picture on the list was painted');
assert.equal(run('TITLE.hidden'), false, 'the title is on screen');
console.log(`loading: ${jobs} pictures in ${n} frames, then the title -> ok`);

// ---- the loop and the keyboard ----
run(`SET.autoPause = 0; mode = 'descent'; load(1, 1); paused = 0; window.QQ = [p.x, simT]; onkeydown({ code: SET.keys.right, preventDefault() {} });`);
for (let i = 0; i < 90; i++) assert(frame() > 0, 'the loop asks for its next frame');
const [x0, t0, x1, t1] = run('[...QQ, p.x, simT]');
assert(t1 - t0 >= 85 && t1 - t0 <= 95, `90 frames are 90 steps (${t1 - t0})`);
assert(x1 > x0 + 120, `holding the key moves him (${(x1 - x0) | 0} px)`);
run(`onkeyup({ code: SET.keys.right }); onkeydown({ code: SET.keys.pause || 'Escape', preventDefault() {} });`);
const s0 = run('simT'); for (let i = 0; i < 20; i++) frame();
assert.equal(run('simT'), s0, 'the pause key stops the world');
run(`onkeydown({ code: SET.keys.pause || 'Escape', preventDefault() {} });`); for (let i = 0; i < 20; i++) frame();
assert(run('simT') > s0, 'and starts it again');
console.log('loop, keyboard and pause -> ok');

// ---- nothing in the page asks for a file that is no longer built ----
const all = files.map(readSrc).join('\n');
for (const dead of ['atlOK', 'ATLSRC', 'ATL.']) assert(!all.includes(dead), dead + ' belongs to the picture atlas, which is not part of the game any more');
console.log('PASS page');
