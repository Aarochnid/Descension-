// ===== Scenes: what is watched instead of played =====
// A scene is a list of shots, one after another. A shot has a length in steps (T), a painter draw(t, u) with u running from 0 to 1, words (say, by),
// and, if it likes, begin() and step(t). Any key goes on to the next shot, and holding it passes over all that is only told; the game continues with next().
// A shot with pick = [{ t, h }, { t, h }] asks something: it waits until one of the two is chosen and goes on with the shots that done(0 or 1) returns.
let scene = null, SCP = {};     // SCP: pictures painted for this scene only; they are thrown away with it
const sPic = (k, w, h, paint, res = 2, top = 0) => SCP[k] || (SCP[k] = wTile(w, h, top, Math.min(res, RS), paint));

function playScene(shots, next) {
  scene = { shots, i: 0, t: 0, next, over: 0, cut: 0 }; SCP = {};
  if (st === "title") st = "play";
  for (const k in P) delete P[k];
  document.body.classList.add("scene"); shotBegin();
}
function shotBegin() { const q = scene.shots[scene.i]; if (q.begin) q.begin(); }
function shotGo(i) {   // on to shot i; two shots of the same picture follow each other without a cut
  const S = scene, a = S.shots[S.i], b = S.shots[i]; S.i = i; S.t = 0; S.sel = -1; S.cut = b.k && b.k === a.k ? 0 : 24; shotBegin();
}
function sceneEnd() { const S = scene; S.over = 1; const next = S.next; triggerTransition(() => { sceneOff(); next(); }); }
function sceneOff() { scene = null; SCP = {}; document.body.classList.remove("scene"); fitHud(); }
const SKIP_T = 44;   // steps a key is held to pass over what is told
function stepScene() {
  const S = scene, q = S.shots[S.i]; if (S.over) return;
  S.t++; if (S.cut > 0) S.cut--; if (q.step) q.step(S.t);
  if (!(key("Enter", "Space") || keyAct("atk") || keyAct("use") || keyAct("jump"))) { S.free = 1; S.hold = 0; } else if (S.free && !q.pick) S.hold++;   // a key still held from the fight does not count
  if (S.hold >= SKIP_T) { S.hold = S.free = 0; const j = S.shots.findIndex((z, i) => i > S.i && z.pick); if (j > 0) shotGo(j); else sceneEnd(); return; }
  if (q.pick) { stepPick(); return; }
  const on = S.t > (S.i ? 12 : 40) && (pr("Enter") || pr("Space") || prAct("atk") || prAct("use") || prAct("jump") || prAct("roll") || prAct("parry"));
  if (on && q.words && S.t < q.words) { S.t = Math.max(S.t, q.words); return; }   // the first press only finishes the line
  if (S.t < q.T && !on) return;
  if (S.i < S.shots.length - 1) shotGo(S.i + 1); else sceneEnd();
}

// ---------- a choice ----------
const pickW = () => Math.min(228, 196 * TS()), pickH = () => 27 * TS(), pickBox = i => [W / 2 + (i ? 6 : -6 - pickW()), H - 8 - pickH()];
function stepPick() {
  const S = scene; if (S.t < 26) return;   // nobody decides by pressing on
  const l = prAct("left"), r = prAct("right"), d = prAct("down") || pr("ArrowUp") || prAct("up");
  if (l || r || d) { S.sel = d ? (S.sel === 0 ? 1 : 0) : l ? 0 : 1; SFX.ui(); return; }
  if (pr("Enter") || pr("Space") || prAct("atk") || prAct("use")) { if (S.sel >= 0) pickDone(S.sel); else S.ask = 30; }
  if (S.ask > 0) S.ask--;
}
function pickDone(i) {
  const S = scene, q = S.shots[S.i]; SFX.ui(); S.shots.splice(S.i + 1, 0, ...(q.done(i) || []));
  if (S.i < S.shots.length - 1) shotGo(S.i + 1); else sceneEnd();
}
function sceneTap(x, y) {   // a finger or the mouse at (x, y), in units. Returns 1 if the scene has used it up
  const S = scene, q = S && S.shots[S.i]; if (!q || !q.pick) return 0;
  if (S.t >= 26 && !S.over) for (const i of [0, 1]) { const [a, b] = pickBox(i); if (x > a - 3 && x < a + pickW() + 3 && y > b - 6 && y < b + pickH() + 6) { S.sel = i; pickDone(i); return 1; } }
  return 1;
}
function drawPick(q, S) {
  const g = sPic("band", 4, 60, bandPaint, 1); X.drawImage(g, 0, H - 104, W, 104);
  const a = Math.max(0, Math.min(1, (S.t - 6) / 20)), k = TS(), PW = pickW(), PH = pickH(), L = wrapText(q.say, 420, READ(11.5)); X.textAlign = "center"; X.globalAlpha = a; X.font = READ(11.5); X.fillStyle = "#f0e4c8";
  L.forEach((s, i) => X.fillText(s, W / 2, H - 23 - PH - (L.length - 1 - i) * 13 * k));
  q.pick.forEach((o, i) => {
    const [x, y] = pickBox(i), on = S.sel === i, lit = on || S.ask > 0; X.globalAlpha = a;
    X.fillStyle = on ? "#3a1c10f2" : "#120a0cee"; X.fillRect(x, y, PW, PH); X.strokeStyle = lit ? "#ffe07a" : "#8a6a3a"; X.lineWidth = on ? 1.6 : 1; X.strokeRect(x + 0.5, y + 0.5, PW - 1, PH - 1);
    X.fillStyle = on ? "#fff4d0" : "#e0d0ac"; X.font = FONT(9); X.fillText(o.t, x + PW / 2, y + (o.h ? 11.5 : 16.5) * k, PW - 10); if (o.h) { X.font = READ(8.2); X.fillStyle = on ? "#f0cc88" : "#b8a070"; X.fillText(o.h, x + PW / 2, y + 21.5 * k, PW - 8); }
  });
  X.globalAlpha = 1;
}
const acc0 = () => paused || typeof acc !== "number" ? 0 : Math.min(1, acc / STEP_MS);   // what is left of a step between two pictures, so that a scene glides on a fast display
function drawScene() {
  const S = scene, q = S.shots[S.i], tick = acc0();
  X.save(); q.draw(S.t + (S.over ? 0 : tick), Math.min(1, S.t / q.T)); X.restore();
  X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
  if (S.cut > 0) { X.globalAlpha = S.cut / 24; X.fillStyle = "#050203"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; }
  sceneWords(q, S.t);
}

