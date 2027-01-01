// ===== The story: who is met on the way down, what is said, and what Dante makes of it =====
// Before and after every guardian there are engraved pictures with a few words. Seven times something is left that Dante can spare or take,
// and in every circle one soul speaks to him. What he takes he has at once. Whoever he spares remembers it: a soul will stand between him
// and death a single time, and all of them together decide how the way ends (src/finale.js). Only the campaign has a story.
function taleNew() { return { d: {}, s: {}, q: {}, u: {} }; }   // d: decisions (1 mercy, -1 taking) · s: scenes seen · q: tasks under way · u: who has helped already
var tale = null, taleOver = 0, taleTold = -1;   // the engine reads the slot before this file is reached. taleTold: the guardian who has just spoken in a scene, so that he does not say it twice; taleOver: what follows on his fall has been told
function taleLoad() {
  let o = null; try { o = JSON.parse(sGet(slotKey("inf_story"), "null")); } catch (e) {}
  tale = taleNew(); for (const k in tale) if (o && o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) Object.assign(tale[k], o[k]);
}
function taleSave() { sSet(slotKey("inf_story"), JSON.stringify(tale)); }
function taleReset(all) { const seen = tale.s; tale = taleNew(); if (!all) tale.s = seen; taleSave(); }   // a new descent: everybody is met again
const taleOn = () => mode === "descent" && !daily && !seOn();
const taleWant = k => (SET.story ?? 1) === 2 || (SET.story ?? 1) === 1 && !tale.s[k];

