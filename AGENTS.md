# Agent guide for hyway

Applies to Claude, Copilot and any other AI agent working in this repo. hyway is a dependency-free library of shared code in several languages, plus games and a docs site built on it.

## Layout

```
languages/typescript/src/core   reusable TS library, published to npm as `hyway`, imported as `hyway/core`
languages/typescript/src/web    browser helpers, e.g. `hyway/web/input/bindDirectionInput`; boards/ draws and animates pictures, pages/ runs a game's page
languages/typescript/src/node   Node helpers (`hyway/node`)
languages/typescript/tests      cucumber step definitions for TypeScript
languages/rust/core             reusable Rust crate `hyway-core`; cucumber steps in tests/cucumber/steps, the Rust hyway command in src/bin/hyway
languages/hyway/                the hyway language's wrappings of library exports and per-language maps (see The hyway language)
features/library/               cucumber scenarios for the libraries, shared by every language (see Testing)
features/games/<game>/          cucumber scenarios for one game, shared by its TS and Rust versions
games/<game>/typescript/        game logic (pure, UI-agnostic); cucumber steps in tests/
games/<game>/rust/              game logic (pure, UI-agnostic), src/wasm.rs (feature `wasm`); cucumber steps in tests/cucumber/steps
games/<game>/hyway/             the game written in the hyway language: game.hyway, one <topic>.hyway per topic, page.hyway and pictures.hyway; its logic, features, tests, page and pictures are written from here
games/<game>/ui/svg/            SVG pictures shared by the TypeScript and Rust UIs, written from pictures.hyway
games/<game>/ui/dom-elements/, ui/dom-canvas/   renderers; each has index.html, typescript.ts and rust.ts
site/                           GitHub Pages generator (features, API docs, games, docs/)
skills/                         agent skills (see skills/README.md)
docs/                           naming.md, refactoring.md, algorithms.md (the search, learning and reasoning algorithms, and what is still to come), hyway/ (guide.md, grammar.md and optimization.md for the hyway language)
tools/release/                  automatic versioning and changelog for every package (see Versioning)
tools/algorithms/               the page that shows the algorithms of docs/algorithms.md at work, at /algorithms/ on the site
tools/editor/                   the page that edits hyway files, at /editor/ on the site, and the highlighting it shares with the site
tools/vscode/                   the VS Code extension for hyway files, packed into a file to install
tools/lint/                     hyway's own ESLint rules (one export per file, file named after it, no boolean flags)
tools/parity/                   plays every game on its TypeScript and Rust engines at once, directly and in a browser, and compares them
tools/benchmark/                nanoseconds per call of every game, in TypeScript and Rust
hyway.yaml                      the hyway language's settings for this repo (the format version, the formatters `hyway build` runs)
eslint.config.mjs, tsconfig.strict.json, .prettierrc.json   repo-wide TypeScript lint, type and format rules
clippy.toml, rustfmt.toml       repo-wide Rust lint thresholds and format
```

## Library rules

1. **Reuse before writing.** Search `languages/typescript/src/core` and `languages/rust/core/src` first (random/seeded RNG, geometry/Direction, ramp, arrays, grids, merging).
2. **Generic code goes in `languages/`, not in a game or app.** If a helper has no domain knowledge, add it to every language the callers use, in matching paths (`math/...`, `data-structures/...`). Games and apps keep only their own rules and import from `hyway/core` / `hyway-core`.
3. **One exported item per file**, in every language: `getRampedNumber.ts`, `ramped_number.rs`. Re-export from the folder's `index.ts` / `mod.rs`.
4. **No runtime dependencies** in `languages/`. Dev dependencies (test runners, build tools) are fine.
5. **Same behavior across languages**: same canonical name (see `docs/naming.md`), same parameters and order, same defaults, same results for the same seed. Prove it with one shared cucumber scenario tagged for each language.
6. **An algorithm knows no problem.** It takes the problem as rules (functions on one object in TypeScript, closures in one struct in Rust), treats a lower cost as better, and takes a count of rounds instead of a callback. `docs/algorithms.md` has the rest of what the algorithms share, the catalogue and the plan: change it with them. A new one also gets a place in a lab of `tools/algorithms`, whose scenarios fail until it has one.
7. **Don't bump versions by hand.** Pushes to master release every changed package automatically (see Versioning). Keep a renamed export as a deprecated alias for one minor version.

## Dependency updates

