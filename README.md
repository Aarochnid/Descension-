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

## Website and downloads

The Cloudflare Pages site is built from `site/`. It provides links to the Windows and Android installers in the GitHub Releases page, plus a browser-playable version at `/play/`. Build the game pages with `npm run build`, then deploy with:

```sh
npx wrangler pages deploy site --project-name descension --branch main
```

Installer uploads are managed as GitHub release assets; update the links on the download page when publishing a new release.

## Descent structure

The game has nine circles with ten trials each. Trials 5 and 10 hold the circle bosses. The revised roster follows the current design:

- Limbo: Homer, then Virgil. Defeating Virgil unlocks two saved, randomized visits in each later circle.
- Lust: Cleopatra, then Minos.
- Gluttony: Cerberus in two forms; the second can feed on the flesh floor to regenerate, but Dante can interrupt it.
- Greed: Plutus, then Midas. Midas gains four extra arms at half health and fires a slowing golden curse.
- Wrath: the Unnamed Demon, then Filippo Argenti.
- Heresy: Megaera, then Tisiphone and Alecto as a paired fight.
- Violence: the Minotaur, then the Centaur; Argenti takes over when the Centaur reaches half health.
- Fraud: Geryon, then Malacoda.
- Treachery: Antaeus, then Lucifer, who transforms at half health.
