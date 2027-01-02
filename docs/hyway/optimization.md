# Making written-out code fast

The code hyway writes should do no more work than careful hand-written code. This page lists where it still does, what will replace it and when. A cost found later is added here in the pull request that finds it, and a line moves to "Done" in the one that removes it.

## Rules

- **The hyway file stays as it is.** An optimization is a better way to write out the same sentence, so every game gains from it and no author has to think of it. A new word in the language is the last resort.
- **The same play, proven.** The game's shared scenarios pass before and after in every language, and a scenario in `features/library/hyway-optimization.feature` shows the code that is written, and one that it is not where it would be wrong.
- **Measured.** A change here says what it gained on the benchmark below. A change that gains nothing measurable and makes the code harder to read is left out.

## What it costs today

All seven games, measured with [`tools/benchmark`](../../tools/benchmark/README.md) on 2026-12-28 (Rust in release mode, TypeScript on Node 22), before and after the last five games' costs were dealt with, in nanoseconds per call. Each number is the lower of two runs on the same machine, taken in turns.

| Call | Rust before | Rust now | TypeScript before | TypeScript now |
| --- | --- | --- | --- | --- |
| Snake: `tick`, length 3 | 28 | 26 | 94 | 75 |
| Snake: `tick`, length 40 | 40 | 41 | 257 | 200 |
| Snake: `tick`, length 200 | 110 | 104 | 815 | 655 |
| Snake: a `tick` that eats | 436 | 531 | 3762 | 3439 |
| Ice slide: `new game` | 14870 | 16627 | 43796 | 40067 |
| Ice slide: `slide` | 66 | 60 | 243 | 226 |
| Ice slide: `solution` | 5978 | 5638 | 25010 | 24880 |
| 2048: `move` | 849 | 806 | 2395 | 2147 |
| Runner: `tick` | 60 | 67 | 531 | 490 |
| Queue sort: `new game` | 37970 | 37215 | 145382 | 68597 |
| Queue sort: `pour`, `undo` | 491 | 374 | 4046 | 1599 |
| Queue sort: `solution` | 22248 | 19183 | 130790 | 64158 |
| Match tile group: `new game` | 24327 | 10506 | 158751 | 26183 |
| Match tile group: `swap` | 13303 | 6570 | 227649 | 35079 |
| Match tile group: `can swap`, when none can | 51806 | 3908 | 752491 | 32683 |
| Shepherd: `new game` | 685 | 613 | 4692 | 3166 |
| Shepherd: `sort` | 458569 | 356125 | 1332478 | 1254599 |

Only Queue sort, Match tile group and Shepherd's `new game` changed by more than the measuring does. The TypeScript that people wrote before these five games moved to hyway took, on the same machine earlier that day, 3842 for 2048's `move`, 502 for Runner's `tick`, 121344, 4271 and 118662 for Queue sort's three lines, 119830, 54129 and 384274 for Match tile group's, and 5718 and 1638534 for Shepherd's.

What sifting a list while it is made and lending in place of cloning gained, measured the same way on 2026-12-30. That machine was slower than the one above, so compare the columns of this table only. The games that are not here did not change by more than the measuring does.

| Call | Rust before | Rust now | TypeScript before | TypeScript now |
| --- | --- | --- | --- | --- |
| Queue sort: `new game` | 40845 | 33632 | 78261 | 65342 |
| Queue sort: `pour`, `undo` | 539 | 456 | 1620 | 1148 |
| Queue sort: `solution` | 25921 | 21560 | 63459 | 50133 |
| Match tile group: `swap` | 9193 | 6144 | 32664 | 34262 |

What a renderer waits for when it asks the Rust game for a snapshot, WebAssembly and `ui/engine-rust.ts` together, measured on Node 22 on 2026-12-30 with a middle one of seven rounds, the lower of two runs. Before, each value crossed on its own:

| Snapshot of | Before | Now |
| --- | --- | --- |
| Snake | 2688 | 2064 |
| Ice slide | 7469 | 2102 |
| 2048 | 2463 | 2218 |
| Runner | 3492 | 2059 |
| Queue sort | 3895 | 2235 |
| Match tile group | 17648 | 11700 |
| Shepherd | 12848 | 5626 |

About 1700 of each is JavaScript copying one array out of WebAssembly's memory, however short it is, so a value more or less in the snapshot costs next to nothing.

Stage 3, measured the same way on 2026-12-26:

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