Dev dependencies get security updates from Dependabot. An update fails with `security_update_not_possible` when a package we use still asks for an older major version, or an exact version, of the one with the fix.

- Update that package first, if a newer version accepts the fix.
- Otherwise add an entry to `overrides` in the `package.json` beside the lockfile, under the package that holds the fix back (`"test-exclude": { "glob": "^15.0.14" }`), so nothing else is forced. Run `npm install`, then check with `npm ls <package>` and `npm audit` that no older copy is left in the lockfile, and run what uses it. npm keeps a nested copy that is already locked: delete its entry from the lockfile and run `npm install` again.
- Remove an entry once the package it is under accepts the fixed version by itself.
- `site` keeps `minimatch` 10 and has no override: typedoc 0.28 calls `matchOne`, which `minimatch` 11 removed, so the site fails to build with it. Its Dependabot update for `minimatch` fails until typedoc accepts version 11. Pull requests do not build the site, so build it yourself after changing its dependencies.

## Versioning

`.github/workflows/release.yml` runs `tools/release` on every push to master. For each package in `tools/release/packages.json` (npm `hyway`, crate `hyway-core`) that changed since its last tag (`hyway@v1.2.0`), it bumps the manifest and lockfiles, commits and tags. It stages npm `hyway`, which goes public only when its owner approves the version on npmjs.com (see `tools/release/README.md`). Commit messages pick the bump, so write conventional commits:

- `feat: ...` for an addition: minor
- `fix: ...`, `perf: ...`, `refactor: ...`: patch
- `feat!: ...` or a `BREAKING CHANGE:` footer for a removal, rename or behavior change: major
- `docs:`, `test:`, `chore:`, `ci:`, `build:`, `style:`: no release
- Any other message releases a patch.

**Changelog.** The same run adds a section for the new version to `languages/typescript/CHANGELOG.md`, which ships in the npm package, so never add one in a pull request. It lists the subject of each `feat`, `fix`, `perf`, `refactor` and free-form commit that touches the package: write that subject for someone who uses the package. A breaking commit also says in its `BREAKING CHANGE:` footer which exports changed and what to use instead, since the footer is copied too. Text already in the changelog may be corrected by hand.

**Major version cap.** A package with `maxMajor` in `tools/release/packages.json` never releases past that major: a breaking change bumps the minor version instead, and tags above the cap are ignored. npm `hyway` and the crate `hyway-core` are held at major 1 (`"maxMajor": 1`) until a package by another author depends on them; then raise `maxMajor` (or remove it) and the next breaking change releases 2.0.0. While capped, still mark breaking changes with `!` so the history shows them. A manifest set above the cap fails the release.

A new language's package goes in `tools/release/packages.json`, with an ecosystem module if it is a new one (see `tools/release/README.md`).

## Testing: cucumber for everything

All tests, in every language, are cucumber scenarios in `features/`. Do not add `node:test`, `#[test]` or other test runners.

**Folders pick the suite, tags pick the language.** A suite is one folder of scenarios and one runner per language:

| Suite | Scenarios | TypeScript runner | Rust runner |
| --- | --- | --- | --- |
| library | `features/library/<area>.feature` | `languages/typescript` (`cucumber.yaml`, steps in `tests/`) | `languages/rust/core` (`tests/cucumber/`) |
| game | `features/games/<game>/<topic>.feature` | `games/<game>/typescript` (`cucumber.yaml`, steps in `tests/`) | `games/<game>/rust` (`tests/cucumber/`) |

- **Tags pick the languages.** Tag a feature, rule or scenario with every language that implements it: `@typescript`, `@rust`. A scenario tagged with both is a contract that both implementations must pass. Each runner reads only its suite's folder and runs only its own tag. Every runner fails on a step it has not implemented (cucumber-js is strict by default; Rust uses `fail_on_skipped`, and `filter_run_and_exit`, without which a failed scenario or a feature it cannot read would pass).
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
6. Give it the same gates as TypeScript and Rust before its first library code lands: the strictest static analysis the language has, a formatter in check mode, coverage on the cucumber run with the thresholds above, and a lint job in `.github/workflows/tests.yml`. Add a row to the Linting and Coverage tables.

#### PHP (8.3+)

