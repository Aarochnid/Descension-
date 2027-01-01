// Core game constants, roster data, weapons, passives, boons, meta-upgrades, and lore
const W = 480, H = 270, G = 220;
let rng = Math.random;                       // the Daily Descent lends it a seed while it lays out a trial (src/daily.js)
const R = () => rng();
function seeded(seed, fn) { const was = rng; rng = wRng(seed); try { return fn(); } finally { rng = was; } }
const STEP_MS = 1000 / 60;

const CI = [
  ["Limbo", "#1c2230", "#8a93a8", "mist"],
  ["Lust", "#2e0f1e", "#d4488a", "wind"],
  ["Gluttony", "#25220c", "#a6b03a", "bile"],
  ["Greed", "#2a1d08", "#e0b030", "goldtrap"],
  ["Wrath", "#2e0808", "#e8452a", "vents"],
  ["Heresy", "#20102e", "#9a5ae0", "braziers"],
  ["Violence", "#300606", "#ff3a1a", "geyser"],
  ["Fraud", "#082422", "#3ad0c0", "poison"],
  ["Treachery", "#08162a", "#9ad8ff", "ice"]
];

const BS = [
  ["Homer", "Virgil"],
  ["Cleopatra", "Minos"],
  ["Cerberus · Phase I", "Cerberus · Phase II"],
  ["Plutus", "Midas"],
  ["Unknown Inhabitant · Phase I", "Filippo Argenti · Phase II"],
  ["Megaera", "Tisiphone & Alecto"],
  ["The Minotaur", "Nessus"],
  ["Geryon", "Malacoda"],
  ["Antaeus", "Lucifer"]
];

const RM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];

const WT = {
  claw:       { k: "claw",       n: "Imp Claw",           d: 7,  r: 32, cd: 12, u: 26, kb: 2.5, c: "#a83a48" },
  cleaver:    { k: "cleaver",    n: "Brute Cleaver",      d: 17, r: 40, cd: 30, u: 14, kb: 7.5, c: "#aaa0a3" },
  scythe:     { k: "scythe",     n: "Wraith Scythe",      d: 12, r: 52, cd: 22, u: 18, kb: 4.5, c: "#b9a9bd" },
  spear:      { k: "spear",      n: "Stygian Pike",       d: 13, r: 60, cd: 20, u: 18, kb: 5.5, c: "#7ea8b8" },
  whip:       { k: "whip",       n: "Phlegethon Lash",    d: 10, r: 56, cd: 17, u: 20, kb: 3.5, c: "#d45d79" },
  greatsword: { k: "greatsword", n: "Hellfire Zweihander",d: 21, r: 48, cd: 34, u: 12, kb: 9.0, c: "#d97a42" }
};

const FIST = { k: "fist", n: "Fists", d: 5, r: 22, cd: 9, u: 1 / 0, kb: 2.2, c: "#d8c9a3" };

// Dante's permanent sword: never dropped, never breaks. relic.js recomputes these fields from its upgrade level and the active Boss Relic.
const SWD = { k: "sword", n: "Dante's Sword", d: 13, r: 44, cd: 22, kb: 4.5, c: "#a99eaa", u: 1 / 0, mu: 1 / 0, ps: [], lc: 0, rk: "sword", hr: 0.8, lsc: 0.25, lsh: 0.04, as: 0, rel: null };

const PS = {
  leech:  "Vampiric",
  crit:   "Cruel",
  burn:   "Cinder",
  stun:   "Crushing",
  reap:   "Reaping",
  sturdy: "Unbreaking",
  frost:  "Rime",
  swift:  "Quicksilver",
  pierce: "Sunder",
  echo:   "Echoing"
};

const PD = {
  leech:  "raises life-steal chance (+35–50%)",
  crit:   "22% chance of double damage",
  burn:   "sets enemies aflame over time",
  stun:   "stuns non-boss foes & builds extra poise damage",
  reap:   "kills restore 10% health",
  sturdy: "50% chance a hit costs no durability",
  frost:  "chills & slows foes by 40% for 2s",
  swift:  "22% faster attack recovery",
  pierce: "breaks brute poise & deals +25% to bosses",
  echo:   "30% chance to strike twice with a phantom slash"
};

