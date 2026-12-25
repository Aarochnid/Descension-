# Descension desktop and Android app

Descension is packaged as a standalone Windows desktop app using Electron and as an Android app using Capacitor. Both run the included game locally, and it runs in any browser as one HTML file. Save data stays on the device; a save can be taken to another one (see "Moving a save").

## Windows

Build the portable Windows x64 executable:

```sh
npm install
npm run dist
```

The executable is written to the workspace outputs folder. It can be copied and launched without a separate installer.

## Android

With Android SDK tools and Java 17 or later installed, build the installable debug APK:

```sh
npm install
npm run android:apk
```

The APK is copied to the workspace outputs folder as Descension-Android-<version>.apk. Raise `versionCode` in `android/app/build.gradle` with every release, and sign with the same key as before, or phones refuse the update. On the phone, open the APK and allow installation from that source if Android asks. This debug APK is for sideloading; publishing on Google Play requires a signed release build.

## Run from source

```sh
npm install
npm start
```

Controls are shown on the title screen. On a computer, use A/D to move, W or Space to jump, J to attack, K to roll, L to parry, E to interact, F to drink a healing flask, U / I for skills, V for the inventory and B for Virgil's book.

## Descent structure

The game has nine circles with ten trials each. Trials 5 and 10 hold the circle bosses. The revised roster follows the current design:

- Limbo: Homer, then Virgil. Defeating Virgil unlocks two saved, randomized visits in each later circle.
- Lust: Cleopatra, then Minos.
- Gluttony: Cerberus in two forms (see Cerberus below).
- Greed: Plutus (trial 5), then Midas (trial 10). See Plutus and Midas below.
- Wrath: the Unknown Inhabitant, then Filippo Argenti (see below).
- Heresy: Megaera, then Tisiphone and Alecto as a paired fight.
- Violence: the Minotaur, then the Centaur; Argenti takes over when the Centaur reaches half health.
- Fraud: Geryon (trial 5), then Malacoda (trial 10). See Geryon and Malacoda below.
- Treachery: Antaeus, then Lucifer, who transforms at half health.

## Homer

Homer is the Limbo 5 guardian: a blind, hunched poet with a bespoke AI in `src/engine.js` (`HOM_M` moves, `HOM_C` combos) and sprites in `src/sprites.js` (`HM_P` poses, `mkHom`). Lightning and the electrocution overlay are drawn in `src/render.js` (`homFx`, `dShock`, the `hbolt` projectile).

- **Staff combo (attack 1):** three blows, each with a visible wind-up. Parry or dodge them; a parry breaks the combo and staggers him.
- **Lightning (attack 2):** a marker tracks Dante, locks, then lightning falls. It cannot be parried, only dodged (roll or run clear). A hit electrocutes: 1 second stun (`p.hs` / `p.shock`), with brief protection during it. Two strikes once enraged.
- **Fireballs (attack 3):** three thrown fireballs. Parry reflects them.
- **Summon:** up to two Rime Shade wraiths (three when enraged) that throw chilling bolts. They drop no loot and vanish when Homer dies.

`npm test` also runs `scripts/homer-test.cjs`.

## Cleopatra

Cleopatra is the Lust 5 guardian: a whip fighter with a bespoke AI in `src/engine.js` (`CLE_M` moves, `CLE_C` combos) and sprites in `src/sprites.js` (`CL_P` poses, `mkCle`, hand position via `clPts`). Extended whip lashes and the seduction haze are drawn at runtime by `cleFx` in `src/render.js`.

- **Whip lash (attack 1):** a mid-range crack. Dodge it or parry it (a parry makes her recoil and staggers her).
- **Snare (attack 2):** the lash catches a grounded Dante, reels him in, hauls him up and slams him down for heavy damage. Parry the lash, roll through it, or jump over it. A parry staggers her, which frees him.
- **Four-lash combo (attack 3):** four fast lashes from different angles. It cannot be parried, only dodged. Its speed scales with difficulty (`attackCooldown`): slower on Easy, fastest on Extreme.
- **Seduce:** she belly-dances (a visible wind-up first). If Dante is within 280 px he is charmed and must mash attack to fill the meter; if it runs out she kills him instantly. Difficulty changes how fast the meter fills (`grabEase`). A parry-stagger during the wind-up cancels it; resisting the charm gives Dante an opening but does not stagger her.
- **Enraged (below 40% health):** she is faster, rests less, and gains double-combo chains. Seduce comes back sooner.

`npm test` also runs `scripts/cleopatra-test.cjs`.

## Touch controls & pause button

- The on-screen buttons use the ornate round icon art in `src/assets/ui/*.png` (dash/dodge, parry, attack, pick up, jump, menu); the skill and quick-heal buttons are drawn in CSS. `scripts/build.cjs` inlines them into the single HTML file as `.ib-<name>` CSS classes, so replacing a PNG and rebuilding is all it takes to restyle a button.
- The action buttons sit in a fan around the thumb (sizes and positions are the `--s/--x/--y` values in `styles.css`). Left-handed mode mirrors the fan and puts the D-pad on the right.
- The pause button is the Menu icon at the top right (60 px on touch screens, 46 px elsewhere). The original code hid it on the title screen and never showed it again; `syncMb()` in `ui.js` now shows it whenever a run is active. The HUD text at the top right moves left to stay clear of it (`hudRX`).
- **Settings → On-screen Buttons → Button Opacity** (20-100%) fades every on-screen button, including the pause button. **Button Size** sits next to it. Dragging either slider fades the menu away so you can watch the real buttons change.