- **Runner**: Behat reads `features/library` (and game folders) with the `@php` tag; contexts are the step files, with a `World` and a `Parsing` class.
- **Layout**: `languages/php/core` as Composer package `hyway/core`, namespace `Hyway\Core\<Area>` (PSR-4). Shared functions are namespaced functions, one per file named after it (`Math/Ramp/getRampedNumber.php`), loaded through Composer's `autoload.files`; types and value objects are `final readonly` classes, one per file.
- **Strictness**: `declare(strict_types=1);` in every file. PHPStan at `level: max` with `phpstan/phpstan-strict-rules` and `phpstan/phpstan-deprecation-rules`, no baseline for new code. Native types on every parameter, property and return; `mixed` only at I/O boundaries.
- **Format**: PHP-CS-Fixer with the `@PER-CS` and `@PHP83Migration` rule sets, `--dry-run --diff` in CI.
- **Coverage**: Behat under PCOV with `dvdoug/behat-code-coverage`, same thresholds as the other languages.
- **Errors**: an out-of-range argument throws `\InvalidArgumentException` (where TS throws `RangeError`) with the shared message; "no result" returns `null`. Randomness is injected as `\Random\Randomizer`, last parameter.
- **Naming**: PSR-1/PSR-12 casing; functions follow the TypeScript column in `docs/naming.md` (`getRampedNumber`, `isPointInGrid`).

## Architecture (domain-driven)

- **Bounded contexts.** Each library area (`math/geometry`, `data-structures/grids`, `animation`, ...) and each game is its own context with its own vocabulary. A context talks to another only through its public entry point (`index.ts`, `mod.rs`, `lib.rs`). Games never import from each other; anything two contexts share is generic and moves to `languages/`.
- **Ubiquitous language.** The canonical phrases in `docs/naming.md` are the domain's words. Code, step text, events and UI labels use the same words; a new concept gets a canonical phrase before it gets code.
- **Layers point inward.** Inside a game: `domain` (types, options, constants, rules and state transitions in `typescript/src` and `rust/src`, pure) ← `adapters` (`rust/src/wasm.rs`, `ui/engine-*.ts`, turning the domain into a flat API) ← `ui` (renderers, input, timers, DOM). Inside the library: `core` (pure) ← `web` / `node` (I/O). An inner layer never imports an outer one; lint enforces it (see Linting).
- **Domain objects own their rules.** State changes go through domain functions (`move`, `swap`, `tick`) that validate and return events; renderers only read state and events. Value types (`GridPoint`, `Rect`) are immutable data with no behavior beyond what their name promises.

## Code rules (clean code)

- **Separation of concerns**: pure logic, state transitions, I/O (DOM, timers, files, network) and rendering live in separate functions and files. Logic never imports from `web/`, `node/` or UI code.
- **Small functions**: one job, a name that says it, at most 3 parameters (group more into an options object / struct), no boolean flag parameters (split into two functions), early returns instead of nested conditionals. Limits: 40 lines per function, cyclomatic complexity 10, nesting depth 3, 300 lines per file.
- **Command-query separation**: a function either returns a value or changes state, not both, except domain transitions that return the events they caused.
- **Pure where possible**: inputs in, value out. Inject randomness and time (`random: () => number`, `rng: &mut impl Rng`) as the last parameter.
- **No magic values**: name constants (`UPPER_SNAKE_CASE`) next to their use or in the area's `constants` module. `-1`, `0`, `1` and `2` are fine inline. Data tables whose keys name every number (`constants` modules) are exempt.
- **Variables** are named for what they hold, are `const` / immutable by default, and live in the smallest scope. Never reassign a parameter.
- **Types**: no `any`, no non-null assertions (`!`) and no unchecked casts; model states as discriminated unions (TS) or enums (Rust). Prefer string-literal unions to TS `enum`. TS checks index access (`noUncheckedIndexedAccess`): read an item that must exist with `getRequiredItem` / `getRequiredItems` from `hyway/core`, and handle `undefined` where an item may be missing.
- **Errors**: validate arguments at public boundaries. An invalid argument throws in TS (`RangeError`/`TypeError`) and panics in Rust (documented in a `# Panics` section), with the same message. An expected "no result" returns `null` in TS and `Option`/`Result` in Rust. No silent fallbacks, no empty `catch`, no `unwrap()` (use `expect("why it cannot fail")`).
- **Comments** explain why, not what. Public items get a one-line doc comment (`/** */`, `///`). No commented-out code and no `TODO`/`FIXME` (open an issue instead).
- **No dead code**: unused variables, parameters and imports are errors; remove an export nothing uses.
- Reviews follow `skills/hyway-review/SKILL.md`.

## Imports and modules