const ET = {
  imp:    { hp: 18, sp: 1.45, w: 14, h: 32, dm: 7,  r: 18, wp: "claw",       poise: 8,  c: "#a22" },
  brute:  { hp: 55, sp: 0.68, w: 26, h: 48, dm: 15, r: 28, wp: "cleaver",    poise: 28, c: "#5e2a1c" },
  wraith: { hp: 30, sp: 1.08, w: 16, h: 46, dm: 10, r: 36, wp: "scythe",     poise: 12, c: "#4a5068" }
};

const EVT = {
  imp:    ["Feral Imp", "Armored Skitterer", "Pouncing Imp", "Ember Spitter"],
  brute:  ["Hulking Brute", "Ironclad Brute", "Berserker", "Mace Warden"],
  wraith: ["Reaping Wraith", "Rime Shade", "Phase Stalker", "Cursed Cantor"]
};

// Boss roster ordered like BS: [mid, final] per circle.
// p: 1=oar, 2=fork, 3=sack, 4=lyre/scroll, 5=laurel/tome
const BD = [
  { c: "#3b3448", a: "#d5b66a", k: "h", h: 1, r: 1, hr: 4, p: 4, blind: 1, s: 1.35, pk: "verse",  rk: "lyre",     ab: ["gale", "bolt", "sweep"] },
  { c: "#41505e", a: "#d8d0a8", k: "h", h: 1, r: 1, hr: 4, p: 5, s: 1.45,           pk: "verse",  rk: "laurel",   ab: ["gale", "bolt", "blink"] },
  { c: "#59253b", a: "#e8c87a", k: "h", h: 1, r: 1, hr: 3, w: 1, s: 1.5,            pk: "venom",  rk: "asp",      ab: ["gale", "breath", "bolt"] },
  { c: "#6f5967", a: "#cdb8ee", k: "h", h: 1, s: 1.75,                              pk: "blood",  rk: "coil",     ab: ["hammer", "grapple", "quake", "punch", "judge"] },
  { c: "#55421f", a: "#a6b03a", k: "b", h: 3, t: 1, s: 1.55,                       pk: "venom",  rk: "maw",      ab: ["charge", "breath", "slam"] },
  { c: "#32131a", a: "#ff5638", k: "b", h: 3, t: 2, s: 1.8,                        pk: "venom",  rk: "maw",      ab: ["breath", "leap", "gnaw", "sting"] },
  { c: "#5a4a20", a: "#e0b030", k: "h", h: 1, r: 1, hr: 3, p: 3, s: 1.45,           pk: "coin",   rk: "scepter",  ab: ["goldrain", "descent", "kick", "shockwave"] },
  { c: "#66501d", a: "#ffe07a", k: "h", h: 1, r: 1, hr: 3, s: 1.5,                 pk: "coin",   rk: "scepter",  ab: ["goldthrow", "punch4", "slam", "goldvolley", "punch6", "grab"] },
  { c: "#4a362f", a: "#c9a48c", k: "h", h: 1, s: 0.95,                          pk: "blood",  rk: "bident",   ab: ["chop", "slash", "lunge", "quake", "wave"] },
  { c: "#7a1124", a: "#ff4d66", k: "h", h: 1, s: 0.95,                          pk: "blood",  rk: "bident",   ab: ["guard", "chop", "slash", "wave", "charge", "blink", "leapslam", "crescent", "thornsweep", "spin", "thornburst", "pull"] },
  { c: "#49234d", a: "#d785aa", k: "h", h: 1, w: 1, r: 1, hr: 3, s: 1.5,            pk: "venom",  rk: "wings",    ab: ["bolt", "dive", "gale"] },
  { c: "#43213e", a: "#e8a4cb", k: "h", h: 1, w: 1, r: 1, hr: 3, s: 1.55,           pk: "venom",  rk: "wings",    ab: ["dive", "bolt", "blink"] },
  { c: "#582d20", a: "#d8c9a3", k: "b", h: 1, hr: 2, s: 1.7,                       pk: "blood",  rk: "coil",     ab: ["charge", "leap", "slam"] },
  { c: "#4a3a2a", a: "#c9a227", k: "b", u: 1, h: 1, s: 1.65,                       pk: "arrow",  rk: "bow",      ab: ["arrows", "charge", "leap"] },
  { c: "#28524a", a: "#55ccb5", k: "b", h: 1, w: 1, t: 2, s: 1.75,                 pk: "venom",  rk: "whip",     ab: ["gtail", "gclaw", "gslam", "ggust"] },
  { c: "#711b1c", a: "#ff9a3a", k: "h", h: 1, w: 1, t: 1, hr: 1, p: 2, s: 1.15,    pk: "flame",  rk: "trident",  ab: ["mhslam", "mhstab", "mparry"] },
  { c: "#594a40", a: "#c8b18b", k: "b", h: 1, hr: 2, t: 1, s: 1.8,                 pk: "ice",    rk: "iceblade", ab: ["abreaker", "agrip", "afrozen", "aboulder"] },
  { c: "#182746", a: "#b7d9ff", k: "h", h: 3, w: 1, t: 1, r: 1, hr: 1, s: 1.85,    pk: "ice",    rk: "iceblade", ab: ["lbeams", "lsword", "ldescent", "lrain", "lblind", "lfire", "lcombo", "lwave", "limpact", "lclone"] }
];

