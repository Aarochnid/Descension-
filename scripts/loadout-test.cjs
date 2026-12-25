const { vm, ctx } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Loadout: two skill slots with cooldowns, Ward, stat scrolls, skill offer after trial 5, save/load.
vm.runInContext(`{
  const run = (n, fn) => { for (let i = 0; i < n; i++) { st = 'play'; paused = 0; if (fn) fn(i); step(); } };
  const fresh = () => { diff = 'normal'; kitReset(); load(1, 1, 0); en = []; pj = []; dr = []; p.hp = p.mhp = 999; p.x = 200; p.y = G; p.f = 1; p.vx = 0; p.vy = 0; p.cd = 0; st = 'play'; paused = 0; };
  const foe = (t, x) => { sp(t, x, 0, 0); const e = en[en.length - 1]; e.hp = e.mh = 999; e.cd = 9999; return e; };

  for (const id of Object.keys(SK)) {
    fresh(); kit.k = [id, null]; const e = foe('imp', 240);
    if (!useSkill(0)) throw new Error(id + ' must fire');
    if (!(kit.cd[0] > 0)) throw new Error(id + ' must start its cooldown');
    if (useSkill(0)) throw new Error(id + ' must not fire again during cooldown');
    if (id !== 'ward') { run(240); if (!(e.hp < 999)) throw new Error(id + ' must damage the foe (hp ' + e.hp + ')'); }
  }
  console.log('Six skills fire, hurt foes and respect cooldowns -> ok');

  fresh(); kit.k = [null, 'chains']; const ce = foe('brute', 330); useSkill(1); run(30);
  if (!(Math.abs(ce.x - p.x) < 40)) throw new Error('chains must drag the foe in (dist ' + Math.abs(ce.x - p.x) + ')');
  console.log('Chains of Dis drags the foe -> ok');

  fresh(); kit.k = ['ward', null]; useSkill(0); p.inv = 0; const hp0 = p.hp;
  hurt(20, 1); p.inv = 0; hurt(20, 1); p.inv = 0;
  if (p.ward !== 0) throw new Error('both ward charges must be spent (' + p.ward + ')');
  if (p.hp !== hp0) throw new Error('ward must block two hits');
  hurt(20, 1); if (!(p.hp < hp0)) throw new Error('third hit must land');
  console.log('Ward of Faith blocks 2 hits -> ok');

  fresh(); kit.sc.wrath = 5; kit.sc.cunning = 9; kit.sc.faith = 5; let e = foe('imp', 222); hit(e, 10, false); const strong = 999 - e.hp;
  fresh(); e = foe('imp', 222); hit(e, 10, false); if (999 - e.hp !== strong) throw new Error('stat scrolls must not change damage');
  fresh(); kit.sc.cunning = 9; kit.k = ['quake', null]; useSkill(0); if (kit.cd[0] !== SK.quake.cd) throw new Error('no cooldown cut from scrolls');
  load(1, 1, 0); if (p.mhp !== 200) throw new Error('max HP is 200 and nothing raises it');
  diff = 'normal'; kitReset(); for (const n of [3, 4, 5, 8]) { load(n, 1, 0); if (dr.some(d => d.sc)) throw new Error('scrolls no longer drop'); }
  console.log('No stat scrolls, base HP 200 -> ok');

  kitReset(); kit.k = ['frost', 'phantom']; kit.sc.cunning = 2; sav(); kit = kitNew(); kitLoad();
  if (kit.k[0] !== 'frost' || kit.k[1] !== 'phantom' || kit.sc.cunning !== 2) throw new Error('kit must save and load');
  console.log('Save/load -> ok');

  openSkillModal(6); if (modalMode !== 'skill') throw new Error('skill offer modal must open'); closeModal();
  console.log('LOADOUT TESTS PASSED');
}`, ctx);
