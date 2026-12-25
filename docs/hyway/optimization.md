# Making written-out code fast

The code hyway writes should do no more work than careful hand-written code. This page lists where it still does, what will replace it and when. A cost found later is added here in the pull request that finds it, and a line moves to "Done" in the one that removes it.

## Rules

- **The hyway file stays as it is.** An optimization is a better way to write out the same sentence, so every game gains from it and no author has to think of it. A new word in the language is the last resort.
- **The same play, proven.** The game's shared scenarios pass before and after in every language, and a scenario in `features/library/hyway-optimization.feature` shows the code that is written, and one that it is not where it would be wrong.
- **Measured.** A change here says what it gained on the benchmark below. A change that gains nothing measurable and makes the code harder to read is left out.

## What it costs today

Measured with [`tools/benchmark`](../../tools/benchmark/README.md) on 2026-12-25 (Rust in release mode, TypeScript on Node 22), before and after stage 2, in nanoseconds per call. Each number is the lower of two runs on the same machine.

| Call | Rust before | Rust now | TypeScript before | TypeScript now |
| --- | --- | --- | --- | --- |
| Snake: `tick`, length 3 | 60 | 26 | 103 | 97 |
| Snake: `tick`, length 40 | 87 | 34 | 295 | 290 |
| Snake: `tick`, length 200 | 231 | 94 | 1514 | 1226 |
| Snake: a `tick` that eats | 1308 | 463 | 16412 | 4031 |
| Ice slide: `new game` | 14611 | 14260 | 46447 | 48768 |
| Ice slide: `slide` | 69 | 67 | 332 | 441 |
| Ice slide: `solution` | 6233 | 6191 | 32704 | 40760 |

Stage 2 did not touch Ice slide's code nor TypeScript's plain `tick`, so what differs there is the measuring: TypeScript's numbers are only good to about a third. A tick runs once every 60 to 140 milliseconds, so none of this can be felt in snake; games with more state, or a solver, will feel it sooner. What is left grows with the snake: TypeScript copies it every tick, and both languages search it.

## Planned

**Stages 1 and 2: with Ice slide's move to hyway, and straight after.** Done, see below.

**Stage 3: with the TypeScript output's own pass, before a third game.**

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

- **Rust changes the ends of a list in place.** `set snake to next followed by snake`, and `... followed by snake without its last`, are `push_front` and `pop_back` on a field Rust keeps in a `VecDeque`. A `let` that names all of such a field or all but its last item, is only searched, and is then put back behind a new first item is not a list at all but a length (`body_length`): the search looks at that much of the field and the change drops the rest. The snake was copied twice a tick and is now not copied. Any other use of the name, or a change to the field before it is put back, makes the list anew as before.
- **A list gone through once is not collected.** Where a wrapping says the Rust export takes an input as `impl IntoIterator<...>`, a list made for it is handed on as an iterator, with its numbers turned on the way. A `let` in between stays one when only the next sentence reads it.
- **A free cell is picked by counting.** `random unoccupied index` marks what is occupied, counts what is left and draws the random once, so a seed gives the same game as when snake listed its empty cells and picked one.
- **TypeScript's `getUnoccupiedIndices` keeps an array of marks** in place of a `Set`, as Rust's does.
- **A search is a library export.** Written as plain logic, Ice slide's solver would copy its queue and its marks at every step. `shortest steps` keeps them in arrays it changes in place, and Ice slide's `solve` calls it as fast as the search it replaced (TypeScript: about 0.1 ms on the default board, under 2 ms on the largest).
- **Changes that do not depend on one another are made at once.** TypeScript copied the state once per `set` or `add`; a run of them that neither read nor repeat one another is now one copy (`game = { ...game, score: ..., foodEaten: ..., food: null };`).
- **Events cross from Rust as one flat array of numbers.** With `reports: events` an engine hands over one `Float64Array` per call, with no text and no JSON. Events are left out, and cost nothing, unless the game's `## Engine` asks for them.