const BQ = [
  ["\"Speak, traveler, in the twilight of the unbaptized.\"", "\"Your verse rings sharper than bronze.\""],
  ["\"Show me your resolve before I lead you downward.\"", "\"You are ready. I will meet you in the circles below.\""],
  ["\"Winds of passion swallow crown and kingdom alike.\"", "\"Even empires turn to dust on the gale.\""],
  ["\"Every soul is weighed on my bench. Yours is no different.\"", "\"The judge himself falls to the judgment.\""],
  ["\"Three throats, one hunger—none pass unbitten!\"", "\"Down, beast—wait until the deeper mire.\""],
  ["\"My jaws drink the living mire itself!\"", "\"Starved at last... the filth claims its hound.\""],
  ["\"Pape Satàn, pape Satàn aleppe!\"", "\"Your gold crumbles before steel.\""],
  ["\"All that I touch turns cold, heavy, and mine!\"", "\"Gold cannot buy another breath.\""],
  ["\"You...\"", "\"NOOOOO!\""],
  ["\"Now you know.\"", "\"THIS ISN'T OVER, DANTE! WATCH YOUR BACK!\"", "\"Not even the marsh could hold you...\""],   // the third: what he says when he falls in Violence
  ["\"From the burning tombs, vengeance takes wing!\"", "\"One Fury falls, yet two remain.\""],
  ["\"Two blades, two voices—nowhere to hide!\"", "\"The Furies scatter into smoke.\""],
  ["\"Beasts of Crete know only blood and horn!\"", "\"The labyrinth claims its own.\""],
  ["\"Hold, pilgrim—none cross Phlegethon unscathed.\"", "\"Argenti?! No—my own blood—\""],
  ["\"Climb upon my back if you dare trust Fraud.\"", "\"Even deception has a breaking point.\""],
  ["\"Malebranche! Boil the trespasser in pitch!\"", "\"Tenth ditch... collapsed...\""],
  ["\"Lower me not, mortal—I shake the frozen plain!\"", "\"Even giants topple into Cocytus.\""],
  ["\"You dare walk onto my ice and give me orders?\"", "\"I never asked... and now I fall unseen.\""]
];

