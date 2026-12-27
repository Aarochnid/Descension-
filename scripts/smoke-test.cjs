const { vm, ctx, fs, path, assert, root } = require('./harness.cjs');
vm.runInContext('SWD.hr = 1;', ctx);   // tests that swing at foes want every hit to land (Hit Rate is tested in relic-test)

// Run simulation assertions inside VM context
vm.runInContext(`
  if ([...Object.keys(DIFFS)].sort().join() !== 'easy,extreme,hard,normal,supereasy' || [...DIFF_ORDER].sort().join() !== [...Object.keys(DIFFS)].sort().join() || DIFF_ORDER.join() !== 'supereasy,easy,normal,hard,extreme') {
    throw new Error('Expected super easy, easy, normal, hard and extreme difficulties');
  }
  if (diff !== 'normal') throw new Error('Fresh slot should default to Normal, got ' + diff);
  load(1, 1, 0);
  const scale = {};
  for (const d of DIFF_ORDER.filter(x => x !== 'supereasy')) {   // Super Easy has its own test (supereasy-test.cjs)
    diff = d;
    const e = sp('imp', 300, 0, 0);
    scale[d] = e;
  }
  const ord = ['easy', 'normal', 'hard', 'extreme'];
  for (let i = 1; i < ord.length; i++) {
    const a = scale[ord[i - 1]], b = scale[ord[i]];
    if (!(b.mh > a.mh && b.sp > a.sp && b.dm > a.dm)) throw new Error('Difficulty scaling not monotonic at ' + ord[i]);
  }
  diff = 'extreme';
  load(1, 1, 0);

  // 1. Verify all 90 trials load & step cleanly
  for (let i = 1; i <= 90; i++) {
    load(i, 1, 0);
    if (lv !== i) throw new Error('Failed to load level ' + i);
    for (let s = 0; s < 5; s++) { step(); draw(); }
  }

  // 2. Verify all 18 bosses & all abilities execute cleanly
  for (let bi = 0; bi < 18; bi++) {
    const trialLv = (bi >> 1) * 10 + (bi & 1 ? 10 : 5);
    load(trialLv, 1, 0);
    if (cerPend) { p.x = cerPend.x; cerTick(); } // Gluttony 10: Cerberus arrives when Dante reaches mid-arena
    const b = en.find(e => e.boss);
    if (!b) throw new Error('No boss spawned at trial ' + trialLv);
    for (const abName of Object.keys(AB)) {
      AB[abName](b);
    }
    step();
    draw();
  }

  // 2a. Verify the fire boss fires a readable five-shot aimed spread
  load(80, 1, 0);
  const fireBoss = en.find(e => e.boss); // Malacoda now has bespoke attacks; the generic fire3 volley is still exercised directly
  if (!fireBoss) throw new Error('Fire boss was not spawned');
  pj.length = 0;
  AB.fire3(fireBoss);
  if (pj.length !== 5 || !pj.every(o => o.pk === 'flame' && o.rw === 10 && Number.isFinite(o.vx) && Number.isFinite(o.vy))) {
    throw new Error('Fire boss volley did not create five valid fireballs');
  }

  // 3. Verify boss phase transitions (Midas, Centaur->Argenti, Lucifer, Furies)
  load(40, 1, 0);
  let midas = en.find(e => e.boss);
  midas.hp = midas.mh * 0.4;
  stepE(midas);
  if (midas.form !== 2) throw new Error('Midas failed Phase 2 transform');

  load(70, 1, 0);
  let cent = en.find(e => e.boss);
  cent.hp = cent.mh * 0.4;
  for (let i = 0; i <= NES_CUT; i++) stepE(cent); // Nessus: Argenti's entrance runs first (src/violence.js)
  if (cent.bi !== 9 || cent.form !== 3) throw new Error('Centaur failed Argenti takeover');

  load(90, 1, 0);
  let luc = en.find(e => e.boss);
  luc.hp = luc.mh * 0.4;
  p.x = luc.x - 120;
  for (let i = 0; i < 800 && luc.form !== 2; i++) stepE(luc); // Lucifer: the throne entrance plays first, then the blue-flame transformation (src/lucifer.js)
  if (luc.form !== 2) throw new Error('Lucifer failed Phase 2 transform');

  // 4. Verify Parry & Projectile Reflection
  load(1, 1, 0);
  p.inv = 0;
  p.parry = 10;
  pj.push({ x: p.x, y: p.y - 20, vx: -3, vy: 0, dm: 10, l: 100, rw: 8, pk: 'flame' });
  step();
  if (STATS.parries < 1) throw new Error('Parry failed to trigger');

  // 4b. Boss stagger: no poise bar, damage never staggers a boss, only a parry does (duration by difficulty)
  {
    const secs = { easy: 2.0, normal: 1.5, hard: 1.2, extreme: 0.9 };
    for (const d of DIFF_ORDER.filter(x => x !== 'supereasy')) {   // Super Easy has its own test (supereasy-test.cjs)
      diff = d;
      load(5, 1, 0);
      const b = en.find(e => e.boss);
      if (b.poise !== undefined && b.mpoise !== b.poise) throw new Error('boss poise must not be tracked');
      for (let i = 0; i < 40; i++) { b.hp = b.mh; hit(b, 500, 0, 1, 5); }
      if (b.stagger > 0) throw new Error(d + ': damage alone must never stagger a boss');
      // a parried standard-damage attack on a boss that is mid-attack
      p.x = 200; p.y = G; p.inv = 0; p.parry = 10; b.x = 230; b.ak = 10; b.stagger = 0;
      hurt(b.dm, 1);
      const want = Math.round(secs[d] * 60);
      if (b.stagger !== want) throw new Error(d + ': parry stagger should be ' + want + ' frames, got ' + b.stagger);
      // parrying while the boss is NOT attacking must not stagger it
      b.stagger = 0; b.ak = 0; b.wu = 0; b.chg = 0; b.mv = 0; p.inv = 0; p.parry = 10;
      hurt(4, 0);
      if (b.stagger > 0) throw new Error(d + ': a parry of something else must not stagger an idle boss');
      // heavier attacks stagger longer, lighter ones shorter
      p.inv = 0; p.parry = 10; b.ak = 10; b.stagger = 0; hurt(b.dm * 1.3, 1);
      const heavy = b.stagger;
      p.inv = 0; p.parry = 10; b.ak = 10; b.stagger = 0; hurt(b.dm * 0.6, 1);
      const light = b.stagger;
      if (!(heavy > want && light < want)) throw new Error(d + ': stagger must scale with attack damage ' + [light, want, heavy]);
    }
    diff = 'extreme';
  }

  // 5. The permanent sword cannot be lost
  p.gd = 500;
  if (p.w !== SWD) throw new Error('the sword is always equipped');
  if (typeof salvageWeapon !== 'undefined' || typeof fuse !== 'undefined') throw new Error('old weapon systems must be gone');

  // 6. Verify Save Export & Import
  p.gd = 333;
  const saved = exportSave();
  p.gd = 0;
  importSave(saved);
  if (p.gd !== 333) throw new Error('Save import/export failed');
  const legacySave = JSON.parse(saved);
  legacySave.diff = 'standard';
  importSave(JSON.stringify(legacySave));
  if (diff !== 'extreme') throw new Error('Legacy saves must migrate to Extreme Hardcore');
`, ctx);

// Also verify built HTML outputs match and contain no Google Fonts URL
const rootHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const wwwHtml = fs.readFileSync(path.join(root, 'www', 'index.html'), 'utf8');
assert.strictEqual(rootHtml, wwwHtml, 'index.html and www/index.html must match');
assert(!rootHtml.includes('fonts.googleapis.com'), 'External Google Fonts reference must be removed');
const mainMenu = rootHtml.match(/<div class="actions main-actions" id="mainActions">([\s\S]*?)<\/div>/);
assert(mainMenu, 'Main menu actions must be present');
assert.strictEqual((mainMenu[1].match(/<button\b/g) || []).length, 3, 'Main menu must show only Play, Settings, and Exit');
assert(!rootHtml.includes('EXTREME HARDCORE · FIXED'), 'Difficulty badge must not clutter the main menu');
assert(!rootHtml.includes('id="diffSelect"'), 'Player-selectable difficulty must be removed');

console.log('ALL SMOKE TESTS PASSED: 90 levels, 18 bosses, phases, parry, sword, save/load, offline HTML sync verified.');