// ---------- the guardians ----------
// at: the narrator before the fight · re: what Dante answers · end: the narrator afterwards · say: what is said then, [who, words] (d Dante, v Virgil's
// Echo, g the guardian) · pick: what is left to decide; good and bad: [what is done, a hint, what follows]
const TALE = [
  { face: "homer", at: "Behind nine gates of verse stands a wooden horse that has never stopped burning. A blind man waits beside it and turns his head at the sound of boots.",
    re: "I have nothing to say to the dead. I am only passing through.",
    end: "His robe keeps his shape for a moment. Then the first line of his song goes up through it, letter by letter, looking for someone to sing it.",
    say: [["g", "You walk like a man who still expects to leave. Somebody ought to write that down."], ["d", "Then somebody else will have to do it."]] },
  { face: "virgil", at: "The noble castle has seven walls. At the last gate an old man in a collar of quills leans on his staff, as if someone had told him the hour.",
    re: "I asked for a road, old man. Not for a lesson.",
    end: "The old man lays down his staff and bows. What stands up again is blue, weighs nothing, and is already walking ahead.",
    say: [["v", "No soul climbs out of Hell. So we shall go down, until there is no more down."], ["d", "You could have said so at the gate."], ["v", "You would not have believed me at the gate."]] },
  { face: "cleopatra", at: "The gale drove her barge aground a long time ago. She has kept the sail purple, the lamps lit, and the deck clear for dancing.",
    re: "Keep your crown. I am expected elsewhere.",
    end: "The asp is quicker than the sword, and the gale takes her before she has finished falling. Only the crown is left on the stones, still ringing.",
    pick: { id: "crown", thing: "crown", ask: "A crown of Egypt. Nobody is looking.",
      good: ["Leave it for her", "", "The next gust comes back for it. For once the wind is careful."], bad: ["Take the crown", "90 coins", "It is lighter than it looks. The gold comes off with a thumbnail."], coins: 90 } },
  { face: "minos", at: "Everyone stands in line here. Everyone speaks, and is weighed, and goes where he is sent. The judge has listened so long that he has no face left.",
    re: "I carry sentences out. I do not take them.",
    end: "The verdict breaks before the judge does. In the line nobody moves. Nobody there has ever been told that he may go.",
    say: [["v", "He had no face because it was never about you. Now you are unjudged. No circle can hold you, and none will take you in."], ["d", "Good."], ["v", "I did not say that it was good."]] },
  { face: "cerberus", at: "Rain that is not water falls on a feast that is not food. Three heads look up from it together, and each believes that it is the hungry one.",
    re: "There was a dog at every scaffold I ever climbed. None of them bit me twice.",
    end: "The rot is quicker than the rain. The three heads are still snapping at one another when there is nothing left to bite with.",
    say: [["v", "Do not look relieved. Nothing in this circle is ever finished."], ["d", "Then neither am I."]] },
  { face: "cerberus2", at: "Under the mire there is a second mire. What fell into it has been eating ever since, and it has not been careful about what.",
    re: "Then I had better be the last thing you swallow.",
    end: "Under all that meat there was a dog. It still wears its collar, from a feast hall that fell down long ago.",
    pick: { id: "collar", thing: "collar", ask: "The iron has held that hunger for an age, and some of it has stayed in the iron.",
      good: ["Give him a handful of earth", "", "It is what Virgil threw to him once. The jaws of one skull close. It sounds very much like enough."], bad: ["Take the collar", "3 Imp’s Blood", "It comes away with a little blood on it. Blood buys things down here."], blood: 3 } },
  { face: "plutus", at: "Behind a door as round as a coin sits the one who counts. He has reached a number that no one else knows, and he does not like to be interrupted.",
    re: "Say it again in a language I owe money in.",
    end: "The number is gone. Nobody will ever know how far he had got. All over the circle the stones stop rolling, and then, out of habit, they go on.",
    say: [["v", "I never learned what those words meant. I have sometimes thought that he was asking for help."], ["d", "He should have asked in Tuscan."]] },
  { face: "midas", at: "In the heart of the ledger a king sits at a laid table. The bread is gold, and so is the wine. He has not eaten since he was granted his wish.",
    re: "Then do not touch me.",
    end: "The king comes apart into coins, and the coins have his face on them. One hand is left. It is still open. It never learned how to close.",
    pick: { id: "gold", thing: "goldhand", ask: "All of it is his. He would not notice a pocketful.",
      good: ["Cover the hand and go", "", "Out of the heap comes a sound like somebody finally putting something down."], bad: ["Fill your pockets", "140 coins", "The coins are warm. They stay warm for a long time."], coins: 140 } },
  { face: "unknown", at: "The ferry has no ferryman. On the bank someone in a headsman’s hood is wiping a sword that has been clean for years.",
    re: "I know that hood. I know that grip. Who taught you my trade?",
    end: "The river takes everything and gives nothing back, but it takes this one slowly, and he looks at Dante the whole way down.",
    say: [["v", "He was waiting for you to ask his name."], ["d", "I was afraid that he would tell me."]] },
  { face: "crimson", more: "Say my name, Dante.", at: "Before the gate of Dis the mud stands up and the bandages come off. Dante has seen this face before. The last time, it was lying on a bridge in Florence.",
    re: "Filippo. I left you on the bridge.",
    end: "The hands of the Styx come up for him, dozens of them, patient as creditors. He has one arm free. He is holding it out, and he would rather drown than say why.",
    pick: { id: "argenti", thing: "hand", ask: "The last time, Dante looked at him and walked away.",
      good: ["Hold out your hand", "", "Argenti looks at the hand for as long as he has left. Then he laughs and lets himself be taken. But he looked."], bad: ["Take the silver from his wrist", "110 coins", "Silver, like the shoes of his horse. The mud closes over the rest of him without a ripple."], coins: 110 } },
  { face: "fury", at: "The lids of the tombs are open, because nobody inside is going anywhere. Something with wings is warming its hands at the fire.",
    re: "Vengeance? Whose? You will have to get in line.",
    end: "She burned everything she had against the world, and this is what it comes to: a shovelful, and still warm.",
    say: [["v", "She was the grudge. You have not killed it, you know. You have only put it down."], ["d", "For how long?"], ["v", "That is rather up to you."]] },
  { face: "sisters", at: "They have had time to paint Medusa on the wall, as high as a house. It is not a threat, the sisters say. It is the portrait of a guest.",
    re: "I was not looking for a place to hide.",
    end: "One of them is coal and one of them is wax. The smoke of both goes up together, and nobody could tell it apart.",
    say: [["v", "The Furies are never destroyed, only scattered. Breathe through your scarf."]] },
  { face: "minotaur", at: "His father’s house was built to hide him, and Hell is only a larger one. He has walked every passage of it. He is standing in the last.",
    re: "Somebody should have let you out long ago.",
    end: "He goes down on one knee first, like someone who was taught to. Nobody ever taught him. He must have seen it once, through a gap in a wall.",
    say: [["v", "They called him the shame of Crete. The shame was never his."], ["d", "No. It never is, with the ones they hide."]] },
  { face: "nessus", at: "The river boils, and those who lived by blood stand in it as deep as they have earned. An archer on the bank corrects the ones who stand too high.",
    re: "And how deep would you put me?",
    end: "The thorns that Argenti grew for Dante have found someone nearer. They go up through the silver hair and make a tree of him. The tree can hear.",
    pick: { id: "tree", thing: "branch", ask: "There is nobody in the wood but the two of them, and it is very quiet.",
      good: ["Say his name", "", "“Filippo.” The wood creaks. He has been called nothing but the Silver One for so long that it takes him a while to answer."], bad: ["Break off the branch", "4 Imp’s Blood", "It bleeds, and it says one word. Dante never tells Virgil which."], blood: 4 } },
  { face: "geryon", at: "Here the water goes over the edge, and so does the road. What comes up out of the dark has the kindest face in Hell.",
    re: "My grandmother had eyes like yours. She cheated at cards.",
    end: "The wings are folded and the sting has gone dark. The face goes on smiling, because that is the only thing it was ever able to do.",
    say: [["v", "Everything he said was a lie, except the depth."], ["d", "How deep is it?"], ["v", "Ask me something pleasant."]] },
  { face: "malacoda", at: "They are mending the bridge, their captain explains, and it will be ready at any moment. It has been ready at any moment for thirteen hundred years.",
    re: "You told me that the road was safe.",
    end: "The ditch he governed has closed over most of him. He explains that he is quite all right, that help is on its way, and that the edge is holding perfectly.",
    pick: { id: "claw", thing: "claw", ask: "The edge is not holding. His coat has slipped off, and there are bottles in it.",
      good: ["Haul him out", "", "He thanks Dante and tells him that the way ahead is clear. It is the first true thing he has ever said, and nobody believes him."], bad: ["Take the coat, leave the devil", "2 Greater Healing Flasks", "Good bottles, both of them. Behind Dante somebody is still explaining, more and more quietly."], flask: ["f_heal2", 2, 90] } },
  { face: "antaeus", at: "What looked like towers in the mist were shoulders. One of them is chained more lightly than the others, and he is looking down.",
    re: "I am not asking to be lowered. I do not ask.",
    end: "He was never beaten while he stood on the earth. It takes him a long time to lie down on it, and the whole circle shakes when he does.",
    pick: { id: "chain", thing: "lock", ask: "The lock on his wrist is of old gold. He has stopped looking at it long ago.",
      good: ["Break the lock", "", "The chain runs out over the edge of the well for a long while. When it is quiet again, the giant’s hand is open."], bad: ["Pry out the gold", "160 coins", "It is cold all the way through. The chain holds as well without it."], coins: 160 } },
  { face: "lucifer", at: "There is nobody left to fight and nowhere left to go. The ice is as clear as glass, and six wings are beating above it, slowly, for no reason.",
    re: "Send me home." }
];
const DEEDS = 16;   // seven here and nine souls

