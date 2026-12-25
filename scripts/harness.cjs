// Shared by every *-test.cjs: loads src/ into a fake browser (no window, no drawing, no sound) so the simulation can be driven from Node.
//   const { vm, ctx } = require('./harness.cjs');
//   vm.runInContext(`...`, ctx);          // the game's own top-level names (p, en, step, load, ...) are in scope
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');
const files = require('./sources.cjs');

const root = path.resolve(__dirname, '..');
const readSrc = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// Every canvas method the game may call. A new one must be added here, or drawing throws in all suites.
const NOOPS = ['save', 'restore', 'translate', 'scale', 'rotate', 'transform', 'setTransform', 'resetTransform', 'setLineDash',
  'fillRect', 'strokeRect', 'clearRect', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'rect', 'roundRect', 'clip', 'arc', 'arcTo', 'ellipse',
  'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'fillText', 'strokeText', 'drawImage', 'putImageData'];
const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const PIXELS = new Map();   // one blank buffer per size: sprites are painted into nothing here, so there is no need for a new one each time
function makeCtx() {
  const c = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left', textBaseline: 'alphabetic',
    lineCap: 'butt', lineJoin: 'miter', globalCompositeOperation: 'source-over', imageSmoothingEnabled: false, filter: 'none',
    shadowBlur: 0, shadowColor: '', lineDashOffset: 0,
    createLinearGradient: gradient, createRadialGradient: gradient, createPattern: () => ({ setTransform: noop }),
    measureText: t => ({ width: String(t).length * 5 }),
    getImageData(x, y, w, h) {
      const k = w * h * 4;
      let d = PIXELS.get(k);
      if (!d) PIXELS.set(k, d = new Uint8ClampedArray(k));
      return { data: d, width: w, height: h };
    },
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  };
  for (const k of NOOPS) c[k] = noop;
  return c;
}

function makeEl(id) {
  return {
    id, hidden: false, textContent: '', innerHTML: '', value: 'extreme',
    style: { setProperty: noop, width: '' },
    dataset: {},
    classList: { toggle: noop, add: noop, remove: noop, contains: () => false },
    querySelector() { return makeEl('sub'); },
    querySelectorAll() { return []; },
    addEventListener: noop, removeEventListener: noop, setAttribute: noop, appendChild: noop, focus: noop, scrollIntoView: noop,
    remove: noop,
    getContext() { return makeCtx(); },
    getBoundingClientRect() { return { left: 0, top: 0, right: 168, bottom: 60, width: 168, height: 60 }; }
  };
}

const elements = new Map();
const getEl = id => {
  if (!elements.has(id)) elements.set(id, makeEl(id));
  return elements.get(id);
};

for (const m of readSrc('template.html').matchAll(/<[^>]*\bid="([\w-]+)"[^>]*\shidden\b/g)) getEl(m[1]).hidden = true;   // as the page begins

const store = new Map();
const rafs = [], timers = [];   // what the page asked to run on its next frame, or later: page-test.cjs plays them; nobody else needs them
const sandbox = {
  console, Math, Date, JSON, Array, Object, Set, Map, Number, String, Boolean, Error, Uint8Array, Float32Array, Promise, Symbol,
  isFinite, isNaN, parseInt, parseFloat,
  performance: { now: () => Date.now() },
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  },
  document: {
    hidden: false,
    body: makeEl('body'),
    documentElement: makeEl('html'),
    getElementById: getEl,
    createElement: tag => makeEl(tag),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop
  },
  navigator: { getGamepads: () => [], vibrate: noop },
  addEventListener: noop, removeEventListener: noop,
  requestAnimationFrame: f => rafs.push(f),
  setTimeout: f => { if (timers.length < 500) timers.push(f); return 0; }, clearTimeout: noop,
  prompt: () => '',
  alert: noop
};
sandbox.window = sandbox;
sandbox.self = sandbox;

// An ordinary global object where Node has it (22.8+): a contextified sandbox intercepts every global lookup and is many times slower.
const plain = vm.constants && vm.constants.DONT_CONTEXTIFY;
const ctx = vm.createContext(plain || sandbox);
if (plain) { Object.assign(ctx, sandbox); ctx.window = ctx.self = ctx; }
for (const f of files) vm.runInContext(readSrc(f), ctx, { filename: f });
vm.runInContext('SET.teach = 0', ctx);   // the lessons of the first circle stop the world until a button is pressed; teach-test.cjs switches them on

module.exports = { fs, path, vm, assert, root, readSrc, files, makeCtx, makeEl, getEl, elements, store, sandbox, ctx, rafs, timers };
