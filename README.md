# BNB Dash

![BNB Dash starting grid](docs/bnb-dash.jpg)

A static React, TypeScript, Vite, Tailwind and Canvas racer. One Shanghai lap, eight questions, three rivals. Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Use `npm test` for the race tests and `npm run build` to type-check and generate `dist/`. Preview with `npm run preview`. A production visit over HTTPS or localhost caches the game for offline replay.

## Race and share

Select **Start Race** to play solo. Tap either half of the track, swipe, or press Left/Right or A/D. After finishing, **Challenge a Friend** copies a link that includes the seed, category, result and steering replay. The cyan ghost shows the friend's run without affecting the three AI standings. Missing or invalid replays still load the seed, with no claimed score or time.

The ghost stores two URL-safe characters per steering change, sampled by track distance. Above 64 changes, it keeps the decisive switches for each gate. Challenges are public, editable links, so use a nickname. Splits and scores are recomputed locally to validate replays.

**Share on X** opens a prefilled post with a challenge link. Copy or download the 1200×675 PNG score card and attach it in the composer. Supported phones can also share the image directly.

## Edit the questions

Open [src/data/questions.ts](src/data/questions.ts). Copy an entry, choose an existing category and a unique ID, and write a short prompt and two answers. Set `correct` to `0` for the first or `1` for the second. Add one sentence explaining the answer, a source, date and, if available, a primary URL. A “Reviewed” date records when the reference was checked. For dated metrics, distinguish the end of the data period from the report publication date.

The 25 main questions supply All Mix. Three bonus questions per topic let filtered races use eight distinct gates. If expanding the starter bank, update the count checks in [the tests](test/race.test.mjs). Shared URLs reproduce questions, shuffled lanes and rivals for the same bank version. Changing the bank or ordering can change older challenges.

Optionally run `npm run metrics` before building to refresh a dated BSC snapshot from DeFiLlama. The three requests share a three-second timeout. Any failure keeps the last valid snapshot. With no snapshot the game uses static educational questions and omits figures. No API keys or per-player requests are needed.

## Deploy to Vercel Hobby

1. Push the project to GitHub and [import this repository in Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2FStefano-Cintioli%2FBNB-Data-Race).
2. Choose **Deploy** with the Vite defaults (`npm run build`, output `dist`). The Vite build includes an offline worker and uses Vercel’s system hostname to set the social image URL. No backend, user account system or application secrets are needed.

For other static hosts, set `VITE_SITE_URL` or `SITE_URL` to the public origin before building. The canonical URL, Open Graph URL and social images all use that origin.

The [BNB Chain wordmark and symbol](https://github.com/bnb-chain/bnb-chain.github.io/blob/main/docs/assets/logo.svg) come from its documentation. The track uses a scaled [Shanghai International Circuit outline](https://github.com/bacinger/f1-circuits/blob/master/circuits/cn-2004.geojson) by Tomislav Bacinger ([MIT](public/circuit-license.txt)). The night setting, racing speeds and bends are arcade interpretations.

Community-built educational game. Not financial advice.
