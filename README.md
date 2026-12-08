# Descension desktop and Android app

Descension is packaged as a standalone Windows desktop app using Electron and as an Android app using Capacitor. Both run the included game locally. The Android app includes touch controls, and save data stays on that device.

## Windows

Build the portable Windows x64 executable:

```sh
npm install
npm run dist
```

The executable is written to the workspace outputs folder. It can be copied and launched without a separate installer.

## Android

With Android SDK tools and Java 17 installed, build the installable debug APK:

```sh
npm install
npm run android:apk
```

The APK is copied to the workspace outputs folder as Descension-Android-debug.apk. On the phone, open the APK and allow installation from that source if Android asks. This debug APK is for sideloading; publishing on Google Play requires a signed release build.

## Run from source

```sh
npm install
npm start
```

Controls are shown on the title screen. On a computer, use A/D to move, W or Space to jump, J to attack, K to roll, E to swap with a ground weapon, and Q to swap stored weapons.

## Descent structure

The game has nine circles with ten trials each. Trials 5 and 10 hold the circle bosses. The revised roster follows the current design:

- Limbo: Homer, then Virgil. Defeating Virgil unlocks two saved, randomized visits in each later circle.
- Lust: Cleopatra, then Minos.
- Gluttony: Cerberus in two forms (see Cerberus below).
- Greed: Plutus (trial 5), then Midas (trial 10). See Plutus and Midas below.
- Wrath: the Unknown Inhabitant, then Filippo Argenti (see below).
- Heresy: Megaera, then Tisiphone and Alecto as a paired fight.
- Violence: the Minotaur, then the Centaur; Argenti takes over when the Centaur reaches half health.
- Fraud: Geryon, then Malacoda.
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

- The on-screen buttons use the ornate round icon art in `src/assets/ui/*.png` (dash/dodge, parry, attack, pick up, switch, jump, menu). `scripts/build.cjs` inlines them into the single HTML file as `.ib-<name>` CSS classes, so replacing a PNG and rebuilding is all it takes to restyle a button.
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
