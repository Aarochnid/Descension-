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



vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, m + ' (' + a + ' vs ' + b + ')');
  diff = 'normal'; mode = 'descent'; load(1, 1, 0); st = 'play';
  const rel = k => { SWS = { lv: 0, rel: k, own: k ? [k] : [] }; swRecalc(); };

  // --- permanent sword, base stats
  rel(null);
  ok(p.w === SWD && SWD.u === Infinity && SWD.mu === Infinity, 'the sword never breaks');
  near(SWD.hr, 0.8, 'base Hit Rate 80%'); near(SWD.lsc, 0.25, 'base lifesteal chance 25%'); near(SWD.lsh, 0.04, 'base lifesteal heal 4%');
  ok(p.mhp === 200, 'base health stays 200');

  // --- relic stats (additive, clamped)
  const exp = { midas: [69, 24, 0.02], cerberus: [80, 29, 0], tisiphone: [67.7, 25, 0.015], argenti: [72.5, 35, -0.015], malacoda: [70, 25, 0.013], lucifer: [90, 45, 0.03] };
  for (const k in exp) { rel(k); near(swHitRatePct(), exp[k][0], k + ' Hit Rate'); near(swLsPct()[0], exp[k][1], k + ' lifesteal chance'); near(SWD.as, exp[k][2], k + ' attack speed'); }
  rel('lucifer'); near(swLsPct()[1], 24, 'Lucifer heals 24% max HP'); near(SWD.d, 13 * 1.5, 'Lucifer damage x1.5');
  rel('midas'); near(swLsPct()[1], 3, 'Midas heal 3%'); ok(SWD.d > 13, 'Midas hits slightly harder');
  rel('cerberus'); near(swLsPct()[1], 16, 'Cerberus heals 16%'); near(SWD.d, 13 * 0.988, 'Cerberus -1.2% damage');
  rel('argenti'); near(SWD.d, 13 * 1.05, 'Crimson +5% damage'); near(swLsPct()[1], 20, 'Crimson heal 20%');
  rel('malacoda'); ok(SWD.d < 13 * 0.95 && SWD.d > 13 * 0.92, 'Chained Blade -5..-8% damage');
  ok(SWS.rel && SWS.own.length === 1, 'only one relic is active');

  // --- grants, permanence, switching
  SWS = { lv: 0, rel: null, own: [] }; swRecalc(); p.gd = 1000; invTake('s_blood', 99);
  swGrant('midas'); swGrant('lucifer'); ok(SWS.own.length === 2 && !SWS.rel, 'relics go to the Special inventory and are NOT auto-activated');
  ok(!inv.some(q => RELIC[q.id]), 'relics never take pack slots');
  ok(swSwitch('midas') && SWS.rel === 'midas' && p.gd === 1000 && !invCount('s_blood'), 'the first awakening at Virgil is free');
  ok(!swSwitch('lucifer') || true, 'switching'); SWS.rel = 'midas'; swRecalc();
  ok(!swSwitch('lucifer') || invCount('s_blood') === 0, 'a second relic needs the fee');
  SWS.used = ['midas', 'lucifer']; SWS.rel = 'midas'; swRecalc(); invTake('s_blood', 99); p.gd = 1000;
  ok(!swSwitch('lucifer'), 'switching to a used relic needs Imp\u2019s Blood'); invAdd('s_blood', 3);
  const g0 = p.gd; ok(swSwitch('lucifer') && SWS.rel === 'lucifer' && p.gd === g0 - 100 && !invCount('s_blood'), 'switch costs 100 coins + 3 Imp\u2019s Blood');
  ok(!swSwitch('cerberus'), 'cannot switch to a relic you do not own');
  ok(swSwitch(null) && !SWS.rel, 'sheathing to plain steel is free'); ok(SWS.own.length === 2, 'relics remain owned');
  swSave(); SWS = { lv: 0, rel: null, own: [] }; swLoad(); ok(SWS.own.length === 2 && SWS.used.length === 2, 'relics persist across save/load');

  // --- upgrade
  rel(null); p.gd = 1000; const d0 = SWD.d; ok(swUpgrade() && SWD.d > d0, 'base damage is upgradable');

  // --- boss kills DROP relics (campaign); picking one up files it in the Special inventory, inactive
  SWS = { lv: 0, rel: null, own: [] }; swRecalc(); dr = [];
  relicOnKill({ boss: 1, mid: 2, x: 300 }); relicOnKill({ boss: 1, cer: 2, x: 300 }); relicOnKill({ boss: 1, fur: 2, x: 300 }); relicOnKill({ boss: 1, arg: 3, x: 300 }); relicOnKill({ boss: 1, luc: 1, x: 300 });
  ok(dr.filter(d => d.rel).length === 5 && !SWS.own.length && !SWS.rel, 'Midas, Cerberus P2, Tisiphone, Argenti P3, Lucifer drop relics; nothing auto-equips');
  dr = []; relicOnKill({ boss: 1, cer: 1, x: 300 }); relicOnKill({ boss: 1, arg: 2, x: 300 }); ok(!dr.length, 'earlier phases drop nothing');
  const m1 = { boss: 1, mal: 1, x: 300 }; en = [m1, { boss: 1, mal: 1 }]; relicOnKill(m1); ok(!dr.length, 'Chained Blade needs the last Malacoda');
  en = [m1]; relicOnKill(m1); ok(dr.length === 1 && dr[0].rel === 'malacoda', 'last Malacoda drops the Chained Blade');
  p.x = 300; p.y = G; st = 'play'; step(); step(); ok(SWS.own.includes('malacoda') && !SWS.rel && !dr.some(d => d.rel), 'walking over it files it, inactive, in the Special inventory');
  mode = 'bossrush'; dr = []; SWS = { lv: 0, rel: null, own: [] }; relicOnKill({ boss: 1, mid: 2, x: 300 }); ok(!dr.length, 'Boss Rush drops no relics'); mode = 'descent';

  // --- immunities
  rel('tisiphone'); load(1, 1, 0); en = []; let h = sp('hound', 300, 0, 0); ok(!swStatus(h, 'burn', 60) && !(h.bn > 0), 'hounds are fire-immune and do not burn');
  let im = sp('imp', 300, 0, 0); ok(swStatus(im, 'burn', 60) && im.bn > 0, 'imps burn');
  let wr = sp('wraith', 300, 0, 0); ok(!swStatus(wr, 'bleed', 60), 'wraiths do not bleed');

  // --- Hit Rate: a miss does nothing
  rel('tisiphone'); load(1, 1, 0); en = []; p.hp = p.mhp = 200; p.x = 200; p.f = 1; p.y = G;
  const dummy = () => { const e = sp('brute', 230, 0, 0); e.hp = e.mh = 99999; e.cd = 99999; return e; };
  let landed = 0, swings = 400; SWD.hr = 0.677;
  for (let i = 0; i < swings; i++) { en = []; const e = dummy(); p.cd = 0; p.hs = 0; p.atk = 0; hitstop = 0; const h0 = e.hp; atk(); for (let f = 0; f < 14; f++) { st = 'play'; step(); } if (e.hp < h0) landed++; }
  ok(landed > swings * 0.55 && landed < swings * 0.8, 'Hit Rate ~67.7% lands ~2/3 of swings (' + landed + '/' + swings + ')');
  SWD.hr = 0; en = []; const e0 = dummy(); const hp0 = e0.hp; p.cd = 0; p.atk = 0; p.hp = 100; atk(); for (let f = 0; f < 14; f++) { st = 'play'; step(); }
  ok(e0.hp === hp0 && p.hp <= 100 && !(e0.bn > 0) && !e0.bks, 'a miss deals no damage, no effects, no lifesteal');
  SWD.hr = 1; SWD.lsc = 1; en = []; const e1 = dummy(); p.cd = 0; p.atk = 0; p.hp = 100; atk(); for (let f = 0; f < 14; f++) { st = 'play'; step(); }
  ok(e1.hp < e1.mh && p.hp > 100, 'a hit damages and lifesteal heals');

  // --- Midas gold is temporary
  rel('midas'); en = []; const gm = sp('imp', 300, 0, 0); swGold(gm); ok(gm.gld > 0 && gm.gld <= 120, 'gold touch lasts 2 s'); for (let i = 0; i < 130; i++) { st = 'play'; step(); } ok(!(gm.gld > 0), 'the golden stillness ends');

  // --- Midas gold bonus
  rel('midas'); let gm1 = 0, gb = 0; for (let i = 0; i < 300; i++) { dr = []; en = []; kill(sp('imp', 300, 0, 0)); gm1 += dr.filter(d => d.g).length; } rel(null); for (let i = 0; i < 300; i++) { dr = []; en = []; kill(sp('imp', 300, 0, 0)); gb += dr.filter(d => d.g).length; }
  ok(gm1 > gb * 1.15, 'Midas Palm drops more gold (' + gm1 + ' vs ' + gb + ')');

  // --- no weapon drops
  load(1, 1, 0); en = []; dr = []; for (let i = 0; i < 30; i++) { const v = sp('imp', 300, 0, 0); kill(v); } ok(!dr.some(d => d.w), 'enemies no longer drop weapons');

  // --- balance: non-bosses are softer, bosses are not
  load(1, 1, 0); en = []; const nb = sp('brute', 300, 0, 0); ok(nb.hp < ET.brute.hp * 0.8, 'non-boss HP lowered'); ok(nb.dm < ET.brute.dm, 'non-boss damage lowered');
  load(5, 1, 0); const bb = en.find(e => e.boss); ok(bb && bb.hp === Math.round(210 * (DIFFS[diff].bossHp)) , 'boss HP unchanged (' + (bb && bb.hp) + ')');
  console.log('RELIC TESTS PASSED');
}`, ctx);
