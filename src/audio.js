// The mixing desk, and the plain sounds that are made on the spot with a few oscillators. Music, air, blows, steps and voices are played by src/band.js.
const SFX = (() => {
  let ctx = null, master = null, sfxGain = null, musGain = null, airGain = null, desk = null, noiseBuf = null, rev = null;
  let lastStepAt = 0, lastHeartbeatAt = 0, unlocked = 0, faults = 0, press = "";

  const ensure = () => {
    if (typeof window === "undefined") return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain();
        sfxGain = ctx.createGain();
        musGain = ctx.createGain();
        sfxGain.connect(master);
        musGain.connect(master);
        // a little glue and a cavern reverb (generated impulse, no files)
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.22;
        const lim = ctx.createDynamicsCompressor();   // the last guard: whatever happens at once, nothing crackles
        lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09;
        master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
        rev = ctx.createConvolver();
        const rl = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, rl, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < rl; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
        rev.buffer = ir;
        const wet = ctx.createGain(); wet.gain.value = 0.55; rev.connect(wet); wet.connect(master);
        const sSend = ctx.createGain(); sSend.gain.value = 0.16; sfxGain.connect(sSend); sSend.connect(rev);
        const mSend = ctx.createGain(); mSend.gain.value = 0.4; musGain.connect(mSend); mSend.connect(rev);
        airGain = ctx.createGain(); airGain.connect(master);
        // the music passes a door that can be closed (paused, or dead), and steps back when somebody speaks
        const duck = ctx.createGain(), muf = ctx.createBiquadFilter(), vox = ctx.createGain(); muf.type = "lowpass"; muf.frequency.value = 18000; muf.Q.value = 0.5; duck.connect(muf); muf.connect(musGain); vox.connect(sfxGain);
        desk = { ctx, sfx: sfxGain, mus: duck, duck, muf, air: airGain, vox, rev, wet };
        const len = Math.floor(ctx.sampleRate * 0.5);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        applyVol();
      } catch (e) {
        ctx = null;
      }
    }
    return ctx;
  };

  const applyVol = () => {
    if (!ctx || !master) return;
    const m = typeof SET !== "undefined" ? (SET.mute ? 0 : SET.volM ?? 0.8) : 0.8;
    const s = typeof SET !== "undefined" ? (SET.volS ?? 0.85) : 0.85;
    const b = typeof SET !== "undefined" ? (SET.volB ?? 0.55) : 0.55;
    const a = typeof SET !== "undefined" ? (SET.volA ?? 0.7) : 0.7;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(m, t, 0.02);
    sfxGain.gain.setTargetAtTime(s, t, 0.02);
    musGain.gain.setTargetAtTime(b * 1.35, t, 0.03);
    airGain.gain.setTargetAtTime(a * 1.15, t, 0.03);
  };

  const unlock = () => {
    const c = ensure();
    if (!c) return;
    if (c.state === "suspended") c.resume().catch(() => {});
    unlocked = 1;
    applyVol();
  };

  const osc = (type, f0, f1, dur, vol, dest = sfxGain, delay = 0) => {
    const c = ensure();
    if (!c || !unlocked || c.state !== "running") return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  };

  const noise = (dur, filterType, freq, q, vol, dest = sfxGain, delay = 0) => {
    const c = ensure();
    if (!c || !unlocked || !noiseBuf || c.state !== "running") return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest || sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  };

  const R0 = Math.random;
  return {
    unlock,
    applyVol,
    setSuspended(hidden) {
      if (!ctx) return;
      if (hidden && ctx.state === "running") ctx.suspend().catch(() => {});
      else if (!hidden && unlocked && ctx.state === "suspended") ctx.resume().catch(() => {});
    },
    swing(kind) {
      if (kind === "cleaver" || kind === "greatsword") {
        noise(0.18, "bandpass", 420, 1.4, 0.18);
        osc("triangle", 190, 68, 0.16, 0.14);
      } else if (kind === "scythe" || kind === "whip") {
        noise(0.15, "bandpass", 950, 2.2, 0.16);
        osc("sine", 540, 180, 0.12, 0.08);
      } else if (kind === "spear") {
        noise(0.11, "highpass", 1300, 1.8, 0.14);
        osc("triangle", 380, 140, 0.09, 0.08);
      } else {
        noise(0.09, "bandpass", 760, 1.6, 0.12);
        osc("sine", 280, 110, 0.08, 0.08);
      }
    },
    hit(heavy, crit, e) {   // e: who is struck. Flesh, hide, bone, armour, gold, ice and stone each answer in their own way.
      if (BAND.blow(e, heavy, crit)) { if (heavy) osc("sine", 120, 40, 0.16, 0.2); }
      else { osc("triangle", heavy ? 140 : 190, 42, heavy ? 0.14 : 0.09, heavy ? 0.24 : 0.16); noise(0.08, "lowpass", heavy ? 1200 : 1700, 1, 0.18); }
      if (crit) {
        osc("sawtooth", 520, 880, 0.09, 0.12);
        osc("sine", 1040, 620, 0.14, 0.12, sfxGain, 0.02);
      }
    },
    bossStagger() {
      // A bright ringing tail over a low impact separates a boss parry from ordinary weapon hits.
      osc("triangle", 1320, 760, 0.12, 0.17);
      osc("sine", 880, 660, 0.3, 0.1, sfxGain, 0.045);
      osc("triangle", 118, 46, 0.17, 0.13);
      noise(0.1, "highpass", 2100, 1.6, 0.07);
    },
    parry() {
      osc("triangle", 980, 1420, 0.14, 0.22);
      osc("sine", 1680, 1240, 0.24, 0.16, sfxGain, 0.01);
      noise(0.06, "highpass", 2400, 2, 0.12);
    },
    hurt() {
      if (BAND.blow(null, 1)) { osc("sawtooth", 150, 52, 0.22, 0.14); return; }
      osc("sawtooth", 150, 52, 0.22, 0.24);
      noise(0.16, "lowpass", 650, 1.5, 0.2);
    },
    shatter() {
      for (let i = 0; i < 4; i++) osc("square", 900 - i * 160, 320, 0.12, 0.09, sfxGain, i * 0.028);
      noise(0.24, "highpass", 1400, 1.2, 0.2);
    },
    jump() { osc("sine", 180, 360, 0.11, 0.11); },
    land(k) {   // 1: Dante comes down, 2: with a plunging blade; nothing: something heavy strikes the ground
      if (k) { osc("sine", 110, 45, 0.08, 0.1 * k); if (k > 1) BAND.slam(); if (!BAND.step(1)) noise(0.06, "lowpass", 360, 1, 0.08); return; }
      osc("sine", 96, 33, 0.3, 0.26); if (!BAND.slam()) noise(0.14, "lowpass", 420, 1, 0.16);
    },
    roll() { noise(0.14, "bandpass", 520, 1.2, 0.14); osc("sine", 220, 95, 0.11, 0.07); },
    step() {
      const now = performance.now();
      if (now - lastStepAt < 180) return;
      lastStepAt = now;
      if (!BAND.step()) noise(0.035, "lowpass", 340, 1, 0.045);
    },
    coin() {
      osc("sine", 1046, 1318, 0.08, 0.11);
      osc("sine", 1568, 1568, 0.12, 0.09, sfxGain, 0.05);
    },
    heal() {
      osc("sine", 440, 660, 0.16, 0.1);
      osc("sine", 554, 880, 0.22, 0.09, sfxGain, 0.06);
    },
    telegraph() {
      // Two rising notes and a bright edge read clearly through the ambience.
      osc("triangle", 520, 760, 0.11, 0.12);
      osc("sine", 1040, 800, 0.08, 0.045, sfxGain, 0.1);
      noise(0.06, "highpass", 2200, 1.4, 0.035, sfxGain, 0.02);
      BAND.grunt();
    },
    roar() {
      if (BAND.cry() || BAND.growl()) return;
      osc("sawtooth", 96, 44, 0.45, 0.22);
      osc("triangle", 144, 58, 0.4, 0.16);
      noise(0.38, "lowpass", 420, 2, 0.16);
    },
    bossIntro(bi) {   // a gong for the one who stands up
      if (!BAND.play("i|gong|36", { g: 0.7, rate: 0.9 + (bi % 5) * 0.06, far: 0.4 })) { osc("sine", 82, 41, 1.4, 0.2); osc("triangle", 164 + bi * 4, 82, 0.9, 0.06); }
      osc("sine", 62, 30, 0.9, 0.22); noise(0.26, "lowpass", 620, 1.2, 0.07, sfxGain, 0.02);
    },
    phase() {
      osc("sawtooth", 130, 260, 0.32, 0.18);
      osc("sine", 196, 392, 0.42, 0.14, sfxGain, 0.08);
      noise(0.3, "bandpass", 800, 1.5, 0.16);
      BAND.cry();
    },
    fuse() {
      [392, 493.88, 587.33, 783.99].forEach((f, i) => osc("sine", f, f * 1.01, 0.35, 0.11, sfxGain, i * 0.06));
    },
    hooves() {   // a horse, far off
      for (const t of [0, 0.09, 0.3, 0.39]) { osc("sine", 96, 48, 0.07, 0.1, sfxGain, t); noise(0.05, "lowpass", 420, 1, 0.08, sfxGain, t); }
    },
    gate() {
      osc("triangle", 82, 48, 0.55, 0.2);
      noise(0.45, "lowpass", 260, 2, 0.14);
    },
    cast(pk) {
      if (pk === "ice") osc("sine", 1180, 580, 0.14, 0.09);
      else if (pk === "verse") osc("triangle", 480, 720, 0.16, 0.08);
      else if (pk === "coin") osc("sine", 880, 1174, 0.1, 0.09);
      else if (pk === "thunder") { noise(0.12, "highpass", 1800, 0.7, 0.12); for (let i = 0; i < 7; i++) noise(0.5, "lowpass", 900 - i * 110, 0.8, 0.3 * (1 - i * 0.12) * (0.6 + R0() * 0.5), sfxGain, i * 0.17 + R0() * 0.06); osc("sine", 70, 34, 1.1, 0.2, sfxGain, 0.05); }
      else noise(0.14, "bandpass", 640, 1.6, 0.1);
    },
    click() { noise(0.02, "highpass", 3000, 1, 0.12); osc("square", 1900, 900, 0.03, 0.04); },
    // ----- Dante's swordsmanship (src/moves.js) -----
    skid() { noise(0.17, "bandpass", 1500, 0.9, 0.06); noise(0.12, "lowpass", 420, 1, 0.05, sfxGain, 0.02); },
    perfect() { [1, 2.02, 3.01, 4.24, 6.3].forEach((m, i) => osc("sine", 880 * m, 878 * m, 1.1 / (1 + i * 0.6), 0.13 / (1 + i * 0.7))); osc("sine", 70, 34, 0.5, 0.2); noise(0.05, "highpass", 3400, 1, 0.12); },
    charge() { osc("sine", 82, 236, 0.42, 0.07); osc("triangle", 164, 470, 0.42, 0.03, sfxGain, 0.03); },
    ready() { osc("triangle", 1320, 1760, 0.12, 0.09); osc("sine", 2640, 2640, 0.24, 0.05, sfxGain, 0.02); },
    heavySwing() { noise(0.2, "bandpass", 420, 0.8, 0.2); osc("sine", 260, 70, 0.2, 0.1); },
    heavy() { osc("sine", 128, 30, 0.4, 0.3); osc("triangle", 88, 40, 0.24, 0.2); noise(0.2, "lowpass", 760, 0.8, 0.24); noise(0.3, "highpass", 2400, 0.7, 0.05, sfxGain, 0.05); },
    cut() { noise(0.16, "highpass", 1900, 1.4, 0.16); noise(0.2, "bandpass", 900, 0.9, 0.12, sfxGain, 0.02); osc("sawtooth", 640, 170, 0.13, 0.05); },
    launch() { osc("sine", 170, 620, 0.17, 0.13); noise(0.14, "bandpass", 1200, 1, 0.1); },
    finish(k) {   // 0 = the blade is drawn back, 1 = it bites, 2 = the end
      if (!k) { noise(0.3, "highpass", 2800, 2.4, 0.06); osc("sine", 120, 60, 0.3, 0.12); return; }
      noise(0.07, "highpass", 2300, 1.6, 0.2); osc("sawtooth", 420, 90, 0.12, 0.09); osc("sine", 150, 36, 0.3, 0.26); noise(0.22, "lowpass", 640, 1, 0.18, sfxGain, 0.01);
      if (k > 1) { osc("sine", 62, 30, 0.7, 0.28, sfxGain, 0.02); [1, 1.5, 2.4].forEach((m, i) => osc("sine", 330 * m, 326 * m, 0.8, 0.05 / (1 + i), sfxGain, 0.05)); }
    },
    spot() { osc("sawtooth", 210, 95, 0.17, 0.05); osc("square", 330, 480, 0.07, 0.022, sfxGain, 0.02); },   // a foe has seen him
    gulp() { osc("sine", 160, 58, 0.2, 0.13); noise(0.12, "lowpass", 520, 1, 0.1, sfxGain, 0.05); },
    clang(v = 1) { [1, 2.76, 5.4, 8.93].forEach((m, i) => osc("sine", 410 * m, 408 * m, 0.7 / (1 + i * 0.7), 0.1 * v / (1 + i * 0.6))); noise(0.03, "highpass", 2600, 1, 0.12 * v); },
    smash(kind) {
      if (kind === "urn") { for (let i = 0; i < 4; i++) osc("triangle", 1500 + R0() * 1600, 700, 0.07, 0.06, sfxGain, i * 0.022); noise(0.12, "highpass", 2400, 1, 0.13); }
      else if (kind === "bonepile") { BAND.play("h|bone|1", { g: 0.6, rate: 1.1 }); BAND.play("h|bone|2", { g: 0.5, rate: 0.9, at: 0.07 }); for (let i = 0; i < 5; i++) osc("square", 620 + R0() * 500, 380, 0.035, 0.05, sfxGain, i * 0.03); noise(0.06, "bandpass", 1500, 2, 0.1); }
      else if (kind === "chest") { BAND.play("h|wood|0", { g: 0.8, rate: 0.8 }); osc("triangle", 210, 90, 0.1, 0.2); noise(0.12, "bandpass", 900, 1.4, 0.18); noise(0.05, "highpass", 2600, 1, 0.08, sfxGain, 0.05); }
      else if (kind === "brazier") { SFX.clang(0.8); noise(0.35, "lowpass", 900, 0.8, 0.14, sfxGain, 0.04); }
      else { BAND.play("h|stone|1", { g: 0.7, rate: 0.7 }); osc("triangle", 130, 44, 0.16, 0.2); noise(0.24, "lowpass", 700, 1, 0.22); for (let i = 0; i < 4; i++) noise(0.05, "bandpass", 700 + R0() * 900, 3, 0.09, sfxGain, 0.06 + i * 0.05 * R0() + i * 0.03); }
    },
    // ----- arenas and endings (src/arena.js, src/ends.js) -----
    turn(kind) {   // the ground changes under the fight
      if (kind === "flood") { noise(1.7, "lowpass", 520, 0.7, 0.24); noise(1.3, "bandpass", 900, 0.6, 0.1, sfxGain, 0.25); osc("sine", 64, 38, 1.2, 0.18); for (let i = 0; i < 5; i++) osc("sine", 190 + R0() * 160, 90, 0.16, 0.05, sfxGain, 0.4 + i * 0.17); }
      else if (kind === "freeze") { for (let i = 0; i < 4; i++) BAND.play("h|ice|" + i % 3, { g: 0.7, rate: 0.5 - i * 0.09, at: i * 0.21, far: 0.5 }); for (let i = 0; i < 12; i++) osc("triangle", 1900 + R0() * 2600, 1500 + R0() * 900, 0.09, 0.045, sfxGain, i * 0.055 + R0() * 0.05); noise(1.2, "highpass", 3600, 0.8, 0.07); osc("sine", 98, 48, 1.1, 0.16); }
      else if (kind === "burn") { noise(1.4, "lowpass", 1100, 0.6, 0.24); noise(0.9, "bandpass", 2400, 1, 0.08, sfxGain, 0.08); osc("sawtooth", 74, 52, 0.8, 0.08); }
      else if (kind === "chime") { [1, 1.5, 2, 2.52, 3.02].forEach((m, i) => osc("sine", 392 * m, 390 * m, 1.6 - i * 0.2, 0.06, sfxGain, i * 0.09)); }
      else if (kind === "gale") { noise(2.2, "bandpass", 420, 0.7, 0.2); noise(1.8, "bandpass", 1250, 1.8, 0.07, sfxGain, 0.3); }
      else if (kind === "groan") { osc("sawtooth", 92, 58, 1.1, 0.07); osc("sawtooth", 121, 76, 1, 0.05, sfxGain, 0.1); osc("sawtooth", 71, 49, 1.3, 0.05, sfxGain, 0.22); noise(1, "bandpass", 480, 1.4, 0.07); }
      else { osc("triangle", 92, 30, 0.7, 0.26); noise(0.9, "lowpass", 480, 0.8, 0.28); for (let i = 0; i < 7; i++) noise(0.07, "bandpass", 500 + R0() * 900, 2.4, 0.1, sfxGain, 0.12 + i * 0.09 + R0() * 0.05); }
    },
    verse(i) { const f = 293.66 * Math.pow(2, [0, 2, 3, 7, 8, 12, 14, 15, 19][(i * 5) % 9] / 12); osc("triangle", f, f * 0.998, 0.7, 0.07); osc("sine", f * 2, f * 2, 0.35, 0.03); },   // a plucked string for every letter
    gild(u) { const f = 660 * (1 + u); osc("sine", f, f * 1.02, 0.4, 0.05); osc("sine", f * 2.76, f * 2.76, 0.25, 0.025, sfxGain, 0.03); },
    oar() { noise(0.55, "lowpass", 620, 0.7, 0.14); noise(0.34, "bandpass", 1500, 1.4, 0.05, sfxGain, 0.16); osc("sine", 150, 90, 0.3, 0.03, sfxGain, 0.05); },
    creak() { osc("sawtooth", 130 + R0() * 60, 84 + R0() * 40, 0.22, 0.05); noise(0.14, "bandpass", 760 + R0() * 500, 5, 0.12); },
    // ----- the menus: every kind of button has its own answer -----
    pressing(k) { press = k; },   // which kind is under the finger (ui.js)
    ui(k = press) {
      press = ""; const v = R0() * 3 | 0;
      if (k === "go") {   // down he goes
        BAND.play("i|gong|36", { g: 0.8, rate: 0.84, far: 0.5 }); BAND.play("h|plate|0", { g: 0.3, rate: 0.62, far: 0.4 });
        osc("sine", 74, 31, 0.9, 0.24); noise(0.45, "bandpass", 520, 0.8, 0.09); noise(0.3, "highpass", 2400, 0.8, 0.03, sfxGain, 0.05);
      } else if (k === "open") { BAND.play("i|chain|60", { g: 0.16, rate: 0.8 + R0() * 0.1 }); if (!BAND.play("s|slab|" + v, { g: 0.3, rate: 0.72 })) osc("triangle", 330, 440, 0.06, 0.07); noise(0.16, "bandpass", 700, 0.9, 0.045); }
      else if (k === "back") { if (!BAND.play("s|slab|" + v, { g: 0.32, rate: 0.6 })) osc("triangle", 400, 260, 0.06, 0.07); osc("sine", 210, 110, 0.11, 0.07); }
      else if (k === "tab") { noise(0.07, "highpass", 2600, 0.8, 0.05); noise(0.09, "bandpass", 1300, 1.1, 0.05, sfxGain, 0.03); osc("triangle", 460, 420, 0.035, 0.04); }   // a page turned
      else if (k === "pick") { if (!BAND.play("h|plate|" + (v & 1), { g: 0.2, rate: 1.5 + R0() * 0.12 })) osc("triangle", 700, 760, 0.06, 0.06); osc("sine", 587, 587, 0.09, 0.035); }
      else { osc("triangle", 520, 440, 0.045, 0.06); BAND.play("s|slab|" + v, { g: 0.22, rate: 0.95 }); }
    },
    coming(k) {   // he enters a trial: 0 the fall, 1 the ground, 2 the embers gather, 3 the sword is his again
      if (k === 0) { osc("sine", 620, 150, 0.4, 0.05); noise(0.4, "bandpass", 900, 0.7, 0.07); }
      else if (k === 1) { BAND.play("h|stone|0", { g: 0.6, rate: 0.7, far: 0.25 }); osc("sine", 96, 40, 0.2, 0.18); noise(0.16, "lowpass", 700, 0.8, 0.08); }
      else if (k === 2) { osc("sine", 70, 210, 0.75, 0.09); noise(0.5, "highpass", 1900, 0.8, 0.035); osc("triangle", 147, 294, 0.7, 0.03, sfxGain, 0.1); }
      else { if (!BAND.play("h|plate|1", { g: 0.35, rate: 1.25, far: 0.3 })) osc("triangle", 700, 880, 0.12, 0.06); osc("sine", 440, 440, 0.25, 0.04); }
    },
    fallen(k) {   // his death: 0 the blow that ends it, 1 the body on the ground, 2 the bell
      if (!k) { osc("sine", 120, 28, 1.3, 0.3); noise(0.5, "lowpass", 420, 0.8, 0.14); osc("sine", 58, 44, 0.12, 0.2, sfxGain, 0.75); osc("sine", 54, 40, 0.14, 0.14, sfxGain, 0.95); }
      else if (k === 1) { BAND.play("h|stone|1", { g: 0.7, rate: 0.6, far: 0.3 }); BAND.play("h|plate|0", { g: 0.28, rate: 0.8, at: 0.09, far: 0.4 }); osc("sine", 90, 36, 0.25, 0.2); }
      else { BAND.play("i|bell|48", { g: 0.5, rate: 0.62, far: 0.7 }); BAND.play("i|gong|36", { g: 0.4, rate: 0.7, far: 0.6 }); }
    },
    hover() { const f = 900 + R0() * 120; osc("sine", f, f * 1.25, 0.035, 0.022); noise(0.018, "bandpass", 2400, 2, 0.018); },
    thunder(pan = 0, weak = 0) {   // at the very moment of the bolt
      return BAND.play("t|" + (R0() * 2 | 0), { g: weak ? 0.5 : 0.8, rate: (weak ? 0.8 : 0.92) + R0() * 0.14, pan: pan * 0.6, to: desk && desk.air, far: weak ? 0.6 : 0.4 }) ? 1 : 0;
    },
    // The Furies (src/furies.js)
    wing() { noise(0.22, "bandpass", 380, 0.9, 0.16); noise(0.16, "lowpass", 220, 1, 0.12, sfxGain, 0.07); },
    hiss() { noise(0.32, "highpass", 3800, 0.8, 0.1); noise(0.22, "bandpass", 6200, 3, 0.06, sfxGain, 0.04); },
    fire() { noise(0.45, "lowpass", 900, 0.7, 0.18); noise(0.3, "bandpass", 2200, 1.2, 0.07, sfxGain, 0.05); osc("sawtooth", 90, 60, 0.3, 0.05); },
    ash() { noise(0.7, "lowpass", 1600, 0.6, 0.2); noise(0.5, "highpass", 2600, 0.7, 0.08, sfxGain, 0.1); osc("sine", 160, 40, 0.5, 0.12); },
    screech(kind) {
      const f = kind === 3 ? 520 : kind === 2 ? 760 : 660;
      for (let i = 0; i < 3; i++) osc("sawtooth", f * (1 + i * 0.012), f * 0.62, 0.55, 0.06, sfxGain, i * 0.01);
      osc("square", f * 1.5, f * 0.9, 0.4, 0.03);
      noise(0.5, "bandpass", 2400, 2, 0.08);
    },
    ach() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc("triangle", f, f, 0.26, 0.1, sfxGain, i * 0.07));
    },
    // ----- the desk -----
    desk(any) { return desk && (any || unlocked && ctx.state === "running") ? desk : null; },   // any: also while it is asleep
    tick(lowHp) {   // once for every picture
      if (!ctx || !unlocked || ctx.state !== "running") return;
      if (lowHp && performance.now() - lastHeartbeatAt > 950) {
        lastHeartbeatAt = performance.now();
        osc("sine", 64, 38, 0.12, 0.13);
        osc("sine", 58, 34, 0.14, 0.09, sfxGain, 0.16);
      }
      if (faults > 4) return;   // a fault in the music may silence the music, never stop the game
      try { BAND.tick(moodNow()); } catch (e) { faults++; console.error("sound:", e); }
    }
  };
})();