## Minos

Minos is the Lust 10 guardian: a huge, faceless statue of cracked marble in a draped toga, wielding a block hammer. He stands about three times Dante's height (`MN_K`). All of his code lives in `src/minos.js`: sprites (`MN_P` poses, `mkMin`, drawn on his own 96-unit canvas), AI (`MIN_M` moves, `MIN_C` combos), effects and the death shatter. A few small hooks sit in `engine.js` / `render.js` / `data.js`.

- **Attack 1, hammer slam:** he raises the hammer behind his shoulder (visible "!" wind-up), then brings it down on Dante. Dodge it (roll, jump or distance) or parry it; a parry staggers him.
- **Attack 2, grab:** he lunges with an open claw. The grab can **only be dodged** (a roll's i-frames, a jump, or distance); a parry window does not stop it. If it connects he lifts Dante overhead and slams him into the floor, then raises the hammer for a **smash that can be parried**. Dante is back in control before the smash lands.
- **Attack 3, quake:** he drives the hammer into the floor. The ground shakes and **10 stones** fall from the ceiling, three aimed at Dante and the rest scattered around him. Each stone is marked on the floor first. A hit **stuns Dante for 0.9 s** (then a short protection so the fall cannot chain-stun him). Stones cannot be parried or reflected. The hammer stays embedded for a moment, which is his opening.
- **Attack 4, punch:** a straight punch. Dodge or parry it; a hit **knocks Dante back** and leaves him reeling briefly.
- **GUILTY:** Minos raises his free hand and a judgement circle forms under Dante, from anywhere in the arena. Dante is bound and must **mash attack** to resist (an on-screen prompt and meter; difficulty changes how fast it fills, `grabEase`). If he fails, he is **Guilty for 10 seconds**: he cannot damage Minos (including burn damage) and cannot parry. Holding the parry key still blocks. The first cast comes about 6 s in, then about every 14 s (10 s once enraged). Resisting makes Minos recoil but does not stagger him.
- **Enraged (below 40% health):** faster, shorter rests, and extra combos.
- **Death:** the world freezes while glowing cracks spread across the frozen statue, then it bursts in a white flash into marble shards (cut from his own sprite) that tumble, bounce and pile up on the floor before fading. Killing him still unlocks Air Dash.

`npm test` also runs `scripts/minos-test.cjs`, which checks every attack's rules, the 10 stones and stun, both GUILTY outcomes and its effects, that the AI uses all five moves, and the death shatter.

## Cerberus

Cerberus is the Gluttony guardian in two forms: Phase I at trial 5 and Phase II at trial 10. He is a huge three-headed hound, about 2.5 times Dante's height and four times his length (`CB_K`). All of his code lives in `src/cerberus.js`: sprites (`CB_P` poses, `mkCer`, drawn on his own 200x140-unit canvas), AI (`CER_M` moves, `CER_C1`/`CER_CR1` and `CER_C2`/`CER_CR2` combos), effects, entrances and both deaths. Small hooks sit in `engine.js` / `render.js` / `data.js`.

He walks with a heavy prowl, breaks into a bounding run to close long distances, turns around with a visible pivot, and his three heads move, snarl and snap on their own. Staggered, the heads droop.

**Phase I (Gluttony 5):** a lean near-black hound in an iron chain collar, with a spiked whip tail.

- **Entrance:** he leaps in from off-screen, lands near Dante (screen shake, dust), and all three heads roar. He cannot be hurt and deals no damage until the roar ends.
- **Attack 1, lunge bite:** a crouch (visible "!" wind-up), then a lunge with all three jaws open. A hit **poisons Dante for 4 s** (a tick every half second, green sheen, `POISONED` on the HUD). Dodge it or parry it; a parry staggers him and stops the poison.
- **Attack 2, leap slam:** he leaps high. A floor marker tracks Dante, turns white when it locks, and he lands on it. **Dodge only** (roll, jump or distance); a parry does not stop it.
- **Attack 3, acid spit:** all three heads spit acid globs in a spread (two each once enraged). **Dodge only**: they cannot be parried or reflected.
- **Howl:** he rears up and howls, and aggressive imps rise from portals: 2, or 3 once enraged, never more than 4 alive. They drop no loot and die with him. First howl about 7 s in, then every 16 s (12 s enraged).
- **Death:** he collapses onto the floor and slowly rots in place over about 5 s. The flesh pales, the ribs and spine push through and mouths open along the flank, a hint of what waits below. Flies circle. The carcass stays, and the trial clears as normal.

**Phase II (Gluttony 10):** the same heads on a rotted body, with three writhing tendril-tails that end in round toothed maws. The tendrils are drawn live, so they never stop moving.

- **Entrance:** trial 10 opens as a normal trial in a long arena (seven of the circle's damned) with no boss. When Dante **crosses the middle of the arena** (`cerPend`, `LW / 2`), Cerberus bursts in from off-screen **behind him** and roars. The gate stays shut until he is dead.
- **Attack 1, tail bite and drag:** a tendril coils, then arcs over his back and strikes. Dodge it or parry it; a parry staggers him. If it hits, it bites, drags Dante to the three heads, and they bite again and throw him clear.
- **Attack 2, acid vomit:** the heads heave and vomit acid across the floor in front of him, leaving 5 pools. Standing in one burns Dante every half second; jumping over them is safe. Each pool vanishes after **10 s**.
- **Attack 3, devour:** he rears back and lunges with the middle jaws gaping. **Dodge only**; a parry window does not help. If caught, Dante is held in the jaws and must **mash attack** (on-screen prompt and meter; `grabEase` sets the fill rate). Escaping spits him out with brief protection; Cerberus recoils but is not staggered. If the meter runs out, **Dante is devoured and dies**.
- **Healing:** below 82% health he lowers his heads to the flesh floor and feeds ("strike to interrupt!"). A full feed heals **20% of his max health**. Any hit interrupts it (the *Starved Hound* achievement). At most two feasts per fight.
- **Death:** he collapses, then rots completely: flesh sloughs off in chunks and drips until only a pile of bones is left (three skulls, rib cage, spine, scattered legs), and the bones stay on the floor.

**Enraged (below 40% health), both phases:** faster, shorter rests, and extra combos.

`npm test` also runs `scripts/cerberus-test.cjs`, which checks both entrances, every attack's parry and dodge rules, the 4 s poison, the imp cap and cleanup, the pools' 10 s life, both devour outcomes, the 20% heal and its interrupt, the trial 10 mid-arena arrival from behind, that the AI uses every move in both phases, both deaths, and that every pose frame builds.

## Geryon

Geryon is the Fraud 5 guardian: a winged, bearded giant with a scorpion's body, about twice Dante's height (`GER_K`). All of his code lives in `src/geryon.js`: palette, pose table (`GER_P`, `mkGer`; the tail is a nine-segment chain whose stinger position, `gerTip`, is shared by the drawing and the hit check), AI (`GER_M` moves, `GER_C_N` / `GER_C_R` combos), entrance, stagger, effects and death. Hooks are one-liners in `src/engine.js` (`gerInit`, `stepGer`, `gerCancel`, `gerBlock`, `gerDeath`, `stepGerDead`, the shockwave launch), `src/render.js` and `src/data.js` (`BD[14]`).

- **Flight**: he flies in, stops in front of Dante and roars, then hovers (`GER_FLY`). Melee does nothing while he is off the floor. He only comes down when a parry staggers him, or to land for the Triple Claw.
- **Poisoned Scorpion Tail** (`sting`): a slow wind-up (about 1 s) with a mark on the floor that follows Dante, locks 16 frames before the strike, then a 6-frame lash that lands exactly on the mark. High damage and 6.7 s (402 frames) of poison. Parry (staggers him) or dodge (roll, jump, or leave the mark).
- **Triple Claw** (`claw`): he lands, swipes three times (each a 22-26 frame wind-up and a 5-frame swing), then recovers on the floor, where he can be hit, and takes off. Parry or dodge.
- **Ground Slam** (`slam`): the tail drives into the floor in front of him. A wave runs both ways across the whole arena and throws Dante into the air; the tail itself deals high damage. Jump-only: it is `np` and `nr` (like Virgil's staff slam), so a parry does nothing and a roll's i-frames are cancelled.
- **Wing Gust** (special): only below 40% health, only with Dante within 210 px, at least 10 s (`GER_GUST_CD`) after the last gust, with at least two other attacks in between, never right after a stagger, and never twice in a row. It pushes Dante away and deals no damage; a sting follows.
- **Stagger**: 3.0 s on Normal, counted from touchdown (the fall is not counted). The difficulty's `parryStagger` is halved in effect so higher difficulties are only slightly shorter: Easy 3.5 s, Normal 3.0 s, Hard 2.7 s, Extreme 2.4 s (`gerStagFrames`). A staggered Geryon takes the usual x1.5 damage.
- **Death**: he drops out of the sky, crashes and lies on the floor.

`npm test` also runs `scripts/geryon-test.cjs`, which checks the entrance, melee immunity in the air, every attack's parry/dodge/jump rules and telegraphs, the 402-frame poison, the stagger length on all four difficulties, the gust limits (never above 40%, cooldown, no repeats, nothing right after a stagger), 5-minute soaks on every difficulty and the death.

## Malacoda

Malacoda is the Fraud 10 boss (`BD[15]`, level 80): a fast, red, winged devil a little taller than Dante (`BD[15].s = 1.15`) with a bone hook-staff and an arrow-tipped tail. Everything lives in `src/malacoda.js` (palette, pose table `MAL_P`, `mkMal`, move table `MAL_M`, AI `stepMal`, effects `malFx`, death). Hooks are one-liners in `src/engine.js` (`malInit`, `stepMal`, `malCancel`, `malBlock`, `malKillGuard`, `malDeath`, `stepMalGrab`, `malStatusTick`, `malBurn`), `src/render.js` and `src/data.js`.

- **Health**: 88% of a standard boss (`malInit`).
- **Movement**: never stands still. He strafes and approaches constantly and, every few seconds, flies off to the far side of the arena (`fly`). He cannot be hit while airborne ("OUT OF REACH"). At most two Malacodas attack at once.
- **Hook and Slam**: telegraphed rush, hook hit (0.7x damage), Dante is lifted ~70 px, then slammed (1.6x, unparryable). Parry the hook to stagger him; a roll dodges it.
- **Hook and Stab**: hook swing (0.6x) drags Dante in, then a tail stab (1.0x) causes bleeding for 5 s. Parry or roll either hit.
- **Parry and Fireball Barrage**: a flashing "! PARRY !" ring appears, then he guards for ~0.7 s. A melee hit into the guard is turned aside, his tail coils Dante and throws him away, then five fireballs follow. Fireballs burn for 6.7 s (402 frames) and can be parried and reflected. Waiting out the guard costs nothing.
- **Reinforcements at 15% HP**: two more Malacodas (Malacoda II and III) fly down from above, each with 50% of the original's max HP, 80% damage and 85% speed. If the original dies first they fight on; the fight ends and the relic drops only when all three are down. A killing blow before the summon leaves him at 1 HP and triggers it.
- Tests: `scripts/malacoda-test.cjs` (attacks, parry and dodge rules, flight, summon, kill-guard, 4-difficulty soak).

## Antaeus

Antaeus is the Treachery 5 guardian (`BD[16]`): a colossal frost giant of cracked blue ice with long white hair and beard, about five times Dante's height (`AN_K`). Everything lives in `src/antaeus.js`: sprite (`AN_P` poses, `mkAnt`, joints via `anPts`; a front-on skeleton with IK legs), AI (`ANT_M` moves, `ANT_C` combos), effects, entrance and death. Hooks are one-liners in `src/engine.js` (`antInit`, `stepAnt`, `antCancel`, `antDeath`, `stepAntGrab`, boulder/debris projectile hooks, Tough Skin in `hit` / `staggerBoss`), `src/render.js` and `src/data.js`.

- **Tough Skin (passive):** health is 1.2x Lucifer's (`ANT_HPX`), so the highest of any boss; he takes 75% damage (`ANT_DR`); a parry-stagger lasts half as long and he then shrugs off further staggers for 5 s (`ANT_STAG`, `ANT_STAG_CD`); he walks and attacks slower than any other boss. Roused (below 40%) he only gets shorter rests and extra combos, barely faster.
- **Entrance:** he sleeps kneeling under a shell of ice. When Dante comes within 270 px he stirs, pushes up, slowly stands (the ground shakes) and roars. He cannot be hurt until then.
- **Attack 1, Groundbreaker:** both fists rise, then slam. **One** shockwave runs along the floor toward Dante: jump only (no parry; a roll does not clear it). Fist contact deals huge damage and stuns 0.8 s (a parry on the fists stops it and briefly staggers him). He then stays down for **8 s** while marked ice shards fall (dodge only).
- **Attack 2, Crushing Grip:** a lunge and two-handed grab (dodge only). Held, Dante is crushed with damage that grows every half second; mash attack to escape. Antaeus cannot do anything else while holding him; on release he recovers briefly (not staggered).
- **Attack 3, Frozen Earth:** one foot rises and stamps. The area at Dante's position is marked (tracking, then locked white), then after a short delay ice spikes erupt. High damage; dodge only (roll or leave the area).
- **Attack 4, Glacial Boulder:** he tears a boulder out of the ice and throws it. High damage; a parry shatters it (no reflect, no stagger). He pauses briefly afterwards.
- **Movement:** slow, heavy steps that shake the ground, a slow pivot to face Dante, long wind-ups, slow recoveries.
- **Death:** his strength drains, he drops to his knees, kneels a moment with his head bowed, then falls forward and stays.

`npm test` also runs `scripts/antaeus-test.cjs`, which checks the entrance, health above Lucifer's on every difficulty, Tough Skin, each attack's rules, the 8 s debris, grip damage growth and escape, the stagger limits, that the AI uses all four moves, the death and that every pose builds.

### Lucifer

Lucifer is the final boss (`BD[17]`, Circle 9 trial 10): one health bar with two layers (gold for the Angel, blue for the True Fallen). Everything lives in `src/lucifer.js`: both sprites (`LC_P` poses, `mkLuc(form, pose, frame)`), the throne, entrance, AI (`LUC_M` moves, `LUC_C1` / `LUC_C2` combos), the blue-flame transformation, clones, effects, projectile drawers and the death. Hooks are one-liners in `src/engine.js` (`lucInit`, `stepLuc`, `lucCancel`, `lucDeath`, `lucTransformStart`, clone `kill`/`hit` hooks, `lucHit` for burn / frost / stun on projectiles), `src/render.js` and `src/data.js`.

- Entrance: seated on the throne; stands and spreads his wings (untouchable until done).
- Phase I (flight): Triple Light Beams (jump only), Flaming Sword Slash (4 s burn, parry/dodge), Divine Descent (dodge), Sword Rain (only the gap is safe, no tracking), special Blinding Light (stun, then a follow-up sword attack).
- Phase II (teleport, ~1.5x faster): Blue Fireballs (5 s burn + frost), Fourfold Sword Combo (each slash burns + chills), Blue Slash Wave (burn), Fallen Impact (slam parryable, shockwave stuns, jump only), special Cloning (hit the real one: the clones vanish; hit a clone: it explodes).
- Death: he panics, the floor splits open and he falls into the lake of fire.

`npm test` also runs `scripts/lucifer-test.cjs`.

## Boss stagger (parry only)

Bosses have no poise or stagger bar. Damage never staggers a boss; a boss is staggered **only when one of its attacks is parried** (`staggerBoss` in `src/engine.js`). A staggered boss drops its current move, takes +50% damage and is shown as `STAGGERED` by its name.

- **Base duration** is set per difficulty by `parryStagger` in `DIFFS` (`src/data.js`): Easy 2.0 s, Normal 1.5 s, Hard 1.2 s, Extreme 0.9 s.
- **Scaled by the parried attack:** duration is multiplied by `attack damage / boss base damage`, clamped to 0.6x-1.3x. A standard hit gives the base time, light flurry punches give less and heavy hits give more.
- Regular (non-boss) enemies still use poise.

## Boss health by difficulty

Boss health is `base * difficulty.bossHp`: Easy 1.0, Normal 1.5, Hard 1.9, Extreme 2.4 (in `DIFFS`, `src/data.js`). Filippo Argenti uses the smaller `bossHpArg` (0.86 / 1.15 / 1.29 / 1.44) and instead attacks about 10% faster in every phase (`stepArg` / `argEnd`).

### Argenti dodges and parries (Wrath 10 and Violence)

From Wrath 10 on, Argenti reacts to Dante's swings. The AI is `ARG_DEF` / `argDefenseThink` / `argBlock` in `src/engine.js`.

- **Parry:** he raises his blade. A parried swing does no damage, knocks Dante back and **staggers him for 1 second** (60 frames, `stagger`) with his combo reset. Argenti then waits out the stagger plus a short beat (`ripRec`) before any riposte, so the follow-up can always be avoided. A plunge cannot be parried, only dodged.
- **Dodge:** Wrath 10 hops backwards; in Violence he vanishes and reappears behind Dante. Either way he takes no damage from that swing, and Dante's weapon loses no durability.
- **Violence reads Dante better:** he reacts within 1-3 frames (Wrath 10 takes 3-6, and Dante's hit lands 7 frames after a swing starts, so Wrath 10 is sometimes too late), reads swings that would barely miss, notices combo follow-ups, picks the right defence (dodging the heavy third hit and plunges), has shorter cooldowns, and parries and dodges faster.
- **No parry spam:** he only defends from neutral (never mid-attack or staggered); at most once per swing; each defence has a cooldown and there is a gap between any two; after a few defences (`lim`) he is too tired to defend for a couple of seconds; there is a grace period at the start of each phase; every protection is a short counter that counts down by itself and is cleared on stagger or phase change, so a guard can never get stuck on; and after a parry he waits a beat so the riposte can always be avoided. Difficulty scales the chance (Easy 0.6x, Hard 1.1x, Extreme 1.2x).
- The Unknown Inhabitant (Wrath 5) does not defend.

`scripts/argenti-defense-test.cjs` covers all of this, including a stress test where Dante swings as fast as possible against an Argenti forced to defend as often as he can.

## Virgil

Virgil is the Limbo 10 guardian: a ranged spellcaster with a bespoke AI in `src/engine.js` (`VIR_M` moves, `VIR_C` combos) and sprites in `src/sprites.js` (`VR_P` poses, `mkVir`). He keeps his distance, backing away when crowded, and teleports when cornered.

- **Hex bolts:** five blue bolts in a fan. A hit slows Dante; they can be dodged or parried (a parry reflects them).
- **Staff slam:** he drives his staff into the floor and a blue shockwave runs both ways. Only a jump clears it: it cannot be parried and a roll's i-frames do not protect.
- **Smite:** the tome calls light down on Dante's position after a visible ground marker (two strikes, three once enraged below 40% health).
- **Mending (casting):** the tome heals him by 10% of his max health. He teleports away first, then channels; a stagger breaks the channel (bosses are only staggered by parries, so the channel can only be broken by parrying one of his attacks). It has a long cooldown.
- **Teleport:** he fades out (untargetable while gone) and reappears 120-230 px from Dante.

**Virgil's Echo** is the blue version of the same figure (`mkVir(1, ...)`). It is the Virgil that waits in later circles for fusing, mending and reforging.

`npm test` also runs `scripts/virgil-test.cjs`, which checks every move, the parry / roll / jump rules, healing, teleporting, and that every pose frame builds.

## Plutus

Plutus is the Greed 5 guardian: a huge, pot-bellied, bat-winged demon king in a crowned hood, gold chains and a dark robe, about three times Dante's height (`PL_K`). All of his code lives in `src/plutus.js`: sprite (`PL_P` poses, `mkPlu`, joints via `plPts`), throne (`drawPluThrone`), AI (`PLU_M` moves, `PLU_C` combos), effects, entrance and death. Hooks are one-liners in `src/engine.js` (`pluInit`, `pluTick`, `stepPlu`, `pluDeath`, `pluCancel`), `src/render.js` and `src/data.js` (`BD[6]`).

- **Entrance:** he starts slumped on his throne (the throne stays in the arena). When Dante comes within `PL_SPOT` (200 px) he lifts his head ("!"), then slowly stands over about 1.7 s and roars. He cannot be hurt and deals no damage until he is up.
- **Attack 1, Golden Rain:** his arms and wings rise, a gold glow gathers, then 14 coins (18 once enraged) fall around Dante, a third of them aimed at him. Each coin is marked on the floor first. **Dodge only**: coins cannot be parried or reflected.
- **Attack 2, Heavy Descent:** he crouches, flies up out of sight (he cannot be hit while airborne), a floor marker tracks Dante then turns white when it locks, and he crashes onto it for heavy damage (1.9x). **Dodge only** (roll, jump or distance); a parry does not stop it.
- **Attack 3, Brutal Kick:** a long kick for anyone who gets too close (he also breaks his rest to kick if Dante stays in range). **Parry or dodge.** A parry negates it and staggers him. A kick that lands **stuns Dante for 0.67 s** (`PL_STUN`, 40 frames), then briefly protects him so the stun cannot chain.
- **Shockwave & Brute Summon (once per fight):** when his health becomes critical (below 25%, `PL_CRIT`) he leaps and slams his whole body onto the floor. The shockwave pushes everything within 250 px away (no damage) and three Brutes rise in front of him. **While any Brute is alive he regenerates 5% of his maximum health per second** (`PL_REGEN`), shown by gold and green sparkles and an aura, and he backs away to stay behind them. The Brutes drop no loot and die with him. If the slam is interrupted by a parry before it lands, the summon is retried.
- **Enraged (below 40% health):** faster, shorter rests, and extra combos.
- **Death:** his spine cracks ("CRACK!") as he buckles with his arms and wings flung up, then his back gives way and he topples onto his back. The crown rolls off and 20 coins spill across the floor. The body, coins and crown stay.

`npm test` also runs `scripts/plutus-test.cjs`, which checks the throne entrance, every attack's parry and dodge rules, the 0.67 s stun, the once-per-fight summon, the push, the 5%/s regeneration (and that it stops with the Brutes), the death sequence, and that every pose frame builds.

## Midas

Midas is a tall, gold-chained king, taller than Dante, with a bespoke combo AI in `src/engine.js` (`MID_M` moves, `MID_C` combos) and sprites in `src/sprites.js` (`MD_P` poses, `mkMid`). He appears at Greed trial 10.

- **Phase I, human form:** *Gold throw* grabs the floor, turns it to gold and hurls it (parry it to reflect it). *Four punches*: fast, and only the first can be parried; a successful parry breaks the flurry and staggers him. *Ground slam* with gold shockwaves.
- **Phase II, six-armed form (below half health):** the same attacks, faster and more aggressive. *Gold volley* throws several chunks in two waves (each parryable). *Six punches*: the first two can be parried and either parry breaks the rest. *Slam* adds gold spikes erupting under Dante. *Grab*: he lunges, seizes Dante and crushes him unless Dante mashes the attack button (an on-screen prompt and meter appear; the touch attack button pulses). Rolling or jumping avoids the grab; breaking free makes Midas recoil briefly but does not stagger him. Difficulty changes how fast the escape meter fills.

`npm test` also runs `scripts/midas-test.cjs`, which checks every move fires, the parry rules, gold-chunk parrying, and both grab outcomes.

## Filippo Argenti

Argenti appears in three phases, each drawn at Dante's height with its own look and move set. All animations are 4-5 frames. The AI lives in `src/engine.js` (`ARG_M` moves, `ARG_C` combos) and the sprites in `src/sprites.js` (`AP` poses, `mkArg`).

- **Phase I, the Unknown Inhabitant (Wrath 5):** hooded executioner with a bandage-wrapped greatsword. Slow and heavily telegraphed: chop, slash, lunge, quake (ground waves), backstep, blood-crescent wave.
- **Phase II, Argenti (Wrath 10):** crimson cloak and dark helm. Faster, and adds charge, blink-behind, leap-slam and a three-crescent fan.
- **Phase III, Argenti in Violence:** bare-headed, with a thorn-vine sword. Fastest, and adds thorn sweep with ground spikes, a spin, thorns erupting under Dante, a five-crescent fan and a pulling chain.

Each phase picks from its own list of 5-7 combos. Moves later in a combo have shorter wind-ups, and he rests between combos. A parry-stagger cancels the current combo.

`npm test` runs the smoke test plus `scripts/argenti-test.cjs`, which simulates each phase and checks that every move fires.

### Filippo Argenti update (Wrath 10 and Violence)

- **Parry follow-up:** every successful parry by Filippo now earns a riposte (`riposte`, two cuts in Violence as `riposte3`) that lands on the staggered Dante. His leftover spikes, waves and fans are cleared on a parry, so the riposte is the only thing that hits during the stagger, and he starts no other move until Dante recovers (`p.stg`).
- **Parry tell:** a dedicated `parry` pose (blade raised across the body) plus a ring and "PARRY" tag (`e.pfx`) for a short time.
- **Dash Slash** (`dslash`, Violence `dslash3`): rushes Dante with the blade already swinging. Parryable; repositions him.
- **Teleport Slash** (`teleslash`, Violence `teleslash3`): vanishes, reappears beside Dante and strikes at once. Parryable. The Violence versions are much faster.
- **Violence only:** the blade extends as he swings (`argReach`); **Coil** (red lane telegraph, dodge only, mash attack to escape, continuous damage until you do); **Jump Slash** (airborne, three lashes; a parry saves Dante but does not stagger Argenti, and a roll dodges it).
- Tests: `scripts/filippo-test.cjs` (part of `npm test`).

## Circles update: new NPCs, Virgil's book, inventory, flasks, Endless

**Health:** Dante now has 200 max HP. Healing and buffs come from crafted flasks (F = quick-heal).

**Default NPCs** (Imp, Brute, Wraith) still appear in every circle. Extra NPCs are added on top:
C2 Succubus (seduction) · C3 Hell Hound (poison 4 s), Fat Demon (swallow, spit, acid 5 s) · C4 Golden Soldier (spear, sword, bow) · C5 Wrath (club / fire thrower) · C6 Gorgon (constriction, projectiles, poison) · C7 Centaur (bows from platforms, parryable kick), Minotaur (charge) · C8 Succubus, Illusionist (Invisibility Illusion: hit the blue orb to end it; the Illusionist then teleports away) · C9 Fallen Angel and Lesser Malacoda (fliers, parryable dives and trident strikes).
Their sprites and animations are drawn procedurally (`src/npart.js`); behaviour is in `src/npcs.js`.

**Virgil's book:** Virgil no longer appears randomly. Beating him (Circle 1, Trial 10) plays a scene where he gives Dante his book (one inventory slot). Press **B** (or "Open the Book" in the inventory, which closes the inventory first) to summon **Virgil's Echo**, who crafts (including the Portal Staff), brews flasks, sells materials and handles weapon fuse/repair/reforge. The Echo is unavailable in boss arenas.

**Inventory:** HUD button or **V**. 15 slots; materials stack to 20, flasks and special items to 9.

**Drops:** every enemy drops body parts, organs and essence; each type also has unique materials. Sell them to the Echo or use them to brew flasks (heal, cleanse, Fury, Haste, Ironhide, Warding, Fortune).

**Portal Staff:** Imp's Heart (Imp, 15%) + Brute's Spine (Brute, 15%) + Wraith's Eye (Wraith, 15%), crafted by the Echo. It has 3 charges; the Blue Orb (4% from Illusionists) gives unlimited use. The portal leads only to Endless Grinding Mode (**E** to enter).

**Endless Grinding Mode:** endless waves of growing size; every 5th wave is a blue "Echo of [Boss]". Meant for gold farming with story-equal drop rates. It never writes the campaign save and unlocks no story content.

**Equipped bar:** four clickable slots at the bottom of the screen (keys 3–6; on touch they sit at the right edge). In the inventory choose a flask, the book or the Portal Staff and press Equip; click the slot to use it. Trials and Endless have no timers (the Timed Door was removed); an Endless wave ends only when its enemies are cleared. Dropped items are drawn at half size.

**Multi-kills:** every kill inside an 8-second window raises the chain: Kill, Double Kill, Triple Kill, Quadra Kill, Omni Kill, Ultra Kill, Bloodbath, Massacre, then Rampage, Carnage, Inferno, Hellstorm, Armageddon, Damnation and Legion ×N. A kill restarts the 8 s clock; taking a hit does not break the chain. From a Double Kill up each kill also pays a coin bonus (`chainPay`; not from Boss Rush bosses).

**Dante's new design:** redrawn procedurally (`src/dante.js`) from the reference: tall pointed hood with an ember eye, layered dark mantle and robe with crimson trim, red sash and a long red scarf. New idle, walk, run, jump (rise, peak, fall), landing, dash, block, parry and plunge poses. Weapons are held in his front hand and swing with the pose: sword, cleaver, scythe, claws and whip alternate horizontal and vertical cuts (the combo's 2nd hit is vertical, rising attacks cut upward); the spear pierces.

## Weapon system update: the permanent sword and Boss Relics
- Dante's sword is permanent (no durability, no weapon drops). Base: Hit Rate 80%, lifesteal 25% chance / 4% max HP. Upgrade base damage at Virgil's Echo (20 levels, +10% each).
- Six Boss Relics, dropped by their bosses as pickups. They go to a separate Special inventory tab and are never auto-equipped: summon Virgil and awaken them there (first time free, later switches cost 100 coins + 3 Imp's Blood). One active at a time; stats additive; Hit Rate clamped 0-100%.
- Virgil's Book summons the Echo as a world NPC; walk up and press E for Sword, Relics, Craft & Brew, Sell and Pack. The inventory shows a read-only Special section.
- Non-boss enemies come in small bands instead of crowds, each of them worth a fight (`NB_HP`, `NB_DM`), and leave behind `FEW` times as much, chains of kills included (`chainPay`): the coins of a trial add up to about what they always did, its materials to about two thirds. Bosses are unchanged.
- Tests: `scripts/relic-test.cjs`.

## HUD, records and saves

- **Foes left:** normal trials and Endless waves show how many foes remain (living, arriving through portals, still to come). When none is on screen an arrow at the edge points to the nearest one, and to the gate once it opens (`drawFoeHud` in `src/render.js`).
- **Trailing damage:** health that was just lost, by Dante or a boss, stays visible for a moment and drains away (`hpTrail`).
- **Records:** Boss Rush times each fight and keeps the best time per guardian and difficulty (`rushRecord` in `src/engine.js`, shown in the Boss Rush menu). Endless keeps the best wave cleared. Both live in `STATS`.
- **Quick heal** is a normal action (`heal`): F, the ✚ touch button, or Select / Back on a gamepad, and it can be rebound.
- **Hit-pause:** a key pressed during a short hit-pause is acted on when it ends. Freezes longer than 8 frames still swallow input.
- **Clocks:** `simT` counts simulation steps (60 per second) and drives anything that is not drawing; `tm` is the animation clock and also runs at 60 per second on any display (`drawTicks`).

## The great update: what is where

Every file in `src/` begins with a few lines that say what it does. New since 1.3.0:

| What | Where | Tests |
|---|---|---|
| **Swordsmanship:** perfect parry, finisher, launcher, dash cut, charged blow | `moves.js` | `moves`, `feel` |
| **Foes** in bands with a part to play, a quarry in every circle, eighteen named ones | `foes.js` | `foes`, `npcs`, `npcs-fuzz` |
| **Trials** ask for one of four things: slay all, hold the altar, outrun the flood, hunt the marked one | `goals.js` | `goals` |
| **The land:** hills, pits, climbs, high roads; hazards and things that break | `terrain.js`, `stage.js` | `land`, `terrain`, `stage` |
| **The nine circles** painted anew, light, weather, blood; an arena for every guardian that turns at half health | `world.js`, `picture.js`, `arena.js` | `arena` |
| **Story:** engraved scenes before and after each guardian, one soul per circle, 16 decisions, four endings | `story.js`, `scene.js`, `engrave.js`, `places.js`, `faces.js`, `finale.js` | `story`, `engrave` |
| **Journeys** between two circles | `way.js` | `way` |
| **Sound:** score, ambience, blows and voices, all of it computed, no sound files | `score.js`, `synth.js`, `band.js` | `score`, `synth` |
| **Daily Descent:** five trials a day, the same for everyone | `daily.js` | `daily` |
| **Cloaks** for guardians, feats and endings | `cloak.js` | `cloak` |
| **Lessons** in the first circle: the world stops before the first blows and names the button | `teach.js` | `teach` |
| **The map** of the nine circles: best times, what was missed, and the way to any trial | `map.js` | `map` |
| **Comfort:** text size, colours for three kinds of colour blindness, held instead of tapped buttons, slower speed | `options.js` | `comfort` |
| **Controllers:** every button can be changed, menus work without a mouse, rumble | `pad.js` | `pad` |

- A new source file is added to `scripts/sources.cjs`; all of them share one scope, so a name may be used only once (the build says so).
- Records live in `STATS` for all slots together: `tb` best times (`difficulty:trial`), `cl` trials passed unhurt, `dry` floods outrun with dry feet, `learnt` lessons.
- The typeface of the titles is Cinzel (SIL Open Font License 1.1), `src/assets/fonts`.

## Moving a save

**Settings → Take this save along** turns the slot and all records into a short text (`DESCENSION1.…`, gzip and base64 with a checksum) that can be copied or kept as a file; **Bring a save here** reads it, or an older JSON export, and asks for a slot. What the slot held can be brought back once. Records of both devices are joined: the higher count, the faster time (`joinRec` in `src/saves.js`). Old exports without inventory, sword and skills leave the slot's own alone.

A code of eight signs in place of the text is possible with a small service of your own. It is switched off; `server/README.md` says how to switch it on. Tests: `scripts/saves-test.cjs`.

## Tests

`npm test` builds, then `scripts/run-tests.cjs` runs every `scripts/*-test.cjs` several at a time. To run some of them: `node scripts/run-tests.cjs homer minos`; `TEST_LANES=4` sets how many at once. The longest suites run in parts (`PARTS`, `TEST_PART`). `scripts/harness.cjs` loads the game into a page that is not there; `scripts/page-test.cjs` does the same with the built `index.html`.

## Lore codex
Story text from the Descension Lore Bible lives in `src/lore.js`. The prologue summarises it; the pause menu's Lore tab holds the codex. Premise and Dante's motive start unlocked; each guardian's entry (and related story entries, such as the Argenti rivalry and the Lucifer ending) unlock the first time that boss is defeated, and the lesser damned unlock on their first kill. Unlocks are saved per slot. Tests: `scripts/lore-test.cjs`.