- **One exported item per file**, named after it (see Library rules); a folder's `index.ts` / `mod.rs` only re-exports and holds no logic.
- **Named exports only**; no `export default`. The import name is the file name.
- **Across packages, import the entry point**: `hyway/core`, `hyway/web`, `hyway_core::math::random`. Never a deep path (`hyway/core/math/...`) or a relative path into another package (`../../languages/...`).
- **Within a package**, use relative imports. The library spells them with `.js` (`./getRampedNumber.js`); games use `.ts` (`allowImportingTsExtensions`). Rust uses `crate::` and `super::`.
- **Library imports load as published**: `languages/typescript/src` never uses the `@/` alias or a relative path without `.js`, since Node and browsers cannot load either from the npm package; lint enforces it. Tests may use `@/`.
- **Type-only imports** are marked (`import { type GridPoint }`) so they leave no runtime import.
- **No import cycles**; if two modules need each other, the shared part becomes a third module.
- Rust: `use` groups in the order std, external crates, `crate`, separated by blank lines; `pub use` only in `mod.rs` / `lib.rs`.

## Naming

`docs/naming.md` is the source of truth. In short:

- **Functions**: verb or `get` + noun in TS (`getRampedNumber`, `queueDirection`), noun in Rust (`ramped_number`); predicates start with `is` / `has` / `can` in every language.
- **Booleans** (variables, fields, options) read as yes/no questions: `isPlaying`, `has_won`, `canSwap`, `shouldWrap`.
- **Types** PascalCase, **constants** `UPPER_SNAKE_CASE`, **folders** kebab-case in TS and snake_case in Rust.
- **Files**: named after their one export (`getRampedNumber.ts`, `GridPoint.ts`, `ramped_number.rs`). Game modules are named by topic (`matching.ts` / `matching.rs`, same name in both languages). Features are `<area>.feature` / `<topic>.feature` in kebab-case; TS step files are `<topic>-steps.ts`, Rust step files `steps/<topic>.rs`.
- No abbreviations (`dir`, `cfg`, `cb`) and no noise words (`helper`, `util`, `data`, `manager`, `handle`).

## Linting and formatting

Tools check the rules above wherever they can, and CI fails on any error or warning. Review covers the rest (import cycles, `use` grouping, command-query separation, layering in UI code).

| Language | Lint | Types | Format |
| --- | --- | --- | --- |
| TypeScript | ESLint (`eslint.config.mjs`): typescript-eslint `strictTypeChecked` + `stylisticTypeChecked`, clean-code limits, naming convention, layer-import rules, and `tools/lint` rules | `tsconfig.strict.json`, extended by every tsconfig | Prettier (`.prettierrc.json`) |
| Rust | Clippy `all` + `pedantic`, `cognitive_complexity`, `excessive_nesting` and selected restriction lints (`[lints]` in `languages/rust/core/Cargo.toml` and `[workspace.lints]` in `games/Cargo.toml`), thresholds in `clippy.toml` | rustc, `missing_docs` on the library | rustfmt (`rustfmt.toml`) |

- **Exceptions are local and explained.** Rust: `#[expect(lint, reason = "...")]` on the item, never `#[allow]` (Clippy rejects it); an `expect` that stops firing is itself an error. TypeScript: change a threshold in `eslint.config.mjs` for everyone, or disable one rule on one line with `// eslint-disable-next-line rule -- reason`. ESLint rejects a disable with no reason, with no rule named, or that is no longer needed.
- **No baseline.** `eslint-suppressions.json` has been empty since hyway 1.5 and stays empty: fix a violation instead of suppressing it. Never add to it by hand or with `--suppress-all`/`--suppress-rule`.
- **TypeScript versions.** Every package (library, games, game UIs) builds and type-checks with TypeScript 7. typescript-eslint supports only TypeScript below 6.1, so the root `package.json` pins TypeScript 6 for ESLint's type-aware rules alone. Drop the pin once a stable typescript-eslint release supports TypeScript 7 ([typescript-eslint#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940)).

## Coverage

Coverage is measured on every test run and fails the run below its threshold.

| Suite | Tool | Threshold |
| --- | --- | --- |
| TypeScript games (`games/.c8rc.json`) | c8 around cucumber-js | 95% lines and functions, 90% branches |
| TypeScript library (`languages/typescript/.c8rc.json`) | c8 around cucumber-js | 95% lines and branches, 97% functions |
| Rust library and games | `cargo llvm-cov` in CI | 95% lines |

