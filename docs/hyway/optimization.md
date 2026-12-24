# Making written-out code fast

The code hyway writes should do no more work than careful hand-written code. This page lists where it still does, what will replace it and when. A cost found later is added here in the pull request that finds it, and a line moves to "Done" in the one that removes it.

## Rules

- **The hyway file stays as it is.** An optimization is a better way to write out the same sentence, so every game gains from it and no author has to think of it. A new word in the language is the last resort.
- **The same play, proven.** The game's shared scenarios pass before and after in every language, and a scenario in `features/library/hyway.feature` shows the code that is written.
- **Measured.** From stage 2 on, a change here says what it gained on the benchmark below. A change that gains nothing measurable and makes the code harder to read is left out.

## What it costs today

Snake on its 20 by 20 board, measured once by hand on 2026-12-24 (Rust in release mode, TypeScript on Node 22), in nanoseconds per call:

| Snake's length | `tick`, Rust | `tick`, TypeScript | `empty cells`, Rust | `empty cells`, TypeScript |
| --- | --- | --- | --- | --- |
| 3 | 53 | 87 | 1154 | 4869 |
| 40 | 84 | 298 | 1111 | 5523 |
| 200 | 260 | 1176 | 987 | 7013 |

A tick runs once every 60 to 140 milliseconds, so none of this can be felt in snake. Placing food is the dearest step by far, and the cost of a tick grows with the snake, which it need not. Games with more state, or a solver, will feel both sooner.

## Planned

**Stage 1: with Ice slide's move to hyway.** Done, see below.

**Stage 2: straight after Ice slide, before a third game.** First a benchmark (`tools/benchmark`, run by hand and not in CI, over each game's engine), then:

| Cost | Where it shows | Instead |
| --- | --- | --- |
| Rust builds a list anew where it only changes at its ends: the snake is copied twice a tick | `tick`: `let body be snake ...`, then `set snake to next followed by body` | `push_front` and `pop_back` on the list in place. A `let` that is only read, and only before the change, borrows the part of the list it names |
| A list is built only to be handed to an export or gone through once | `empty cells`: `occupied` is collected in Rust, then collected again as `usize` | The iterator itself is handed on where the export takes one, with the numbers turned on the way |
| Every free cell is listed to pick one | `place food` | An export that picks a random free index by counting. It must draw the random once, as today, so that a seed keeps giving the same game |
| A free cell is looked for in a `Set` | TypeScript's `getUnoccupiedIndices` | An array of marks, as Rust's has |

**Stage 3: with the TypeScript output's own pass, once two games are written.**

| Cost | Where it shows | Instead |
| --- | --- | --- |
| The state is copied again for changes that depend on one another | `tick`, `eat` | Work the values out into `const`s first and build the next state once per way out |
| A list is walked with a function per item | `body.some((each) => ...)` | A plain loop inside a library export, if the benchmark shows a gain |
| `events` is an empty list for every transition that reports nothing this time | `tick` on a paused game | One frozen empty list |

**Stage 4: with the renderers, when hyway writes them.** This is the work around the game, not in it.

| Cost | Where it shows | Instead |
| --- | --- | --- |
| A snapshot copies every list, and a renderer asks for two per tick | `snapshot()`, `ui/app.ts` | A snapshot made once per change and read by everyone, with read-only lists that need no copy |
| Rust's `food` crosses as a list to read one point, and a choice as a new text each time | `ui/engine-rust.ts`, `rust/src/wasm.rs` | One flat array per snapshot, with a choice as its place among its words, as events already cross |
| A renderer draws everything again each tick | `ui/dom-*` | Draw what the events say has changed |

## Done

- **A search is a library export.** Written as plain logic, Ice slide's solver would copy its queue and its marks at every step. `shortest steps` keeps them in arrays it changes in place, and Ice slide's `solve` calls it as fast as the search it replaced (TypeScript: about 0.1 ms on the default board, under 2 ms on the largest).
- **Changes that do not depend on one another are made at once.** TypeScript copied the state once per `set` or `add`; a run of them that neither read nor repeat one another is now one copy (`game = { ...game, score: ..., foodEaten: ..., food: null };`).
- **Events cross from Rust as one flat array of numbers.** With `reports: events` an engine hands over one `Float64Array` per call, with no text and no JSON. Events are left out, and cost nothing, unless the game's `## Engine` asks for them.