const AD = {
  guard: "dodges & parries your attacks",
  slam: "ground shockwaves",
  charge: "bull rush",
  summon: "calls circle demons",
  bolt: "aimed projectile",
  fire3: "triple fireball",
  arrows: "arrow volley",
  rain: "falling barrage",
  goldrain: "rain of gold coins (dodge only)",
  descent: "flying body crash (dodge only)",
  kick: "brutal kick (parry or dodge; a hit stuns)",
  shockwave: "push-back slam; at low health it raises Brutes that heal him",
  sting: "arcing venom pool",
  breath: "flame/frost breath",
  pillars: "eruption pillars beneath you",
  gale: "pulls you in",
  blink: "teleports behind you",
  leap: "leaping slam",
  dive: "flying dive",
  sweep: "wide sweep",
  whip: "long tail lash",
  fork: "long fork thrust",
  gnaw: "vampiric bite",
  goldtouch: "slowing golden bolts",
  goldthrow: "hurls floor turned to gold (parry it)",
  mhslam: "rush, hook, lift and slam (parry the hook or dodge)",
  mhstab: "hook pull, then a bleeding tail stab (parry or roll)",
  mparry: "flashing guard: attack into it and you are coiled, thrown and shot with burning fireballs",
  gtail: "poisoned scorpion sting (parry or dodge; poison 6.7s)",
  gclaw: "triple claw (parry or dodge)",
  gslam: "tail slam shockwave (jump only)",
  ggust: "wing gust at low health: pushes you away",
  punch4: "four-punch flurry (parry the first)",
  punch6: "six-arm flurry (parry the first two)",
  goldvolley: "volleys of golden chunks (parry them)",
  grab: "crushing grab (mash attack to escape)",
  frostnova: "radial frost burst",
  coinrain: "barrage of cursed coins",
  bloodwave: "surging crimson wave",
  chop: "overhead cleave",
  lunge: "gap-closing thrust",
  quake: "slam that sends waves both ways",
  wave: "blood-crescent slash",
  crescent: "fan of crimson crescents",
  leapslam: "leaping slam",
  thornsweep: "long thorn sweep with ground spikes",
  spin: "whirling thorn spin",
  thornburst: "thorns erupt beneath you",
  pull: "thorn chains drag you in",
  hammer: "parryable hammer slam",
  grapple: "dodge-only grab, then slam and parryable smash",
  quake: "10 falling stones that stun",
  punch: "knockback punch",
  judge: "GUILTY: no damage or parrying for 10s",
  abreaker: "Groundbreaker: fist slam, one ground shockwave (jump only), 8 s of falling ice",
  agrip: "Crushing Grip: dodge-only grab; mash attack to escape, the crush grows",
  afrozen: "Frozen Earth: marked ice spikes erupt where you stand (dodge only)",
  aboulder: "Glacial Boulder: a thrown ice boulder (parry it and it shatters)",
  lbeams: "Triple Light Beams: three horizontal beams of light just above the floor, jump over them",
  lsword: "Flaming Sword Slash: a dash and a slash, high damage and burning for 4 s (parry or dodge)",
  ldescent: "Divine Descent: he flies above you and fires a light beam straight down (dodge)",
  lrain: "Sword Rain: swords cover the arena; only the gap in the formation is safe",
  lblind: "Blinding Light: a flash that stuns, then a follow-up attack (roll or parry it)",
  lfire: "Blue Fireballs: scattering fireballs that burn for 5 s and chill",
  lcombo: "Fourfold Sword Combo: a lunge and four blue slashes, each burning and chilling (parry or dodge)",
  lwave: "Blue Slash Wave: a powerful slash that sends a wave of blue fire (parry or dodge)",
  limpact: "Fallen Impact: a slam from above (parry it); the shockwave stuns (jump only)",
  lclone: "Cloning: two clones swap places with him; hit the real one, the clones explode when struck"
};

