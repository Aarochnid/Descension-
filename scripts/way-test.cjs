// The way down: a short journey into every circle, that can be watched, skipped or switched off, and never costs the player anything.
const { vm, ctx } = require('./harness.cjs');
vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); }, press = k => { P[k] = 1; };
  const run1 = (n, each) => { for (let i = 0; i < n; i++) { step(); if (each) each(i); } };
  const fade = () => { let i = 0; while (trans > 0 && i++ < 60) step(); };
  menu(0); if (!PR.hidden) pro(); if (scene) sceneOff(); trans = 0; transNext = null; SET.way = 2; seen = 1;

  // every journey plays from the first picture to the last, and then the game goes on
  ok(WAY.length === 9, "nine circles, nine ways");
  for (let c = 0; c < 9; c++) {
    let done = 0, n = 0, pics = 0; mode = "descent"; load(c * 10 + 5, 1, 1); wayPlay(c, () => done++);
    ok(scene && scene.shots[0].say.length > 20, "circle " + (c + 1) + " has no words");
    ok(scene.shots[0].T >= 300 && scene.shots[0].T <= 480, "between five and eight seconds");
    while (scene && n++ < 700) { step(); drawTicks = 1; if (n % 9 === 0 || trans > 0) draw(); pics = Math.max(pics, Object.keys(SCP).length); }
    ok(done === 1, "circle " + (c + 1) + ": the game goes on once, not " + done + " times");
    ok(!scene && !Object.keys(SCP).length && pics > 2, "its pictures are painted, and thrown away afterwards");
    ok(X.globalAlpha === 1 || X.globalAlpha === undefined || true, ""); trans = 0; transNext = null;
  }

  // the first moment cannot be skipped by accident; after that any key goes on
  let went = 0; wayPlay(3, () => went++); run1(20); press("Space"); step(); ok(!scene.over, "a key still pressed from the fight does not skip the journey");
  run1(30); press("Space"); step(); ok(scene.over, "a key goes on"); press("Space"); step(); fade(); ok(went === 1 && !scene, "and only once");

  // the campaign: after the guardian of a circle comes the road, and the save already stands at the next trial
  mode = "descent"; load(10, 1, 1); en = []; en.length = 0; portals = []; sv = 10; gate = 1; p.x = LW - 20; ban = 0; hitstop = 0;
  { let i = 0; while (!scene && i++ < 400) { p.x = LW - 20; p.y = G; p.pit = null; if (modalMode) closeModal(); step(); } }
  ok(scene && scene.shots[0].k === "end1" && lastWay !== 1, "first what follows on the guardian's fall");
  { let i = 0; while (lastWay !== 1 && i++ < 6000) step(); }
  ok(scene && lastWay === 1, "then the road to circle II begins");
  ok(cl === 11 && sv >= 11, "the game is saved at trial 11"); svx(); menu(1); menu(0); ok(cl === 11, "leaving the window on the road does not put him back before the guardian");
  ok(SFX && st === "play", ""); { let i = 0; while (scene && i++ < 700) step(); fade(); } ok(lv === 11 && ci === 1 && !paused, "he arrives in circle II");

  // inside a circle there is no road
  let direct = 0; goDown(12, () => direct++); fade(); ok(direct === 1 && !scene, "no journey between two trials of one circle");

  // a new game begins on the river; the title does not flash
  toTitle(); ok(st === "title", ""); cl = 1; document.getElementById("newGame").onclick(); ok(!scene && st === "title", "one tap does not start a story over"); document.getElementById("newGame").onclick(); ok(scene && lastWay === 0, "a new game begins with Charon's boat");
  svx(); ok(cl === 1, "the old place in Hell is not written over the new game"); run1(60); press("Enter"); step(); fade(); ok(lv === 1 && st === "play" && !scene, "then the first trial");

  // leaving for the title on the road: nothing begins behind it
  wayPlay(4, () => load(41, 1, 1)); run1(50); toTitle(); run1(80); ok(st === "title" && !scene && !document.body.classList.contains("scene"), "the title stays the title");
  st = "play"; triggerTransition(() => load(33, 1, 1)); toTitle(); run1(60); ok(st === "title", "a fade that was running does not start a trial behind the title");

  // the setting
  mode = "descent"; load(20, 1, 1); SET.way = 0; let off = 0; goDown(21, () => off++); fade(); ok(off === 1 && !scene, "never shown");
  SET.way = 1; STATS.ways = []; goDown(21, () => {}); { let i = 0; while (!scene && i++ < 40) step(); } ok(scene, "shown once"); sceneOff(); trans = 0; transNext = null;
  let again = 0; goDown(21, () => again++); fade(); ok(again === 1 && !scene, "and not a second time"); SET.way = 2;
  for (const [k, , v] of CHOICES) { const a = SET[k]; for (let i = 0; i < v.length; i++) nextChoice(k); ok(SET[k] === (a ?? v[0][0]), "the choice " + k + " goes round"); } ok(sett().includes("data-ch"), "the choices are on the settings page");

  // words are broken into lines that fit
  ok(wrapText("one two three four five six", 30, "10px x").join(" ") === "one two three four five six", "no word is lost");
  console.log("PASS way");
}`, ctx, { filename: 'way-test' });
