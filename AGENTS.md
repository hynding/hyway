# Agent guide: games and the `languages/` libraries

Applies to Claude, Copilot and any other AI agent creating or updating games in `games/`.

## Layout

```
games/<game>/typescript/   game logic (pure, UI-agnostic), tests
games/<game>/rust/         game logic (pure, UI-agnostic), tests, src/wasm.rs (feature `wasm`)
games/<game>/ui/svg/       SVG assets shared by the TypeScript and Rust UIs
games/<game>/ui/dom-elements/, ui/dom-canvas/   renderers; each has typescript.ts and rust.ts entry points
languages/typescript/src/core   reusable TS library, imported as `hyway/core`
languages/typescript/src/web    browser helpers, e.g. `hyway/web/input/bindDirectionInput`
languages/rust/core             reusable Rust crate `hyway-core`
```

## Rules

1. **Reuse before writing.** Search `languages/typescript/src/core` and `languages/rust/core/src` first (random/seeded RNG, geometry/Direction, ramp, arrays, grids, merging).
2. **Put reusable logic in `languages/`, not in a game.** If a helper is generic (not tied to one game's rules), add it to both libraries, in matching paths (`math/...`, `data-structures/...`), one function per file in TS, with unit tests. Games only hold game-specific rules and import from `hyway/core` / `hyway-core`.
3. **Keep TypeScript and Rust behavior equivalent** for the same game: same options, defaults, events and seeded results where practical.
4. **Logic is pure and UI-agnostic**: injectable, seedable RNG; no DOM or timers; return events for animation.
5. **UI**: add assets to `ui/svg/` only (shared by both languages). Renderers depend on an `Engine` interface; the TS and Rust engines are adapters. Rust is exposed through `src/wasm.rs` with a flat, JS-friendly API.
6. Add tests for new behavior, and a cucumber scenario in `features/` for shared primitives when relevant.

## Refactoring other projects

To refactor a project into small, tested, reusable pieces, follow `skills/hyway-refactor/SKILL.md` (overview in `docs/refactoring.md`).

## Commands

```sh
cd games
cargo test                      # Rust games (+ hyway-core path dep)
npm install && npm test --workspaces
npx tsc -p <game>/ui/tsconfig.json
npm run build:ui:<game>         # needs wasm32-unknown-unknown target and wasm-bindgen-cli
```

Building `languages/typescript` modifies `tsconfig.esm.tsbuildinfo`; restore it with `git checkout` before committing.
