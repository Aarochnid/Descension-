// ---------- Lore codex ----------
// Story text from the Descension Lore Bible. Boss entries unlock the first time that guardian is defeated
// (and stay unlocked); the lesser damned unlock on their first kill. Entries are stored per save slot.
var LORE_GROUPS = ["The Story", "Allies and Judges", "Circle I · Limbo", "Circle II · Lust", "Circle III · Gluttony", "Circle IV · Greed", "Circle V · Wrath", "Circle VI · Heresy", "Circle VII · Violence", "Circle VIII · Fraud", "Circle IX · Treachery", "Beyond", "The Lesser Damned"];
var LORE = [
{
"id": "premise",
"g": "The Story",
"t": "The Premise",
"p": [
"Dante Alighieri is a Florentine executioner from a rising young family, a man who settles things with his fists and carries grudges like inheritance. He is dead, and he knows it.",
"His last memory is falling. Instead of an ending he found the lip of the abyss, and he caught the edge with bare hands. He hauled himself over into Limbo, a grey, quiet place where the dead wait without pain and without hope. Then the demons came for him. Dante did what he has always done: he fought. He keeps fighting, and every fight carries him a little further down.",
"He understands where he is almost at once, because Limbo is full of the dead and he sees them for himself. What he refuses to accept is that this is the end. He is a soul who was never judged and never sentenced, and he intends to be sent back."
],
"u": {
"start": 1
},
"h": ""
},
{
"id": "motive",
"g": "The Story",
"t": "Dante's Motive",
"p": [
"Dante knows he is dead from the start. Limbo is full of the dead, and the shades he passes leave no room for doubt. He does not accept it. Virgil tells him that no soul climbs out of Hell, that the only road runs down, and that the one who rules the bottom is the only being who could change his fate. Dante decides to go to Lucifer and order him to send him back to the living world. He has a reason to go back: Beatrice, who is still unwed on earth. Every demon that attacks him afterward is another wall between him and that demand.",
"Dante cannot climb. Every way up is closed to him; the only road that exists runs downward. So he decides to go to the one who owns this place and make him send Dante home. He intends to find Lucifer at the bottom of Hell and order him to return him to the land of the living.",
"Ordering the Prince of Hell around is an act of enormous pride. Dante is walking toward Lucifer's sin with his own fists raised.",
"Why he can go anywhere. Minos never sentenced him, and no layer of Hell was ever assigned to him. He belongs to no circle, so no circle can hold him, but he also belongs to nowhere he could climb back to. That is why he can only go down."
],
"u": {
"start": 1
},
"h": ""
},
{
"id": "motive2",
"g": "The Story",
"t": "Dante's Motive: The Descent",
"p": [
"In the Circle of Wrath he fights an unknown executioner whose face he cannot see. On the tenth trial the bandages come off and he sees Filippo Argenti, the man he killed. The shock is not that the dead are here, since he already knew. It is that his oldest rival has been hunting him through Hell, and that the old rivalry came down with him."
],
"u": {
"b": 9
},
"h": "Defeat Filippo Argenti"
},
{
"id": "virgil_ally",
"g": "Allies and Judges",
"t": "Virgil, the Guide",
"p": [
"An old, wise shade who lives in Limbo among the virtuous dead. He is patient, dry-humored, and very hard to surprise. He knows Dante is dead from the first moment he sees him, and he tells him so plainly, without cruelty.",
"Dante has already worked it out for himself, so Virgil has no secret to keep. What he tests is whether Dante's will is real. In the tenth trial of Limbo he fights Dante with spells and a staff, to see whether a man who means to give orders to Lucifer can back them up. When Dante passes, Virgil becomes his guide. Virgil cannot leave Limbo himself, so what follows Dante into the lower circles is an echo of him, blue where the original was pale: the same voice, the same counsel, a little less of the man.",
"Virgil's own reason for helping is quiet and unspoken. Limbo has no suffering, but it has no wanting either, and Dante is the first soul in an age who wants something badly."
],
"u": {
"b": 1
},
"h": "Defeat Virgil"
},
{
"id": "minos_judge",
"g": "Allies and Judges",
"t": "Minos, the Judge",
"p": [
"The judge of Hell, seated at the entrance to the Circle of Lust. Every soul that passes his bench has its sins read aloud, and Minos coils his tail around it as many times as the number of the circle it deserves. He delivers punishment to the unrepentant and assigns each soul the layer of Hell it has earned.",
"Minos is a huge, faceless statue of cracked marble in a toga, wielding a block hammer. Judging forever turned him to stone, and he has no face because the verdict is never about the person standing in front of him.",
"Minos tries to judge Dante and cannot. Dante knows he is dead and still confesses nothing, repents of nothing, and refuses to be sentenced. He came to give orders, not to receive them. When the judge falls, Dante is left permanently unjudged."
],
"u": {
"b": 3
},
"h": "Defeat Minos"
},
{
"id": "minos_whatif",
"g": "Allies and Judges",
"t": "If Minos Had Judged Dante",
"p": [
"Minos would have sentenced Dante to the Seventh Circle, Violence, in the first ring: the river of boiling blood, where those who killed their neighbors are held.",
"Minos judges a soul by its worst sin, not its most frequent one. Dante's constant brawling would only earn him Wrath, the Fifth Circle. His sanctioned executions would not count against him, since they were the city's sentences. But killing Argenti was neither a sentence nor a commission. It was one headsman killing another over a grudge, and Dante walked away from the body. That outranks wrath, so Minos would coil his tail seven times.",
"Argenti returns in the Circle of Violence wielding a thorn-wood sword, so Dante ends up fighting in the very circle where he belongs. Minos never speaks the sentence, because Dante never accepts it.",
"Dante's pride in thinking he can order Lucifer around could have made Minos coil his tail further still, all the way to the ninth circle."
],
"u": {
"b": 3
},
"h": "Defeat Minos"
},
{
"id": "rivalry",
"g": "The Story",
"t": "The Rivalry: Dante and Filippo Argenti",
"p": [
"In Florence, the Alighieri and the Adimari are both houses of executioners, the families the city hires to carry out its sentences. The Adimari sit at the top of that trade: the most feared and best-paid headsmen in the city, a name that opens doors and quiets rooms. The Alighieri are the underdogs, a younger family that spent generations taking the work nobody else wanted for very little pay.",
"The rivalry began when the Alighieri started to rise. Steadier hands, cleaner work, and a growing reputation won them commissions the Adimari had always assumed were theirs. There was no old feud to blame. The Adimari simply noticed, for the first time, that they could be replaced, and Dante was the face of the family that was doing it.",
"Filippo was known as Argenti, \"the Silver,\" because the Adimari were rich enough that he shod his horse in silver and vain enough to let the whole city see it. He was heir to the top of the trade and expected to stay there. Dante had nothing to match that except stubbornness and a family on the way up. Their encounters followed a pattern: a street, a bridge, or a tavern doorway, an insult, and then a fight that neither man would end first. Dante won again and again, never by much and never cleanly, and every defeat sank deeper into Argenti. Losing to the son of the upstart house was the one thing he could not forgive.",
"The rivalry had a second front: Beatrice, the daughter of a noble family, who lives on earth and whose hand no one has yet taken. A match with her house would lift a family of executioners above the trade, and both men wanted it, for love and for rank. Argenti, with his silver and his name, assumed she would be his. Dante, with nothing but his rise, kept turning up. Neither won her before they died, and neither can now. That is part of why Dante wants to go back, and part of why Argenti cannot forgive him.",
"During one of these fights Argenti did not get up. It was no sentence and no commission, just one headsman killing another over a grudge, and Dante walked away from the body and told himself it was the same as every other night. Argenti's death did not end his hatred. In the Circle of Wrath, where souls claw each other in the mud of the Styx, it hardened into everything that remained of him."
],
"u": {
"b": 9
},
"h": "Defeat Filippo Argenti"
},
{
"id": "b0",
"g": "Circle I · Limbo",
"t": "Homer",
"p": [
"The blind poet, first of the great shades in Limbo's castle. He hears every soul by its footsteps, and Dante's are the loudest, because he walks like a man who still expects to leave. Homer sings of war for the unbaptized and wrapped in his verse are the Rime Shades, the souls who listen to him in the cold. He tests Dante because Dante, unlike every other arrival, has no song of his own and carries only his temper. His lightning is the old gods' fury, preserved in verse after the gods themselves were gone."
],
"u": {
"b": 0
},
"h": "Defeat Homer"
},
{
"id": "cae",
"g": "Circle I · Limbo",
"t": "Julius Caesar",
"p": [
"Conqueror, dictator, and the lover of a queen. Rome called him a god, and then answered him with knives on the Ides of March. In Limbo he is only a soldier who will not sit down. He wanders the grey halls with his spear, searching for Cleopatra, and he never learns that the way to her is down."
],
"u": {
"cae": 1
},
"h": "A secret of Limbo"
},
{
"id": "b2",
"g": "Circle II · Lust",
"t": "Cleopatra",
"p": [
"The queen who ruled men with desire and an iron will beneath it. Her whip was her scepter, and Rome's generals knelt to it. In Hell she is a gatekeeper to Minos, drawing the weak toward the bench with her dance. Hers is the sin of using love as a weapon. She does not truly want Dante; she wants to be wanted, and she has never been able to tell the two apart.",
"Down in Lust, she still waits for her king."
],
"u": {
"b": 2
},
"h": "Defeat Cleopatra"
},
{
"id": "b4",
"g": "Circle III · Gluttony",
"t": "Cerberus, First Form",
"p": [
"The three-headed hound of the mire, once a feast-hall mastiff that ate whatever fell from the tables of the greedy. Three heads, three appetites: bread, drink, and flesh. Each head believes it is the starving one."
],
"u": {
"b": 4
},
"h": "Defeat Cerberus, First Form"
},
{
"id": "b5",
"g": "Circle III · Gluttony",
"t": "Cerberus, Second Form",
"p": [
"Cut down once, the hound drops into the filth beneath the circle and returns bloated and changed. The floor of this arena is the remains of an endless banquet, and Cerberus feeds on it to heal. Gluttony has no bottom, so he can always eat more. Dante can only win by interrupting the meal."
],
"u": {
"b": 5
},
"h": "Defeat Cerberus, Second Form"
},
{
"id": "b6",
"g": "Circle IV · Greed",
"t": "Plutus",
"p": [
"The wolf-voiced steward of Greed's ledger who screams a language no one understands: Pape Satàn, pape Satàn aleppe! He counts the coins that the hoarders and wasters roll in circles, and he summons demons to collect what he is owed. He is also Midas's jailer: Midas is Plutus's oldest, most valuable debtor."
],
"u": {
"b": 6
},
"h": "Defeat Plutus"
},
{
"id": "b7",
"g": "Circle IV · Greed",
"t": "Midas",
"p": [
"Once a king, cursed because of his greed, who died on his own curse. He asked that everything he touched turn to gold and got what he asked. His food became metal, his water became metal, and he starved on a throne of gold. The curse did not end with his death. It followed him into Hell and kept growing. In his second form he has six arms, each one another hand that cannot stop grasping. Gold chains bind him to Plutus's ledger. To Midas, Dante is only more metal that has not been counted yet."
],
"u": {
"b": 7
},
"h": "Defeat Midas"
},
{
"id": "b8",
"g": "Circle V · Wrath",
"t": "The Unknown Inhabitant",
"p": [
"A hooded executioner wrapped in bandages, swinging a greatsword wrapped in the same cloth. He wears the hood and carries the blade of the Adimari trade, the only things the mud left him. He has no name because the mud of the Styx took it. The wrathful lose their names the way a river loses its banks."
],
"u": {
"b": 8
},
"h": "Defeat The Unknown Inhabitant"
},
{
"id": "b9",
"g": "Circle V · Wrath",
"t": "Filippo Argenti",
"p": [
"The bandages come off, the hood falls, and Dante sees the face of the man he killed. Dante already knew the dead were here; what he did not expect is that his oldest rival has been chasing him through Hell. Argenti's voice is the same as it was in life, taunting and entitled and furious. His crimson cloak and dark helm are the last remnants of the vain young man who shod his horse in silver. Every time Dante beat him in life, Argenti swore he would win the next time, and Beatrice, the one prize he never took, is the thing he still cannot forgive. Death gave him no next time, only a longer grudge."
],
"u": {
"b": 9
},
"h": "Defeat Filippo Argenti"
},
{
"id": "b10",
"g": "Circle VI · Heresy",
"t": "Megaera",
"p": [
"The first of the Furies, guarding the burning tombs of the heretics. She is the Fury of grudge and envy, and she recognizes something in Dante that she has seen before: a man who carries old hatred like a banner. She calls the fire from the tombs and flies on it. She threatens to summon Medusa if Dante will not turn back."
],
"u": {
"b": 10
},
"h": "Defeat Megaera"
},
{
"id": "b11",
"g": "Circle VI · Heresy",
"t": "Tisiphone and Alecto",
"p": [
"Megaera's sisters, who answer her cry. Tisiphone is the avenger of the murdered; Alecto never rests. The two fight as a pair, with two voices and two blades, so Dante has nowhere to stand that is not in someone's reach. When they fall, they dissolve into smoke, since the Furies are never destroyed, only scattered."
],
"u": {
"b": 11
},
"h": "Defeat Tisiphone and Alecto"
},
{
"id": "b12",
"g": "Circle VII · Violence",
"t": "The Minotaur",
"p": [
"The shame of Crete, born of the royal house of the very Minos who now judges the dead. His father's house built the labyrinth to hide him, and Hell is only a larger one. He knows only blood and horn, and he charges because he has never been taught anything else. The labyrinth has finally claimed its own."
],
"u": {
"b": 12
},
"h": "Defeat The Minotaur"
},
{
"id": "b13",
"g": "Circle VII · Violence",
"t": "Nessus",
"p": [
"The archer-ferryman who guards the river of blood and shoots any soul that tries to rise out of it more than its sin allows. He is stern and not cruel; he treats the rules of the river as law. He is dying when Argenti arrives. Argenti has followed Dante down, drawn by hatred, and steps into the fight at the Centaur's half-health mark, with his hood gone and a sword grown from the thorn wood. This is the form of him that has nothing left but pursuit."
],
"u": {
"b": 13
},
"h": "Defeat Nessus"
},
{
"id": "b14",
"g": "Circle VIII · Fraud",
"t": "Geryon",
"p": [
"The beast with the honest face of a kind old man, the body of a serpent, and a scorpion's tail. He offers Dante a ride down the great cliff to the ditches below. Everything about him invites trust, which is exactly the problem. Geryon is the lie that looks like help, and he is never more dangerous than when he is being friendly."
],
"u": {
"b": 14
},
"h": "Defeat Geryon"
},
{
"id": "b15",
"g": "Circle VIII · Fraud",
"t": "Malacoda",
"p": [
"The leader of the Malebranche, \"Evil-Tail,\" a smiling bureaucrat-fiend who runs the boiling pitch where swindlers are held under. He tells Dante which bridge is safe and which road is open, and every word is wrong. He commands a squad of demons and expects them to do the work of dragging Dante under. The ditches are named by number, and the tenth is the last of them; when it collapses, so does his authority."
],
"u": {
"b": 15
},
"h": "Defeat Malacoda"
},
{
"id": "b16",
"g": "Circle IX · Treachery",
"t": "Antaeus",
"p": [
"The giant, the last guardian before the ice, chained at the lip of the well. He is the son of the Earth and has never been beaten while standing on it. In myth he lowers visitors into Cocytus. He lowers only those who ask, and Dante refuses to ask for anything. He has asked nobody for anything in his life. So Antaeus shakes the frozen plain, and the only way to go lower is through him."
],
"u": {
"b": 16
},
"h": "Defeat Antaeus"
},
{
"id": "b17",
"g": "Circle IX · Treachery",
"t": "Lucifer",
"p": [
"Once the most beautiful of the angels. He became a devil because of his pride and was cast into the Lake of Fire, the dark beyond the circles. He did not stay there. He flew up through Hell until the ice of Cocytus caught him in the last circle and held him to the chest. He has since torn himself free, but he still cannot leave the Circle of Treachery, and he remains its prisoner. He has three faces, six wings, and the only thing left to him is the certainty that he was right.",
"Dante arrives and tells him to send him home. Lucifer's answer is that he has never in all of eternity asked for anything and he will not begin by obeying one of the dead. The fight is two prideful beings who will not give way. When Lucifer's body transforms at half health, the ice itself becomes his weapon."
],
"u": {
"b": 17
},
"h": "Defeat Lucifer"
},
{
"id": "ending",
"g": "Beyond",
"t": "The End of the Road",
"p": [
"Lucifer cannot send Dante back. No one in Hell can. But when Lucifer falls, Dante sees what the ice has hidden: the center of Hell is the turning point of the world. Past Lucifer's body, going further down becomes going up. The descent was the only way out all along.",
"Dante could never climb back. The only way home is to keep going down until down runs out."
],
"u": {
"b": 17
},
"h": "Defeat Lucifer"
},
{
"id": "lake",
"g": "Beyond",
"t": "The Lake of Fire",
"p": [
"The nine circles are Hell's order: every sin has a layer, every soul has a sentence, and every punishment has a judge. Beneath the last of them lies the one place that has none of that. The Lake of Fire is not a circle. It has no trials, no guardians, and no one is sentenced to it.",
"Its darkness is absolute. The fire burns, but it does not glow. There is no light, no heat shimmer, and no reddened sky, only the knowledge of burning. Anything that falls in cannot see the flames that consume it.",
"Lucifer began here. He was cast into the Lake of Fire, flew up out of it, and was caught in the ice of the last circle, where he is still held. When Dante finally defeats him, he falls back the way he came, down through the last circle and into the dark where he started. The fall is long and silent. Lucifer was once the bearer of light, the most radiant of the angels, and he returns to the one fire that gives none. His pride gets the last word it never wanted: even in the place made for him, he is not seen.",
"It is only where the fallen go when there is nothing left to punish."
],
"u": {
"b": 17
},
"h": "Defeat Lucifer"
},
{
"id": "b3",
"g": "Circle II · Lust",
"t": "Minos, the Stone Judge",
"p": [
"His hammer is the sentence, and his GUILTY ruling is the one thing he can still do to a soul that rejects his authority."
],
"u": {
"b": 3
},
"h": "Defeat Minos"
},
{
"id": "b1",
"g": "Circle I · Limbo",
"t": "Virgil, the Test",
"p": [
"He fights Dante as a test, not an enemy. Once he has seen what he needed to see, he leads."
],
"u": {
"b": 1
},
"h": "Defeat Virgil"
},
{
"id": "l_succubus",
"g": "The Lesser Damned",
"t": "Succubus",
"p": [
"They were made from wanting, not born. A Succubus wears whatever a man is slowest to push away, and holds him without striking, because being held is the harm. Cleopatra taught them the dance. They follow desire downward, which is why they turn up again among the liars and the traitors."
],
"u": {
"t": "succubus"
},
"h": "Defeat a Succubus"
},
{
"id": "l_hound",
"g": "The Lesser Damned",
"t": "Hell Hound",
"p": [
"The runts of the feast-hall kennels where Cerberus was raised. They never got the scraps he did. Their bite festers because nothing they have eaten was ever fresh."
],
"u": {
"t": "hound"
},
"h": "Defeat a Hell Hound"
},
{
"id": "l_fatdemon",
"g": "The Lesser Damned",
"t": "Fat Demon",
"p": [
"Stewards of the endless banquet who started tasting the dishes and never stopped. When the food ran out they turned to the guests. It does not chew; it has not had the patience for centuries."
],
"u": {
"t": "fatdemon"
},
"h": "Defeat a Fat Demon"
},
{
"id": "l_golden",
"g": "The Lesser Damned",
"t": "Golden Soldier",
"p": [
"Mercenaries who sold the same oath twice. Plutus bought their debts and gilded them into his guard. Midas's gold creeps through the joints of their armor, and each believes one more collection will buy him out. The ledger says otherwise."
],
"u": {
"t": "golden"
},
"h": "Defeat a Golden Soldier"
},
{
"id": "l_wrath",
"g": "The Lesser Damned",
"t": "Wrath",
"p": [
"Souls the Styx has finished with. The mud took their names first, then their faces, and left only the swing of an arm. Some still carry clubs; others tear up their own burning anger and throw it."
],
"u": {
"t": "wrath"
},
"h": "Defeat a Wrath"
},
{
"id": "l_gorgon",
"g": "The Lesser Damned",
"t": "Gorgon",
"p": [
"Lesser sisters of Medusa who nest among the burning tombs. Megaera threatens to call their queen; these come uncalled. They coil around a man the way a false belief does, slowly, and the poison keeps working after he pulls free."
],
"u": {
"t": "gorgon"
},
"h": "Defeat a Gorgon"
},
{
"id": "l_centaur",
"g": "The Lesser Damned",
"t": "Centaur",
"p": [
"The herd that patrols the river of blood under Nessus. They shoot any soul that rises higher than its sentence allows. Dante has no sentence, so no depth is permitted to him, and every arrow is lawful."
],
"u": {
"t": "centaur"
},
"h": "Defeat a Centaur"
},
{
"id": "l_minotaur",
"g": "The Lesser Damned",
"t": "Minotaur",
"p": [
"Men who settled every quarrel by charging, until Hell gave them the shape to match. They are not the Minotaur of Crete, only his kind: horns first, no memory of why."
],
"u": {
"t": "minotaur"
},
"h": "Defeat a Minotaur"
},
{
"id": "l_illusionist",
"g": "The Lesser Damned",
"t": "Illusionist",
"p": [
"False seers and conjurers who sold people things that were never there. Now they cannot keep hold of their own bodies, slipping into a drifting blue light and leaving before anyone can collect what they owe."
],
"u": {
"t": "illusionist"
},
"h": "Defeat a Illusionist"
},
{
"id": "l_fallen",
"g": "The Lesser Damned",
"t": "Fallen Angel",
"p": [
"Those who rose with Lucifer and fell with him. He still believes he was right; most of them no longer do. They guard him anyway, because to abandon him would be to betray twice."
],
"u": {
"t": "fallen"
},
"h": "Defeat a Fallen Angel"
},
{
"id": "l_lesser",
"g": "The Lesser Damned",
"t": "Lesser Malacoda",
"p": [
"Junior clerks of the Malebranche who copied their captain's smile, tail and habits. When Malacoda's authority collapsed, they fled down to the ice to find a new master. Each claims to be the real one. All of them are lying."
],
"u": {
"t": "lesser"
},
"h": "Defeat a Lesser Malacoda"
}
];
var loreCache = null;
function loreSeen() {
  if (loreCache) return loreCache;
  let o = {}; try { o = JSON.parse(sGet(slotKey("inf_lore"), "{}")) || {}; } catch (e) {}
  return loreCache = o;
}
function loreReload() { loreCache = null; }
function loreHas(e) { return !!(e.u.start || loreSeen()[e.id]); }
function loreUnlock(pred) {
  const seen = loreSeen(), fresh = [];
  for (const e of LORE) if (!e.u.start && !seen[e.id] && pred(e.u)) { seen[e.id] = 1; fresh.push(e); }
  if (fresh.length) {
    try { sSet(slotKey("inf_lore"), JSON.stringify(seen)); } catch (x) {}
    try { say("Lore unlocked: " + fresh[0].t + (fresh.length > 1 ? " (+" + (fresh.length - 1) + ")" : "")); } catch (x) {}
  }
  return fresh.length;
}
function loreOnKill(e) {
  if (e.echo) return;
  if (e.boss && e.bi != null) loreUnlock(u => u.b === e.bi);
  else if (e.t) loreUnlock(u => u.t === e.t);
}
function loreHTML() {
  const seen = loreSeen(), n = LORE.filter(loreHas).length;
  let h = `<h3>The Descent</h3>` + PRO.map(t => `<p>${t}</p>`).join("") + `<h3>Codex <small>(${n} / ${LORE.length} unlocked)</small></h3><p class="muted" style="margin:0 0 6px">Guardian lore unlocks when they are defeated.</p>`;
  for (const g of LORE_GROUPS) {
    const es = LORE.filter(e => e.g === g); if (!es.length) continue;
    h += `<h4 class="lg">${g}</h4>`;
    for (const e of es) {
      if (loreHas(e)) h += `<details class="le"><summary>${e.t}</summary>${e.p.map(t => `<p>${t}</p>`).join("")}</details>`;
      else h += `<div class="le lock">??? <small>· ${e.h}</small></div>`;
    }
  }
  return h;
}
