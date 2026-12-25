// Controllers, keys and prompts: which button does what, that nothing is ever left without one, that a menu can be used without a mouse,
// that a held button does not leak from a menu into the game, and that blows are felt.
const { vm, ctx, getEl } = require('./harness.cjs');
vm.runInContext(`
  const ok = (c, m) => { if (!c) throw new Error(m || 'failed'); };
  let calls = [], GP = null;
  const fakePad = (id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)') => ({ id, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    vibrationActuator: { playEffect(k, o) { calls.push(o); return Promise.resolve(); } } });
  navigator.getGamepads = () => [null, GP];
  const B = (i, on) => { GP.buttons[i].pressed = !!on; GP.buttons[i].value = on ? 1 : 0; }, poll = (k = 1) => { for (let i = 0; i < k; i++) pollGamepad(); };
  const tapB = i => { B(i, 1); poll(); B(i, 0); poll(); }, wipe = () => { for (const k in P) delete P[k]; };
  const code = a => SET.keys[a] || DEF_KEYS[a];
  const play = (l = 2) => { M.hidden = PR.hidden = TITLE.hidden = MODAL.hidden = true; modalMode = null; paused = 0; mode = 'descent'; st = 'play'; diff = 'normal'; sv = 90; load(l, 1, 1); trans = 0; scene = null; ban = 0; wipe(); for (const k in K) K[k] = 0; };

  // --- names ---
  SET.keys = { ...DEF_KEYS }; actKeys = {}; setHands('key');
  ok(cap('atk') === 'J' && cap('jump') === 'Space' && cap('pause') === 'Esc' && cap('left') === 'A', 'keys by their names: ' + [cap('atk'), cap('jump'), cap('pause')]);
  keyMap = new Map([['KeyZ', 'y'], ['KeyJ', 'j']]); ok(keyCap('KeyZ') === 'Y' && keyCap('KeyQ') === 'Q' && keyCap('Digit3') === '3' && keyCap('ArrowUp') === '↑' && keyCap('Numpad4') === 'NUM 4', 'what is printed on the keyboard counts'); keyMap = null;
  ok(mashAsk() === 'Mash J', mashAsk()); SET.mash = 1; ok(mashAsk() === 'Hold J', 'held instead of tapped'); SET.mash = 0;

  // --- a controller is found, and its make ---
  play(); GP = fakePad(); poll(); ok(padId && padFam === 'x' && hands === 'key', 'connected, but not yet used'); tapB(0); ok(hands === 'pad' && cap('jump') === 'A' && cap('atk') === 'X' && cap('parry') === 'LB' && cap('pause') === 'Menu', 'its buttons are named');
  GP = fakePad('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'); poll(); ok(padFam === 's' && cap('jump') === '✕' && cap('parry') === 'L1' && cap('pause') === 'Options', 'PlayStation');
  GP = fakePad('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'); poll(); ok(padFam === 'n' && cap('jump') === 'B' && cap('atk') === 'Y' && padYes() === 1, 'Nintendo: A lies on the right');
  GP = fakePad(); poll();

  // --- in the game ---
  play(); poll(); B(2, 1); poll(); ok(P[code('atk')] === 1 && K[code('atk')] === 1, 'X strikes'); wipe(); poll(3); ok(!P[code('atk')] && K[code('atk')], 'held is not pressed again'); B(2, 0); poll(); ok(!K[code('atk')], 'let go');
  B(5, 1); poll(); ok(P[code('atk')], 'and so does RB'); B(5, 0); poll(); wipe();
  GP.axes[0] = 0.8; poll(); ok(K[code('right')] && !K[code('left')], 'the stick walks'); GP.axes[0] = 0.1; poll(); ok(!K[code('right')], 'and stops'); B(14, 1); poll(); ok(K[code('left')], 'the cross walks too'); B(14, 0); poll();
  { const x0 = p.x; GP.axes[0] = 1; for (let i = 0; i < 40; i++) { poll(); step(); } ok(p.x > x0 + 20, 'Dante goes there'); GP.axes[0] = 0; poll(); }
  // the keyboard is not disturbed by a controller that lies on the table
  tk(code('right'), 1); poll(3); ok(K[code('right')], 'a key held stays held'); tk(code('right'), 0);

  // --- the menu opens and closes with the same button, although the game stands still meanwhile ---
  play(); tapB(9); ok(paused === 1 && !M.hidden, 'the menu button opens it'); tapB(9); ok(!paused && M.hidden, 'and closes it');
  tapB(9); tapB(1); ok(!paused && M.hidden, 'B goes back'); ok(!P[code('roll')] && !K[code('roll')], 'and does not roll');
  tapB(9); B(1, 1); poll(); ok(!paused, ''); poll(5); ok(!K[code('roll')], 'a button still held from the menu does nothing in the game'); B(1, 0); poll(); B(1, 1); poll(); ok(K[code('roll')], 'until it has been let go'); B(1, 0); poll(); wipe();
  // held when a menu opens: released for the game
  play(); GP.axes[0] = 1; poll(); ok(K[code('right')], ''); menu(1); poll(); ok(!K[code('right')], 'no key stays down behind a menu'); menu(0); GP.axes[0] = 0; poll();
  // bag and Book
  play(); inv = []; invAdd('book', 1); va = 1; GP.axes[3] = 1; poll(); ok(modalMode === 'inv', 'the right stick down opens the pack: ' + modalMode); GP.axes[3] = 0; poll(); tapB(1); ok(!modalMode && MODAL.hidden, 'B closes it');
  // pulled out: the game waits
  play(); GP.axes[0] = 1; poll(); GP = null; poll(); ok(paused === 1 && !K[code('right')] && !padId, 'a lost controller pauses the game'); menu(0); GP = fakePad(); poll(); tapB(3); wipe();

  // --- buttons can be changed, and none is lost ---
  const all = () => Object.keys(PAD_DEF).every(a => padOf(a).length > 0), owners = i => Object.keys(PAD_DEF).filter(a => padOf(a).includes(i));
  SET.pad = {}; tb = 3; menu(1); padBind = 'jump'; padBindT = 100; poll(); tapB(2); ok(!padBind && padOf('jump')[0] === 2 && padOf('jump').length === 1, 'jump lies on X now'); ok(padOf('atk').length === 1 && padOf('atk')[0] === 5 && all(), 'attack keeps RB');
  padBind = 'use'; padBindT = 100; tapB(5); ok(padOf('use')[0] === 5 && padOf('atk')[0] === 3 && all(), 'the two change places: ' + JSON.stringify(SET.pad)); ok(owners(5).length === 1 && owners(3).length === 1, 'one button, one action');
  padBind = 'parry'; padBindT = 3; poll(6); ok(!padBind && padOf('parry')[0] === 4, 'waiting ends by itself'); menu(0);
  { const rnd = (() => { let s = 5; return n => (s = (s * 1103515245 + 12345) % 2147483648) % n; })(), acts = Object.keys(PAD_DEF); SET.pad = {}; for (let i = 0; i < 400; i++) { padBind = acts[rnd(acts.length)]; padBindTo(rnd(21)); ok(all(), 'nothing is left without a button'); for (let b = 0; b < 21; b++) ok(owners(b).length < 2, 'two actions on one button after ' + i); } SET.pad = {}; }

  // --- keys can be changed the same way ---
  menu(1); K_REBIND = 'atk'; onkeydown({ code: 'KeyK', preventDefault() {} }); ok(SET.keys.atk === 'KeyK' && SET.keys.roll === 'KeyJ' && !K_REBIND, 'attack and roll change places');
  K_REBIND = 'atk'; onkeydown({ code: 'Escape', preventDefault() {} }); ok(SET.keys.atk === 'KeyK' && !K_REBIND && SET.keys.pause === 'Escape', 'Escape changes nothing');
  K_REBIND = 'heal'; onkeydown({ code: 'KeyZ', preventDefault() {} }); ok(!actCodes('atk').includes('KeyZ') && actCodes('heal').includes('KeyZ'), 'a key that is needed elsewhere is no second key any more'); 
  ok(new Set(Object.values(SET.keys)).size === Object.keys(DEF_KEYS).length, 'no key is given twice'); SET.keys = { ...DEF_KEYS }; saveSet(); ok(actCodes('atk').includes('KeyZ'), 'and it comes back'); menu(0);

  // --- a key while a menu is open is not for the game ---
  play(); wipe(); menu(1); onkeydown({ code: code('atk'), preventDefault() {} }); ok(!P[code('atk')], 'no blow behind the menu'); onkeydown({ code: 'Escape', preventDefault() {} }); ok(M.hidden && !paused, 'Escape closes it'); onkeydown({ code: code('atk'), preventDefault() {} }); ok(P[code('atk')], 'now it strikes'); onkeyup({ code: code('atk') });
  onkeydown({ code: 'KeyP', preventDefault() {} }); ok(paused, 'P still pauses'); onkeydown({ code: 'KeyP', preventDefault() {}, repeat: true }); ok(paused, 'held, it does not flicker'); menu(0);

  // --- held fast: tapping or holding ---
  { const e = { x: 0 }; let taps = 0; play(); SET.mash = 0; K[code('atk')] = 1; wipe(); for (let i = 0; i < 80; i++) { simT++; if (tapped()) taps++; } ok(taps === 0, 'holding is not tapping'); SET.mash = 1; for (let i = 0; i < 80; i++) { simT++; if (tapped()) taps++; } ok(taps === 10, 'unless he has chosen so: ' + taps + ' in 80 steps'); SET.mash = 0; K[code('atk')] = 0; }

  // --- what is felt ---
  const T0 = Date.now(); let now = T0; performance.now = () => now; const later = ms => { now += ms; };
  play(); setHands('pad'); SET.rumble = 1; calls = []; later(5000); rumble(1, 0.5, 300); ok(calls.length === 1 && calls[0].strongMagnitude === 1 && calls[0].duration === 300, 'a heavy blow'); later(50); rumble(0.1, 0.2, 40); ok(calls.length === 1, 'a light one does not cut it short'); later(400); rumble(0.1, 0.2, 40); ok(calls.length === 2, 'afterwards it is felt');
  later(5000); SET.rumble = 0.5; calls = []; rumble(1, 1, 200); ok(calls[0].strongMagnitude === 0.5, 'as strong as he likes it'); SET.rumble = 0; later(5000); calls = []; rumble(1, 1, 200); ok(!calls.length, 'or not at all'); SET.rumble = 1;
  setHands('key'); later(5000); rumble(1, 1, 200); ok(!calls.length, 'a controller on the table does not hum'); setHands('pad');
  later(5000); calls = []; p.hp = p.mhp; p.inv = 0; p.parry = 0; p.guard = 0; p.roll = 0; hurt(20, 1); ok(calls.length === 1 && calls[0].strongMagnitude > 0.5, 'being hit is felt'); later(5000); calls = []; p.hp = p.mhp; p.inv = 0; p.parry = 8; p.pAge = 1; hurt(20, 1); ok(calls.length >= 1, 'a parry is felt');
  later(5000); calls = []; sh = 0; feelShake(); sh = 12; feelShake(); ok(calls.length === 1, 'and so is the ground'); later(5000); sh = 11; feelShake(); ok(calls.length === 1, 'but not all the while');

  // --- every prompt can be drawn for every kind of hands ---
  for (const h of ['key', 'pad', 'touch']) for (const f of ['x', 's', 'n']) for (const t of [1, 1.15, 1.3]) { setHands(h); padFam = f; SET.text = t; for (const a of Object.keys(ACT_N)) { ok(cap(a) && cap(a) !== '?' && !/undefined/.test(cap(a)), h + f + a); drawCap(a, 10, 10, 11); } drawAsk('use', 'Finish', 100, 100); draw(); }
  SET.text = 1; for (const h of ['key', 'pad', 'touch']) { setHands(h); ok(!/undefined|NaN|\\?</.test(helpHTML() + sett()), 'help and settings for ' + h); }
  console.log('PASS pad');
`, ctx);
// A phone shakes only for an app that says so in its manifest.
if (!/<uses-permission android:name="android\.permission\.VIBRATE"/.test(require('fs').readFileSync(require('path').join(__dirname, '../android/app/src/main/AndroidManifest.xml'), 'utf8'))) throw new Error('the Android app may not vibrate');
