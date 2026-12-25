// ===== Moving a save =====
// A slot and everything Dante is remembered for, as one short text: sent as a message, kept as a file, or, if a letterbox is named below, fetched on the
// other device with a code of eight signs. Nothing leaves this one unless the player sends it. (prompt() does not exist in the Windows edition.)
const SAVE_SERVICE = "";   // the address of the letterbox, https only: see server/README.md. Empty: there are no codes, and the game talks to nobody
const SAVE_V = 3;          // the shape of a save. A higher number comes from a newer game
let saveHost = SAVE_SERVICE, savePage = "", saveOut = "", saveIn = null, saveCode = "", saveSure = -1, saveTry = 0;

// ---------- the text ----------
// DESCENSION, how it was packed, a dot, the save, a dot, its checksum, a dot. Only signs that no messenger takes for formatting.
const b64 = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s).replace(/=+$/, ""); };
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const squeeze = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
const saveSum = b => { let x = 1, y = 0; for (const q of b) { x = (x + q) % 65521; y = (y + x) % 65521; } return (y * 65536 + x).toString(36); };
async function packSave(json) {
  let b = new TextEncoder().encode(json), how = 0; const sum = saveSum(b);
  try { b = await squeeze(b, new CompressionStream("gzip")); how = 1; } catch (e) {}   // an old browser cannot: then the text is only longer
  return `DESCENSION${how}.${b64(b)}.${sum}.`;
}
async function unpackSave(text) {   // the save as an object. What it throws can be shown to the player
  const none = "There is no save in this text."; let t = String(text || "").trim(), json = "";
  if (t[0] === "{") json = t;       // as the game wrote it before
  else {
    t = t.replace(/\s+/g, ""); const m = /DESCENSION(\d)\.([A-Za-z0-9+/]+)\.([0-9a-z]+)\./.exec(t);
    if (!m) throw new Error(/DESCENSION\d\./.test(t) ? "A part of it is missing. Copy all of it, from DESCENSION to the last dot." : none);
    if (+m[1] > 1) throw new Error("This save comes from a newer version of the game. Update this one first.");
    try { let b = unb64(m[2]); if (m[1] === "1") b = await squeeze(b, new DecompressionStream("gzip")); if (saveSum(b) !== m[3]) throw 0; json = new TextDecoder().decode(b); }
    catch (e) { throw new Error("The text was damaged on the way. Copy it once more."); }
  }
  let o = null; try { o = JSON.parse(json); } catch (e) {}
  if (!o || typeof o !== "object" || !(+o.sv >= 1)) throw new Error(none);
  if (+o.v > SAVE_V) throw new Error("This save comes from a newer version of the game. Update this one first.");
  return o;
}

// ---------- two devices that both remember something ----------
// Nothing is forgotten: the higher count stays, the faster time, and every name. low: the lower number is the better one.
function joinRec(a, b, low = 0) {
  for (const k of Object.keys(b || {})) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue; const v = b[k], u = a[k];
    if (v && typeof v === "object") a[k] = joinRec(u && typeof u === "object" ? u : Array.isArray(v) ? [] : {}, v, low || k === "tb" || k === "rush" ? 1 : 0);
    else if (typeof v === "number" && isFinite(v)) { if (typeof u !== "number") { if (u == null) a[k] = v; } else if (!low || v > 0) a[k] = low && u > 0 ? Math.min(u, v) : Math.max(u, v); }
    else if (v && u == null) a[k] = v;
  } return a;
}
function joinShared(g) {   // what belongs to no slot: the Embers of the Pilgrimage and the daily scores
  const r = g && g.relq, n = v => Math.max(0, Math.floor(+v) || 0);
  if (r && typeof r === "object") {
    const more = o => RELQ_DEFS.reduce((s, d) => s + n(o[d.k]), 0), later = n(r.runs) > n(RELQ.runs) || (n(r.runs) === n(RELQ.runs) && more(r) > more(RELQ));
    if (later) RELQ.embers = n(r.embers); RELQ.best = Math.max(n(RELQ.best), Math.min(RUN_STAGES.length, n(r.best))); RELQ.runs = Math.max(n(RELQ.runs), n(r.runs));   // a purse is not added up: whoever has played on has the right one
    for (const d of RELQ_DEFS) RELQ[d.k] = Math.min(d.max, Math.max(n(RELQ[d.k]), n(r[d.k]))); relqSave();
  }
  const D = g && g.days; if (!D || typeof D !== "object") return;
  for (const k of Object.keys(D)) {
    const v = D[k], u = DAILY.days[k]; if (!/^\d{4}-\d\d-\d\d$/.test(k) || !v || typeof v !== "object" || !(+v.s >= 0)) continue;
    const top = !u || +v.s > u.s ? { ...v } : { ...u }; if (u) { top.n = Math.max(n(u.n), n(v.n)); if (u.d || v.d) top.d = 1; if (u.m || v.m) top.m = 1; } DAILY.days[k] = top;
  } dailySave();
}

