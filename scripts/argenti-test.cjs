const { vm, ctx } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Argenti combat simulation: every phase must exercise all of its moves without NaNs, escapes or exceptions.
vm.runInContext(`
  const phaseCfg = [
    { name: 'Phase I (Wrath 5)',  lv: 45, arg: 1 },
    { name: 'Phase II (Wrath 10)', lv: 50, arg: 2 },
    { name: 'Phase III (Violence 10)', lv: 70, arg: 3 }
  ];
  const results = {};
  for (const cfg of phaseCfg) {
    load(cfg.lv, 1, 0);
    let b = en.find(e => e.boss);
    if (cfg.arg === 3) {
      b.hp = b.mh * 0.45; for (let i = 0; i <= NES_CUT; i++) stepE(b); // Nessus -> Argenti takeover (entrance first)
      if (b.arg !== 3 || b.bi !== 9 || b.form !== 3) throw new Error('Phase III takeover did not initialise Argenti AI');
    }
    if (b.arg !== cfg.arg) throw new Error(cfg.name + ': arg flag is ' + b.arg);
    if (!(b.mh > 0) || !isFinite(b.mh) || b.hp > b.mh) throw new Error(cfg.name + ': max HP corrupted (mh=' + b.mh + ')');
    if (b.h < 38 || b.h > 46) throw new Error(cfg.name + ': hitbox height ' + b.h + ' is not Dante height');
    b.hp = b.mh * 0.9;
    const seen = new Set(), poses = new Set();
    let dmg = 0, staggers = 0;
    for (let f = 0; f < 24000; f++) {
      p.hp = p.mhp = 1e6; p.inv = 0; st = 'play';
      // Dante wanders: sometimes close, sometimes far, sometimes airborne-ish
      const t = f / 240;
      p.x = Math.max(40, Math.min(LW - 40, b.x + Math.sin(t) * 120 + (f % 900 < 450 ? -30 : 30)));
      if (f % 700 === 650 && b.mv) { b.stagger = 60; b.hurtT = 8; }   // stagger mid-move
      const before = p.hp;
      step();
      if (b.mv) seen.add(b.mv);
      poses.add(b.am + ':' + (b.af | 0));
      if (p.hp < before) dmg += before - p.hp;
      if (b.stagger === 59) staggers++;
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || b.x < 0 || b.x > LW || b.y > G + 0.01) throw new Error(cfg.name + ': bad position at frame ' + f + ' x=' + b.x + ' y=' + b.y);
      if (!(b.mh > 0) || !isFinite(b.hp / b.mh)) throw new Error(cfg.name + ': max HP corrupted mid-fight at frame ' + f + ' (mh=' + b.mh + ')');
      if (b.stagger > 0 && b.mv) throw new Error(cfg.name + ': move still active while staggered');
      if (f % 15 === 0) draw();
      if (b.hp < b.mh * 0.5 && cfg.arg < 3) b.hp = b.mh * 0.9;       // keep fight alive
      if (b.dead) throw new Error(cfg.name + ': boss died unexpectedly');
      for (const o of pj) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(cfg.name + ': projectile NaN');
    }
    const expected = new Set(ARG_C[cfg.arg].flat());
    const missing = [...expected].filter(m => !seen.has(m));
    if (missing.length) throw new Error(cfg.name + ': moves never used: ' + missing.join(', '));
    if (dmg <= 0) throw new Error(cfg.name + ': never damaged Dante');
    results[cfg.name] = { moves: [...seen].sort().join(','), dmg: Math.round(dmg), poses: poses.size };
  }
  globalThis.__argResults = results;
`, ctx);
const res = vm.runInContext('__argResults', ctx);
for (const k of Object.keys(res)) console.log(k, '->', JSON.stringify(res[k]));

// Every pose frame of every phase must build (bounded 4-5 frames per animation).
vm.runInContext(`
  for (let ph = 1; ph <= 3; ph++) for (const k of Object.keys(AP)) {
    if (AP[k].length < 2 || AP[k].length > 5) throw new Error('animation ' + k + ' has ' + AP[k].length + ' frames');
    for (let f = 0; f < AP[k].length; f++) mkArg(ph, k, f);
  }
`, ctx);

// Stagger during a leap must still land; bestiary preview sprites must build for both bosses.
vm.runInContext(`
  load(50, 1, 0);
  const lb = en.find(e => e.boss);
  lb.rec = 0; lb.cmb = ['leapslam']; lb.cn = 0;
  for (let f = 0; f < 400 && !(lb.mv === 'leapslam' && lb.y < G); f++) { p.hp = p.mhp = 1e6; p.x = lb.x - 60; step(); }
  if (!(lb.y < G)) throw new Error('leapslam never left the ground');
  lb.stagger = 95;
  for (let f = 0; f < 120 && lb.y < G; f++) { p.hp = p.mhp = 1e6; step(); }
  if (lb.y !== G) throw new Error('staggered Argenti stayed in the air');
  for (const i of [8, 9]) for (const m of ['idle', 'walk']) for (let t = 0; t < 8; t++) { if (!mkB(i, m, t, 1, 0).cv) throw new Error('bestiary sprite failed'); }
`, ctx);
console.log('stagger-in-air and bestiary previews OK');
vm.runInContext(`
  load(70, 1, 0);
  const cb = en.find(e => e.boss);
  if (cb.bi !== 13) throw new Error('Violence 10 boss is not the Centaur');
  cb.hp = Math.floor(cb.mh * 0.49); p.hp = p.mhp = 1e6; st = 'play';
  for (let f = 0; f < NES_CUT + 10 && cb.form === 1; f++) step(); // Argenti's entrance plays first
  if (cb.bi !== 9 || cb.form !== 3) throw new Error('Argenti did not take over the Centaur');
  if (cb.hp !== cb.mh) throw new Error('Argenti must take over at full health, hp=' + cb.hp + '/' + cb.mh);
`, ctx);
console.log('Argenti takeover at full health OK');
console.log('ARGENTI TESTS PASSED');
