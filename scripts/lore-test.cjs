const { vm, ctx } = require('./harness.cjs');



vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  diff = 'normal'; mode = 'descent'; load(1, 1, 0); st = 'play'; loreReload();
  ok(LORE.length > 30, 'lore entries loaded');
  ok(LORE.filter(loreHas).length === 2, 'only the premise and motive start unlocked');
  ok(!/Book of Life/.test(PRO.join(' ')) && /executioner/.test(PRO.join(' ')), 'the prologue summarises the new lore');
  ok(/lore unlocks in the Lore menu/.test(PRO.join(' ')), 'prologue points at the Lore menu');
  const html0 = loreHTML(); ok(/Defeat Homer/.test(html0) && !/blind poet/.test(html0), 'locked entries hide their text');
  kill(Object.assign(sp('brute', 300, 0, 0), { boss: 1, bi: 0 }));
  ok(loreHas(LORE.find(e => e.id === 'b0')) && /blind poet/.test(loreHTML()), 'Homer lore unlocks when he is defeated');
  ok(!loreHas(LORE.find(e => e.id === 'b17')), 'other bosses stay locked');
  const argSpoiler = LORE.find(e => e.id === 'b8').p.join(' '); ok(!/body under the bandages/.test(argSpoiler), 'the Unknown Inhabitant entry does not spoil Argenti');
  kill(Object.assign(sp('brute', 300, 0, 0), { boss: 1, bi: 9 })); ok(loreHas(LORE.find(e => e.id === 'rivalry')) && loreHas(LORE.find(e => e.id === 'motive2')), 'Argenti unlocks the rivalry');
  kill(Object.assign(sp('brute', 300, 0, 0), { boss: 1, bi: 17 })); ok(['ending', 'lake'].every(i => loreHas(LORE.find(e => e.id === i))), 'Lucifer unlocks the ending lore');
  const sc = sp('imp', 300, 0, 0); sc.t = 'succubus'; kill(sc); ok(loreHas(LORE.find(e => e.id === 'l_succubus')), 'lesser foes unlock on first kill');
  loreReload(); ok(loreHas(LORE.find(e => e.id === 'b0')), 'unlocks persist');
  console.log('LORE TESTS PASSED');
}`, ctx);
