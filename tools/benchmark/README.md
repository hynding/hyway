# Benchmark

How long two games written in hyway, Snake and Ice slide, take in nanoseconds per call: the same calls of the TypeScript and the Rust game. The other five are not measured yet (see "Planned" in [`docs/hyway/optimization.md`](../../docs/hyway/optimization.md)). It is run by hand and not in CI, since a shared machine measures too unevenly to fail a build on.

```sh
cd games && npm install                                      # once; the games import hyway from there
cd tools/benchmark/typescript && npm install && npm run benchmark
cd tools/benchmark/rust && cargo run --release
```

Each line is the middle one of seven rounds of 200 ms. Compare a change with the commit before it on the same machine, one right after the other and twice over; differences under about a fifth are noise.

| Line | What is measured |
| --- | --- |
| `snake: tick, length n` | A tick that only moves, on a board of 400 cells in one row that wraps |
| `snake: tick that eats` | The average over a game in which every tick eats, from a snake of 3 to a full board |
| `ice slide: new game` | A level of the default size made and checked, over many seeds. The languages' seeds differ, so compare a language with itself |
| `ice slide: slide`, `ice slide: solution` | One slide, and a whole solution, on one level that both languages share |

The game logic is called directly. What the engines add around it (snapshots, and the way from Rust to JavaScript) is not measured yet; it is stage 4 of [`docs/hyway/optimization.md`](../../docs/hyway/optimization.md), which holds the results and what they led to.

A new game written in hyway gets its lines in `typescript/benchmark.mjs` and `rust/src/main.rs`, under the same names in both.