Nothing is planned now. Stages 1 to 3 (the games' logic) and stage 4 (what is around it: snapshots, pages and boards) are done or left out, see below. A cost found later goes here.

Inner circle, the first game written in hyway from the start, came after those tables. Its `tick` with every ball in the arena takes 171 ns in Rust and 812 in TypeScript (2026-12-31, a slower machine than the first table's), out of the 16 million it has. Two costs showed in its written-out code when it came, and calls inside calls brought a third, all to be taken up with the next change to the writers that a game can feel:

- **A list made only to take its first.** `let _met_ be those _other_ in balls where ...` followed by `first of met` gathers every match, since nothing says "the first of those".
- **A function called twice in one transition.** `emit collect with worth` and `add worth to score` each work `worth` out, though nothing it reads changed in between. A `let` in the `.hyway` file avoids it, but the writer could see it.
- **Lists of events made in every frame.** On a steady clock, `tickTimes` makes a list per tick and one of them all, though nearly every tick reports nothing. That is a few short lists 60 times a second, not measured yet. Measure it with the next steady game that reports events, and reuse one empty list if it shows.
- **A wide whole number used as a number with a fraction, in Rust.** `f64::from(u32::try_from(self.rows).expect(...))` checks that the number fits in 32 bits each time it is read, for a `usize`, `i64` or `u64`, even one that is a constant. It is one comparison, and a field kept in `u32` or `i32` by its `rust:` key has none. Constants could be checked while the code is written. No game says this yet.
- **An end of a list that is made in the same line.** `first of (those ... where ...)` gathers every match before it reads one, as the `let` before it did, and `last of (those ... where ...)` does so too. TypeScript lists what `length of (those ... where ...)` counts, where Rust only counts. No game says these yet.

## Tried and left out

Stage 3 planned these for TypeScript. Each was written by hand into snake (and the loop into Ice slide too), measured, and left out because it gained too little for what it does to the code.

| Tried | What it gained |
| --- | --- |
| The next state built once per way out of `eat`, with its values worked out first, in place of two copies | Nothing that can be told from noise: the state has nine fields, and the list in it is what costs |
| A plain loop in place of `some` with a function per item | About a tenth of a `tick`, and nothing in Ice slide, whose lists are short |
| One frozen empty list of events for a transition that reports nothing | Nothing: a `tick` of a paused game takes about 10 nanoseconds either way |

The last five games added these:

| Tried or looked at | What it gained |
| --- | --- |
| One copy of the state at the start of Runner's `tick`, changed in place until it is given, in place of a copy per change | About a tenth of a `tick`, which takes half a microsecond 60 times a second |
| Queue sort's `solution` making and taking back each pour on one copy of its queues | Not tried: moving the items is under a fiftieth of the time, since only the two queues of a pour are copied |

Sifting and lending added these:

| Tried or looked at | What it gained |
| --- | --- |
| `std::mem::take` in place of a clone, where a list of the state is kept under a name and then emptied (2048's `slide`) | Nothing that can be told from noise |
| The lanes of a new Match tile group game moved into the state in place of cloned | Nothing that can be told from noise |
| Match tile group's drops joined from slices in place of clones | About a fiftieth of a `swap` |
| The checked options and the cells of a clear event | Not tried: one short list each, once per game and once per clear |
| A list made of two others (`onto items followed by kept`) filled in one go in TypeScript | About a twentieth of Queue sort's `solution` |

Stage 4 had planned these for the pages. Measured in Chromium, working out a whole scene takes 11 microseconds at most, but for one a game (below), where drawing it on a canvas took up to 10 milliseconds, so the drawing was dealt with and these were left out:

| Looked at | What it could gain |
| --- | --- |
| What reads nothing that changes, such as the floor, worked out once per game | At most 5 microseconds a tick in snake, whose floor is 400 pictures |
| A page's own values that take no inputs, such as Queue sort's `rows` and `columns`, worked out once per scene | At most 3 microseconds an action, which is the whole scene |
| The lists of an event laid out by cell in Match tile group, in place of a search per cell | At most 3 microseconds an event. The scene that deals a new game takes 150, once a game |
| The canvas's still pictures on a canvas of their own under those that move | Little once pictures are drawn from copies (below): at most 1 millisecond of a tick in snake, which comes every 60 at the fastest |

Try them again if a game keeps a state of many more fields, searches lists of hundreds, or shows thousands of pictures.

## Done

- **The canvas paints a scene once a frame.** While a picture moved by itself, a scene that a steady clock drew in the same frame was painted twice, once as it came and once for the motion. `createCanvasBoard` now leaves it to the frame that is on its way.
- **The canvas draws a picture from a copy of it.** A browser works an SVG file out anew each time it is drawn. `createCanvasBoard` copies a picture to pixels the second time it is drawn alike, and lets go of the copy once a frame goes without it. A copy of a still picture lies as far between the pixels as the picture does, so it is as sharp as the file. Milliseconds to draw a whole scene, in Chromium without a graphics card on 2026-12-30: Match tile group 9.9 before and 1.4 now, Snake 2.6 and 1.5, Queue sort 1.8 and 0.3, Ice slide 1.4 and 0.7, Shepherd 1.2 and 0.2; a frame of Runner in play 1.3 and 0.4. 2048 takes about 0.25 either way. Match tile group's tiles breathe, so it draws a scene in every frame.
- **Runner's written page takes less of each frame than the one people wrote, and none while nothing moves.** Measured in Chromium over 290 frames of play: the script of a frame went from 366 to 302 microseconds on the elements board and from 647 to 514 on the canvas, and the whole frame from 1.5 to 1.2 and from 8.2 to 7.1 milliseconds. Its clock stands still on the start, pause and game over screens, where the old page drew 60 times a second.
- **A snapshot crosses from Rust as one flat array.** The bindings had a method per value, and each list, shape and choice was an array or a text of its own to copy out of WebAssembly's memory. `snapshot()` now lays them all out one after another, as events are, and the engine reads them back in the same order.
- **A snapshot lends the game's lists.** The engine over TypeScript copied every list for every snapshot. A state is never changed once it is made, so the renderer now reads the state's own lists, and `Snapshot` marks them `readonly` so that it cannot change them.
- **A list is sifted while it is made.** Lists of which each is made from the one before it and read nowhere else are one loop in TypeScript, and one chain of iterators in Rust that nothing collects on the way. A search in a run of numbers no longer lists them. Queue sort's solver tried each pair of queues, kept them all, and went through them again to find the few that pour.
- **Rust lends a field and hands over a list.** `let cells be cells of lane` borrows where it cloned, which was a third of Match tile group's `swap`; what a call has just made gives up its items; and a list that nothing reads later is moved into the one it is joined to.
- **A written page takes one snapshot per change, and the elements board touches only what changed.** Snake's page read two snapshots a tick and built every picture of the board anew. `startGamePage` takes one after each action and hands it to everything that shows it, and `createElementBoard` compares each picture with the one before it and leaves an image that is the same alone. 2048, Ice slide, Queue sort, Shepherd and Match tile group gain the same, and their moving pictures on the elements board are left to the browser's own animations.
- **A swap is tried on the cells it touches.** Match tile group copied the board for each pair of neighbours and looked for a line or box all over it. The library's `equal box swap` swaps on one copy, looks only at the boxes through the two cells, and swaps back. The game says it in one sentence, so its hyway file lost three items too.
- **TypeScript counts without `Array.from`.** `each _place_ in 0 up to count as value` is `getCountedItems(count, (place) => value)`, which fills a list in a counting loop. `Array.from({ length })` makes the same list and takes two to three times as long. Rust goes through the range itself.
- **TypeScript's grid searches make a point only for what they find.** `equal box`, `equal box points`, `matching points` and `grid points` count through columns and rows.
- **TypeScript copies a list once to put an item before the start of it.** `set snake to next followed by body`, where `body` is the snake or all but its last item, sliced the snake and then spread the slice. A name for the start of one of the state's lists that is only searched and then put back is now its length, as in Rust, and `getPrependedItems` makes the new list at its full size and fills it in one pass. Any other use of the name, or a change to the field meanwhile, makes the list as before.

- **Rust changes the ends of a list in place.** `set snake to next followed by snake`, and `... followed by snake without its last`, are `push_front` and `pop_back` on a field Rust keeps in a `VecDeque`. A `let` that names all of such a field or all but its last item, is only searched, and is then put back behind a new first item is not a list at all but a length (`body_length`): the search looks at that much of the field and the change drops the rest. The snake was copied twice a tick and is now not copied. Any other use of the name, or a change to the field before it is put back, makes the list anew as before.
- **A list gone through once is not collected.** Where a wrapping says the Rust export takes an input as `impl IntoIterator<...>`, a list made for it is handed on as an iterator, with its numbers turned on the way. A `let` in between stays one when only the next sentence reads it.
- **A free cell is picked by counting.** `random unoccupied index` marks what is occupied, counts what is left and draws the random once, so a seed gives the same game as when snake listed its empty cells and picked one.
- **TypeScript's `getUnoccupiedIndices` keeps an array of marks** in place of a `Set`, as Rust's does.
- **A search is a library export.** Written as plain logic, Ice slide's solver would copy its queue and its marks at every step. `shortest steps` keeps them in arrays it changes in place, and Ice slide's `solve` calls it as fast as the search it replaced (TypeScript: about 0.1 ms on the default board, under 2 ms on the largest).
- **Changes that do not depend on one another are made at once.** TypeScript copied the state once per `set` or `add`; a run of them that neither read nor repeat one another is now one copy (`game = { ...game, score: ..., foodEaten: ..., food: null };`).
- **Rust changes a number in place** where a field is set from itself (`self.score += points`), goes through a list and its places at once (`iter().enumerate()`), and clones a list only where something later still reads it.
- **Events cross from Rust as one flat array of numbers.** With `reports: events` an engine hands over one `Float64Array` per call, with no text and no JSON. Events are left out, and cost nothing, unless the game's `## Engine` asks for them.
