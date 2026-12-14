# Agent guide for hyway

Applies to Claude, Copilot and any other AI agent working in this repo. hyway is a dependency-free library of shared code in several languages, plus games and a docs site built on it.

## Layout

```
languages/typescript/src/core   reusable TS library, published to npm as `hyway`, imported as `hyway/core`
languages/typescript/src/web    browser helpers, e.g. `hyway/web/input/bindDirectionInput`
languages/typescript/src/node   Node helpers (`hyway/node`)
languages/typescript/tests      cucumber step definitions for TypeScript
languages/rust/core             reusable Rust crate `hyway-core`; cucumber steps in tests/cucumber/steps
features/library/               cucumber scenarios for the libraries, shared by every language (see Testing)
features/games/<game>/          cucumber scenarios for one game, shared by its TS and Rust versions
games/<game>/typescript/        game logic (pure, UI-agnostic); cucumber steps in tests/
games/<game>/rust/              game logic (pure, UI-agnostic), src/wasm.rs (feature `wasm`); cucumber steps in tests/cucumber/steps
games/<game>/ui/svg/            SVG assets shared by the TypeScript and Rust UIs
games/<game>/ui/dom-elements/, ui/dom-canvas/   renderers; each has index.html, typescript.ts and rust.ts
site/                           GitHub Pages generator (features, API docs, games, docs/)
skills/                         agent skills (see skills/README.md)
docs/                           naming.md, refactoring.md
tools/release/                  automatic versioning for every package (see Versioning)
```

## Library rules

1. **Reuse before writing.** Search `languages/typescript/src/core` and `languages/rust/core/src` first (random/seeded RNG, geometry/Direction, ramp, arrays, grids, merging).
2. **Generic code goes in `languages/`, not in a game or app.** If a helper has no domain knowledge, add it to every language the callers use, in matching paths (`math/...`, `data-structures/...`). Games and apps keep only their own rules and import from `hyway/core` / `hyway-core`.
3. **One exported item per file**, in every language: `getRampedNumber.ts`, `ramped_number.rs`. Re-export from the folder's `index.ts` / `mod.rs`.
4. **No runtime dependencies** in `languages/`. Dev dependencies (test runners, build tools) are fine.
5. **Same behavior across languages**: same canonical name (see `docs/naming.md`), same parameters and order, same defaults, same results for the same seed. Prove it with one shared cucumber scenario tagged for each language.
6. **Don't bump versions by hand.** Pushes to master release every changed package automatically (see Versioning). Keep a renamed export as a deprecated alias for one minor version.

## Versioning

`.github/workflows/release.yml` runs `tools/release` on every push to master. For each package in `tools/release/packages.json` (npm `hyway`, crate `hyway-core`) that changed since its last tag (`hyway@v1.2.0`), it bumps the manifest and lockfiles, commits, tags and publishes. Commit messages pick the bump, so write conventional commits:

- `feat: ...` for an addition: minor
- `fix: ...`, `perf: ...`, `refactor: ...`: patch
- `feat!: ...` or a `BREAKING CHANGE:` footer for a removal, rename or behavior change: major
- `docs:`, `test:`, `chore:`, `ci:`, `build:`, `style:`: no release
- Any other message releases a patch.

A new language's package goes in `tools/release/packages.json`, with an ecosystem module if it is a new one (see `tools/release/README.md`).

## Testing: cucumber for everything

All tests, in every language, are cucumber scenarios in `features/`. Do not add `node:test`, `#[test]` or other test runners.

**Folders pick the suite, tags pick the language.** A suite is one folder of scenarios and one runner per language:

| Suite | Scenarios | TypeScript runner | Rust runner |
| --- | --- | --- | --- |
| library | `features/library/<area>.feature` | `languages/typescript` (`cucumber.yaml`, steps in `tests/`) | `languages/rust/core` (`tests/cucumber/`) |
| game | `features/games/<game>/<topic>.feature` | `games/<game>/typescript` (`cucumber.yaml`, steps in `tests/`) | `games/<game>/rust` (`tests/cucumber/`) |

- **Tags pick the languages.** Tag a feature, rule or scenario with every language that implements it: `@typescript`, `@rust`. A scenario tagged with both is a contract that both implementations must pass. Each runner reads only its suite's folder and runs only its own tag. Every runner fails on a step it has not implemented (cucumber-js is strict by default; Rust uses `fail_on_skipped`).
- **Write once, bind per language.** Step text uses the canonical phrase from `docs/naming.md` and no language names, so the same scenario binds in every language. Enum-like values in steps (`"won"`, `"spawn food"`, `"self"`) are canonical lowercase words; each binding maps its own names to them in one `parsing` module.
- **Language-specific behavior** (float precision in JS, DOM rendering) gets its own scenario with only that language's tag.
- **Organize by area**: library features use the same area names as the library folders; game features are split by topic (`sliding`, `status`). Use `Scenario Outline` with `Examples` for tables of cases instead of copying scenarios. Options go in a two-column `Given the options` table of canonical option names.
- **Step code is layered** like the code under test: a `world` (scenario state only), a `parsing` module (table/text to values and back, no assertions) and step files grouped by topic that each do one thing.
- Scenarios describe behavior, not implementation: Given (state), When (one action), Then (observable result).
- New behavior needs a scenario first (red, green, refactor). A bug fix starts with a scenario that reproduces it.
- Seeded results are only shared contracts once the languages' seeded RNGs match; until then, set state explicitly (`the food is at 0,0`) instead of asserting where a seed puts things.

