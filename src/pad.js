// ===== Hands: the keyboard, a controller, the screen =====
// Whatever was touched last decides how the game names a button: by the key, by the button of the controller, or by the one on the screen.
const ACT_N = { left: "Left", right: "Right", up: "Up", down: "Down", jump: "Jump", atk: "Attack", roll: "Roll", parry: "Parry", use: "Use", heal: "Flask", sk1: "First skill", sk2: "Second skill", bag: "Inventory", book: "Virgil’s Book", pause: "Menu" };
let hands = "key", keyMap = null;   // key, pad or touch · keyMap: what is printed on the keys of this keyboard, where the browser tells
try { if (matchMedia("(pointer: coarse)").matches) hands = "touch"; } catch (e) {}
try { navigator.keyboard.getLayoutMap().then(m => { keyMap = m; }, () => {}); } catch (e) {}
try { document.body.dataset.hands = hands; } catch (e) {}
function setHands(k) {   // every name on the screen follows
  if (hands === k) return; hands = k; document.body.dataset.hands = k; hintLine(); if (!M.hidden && tb === 3 && !K_REBIND && !padBind) tab(3);
}
const KEY_N = { Space: "Space", Escape: "Esc", Enter: "Enter", Tab: "Tab", Backspace: "Back", CapsLock: "Caps", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", ShiftLeft: "Shift", ShiftRight: "R Shift", ControlLeft: "Ctrl", ControlRight: "R Ctrl", AltLeft: "Alt", AltRight: "R Alt" };
const keyCap = c => KEY_N[c] || ((keyMap && keyMap.get(c)) || String(c || "?").replace(/^Key|^Digit/, "").replace(/^Numpad/, "Num ")).toUpperCase();
// What the player has to press for this, in as few letters as possible.
const cap = act => hands === "pad" ? padName(padOf(act)[0]) : hands === "touch" ? ACT_N[act] : keyCap(SET.keys[act] || DEF_KEYS[act]);

// ---------- the controller ----------
// Buttons 0 to 16 are those of every standard controller; 17 to 20 are the right stick pushed up, down, left and right. The left stick always walks.
const PAD_DEF = { left: [14], right: [15], up: [12], down: [13], jump: [0], atk: [2, 5], roll: [1, 7], parry: [4, 6], use: [3], heal: [8], sk1: [10], sk2: [11], book: [17], bag: [18], pause: [9] };
const PAD_CROSS = ["D↑", "D↓", "D←", "D→", "Guide", "R↑", "R↓", "R←", "R→"];
const PAD_N = {
  x: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "LS", "RS", ...PAD_CROSS],
  s: ["✕", "○", "□", "△", "L1", "R1", "L2", "R2", "Create", "Options", "L3", "R3", ...PAD_CROSS],
  n: ["B", "A", "Y", "X", "L", "R", "ZL", "ZR", "−", "+", "LS", "RS", ...PAD_CROSS]
};
const PAD_C = { x: ["#7ed957", "#ff6a5a", "#5ab0ff", "#ffd84a"], s: ["#8ab8ff", "#ff8a8a", "#ff9ad8", "#6ae0b8"], n: [] };   // the colours of the four in the diamond
{ const q = SET.pad && typeof SET.pad === "object" ? SET.pad : {}; SET.pad = {}; for (const a in PAD_DEF) if (Array.isArray(q[a])) { const L = q[a].filter(i => Number.isInteger(i) && i >= 0 && i < 21); if (L.length) SET.pad[a] = L; } }
let padId = "", padFam = "x", padWas = [], padMute = [], padHeld = {}, padRun = 0, padBind = "", padBindT = 0;
const padOf = act => SET.pad[act] || PAD_DEF[act] || [0], padName = i => PAD_N[padFam][i] || "?";
const padFind = () => { try { return Array.from(navigator.getGamepads() || []).find(g => g && g.connected) || null; } catch (e) { return null; } };
function padRead(gp) {
  const B = []; for (let i = 0; i < 17; i++) { const q = gp.buttons[i]; B[i] = !!q && (q.pressed || q.value > 0.4); }
  const x = gp.axes[2] || 0, y = gp.axes[3] || 0; B[17] = y < -0.6; B[18] = y > 0.6; B[19] = x < -0.6; B[20] = x > 0.6; return B;
}
function pollGamepad() {   // once per picture, also while the game is paused
  const gp = padFind(); if (!gp) { if (padId) padGone(); return; }
  const B = padRead(gp), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  if (gp.id !== padId) { padId = gp.id; padFam = /054c|sony|dualsense|dualshock|playstation/i.test(padId) ? "s" : /057e|nintendo|switch|joy-con/i.test(padId) ? "n" : "x"; padWas = B; if (!M.hidden && tb === 3) tab(3); }
  const hit = i => B[i] && !padWas[i]; let any = Math.abs(ax) > 0.5 || Math.abs(ay) > 0.5; for (let i = 0; i < 21; i++) if (hit(i)) any = true;
  if (any) setHands("pad");
  if (padBind) { for (let i = 0; i < 21; i++) if (hit(i)) { padBindTo(i); break; } padHush(B); if (padBind && --padBindT <= 0) { padBind = ""; tab(3); } }
  else if (menuLayer()) { padFree(); padMenu(B, hit, ax, ay, gp.axes[3] || 0); padHush(B); }
  else padPlay(B.map((v, i) => v && !padMute[i]), hit, ax, ay);
  for (let i = 0; i < 21; i++) if (!B[i]) padMute[i] = 0;
  padWas = B;
}
const padHush = B => { for (let i = 0; i < 21; i++) if (B[i]) padMute[i] = 1; };   // a button that closed a menu does nothing in the game until it has been let go
function padFree() { for (const c in padHeld) if (padHeld[c]) tk(c, 0); padHeld = {}; }
function padGone() { padId = ""; padWas = []; padBind = ""; padFree(); if (!M.hidden && tb === 3) tab(3); if (st === "play" && !paused && !modalMode && !scene) { menu(1); say("The controller is gone"); } }
function padPlay(B, hit, ax, ay) {
  const on = {}, put = (c, v) => { if (c) on[c] = on[c] || !!v; }, code = a => SET.keys[a] || DEF_KEYS[a];
  for (const a in PAD_DEF) if (a !== "pause" && a !== "book" && a !== "bag") put(code(a), padOf(a).some(i => B[i]));
  put(code("left"), ax < -0.35); put(code("right"), ax > 0.35); put(code("up"), ay < -0.5); put(code("down"), ay > 0.5);
  if (st === "dead" && deadT > 30 || st === "win") put("Enter", B[padYes()] || B[9]);
  for (const c in on) if (on[c] !== !!padHeld[c]) { padHeld[c] = on[c]; tk(c, on[c] ? 1 : 0); }
  const go = a => padOf(a).some(i => hit(i) && !padMute[i]);
  if (go("pause") && st !== "dead" && st !== "win") escKey(); else if (go("book")) bookKey(); else if (go("bag")) bagKey();
}
function padBindTo(i) {   // whoever had this button before gets the old one in exchange, so that nothing is left without a button
  const a = padBind, old = padOf(a).slice(); padBind = "";
  for (const q in PAD_DEF) if (q !== a && padOf(q).includes(i)) { const L = padOf(q).filter(k => k !== i); SET.pad[q] = L.length ? L : old; }
  SET.pad[a] = [i]; SFX.ui(); saveSet(); if (!M.hidden && tb === 3) tab(3);
}
function keyBindTo(code) {
  const a = K_REBIND, old = SET.keys[a] || DEF_KEYS[a]; K_REBIND = null;
  if (code !== "Escape" || a === "pause") { for (const q in DEF_KEYS) if (q !== a && (SET.keys[q] || DEF_KEYS[q]) === code) SET.keys[q] = old; SET.keys[a] = code; }   // Escape changes nothing
  saveSet(); tab(3);
}