const BIO = [
  "Blind poet of Limbo who tests Dante with verses that become a storm.",
  "Dante’s guide, forced to test his student before joining the descent.",
  "Queen of Egypt who fights with wind, venom and fire.",
  "A towering, faceless statue of cracked marble. He swings a block hammer, grinds Dante into the floor, brings the ceiling down, and pronounces a GUILTY that strips away his strength.",
  "A lean black hound in an iron chain collar. Its bite poisons; it leaps to crush, spits acid from all three throats, and howls up the imps of the mire.",
  "Cerberus, rotted open: mouths along its flank and three tendril-tails with jaws. It drags, vomits acid, swallows Dante whole, and devours the living ground to heal.",
  "The hoarder’s king: a bloated, bat-winged demon on a throne of gold. He rains coins, crashes down from the air, kicks the careless, and when near death slams the floor to raise Brutes that heal him.",
  "A tall, gold-chained king who hurls turned earth and punishes with fists. Below half health he sheds his flesh and unfurls six arms, with a crushing grab.",
  "A hooded executioner of Wrath who swings a bandage-wrapped greatsword in slow, heavy combos.",
  "Phase II: Filippo Argenti, faster and crimson-cloaked. Phase III: he returns in Violence, hair loose, sword grown into a blade of thorns.",
  "First of the Furies, striking from the air.",
  "Tisiphone and Alecto attack together; slaying one enrages the survivor.",
  "A gaunt, towering bull-man with a skull-studded morningstar. He gores, smashes spikes out of the floor and leaps to throw Dante into the air; wounded, he only grows faster.",
  "Nessus, a skeletal centaur with a thorn bow: arrow volleys, a sky full of falling arrows, a kick from behind and a stunning bow slam. Argenti drops from above and cuts him in two.",
  "Winged, bearded monster of fraud with a scorpion’s body. He hovers out of reach, stings with a poisoned tail, lands to claw three times, slams the floor with a shockwave only a jump clears, and at low health beats Dante back with his wings. Only a parry brings him down.",
  "A quick, restless devil with a bone hook and a barbed tail. He hooks and slams, hooks and stabs, and turns aside a careless swing with a guard that ends in a fireball barrage. At 15% health he calls two weaker kin down from above.",
  "A colossal frost giant of cracked blue ice, slow and almost unbreakable: tougher than any guardian and more patient than all of them. He slams the ice for a shockwave and a storm of falling shards, crushes whoever he catches, stamps spikes out of the ground and hurls boulders of ice.",
  "Lucifer rises from his throne as the radiant angel he once was: he flies, calls down beams, swords and blinding light. At half health blue flame consumes him and the True Fallen emerges, far faster, teleporting through the hall. One health bar, two layers."
];

const EN = [
  ["Imp", "Fast and frail; spawns in 4 distinct variants from pouncers to ember spitters. Drops Imp’s Blood and the Imp’s Heart."],
  ["Brute", "Heavy armored hulks with high poise that take heavy strikes to stagger. Drops the Brute’s Spine."],
  ["Wraith", "Floating shades including Rime casters, Phase stalkers, and Aura cantors. Drops the Wraith’s Eye."],
  ["Succubus", "Circles II, VIII, IX. Fast clawed seducer in four colours. Seduction: she leaps onto you and dances, pinning you until you mash attack while her allies strike freely.", "succubus"],
  ["Hell Hound", "Circle III. A burning mastiff that pounces; every bite poisons for 4 seconds.", "hound"],
  ["Fat Demon", "Circle III. Slow, enormous glutton. Swallow: it gulps you down and spits you out, coating you in acid for 5 seconds.", "fatdemon"],
  ["Golden Soldier", "Circle IV. Midas’s gilded army: spearmen with long reach, shielded swordsmen, and archers who keep their distance.", "golden"],
  ["Wrath", "Circle V. Hunched, hulking brawlers (and fire-throwers) that hit very hard.", "wrath"],
  ["Gorgon", "Circle VI. Serpent-bodied hag: venom spit, a poisonous lash, and Constriction, which holds you until you mash free.", "gorgon"],
  ["Centaur", "Circle VII. Archers, often on high ledges. Get close and they kick you away; the kick can be parried.", "centaur"],
  ["Minotaur", "Circle VII. Unarmed bull-headed giant that charges. A charge into a wall leaves it dazed.", "minotaur"],
  ["Illusionist", "Circles VIII, IX. Invisibility Illusion hides its allies and turns itself into a blue orb. Strike the orb to end it; it then teleports away. 4% chance to drop the Blue Orb.", "illusionist"],
  ["Fallen Angel", "Circle IX. Army of Satan. Stays airborne and dives only to strike; its blows can be parried.", "fallen"],
  ["Lesser Malacoda", "Circle IX. Army of Satan. Small flying devils with tridents that swoop in; their strikes can be parried.", "lesser"]
];

const BOONS = [
  { id: "grace",  n: "Beatrice’s Grace",  d: "+20 Max HP & heal 25 HP now" },
  { id: "fury",   n: "Stygian Fury",      d: "+18% attack damage for this run" },
  { id: "fleet",  n: "Quickened Step",    d: "+15% move speed & faster roll recovery" },
  { id: "iron",   n: "Iron Penitence",    d: "-18% damage taken from all hits" },
  { id: "tithe",  n: "Golden Tithe",      d: "+40% coins dropped & stronger Virgil luck" },
  { id: "flame",  n: "Ember Mantle",      d: "Rolling scorches nearby enemies" },
  { id: "vamp",   n: "Thirsting Edge",    d: "+15% life-steal chance on every hit" },
  { id: "poise",  n: "Crushing Will",     d: "+40% poise damage against regular foes" }
];

