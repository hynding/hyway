# Making written-out code fast

The code hyway writes should do no more work than careful hand-written code. This page lists where it still does, what will replace it and when. A cost found later is added here in the pull request that finds it, and a line moves to "Done" in the one that removes it.

## Rules

- **The hyway file stays as it is.** An optimization is a better way to write out the same sentence, so every game gains from it and no author has to think of it. A new word in the language is the last resort.
- **The same play, proven.** The game's shared scenarios pass before and after in every language, and a scenario in `features/library/hyway-optimization.feature` shows the code that is written, and one that it is not where it would be wrong.
- **Measured.** A change here says what it gained on the benchmark below. A change that gains nothing measurable and makes the code harder to read is left out.

## What it costs today

Stage 3, measured with [`tools/benchmark`](../../tools/benchmark/README.md) on 2026-12-26 (TypeScript on Node 22), before and after, in nanoseconds per call. Each number is the lower of two runs on the same machine, taken in turns.

| Call | TypeScript before | TypeScript now |
| --- | --- | --- |
| Snake: `tick`, length 3 | 124 | 92 |
| Snake: `tick`, length 40 | 366 | 238 |
| Snake: `tick`, length 200 | 1696 | 843 |
| Snake: a `tick` that eats | 5114 | 4149 |

Ice slide's code did not change, and neither did Rust's. That machine was slower on the day than the one below, so compare the columns of one table only.

Stage 2, measured the same way on 2026-12-25 (Rust in release mode):

| Call | Rust before | Rust now | TypeScript before | TypeScript now |
| --- | --- | --- | --- | --- |
| Snake: `tick`, length 3 | 60 | 26 | 103 | 97 |
| Snake: `tick`, length 40 | 87 | 34 | 295 | 290 |
| Snake: `tick`, length 200 | 231 | 94 | 1514 | 1226 |
| Snake: a `tick` that eats | 1308 | 463 | 16412 | 4031 |
| Ice slide: `new game` | 14611 | 14260 | 46447 | 48768 |
| Ice slide: `slide` | 69 | 67 | 332 | 441 |
| Ice slide: `solution` | 6233 | 6191 | 32704 | 40760 |

Stage 2 did not touch Ice slide's code nor TypeScript's plain `tick`, so what differs there is the measuring: TypeScript's numbers are only good to about a third. A tick runs once every 60 to 140 milliseconds, so none of this can be felt in snake; games with more state, or a solver, will feel it sooner. What is left grows with the snake: TypeScript copies it once every tick, since a state it handed out never changes, and both languages search it.

## Planned

**Stages 1 to 3: with Ice slide's move to hyway, and straight after.** Done, see below.

**Next: what the last five games showed.** These came with 2048, Shepherd, Queue sort, Runner and Match tile group. None has been measured yet, so the first step is to add those games to the benchmark; a cost that does not show there moves to "Tried and left out".

| Cost | Where it shows | Instead |
| --- | --- | --- |
| A search copies the whole state for every step it tries | Queue sort's `solution` copies the queues for each pour, Match tile group's `can swap` copies the rows for each pair | Make the step, look, and take it back, on one copy |
| Every possible step is made as a list before one is picked | Queue sort's allowed pours: an object for each pair of queues | Go through the pairs and keep only the allowed ones |
| A check looks at everything when only a part changed | Match tile group looks at the whole board for each swap it tries, and at a swap once to allow it and again to make it | Look only at the lines and boxes through the swapped cells, and keep what the check found |
| TypeScript copies the state for each change of a transition with many | Runner's `tick`, 60 times a second | One copy at the start of the transition, changed in place until it is given |
| Rust clones what it could lend or hand over | Lists joined by `followed by`, the checked options, the cells of a clear event | Hand over a list nothing reads later, lend the rest |
| `0 up to n` is a list before it is gone through | TypeScript's searches over places | A counting loop |

**Stage 4: with the renderers, when hyway writes them.** This is the work around the game, not in it.

| Cost | Where it shows | Instead |
| --- | --- | --- |
| A snapshot copies every list, and a renderer asks for two per tick | `snapshot()`, `ui/app.ts` | A snapshot made once per change and read by everyone, with read-only lists that need no copy |
| Rust's `food` crosses as a list to read one point, and a choice as a new text each time | `ui/engine-rust.ts`, `rust/src/wasm.rs` | One flat array per snapshot, with a choice as its place among its words, as events already cross |
| A renderer draws everything again each tick | `ui/dom-*` | Draw what the events say has changed |

## Tried and left out

Stage 3 planned these for TypeScript. Each was written by hand into snake (and the loop into Ice slide too), measured, and left out because it gained too little for what it does to the code.

| Tried | What it gained |
| --- | --- |
| The next state built once per way out of `eat`, with its values worked out first, in place of two copies | Nothing that can be told from noise: the state has nine fields, and the list in it is what costs |
| A plain loop in place of `some` with a function per item | About a tenth of a `tick`, and nothing in Ice slide, whose lists are short |
| One frozen empty list of events for a transition that reports nothing | Nothing: a `tick` of a paused game takes about 10 nanoseconds either way |

Try them again if a game keeps a state of many more fields, or searches lists of hundreds.

## Done

- **TypeScript copies a list once to put an item before the start of it.** `set snake to next followed by body`, where `body` is the snake or all but its last item, sliced the snake and then spread the slice. A name for the start of one of the state's lists that is only searched and then put back is now its length, as in Rust, and `getPrependedItems` makes the new list at its full size and fills it in one pass. Any other use of the name, or a change to the field meanwhile, makes the list as before.

- **Rust changes the ends of a list in place.** `set snake to next followed by snake`, and `... followed by snake without its last`, are `push_front` and `pop_back` on a field Rust keeps in a `VecDeque`. A `let` that names all of such a field or all but its last item, is only searched, and is then put back behind a new first item is not a list at all but a length (`body_length`): the search looks at that much of the field and the change drops the rest. The snake was copied twice a tick and is now not copied. Any other use of the name, or a change to the field before it is put back, makes the list anew as before.
- **A list gone through once is not collected.** Where a wrapping says the Rust export takes an input as `impl IntoIterator<...>`, a list made for it is handed on as an iterator, with its numbers turned on the way. A `let` in between stays one when only the next sentence reads it.
- **A free cell is picked by counting.** `random unoccupied index` marks what is occupied, counts what is left and draws the random once, so a seed gives the same game as when snake listed its empty cells and picked one.
- **TypeScript's `getUnoccupiedIndices` keeps an array of marks** in place of a `Set`, as Rust's does.
- **A search is a library export.** Written as plain logic, Ice slide's solver would copy its queue and its marks at every step. `shortest steps` keeps them in arrays it changes in place, and Ice slide's `solve` calls it as fast as the search it replaced (TypeScript: about 0.1 ms on the default board, under 2 ms on the largest).
- **Changes that do not depend on one another are made at once.** TypeScript copied the state once per `set` or `add`; a run of them that neither read nor repeat one another is now one copy (`game = { ...game, score: ..., foodEaten: ..., food: null };`).
- **Rust changes a number in place** where a field is set from itself (`self.score += points`), goes through a list and its places at once (`iter().enumerate()`), and clones a list only where something later still reads it.
- **Events cross from Rust as one flat array of numbers.** With `reports: events` an engine hands over one `Float64Array` per call, with no text and no JSON. Events are left out, and cost nothing, unless the game's `## Engine` asks for them.