- Coverage counts only scenarios: a line is covered when a cucumber scenario runs it.
- New or changed code is fully covered by scenarios. A threshold is only ever raised.

## Games

- Logic is pure and UI-agnostic: seedable RNG, no DOM or timers, returns events for animation.
- Keep the TypeScript and Rust versions of a game equivalent: same options, defaults, events and seeded results, with random numbers drawn in the same order. `tools/parity` plays both at once, on their engines and on their pages, and fails CI on any difference.
- UI assets go in `ui/svg/` only. Renderers depend on an `Engine` interface; the TS and Rust engines are adapters. Rust is exposed through `src/wasm.rs` with a flat, JS-friendly API.
- A game with a clock pauses when its player looks away: its `page.hyway` says so (`leaving: toggle pause when status is playing`), or its hand-written `ui/app.ts` calls `bindPageLeave` (`hyway/web/input/bindPageLeave`), which hears the site switching to a code tab and the browser tab being hidden. It stays paused until the player resumes it.

### Adding a game

1. Write the game in `games/<game>/hyway/` (`skills/hyway-write/SKILL.md`). `npm run hyway -- build <game>` then writes its logic, features, tests, test runners and engines; never write those by hand.
2. Add the manifests by hand, copied from another game: `typescript/package.json` (and the game in `games/package.json` `workspaces`), `rust/Cargo.toml` (and the game in `games/Cargo.toml` `members`). The first paragraph of `game.hyway` becomes the `//!` comment of `rust/src/lib.rs`, which the site uses as the game's description.
3. `page.hyway` when the board is pictures, on cells or between them, which may jump, slide, pop in, fade, be pressed or swiped, stand in poses, scroll and play out one event after another; the build then writes `ui/page.ts`, `ui/styles.css` and both renderers, and only `ui/tsconfig.json` is by hand. `pictures.hyway` draws the pictures, which the build writes to `ui/svg/`. For another kind of board write `ui/<renderer>/index.html` for each renderer, plus `typescript.ts` and `rust.ts`.
4. A `build:ui:<game>` script in `games/package.json`, and a matching line in `.github/workflows/pages.yml` (games are listed there by name).
5. A display name in `GAME_NAMES` in `site/scripts/lib/games.mjs` if it is not the folder name.
6. Keep the `[[test]] name = "cucumber"` entry in `rust/Cargo.toml` and the scripts of `typescript/package.json`, which run the written-out scenarios of `features/games/<game>/`. The site picks up any `games/*/typescript/cucumber.yaml`, and shows the game's code in tabs beside it (see `site/README.md`).
7. How the parity check plays it: `tools/parity/README.md`, "Adding a game".

## The hyway language

hyway is also a language: `.hyway` files are Markdown whose indented blocks mix YAML-like shapes, Gherkin scenarios and hyway's own Gherkin-styled sentences (`Where`, `Providing`, `Then`, `And`), to be written out as code, scenarios and step definitions in every supported language. `docs/hyway/guide.md` is the tour, `docs/hyway/grammar.md` the reference, and `skills/hyway-write/SKILL.md` the procedure.