// ---------- the souls ----------
// lv: the trial in which each one waits · talk: [s the soul, d Dante, o the other one] · ask · good and bad as above · need: what a mercy costs in work
// wait: said while the work is not done · done: when it is · help: when the soul comes back for him · short: its name in small letters
const SOUL = [
  { id: "child", lv: 2, face: "child", n: "The Unbaptized Child", short: "The child", c: "#ffe8a0", talk: [["s", "You walk loudly. Are you alive?"], ["d", "No."], ["s", "You do not sound very sure."], ["s", "I keep this lit so that my mother can find me. I do not think that anyone told her where I was sent."]],
    ask: "The wind of Limbo is not strong, but it never stops, and the flame leans over.", good: ["Shelter the flame", "", "When it is as dark as it can get, I will hold it up for you too."], bad: ["Take the lantern", "60 coins", "It goes out as soon as it changes hands. The oil is worth something. The child does not say anything at all."], coins: 60, help: "A small lantern is held up between Dante and the dark." },
  { id: "francesca", lv: 13, face: "francesca", n: "Francesca", both: "Francesca and Paolo", o: "Paolo", short: "Francesca", c: "#ff9ad0", talk: [["s", "Love took hold of him so strongly that, as you see, it has not let go of me yet."], ["d", "And the wind?"], ["s", "The wind is nothing. But when I look away, those others put on his face, and I no longer know whose hand I hold."]],
    ask: "Paolo does not speak. He weeps, and he holds on.", good: ["Drive the others off", "defeat 5 Succubi", "Then for a little while I shall know which one is him."], bad: ["Take her pearls", "80 coins", "The string breaks. The wind takes three of them, and Dante has the rest."], coins: 80,
    need: { n: 5, t: ["succubus"], w: "Succubi" }, wait: "They are still wearing his face.", done: "The wind lets go of two of them, for as long as a breath.", help: "The wind of Lust turns round for Dante." },
  { id: "ciacco", lv: 22, face: "ciacco", n: "Ciacco", short: "Ciacco", c: "#d0e070", talk: [["s", "You there! You were made before I was unmade. Do you not know me? Florence called me the Hog."], ["d", "Florence calls half of Florence the Hog."], ["s", "Ha! Give me something that is not mud, and I shall tell you who else from home is further down."]],
    ask: "He holds out both hands. There is rain in them.", good: ["Give him something to drink", "a Lesser Flask, or 30 HP", "Farinata is down there, and all the good ones. Greet the living for me! They will say they never met me."], bad: ["Go through his coat", "3 Lesser Healing Flasks", "He had hidden three from the rain, and he had been saving them."], flask: ["f_heal1", 3, 60], cost: "drink", help: "Something very large gets in the way, and swears at everyone in Florentine." },
  { id: "misers", lv: 33, face: "misers", n: "The One Who Kept", both: "The Two Debtors", o: "The One Who Spent", short: "The two debtors", c: "#ffd860", talk: [["o", "He kept everything. Ask him what for."], ["s", "He threw everything away. Ask him where."], ["d", "What are you two doing?"], ["s", "We push the stone from both sides. It has not moved in four hundred years."]],
    ask: "Neither remembers how much the other one owes him.", good: ["Pay it, whatever it is", "up to 100 coins", "They look at the coins. Then, for the first time, they look at each other."], bad: ["Pick up what they have dropped", "120 coins", "Nobody notices. Each of them believes that the other one has it."], coins: 120, cost: "pay", help: "Two debts are paid at once." },
  { id: "sullen", lv: 44, face: "sullen", n: "The Sullen One", short: "The sullen one", c: "#e0a070", talk: [["s", "We were sullen up there, in the sweet air that the sun makes glad. Now we are sullen in the mud."], ["d", "What do you want?"], ["s", "Nothing. I should like to see somebody be angry, once, and wait."]],
    ask: "There is a purse in the mud where its hand used to be.", good: ["Show it how one waits", "parry 5 attacks", "Go on, then. I have been waiting for longer than you have been dead."], bad: ["Pull out the purse", "90 coins", "The mud lets go of the purse, and takes a little more of the face."], coins: 90,
    need: { n: 5, t: "parry", w: "Parries" }, wait: "I am still watching.", done: "Something in the mud breathes out. So that is how it is done.", help: "The mud takes hold of everyone but Dante." },
  { id: "farinata", lv: 53, face: "farinata", n: "Farinata", both: "Farinata and Cavalcante", o: "Cavalcante", short: "Farinata", c: "#ff9a50", talk: [["s", "You speak like a Florentine. Who were your people?"], ["d", "The Alighieri. Headsmen."], ["s", "I knew the trade. I drove your kind out of the city twice, and twice they came back."], ["o", "And my son? Is he not with you? You said “were”. Is he no longer alive?"]],
    ask: "The old man has risen to his knees. He can see what is far off, but not what is now.", good: ["Tell him that his son lives", "", "Cavalcante lies down again, with great care, like someone who has been handed something. Farinata nods."], bad: ["Ask what the answer is worth", "110 coins", "He pays, and Dante tells him. It is the same answer, but it sounds different."], coins: 110, help: "One man stands up against all of them, as he did once before." },
  { id: "pier", lv: 64, face: "pier", n: "Pier della Vigna", short: "Pier", c: "#e0b08c", talk: [["s", "Why do you break me? Is there no pity in you at all?"], ["d", "I have not touched you."], ["s", "The last one did. Silver hair. He tore a sword out of me and did not look back."]],
    ask: "The wound is fresh. There are hoofprints all around the roots.", good: ["Bind the wound, keep them off", "defeat 8 Centaurs or Minotaurs", "I once held both keys to an emperor’s heart. You may have what is left: the thorns."], bad: ["Break off a second thorn", "3 Imp’s Blood", "This time it does not ask why."], blood: 3,
    need: { n: 8, t: ["centaur", "minotaur"], w: "Centaurs and Minotaurs" }, wait: "I still hear hooves.", done: "It is quiet in the wood. A leaf comes out, looks round, and stays.", help: "The wood of thorns comes up through the floor." },
  { id: "ulysses", lv: 73, face: "ulysses", n: "Ulysses", short: "Ulysses", c: "#ffb050", talk: [["s", "Think of the seed you come from. You were not made to live like the beasts."], ["d", "And where did that get you?"], ["s", "To the end of the sea, and a little further. I would do it again. Would you not?"]],
    ask: "Blue figures move behind the flame. They are selling maps of the road on which he drowned.", good: ["Put them out of business", "defeat 6 Illusionists", "Good. A man should drown on the strength of his own mistakes."], bad: ["Take the captain’s wine", "3 Flasks of Haste", "It is a sailor’s wine. It tastes of wanting to be somewhere else."], flask: ["f_haste", 3, 90],
    need: { n: 6, t: ["illusionist"], w: "Illusionists" }, wait: "They are still selling the end of the world.", done: "Both tips of the flame stand up straight, like sails.", help: "“Now, while the wind is with us!”" },
  { id: "ugolino", lv: 84, face: "ugolino", n: "Count Ugolino", short: "Ugolino", c: "#a8e0ff", talk: [["s", "You ask me to go through it again. This was an archbishop. He had the door of the tower nailed shut, and my children were in there with me."], ["d", "What did you do?"], ["s", "I looked at them, and I said nothing. And then hunger did what grief could not."]],
    ask: "His tears have frozen over his eyes. The angels see to it, as often as they thaw.", good: ["Break the ice, keep them off", "defeat 5 Fallen Angels", "Then I can weep. You do not know what a kindness that is."], bad: ["Take the archbishop’s ring", "140 coins", "The archbishop does not object. He has not objected to anything for a long time."], coins: 140,
    need: { n: 5, t: ["fallen"], w: "Fallen Angels" }, wait: "It is freezing over again.", done: "In all the ice of Cocytus one place is wet.", help: "The ice closes over Dante, and it is on his side." }
];
const soulOf = id => SOUL.find(q => q.id === id);