const META_DEFS = [
  { k: "vit",     n: "Vitality",   max: 5, base: 25, d: "+15 starting Max HP per rank" },
  { k: "fleet",   n: "Fleetness",  max: 5, base: 30, d: "-4 frames roll cooldown & +1 parry frame per rank" },
  { k: "avarice", n: "Avarice",    max: 5, base: 20, d: "+20% coins gained & wider pickup magnet per rank" },
  { k: "temper",  n: "Tempering",  max: 5, base: 30, d: "+20% durability on dropped weapons per rank" },
  { k: "vigil",   n: "Vigil",      max: 3, base: 45, d: "+1 guaranteed extra Virgil visit per circle" }
];

const DIFF_ORDER = ["easy", "normal", "hard", "extreme"];
const DIFFS = {
  easy: {
    n: "Easy",
    d: "0.6× damage taken · weaker, slower enemies",
    dmgIn: 0.6, dmgOut: 1.2, coinM: 1, keepStored: 1, grabEase: 1.3,
    enemyHp: 0.75, enemySpeed: 0.9, enemyPoise: 0.8,
    bossHp: 1.0, bossHpArg: 0.86, bossSpeed: 0.9, attackCooldown: 1.2, parryStagger: 2.0
  },
  normal: {
    n: "Normal",
    d: "The intended experience",
    dmgIn: 1, dmgOut: 1, coinM: 1, keepStored: 1, grabEase: 1,
    enemyHp: 1, enemySpeed: 1, enemyPoise: 1,
    bossHp: 1.5, bossHpArg: 1.15, bossSpeed: 1, attackCooldown: 1, parryStagger: 1.5
  },
  hard: {
    n: "Hard",
    d: "1.3× damage taken · tougher enemies · 1.25× coins",
    dmgIn: 1.3, dmgOut: 0.95, coinM: 1.25, keepStored: 0, grabEase: 0.92,
    enemyHp: 1.15, enemySpeed: 1.1, enemyPoise: 1.1,
    bossHp: 1.9, bossHpArg: 1.29, bossSpeed: 1.1, attackCooldown: 0.9, parryStagger: 1.2
  },
  extreme: {
    n: "Extreme Hardcore",
    d: "1.7× damage taken · tougher, faster enemies · 1.5× coins",
    dmgIn: 1.7, dmgOut: 0.9, coinM: 1.5, keepStored: 0, grabEase: 0.85,
    enemyHp: 1.35, enemySpeed: 1.2, enemyPoise: 1.2,
    bossHp: 2.4, bossHpArg: 1.44, bossSpeed: 1.2, attackCooldown: 0.8, parryStagger: 0.9
  }
};

