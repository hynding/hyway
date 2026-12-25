# hyway (the language)

`.hyway` files that present the hand-written libraries to the hyway language. Start with `docs/hyway/guide.md`; the reference is `docs/hyway/grammar.md`.

**Status: phase 0.** These files are written by hand to settle the format. No toolchain reads them yet, so nothing is generated from them and nothing checks them against the libraries.

## Layout

```
core/<area>/<canonical-phrase>.hyway   a wrapping: one export of hyway/core and hyway-core under its canonical phrase
maps/<language>.yaml                   how that language spells names, types and built-in operations in written-out code
```

Folders mirror the libraries (`languages/typescript/src/core/<area>`, `languages/rust/core/src/<area>`), in kebab-case.

## What is wrapped so far

Everything the snake game uses, and what Ice slide will (`random subset`, `step graph`, `shortest steps`, `open path`):

| Phrase | File |
| --- | --- |
| ramped number | `core/math/ramp/ramped-number.hyway` |
| direction | `core/math/geometry/direction.hyway` |
| direction queueable | `core/math/geometry/direction-queueable.hyway` |
| random | `core/math/random/random.hyway` |
| seeded random | `core/math/random/seeded-random.hyway` |
| random item | `core/data-structures/arrays/random-item.hyway` |
| random subset | `core/data-structures/arrays/random-subset.hyway` |
| required item | `core/data-structures/arrays/required-item.hyway` |
| unoccupied indices | `core/data-structures/arrays/unoccupied-indices.hyway` |
| step graph | `core/data-structures/graphs/step-graph.hyway` |
| shortest steps | `core/data-structures/graphs/shortest-steps.hyway` |
| grid point | `core/data-structures/grids/grid-point.hyway` |
| open path | `core/data-structures/grids/open-path.hyway` |
| stepped point | `core/data-structures/grids/stepped-point.hyway` |
| wrapped point | `core/data-structures/grids/wrapped-point.hyway` |
| point in grid | `core/data-structures/grids/point-in-grid.hyway` |

Snake itself is in `games/snake/hyway/`.

## Rules

- hyway never writes into `languages/typescript` or `languages/rust`. A wrapping describes an export; the export stays hand-written.
- One wrapping per export, titled with the canonical phrase from `docs/naming.md` and its kind (`# ramped number (%)`), in a file named after it. No front matter: this folder says the file is a wrapping, and `hyway.yaml` at the repository's root holds the format's version.
- A wrapping's scenarios are the export's existing scenarios from `features/library/`, so they run in every wrapped language.
- An idiom (`called as`, `written as`, `providing`, `changing`, an unusual name) always carries a `because`.
- No code fences: what the toolchain reads is indented four spaces, as `docs/hyway/grammar.md` sets out.
