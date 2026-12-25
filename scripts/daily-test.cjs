// The Daily Descent (src/daily.js): the same five trials for everyone on a date, whatever they did before; a score; and a campaign that is not touched by it.
const { vm, ctx, store } = require('./harness.cjs');
ctx.STORE = store;

vm.runInContext(`{
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const press = a => tk(SET.keys[a] || DEF_KEYS[a], 1), free = a => tk(SET.keys[a] || DEF_KEYS[a], 0);
  const pic = () => { drawTicks = 1; draw(); };
  const fin = () => { while (trans > 0) step(); };
  const shape = () => JSON.stringify([lv, LW, ledges.map(L => [L.x, L.w, L.y, L.loot ? L.loot.g : 0]), pits, LAND ? [...LAND].map(v => Math.round(v * 100)) : 0, en.map(e => [e.t, e.vi, e.elite, Math.round(e.x), Math.round(e.y), Math.round(e.mh), e.nm ? e.nm.n : 0]), hazards.map(h => [h.type, Math.round(h.x), h.t]), props.map(q => [q.kind, Math.round(q.x)]), dr.map(d => [Math.round(d.x), d.g]), goal ? [goal.k, Math.round(goal.x || 0), (goal.late || []).length] : 0, qm]);

  // ---------- the plan of a day ----------
  const seen = new Set(), guards = new Set(), pairs = new Set();
  for (let i = 0; i < 400; i++) {
    const k = dayKey(new Date(2026, 11, 24 + i, 9)), a = dayPlan(k), b = dayPlan(k); ok(JSON.stringify(a) === JSON.stringify(b), 'a day never changes');
    ok(a.st.length === 5 && a.st[4].goal === 'boss' && a.st.slice(0, 4).map(s => s.goal).sort().join() === 'altar,flood,hunt,slay', k + ': one of each kind, then a guardian');
    for (let j = 1; j < 5; j++) ok(a.st[j].c >= a.st[j - 1].c, k + ': always downwards'); ok(new Set(a.st.map(s => s.lv)).size === 5, k + ': five different trials'); for (const s of a.st.slice(0, 4)) ok(s.lv >= 1 && s.lv <= 90 && s.lv % 5 && ((s.lv - 1) / 10 | 0) === s.c, k + ': ordinary trials ' + s.lv);
    ok(a.st[4].lv % 5 === 0 && a.st[4].lv >= 10 && a.st[4].lv <= 90 && a.st[4].bi === a.st[4].lv / 5 - 1, k + ': the guardian ' + a.st[4].lv); ok(PAIR[a.pair] && a.rel.every(q => RELIC[q]) && a.sk[0] !== a.sk[1] && a.sk.every(q => SK[q]), 'and what he carries'); ok(a.mark >= 8000 && a.mark <= 10800 && a.mark % 50 === 0, 'a mark to beat ' + a.mark);
    seen.add(JSON.stringify([a.st, a.pair, a.sk])); guards.add(a.st[4].bi); pairs.add(a.pair);
  }
  ok(seen.size > 395 && guards.size >= 16 && pairs.size >= 14, 'days differ: ' + [seen.size, guards.size, pairs.size]);
  ok(dayKey(new Date(2027, 0, 3, 23, 59)) === '2027-01-03' && dayName('2027-01-03') === 'Sunday 3 January 2027' || /3 January 2027/.test(dayName('2027-01-03')), 'dates are written out: ' + dayName('2027-01-03'));

  // ---------- the same land for everyone ----------
  const walk = (k, before) => { const out = []; before(); dailyStart(k); for (let i = 0; i < 5; i++) { out.push(shape()); for (let j = 0; j < 5 + (R() * 30 | 0); j++) { hitstop = 0; p.inv = 9; step(); } for (let j = 0; j < (R() * 9 | 0); j++) { R(); pic(); } daily.i = Math.min(4, i + 1); if (i < 4) dailyLoad(); } st = 'play'; dailyEnd(0); closeModal(); return out; };
  for (const k of ['2026-12-24', '2027-02-28', '2027-07-01', '2028-02-29']) {
    const a = walk(k, () => { STATS.named = {}; va = 0; diff = 'normal'; ngp = 0; SWS.lv = 0; });
    const b = walk(k, () => { STATS.named = Object.fromEntries(NAMED.map(q => [q.n, 3])); va = 1; diff = 'extreme'; ngp = 3; SWS = { lv: 14, rel: 'midas', rel2: null, own: ['midas'], used: [] }; swRecalc(); p.gd = 900; for (let i = 0; i < 77; i++) R(); });
    for (let i = 0; i < 5; i++) ok(a[i] === b[i], k + ' trial ' + (i + 1) + ' is the same for a beginner and a veteran'); ok(new Set(a).size === 5, 'five different trials');
    ok(rng === Math.random, 'chance is free again');
  }
  ok(walk('2026-12-24', () => 0)[0] !== walk('2026-12-25', () => 0)[0], 'tomorrow is another day');

  // ---------- the campaign is not touched ----------
  slotIdx = 0; diff = 'hard'; sv = 37; cl = 34; va = 1; adUnlock = 1; ngp = 1; p.gd = 555; inv = []; invAdd('book', 1); invAdd('f_heal2', 3); eq = ['f_heal2', null, null, null]; SWS = { lv: 9, rel: 'cerberus', rel2: null, own: ['cerberus', 'midas'], used: [] }; kit.k = ['frost', 'ward']; fragments = [0, 1, 2]; mode = 'descent'; st = 'title'; swRecalc(); sav(); kitSave(); lootSave();
  const camp = () => JSON.stringify([...STORE.keys()].filter(k => CAMP_KEY.test(k)).sort().map(k => [k, STORE.get(k)]));
  const was = camp(); ok(was.length > 200, 'the campaign is stored');
  dailyStart('2026-12-24'); ok(mode === 'daily' && diff === 'normal' && ngp === 0 && p.gd === 0 && !hasBook() && invCount('f_heal1') === 2 && kit.k[0] === daily.plan.sk[0] && SWS.rel === daily.plan.rel[0] && SWS.rel2 === daily.plan.rel[1], 'everyone starts alike'); ok(p.hp === p.mhp && p.mhp === 200, 'and whole');
  for (let i = 0; i < 400; i++) { hitstop = 0; st = 'play'; p.hp = p.mhp; p.inv = 9; step(); if (i % 50 === 0) pic(); } sav(); lootSave(); kitSave(); swSave(); invAdd('f_fury', 1); lootSave(); saveMeta(); ok(camp() === was, 'nothing of it reaches the save');
  for (const s of ['exp', 'imp', 'rs']) { const b = { dataset: { s }, textContent: '', closest() { return this; } }; MC.onclick({ target: b }); ok(/Leave/.test(b.textContent), s + ' waits until it is over'); } { const b = { dataset: { l: '3' }, textContent: '', closest() { return this; } }; MC.onclick({ target: b }); ok(mode === 'daily' && daily, 'no trial can be picked meanwhile'); }
  toTitle(); ok(!daily && mode === 'descent' && st === 'title' && MODAL.hidden === false && /Day Is Lost/.test(MODAL.innerHTML), 'leaving ends it'); closeModal();
  ok(sv === 37 && cl === 34 && ngp === 1 && diff === 'hard' && p.gd === 555 && hasBook() && invCount('f_heal2') === 3 && SWS.lv === 9 && SWS.rel === 'cerberus' && kit.k[0] === 'frost' && fragments.length === 3, 'and the campaign is back: ' + [sv, cl, ngp, diff, p.gd, SWS.lv, SWS.rel, kit.k[0], fragments.length]);
  ok(camp() === was, 'exactly as it was');

  // ---------- a whole day ----------
  DAILY.days = {}; ACH.daily_1 = 0; ACH.daily_mark = 0; const key = '2026-12-26', plan = dayPlan(key); dailyStart(key); let sum = 0;
  for (let i = 0; i < 5; i++) {
    ok(daily.i === i && lv === plan.st[i].lv && (goal ? goal.k : 'boss') === plan.st[i].goal, 'trial ' + (i + 1) + ': ' + plan.st[i].goal + ' ' + (goal && goal.k)); ok(LW === (i < 4 ? plan.st[i].len : LW), 'of its own length'); const s0 = daily.s; let t = 0;
    for (const e of en.slice()) if (!e.boss) { e.cause = 'cut'; kill(e); } ok(boss || daily.s > s0, 'kills count'); en = en.filter(e => !e.dead); if (goal && goal.k === 'altar') { goal.c = 2; goal.v = 0.999; goal.lit = 1; goal.out = goal.all; p.x = goal.x; p.y = G; }
    if (boss) { for (let g = 0; g < 12 && en.some(e => e.boss); g++) { for (const e of en.filter(e => e.boss)) { e.hp = 0; kill(e); } en = en.filter(e => !e.dead); for (let j = 0; j < 60; j++) { hitstop = 0; st = 'play'; p.inv = 9; p.hp = p.mhp; p.x = 60; step(); } } }
    while (!gate && t++ < 3000) { hitstop = 0; st = 'play'; p.inv = 9; p.hp = p.mhp; for (const e of en) if (!e.boss || t > 900) { e.hp = 0; kill(e); } qm = 0; step(); } ok(gate, 'the gate opens in trial ' + (i + 1)); pic();
    p.x = LW - 20; hitstop = 0; step(); if (i < 4) { ok(daily.log.length === i + 1 && trans > 0, 'and on'); sum += daily.log[i].s; ok(Math.abs(sum - daily.s) < 6, 'the parts add up: ' + sum + ' ' + daily.s); fin(); ok(rng === Math.random, 'free again'); }
  }
  ok(!daily && st === 'title' && DAILY.days[key].d === 1 && DAILY.days[key].s > 4000 && ACH.daily_1, 'the day is done: ' + JSON.stringify(DAILY.days[key])); ok(/The Day Is Done/.test(MODAL.innerHTML) && MODAL.innerHTML.includes(num(DAILY.days[key].s)), 'and says so');
  const text = dayText(key); ok(text.split('\\n').length === 7 && /26 December 2026/.test(text) && text.includes(num(DAILY.days[key].s)), 'a result to send: ' + text);
  // a second, worse try does not lower the best; death ends the day
  const best = DAILY.days[key].s; closeModal(); dailyStart(key); p.inv = 0; p.parry = 0; p.guard = 0; hurt(5000, 1); ok(st === 'dead' && daily.hits === 1, 'he falls'); pic(); hitstop = 0; press('atk'); free('atk'); tk('Enter', 1); step(); tk('Enter', 0); ok(!daily && st === 'title' && DAILY.days[key].s === best && DAILY.days[key].n === 2, 'the best stays'); ok(sv === 37 && p.gd === 555, 'the campaign as well');
  ok(num(0) === '0' && num(999) === '999' && num(12345.4) === '12,345' && num(1234567) === '1,234,567', 'numbers are readable');
  // days in a row
  DAILY.days = {}; for (const k of ['2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24']) DAILY.days[k] = { s: 10, n: 1 }; ok(dayStreak('2026-12-24') === 3 && dayStreak('2026-12-25') === 3 && dayStreak('2026-12-26') === 0 && dayStreak('2026-12-20') === 1, 'days in a row'); DAILY.days = {}; for (const k of ['2026-10-24', '2026-10-25', '2026-10-26', '2027-03-28']) DAILY.days[k] = { s: 5, n: 1 }; ok(dayStreak('2026-10-26') === 3, 'also when the clocks change');
  for (let i = 0; i < 90; i++) DAILY.days[dayKey(new Date(2025, 0, 1 + i))] = { s: 1, n: 1 }; dailySave(); ok(Object.keys(DAILY.days).length === 60, 'old days are forgotten');
  openDailyModal(); ok(/The Daily Descent/.test(MODAL.innerHTML) && !/undefined|NaN/.test(MODAL.innerHTML), 'the page of the day'); closeModal(); DAILY.days = {}; dailySave();
  console.log('PASS daily');
}`, ctx, { filename: 'daily-test' });
