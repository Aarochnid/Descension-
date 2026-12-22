const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

const root = path.resolve(__dirname, '..');
const readSrc = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// Minimal DOM & Canvas mock for headless simulation
function makeCtx() {
  return {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left',
    lineCap: 'butt', lineJoin: 'miter', globalCompositeOperation: 'source-over', imageSmoothingEnabled: false,
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, setTransform() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    fill() {}, stroke() {}, fillText() {}, drawImage() {}, rect() {}, clip() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    getImageData() { return { data: new Uint8ClampedArray(128 * 128 * 4) }; },
    putImageData() {}
  };
}

function makeEl(id) {
  const el = {
    id, hidden: false, textContent: '', innerHTML: '', value: 'extreme',
    style: { setProperty() {}, width: '' },
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    querySelector() { return makeEl('sub'); },
    querySelectorAll() { return []; },
    addEventListener() {},
    remove() {},
    getContext() { return makeCtx(); },
    getBoundingClientRect() { return { left: 0, width: 168 }; }
  };
  return el;
}

const elements = new Map();
const getEl = id => {
  if (!elements.has(id)) elements.set(id, makeEl(id));
  return elements.get(id);
};

const store = new Map();
const sandbox = {
  console, Math, Date, JSON, Array, Object, Set, Map, Number, String, Boolean, Error, Uint8Array,
  isFinite,
  performance: { now: () => Date.now() },
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  },
  document: {
    hidden: false,
    body: makeEl('body'),
    documentElement: makeEl('html'),
    getElementById: getEl,
    createElement: tag => makeEl(tag),
    querySelectorAll: () => [],
    addEventListener() {}
  },
  navigator: { getGamepads: () => [], vibrate: () => {} },
  addEventListener() {},
  requestAnimationFrame() {},
  setTimeout: () => 0,
  prompt: () => '',
  alert: () => {}
};
sandbox.window = sandbox;
sandbox.self = sandbox;

const ctx = vm.createContext(sandbox);
const files = ['data.js', 'audio.js', 'atlas.js', 'sprites.js', 'engine.js', 'minos.js', 'cerberus.js', 'plutus.js', 'furies.js', 'geryon.js', 'malacoda.js', 'antaeus.js', 'lucifer.js', 'npart.js', 'dante.js', 'npcs.js', 'relic.js', 'lore.js', 'loot.js', 'violence.js', 'loadout.js', 'pilgrim.js', 'terrain.js', 'render.js', 'ui.js'];
for (const f of files) {
  vm.runInContext(readSrc(f), ctx, { filename: f });
}
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)



vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; if (fn) fn(i); step(); } };
  const fresh = (lvl) => { diff = 'normal'; mode = 'descent'; endless = null; load(lvl || 2, 1, 0); en = []; pj = []; portals = []; qm = 0; dr = []; p.hp = p.mhp; p.inv = 0; p.buff = {}; inv = []; };

  // ---- 200 HP, no wandering Virgil ----
  fresh(2); ok(p.mhp === 200, 'max HP is 200: ' + p.mhp);
  va = 1; vp = [[2, 3], [2], [2], [2], [2], [2], [2], [2], [2]]; for (let l = 1; l <= 90; l++) { load(l, 1, 0); ok(vg === null, 'Virgil does not appear at ' + l); }
  va = 0;

  // ---- inventory ----
  fresh(2);
  inv = [];
  ok(invAdd('m:imp:0', 25) && invCount('m:imp:0') === 25 && inv.length === 2, 'stacks of 20 split: ' + inv.length);
  inv = []; for (let i = 0; i < 15; i++) ok(invAdd('m:wraith:' + (i % 3), 20) || i >= 3, 'fill ' + i);
  inv = [];
  const ids = []; for (const t of Object.keys(MAT_DEF)) for (let k = 0; k < MAT_DEF[t].m.length; k++) ids.push('m:' + t + ':' + k);
  for (let i = 0; i < 15; i++) ok(invAdd(ids[i], 1), 'slot ' + i);
  ok(inv.length === 15 && !invAdd(ids[20], 1), 'inventory holds 15 slots and refuses more');
  ok(invAdd(ids[0], 1) , 'but existing stacks still accept items');
  inv = []; invAdd('book', 1); ok(inv.length === 1 && hasBook(), 'the book takes one slot');
  ok(!invAdd('book', 1), 'only one book');
  console.log('Inventory -> ok');

  // ---- drops ----
  fresh(2); let got = {};
  for (let i = 0; i < 600; i++) { dr = []; const e = sp('imp', 200, 0, 0); en = []; kill(e); for (const d of dr) if (d.it) got[d.it] = (got[d.it] || 0) + 1; }
  ok(got['m:imp:0'] > 80 && got['m:imp:0'] < 260, 'imp part ~28%: ' + got['m:imp:0']);
  ok(got['s_heart'] > 50 && got['s_heart'] < 140, "Imp's Heart ~15%: " + got['s_heart']);
  ok(!got['m:imp:3'], 'default foes have no unique material');
  for (const [t, sp1] of [['brute', 's_spine'], ['wraith', 's_eye']]) { let c = 0; for (let i = 0; i < 600; i++) { dr = []; const e = sp(t, 200, 0, 0); en = []; kill(e); if (dr.some(d => d.it === sp1)) c++; } ok(c > 50 && c < 140, sp1 + ' ~15%: ' + c); }
  let uniq = 0, orb = 0; for (let i = 0; i < 1500; i++) { dr = []; const e = sp('illusionist', 200, 0, 0); en = []; kill(e); if (dr.some(d => d.it === 'orb')) orb++; if (dr.some(d => d.it === 'm:illusionist:3')) uniq++; }
  ok(orb > 30 && orb < 100, 'Blue Orb ~4%: ' + orb); ok(uniq > 40, 'Illusionist unique material drops');
  for (const t of NP_KEYS) { let any = 0; for (let i = 0; i < 300; i++) { dr = []; const e = sp(t, 200, -1, 0); en = []; kill(e); if (dr.some(d => d.it && d.it.startsWith('m:' + t))) any = 1; } ok(any, t + ' drops its own materials'); }
  // pickup
  fresh(2); dr = [{ x: p.x, it: 'm:imp:1' }]; run(3); ok(invCount('m:imp:1') === 1 && !dr.some(d => d.it), 'items are picked up by walking over them');
  inv = []; for (let i = 0; i < 15; i++) invAdd(ids[i], 1); dr = [{ x: p.x, it: 'm:wrath:2' }]; run(5); ok(dr.some(d => d.it) && invCount('m:wrath:2') === 0, 'a full pack leaves the drop on the floor');
  console.log('Drops -> ok');

  // ---- health orbs stop once the book is owned ----
  fresh(2); let orbs = 0; for (let i = 0; i < 200; i++) { dr = []; const e = sp('imp', 200, 0, 1); en = []; kill(e); if (dr.some(d => d.o)) orbs++; } ok(orbs > 150, 'orbs drop before the book');
  invAdd('book', 1); orbs = 0; for (let i = 0; i < 200; i++) { dr = []; const e = sp('imp', 200, 0, 1); en = []; kill(e); if (dr.some(d => d.o)) orbs++; } ok(orbs === 0, 'no orbs after the book');
  console.log('Orbs -> ok');

  // ---- crafting, brewing, selling ----
  fresh(2); invAdd('book', 1);
  invAdd('m:imp:1', 2); ok(canCraft(FLASK.f_heal1.need) && brew('f_heal1') && invCount('f_heal1') === 1 && invCount('m:imp:1') === 0, 'brew a Lesser Healing Flask');
  p.hp = 50; ok(flaskUse('f_heal1') && p.hp === 110 && invCount('f_heal1') === 0, 'it heals 60: ' + p.hp);
  invAdd('m:brute:0', 3); ok(brew('f_iron') && flaskUse('f_iron') && p.buff.iron > 0, 'Ironhide buff');
  p.hp = 200; p.inv = 0; hurt(100, 1); ok(p.hp === 130, 'Ironhide cuts damage taken by 30%: ' + p.hp);
  invAdd('m:brute:0', 2); invAdd('m:wraith:2', 1); brew('f_fury'); flaskUse('f_fury'); ok(buffOn('fury'), 'Fury');
  const e1 = sp('brute', 300, 0, 0); const h0 = e1.hp; hit(e1, 10, false); const dealt = h0 - e1.hp; en = [e1]; e1.hp = e1.mh = 9999; const h1 = e1.hp; hit(e1, 10, false); ok(h1 - e1.hp >= 12, 'Fury raises damage: ' + (h1 - e1.hp));
  invAdd('m:imp:2', 2); invAdd('m:imp:0', 1); ok(brew('f_ward') === 0, 'Warding needs 2 parts'); invAdd('m:imp:0', 1); ok(brew('f_ward') && flaskUse('f_ward'), 'Warding brewed');
  p.psn = 200; p.acid = 100; p.brn = 100; hitstop = 0; run(12); ok(p.psn === 0 && p.acid === 0 && p.brn === 0, 'Warding clears poison, acid and burning ' + [p.psn, p.acid, p.brn, JSON.stringify(p.buff)]);
  p.buff = {}; invAdd('m:imp:1', 3); invAdd('m:imp:2', 2); ok(brew('f_heal2'), 'Greater Healing'); p.hp = 10; flaskUse('f_heal2'); ok(p.hp === 140, 'Greater heals 130');
  p.hp = 20; invAdd('f_heal1', 1); quickHeal(); ok(p.hp > 20 && invCount('f_heal1') === 0, 'F quick-heals');
  inv = []; invAdd('m:imp:0', 3); invAdd('m:succubus:3', 1); const g0 = p.gd; sellItem('m:imp:0', 2); ok(p.gd - g0 === 2 * itemDef('m:imp:0').v, 'selling pays'); sellItem('m:succubus:3', 1); ok(p.gd - g0 > 2 * 4 + 20, 'unique materials pay more'); ok(!sellItem('s_heart', 1), 'key items cannot be sold');
  invAdd('f_heal1', 1); invAdd('m:imp:0', 1); invAdd('m:imp:1', 1); invAdd('m:imp:2', 1); inv = inv.filter(s => s.id !== 'f_heal1'); ok(true, 'ok');
  fresh(2); invAdd('m:gorgon:3', 1); invAdd('m:imp:0', 2); ok(brew('f_fort') && flaskUse('f_fort') && buffOn('fort'), 'Fortune needs a unique material');
  fresh(2); invAdd('m:imp:2', 2); invAdd('m:imp:0', 1); invAdd('f_heal1', 0); ok(brew('f_clean') && flaskUse('f_clean'), 'Cleansing');
  fresh(2); invAdd('m:imp:2', 2); invAdd('m:imp:1', 1); ok(brew('f_haste') && flaskUse('f_haste') && buffOn('haste'), 'Haste');
  p.buff = {}; run(1); fresh(2); invAdd('m:imp:0', 3); brew('f_iron'); flaskUse('f_iron'); for (let i = 0; i < 45 * 60 + 5; i++) lootTick(); ok(!buffOn('iron'), 'buffs expire after 45 s');
  console.log('Crafting, flasks and selling -> ok');

  // ---- Portal Staff ----
  fresh(2); ok(!craftStaff(), 'the staff needs its three parts'); invAdd('s_heart', 1); invAdd('s_spine', 1); invAdd('s_eye', 1);
  ok(craftStaff() && invCount('staff') === 1 && !invCount('s_heart') && !invCount('s_spine') && !invCount('s_eye'), 'the Echo crafts the staff from heart + spine + eye');
  ok(inv.find(s => s.id === 'staff').ch === 3, 'three charges');
  staffUse(); ok(epor && inv.find(s => s.id === 'staff').ch === 2, 'using the staff opens a portal'); epor = null;
  staffUse(); epor = null; staffUse(); ok(!invCount('staff'), 'the staff is spent after its last charge');
  fresh(2); invAdd('staff', 1, { ch: 1 }); invAdd('orb', 1); staffUse(); epor = null; staffUse(); epor = null; ok(inv.find(s => s.id === 'staff') && inv.find(s => s.id === 'staff').ch === 1, 'the Blue Orb makes portal use infinite');
  fresh(2); invAdd('staff', 1, { ch: 3 }); boss = 1; staffUse(); ok(!epor, 'no portal in a guardian arena'); boss = 0;
  console.log('Portal Staff -> ok');

  // ---- Endless Grinding ----
  fresh(2); invAdd('staff', 1, { ch: 3 }); staffUse(); ok(epor, 'portal'); p.x = epor.x; P['KeyE'] = 1; for (const k of Object.keys(SET.keys)) if (SET.keys[k] === 'KeyE') P['KeyE'] = 1;
  endlessStart(); ok(mode === 'endless' && endless.wave === 1 && en.length >= 8, 'portal -> endless wave 1: ' + en.length);
  const sizes = [];
  for (let w = 1; w <= 12; w++) { endless.wave = w; endlessWave(); sizes.push(en.length + qm + portals.length); if (w % 5 === 0) { const b = en.find(e => e.boss); ok(b && /^Echo of /.test(b.bossName) && b.echo, 'wave ' + w + ' boss is an Echo: ' + (b && b.bossName)); } }
  ok(sizes[3] > sizes[0] && sizes[8] > sizes[3], 'waves grow: ' + sizes.join(','));
  endless.wave = 1; endlessWave(); const gd0 = p.gd, total0 = en.length + qm;
  for (let f = 0; f < 4000 && !endless.cleared; f++) { st = 'play'; p.inv = 99; p.hp = p.mhp; for (const e of en) { if (!e.boss) { e.hp = 0; } } for (const e of en.slice()) if (e.hp <= 0 && !e.dead) kill(e); en = en.filter(e => !e.dead); step(); }
  ok(endless.cleared, 'a wave clears once every foe (and queued reinforcement) is dead'); run(200, () => { p.inv = 99; });
  ok(endless.wave === 2, 'the next wave starts on its own: ' + endless.wave);
  ok(p.gd >= gd0, 'gold farmed is kept');
  const sv0 = sGet(slotKey('infg'), 'x'); sav(); ok(sGet(slotKey('infg'), 'x') === sv0, 'the campaign save is not written during Endless');
  endlessFinish(0); ok(mode === 'descent' && !endless && lv === 2, 'back to the story level after the grinding ends');
  console.log('Endless mode -> ok');

  // ---- story-only unlocks are skipped in Endless; Virgil in the story gives the book ----
  fresh(10); va = 0; load(10, 1, 0); const vb = en.find(e => e.boss); ok(vb && vb.bi === 1, 'Virgil is the Circle I guardian'); kill(vb); ok(va === 1 && bookPend > 0, 'defeating Virgil queues the book scene');
  va = 0; bookPend = 0; inv = []; mode = 'endless'; endless = { wave: 5, stash: { lv: 10 }, gold0: 0 }; load(10, 1, 0); const vb2 = en.find(e => e.boss); kill(vb2); ok(va === 0 && !bookPend, 'Endless does not unlock Virgil'); mode = 'descent'; endless = null;
  va = 1; lootLoad(); ok(hasBook(), 'older saves with Virgil get the book');
  console.log('Book -> ok');

  // ---- save/load of the inventory ----
  fresh(2); invAdd('m:hound:3', 4); invAdd('f_fury', 2); invAdd('staff', 1, { ch: 2 }); sav(); const snap = JSON.stringify(inv); inv = []; lootLoad(); ok(JSON.stringify(inv).length > 20 && invCount('m:hound:3') === 4 && invCount('f_fury') === 2, 'inventory persists');
  ok(inv.find(s => s.id === 'staff').ch === 2, 'staff charges persist');
  // modals build
  invAdd('book', 1); st = 'play'; closeModal(); modalMode = null; paused = 0; openInvModal(); ok(modalMode === 'inv', 'inventory modal opens'); closeModal();
  vg = null; p.x = 100; openEcho(); ok(!modalMode && vg && vg.echo, 'the Book summons the Echo into the world without opening a menu');
  p.x = vg.x - 200; lootStep(); ok(lootNear !== 2 && !modalMode, 'far from the Echo nothing happens');
  p.x = vg.x - 10; lootStep(); ok(lootNear === 2 && !modalMode, 'near the Echo a prompt shows, still no menu');
  openEchoMenu(); ok(modalMode === 'echo', 'interacting opens the services'); for (echoTab = 0; echoTab < 5; echoTab++) renderEcho(); closeModal(); ok(vg && vg.echo, 'closing the menu leaves the Echo standing');
  dismissEcho(); ok(!vg, 'the Echo can be dismissed');
  boss = 1; openEcho(); ok(modalMode !== 'echo', 'the Echo cannot be summoned in a guardian arena'); boss = 0;
  draw(); console.log('Modals -> ok');
    // Boss Rush bosses drop no coins
  startBossRush(2); const bb = en.find(x => x.boss); dr = []; bb.hp = 0; kill(bb);
  if (dr.some(d => d.g)) throw new Error('boss rush bosses must not drop coins');
  console.log('Boss Rush: no boss coins -> ok');
  // Multi-kill ladder
  mode = 'descent'; load(1, 1, 0); streak = 0; streakT = 0;
  const names = ['Kill', 'Double Kill', 'Triple Kill', 'Quadra Kill', 'Omni Kill', 'Ultra Kill', 'Bloodbath', 'Massacre'];
  for (let i = 0; i < names.length; i++) {
    const v = sp('imp', 300 + i * 4, 0, 0); en = []; kill(v);
    if (mkName(streak) !== names[i]) throw new Error('kill ' + (i + 1) + ' should read ' + names[i] + ', got ' + mkName(streak));
  }
  if (mkName(20) !== 'Legion \u00d7' + (20 - MK_TIERS.length + 1)) throw new Error('long chains keep counting');
  run(200); if (streak !== names.length) throw new Error('chain must survive 3.3 s');
  p.hp = p.mhp; hurt(1, 0); hitstop = 0; if (streak !== names.length) throw new Error('taking a hit must not break the chain');
  run(110); if (streak !== 0) throw new Error('chain must reset 5 s after the last kill (' + streak + ')');
  console.log('Multi-kills -> ok');
  console.log('LOOT TESTS PASSED');
}`, ctx);