// ---------- menus without a mouse ----------
const menuLayer = () => MODAL && !MODAL.hidden ? MODAL : !M.hidden ? M : !PR.hidden ? PR : st === "title" && !TITLE.hidden ? TITLE : null;
const seenOn = e => !!e && !e.disabled && e.getClientRects().length > 0;
const menuItems = L => [...L.querySelectorAll("button, input, summary, textarea, [tabindex]")].filter(seenOn);
const menuAt = new Map();   // where the choice stood in each of them, to find it there again
function menuFocus(e, quiet) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: "nearest" }); menuAt.set(menuLayer(), e); if (!quiet) SFX.hover(); }
const menuFirst = A => A.find(e => e.classList.contains("primary")) || A.find(e => e.classList.contains("cur")) || A[0];
function menuMove(dx, dy) {   // to the nearest one in this direction
  const L = menuLayer(), A = L ? menuItems(L) : [], at = document.activeElement; if (!A.length) return;
  if (!A.includes(at)) { const m = menuAt.get(L); menuFocus(A.includes(m) ? m : menuFirst(A)); return; }
  if (at.type === "range" && dx) { at.value = +at.value + dx * (+at.step || 0.05); if (at.oninput) at.oninput(); return; }
  if (at.dataset.m) { const q = mapMove(at, dx, dy); if (q) { menuFocus(q); return; } }   // on the map the arrows follow the terraces
  if (dy < 0 && at.closest("#mapCard")) { const q = MC.querySelector(`[data-m="${mapSel}"]`); if (q) { menuFocus(q); return; } }
  const r = at.getBoundingClientRect(); let best = null, bd = 1e9;
  for (const e of A) {
    if (e === at) continue; const q = e.getBoundingClientRect();
    const along = dx ? ((q.left + q.right) - (r.left + r.right)) / 2 * dx : ((q.top + q.bottom) - (r.top + r.bottom)) / 2 * dy; if (along < 4) continue;
    const gap = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), off = dx ? Math.abs(q.top + q.bottom - r.top - r.bottom) : Math.abs(q.left + q.right - r.left - r.right);
    const d = along + gap * 4 + off * 0.12; if (d < bd) { bd = d; best = e; }
  }
  menuFocus(best);
}
function menuPress() {
  const L = menuLayer(); if (L === PR) { pro(); return; }
  let at = document.activeElement; const A = menuItems(L), i = A.indexOf(at);
  if (i < 0) { menuMove(0, 1); if (L !== TITLE) return; at = document.activeElement; }   // nothing is chosen yet: only the title goes on at once
  SFX.unlock(); at.click();
  const N = menuLayer(); if (!N || (N.contains(document.activeElement) && seenOn(document.activeElement))) return;   // a list that was written anew has lost its place: back to it
  const C = menuItems(N); menuFocus(N === L && L !== TITLE ? C[Math.min(Math.max(0, i), C.length - 1)] : menuFirst(C), 1);
}
function menuKey(e) {   // a key while a menu is open. Returns true if the game must not hear it
  const L = menuLayer(), T = e.target && e.target.tagName; if (!L) return false;
  if (T === "TEXTAREA" || T === "SELECT" || (T === "INPUT" && e.target.type !== "range")) return true;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
  if (d) { if (T === "INPUT" && d[0]) return true; e.preventDefault(); menuMove(d[0], d[1]); return true; }   // a slider moves by itself
  if (/^(Enter|NumpadEnter|Space)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) menuPress(); }
  return true;
}
const padYes = () => padFam === "n" ? 1 : 0;   // on a Nintendo controller A lies on the right
function padMenu(B, hit, ax, ay, look) {
  const y = B[12] || ay < -0.5 ? -1 : B[13] || ay > 0.5 ? 1 : 0, x = B[14] || ax < -0.5 ? -1 : B[15] || ax > 0.5 ? 1 : 0, L = menuLayer();
  if (!x && !y) padRun = 0; else if (padRun++ === 0 || (padRun > 20 && padRun % 6 === 0)) menuMove(y ? 0 : x, y);
  if (hit(padYes())) { menuPress(); return; }
  if (hit(1 - padYes()) || (hit(9) && L === M)) { escKey(); return; }
  if (L === M && !titleSettingsMode && (hit(4) || hit(5))) { const n = M.querySelectorAll("nav button").length; SFX.ui(); tab((tb + (hit(4) ? n - 1 : 1)) % n); }
  if (Math.abs(look) > 0.2) { const q = L === M ? MC : L.querySelector(".alist, .ecl") || L.firstElementChild; if (q) q.scrollTop += look * 14; }
}
function escKey() {   // Escape, the back button of a phone, or the button on the controller that goes back
  if (padBind || K_REBIND) { padBind = ""; K_REBIND = null; tab(3); return; }
  if (savePage && !M.hidden) { saveAct("back"); return; }
  if (modalMode) closeModal();
  else if (!PR.hidden) { PR.hidden = true; paused = 0; showTitle(); }
  else if (st === "title" && M.hidden) { if (!document.getElementById("playPanel").hidden) document.getElementById("playBack").onclick(); }
  else menu(!paused);
  const L = menuLayer(), m = L && menuAt.get(L); if (hands !== "touch" && seenOn(m)) m.focus({ preventScroll: true });
}

