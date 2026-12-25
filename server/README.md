# Short codes for saves (optional)

The game can always move a save as text or as a file. With this small service it can also hand it over by a code of eight signs, such as `K7QM-4XTB`,
which is good for one day. **It is switched off**: `SAVE_SERVICE` in `src/saves.js` is empty, the page's own policy forbids it to talk to any other
address, and the game shows nothing about codes.

To switch it on, with a free Cloudflare account:

1. `cd server`, then `npx wrangler login` and `npx wrangler kv namespace create SAVES`. Put the id it prints into `wrangler.toml`.
2. `npx wrangler deploy` prints the address, for instance `https://descension-saves.example.workers.dev`.
3. Write that address into `SAVE_SERVICE` in `src/saves.js` and run `npm run build`. The page may then talk to that one address and to no other.
4. The Android app never goes online by itself. For codes on the phone, add `<uses-permission android:name="android.permission.INTERNET" />` to
   `android/app/src/main/AndroidManifest.xml`, beside the one for vibration.

What it keeps: the text of the save (progress, items, records; nothing about the person or the device) under its code, for 24 hours. It takes nothing but
Descension saves and nothing longer than 64 KB. The free plan allows 1,000 new codes a day.

Any other host will do if it answers the same way: `POST /` with the text gives `201` and the code; `GET /CODE` gives `200` and the text, or `404`.
Both need `Access-Control-Allow-Origin: *`. Tests: `scripts/saves-test.cjs` runs this very file.
