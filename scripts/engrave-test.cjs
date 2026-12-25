// Engravings: a painter's strokes are written down and drawn later, a few per frame. The list must hold exactly what he asked for, in that order.
const { vm, ctx } = require('./harness.cjs');
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); }, plain = q => q && typeof q === 'object' ? 'thing' : q;
  // a context that remembers all that is done to it
  const spy = () => { const L = [], kept = []; let now = { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1, font: '10px sans-serif', textAlign: 'start', lineCap: 'butt', lineJoin: 'miter', filter: 'none', globalCompositeOperation: 'source-over', imageSmoothingEnabled: true };
    return new Proxy({}, { get: (_, k) => k === 'L' ? L : k === 'canvas' ? { width: 1000, height: 600 } : k in now || PEN_SET.includes(k) ? now[k] : k === 'measureText' ? t => ({ width: t.length * 5 }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : /^create/.test(k) ? () => ({ addColorStop() {} })
      : (...a) => { if (k === 'save') kept.push({ ...now }); if (k === 'restore') { ok(kept.length, 'one restore too many'); now = kept.pop(); } L.push(k + ' ' + a.map(plain).join(',')); }, set: (_, k, v) => { now[k] = v; L.push(k + ' = ' + plain(v)); return true; } }); };
  const all = { 'before 0': placeBefore(0), 'before 2': placeBefore(2), 'before 11': placeBefore(11), 'before 17': placeBefore(17), 'after 0': placeAfter(0), 'after 6': placeAfter(6), 'after 13': placeAfter(13), 'after 17': placeAfter(17), crown: thingOf(1, 'crown'), branch: thingOf(6, 'branch'), stars: paintStars(), street: paintStreet(), bridge: paintBridge(1), throne: paintThrone(1), climb: paintClimb(['#ff9ad0', '#ffe8a0']) };
  for (let i = 0; i < 18; i++) all['face ' + i] = duel(i >> 1, TALE[i].face); for (let i = 0; i < 9; i++) all['soul ' + i] = duel(i, SOUL[i].face);
  let strokes = 0; for (const name in all) {
    const a = spy(), b = spy(); for (const f of all[name]) { a.save(); f(a); a.restore(); }
    const e = { c: b, todo: [...all[name]], rec: null, at: 0 }; let n = 0; while (e.todo.length || e.rec) { cutPaint(e, n % 3 ? Infinity : performance.now() - 1); ok(n++ < 90000, name + ' is never finished'); }
    ok(a.L.length > 60, name + ' is a picture'); ok(a.L.length === b.L.length, name + ': ' + a.L.length + ' strokes, not ' + b.L.length); for (let i = 0; i < a.L.length; i++) ok(a.L[i] === b.L[i], name + ', stroke ' + i + ': ' + a.L[i] + ' became ' + b.L[i]); strokes += a.L.length;
  }
  ok(strokes > 20000, 'a rich lot: ' + strokes);
  // what a painter reads back is what he has set, also after save and restore
  const c = spy(), q = new Pen(c); q.globalAlpha = 0.5; q.save(); q.globalAlpha *= 0.5; ok(q.globalAlpha === 0.25, ''); q.restore(); ok(q.globalAlpha === 0.5 && c.globalAlpha === 1, 'the real context waits'); q.restore(); ok(q.list.length === 4, 'a restore without a save is left out');
  // the stages of an engraving: painted, measured, cut row by row, finished; and nothing is kept longer than needed
  RS = 1; const e = cutNew(60, 40, [c => c.fillRect(0, 0, 9, 9), c => c.fillRect(9, 9, 9, 9)]); let n = 0; const seen = new Set(); while (!cutDone(e) && n++ < 500) { cutSome(e, 5); seen.add(e.D); } ok(cutDone(e) && seen.has(0) && seen.has(1), 'in stages'); ok(!e.src && !e.c && !e.B && e.out, 'only the picture itself remains');
  cutSome(e); cutRows(e, 5); ok(cutDone(e), 'nothing more to do'); const f = cutAll(cutNew(30, 20, c => c.fillRect(0, 0, 5, 5))); ok(cutDone(f) && f.y === f.ph, 'or all at once');
}`, ctx, { filename: 'engrave-test' });
console.log('PASS engrave');
