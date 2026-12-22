// Procedural Web Audio API SFX & Adaptive Circle/Boss Soundscape (zero external assets)
const SFX = (() => {
  let ctx = null, master = null, sfxGain = null, musGain = null, noiseBuf = null, rev = null;
  let pad = null, musKey = "", nextBeat = 0, beatN = 0, bellN = 0, nextBell = 0, nextChoir = 0;
  let lastStepAt = 0, lastHeartbeatAt = 0, musTick = 0, unlocked = 0;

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
        master.connect(comp);
        comp.connect(ctx.destination);
        rev = ctx.createConvolver();
        const rl = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, rl, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < rl; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
        rev.buffer = ir;
        const wet = ctx.createGain(); wet.gain.value = 0.55; rev.connect(wet); wet.connect(master);
        const sSend = ctx.createGain(); sSend.gain.value = 0.16; sfxGain.connect(sSend); sSend.connect(rev);
        const mSend = ctx.createGain(); mSend.gain.value = 0.5; musGain.connect(mSend); mSend.connect(rev);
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
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(m, t, 0.02);
    sfxGain.gain.setTargetAtTime(s, t, 0.02);
    musGain.gain.setTargetAtTime(b, t, 0.03);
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
  // an "ah" choir: detuned saws through two vowel formants, slow swell
  const choir = (f0, dur, vol) => {
    const c = ensure();
    if (!c || !unlocked || c.state !== "running") return;
    const t = c.currentTime, g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
    f1.type = f2.type = "bandpass"; f1.frequency.value = 730; f2.frequency.value = 1090; f1.Q.value = f2.Q.value = 6;
    f1.connect(g); f2.connect(g); g.connect(musGain);
    for (const dt of [-9, 0, 8]) for (const m of [1, 1.5]) {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f0 * m; o.detune.value = dt;
      o.connect(f1); o.connect(f2); o.start(t); o.stop(t + dur + 0.05);
    }
  };

  const CIRCLE_NOTES = [110, 116.5, 98, 123.5, 103.8, 130.8, 92.5, 116.5, 87.3];
  // Four-note shapes keep the shared sound palette while giving each circle a recognizable identity.
  const CIRCLE_MOTIFS = [
    [0, 1, 4, 2], [0, 3, 1, 5], [0, 2, 0, 4],
    [0, 4, 5, 3], [0, 1, 3, 6], [0, 5, 2, 6],
    [0, 1, 0, 4], [0, 3, 6, 2], [0, 2, 5, 1]
  ];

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
    hit(heavy, crit) {
      osc("triangle", heavy ? 140 : 190, 42, heavy ? 0.14 : 0.09, heavy ? 0.24 : 0.16);
      noise(0.08, "lowpass", heavy ? 1200 : 1700, 1, 0.18);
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
      osc("sawtooth", 150, 52, 0.22, 0.24);
      noise(0.16, "lowpass", 650, 1.5, 0.2);
    },
    shatter() {
      for (let i = 0; i < 4; i++) osc("square", 900 - i * 160, 320, 0.12, 0.09, sfxGain, i * 0.028);
      noise(0.24, "highpass", 1400, 1.2, 0.2);
    },
    jump() { osc("sine", 180, 360, 0.11, 0.11); },
    land() { osc("sine", 110, 45, 0.08, 0.12); noise(0.06, "lowpass", 360, 1, 0.08); },
    roll() { noise(0.14, "bandpass", 520, 1.2, 0.14); osc("sine", 220, 95, 0.11, 0.07); },
    step() {
      const now = performance.now();
      if (now - lastStepAt < 180) return;
      lastStepAt = now;
      noise(0.035, "lowpass", 340, 1, 0.045);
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
    },
    roar() {
      osc("sawtooth", 96, 44, 0.45, 0.22);
      osc("triangle", 144, 58, 0.4, 0.16);
      noise(0.38, "lowpass", 420, 2, 0.16);
    },
    bossIntro(bi, circle) {
      const root = CIRCLE_NOTES[circle % CIRCLE_NOTES.length];
      const tones = [1, 1.189, 1.498];
      const lead = tones[bi % tones.length];
      osc("sine", root * lead * 1.5, root * lead * 0.75, 0.72, 0.105);
      osc(bi % 2 ? "triangle" : "sawtooth", root * lead * 0.5, root * lead * 0.42, 0.48, 0.075, sfxGain, 0.08);
      noise(0.26, circle === 8 ? "highpass" : circle === 2 ? "bandpass" : "lowpass", 520 + circle * 180, 1.2, 0.055, sfxGain, 0.02);
    },
    phase() {
      osc("sawtooth", 130, 260, 0.32, 0.18);
      osc("sine", 196, 392, 0.42, 0.14, sfxGain, 0.08);
      noise(0.3, "bandpass", 800, 1.5, 0.16);
    },
    fuse() {
      [392, 493.88, 587.33, 783.99].forEach((f, i) => osc("sine", f, f * 1.01, 0.35, 0.11, sfxGain, i * 0.06));
    },
    gate() {
      osc("triangle", 82, 48, 0.55, 0.2);
      noise(0.45, "lowpass", 260, 2, 0.14);
    },
    cast(pk) {
      if (pk === "ice") osc("sine", 1180, 580, 0.14, 0.09);
      else if (pk === "verse") osc("triangle", 480, 720, 0.16, 0.08);
      else if (pk === "coin") osc("sine", 880, 1174, 0.1, 0.09);
      else if (pk === "thunder") { noise(0.32, "lowpass", 1100, 1.1, 0.2); osc("sawtooth", 240, 55, 0.3, 0.11); }
      else noise(0.14, "bandpass", 640, 1.6, 0.1);
    },
    ui() { osc("triangle", 520, 440, 0.045, 0.07); },
    hover() { osc("sine", 980, 1240, 0.035, 0.025); },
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
    tickMusic(ci, boss, enraged, playing, lowHp) {
      if (!ctx || !unlocked || ctx.state !== "running") return;
      musTick++;
      const now = ctx.currentTime;
      if (playing && lowHp && performance.now() - lastHeartbeatAt > 950) {
        lastHeartbeatAt = performance.now();
        osc("sine", 64, 38, 0.12, 0.13);
        osc("sine", 58, 34, 0.14, 0.09, sfxGain, 0.16);
      }
      const root = CIRCLE_NOTES[ci % CIRCLE_NOTES.length];
      const mode = !playing ? "menu" : boss ? (enraged ? "rage" : "boss") : "trial";
      // the drone: two detuned saws and a sub through a slowly breathing low-pass
      if (!pad) {
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 380; f.Q.value = 3;
        const g = ctx.createGain(); g.gain.value = 0.0001;
        const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
        const os = [["sawtooth", 1, -7], ["sawtooth", 1, 7], ["sine", 0.5, 0], ["triangle", 1.5, 3]].map(([t, m, d]) => {
          const o = ctx.createOscillator(); o.type = t; o.frequency.value = root * m; o.detune.value = d; o.connect(f); o.start(); return [o, m];
        });
        f.connect(g); g.connect(musGain);
        pad = { f, g, os };
      }
      const key = mode + ci;
      if (key !== musKey) {
        musKey = key; nextBeat = now + 0.1; beatN = 0; bellN = 0; nextBell = now + 1.2; nextChoir = now + 4;
        for (const [o, m] of pad.os) o.frequency.setTargetAtTime(root * m, now, 0.6);
        pad.g.gain.setTargetAtTime(mode === "menu" ? 0.028 : mode === "trial" ? 0.04 : 0.05, now, 0.8);
        pad.f.frequency.setTargetAtTime(mode === "rage" ? 900 : mode === "boss" ? 620 : 380, now, 1.2);
      }
      const at = t => Math.max(0, t - now);
      const SC = [1, 1.0595, 1.189, 1.335, 1.498, 1.587, 1.782, 2]; // phrygian: the old church mode of dread
      // a slow, sparse bell melody (all modes) and a distant choir (outside boss fights)
      if (now >= nextBell) {
        const motif = CIRCLE_MOTIFS[ci % CIRCLE_MOTIFS.length];
        const offset = mode === "rage" ? 3 : mode === "boss" ? 2 : 0;
        const degree = motif[(bellN++ + offset) % motif.length];
        const n = root * 4 * SC[degree];
        osc("sine", n, n, 2.2, mode === "menu" ? 0.03 : 0.035, musGain, 0);
        osc("triangle", n * 2.01, n * 2, 1.1, 0.012, musGain, 0);
        if (R0() < 0.35) osc("sine", n * 1.498, n * 1.498, 1.8, 0.018, musGain, 0.18);
        nextBell = now + (mode === "trial" || mode === "menu" ? 1.6 + R0() * 2.2 : 2.4 + R0() * 1.6);
      }
      if ((mode === "trial" || mode === "menu") && now >= nextChoir) {
        choir(root * 2 * SC[[0, 2, 4][(R0() * 3) | 0]], 5.5, 0.045);
        nextChoir = now + 7 + R0() * 6;
      }
      if (mode === "boss" || mode === "rage") {
        const bpm = mode === "rage" ? 138 : 112, spb = 60 / bpm / 2; // eighth notes
        while (nextBeat < now + 0.15) {
          const d = at(nextBeat), b = beatN % 16;
          if (b % 4 === 0) { osc("sine", 130, 38, 0.32, 0.2, musGain, d); noise(0.05, "lowpass", 600, 1, 0.08, musGain, d); }
          if (b === 4 || b === 12) noise(0.16, "bandpass", 1700, 0.9, 0.09, musGain, d);
          if (mode === "rage" || b % 2 === 0) noise(0.03, "highpass", 7000, 1, 0.025, musGain, d);
          const deg = [0, 0, 1, 0, 3, 0, 1, 2][(beatN >> 1) % 8];
          if (b % 2 === 0) osc("sawtooth", root * 0.5 * SC[deg], root * 0.5 * SC[deg] * 0.98, spb * 1.8, 0.05, musGain, d);
          beatN++; nextBeat += spb;
        }
      } else nextBeat = now + 0.1;
    }
  };
})();
