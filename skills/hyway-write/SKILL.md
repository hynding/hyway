---
name: hyway-write
description: Write or change .hyway files, the hyway language's Markdown, YAML and Gherkin documents. Use when asked to wrap a library export, describe a game or one of its rules in hyway, add a scenario or step sentence to a .hyway file, or keep a .hyway file in step with the code it describes.
---

# Hyway Write

> Status: phase 0 of the hyway language. No toolchain reads `.hyway` files yet, so you are the checker: nothing fails if a file is wrong.

Read `docs/hyway/guide.md` for the tour and `docs/hyway/grammar.md` for every rule before writing. Copy the shape of an existing file: `languages/hyway/core/math/ramp/ramped-number.hyway` for a wrapping, `games/snake/hyway/` for a game.

## Decide what you are writing

| Asked for | Write | Where |
| --- | --- | --- |
| A library export made available to hyway | A wrapping | `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway` |
| A game's options, state, events, shared step sentences | `game.hyway` | `games/<game>/hyway/` |
| A game rule or its scenarios | An item in a topic file | `games/<game>/hyway/<topic>.hyway`, one per feature topic |
| A new library function | Not hyway: write it by hand in every language first (AGENTS.md, Library rules), then wrap it | `languages/<language>/` |

## A wrapping

1. Read the export in every language that has it. Note name, module, parameters, return type and anything idiomatic (a method, a borrowed argument, a constructor).
2. Title it with the canonical phrase from `docs/naming.md`; add the phrase there if it is new. The file name is the phrase in kebab-case.
3. `Given` and `Gives` use hyway's types (`integer`, `count`, `list of`, `or nothing`), not a language's.
4. `Wraps` gets one entry per language that has the export: `from`, `export`, and `call` only when the use is not `export(inputs in order)`. Every `call`, `gives` or `changes` carries a `why`.
5. `Sentences` and `Scenarios` come from the export's existing scenarios in `features/library/`, with the same step text. Tag a scenario that only one language binds today (`@rust`).
6. Add the phrase to the table in `languages/hyway/README.md`.

## A game

1. Read the game's TypeScript, Rust and features side by side. Where the two languages differ in structure, follow the one the newer games use and record the difference under `## Notes`.
2. `game.hyway`: the display name as the title, the description the site shows, then `options`, the `choice` items, `event` and `game state`. Give a field a language key (`rust: u32`) only where that language's type is not what the map would pick.
3. One topic file per feature file, with the feature's name and description as its title and first paragraph, and the feature's scenarios copied unchanged into `## Scenarios` (no `Feature:` line, no language tags).
4. Put each rule in the topic it belongs to as `## <phrase> (<kind>)`. State changes are `transition` items using `Set`, `Emit`, `Do` and `Stop`; pure values are `function` or `predicate` items ending in `Give`.
5. Every step sentence any scenario uses is bound once in `game.hyway` under `## Sentences`. Use `native: yes` only when one line of hyway cannot say it.

## Check by hand

- Every phrase a `How` block calls has a wrapping or is an item of the same game.
- Every name resolves: an input, a `Let`, a state field or a known phrase.
- Every path of a function ends in `Give`; a transition never assigns outside `Set`.
- At most 3 inputs, no boolean flag inputs, no numbers other than -1, 0, 1 and 2 without a name, at most 40 lines to a `How`.
- Scenario text matches a bound sentence exactly.
- The file follows the part order in `docs/hyway/grammar.md`, Formatting.

## Rules

- Never write into `languages/typescript` or `languages/rust` from a `.hyway` file's point of view: a wrapping describes, it does not replace.
- Do not invent syntax. If the grammar cannot say something, write it the closest legal way, add the gap to "Open points" in `docs/hyway/grammar.md`, and say so in your report.
- When you change code that a `.hyway` file describes, change the file in the same pull request, and the other way round.
- Before a pull request is ready for review, update whatever describes the change: `docs/hyway/`, `AGENTS.md`, the READMEs and the skills.
