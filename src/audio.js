// Procedural Web Audio API SFX & Adaptive Circle/Boss Soundscape (zero external assets)
const SFX = (() => {
  let ctx = null, master = null, sfxGain = null, musGain = null, noiseBuf = null;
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
        master.connect(ctx.destination);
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

  const CIRCLE_NOTES = [110, 116.5, 98, 123.5, 103.8, 130.8, 92.5, 116.5, 87.3];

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
    telegraph() { osc("triangle", 620, 420, 0.09, 0.09); },
    roar() {
      osc("sawtooth", 96, 44, 0.45, 0.22);
      osc("triangle", 144, 58, 0.4, 0.16);
      noise(0.38, "lowpass", 420, 2, 0.16);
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
    ach() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc("triangle", f, f, 0.26, 0.1, sfxGain, i * 0.07));
    },
    tickMusic(ci, boss, enraged, playing, lowHp) {
      if (!ctx || !unlocked || ctx.state !== "running") return;
      musTick++;
      if (playing && lowHp && performance.now() - lastHeartbeatAt > 950) {
        lastHeartbeatAt = performance.now();
        osc("sine", 64, 38, 0.12, 0.13);
        osc("sine", 58, 34, 0.14, 0.09, sfxGain, 0.16);
      }
      if (!playing) {
        if (musTick % 180 === 0) osc("sine", 98, 92, 2.2, 0.045, musGain);
        return;
      }
      const root = CIRCLE_NOTES[ci % CIRCLE_NOTES.length];
      if (!boss) {
        if (musTick % 120 === 0) {
          osc("sine", root, root * 0.99, 1.8, 0.06, musGain);
          osc("triangle", root * 1.5, root * 1.49, 1.2, 0.025, musGain, 0.25);
        }
        if (ci === 1 && musTick % 90 === 0) noise(0.6, "bandpass", 520, 3.2, 0.025, musGain);
        if ((ci === 5 || ci === 6) && musTick % 110 === 0) noise(0.45, "lowpass", 360, 2, 0.03, musGain);
        if (ci === 8 && musTick % 140 === 0) osc("sine", root * 4, root * 3.98, 0.7, 0.02, musGain);
      } else {
        const beat = enraged ? 22 : 30;
        if (musTick % beat === 0) {
          const step = (musTick / beat) | 0;
          const deg = [1, 1, 1.189, 1.334, 1.498, 1.189][step % 6];
          osc("sawtooth", root * deg * 0.5, root * deg * 0.48, 0.22, 0.055, musGain);
          if (step % 2 === 0) noise(0.08, "lowpass", 280, 1.4, 0.045, musGain);
        }
      }
    }
  };
})();