- **Every game is written from its hyway files.** Never edit their written-out files by hand: change `games/<game>/hyway` and run `npm run hyway -- build <game>`, which writes each game's `typescript/src/index.ts`, `rust/src/lib.rs`, `rust/src/wasm.rs`, `ui/engine*.ts`, test files, test runners and feature files, laid out by the formatters that `hyway.yaml` names. Commit them with the hyway files. `npm run hyway -- build --check` fails when any of them differs by a byte, and CI runs it. For a game with a `page.hyway`, as every game here has, it writes `ui/page.ts`, `ui/styles.css` and the `index.html`, `typescript.ts` and `rust.ts` of both renderers too, and `ui/svg/` from its `pictures.hyway`. A game's manifests are still written by hand. Written-out `index.ts` files are exempt from the 300-line limit, since a game is one module; the topic files are what stays small. Written-out `ui/page.ts` files are exempt from the limits on file and function length, complexity and magic numbers.
- **The toolchain** is in TypeScript: `core/hyway` reads and writes text (`getParsedHyway`, `getHywayGameFiles` and a function per kind of file) and `node/hyway` reads the project and runs the command.
- **Its Rust twin** is `languages/rust/core/src/hyway` (`parsed_hyway`, `hyway_feature_text`, `hyway_item_code`, `hyway_file_code`, `hyway_steps_code`, `hyway_parsing_code`, `hyway_world_code`, `hyway_runner_code`, `hyway_engine_types_code`, `hyway_engine_code`, `hyway_bindings_code`, `hyway_page_files`, `hyway_picture_files`, and `hyway_game_files` for them all; `hyway_wrapping_problems` and `hyway_unwrapped_problems` for the check; `formatted_hyway` and `formatted_hyway_game` for `format`). Its command is `src/bin/hyway` of the same crate, the only place there that reads files, writes them or runs formatters. It does not call the TypeScript one: the two share names and scenarios. Both do all of it, so a change to one (the reader, a writer, the check, the formatting or the command) is made in both in the same pull request, and its scenarios carry both tags. CI runs `build --check` with each of them, so they write every game's files alike to the byte.
- **Changing the toolchain.** "What is written out so far" in `docs/hyway/grammar.md` says how each sentence is written, and `features/library/hyway*.feature` hold the scenarios (`hyway-mistakes.feature` and `hyway-step-mistakes.feature` those of the events, pictures and steps a build refuses because nothing has them). A change to a writer builds every game in the same commit. `npm run hyway -- check` fails in CI when a wrapping and the library export it names part ways (name, inputs, types, borrows, result, fields), so change the two together. It also fails when a library export has neither a wrapping nor a line in `languages/hyway/unwrapped.yaml` that gives the reason, so a new export brings one or the other. `npm run hyway -- format` lays out the `.hyway` files themselves and writes today's words for the earlier ones that are still accepted (`core/hyway/formatting`, "Formatting" in the grammar, `features/library/hyway-format.feature`); CI runs it with `--check`, so run it before you commit a hyway file, and teach it a sentence's layout when you add one it would get wrong. `build` and `check` read the language maps in `languages/hyway/maps` (`core/hyway/maps`, "Maps" in the grammar): a writer takes what a map says from the map, and a map holds nothing hyway does not read. `features/library/markdown.feature` fails when a `.hyway` file is not laid out the way `markdown text` writes it (one blank line between blocks, no trailing blank lines).
- **The libraries stay hand-written.** hyway never writes into `languages/typescript` or `languages/rust`. A **wrapping** (`languages/hyway/<layer>/<area>/<canonical-phrase>.hyway`) presents one export under its canonical phrase and says how each language reaches it (its `Wraps` block).
- **Definitions build on wrappings.** A game is `games/<game>/hyway/game.hyway` (options, state, events, `## Engine`, `## Layout` and the shared `## Steps`) plus one `<topic>.hyway` per feature topic (items such as `## tick (#)` with their logic, and the topic's scenarios). A definition may only call phrases that have a wrapping or are defined in the same game.
- **A library function that takes a function gets a rule under its call**: the wrapping declares the input as one (`And _open_ is rule of *grid point* giving yes or no`), and the caller writes `where _point_ is open when <condition>` or `where next node of _node_, _step_ is <expression>` indented under the sentence. `features/library/hyway-rules.feature` covers it, and Ice slide uses it for its slides, its solver and its level generator.
- **A whole number may stand where a number with a fraction is wanted**, in Rust too, and `/` always keeps the fraction. Nothing makes a whole number of one with a fraction. `features/library/hyway-fractions.feature` covers it.
- **A build warns, and passes, where a name hides an item**: a `let`, an `each`, a search or a rule that names something as a constant, function or predicate with no inputs is called (`getHywayWarnings`, `hyway_warnings`, `features/library/hyway-warnings.feature`). The editor and the VS Code extension show the same warnings. Read what a build prints, and keep every game free of them.
- **Calls stand inside calls, and parts of a line are grouped, with parentheses**: `limited vector of (vector difference of place, middle), grip`, `open and (hens > 3 or nests is empty)`. The writers put parentheses only where a language would read the line otherwise without them. `features/library/hyway-grouping.feature` covers it.
- **A game's own shapes, constants and refusals**: `## level (@)`, `## max gems = 12`, `## middle = a vector with x -> arena radius, y -> arena radius` (made of numbers, words, shapes and constants above it; `features/library/hyway-constants.feature`), `But refuses when <condition> with "<message>"` before the logic and `refuse with "<message>" when <condition>` inside it. A creation may begin with another (`do start level with level`), `<value> with <pairs>` is the value with those fields changed, and `each _item_ in <list>` heads a block. `any`, `every` and `those _item_ in <list> where <condition>` ask about a list, and `## edges = list of *edge*` with a table under it is a constant. `features/library/hyway-shapes.feature` and the other `hyway-*.feature` files cover them.
- **No code fences and no headings below level 2.** What the toolchain reads is indented four spaces. A block is hyway unless it starts with `Scenario` (Gherkin) or a language's name in bold (`**rust**`, that language's code). `_name_` introduces a name and `*type*` marks a type. Nothing is said twice: no label where the heading says it (`## options (*)`, `## Steps`), `Where _direction_` when a name is its type's own, bare choice words (`status is won`), `width` for `width of options` when only one thing in scope has it, `And` only between `Where` lines, and no front matter (the folder says what a file is, a wrapping's title carries its kind as in `# ramped number (%)`, and `hyway.yaml` at the root holds the format's version).
- **What starts a game is a creation** (`## new game (+)`), `## Layout` lists the order its topics are written in (`topics: movement, steering, ...`), and `## Engine` hands events to the renderer only where it says `reports: events` (snake does not, since its renderers animate nothing).
- **A page says what the player sees and does**: `## Page` in `page.hyway` (title, numbers shown, buttons, controls, settings, options from the address, message, keys, which may be `arrows held`, clock, how long slides take, what `pointing:` at the board and leaving do, help, overlays, a guide of cards) and `## Board` (`draw <picture> at <grid point>, turned to <direction>, sliding, popping in, fading out`, or `at <number> across, <number> down, <number> wide` with `pressed:`, `named:`, `with <blank> -> <value>`, `shaking when` and the like on lines under it; `standing`, `posed:` and `scrolling by` for figures in a world that moves past, whose frames `## Pictures` lists), over only what `## Engine` shows and does. A page may keep a state of its own (`## view ($)`, `## new view (+)`), play the game's events into it one at a time (`steps: see each event`) and tell pictures what to do meanwhile (`sliding to`, `bursting`, `freezing`, ...), as Match tile group's does. On a steady clock (`ticks: <count> each second`) `events` holds what all the ticks of a frame reported, and a picture drawn `once` for one of them stays until its motion ends, as Inner circle's ring does. Constants and functions beside them, such as ones that provide a *text*, are the page's own and are not written into the game. `## Look` says what its parts look like (`buttons: on panel, lined ice, 8 round`), over the styles every page has. What every page does alike is in the library (`startGamePage`, `createElementBoard`, `createCanvasBoard` of `hyway/web`), so the written page holds only the game's own. `features/library/hyway-page.feature`, `hyway-page-play.feature`, `hyway-page-look.feature`, `hyway-page-motion.feature`, `hyway-page-view.feature`, `hyway-page-steering.feature`, `hyway-page-events.feature`, `pages.feature`, `page-*.feature`, `boards.feature` and `board-motions.feature` cover it.
- **A game's pictures are drawn in `pictures.hyway`**, one `## <name> (&)` each: a size, then a line per shape (`box at 4 across, 4 down, 92 wide, 92 high, 30 round, filled #4674e9`). `## Inks` names phrases that come back, `## Icons` asks for icons that come with hyway (`core/hyway/writing/pictures/ICONS.ts`, and `icon_lines.rs` in Rust), a table draws a family of pictures, a picture with no size is a part of others, and `frame` lines make a figure's strip. `features/library/hyway-pictures.feature` covers it.
- **Written-out code is meant to be as fast as careful hand-written code.** `docs/hyway/optimization.md` lists where it is not yet, what was done and when each cost goes, and `tools/benchmark` (run by hand, not in CI) measures it. Solve it in the writer, not by bending a `.hyway` file, and add a cost you find in the same pull request.
- **The site shows a game's hyway files beside what they write**: a tab each for hyway, TypeScript, Rust and scenarios on the game's page. Its highlighter reads `tools/editor/highlighting/hywayGrammar.mjs`, as the editor's does, so a new word or mark in the language goes there too.
- **The editor** (`tools/editor`, `/editor/` on the site) edits a game's hyway files in the browser, with their problems at their lines, phrases offered where they fit and what they write beside them; it plays the game as it is written there and runs its scenarios. What a written-out page or test newly imports must be among `tools/editor/scripts/getLibraryScripts.mjs`, and a new use of `assert` or cucumber in written-out steps in `tools/editor/src/library`. It owns no logic: what it says comes from the library (`getHywayGameReport`, `getHywayOutline`, `getHywayGlossary`, `getHywaySuggestions`, `getFormattedHywayGame`), whose scenarios are in `features/library/hyway-editing.feature`. All but the last are TypeScript only, since only a page needs them. A new sentence that can begin a line of logic, or a new kind of item, goes into the suggestions too. The page's own scenarios are in `features/tools/editor.feature` (tag `@editor`).
- **The VS Code extension** (`tools/vscode`) shows a game's problems, offers phrases, formats, outlines and colours hyway files in VS Code, and is installed from the file `npm run package` makes there; it is not on the Marketplace. Like the editor it owns no logic: problems, phrases, outline and formatting come from the same library functions, so a new check or sentence reaches it through them, and its colours are `tools/editor/highlighting/hywayGrammar.mjs`. Its scenarios (`features/tools/vscode.feature`, tag `@vscode`) run inside VS Code.
- **Names are canonical phrases**, written as plain lowercase words with spaces (`tick interval ms`). `languages/hyway/maps/<language>.yaml` says how each language names functions, types and constants from them, and how it writes hyway's own types, values and simplest operations.
- **Written-out files are committed for now.** Later they will be built where they are needed, like `dist/`.
- **Documentation moves with the change.** A pull request that changes the language, a wrapping or a convention is ready for review only when `docs/hyway/`, this file, the READMEs and the skills in `skills/` describe it.