// Words are broken into lines once and then remembered.
const WRAPS = new Map();
function wrapText(s, w, font) {
  const k = font + w + s; let L = WRAPS.get(k); if (L) return L;
  if (WRAPS.size > 200) WRAPS.clear();
  X.save(); X.font = font; const lay = m => { const A = []; let line = ""; for (const q of s.split(" ")) { const v = line ? line + " " + q : q; if (line && X.measureText(v).width > m) { A.push(line); line = q; } else line = v; } A.push(line); return A; };
  L = lay(w); if (L.length > 1) { let a = w * 0.4, b = w; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (lay(m).length > L.length) a = m; else b = m; } L = lay(b); }   // lines of about the same length: no word stands alone
  X.restore(); WRAPS.set(k, L); return L;
}
const bandPaint = c => { const v = c.createLinearGradient(0, 0, 0, 60); v.addColorStop(0, "#05020300"); v.addColorStop(0.45, "#050203d8"); v.addColorStop(1, "#050203"); c.fillStyle = v; c.fillRect(0, 0, 4, 60); };
function sceneWords(q, t) {
  X.fillStyle = "#050203"; X.fillRect(0, 0, W, 13);
  if (q.pick) { drawPick(q, scene); return; }
  const g = sPic("band", 4, 60, bandPaint, 1), k = TS();
  X.drawImage(g, 0, H - 64 * k, W, 64 * k);
  if (q.say) {
    const L = wrapText(q.say, 420, READ(11.5)); X.textAlign = "center"; X.font = READ(11.5); X.fillStyle = "#f0e4c8"; X.globalAlpha = Math.max(0, Math.min(1, (t - 8) / 26));
    L.forEach((s, i) => X.fillText(s, W / 2, H + (-22 + (i - (L.length - 1) / 2) * 13 - (q.by ? 4 : 0)) * k));
    if (q.by) { X.font = FONT(7.5); X.fillStyle = "#b89a5a"; X.fillText(q.by, W / 2, H - 7); }
  }
  if (t > 70) { X.globalAlpha = 0.32 + 0.14 * Math.sin(tm / 18); X.textAlign = "right"; X.font = READ(8); X.fillStyle = "#e8dcc0"; const S = scene, more = S.shots.length - 1 > S.i; X.fillText((hands === "touch" ? "tap to go on" : hands === "pad" ? "any button to go on" : "any key to go on") + (more ? " · hold to skip" : ""), W - hintRX, 9);
    if (S.hold > 6) { X.globalAlpha = 0.9; X.fillStyle = "#c9a227"; X.fillRect(W - hintRX - 100, 11.4, 100 * Math.min(1, (S.hold - 6) / (SKIP_T - 6)), 1.2); } }
  X.globalAlpha = 1; X.textAlign = "center";
}

// ---------- people in a scene ----------
// Dante as he is in the game, at any size, with a scarf that needs no simulation.
function scDante(x, y, f, pose, fr, k = 1, o = {}) {
  const s = dtSprite(pose, fr, o.v || "", 0), w = o.wind == null ? 0.5 : o.wind;
  X.save(); X.translate(x, y); if (o.r) X.rotate(o.r); X.scale(k, k);
  const nx = f * (s.neck[0] - 0.5) * DT_SC, ny = (s.neck[1] - 1.5) * DT_SC;
  X.lineCap = "round"; for (const [n, wd, dy, col] of [[8, 4.2, 0.8, "#16040a"], [8, 2.9, 0.8, DT.scarf[1]], [11, 5, 0, "#16040a"], [11, 3.6, 0, DT.scarf[1]], [11, 1, -1, DT.scarf[2]]]) {
    X.strokeStyle = col; X.lineWidth = wd; X.beginPath(); X.moveTo(nx, ny + dy);
    for (let i = 1; i < n; i++) X.lineTo(nx - f * i * (1 + 2 * w), ny + dy + i * 2.3 * (1 - w) + Math.sin(tm / 7 - i * 0.75 + dy) * i * (0.2 + 0.24 * w)); X.stroke();
  }
  X.lineCap = "butt"; dtBlit(X, s, 0, 0, f, 1, 1, 0, o.rim || "#cfd8e8"); X.restore();
}
const walkFr = d => Math.round((((d / 62) % 1) + 1) % 1 * 24) % 24 / 3;   // the drawing of his walk after d units
const idleFr = () => (tm / 3.5 | 0) % 16 / 4;
