// TEST_PART=a|b|c runs it in one circle only (Fraud, Wrath, Gluttony).
const { vm, ctx } = require('./harness.cjs');
ctx.WHERE = { a: [82], b: [47], c: [23] }[process.env.TEST_PART] || [82, 47, 23];
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)



// Split from npcs-test.cjs so that the two run side by side.
vm.runInContext(`{
  // ---- a long fuzz of mixed NPCs next to the player must not throw or hang ----
  for (const at of WHERE) { diff = 'normal'; load(at, 1, 0);
  for (let i = 0; i < 3000; i++) { st = 'play'; if (i % 400 === 0) { p.hp = p.mhp; p.grab = null; p.hidden = 0; } p.inv = i % 7 === 0 ? 0 : p.inv; if (i % 300 === 0) { for (const t of NP_KEYS) sp(t, p.x + 60 + (i % 5) * 30, -1, 0).hot = 1; } step(); }
  if (en.some(e => !Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.hp))) throw new Error('a foe is nowhere, or has no health');
  console.log('NPC fuzz in trial ' + at + ' -> ok (' + en.length + ' of them)'); }
  console.log('NPC FUZZ PASSED');
}`, ctx);