// ---------- slots ----------
const slotLook = i => { const q = b => sGet(i ? `${b}_s${i}` : b), s = +q("inf") || 1, c = +q("infl") || 1, g = +q("infg") || 0; return s > 1 || c > 1 || g > 0 ? { sv: s, cl: c, gd: g, diff: q("inf_diff") } : null; };
const saveWhere = o => { const l = Math.max(1, Math.min(90, +o.cl | 0)), c = ((l - 1) / 10) | 0; return `${RM[c]} · ${CI[c][0]} ${(l - 1) % 10 + 1}`; };
const diffName = d => DIFFS[Object.keys(DIFFS).includes(d) ? d : "extreme"].n;
const saveLook = o => o ? `${saveWhere(o)}, ${diffName(o.diff)}, ${num(Math.max(0, +o.gd || 0))} coins` : "empty";
function saveKept() { let u = null; try { u = JSON.parse(sGet("inf_undo", "null")); } catch (e) {} return u && [0, 1, 2].includes(u.k) && typeof u.t === "string" ? u : null; }
function putSave(json, k) {   // into slot k. What was there is kept, and can be brought back
  sav(); loadSlotData(k); const was = slotLook(k) ? JSON.stringify({ k, t: exportSave() }) : "null"; importSave(json); sSet("inf_undo", was);
}
function saveDone() {   // on the title page, with "Continue" in sight
  savePage = ""; saveIn = null; if (st !== "title") toTitle(); menu(0); showTitle(); document.getElementById("playBtn").onclick();
}

// ---------- the page, in the settings ----------
function savesOpen(k) {
  savePage = k; saveIn = null; saveSure = -1; saveCode = ""; saveOut = ""; saveTry++; tab(3); MC.scrollTop = 0;
  if (hands !== "touch") { const b = MC.querySelector(`[data-sv="${k === "out" ? "copy" : "paste"}"]`); if (b) b.focus({ preventScroll: true }); }
  if (k === "out") return packSave(exportSave()).then(t => { if (savePage !== "out") return; saveOut = t; const q = document.getElementById("saveText"); if (q) q.value = t; });
}
const canFile = () => !window.Capacitor && !/; wv\)/.test(navigator.userAgent || "");   // the Android app has no downloads
function savesHTML() {
  const out = savePage === "out", u = saveKept();
  const head = `<div class="opts two"><button data-sv="out" class="${out ? "on" : ""}">Take this save along</button><button data-sv="in" class="${out ? "" : "on"}">Bring a save here</button></div>`;
  return head + (out ? `<p><b>Slot ${slotIdx + 1}</b>: ${saveLook(slotLook(slotIdx))}. Records, achievements and the Embers of the Pilgrimage go with it.</p>
    <div class="opts"><button data-sv="copy">Copy the text</button>${canFile() ? `<button data-sv="file">Keep it as a file</button>` : ""}${saveHost ? `<button data-sv="code">Get a short code</button>` : ""}</div>
    ${saveCode ? `<p class="scode">${saveCode.slice(0, 4)}-${saveCode.slice(4)}</p>` : ""}
    <p id="saveSay" class="muted" role="status">${saveCode ? "Type this code on your other device within a day." : `Send the text${canFile() ? " or the file" : ""} to your other device, in a message to yourself for example. There, choose Bring a save here.`}</p>
    <textarea id="saveText" rows="4" readonly aria-label="The save as text">${saveOut}</textarea>`
  : `<p class="muted">On the other device, choose Take this save along. Then put its text here.</p>
    <div class="opts"><button data-sv="paste">Paste</button><button data-sv="open">Open a file</button></div>
    <textarea id="saveText" rows="3" placeholder="DESCENSION…" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="The text of the save"></textarea>
    ${saveHost ? `<div class="opts"><input id="saveCode" maxlength="11" placeholder="Short code" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-label="Short code"><button data-sv="fetch">Fetch it</button></div>` : ""}
    <p id="saveSay" class="muted" role="status"></p><div id="saveFound"></div>
    ${u ? `<div class="opts"><button data-sv="undo">Bring back slot ${u.k + 1} as it was</button></div>` : ""}`) + `<div class="opts"><button data-sv="back">Back to the settings</button></div>`;
}
const saveSay = t => { const q = document.getElementById("saveSay"); if (q) q.textContent = t; };
function saveFound() {   // what is in it, and where it shall go
  const q = document.getElementById("saveFound"), o = saveIn; if (!q) return; if (!o) { q.innerHTML = ""; return; }
  const n = Math.max(0, +(o.STATS && o.STATS.kills) || 0), at = +o.at > 0 ? new Date(+o.at) : null, when = at && !isNaN(at) ? `, taken on ${at.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}` : "";
  q.innerHTML = `<p><b>${saveWhere(o)}</b>, ${diffName(o.diff)}, ${num(Math.max(0, +o.gd || 0))} coins, ${num(n)} foes slain${when}</p><div class="opts">` + [0, 1, 2].map(i => {
    const w = slotLook(i); return `<button data-sv="put${i}" class="opt${saveSure === i ? " ask" : ""}"><span>${saveSure === i ? `Again to replace it` : `Into slot ${i + 1}`}</span><b>${w ? saveWhere(w) + (w.sv > (+o.sv || 1) ? ", further on" : "") : "empty"}</b></button>`;
  }).join("") + "</div>";
}
async function saveRead(t) {
  const n = ++saveTry; let o = null, why = ""; if (String(t).trim()) try { o = await unpackSave(t); } catch (e) { why = e.message; }
  if (n !== saveTry) return; saveIn = o; saveSure = -1; saveSay(o ? "This save was found. Choose a slot for it." : why); saveFound();
}