### Adding a language

1. Pick its tag (`@go`, `@python`): the language's name, lowercase.
2. For each suite it implements, add a runner next to its code that reads only that suite's folder, runs only scenarios with its tag (on the feature, rule or scenario), and fails on undefined steps. Follow the library and game runners above.
3. Bind the steps in that language, with a `world`, a `parsing` module and topic step files. Add naming rules for it to `docs/naming.md`.
4. Add the tag to every existing scenario it passes, so the scenario becomes a contract for it too.
5. Add a job to `.github/workflows/tests.yml` that runs its suites, and its commands below.

## Code rules

- **Separation of concerns**: pure logic, state transitions, I/O (DOM, timers, files, network) and rendering live in separate functions and files. Logic never imports from `web/`, `node/` or UI code.
- **Small functions**: one job, a name that says it, at most 3 parameters (group more into an options object / struct), no boolean flag parameters (split into two functions), early returns instead of nested conditionals.
- **Pure where possible**: inputs in, value out. Inject randomness and time (`random: () => number`, `rng: &mut impl Rng`) as the last parameter.
- **No magic values**: name constants (`UPPER_SNAKE_CASE`) next to their use or in the area's `constants` module.
- **Variables** are named for what they hold, are `const` / immutable by default, and live in the smallest scope.
- **Errors**: validate arguments at public boundaries. An invalid argument throws in TS (`RangeError`/`TypeError`) and panics in Rust (documented in the doc comment), with the same message. An expected "no result" returns `null` in TS and `Option`/`Result` in Rust. No silent fallbacks.
- **Comments** explain why, not what. Public items get a one-line doc comment (`/** */`, `///`).
- Reviews follow `skills/hyway-review/SKILL.md`.

## Games

- Logic is pure and UI-agnostic: seedable RNG, no DOM or timers, returns events for animation.
- Keep the TypeScript and Rust versions of a game equivalent: same options, defaults, events and seeded results.
- UI assets go in `ui/svg/` only. Renderers depend on an `Engine` interface; the TS and Rust engines are adapters. Rust is exposed through `src/wasm.rs` with a flat, JS-friendly API.

### Adding a game

1. `games/<game>/typescript/` (add to `games/package.json` `workspaces`) and `games/<game>/rust/` (add to `games/Cargo.toml` `members`).
2. A `//!` doc comment at the top of `rust/src/lib.rs`; the site uses it as the game's description.
3. `ui/<renderer>/index.html` for each renderer, plus `typescript.ts` and `rust.ts`.
4. A `build:ui:<game>` script in `games/package.json`, and a matching line in `.github/workflows/pages.yml` (games are listed there by name).
5. A display name in `GAME_NAMES` in `site/scripts/lib/games.mjs` if it is not the folder name.
6. Scenarios in `features/games/<game>/` tagged `@typescript @rust`, a `cucumber.yaml` and `tests/` in `typescript/` (copy another game's `package.json` scripts), and `tests/cucumber/` plus the `[[test]] name = "cucumber"` entry in `rust/Cargo.toml`. The site picks up any `games/*/typescript/cucumber.yaml`.

## Refactoring other projects

To refactor a project into small, tested, reusable pieces, follow `skills/hyway-refactor/SKILL.md` (overview in `docs/refactoring.md`).

## Editing files

- Write hand-authored files with your file-editing tools, including small edits to `package.json` and `.gitignore`. Do not use heredocs, `echo`/`printf` redirects, `sed -i` or `node -e` to write file contents.
- Use the shell for running programs (`git`, `npm`, `cargo`, `tsc`). Files that build tools generate (`dist/`, `ui/wasm/`) are fine.
- Create directories first (`mkdir`), then create files in a separate step.

## Commands

```sh
# TypeScript library: cucumber scenarios tagged @typescript
cd languages/typescript && npm install && npm test

# Rust library: cucumber scenarios tagged @rust
cd languages/rust/core && cargo test

# Games: cucumber scenarios in features/games/<game>, both languages (TS needs the library's npm install first)
cd games && npm install && npm test --workspaces && cargo test
npx tsc -p <game>/ui/tsconfig.json
npm run build:ui:<game>         # needs wasm32-unknown-unknown target and wasm-bindgen-cli; `-- --skip-wasm` for TS only

# Release tool: cucumber scenarios tagged @release
cd tools/release && npm install && npm test

# Site (see site/README.md)
cd site && npm install && BASE=/ npm run build
```
