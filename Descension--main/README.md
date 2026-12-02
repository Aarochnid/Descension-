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
- Gluttony: Cerberus in two forms; the second can feed on the flesh floor to regenerate, but Dante can interrupt it.
- Greed: Plutus (trial 5), then Midas (trial 10). See Midas below.
- Wrath: the Unnamed Demon, then Filippo Argenti (see below).
- Heresy: Megaera, then Tisiphone and Alecto as a paired fight.
- Violence: the Minotaur, then the Centaur; Argenti takes over when the Centaur reaches half health.
- Fraud: Geryon, then Malacoda.
- Treachery: Antaeus, then Lucifer, who transforms at half health.

## Virgil

Virgil is the Limbo 10 guardian: a ranged spellcaster with a bespoke AI in `src/engine.js` (`VIR_M` moves, `VIR_C` combos) and sprites in `src/sprites.js` (`VR_P` poses, `mkVir`). He keeps his distance, backing away when crowded, and teleports when cornered.

- **Hex bolts:** five blue bolts in a fan. A hit slows Dante; they can be dodged or parried (a parry reflects them).
- **Staff slam:** he drives his staff into the floor and a blue shockwave runs both ways. Only a jump clears it: it cannot be parried and a roll's i-frames do not protect.
- **Smite:** the tome calls light down on Dante's position after a visible ground marker (two strikes, three once enraged below 40% health).
- **Mending (casting):** the tome heals him by 10% of his max health. He teleports away first, then channels; staggering him breaks the channel. It has a long cooldown.
- **Teleport:** he fades out (untargetable while gone) and reappears 120-230 px from Dante.

**Virgil's Echo** is the blue version of the same figure (`mkVir(1, ...)`). It is the Virgil that waits in later circles for fusing, mending and reforging.

`npm test` also runs `scripts/virgil-test.cjs`, which checks every move, the parry / roll / jump rules, healing, teleporting, and that every pose frame builds.

## Midas

Midas is a tall, gold-chained king, taller than Dante, with a bespoke combo AI in `src/engine.js` (`MID_M` moves, `MID_C` combos) and sprites in `src/sprites.js` (`MD_P` poses, `mkMid`). He appears at Greed trial 10.

- **Phase I, human form:** *Gold throw* grabs the floor, turns it to gold and hurls it (parry it to reflect it). *Four punches*: fast, and only the first can be parried; a successful parry breaks the flurry and staggers him. *Ground slam* with gold shockwaves.
- **Phase II, six-armed form (below half health):** the same attacks, faster and more aggressive. *Gold volley* throws several chunks in two waves (each parryable). *Six punches*: the first two can be parried and either parry breaks the rest. *Slam* adds gold spikes erupting under Dante. *Grab*: he lunges, seizes Dante and crushes him unless Dante mashes the attack button (an on-screen prompt and meter appear; the touch attack button pulses). Rolling or jumping avoids the grab; breaking free staggers Midas. Difficulty changes how fast the escape meter fills.

`npm test` also runs `scripts/midas-test.cjs`, which checks every move fires, the parry rules, gold-chunk parrying, and both grab outcomes.

## Filippo Argenti

Argenti appears in three phases, each drawn at Dante's height with its own look and move set. All animations are 4-5 frames. The AI lives in `src/engine.js` (`ARG_M` moves, `ARG_C` combos) and the sprites in `src/sprites.js` (`AP` poses, `mkArg`).

- **Phase I, the Unnamed Demon (Wrath 5):** hooded executioner with a bandage-wrapped greatsword. Slow and heavily telegraphed: chop, slash, lunge, quake (ground waves), backstep, blood-crescent wave.
- **Phase II, Argenti (Wrath 10):** crimson cloak and dark helm. Faster, and adds charge, blink-behind, leap-slam and a three-crescent fan.
- **Phase III, Argenti in Violence:** bare-headed, with a thorn-vine sword. Fastest, and adds thorn sweep with ground spikes, a spin, thorns erupting under Dante, a five-crescent fan and a pulling chain.

Each phase picks from its own list of 5-7 combos. Moves later in a combo have shorter wind-ups, and he rests between combos. Staggering him cancels the current combo.

`npm test` runs the smoke test plus `scripts/argenti-test.cjs`, which simulates each phase and checks that every move fires.