// ---------- the pictures of a scene ----------
const duelGround = (ci, dim = 1) => c => {   // two people and the light of the circle between them
  const Q = WC[ci]; c.fillStyle = mixHex(Q.led[3], "#000000", 0.4); c.fillRect(0, 0, CUT_W, CUT_H); fSpot(c, 250, 120, 230, Q.led[1], dim); fSpot(c, 250, 110, 120, Q.led[0], 0.8 * dim);
};
const duelFace = (c, face, x = 372, y = 190, k = 1.5) => { c.save(); c.translate(x, y); c.scale(-k, k); if (face === "cerberus2") FACE.cerberus(c, 2); else FACE[face](c); c.restore(); };
const duelDante = c => { c.save(); c.translate(96, 186); c.scale(1.28, 1.28); FACE.dante(c, DT.id && DT.id !== "headsman" ? { cloak: DT.cloak, red: DT.scarf, eye: DT.eye } : undefined); c.restore(); };
const duel = (ci, face) => [duelGround(ci), c => duelFace(c, face), c => { duelDante(c); placeVeil(c); }];
const thingOf = (ci, k) => [duelGround(ci), c => { c.translate(276, 126); c.scale(1.12, 1.12); THING[k](c); }, placeVeil];
const cutOf = q => SCP["cut|" + q.k] || (SCP["cut|" + q.k] = cutNew(CUT_W, CUT_H, q.paint()));
function cutWork(S) {   // a part of this picture, and when it is finished a part of the next one
  const q = S.shots[S.i], e = cutOf(q); if (!cutDone(e)) { cutSome(e); return; }
  const z = S.shots.slice(S.i + 1).find(o => o.k && o.k !== q.k && o.paint); if (z) { const f = cutOf(z); if (!cutDone(f)) cutSome(f, 5); }
}
const MOTES = [[0.22, -0.06], [2.6, 0.1], [-0.6, 3.4], [0.05, 0.28], [0.2, -0.42], [0.1, -0.7], [0.22, 0.4], [0.12, -0.16], [0.4, 0.66]];
function drawMotes(ci, t) {   // what is in the air of the circle
  const [vx, vy] = MOTES[ci], rain = ci === 2; X.fillStyle = WC[ci].led[0];
  for (let i = 0; i < 34; i++) { const s = 0.4 + (i * 37 % 17) / 17, w = W + 40, h = H + 30, x = (((i * 97.3 + t * vx * s) % w) + w) % w - 20, y = (((i * 53.9 + t * vy * s) % h) + h) % h - 15; X.globalAlpha = 0.16 + 0.34 * s * (0.6 + 0.4 * Math.sin(t / 23 + i * 2)); if (rain) X.fillRect(x, y, 0.8, 7 * s + 2); else X.fillRect(x, y, 0.8 + s, 0.8 + s * 0.7); }
  X.globalAlpha = 1;
}
const snapU = v => Math.round(v * RS) / RS;
function drawTale(t) {
  const S = scene, q = S.shots[S.i], c0 = S.ci ?? ci; cutWork(S); const e = cutOf(q);
  X.fillStyle = "#050203"; X.fillRect(0, 0, W, H);
  const key = "born|" + q.k; if (SCP[key] == null) SCP[key] = tm; const go = q.still ? 0.5 : 1 - Math.exp(-(tm - SCP[key]) / 240);
  X.imageSmoothingEnabled = RS > 3; X.drawImage(e.out, -snapU((CUT_W - W) * go), -8, CUT_W, CUT_H); X.imageSmoothingEnabled = true;
  if (q.near != null) { const nr = sPic("near" + q.near, CUT_W + 60, CUT_H, c => { c.translate(30, 0); placeNear(c, q.near); }, 2); X.drawImage(nr, -30 - snapU((CUT_W - W) * 2.1 * go), -2, CUT_W + 60, CUT_H); }
  drawMotes(c0, t);
  if (q.who != null) {   // the one who is silent stands back a little
    S.lean = S.lean == null ? q.who : S.lean + (q.who - S.lean) * Math.min(1, 0.09 * drawTicks);
    for (const [k, side] of [[1 - S.lean, 1], [S.lean, 0]]) if (k > 0.02) { X.globalAlpha = k * 0.5; X.drawImage(sPic("lean" + side, W, 4, c => { const g = c.createLinearGradient(0, 0, W, 0); for (const [p, a] of [[0, 1], [0.36, 0.9], [0.58, 0], [1, 0]]) g.addColorStop(side ? 1 - p : p, `rgba(3,1,2,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, 4); }, 1), 0, 0, W, H); }
    X.globalAlpha = 1; if (q.eye && S.lean < 0.5) glow(112, 126, 9, q.eye === 1 ? DT.eye : q.eye, 0.35 + 0.15 * Math.sin(tm / 9));
  }
}
// k: the picture · who: who is speaking (0 Dante on the left, 1 the other one)
const taleShot = (k, paint, say, by, o = {}) => ({ k, paint, say, by, eye: 1, T: o.pick ? 1e9 : 210 + say.length * 4.6, words: 36, draw: drawTale, ...o });
const NAME = { d: "Dante", v: "Virgil’s Echo" }, bossName = bi => BS[bi >> 1][bi & 1].replace(/ · Phase.*/, "");

function shotsBefore(bi) {
  const A = TALE[bi], c = bi >> 1, name = bossName(bi), pic = () => duel(c, A.face);
  return [taleShot("at" + bi, () => placeBefore(bi), A.at, "", { near: bi }), taleShot("face" + bi, pic, BQ[bi][0].replace(/"/g, "") + (A.more ? " " + A.more : ""), bi === 8 ? "" : name, { who: 1, still: 1, begin() { BAND.speak(bi, 0); } }), taleShot("face" + bi, pic, A.re, NAME.d, { who: 0, still: 1 })];
}
function shotsAfter(bi, full) {   // full: everything, or only what has to be decided
  const A = TALE[bi], c = bi >> 1, L = [];
  if (full) {
    L.push(taleShot("end" + bi, () => placeAfter(bi), A.end, "", { near: bi }));
    for (const [w, say] of A.say || []) L.push(taleShot(w === "g" || A.face === "virgil" ? "face" + bi : "echo", () => duel(c, w === "g" || A.face === "virgil" ? A.face : "virgil"), say, w === "g" ? bossName(bi) : NAME[w], { who: w === "d" ? 0 : 1, still: 1 }));
    const f = L.find(q => q.k === "face" + bi); if (f) for (const q of L) if (q.k === "echo") { q.k = f.k; q.paint = f.paint; }   // Dante answers the one who has just spoken
  }
  const P = A.pick; if (P && !tale.d[P.id]) L.push(pickShot("thing" + bi, () => thingOf(c, P.thing), P));
  return L;
}
function pickShot(k, paint, P, o = {}) {
  return taleShot(k, paint, P.ask, "", { still: 1, pick: [P.good, P.bad].map(q => ({ t: q[0], h: q[1] })), done(i) { const r = i ? P.bad : P.good; if (i) { decide(P.id, -1); taleGift(P); } else if (o.good) o.good(); else decide(P.id, 1); return [taleShot(k, paint, r[2], !i && o.by || "", { still: 1, who: !i && o.by ? 1 : undefined })]; }, ...o.shot });
}
function decide(id, v) {
  tale.d[id] = v; delete tale.q[id]; taleSave(); SFX.heal && v > 0 ? SFX.heal() : SFX.coin();
  if (v > 0) unlockAch("mercy_1"); else if (Object.values(tale.d).filter(q => q < 0).length >= 8) unlockAch("taker");
  if (SOUL.every(q => tale.d[q.id] > 0)) unlockAch("nine_souls");
}
function taleGift(P) {   // what is taken is his at once; what does not fit into the bag is worth money
  if (P.coins) p.gd += P.coins;
  if (P.blood && !invAdd("s_blood", P.blood)) p.gd += P.blood * 25;
  if (P.flask && !invAdd(P.flask[0], P.flask[1])) p.gd += P.flask[2];
  sav();
}
const taleTally = () => { const v = Object.values(tale.d); return { m: v.filter(q => q > 0).length, t: v.filter(q => q < 0).length }; };

// ---------- before and after a guardian ----------
function tellBefore(nx, then) {   // the way into trial nx
  if (seOn() && nx === 90 && mode === "descent") { seBossScene(then); return; }
  const g = nx % 10 === 5 ? 0 : nx % 10 === 0 ? 1 : -1, bi = (((nx - 1) / 10) | 0) * 2 + g;
  if (g < 0 || !taleOn() || !taleWant("b" + bi)) { if (st === "title") then(); else triggerTransition(then); return; }
  const go = () => { playScene(shotsBefore(bi), () => { tale.s["b" + bi] = 1; taleSave(); taleTold = bi; then(); }); scene.ci = bi >> 1; scene.song = "g" + bi; };
  if (st === "title") { go(); trans = 14; transNext = null; } else triggerTransition(go);
}
function tellAfter(then) {   // at the open gate of a guardian's trial; then() opens the next window or goes on
  const bi = ci * 2 + (n > 9 ? 1 : 0), full = taleWant("a" + bi), L = taleOn() && !taleOver && TALE[bi].end ? shotsAfter(bi, full) : [];
  if (!L.length) { then(); return; }
  triggerTransition(() => { playScene(L, () => { tale.s["a" + bi] = taleOver = 1; taleSave(); then(); }); scene.ci = bi >> 1; });
}

// ---------- a soul on the road ----------
let soulNow = null;   // { S, i, x }: the soul that waits in this trial
function soulPlace() {   // from load()
  soulNow = null; if (!taleOn() || boss) return;
  const i = SOUL.findIndex(q => q.lv === lv), S = SOUL[i]; if (!S || tale.d[S.id]) return;
  const free = x => !ledges.some(L => L.x < x + 54 && L.x + L.w > x - 54) && !props.some(q => Math.abs(q.x - x) < 48) && !hazards.some(h => Math.abs(h.x - x) < h.w / 2 + 46);
  let x = null; for (let q = 210; q < 420; q += 14) { const a = flatSpot(q, 34); if (a == null || a > 440) continue; if (x == null) x = a; if (free(a)) { x = a; break; } }   // under the open sky, if there is such a place
  if (x == null) return; soulNow = { S, i, x, t: 0 };
  props = props.filter(q => Math.abs(q.x - x) > 44); hazards = hazards.filter(h => h.type === "mist" || Math.abs(h.x - x) > h.w / 2 + 44);
}
function soulStep() {   // returns 1 while he may speak with it
  const q = soulNow; if (!q) return 0; q.t++;
  if (Math.abs(p.x - q.x) > 40 || p.y < G - 40 || p.grab || en.some(e => !e.dead && Math.abs(e.x - q.x) < 130)) return 0;
  if (prAct("use") && !modalMode && !paused) soulTalk(q);
  return 1;
}
function soulTalk(q) {
  const { S, i } = q, k = "soul" + i, pic = () => duel(i, S.face), by = w => w === "d" ? NAME.d : w === "o" ? S.o : S.n;
  const L = tale.q[S.id] != null ? [taleShot(k, pic, S.wait, S.n, { who: 1, still: 1 })] : S.talk.map(([w, say]) => taleShot(k, pic, say, by(w), { who: w === "d" ? 0 : 1, still: 1 }));
  if (tale.q[S.id] == null) L.push(pickShot(k, pic, S, { by: S.id === "misers" || S.id === "farinata" ? "" : S.n, good() { if (S.cost) soulCost(S.cost); if (S.need) { tale.q[S.id] = 0; taleSave(); SFX.ui(); } else decide(S.id, 1); } }));
  loreUnlock(u => u.s === S.id); triggerTransition(() => { playScene(L, () => { if (tale.d[S.id]) { burst(q.x, G - 30, 18, S.c); soulNow = null; } else if (S.need) say(`${S.short}: ${S.good[1]}`); p.inv = Math.max(p.inv, 40); }); scene.ci = i; });
}
function soulCost(k) {
  if (k === "pay") { p.gd -= Math.min(100, p.gd); sav(); }
  else if (!invTake("f_heal1", 1)) p.hp = Math.max(1, p.hp - 30);
}
function taleTask(what) {   // what: the kind of foe that has fallen, or "parry"
  if (!taleOn()) return;
  for (const id in tale.q) { const S = soulOf(id), w = S && S.need; if (!w || !(w.t === what || Array.isArray(w.t) && w.t.includes(what))) continue;
    tale.q[id]++; if (tale.q[id] < w.n) { taleSave(); continue; }
    decide(id, 1); say(S.done); if (soulNow && soulNow.S === S) soulNow = null; fx.push({ x: p.x, y: p.y - 74, vx: 0, vy: -0.4, l: 110, c: S.c, t: `${S.short} will remember` }); burst(p.x, p.y - 40, 20, S.c); }
}
const soulsLeft = () => SOUL.filter(q => tale.d[q.id] > 0 && !tale.u[q.id]);

// When Dante should have died, the one he helped last stands in the way. Each does so once in a descent.
const RESCUE = {
  child() { for (const e of soulFoes()) soulOpen(e, 170); shatLight(); },
  francesca() { pj = pj.filter(o => o.ref); for (const e of soulFoes()) { kitStrike(e, soulBlow(1.6), 5); if (!e.boss) e.x += (Math.sign(e.x - p.x) || 1) * 46; } },
  ciacco() { p.hp = Math.round(p.mhp * 0.65); soulBuff("iron", 14); },
  misers() { for (const e of soulFoes()) { kitStrike(e, soulBlow(2), 1); for (let i = 0; i < 2; i++) dr.push({ x: Math.max(30, Math.min(LW - 50, e.x + (R() - 0.5) * 40)), g: 4 + ci }); } },
  sullen() { for (const e of soulFoes()) { soulOpen(e, 210); burst(e.x, G - 6, 14, "#5a4030"); } },
  farinata() { for (const e of soulFoes()) { kitStrike(e, soulBlow(1.4), 1.4); swStatus(e, "burn", 300); } },
  pier() { for (const e of soulFoes()) { kitStrike(e, soulBlow(1.8), 0.4); swStatus(e, "bleed", 420); soulOpen(e, 90); } },
  ulysses() { soulBuff("haste", 16); soulBuff("fury", 16); p.dc = 0; },
  ugolino() { for (const e of soulFoes()) soulOpen(e, 190); soulBuff("ward", 20); soulBuff("iron", 10); }
};
const soulFoes = () => kitFoes().filter(e => Math.abs(e.x - p.x) < 260), soulBlow = k => Math.round((p.w && p.w.d || 13) * k), soulBuff = (k, s) => { p.buff = p.buff || {}; p.buff[k] = Math.max(p.buff[k] || 0, s * 60); };
function soulOpen(e, t) { if (!e.boss) openFoe(e, t); else if (e.ak > 0 || e.wu > 0 || e.chg > 0 || e.mv) staggerBoss(e, e.dm); }
const shatLight = () => flashLight(p.x, p.y - 30, 260, "gold", 40);
function soulRescue() {   // from step(), in the first moment of his death. Returns 1 if somebody stood in the way
  const L = taleOn() ? soulsLeft() : []; if (!L.length) return 0;
  const S = L[L.length - 1]; tale.u[S.id] = 1; taleSave(); STATS.deaths = Math.max(0, STATS.deaths - 1); saveMeta();
  st = "play"; deadT = 0; goldStat = 0; p.grab = null; p.hidden = 0; p.pit = null; p.hp = Math.round(p.mhp * 0.4); p.inv = 170;
  for (const k of ["psn", "brn", "bld", "acid", "chill", "gold", "shock", "stun", "guilty"]) p[k] = 0;
  RESCUE[S.id](); burst(p.x, p.y - 30, 34, S.c); flashLight(p.x, p.y - 30, 170, "gold", 26); sh = 6; hitstop = 14; SFX.heal(); SFX.gate();
  fx.push({ x: p.x, y: p.y - 70, vx: 0, vy: -0.4, l: 120, c: S.c, t: S.short.toUpperCase() }); say(S.help); unlockAch("saved_by_soul"); return 1;
}

// ---------- how a soul stands there ----------
const SOUL_FIG = [
  c => { aRobe(c, 3, 0, 0.7, "#0c1216", "#0c1216", -1, 0); aRobe(c, 3, -0.6, 0.62, "#aebcc8", "#f4fafc", -1, 0); soulHead(c, 3.4, -22, 0.125, -1, HEADS.child); fLine(c, "#d8bca8", 1.8, [-2, -17, -10, -16]); c.strokeStyle = "#e8d8a8"; c.lineWidth = 0.9; c.beginPath(); c.arc(-11.5, -15.5, 2.6, Math.PI, 0); c.stroke(); c.fillStyle = "#5a4018"; c.fillRect(-16, -15.6, 9, 11); c.fillStyle = "#fff6c8"; c.fillRect(-14.6, -14, 6.2, 7.8); c.fillStyle = "#8a6c30"; c.fillRect(-11.9, -14, 0.8, 7.8); },
  c => { fShape(c, "#1a060c", [[-24, -34], [0, -20, 34, -26, 66, -18], [46, -10, 56, -2, 30, 4], [8, 2, -14, -8, -24, -34]]); fShape(c, fFall(c, -16, 0, 60, 0, "#d85068", "#6a1828", "#3a0c18"), [[-22, -33], [0, -21, 34, -24, 60, -17], [42, -10, 48, -2, 28, 2], [8, 0, -12, -9, -22, -33]]); soulBust(c, "francesca", -6, -42, 0.27, [-30, -26, -30, -90, 62, -90, 62, -24, 14, -22, -4, -18, -16, -22]); },
  c => { soulBust(c, "ciacco", 2, -15, 0.36, [-40, 1, -33, -16, -26, -70, 34, -70, 36, -16, 42, 1]); wPoly(c, "#12140a", [-46, 1, -34, -4, -10, -2, 14, -5, 36, -3, 48, 1]); wPoly(c, "#4c5230", [-42, 1, -30, -2.6, -8, -0.8, 12, -3.4, 34, -1.8, 44, 1]); },
  c => { soulPush(c, -34, 1, "#8a7a5c", "#f0dcb0", HEADS.kept); soulPush(c, 34, -1, "#9a5a28", "#ffb870", HEADS.spent); wEll(c, "#0c0a06", 0, -18, 20, 19); wEll(c, "#8a7a50", 0, -18, 18, 17); wEll(c, "#c8b070", -5, -24, 7, 5, -0.5); fLine(c, "#4a3e24", 1.2, [-12, -10, 0, -16, 9, -6]); },
  c => { wEll(c, "#0c0807", 0, -1, 50, 6.4); soulBust(c, "sullen", 6, -19, 0.36, [-46, 1, -42, -6, -30, -12, -26, -66, 40, -66, 44, -10, 52, 1]); wPoly(c, "#4c3426", [-50, 1, -34, -3.4, -12, -1.6, 10, -4.4, 32, -2, 52, 1]); },
  c => { soulBust(c, "farinata", 0, -39, 0.24, [-38, -17, -38, -100, 42, -100, 42, -17]); c.fillStyle = "#1a0e12"; c.fillRect(-38, -20, 77, 21); c.fillStyle = "#6a4c5c"; c.fillRect(-36, -18.4, 73, 17.6); c.fillStyle = "#c8a0b8"; c.fillRect(-38, -20.4, 77, 3); for (let x = -28; x < 32; x += 14) { c.fillStyle = "#2c1824"; c.beginPath(); c.moveTo(x, -3); c.lineTo(x, -10); c.arc(x + 3.8, -10, 3.8, Math.PI, 0); c.lineTo(x + 7.6, -3); c.fill(); } wPoly(c, "#3a2432", [40, 1, 50, -46, 56, -45, 48, 1]); wLine(c, "#8a647a", 1, [40, 1, 50, -46]); },
  c => { soulBust(c, "pier", 0, -39, 0.31, [-70, 1, -70, -110, 70, -110, 70, 1]); },
  c => { soulBust(c, "ulysses", 0, -36, 0.31, [-15, 1, -25, -16, -23, -44, -10, -66, -1, -96, 9, -72, 21, -50, 27, -20, 16, 1]); },
  c => { soulBust(c, "ugolino", 4, -25, 0.33, [-46, 1, -34, -12, -40, -80, 44, -80, 38, -12, 48, 1]); for (const [x, h] of [[-38, 12], [-30, 8], [30, 9], [39, 14]]) { wPoly(c, "#0c1a26", [x - 6, 1, x - 1, -h - 1.4, x + 6, 1]); wPoly(c, "#a8d8f4", [x - 4.6, 1, x - 1, -h, x + 1, 1]); wPoly(c, "#4a88b0", [x + 1, 1, x - 1, -h, x + 4.6, 1]); } }
];
let soulPic = {};
// heads of the portraits, small
const HEADS = {
  child(c) { fHead(c, { skin: ["#5a4c4c", "#d8bca8", "#fffaf0"], nose: 0.2, hump: -0.6, brow: -2.4, fore: 5, chin: -5, lip: 1.4, eye: "#24485c", white: "#fbf8f0", mood: 0 }); fShape(c, "#2e221a", [[36, -74], [28, -110, -22, -118, -48, -92], [-66, -62, -54, -24, -40, -12], [-24, -20, -22, -44, -8, -62], [6, -78, 22, -70, 36, -74]]); fCurls(c, 161, 60, (u, v) => { const a = -0.3 - u * 2.9, d = 26 + v * 22; return [-6 + Math.cos(a) * d * 1.02, -62 + Math.sin(a) * d]; }, 8, 3, ["#8a6c50", "#c8a880", "#4c382a"]); },
  kept(c) { fHead(c, { skin: ["#4a3a28", "#bc9c74", "#fff0cc"], age: 0.95, nose: 1.3, hump: 0.9, brow: 1.6, chin: 2.4, lip: -1.4, eye: "#2a2010", mood: -0.9 }); fHair(c, 192, 34, [32, -74, 0, -86, -40, -78, -52, -18], [20, -66, -4, -64, -22, -50, -32, -12], 4, ["#6a5c4c", "#e8d8b8", "#3a2c20"], 6); },
  spent(c) { fHead(c, { skin: ["#4a2c18", "#b08054", "#f8d8a0"], age: 0.4, nose: 1, hump: 0.2, chin: 0, eye: "#2a1a10", mood: 1 }); fHair(c, 191, 34, [30, -86, -4, -116, -56, -90, -60, -30], [16, -76, -8, -80, -26, -60, -34, -16], 4, ["#6a3c1c", "#e8a060", "#3a1e0c"], 14); }
};
function soulHead(c, x, y, s, f, paint) { for (const [k, a] of [[1.16, 1], [1, 0]]) { c.save(); c.translate(x, y); c.scale(s * f, s); if (a) wEll(c, "#0c0a0a", -3, -54, 45 * k, 53 * k); else paint(c); c.restore(); } }
function soulBust(c, face, x, y, s, cut) { c.save(); wPath(c, cut); c.clip(); c.translate(x, y); c.scale(-s, s); FACE[face](c, 1); c.restore(); }
const wPath = (c, P) => { c.beginPath(); for (let i = 0; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath(); };
function soulPush(c, x, f, col, lit, head) {   // someone who leans against a stone
  c.save(); c.translate(x, 0); c.scale(f, 1); for (const [L, w] of [[[-17, 0, -11, -8, -5, -16], 3], [[-3, 0, 2, -8, -1, -16], 3.2]]) { fLine(c, "#120c08", w + 2.4, L); fLine(c, mixHex(col, "#ffffff", 0.35), w, L); }
  wPoly(c, "#120c08", [-15, -10, -11, -27, 1, -38, 11, -35, 11, -24, 5, -8]); wPoly(c, col, [-13, -11, -9, -26, 1, -36, 9.4, -33.6, 9.2, -24, 4, -9.6]); wLine(c, lit, 1.2, [-8, -25, 1, -34.6, 8.6, -32.6]); for (const q of [[-10, -13, -4, -29], [-3, -11, 3, -29]]) wLine(c, mixHex(col, "#000000", 0.45), 0.9, q);
  soulHead(c, 11, -34, 0.125, 1, head); const A = [4, -29, 12, -24, 20, -27]; fLine(c, "#120c08", 5.2, A); fLine(c, mixHex(col, "#ffffff", 0.4), 3, A); c.restore();
}
function drawSoul() {
  const q = soulNow; if (!q || q.x < cam - 90 || q.x > cam + W + 90) return; const { S, i, x } = q, k = i + "|" + RS, u = tm / 60, bob = i === 1 ? Math.sin(u * 1.7) * 3 : 0;
  if (!soulPic[k]) { soulPic = {}; const cv = cutCanvas(140 * RS, 110 * RS), c = cv.getContext("2d"); c.scale(RS, RS); c.translate(70, 102); SOUL_FIG[i](c); soulPic[k] = cv; }
  onLand(x, () => {
    glow(x, G - 28, 60 + Math.sin(u * 2) * 5, S.c, 0.34 + 0.08 * Math.sin(u * 3.1));
    if (i === 7) { flame(x - 9, G, 88, "fire", 2); flame(x + 11, G, 66, "fire", 7); }
    X.save(); X.globalAlpha = i === 7 ? 0.8 + 0.08 * Math.sin(tm / 5) : 0.95; X.drawImage(soulPic[k], x - 70, G - 102 + bob, 140, 110); X.restore();
    if (i === 0) glow(x - 11.5, G - 11, 17 + Math.sin(tm / 4) * 1.5, "#ffe8a0", 0.5); if (i === 5) { flame(x - 31, G - 19, 17, "fire", 1); flame(x + 26, G - 19, 21, "fire", 4); }
    if (i === 6 && tm % 90 < 30) { X.fillStyle = "#e02838"; X.fillRect(x - 21, G - 22 + (tm % 90) * 0.72, 1.4, 2.6); }
  });
}
function drawSoulName() {   // over everything else that stands there, and only when Dante is near
  const q = soulNow; if (!q) return; const { S, i, x } = q, a = Math.min(1, Math.max(0, (170 - Math.abs(p.x - x)) / 50)), y = G - [62, 86, 72, 72, 58, 88, 96, 104, 78][i], n = S.both || S.n; if (a <= 0) return;
  onLand(x, () => { X.globalAlpha = a; X.font = FONT(8); X.textAlign = "center"; X.lineWidth = 2.6; X.lineJoin = "round"; X.strokeStyle = "#080406"; X.strokeText(n, x, y); X.fillStyle = S.c; X.fillText(n, x, y); X.globalAlpha = 1; });
}
function drawSouls() {   // the lights of those who will help him, beside his health
  const L = taleOn() ? soulsLeft() : [];
  L.forEach((S, i) => { const x = 173 + i * 8, y = 12; glow(x, y, 6, S.c, 0.7 + 0.2 * Math.sin(tm / 14 + i)); X.fillStyle = "#1a0e0a"; X.beginPath(); X.arc(x, y, 2.5, 0, 7); X.fill(); X.fillStyle = S.c; X.beginPath(); X.arc(x, y, 1.8, 0, 7); X.fill(); });
}
function drawTaleHud() {   // and the work he has promised
  if (!taleOn()) return; let y = 58; X.textAlign = "right"; X.font = FONT(7.5);
  for (const id in tale.q) { const S = soulOf(id); if (!S || !S.need || S.need.t !== "parry" && SOUL[ci] !== S) continue; X.fillStyle = S.c; X.fillText(`${S.short} · ${S.need.w} ${tale.q[id]}/${S.need.n}`, W - hudRX, y); y += 10; }
}

// ---------- the codex ----------
LORE_GROUPS.splice(LORE_GROUPS.indexOf("Beyond"), 0, "The Souls Who Speak");
LORE.push(...[
  ["child", "The Unbaptized Child", "Limbo holds everyone who did nothing wrong and was not told in time. Most of them are very young. This one was given a lantern by somebody who could not stay, and has kept it burning ever since, because a light is an address.", "Speak with the child in Limbo"],
  ["francesca", "Francesca and Paolo", "She was married to one brother and read a book with the other. Her husband came in before they had finished the chapter. They are the only two in the whole storm who were allowed to stay together, and neither of them has decided yet whether that is the mercy or the sentence."],
  ["ciacco", "Ciacco", "A dinner guest by profession. He knew everybody in Florence and everybody’s cook. In the rain he still remembers who sat next to whom, who was not invited, and who would be sorry for it. He foretells the future of the city in the tone of a man reading out a menu."],
  ["misers", "The Two Debtors", "The one kept everything and the other kept nothing, and each is sure that he ended here because of the other. Greed put them at the same stone. Nobody can remember their names, not even they: a man who is only what he has, or only what he spends, does not leave much of a face behind."],
  ["sullen", "The Sullen One", "Not everyone in the Styx is fighting. Below the ones who strike lie those who never said what was wrong. Their anger went inward and downward, and they have followed it. The bubbles are words."],
  ["farinata", "Farinata and Cavalcante", "Farinata degli Uberti stood up, alone, against his own allies when they wanted to raze Florence, and he is still standing. In the next tomb lies Cavalcante, who does not care about cities and only wants to know about his son. The dead can see the future clearly and the present not at all."],
  ["pier", "Pier della Vigna", "Chancellor to an emperor, ruined by envious tongues, and dead by his own hand. Those who threw their bodies away are given wood instead. He can only speak where he is broken. Filippo Argenti’s thorn-wood sword was torn out of him."],
  ["ulysses", "Ulysses", "He came home after twenty years, and it was not enough. He talked his old crew into one more voyage, past the end of the map, and they saw a mountain in the sea before the water closed. He burns among the deceivers because he spoke so well. He is not sorry, and he is not quite wrong either."],
  ["ugolino", "Count Ugolino", "The archbishop of Pisa had him locked in a tower with his sons and his grandsons, and the key thrown into the Arno. Now the two of them share one hole in the ice. What Ugolino did at the end, in the dark, he leaves for the listener to decide."]
].map(([id, t, q, h], i) => ({ id: "s_" + id, g: "The Souls Who Speak", t, p: [q], u: { s: id }, h: h || `Speak with the soul who waits in ${CI[i][0]}` })));
taleLoad();
