// Cloaks: who leaves them, that they can only be worn when earned, and that each can be painted in every pose.
const { vm, ctx } = require('./harness.cjs');
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); }, hex = /^#[0-9a-f]{6}$/i;
  ok(CLOAKS.length === 20 && new Set(CLOAKS.map(K => K.id)).size === 20 && new Set(CLOAKS.map(K => K.n)).size === 20, 'twenty, all different');
  for (const K of CLOAKS) {
    ok(K.n && K.d && (K === CLOAKS[0] || K.b != null || K.has || ACH_DEFS.some(q => q.id === K.a)), K.id + ' can be earned'); ok(K === CLOAKS[0] || cloakHow(K).length > 8, K.id + ': and the menu says how');
    for (const k in K.c || {}) ok(K.c[k].length === 3 && K.c[k].every(q => hex.test(q)), K.id + '.' + k + ' has three colours'); ok(!K.eye || hex.test(K.eye), '');
  }
  for (const id of ['hand', 'stars', 'throne', 'shade']) ok(CLOAKS.some(K => K.a === 'end_' + id), 'every ending leaves one: ' + id);
  // a new player has one, and cannot wear what he has not earned
  for (const k in STATS.byBoss) delete STATS.byBoss[k]; for (const k in ACH) delete ACH[k]; STATS.cloaks = null; toastQueue.length = 0;
  ok(CLOAKS.filter(cloakHas).length === 1, 'only what he was buried in'); cloakWear('gold'); ok(DT.id === 'headsman' && META.cloak === 'headsman', 'not earned, not worn'); cloakCheck(); ok(!toastQueue.length, 'and nothing to announce');
  // earned, announced once, worn, kept
  STATS.byBoss[7] = 1; cloakCheck(); ok(toastQueue.length === 1 && toastQueue[0].n === 'Cloth of Gold', 'Midas leaves the gold'); cloakCheck(); ok(toastQueue.length === 1, 'said once'); const was = DT.cloak[1]; dtSprite('idle', 0, '', 0, 0); ok(Object.keys(SC).some(k => k.startsWith('dt|')), '');
  cloakWear('gold'); ok(DT.id === 'gold' && DT.cloak[1] !== was && !Object.keys(SC).some(k => k.startsWith('dt|')), 'he is painted anew'); saveMeta(); ok(JSON.parse(sGet('inf_meta')).cloak === 'gold', 'and it is saved');
  const text = exportSave(); cloakWear('headsman'); importSave(text); ok(DT.id === 'gold', 'the save text carries it'); for (const bad of [undefined, null, 5, 'x', '__proto__']) { cloakWear(bad); ok(DT.id === 'headsman', 'nonsense is the old cloak'); }
  STATS.byBoss[1] = STATS.byBoss[3] = 1; toastQueue.length = 0; cloakCheck(); ok(toastQueue.length === 1 && toastQueue[0].n === '2', 'several at once are one message'); toastCur = toastQueue.shift(); toastT = 100; st = 'play'; load(3, 1, 1); drawTicks = 1; draw(); toastCur = null;
  // the tab
  let h = cloakHTML(); ok((h.match(/data-ck=/g) || []).length === 20 && (h.match(/ disabled/g) || []).length === 16 && h.includes('4 / 20') && !h.includes('Six Wings') && h.includes('Bring down Lucifer'), 'the tab shows what he has, and how to get the rest'); tab(5); tab(0);
  // every one in every pose; the next one starts from the old colours
  for (const K of CLOAKS) { if (K.b != null) STATS.byBoss[K.b] = 1; else if (K.a) ACH[K.a] = 1; else if (K.has) skGrant(K.id); cloakWear(K.id); ok(DT.id === K.id && DT.al === (K.al || 1), K.id + ' is worn'); for (const [p1, f, v] of [['idle', 0, ''], ['walk', 3, ''], ['run', 5.4, ''], ['jump', 2, ''], ['dash', 1, ''], ['guard', 0, ''], ['parry', 1, ''], ['hurt', 0, ''], ['front', 0, ''], ['skid', 0, ''], ['atk', 3, 'h'], ['atk', 5, 'v'], ['plunge', 1, '']]) for (const still of [0, 1]) { const s = dtSprite(p1, f, v, 0, still); ok(s && s.hand && isFinite(s.hand[0]), K.id + ' ' + p1); } draw(); cutAll(cutNew(60, 40, duelDante)); }
  cloakWear('headsman'); ok(DT.cloak === DT0.cloak && DT.robe === DT0.robe && DT.on === null && DT.eye === DT0.eye, 'back to the first one, nothing sticks');
}`, ctx, { filename: 'cloak-test' });
console.log('PASS cloaks');