// ---------- to be felt ----------
let rumT = 0, rumK = 0, shWas = 0;
function rumble(strong, weak, ms) {   // both from 0 to 1. A lighter one never cuts a heavier one short
  const k = SET.rumble ?? 1; if (hands !== "pad" || k <= 0) return;
  const t = performance.now(), a = strong + weak * 0.5; if (t < rumT && a < rumK) return;
  const gp = padFind(), v = gp && gp.vibrationActuator; if (!v || !v.playEffect) return;
  rumT = t + ms * 0.8; rumK = a;
  try { const q = v.playEffect("dual-rumble", { startDelay: 0, duration: Math.min(900, ms), strongMagnitude: Math.min(1, strong * k), weakMagnitude: Math.min(1, weak * k) }); if (q && q.catch) q.catch(() => {}); } catch (e) {}
}
function haptic(ms, strong = ms / 55, weak = ms / 34) {   // ms: how long a phone shakes; a controller has two motors, a heavy and a light one
  rumble(strong, weak, 50 + ms * 2.6);
  if (!SET.haptics || typeof navigator === "undefined" || !navigator.vibrate) return;
  try { navigator.vibrate(ms); } catch (e) {}
}
function feelShake() { if (sh > shWas + 2.5) rumble(sh / 15, sh / 24, 60 + sh * 11); shWas = sh; }   // whatever shakes the picture shakes the hands