## Refactoring other projects

To refactor a project into small, tested, reusable pieces, follow `skills/hyway-refactor/SKILL.md` (overview in `docs/refactoring.md`).

## Editing files

- Write hand-authored files with your file-editing tools, including small edits to `package.json` and `.gitignore`. Do not use heredocs, `echo`/`printf` redirects, `sed -i` or `node -e` to write file contents.
- Use the shell for running programs (`git`, `npm`, `cargo`, `tsc`). Files that build tools generate (`dist/`, `ui/wasm/`) are fine.
- Create directories first (`mkdir`), then create files in a separate step.

## Commands

```sh
# Lint and format check for all TypeScript and JavaScript (run from the repo root)
npm install && npm run lint      # `npm run lint:fix` applies autofixes and Prettier
npm run test:lint-rules          # cucumber scenarios tagged @lint for tools/lint (features/tools)

# Rust lint and format (in languages/rust/core and in games)
cargo fmt --check && cargo clippy --all-targets --all-features -- -D warnings
cargo llvm-cov --fail-under-lines 95   # needs cargo-llvm-cov

# Games written in hyway: write their files, or check them (needs both npm installs and rustfmt)
npm run hyway -- build           # or `build snake` for one game
npm run hyway -- build --check
npm run hyway -- format          # lay out the hyway files themselves; `--check` only lists those that differ
npm run hyway -- check           # wrappings against the library exports they name, and exports with neither wrapping nor reason
cargo run --manifest-path languages/rust/core/Cargo.toml --bin hyway -- check   # the same command from the Rust toolchain: build, check and format

# TypeScript library: cucumber scenarios tagged @typescript, with coverage
cd languages/typescript && npm install && npm test

# Rust library: cucumber scenarios tagged @rust
cd languages/rust/core && cargo test

# Games: cucumber scenarios in features/games/<game>, both languages (TS needs the library's npm install first)
cd games && npm install && npm test --workspaces && cargo test
npx tsc -p <game>/ui/tsconfig.json
npm run build:ui:<game>         # needs wasm32-unknown-unknown target and wasm-bindgen-cli; `-- --skip-wasm` for TS only

# Release tool: cucumber scenarios tagged @release
cd tools/release && npm install && npm test

# TypeScript and Rust engines against each other, directly and in Chromium, once every game's UI is
# built with its wasm (see tools/parity/README.md)
cd tools/parity && npm install && npm test

# The algorithms page, in Chromium (see tools/algorithms/README.md; needs the library built)
cd tools/algorithms && npm install && npm run build && npm test

# The editor, in Chromium (see tools/editor/README.md; needs the library built)
cd tools/editor && npm install && npm run build && npm test

# The VS Code extension, in a VS Code it downloads (see tools/vscode/README.md; needs the library built)
cd tools/vscode && npm install && npm run package && npm test

# Benchmark, by hand (see tools/benchmark/README.md)
cd tools/benchmark/typescript && npm install && npm run benchmark
cd tools/benchmark/rust && cargo run --release

# Site (see site/README.md)
cd site && npm install && BASE=/ npm run build
```
