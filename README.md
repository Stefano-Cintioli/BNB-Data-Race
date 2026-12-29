# BNB Dash

![BNB Dash starting grid](docs/bnb-dash.jpg)

A static React, TypeScript, Vite, Tailwind and Canvas racer. One Shanghai lap, eight questions, three rivals. Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Use `npm test` for the race tests and `npm run build` to type-check and generate `dist/`. Preview with `npm run preview`. A production visit over HTTPS or localhost caches the game for offline replay.

## Race and share

Choose **Start** for a new solo lap or **Daily Race** for the same All Mix course as everyone else that day. It resets at 00:00 UTC (21:00 in Argentina). Tap either half of the track, swipe, or press Left/Right or A/D. A three-second steering tip appears on the first drive. Mobile audio starts muted. Use the speaker to enable it. Press Esc or use the pause button for a break.

Correct answers award 100 points and a boost. Consecutive hits raise the multiplier to 2×. From gate three, switch from the wrong lane to the correct one in the blue final 0.6 seconds for a 50-point near miss and an extra speed kick on the way out. A wrong answer breaks the streak and costs 1.13 seconds against neutral pace. The first five gates give you 5.1 seconds each. The final lap cue signals three quicker windows of about 4.78, 4.50 and 4.25 seconds. See the [seven-game benchmark and performance comparison](docs/benchmark.md).

**Race Again** draws a fresh solo course or retries the same daily or friend challenge. Personal bests use points, then time, and stay in local storage by category or UTC date. Blocked storage falls back to memory for the tab. **Challenge a Friend** copies the seed, category, result and steering replay. The cyan ghost races independently of the three AI cars. The gap compares both cars at the same spot on track. Earlier ghost links keep the original pacing and boosts for both drivers. Finish time decides the ghost race, with points breaking ties. Missing or invalid replays keep the seed and hide the claimed result.

The ghost stores two URL-safe characters per steering change, sampled by track distance. Above 64 changes, it keeps the decisive switches for each gate and bonus window. Results are recomputed locally. These are editable public links, so use a nickname. **Share on X** opens a prefilled post. The 1200×675 PNG includes a QR code with the full link. Copy or download the image and attach it to the post. Supported phones can also share the image directly.

## Make a custom challenge

Open **All Mix** on the grid or **Challenge a Friend** in results, then **Create a challenge**. Enter up to five questions with two choices each and mark the correct answers. These questions come first and carry a player attribution. All Mix fills the remaining gates. The link contains the questions and answers, so keep them public.

The editor and link reader share [validation rules](src/custom.ts). The limits are 64 characters per prompt and 18 per answer, counted in UTF-16 units. Plain text only, without URLs, spelled-out web addresses, handles or markup. Compressed questions have a 1,200-character URL budget and a 2,048-byte decoded limit. Invalid data falls back to the built-in questions. No server stores challenges.

## Edit the questions

Open [src/data/questions.ts](src/data/questions.ts). Copy an entry, choose an existing category and a unique ID, and write a short prompt and two answers. Set `correct` to `0` for the first or `1` for the second. Add one sentence explaining the answer, a source, date and, if available, a primary URL. A “Reviewed” date records when the reference was checked. For dated metrics, distinguish the end of the data period from the report publication date.

The 25 main questions supply All Mix. Three bonus questions per topic let filtered races use eight distinct gates. If expanding the starter bank, update the count checks in [the tests](test/race.test.mjs). Shared URLs reproduce questions, shuffled lanes and rivals for the same bank version. Changing the bank or ordering can change older challenges.

Optionally run `npm run metrics` before building to refresh a dated BSC snapshot from DeFiLlama. The three requests share a three-second timeout. Any failure keeps the last valid snapshot. With no snapshot the game uses static educational questions and omits figures. No API keys or per-player requests are needed.

## Deploy to Vercel Hobby

1. Push the project to GitHub and [import this repository in Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2FStefano-Cintioli%2FBNB-Data-Race).
2. Choose **Deploy** with the Vite defaults (`npm run build`, output `dist`). The Vite build includes an offline worker and uses Vercel’s system hostname to set the social image URL. No backend, user account system or application secrets are needed.

For other static hosts, set `VITE_SITE_URL` or `SITE_URL` to the public origin before building. The canonical URL, Open Graph URL and social images all use that origin.

The [BNB Chain wordmark and symbol](https://github.com/bnb-chain/bnb-chain.github.io/blob/main/docs/assets/logo.svg) come from its documentation. The track uses a scaled [Shanghai International Circuit outline](https://github.com/bacinger/f1-circuits/blob/master/circuits/cn-2004.geojson) by Tomislav Bacinger ([MIT](public/circuit-license.txt)). The night setting, racing speeds and bends are arcade interpretations.

Unofficial community project. Educational only. Not financial advice.