// ---------- the ways out and in ----------
async function saveCopy() {
  let ok = 0; try { await navigator.clipboard.writeText(saveOut); ok = 1; } catch (e) { try { const q = document.getElementById("saveText"); q.focus(); q.select(); ok = document.execCommand("copy") ? 1 : 0; } catch (x) {} }
  saveSay(ok ? "Copied. Send it to your other device, in a message to yourself for example." : "Mark the text and copy it by hand.");
}
function saveFile() {
  const a = document.createElement("a"), u = URL.createObjectURL(new Blob([saveOut], { type: "text/plain" }));
  a.href = u; a.download = `descension-slot${slotIdx + 1}-trial${cl}-${dayKey()}.txt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  saveSay("Send the file to your other device, and open it there.");
}
async function savePaste() {
  const q = document.getElementById("saveText"); let t = ""; try { t = await navigator.clipboard.readText(); } catch (e) {} if (!q) return;
  if (t) { q.value = t; await saveRead(t); } else { q.focus(); saveSay(hands === "touch" ? "Hold a finger on the field and choose Paste." : "Press Ctrl and V."); }
}
function saveOpen() {
  const i = document.createElement("input"); i.type = "file"; i.accept = ".txt,.json,text/plain,application/json";
  i.onchange = async () => { const f = i.files && i.files[0], q = document.getElementById("saveText"); if (!f || !q) return; const t = f.size < 1e6 ? await f.text() : ""; q.value = t; await saveRead(t || "?"); }; i.click();
}
// The letterbox: a text in, a code out, and within a day the other way round.
async function saveCall(path, body) {
  const off = new AbortController(), t = setTimeout(() => off.abort(), 12000); let r;
  try { r = await fetch(saveHost.replace(/\/+$/, "") + path, body ? { method: "POST", body, signal: off.signal } : { signal: off.signal }); if (r.ok) return (await r.text()).trim(); } catch (e) { throw new Error("There is no connection. The text works without one."); } finally { clearTimeout(t); }
  throw new Error(r.status === 404 ? "Nothing lies under this code. It is good for one day." : "The codes do not work at the moment. The text does.");
}
async function saveSend() {
  const n = ++saveTry; saveSay("One moment…"); try { const c = await saveCall("/", saveOut); if (!/^[2-9A-HJ-NP-Z]{8}$/.test(c)) throw new Error("The codes do not work at the moment. The text does."); if (n !== saveTry || savePage !== "out") return; saveCode = c; tab(3); } catch (e) { if (n === saveTry) saveSay(e.message); }
}
async function saveFetch() {
  const q = document.getElementById("saveCode"), c = q ? q.value.toUpperCase().replace(/[^A-Z0-9]/g, "") : ""; if (c.length !== 8) { saveSay("A code has eight signs."); return; }
  const n = ++saveTry; saveSay("One moment…"); try { const t = await saveCall("/" + c); if (n === saveTry && savePage === "in") await saveRead(t); } catch (e) { if (n === saveTry) saveSay(e.message); }
}
function saveAct(k) {
  if (k === "back") { savePage = ""; tab(3); const b = MC.querySelector('[data-s="exp"]'); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "center" }); } }
  else if (k === "out" || k === "in") return savesOpen(k);
  else if (k === "copy") return saveCopy();
  else if (k === "file") saveFile();
  else if (k === "code") return saveSend();
  else if (k === "paste") return savePaste();
  else if (k === "open") saveOpen();
  else if (k === "fetch") return saveFetch();
  else if (k === "undo") { const u = saveKept(); if (u) { putSave(u.t, u.k); saveDone(); } }
  else if (saveIn && /^put[012]$/.test(k)) { const i = +k[3]; if (slotLook(i) && saveSure !== i) { saveSure = i; saveFound(); const b = MC.querySelector(`[data-sv="${k}"]`); if (b) b.focus({ preventScroll: true }); return; } putSave(JSON.stringify(saveIn), i); saveDone(); }
}
