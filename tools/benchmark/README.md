# Benchmark

How long the games written in hyway take in nanoseconds per call: the same calls of the TypeScript and the Rust game, for all seven. It is run by hand and not in CI, since a shared machine measures too unevenly to fail a build on.

```sh
cd games && npm install                                      # once; the games import hyway from there
cd tools/benchmark/typescript && npm install && npm run benchmark
cd tools/benchmark/rust && cargo run --release
```

To measure only the lines that start with some text, add it: `npm run benchmark -- "queue sort"`, `cargo run --release -- "queue sort"`.

Each line is the middle one of seven rounds of 200 ms. Compare a change with the commit before it on the same machine, one right after the other and twice over; differences under about a fifth are noise.

| Line | What is measured |
| --- | --- |
| `snake: tick, length n` | A tick that only moves, on a board of 400 cells in one row that wraps |
| `snake: tick that eats` | The average over a game in which every tick eats, from a snake of 3 to a full board |
| `ice slide: new game` | A level of the default size made and checked, over many seeds. The languages' seeds differ, so compare a language with itself |
| `ice slide: slide`, `ice slide: solution` | One slide, and a whole solution, on one level that both languages share |
| `2048: move` | The average of a move each way on one board where every direction moves something |
| `runner: tick` | The average over whole runs, with an action every ten ticks until something hits the player |
| `queue sort: new game`, `match tile group: new game`, `shepherd: new game` | A game of the default size, over many seeds |
| `queue sort: pour, undo` | The average of a pour into an empty queue and taking it back |
| `queue sort: solution` | A whole solution of one deal that both languages share |
| `match tile group: swap` | One swap that lines up a match, with whatever its refills line up |
| `match tile group: can swap, stuck` | Whether any swap is possible on a board where none is, so that each has to be tried |
| `shepherd: sort` | One answer of the shepherd, who grows both forests for it |
| `inner circle: tick, 10 balls` | The average over whole games with every ball in the arena, whose player goes after each spot |

The game logic is called directly. What the engines add around it (snapshots, and the way from Rust to JavaScript) is not measured here, since it needs every game built to WebAssembly; [`docs/hyway/optimization.md`](../../docs/hyway/optimization.md) holds what it took when it was last measured by hand, along with the results of this benchmark and what they led to.

A new game written in hyway gets a module of its own in `typescript/runs/` and `rust/src/runs/`, with the same names for its lines in both, and joins the list in `typescript/benchmark.mjs` and `rust/src/main.rs`.