const ACH_DEFS = [
  { id: "first_blood",  n: "First Blood",         d: "Slay your first demon." },
  { id: "limbo_clear",  n: "Beyond Limbo",        d: "Defeat Virgil and unlock Double Jump." },
  { id: "lust_clear",   n: "Master of Winds",     d: "Defeat Minos and unlock Air Dash." },
  { id: "cerberus_int", n: "Starved Hound",       d: "Interrupt Cerberus while feeding." },
  { id: "parry_1",      n: "Iron Reflex",         d: "Land your first timed Parry." },
  { id: "parry_10",     n: "Parry Master",        d: "Land 10 timed Parries." },
  { id: "relic_1",      n: "Relic Bearer",        d: "Awaken a Boss Relic at Virgil’s Echo." },
  { id: "sword_10",     n: "Master Smith",        d: "Upgrade Dante’s sword to level 10." },
  { id: "streak_5",     n: "Relentless",          d: "Reach a 5-kill streak." },
  { id: "hitless_boss", n: "Untouched Penitent",  d: "Defeat any boss without taking damage." },
  { id: "bare_boss",    n: "Plain Steel Saint",    d: "Strike the killing blow on a boss with no Boss Relic active." },
  { id: "midas_down",   n: "Broken Gold",         d: "Defeat Midas in Greed." },
  { id: "furies_down",  n: "Silenced Chorus",     d: "Defeat Tisiphone & Alecto." },
  { id: "rich",         n: "Charon’s Hoard",      d: "Hold 200 coins at once." },
  { id: "fragments_9",  n: "Book of Life",        d: "Reclaim all 9 fragments across Hell." },
  { id: "names_9",      n: "Nine Names",          d: "Bring down nine different foes who carry a name." },
  { id: "perfect_10",   n: "The Last Instant",    d: "Parry ten blows in the last instant." },
  { id: "fin_25",       n: "No Second Stroke",    d: "End 25 staggered enemies with a finishing strike." },
  { id: "fin_boss",     n: "Upon Its Shoulders",  d: "Land a finishing strike on a guardian." },
  { id: "daily_1",      n: "One Day in Hell",      d: "Finish a Daily Descent." },
  { id: "daily_mark",   n: "Better Than the Guide", d: "Finish a Daily Descent above Virgil’s mark." },
  { id: "altar_5",      n: "Keeper of the Flame",  d: "Hold five altars until they burn." },
  { id: "dry_feet",     n: "Dry Feet",             d: "Outrun a flood without being touched by it." },
  { id: "hunt_5",       n: "Huntsman",             d: "Bring down five marked foes." },
  { id: "pair_1",       n: "Two Relics, One Hand", d: "Wear two Boss Relics at once." },
  { id: "mercy_1",      n: "Left as It Was",       d: "Spare something you could have taken." },
  { id: "saved_by_soul", n: "Someone Remembered",  d: "Be saved from death by a soul you helped." },
  { id: "nine_souls",   n: "Nine Conversations",   d: "Be kind to the soul in every circle." },
  { id: "taker",        n: "Heavy Pockets",        d: "Take eight things that were not yours, in one descent." },
  { id: "end_shade",    n: "Ending: The Shade",    d: "Reach the end, and find out what is there." },
  { id: "end_stars",    n: "Ending: The Stars",    d: "Reach the end having given more than you took." },
  { id: "end_throne",   n: "Ending: The Throne",   d: "Reach the end with your hands full." },
  { id: "end_hand",     n: "Ending: The Open Hand", d: "Reach out to one man twice, forgive nearly everyone, and bring back all 9 fragments." },
  { id: "win_90",       n: "The Centre Falls",    d: "Defeat Lucifer and rescue Beatrice’s name." }
];

const DEF_KEYS = {
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  up: "KeyW",
  down: "KeyS",
  atk: "KeyJ",
  roll: "KeyK",
  parry: "KeyL",
  use: "KeyE",
  heal: "KeyF",
  sk1: "KeyU",
  sk2: "KeyI",
  bag: "KeyV",
  book: "KeyB",
  pause: "Escape"
};

const CL = [
  "No torment here, only longing without end.",
  "A storm that never rests drives the slaves of appetite.",
  "Foul rain falls on those who fed only themselves.",
  "Hoarders and wasters roll their burdens in endless anger.",
  "The Styx boils with the wrath of the proud and sullen.",
  "Heretics lie sealed in tombs of fire.",
  "A river of blood, a wood of thorns, a desert of flame.",
  "Ten ditches of deceit, each deeper than the last.",
  "Cocytus, where even tears freeze."
];

const PRO = [
  "Dante Alighieri is a Florentine executioner from a rising young family, a man who settles things with his fists and carries grudges like inheritance. He is dead, and he knows it.",
  "His last memory is falling. Instead of an ending he caught the lip of the abyss with bare hands and hauled himself into Limbo, where the dead wait without pain and without hope. The demons came for him. Dante did what he has always done: he fought.",
  "Virgil, an old shade of Limbo, tells him plainly that no soul climbs out of Hell. The only road runs down, and the one who rules the bottom is the only being who could change his fate. Dante was never judged and never sentenced, so no circle can hold him, and nowhere above will take him back. He has a reason to return: Beatrice, still unwed on earth. And an old rivalry from the living streets of Florence has followed him down.",
  "Nine circles. Ninety trials. At the frozen centre waits Lucifer. Descend, Dante, and order the Prince of Hell to send you home. Each guardian's lore unlocks in the Lore menu when they fall."
];
