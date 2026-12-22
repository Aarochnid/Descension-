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
    moveTo() {}, lineTo() {}, rect() {}, clip() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    fill() {}, stroke() {}, fillText() {}, drawImage() {},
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
    querySelectorAll() { return []; }, setAttribute() {}, removeAttribute() {},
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

// Pilgrimage: roguelite runs + Reliquary unlocks (src/pilgrim.js)
vm.runInContext(`{
  // a tiny fake DOM for the modal: buttons parsed out of innerHTML, kept per innerHTML so onclick sticks
  let fakeHtml = null, fakeBtns = [];
  const btns = () => {
    if (MODAL.innerHTML !== fakeHtml) {
      fakeHtml = MODAL.innerHTML;
      fakeBtns = [...fakeHtml.matchAll(/<button([^>]*)>/g)].map(m => { const ds = {}; for (const a of m[1].matchAll(/data-([a-z]+)="([^"]*)"/g)) ds[a[1]] = a[2]; return { dataset: ds, attrs: m[1], disabled: /disabled/.test(m[1]) }; });
    }
    return fakeBtns;
  };
  MODAL.querySelectorAll = () => btns();
  const clickModal = sel => { const m = sel.match(/data-([a-z]+)="([^"]*)"/), b = btns().find(x => x.dataset[m[1]] === m[2]); if (!b || !b.onclick) throw new Error('no button ' + sel + ' in ' + MODAL.innerHTML.slice(0, 300)); b.onclick(); };
  const exit = () => { gate = 1; en = []; portals = []; qm = 0; cerPend = null; p.x = LW - 30; st = 'play'; paused = 0; step(); for (let i = 0; i < 40 && trans; i++) step(); };
  if (RUN_STAGES.length !== 36 || RUN_STAGES[0] !== 2 || RUN_STAGES[35] !== 90) throw new Error('36 stages, 2..90');

  // campaign state that a run must not touch
  diff = 'normal'; mode = 'descent'; kitReset(); kit.k = ['frost', null]; kit.sc.wrath = 2; kitSave(); boons = ['grace']; cl = 33; sv = 40; sav();
  const savedCl = sGet(slotKey('infl'), ''), savedKit = sGet(slotKey('inf_kit'), '');
  RELQ = { embers: 0, best: 0, runs: 0 }; relqSave();

  runStart();
  if (mode !== 'run' || lv !== 2 || kit.k[0] || kit.sc.wrath || boons.length) throw new Error('a run starts clean at stage 1 (lv ' + lv + ')');
  if (dr.some(d => d.sc)) throw new Error('no scrolls in a run');
  exit(); if (lv !== 5) throw new Error('stage 2 is the trial-5 boss (lv ' + lv + ')');
  if (!boss) throw new Error('lv 5 must be a boss');
  // beat the boss: a skill offer, then trial 7
  exit();
  if (modalMode !== 'skill') throw new Error('a boss gives a skill offer (' + modalMode + ')');
  const offered = [...MODAL.innerHTML.matchAll(/<b style[^>]*>([^<]*)<[/]b>/g)].map(m => m[1]);
  if (offered.some(t => /Chains|Sigil|Phantom|Earthshatter/.test(t))) throw new Error('locked skills must not be offered: ' + offered);
  clickModal('button[data-si="0"]');
  if (!kit.k[0]) throw new Error('the skill was taken');
  for (let i = 0; i < 40; i++) step();
  if (lv !== 7) throw new Error('after the boss comes trial 7 (lv ' + lv + ')');
  if (sGet(slotKey('infl'), '') !== savedCl || sGet(slotKey('inf_kit'), '') !== savedKit) throw new Error('a run must not write the campaign save');
  console.log('Run: clean start, scrolls, boss skill offer (base pool only), no campaign writes -> ok');

  // death ends it: embers banked, campaign restored
  const em = run.embers; p.hp = 1; p.inv = 0; p.roll = 0; hurt(999, 1, { np: 1 }); step();
  if (st !== 'dead') throw new Error('Dante should be dead');
  deadT = 5; runFinish(0); // what Enter on the death screen does in a run
  if (run) runFinish(0);
  if (run || mode === 'run') throw new Error('death ends the run');
  if (RELQ.embers !== em || RELQ.best !== 2) throw new Error('embers banked (' + RELQ.embers + ' vs ' + em + ', best ' + RELQ.best + ')');
  if (kit.k[0] !== 'frost' || kit.sc.wrath !== 2 || boons[0] !== 'grace') throw new Error('the campaign loadout must come back');
  console.log('Death ends the run, embers banked, campaign restored -> ok');

  // Reliquary unlocks
  RELQ.embers = 100; openReliquary(); clickModal('button[data-k="sk_quake"]');
  if (!RELQ.sk_quake || RELQ.embers !== 92) throw new Error('buy Earthshatter for 8');
  clickModal('button[data-k="revive"]');
  if (!runSkillPool().includes('quake')) throw new Error('unlocked skill joins the pool');
  closeModal(); runStart();
  if (p.w !== SWD) throw new Error('the permanent sword starts every run');
  p.hp = 1; p.inv = 0; hurt(999, 1, { np: 1 }); step(); step();
  if (st !== 'play' || p.hp < p.mhp * 0.4 || !run.revived) throw new Error('Beatrice’s Mercy revives once');
  p.inv = 0; p.hp = 1; hurt(999, 1, { np: 1 }); step(); step();
  if (st !== 'dead') throw new Error('only once per run');
  runFinish(0);
  console.log('Reliquary: skill unlock, permanent sword, one revival -> ok');
  console.log('PILGRIMAGE TESTS PASSED');
}`, ctx);
