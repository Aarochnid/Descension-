// ===== Settings and help =====
// Everything that is chosen from a few values: its key, what it is called, what it can be. A tap goes on to the next value.
const ON_OFF = [[1, "On"], [0, "Off"]];
const OPTS = [   // a group: its title, its choices, its sliders (key, name, from, to, step)
  ["Play", [
    ["speed", "Speed of the game", [[1, "Full"], [0.9, "90%"], [0.8, "80%"], [0.7, "70%"], [0.6, "60%"], [0.5, "Half"]]],
    ["mash", "When something holds you", [[0, "Tap Attack fast"], [1, "Hold Attack"]]],
    ["teach", "Lessons in the first circle", ON_OFF],
    ["autoPause", "Pause when you look away", ON_OFF],
  ], []],
  ["Seeing", [
    ["text", "Size of the text", [[1, "Normal"], [1.15, "Large"], [1.3, "Largest"]]],
    ["eyes", "Colours", [[0, "As painted"], [1, "Red-weak eyes"], [2, "Green-weak eyes"], [3, "Blue-weak eyes"]]],
    ["sharp", "Sharp picture", [[1, "On"], [0, "Off (faster)"]]],
    ["light", "Light and shadow", [[1, "On"], [0, "Off (faster)"]]],
    ["cam", "Camera", [[1, "Follows the fight"], [0, "Steady"]]],
    ["flashRed", "Flashes when hit", [[0, "Full"], [1, "Soft"]]],
    ["hcProj", "Bright rims on shots", ON_OFF],
    ["dmg", "Damage numbers", ON_OFF],
    ["hn", "Healing numbers", ON_OFF],
    ["sk", "The picture shakes", ON_OFF],
  ], [["skInt", "How strongly it shakes", 0, 1.5, 0.25]]],
  ["Story", [
    ["story", "Story pictures", [[1, "Shown once"], [2, "Always shown"], [0, "Only the choices"]]],
    ["way", "The way down", [[2, "Always shown"], [1, "Shown once"], [0, "Never shown"]]],
  ], []],
  ["Sound", [["mute", "Sound", [[0, "On"], [1, "Off"]]]], [["volM", "Everything", 0, 1, 0.05], ["volB", "Music", 0, 1, 0.05], ["volS", "Blows and voices", 0, 1, 0.05], ["volA", "The place itself", 0, 1, 0.05]]],
  ["Buttons on the screen", [
    ["tc", "Show them", ON_OFF],
    ["tcLeft", "For the left hand", ON_OFF],
    ["haptics", "The phone shakes on a hit", ON_OFF],
  ], [["tcScale", "Their size", 0.7, 1.35, 0.05], ["tcAlpha", "How clearly they show", 0.2, 1, 0.05]]],
];
const CHOICES = OPTS.flatMap(g => g[1]);
function nextChoice(k) {
  const v = CHOICES.find(q => q[0] === k)[2], i = v.findIndex(q => q[0] === (SET[k] ?? v[0][0]));
  SET[k] = v[(i + 1) % v.length][0];
  if (k === "sharp" || k === "light") { SET.slow = picSlow = 0; picBad = 0; fitPicture(); }   // the player decides, not the watch on slow pictures
  if (k === "teach" && SET.teach) { STATS.learnt = {}; saveMeta(); }                          // switched on again, they begin from the first
}

const pct = v => Math.round(v * 100) + "%";
const optRow = (data, name, value) => `<button class="opt" ${data}><span>${name}</span><b>${value}</b></button>`;
const optChoice = ([k, t, v]) => optRow(`data-ch="${k}"`, t, (v.find(q => q[0] === (SET[k] ?? v[0][0])) || v[0])[1]);
const optSlide = ([k, t, a, b, s]) => `<label class="opt sl"><span>${t}</span><b>${pct(SET[k] ?? 1)}</b><input type="range" min="${a}" max="${b}" step="${s}" value="${SET[k] ?? 1}" data-sl="${k}" aria-label="${t}"></label>`;
// Six things that must never be taken for one another, as they look with the colours chosen above.
const EYE_SAMPLE = [["Warning", "#ff4040"], ["Venom", "#8a9a2a"], ["Blood", "#c8202a"], ["Fire", "#ff7a26"], ["Gold", "#e0b030"], ["Ice", "#9ad8ff"]];

const sett = () => {
  if (savePage) return savesHTML();
  const box = ([t, ch, sl]) => `<h3>${t}</h3><div class="opts">${ch.map(optChoice).join("")}${sl.map(optSlide).join("")}</div>` +
    (t === "Seeing" ? `<div class="eyes" aria-hidden="true">${EYE_SAMPLE.map(([n, c]) => `<i style="background:${c}"></i><small>${n}</small>`).join("")}</div>` : "");
  const keys = `<h3>Keys</h3><p class="muted">Choose one, then press the new key. If another action has it, the two change places.</p>
    <div class="opts">${Object.keys(DEF_KEYS).map(a => optRow(`data-kb="${a}"`, ACT_N[a], keyCap(SET.keys[a] || DEF_KEYS[a]))).join("")}<button data-s="keys0">Standard keys</button></div>`;
  const pad = `<h3>Controller</h3>` + (padId
    ? `<p class="muted">The left stick always walks. Choose an action, then press the new button.</p><div class="opts">${optSlide(["rumble", "Rumble", 0, 1.5, 0.25])}${Object.keys(PAD_DEF).map(a => optRow(`data-pb="${a}"`, ACT_N[a], padOf(a).map(padName).join(" · "))).join("")}<button data-s="pad0">Standard buttons</button></div>`
    : `<p class="muted">Connect a controller and press one of its buttons. Its buttons appear here and can be changed.</p>`);
  const [touch, hand] = [box(OPTS[4]), hands === "touch"];
  return OPTS.slice(0, 4).map(box).join("") + (hand ? touch + pad + keys : pad + keys + touch) + `<h3>Saves and window</h3>
  <div class="opts">
    ${[0, 1, 2].map(i => `<button data-slot="${i}" class="${slotIdx === i ? "on" : ""}">Slot ${i + 1}</button>`).join("")}
    <button data-s="fs">Full screen (F11)</button>
    <button data-s="exp">Take this save along</button>
    <button data-s="imp">Bring a save here</button>
    <button data-s="rs">Reset Slot ${slotIdx + 1}</button>
  </div>`;
};

