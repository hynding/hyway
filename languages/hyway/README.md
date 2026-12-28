# hyway (the language)

`.hyway` files that present the hand-written libraries to the hyway language. Start with `docs/hyway/guide.md`; the reference is `docs/hyway/grammar.md`.

**Status.** `hyway build` reads the wrappings to write the games that have hyway files (see "Building" in `docs/hyway/grammar.md`). `npm run hyway -- check`, at the repository's root, compares each wrapping with the library exports it names ("Wraps" in the grammar), so change the two together. Both read the maps ("Maps" in the grammar): after a change to one, run `npm run hyway -- build` and commit what it writes.

## Layout

```
core/<area>/<canonical-phrase>.hyway   a wrapping: one export of hyway/core and hyway-core under its canonical phrase
maps/<language>.yaml                   how that language spells names, types, values and simple operations in written-out code
```

Folders mirror the libraries (`languages/typescript/src/core/<area>`, `languages/rust/core/src/<area>`), in kebab-case.

## What is wrapped so far

Everything the snake game uses, what Ice slide adds (`random subset`, `open path`, `visiting directions`, `walk plan`, `random walk`, `matching points`, `retried result`), and what a game with a search of its own can (`step graph`, `shortest steps`):

| Phrase | File |
| --- | --- |
| ramped number | `core/math/ramp/ramped-number.hyway` |
| direction | `core/math/geometry/direction.hyway` |
| direction queueable | `core/math/geometry/direction-queueable.hyway` |
| random | `core/math/random/random.hyway` |
| seeded random | `core/math/random/seeded-random.hyway` |
| retried result | `core/math/random/retried-result.hyway` |
| random item | `core/data-structures/arrays/random-item.hyway` |
| random subset | `core/data-structures/arrays/random-subset.hyway` |
| required item | `core/data-structures/arrays/required-item.hyway` |
| prepended items | `core/data-structures/arrays/prepended-items.hyway` |
| unoccupied indices | `core/data-structures/arrays/unoccupied-indices.hyway` |
| random unoccupied index | `core/data-structures/arrays/random-unoccupied-index.hyway` |
| step graph | `core/data-structures/graphs/step-graph.hyway` |
| shortest steps | `core/data-structures/graphs/shortest-steps.hyway` |
| grid point | `core/data-structures/grids/grid-point.hyway` |
| open path | `core/data-structures/grids/open-path.hyway` |
| visiting directions | `core/data-structures/grids/visiting-directions.hyway` |
| walk plan | `core/data-structures/grids/walk-plan.hyway` |
| random walk | `core/data-structures/grids/random-walk.hyway` |
| matching points | `core/data-structures/grids/matching-points.hyway` |
| stepped point | `core/data-structures/grids/stepped-point.hyway` |
| wrapped point | `core/data-structures/grids/wrapped-point.hyway` |
| point in grid | `core/data-structures/grids/point-in-grid.hyway` |

The games themselves are in `games/snake/hyway/` and `games/ice-slide/hyway/`.

## Rules

- hyway never writes into `languages/typescript` or `languages/rust`. A wrapping describes an export; the export stays hand-written.
- One wrapping per export, titled with the canonical phrase from `docs/naming.md` and its kind (`# ramped number (%)`), in a file named after it. No front matter: this folder says the file is a wrapping, and `hyway.yaml` at the repository's root holds the format's version.
- A wrapping's scenarios are the export's existing scenarios from `features/library/`, so they run in every wrapped language.
- An idiom (`called as`, `written as`, `providing`, `changing`, an unusual name) always carries a `because`.
- No code fences: what the toolchain reads is indented four spaces, as `docs/hyway/grammar.md` sets out.
