# Parity check

Plays every game on its TypeScript engine and on its Rust one (WebAssembly) at once and compares them, so that a difference between the two, or in what carries a Rust game into a page (`rust/src/wasm.rs`, `ui/engine-rust.ts`, the pages' `rust.ts`), fails CI. The scenarios are in `features/tools/engine-parity.feature` (tag `@parity`).

- **Engines**: thousands of random actions, over the options the Rust class takes, comparing each answer and snapshot. It runs in Node, on the same engine adapters the pages use.
- **Pages**: both pages of a game, in each renderer, in Chromium. The same random keys, clicks and settings are made on both, and their words, icons and boards are compared after each. A canvas is compared by its pixels, less the few that smoothed edges change.

Both engines get the same random numbers. A Rust engine is seeded with the page's time, which stands still at a known moment. A TypeScript one is handed `Math.random` when its game is made, and gets a new generator like `hyway-core`'s `SeededRng` (`src/getSplitMixRandom.mjs`), seeded with that same time. That holds for every game a page starts, new settings included. So a game must draw its random numbers in the same order in both languages. Fractions are compared to 12 digits, since the two languages may round the last one of a logarithm differently (Shepherd's stray score does).

What random play does not reach: a won 2048 or Snake.

## Run it

Build the library and the games first, with their WebAssembly (see `games/README.md`), and again after each change to them.

```sh
cd tools/parity && npm install && npm test
npx cucumber-js --name "snake"     # one game
```

It uses the Chromium that Playwright finds; `npx playwright install --only-shell chromium` installs it.

## Adding a game

1. How its engines are played: an entry in `src/ENGINE_PLAYERS.mjs`.
2. What a player does on its page: an entry in `src/PAGE_PLAYERS.mjs`.
3. A row for its engines and one per renderer in the feature's examples.