// ---------- what the settings change on the page ----------
function apSeeing() {
  const s = document.documentElement.style; s.setProperty("--txt", String(SET.text || 1));
  s.setProperty("--eyes", SET.eyes ? `url(#eye${SET.eyes})` : "none");   // the three matrices stand in template.html
  hintLine();
}
function hintLine() {   // the line under the picture: what every button does, by the names it has now
  const q = document.querySelector && document.querySelector("small.kbhint"); if (!q) return;
  const c = a => `<b>${cap(a)}</b>`, w = hands === "pad" ? "<b>Left stick</b>" : c("left") + " " + c("right");
  q.innerHTML = [[w, "walk"], [c("jump"), "jump"], [c("atk"), "attack"], [c("roll"), "roll"], [c("parry"), "parry"], [c("use"), "use"], [c("heal"), "flask"], [c("sk1") + " " + c("sk2"), "skills"], [c("bag"), "inventory"], [c("book"), "Virgil’s Book"], [c("pause"), "menu"]].map(([a, t]) => `<span>${a} ${t}</span>`).join(" ");
}

// ---------- how to play ----------
function helpHTML() {
  const k = (...a) => a.map(q => `<kbd>${cap(q)}</kbd>`).join(" "), rows = L => `<div class="keys">${L.map(([a, t]) => `<div>${a}</div><p>${t}</p>`).join("")}</div>`;
  const walk = hands === "touch" ? "<kbd>Pad on the left</kbd>" : hands === "pad" ? "<kbd>Left stick</kbd>" : k("left", "right");
  return `<h3>Moving</h3>` + rows([
    [walk, "Walk. After a few steps Dante begins to run."],
    [k("jump"), "Jump. Once Virgil is beaten, press again in the air for a second jump."],
    [k("down", "jump"), "Drop through the ledge he stands on."],
    [k("roll"), "Roll. Nothing touches Dante while he rolls. Once Minos is beaten it becomes a dash in the air."],
  ]) + `<h3>Fighting</h3>` + rows([
    [k("atk"), "Three blows in a row. Hold it for half a second for a heavy blow that breaks a foe’s stance."],
    [k("up", "atk"), "Strike upwards. Kept held, it throws a foe into the air and Dante goes up after it."],
    [k("down", "atk"), "In the air: come down sword first."],
    [k("roll", "atk"), "Cut through everything in the way."],
    [k("parry"), "Just before a blow lands: no harm, the foe staggers, and shots fly back. In the very last instant time slows down and the next blow cannot miss."],
    [k("use"), "Beside a staggered foe: end it with one blow. A guardian can be struck so once per stagger."],
    [k("sk1", "sk2"), "The two skills you carry. The defeated leave them behind."],
  ]) + `<h3>What Dante carries</h3>` + rows([
    [k("heal"), "Drink a healing flask."],
    [k("bag"), "Look into the pack: flasks, finds and relics. Four of them can lie ready under the picture" + (hands === "key" ? " (<kbd>3</kbd> to <kbd>6</kbd>)." : ".")],
    [k("book"), "Virgil’s Book calls his Echo, who improves the sword, wakes relics, brews flasks and buys what demons leave."],
    [k("use"), "Speak with a soul, or go through a door."],
  ]) + `<h3>The way down</h3>
  <p>Nine circles with ten trials each. The fifth and the tenth belong to a guardian. The others ask for one of four things: leave no one standing, hold the altar, outrun the flood, or hunt the marked one. Then the gate on the right opens.</p>
  <p>One soul in every circle will speak with Dante, and every guardian can be spared or put to use. What he spares and what he takes decides which of four endings he sees. Cloaks are won on the way.</p>
  <p><b>Daily Descent:</b> five trials, the same for everyone and new every day. <b>Pilgrimage:</b> a descent of its own, with Embers that stay yours. <b>Boss Rush:</b> the guardians, one after another, against the clock.</p>
  <p><b>The map</b>, under Progress, shows every trial he has reached, with his best time there and what he missed. Choose a place on it to go there again.</p>
  <p>The game saves by itself. To carry on on another device: Settings, <b>Take this save along</b>, and on the other one <b>Bring a save here</b>.</p>
  <p class="muted">Speed, size of the text, colours, held instead of tapped buttons and all keys can be changed under Settings.</p>`;
}
const TIPS = () => [
  "A red dot on the map of the circles: something was missed in that trial.",
  `Virgil’s Echo improves the sword. ${hands === "touch" ? "Open the Book in the pack" : `Open the Book with ${cap("book")}`} to call him.`,
  "Parry just before a blow lands: demons stagger and shots fly back.",
  "In the air, Down and Attack bring Dante down sword first.",
  "Virgil’s defeat teaches the second jump, Minos’s defeat the dash in the air.",
  "Stand beside a staggered foe and press Use to end it with one blow.",
  "Hold Attack for half a second for a heavy blow.",
  "The Daily Descent is the same five trials for everyone, and new every day.",
  "Text, colours, speed and every button can be changed under Settings.",
  "What Dante spares and what he takes decides how it ends.",
];