// ---------- held fast ----------
// Attack is tapped quickly to get free or, if the player has chosen so, simply held.
const tapped = () => prAct("atk") || (SET.mash && keyAct("atk") && simT % 8 === 0);
const mashAsk = () => (SET.mash ? "Hold " : "Mash ") + cap("atk");

// ---------- a button, drawn ----------
function capSign(act, x, y, r, col) {   // cross, circle, square and triangle are drawn: in a typeface they come out tiny. Returns false if this button has a letter
  const i = padOf(act)[0]; if (hands !== "pad" || padFam !== "s" || i > 3) return false;
  X.save(); X.strokeStyle = col; X.lineWidth = r * 0.34; X.lineCap = "round"; X.lineJoin = "round"; X.beginPath();
  if (i === 0) { X.moveTo(x - r * 0.78, y - r * 0.78); X.lineTo(x + r * 0.78, y + r * 0.78); X.moveTo(x + r * 0.78, y - r * 0.78); X.lineTo(x - r * 0.78, y + r * 0.78); }
  else if (i === 1) X.arc(x, y, r * 0.92, 0, 7); else if (i === 2) X.rect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
  else { X.moveTo(x, y - r); X.lineTo(x + r * 0.95, y + r * 0.68); X.lineTo(x - r * 0.95, y + r * 0.68); X.closePath(); }
  X.stroke(); X.restore(); return true;
}
const capFace = act => { if (hands !== "pad") return null; const i = padOf(act)[0]; return i < 4 ? PAD_C[padFam][i] || "#e8dcc0" : null; };
const capWide = (act, h) => { X.save(); X.font = FONT(h * 0.62 / TS(), 1); const w = X.measureText(cap(act)).width; X.restore(); return capFace(act) ? h : Math.max(h, w + h * 0.66); };
function drawCap(act, x, y, h, on = 1) {   // its left edge at x, its middle at y, h high. Returns how wide it is
  const w = capWide(act, h), face = capFace(act), r = face ? h / 2 : h * 0.24, box = (d, dy) => { X.beginPath(); X.roundRect(x - d, y - h / 2 - d + dy, w + d * 2, h + d * 2, r + d); X.fill(); };
  X.save(); X.fillStyle = "#0a0406"; box(1.2, 0.6); X.fillStyle = face ? "#1c1216" : on ? "#8a6a3a" : "#4a3a2c"; box(0, 0.9); X.fillStyle = face ? "#2c1e22" : on ? "#f2e2b8" : "#a8987c"; box(-0.6, -0.4);
  if (capSign(act, x + w / 2, y - 0.3, h * 0.27, face)) { X.restore(); return w; }
  X.fillStyle = face || (on ? "#1a0a08" : "#2a1c14"); X.font = FONT(h * 0.62 / TS(), 1); X.textAlign = "center"; X.textBaseline = "middle"; X.fillText(cap(act), x + w / 2, y + 0.2); X.restore(); return w;
}
function drawAsk(act, text, cx, y, col = "#e0b030", big = 0) {   // a button and what it does, side by side and around cx; y: where the words stand
  X.save(); X.font = big ? FONT(8.5, 1) : READ(9); const h = 11.5 * TS(), tw = X.measureText(text).width, cw = capWide(act, h), all = cw + 5 + tw, x = cx - all / 2;
  X.globalAlpha *= 0.78; X.fillStyle = "#0a0406"; X.beginPath(); X.roundRect(x - 5, y - 3 - h * 0.76, all + 10, h * 1.52, 4); X.fill(); X.globalAlpha /= 0.78;
  drawCap(act, x, y - 3, h); X.font = big ? FONT(8.5, 1) : READ(9); X.textAlign = "left"; X.fillStyle = col; X.fillText(text, x + cw + 5, y); X.restore();
}
const goOn = () => hands === "touch" ? "Tap" : hands === "pad" ? "Press " + padName(padYes()) : "Press Enter";
