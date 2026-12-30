---
name: hyway-write
description: Write or change .hyway files, the hyway language's Markdown documents of Gherkin-styled sentences, shapes and scenarios. Use when asked to wrap a library export, describe a game or one of its rules in hyway, add a scenario or step sentence to a .hyway file, or keep a .hyway file in step with the code it describes.
---

# Hyway Write

> Status: `npm run hyway -- build <game>` (from the repository's root, after `npm install` there and in `languages/typescript`, with `rustfmt` installed) writes a game's code, features, tests and adapters from its hyway files, laid out. Never edit those files by hand: change the `.hyway` file and build. `npm run hyway -- check` compares every wrapping with the library exports it names. `npm run hyway -- format` lays the hyway files themselves out and writes today's words for earlier ones: run it before you build. The library suite (`features/library/markdown.feature`) fails when a `.hyway` file has more than one blank line between blocks, a blank line at its end, or spaces on a blank line inside a block.

Read `docs/hyway/guide.md` for the tour and `docs/hyway/grammar.md` for every rule before writing. Copy the shape of an existing file: `languages/hyway/core/math/ramp/ramped-number.hyway` for a wrapping, and for a game the one nearest to yours in `games/<game>/hyway/`: `snake` (a clock and a queue of inputs), `runner` (many moving parts and a table of waves), `2048` and `match-tile-group` (boards, sliding and matching), `ice-slide` (generated levels), `queue-sort` (undo and a solver), `shepherd` (chance and the forests).

## Decide what you are writing

| Asked for | Write | Where |
| --- | --- | --- |
| A library export made available to hyway | A wrapping | `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway` |
| A game's options, state, events, shared step sentences | `game.hyway` | `games/<game>/hyway/` |
| A game rule or its scenarios | An item in a topic file | `games/<game>/hyway/<topic>.hyway`, one per feature topic |
| What a player sees, a key, a button | `## Page` and `## Board` | `games/<game>/hyway/page.hyway` |
| A new library function | Not hyway: write it by hand in every language first (AGENTS.md, Library rules), then wrap it | `languages/<language>/` |

## The look of a file

- No code fences and no headings below level 2. What the toolchain reads is indented four spaces, with a blank line before and after, and each level inside a block is four more.
- A block is hyway unless it starts with `Scenario`, `Background` or a tag (Gherkin) or with a language's name in bold (`**rust**`, that language's code).
- `_name_` wherever a name is introduced: an input, a `let`, the item of an `each` or `any`, a placeholder in a step sentence. `*type*` around a type.
- Write the current words (`Where`, `Providing`, `Then`, `->`), the kind's symbol in an item heading (`## tick (#)`), and sentence words in lowercase.
- Write the short forms: no label where the heading says it (fields straight under `## options (*)`, steps straight under `## Steps`), `## coin value = 5` for a constant, a name once when it is its type's own (`Where _direction_`, `status` as a field), bare choice words (`status is won`), a field by its bare name when nothing else in scope has one (`width`, not `width of options`), and no `And` after `Then`.
- Leave early on one line with a guard: `give no unless on board of target`, `stop when spot is nothing`. Use `add ... to`, `take ... from` (a number), `remove ... from` (a list), `has` and `is empty` where they say it.
- No front matter: a file starts at its title. The folder says what the file is and `hyway.yaml` at the repository's root holds the format's version. A wrapping's title carries its kind, `# ramped number (%)`.
- A yes or no is `Providing yes or no` and `type: yes or no`, never `boolean`.
- A field with more than a type goes on one line in braces when the line fits in 80 columns and no value holds a comma; otherwise one key per indented line. `npm run hyway -- format` picks the layout, and writes the current words for those in the grammar's "Earlier words" table, which the build does not read. It also unquotes choice words, writes `width` for `width of options` and `remove` for a `take` from a list, wherever the whole game says that is safe.

## What is checked

- `npm run hyway -- format --check` fails when a `.hyway` file is not as `npm run hyway -- format` writes it. It leaves whatever it does not know as it is, and in a page it does not choose between a drawing's endings after commas and on lines of their own: lay those out by hand.
- `npm run hyway -- build --check` fails when any committed file of a game is not, byte for byte, what its hyway files write. A pull request runs it for every game with a `hyway/` folder.
- `cd languages/typescript && npm test` runs `features/library/markdown.feature` (every `.hyway` file's layout) and `features/library/hyway.feature` (the feature files and the whole `index.ts` and `lib.rs` of snake and Ice slide are written out and compared with the code in `games/`). The other games are held to theirs by `build --check` alone.
- Change a file in `games/<game>/hyway`, a wrapping it calls, or anything in that game's `index.ts` or `lib.rs`, and you change the others in the same commit. Those two files hold nothing the hyway files do not say: a type, a default, an import or a function added by hand fails the suite. An adapter module Rust builds with a feature goes under the layout's `features`. `npm run hyway -- build <game>` does it for you.
- A transition is written step by step (`let game = state;` in TypeScript, `self` in Rust) unless its changes all come at its end. Write a game's code in that pattern before its hyway file is expected to write it; "What is written out so far" in `docs/hyway/grammar.md` lists what each sentence becomes and what is not read yet.
- A game's constructor is a creation, `## new game (+)`, that takes the `options` (`Where _options_`, then `And _random_` last): it sets every other field of the state before anything reads it. In code it takes the options first and the random last, and the options have no optional fields (export the defaults for callers to spread).
- Refuse what a caller may get wrong with `But refuses when <condition> with "<message>"` (then `And when ...`), and what turns up on the way with `refuse with "<message>" when <condition>`. Name the numbers they check as constants in `game.hyway` (`## max gems = 12`) and put them in the message in braces (`{max gems}`). A game with several creations gives them one private creation to begin with (`do start level with level`), so the fields are set once.
- Ask about a list with `any _item_ in list where ...`, `every _item_ in list where ...` or `those _item_ in list where ...`; each takes the rest of its line, so it comes last in a condition. Write a fixed list of a shape's values as a table under `## <name> = list of *<shape>*`, not as logic.
- There are no parentheses. Name a part with `let` first when a line needs one: an item with two inputs inside a sum, or a call among the pairs of `a X with ...` or the inputs of another call.
- Search and board work with no rule of the game in it (sorting, matching, swapping, solving) belongs in the libraries with a wrapping, even when hyway could say it: it is shorter, faster and shared.
- Never write a borrow or a clone in the logic: the writer lends lists and shapes to Rust's items and clones only what is kept.
- Never write a conversion between Rust's number types in the logic: say where each number is kept and the writer turns it. A field kept in a type of its own has a `rust:` key, an item that provides one has `In rust, written as u32` indented under its `Providing`, and a wrapping whose export takes one has `taking _width_ as i32` (with a `because`) under its `In rust` line. See "Number types in Rust" in the grammar.
- Use a native block (`**rust**`, then the whole item as that language writes it) only where the logic cannot say it, with a sentence of prose above it saying why. Keep the item's `Then`: the other languages are written from it.

## A wrapping

1. Read the export in every language that has it. Note name, module, parameters, return type and anything idiomatic (a method, a borrowed argument, a constructor).
2. Title it with the canonical phrase from `docs/naming.md` and its kind's symbol (`# point in grid (?)`); add the phrase there if it is new. The file name is the phrase in kebab-case.
3. One `Where _name_ is *type*` line per input (`And` for each after the first; `Where _random_` alone when the name is the type's own) and a `Providing` line, in hyway's types (`integer`, `count`, `list of`, `or nothing`), not a language's. An input that is a function is a rule, named for the question it answers: `And _open_ is rule of *grid point* giving yes or no` (not `is open`).
4. `Wraps` gets one `In <language>, <export> from <module>` line per language that has the export. A type whose language needs an export to compare two values gets an `In <language>, equal by <export> from <module>` line. Add `called as` only when the use is not `export(inputs in order)`. Every `called as`, `written as`, `providing` or `changing` line is followed by a `because` line.
5. The `Steps` block (labelled, since a wrapping has no `## Steps` heading) and the scenarios come from the export's existing scenarios in `features/library/`, with the same step text. Tag a scenario that only one language binds today (`@rust`).
6. A type that is one of several shapes, or holds itself, lists no fields (`json value`); say so under `## Notes`. An export that only one language has gets that language's line alone, and a note that a game cannot call it in the other.
7. Run `npm run hyway -- check` and mend whichever side is wrong. When you change a library export that has a wrapping, change the wrapping in the same commit. A `called as` line that does more than hand the inputs over, and a `But refuses`, are not checked: read those yourself.
8. A new library export needs a wrapping in the same pull request. Only when a hyway file could not use it (a class changed in place, a type only one language needs), give it a line with the reason in `languages/hyway/unwrapped.yaml`. The check fails for an export with neither, and for a line whose export has since been wrapped or removed.

## A game

1. Read the game's TypeScript, Rust and features side by side. Where the two languages differ in structure, follow the one the newer games use and record the difference under `## Notes`.
2. `game.hyway`: the display name as the title, the description the site shows, then `options (*)`, the choice items `(|)`, `event (!)` and `game state ($)`, each followed by its fields or choice words with no label, then `## Layout`, `## Engine` and `## Steps`. Give a field a language key (`rust: u32`) only where that language's type is not what the map (`languages/hyway/maps/<language>.yaml`; grammar, Maps) would pick, and list in `## Layout` every name the code spells differently from the map. Change a map only for what every game should say, since it changes them all. Start `## Layout` with `topics: movement, steering, ...`, the order the topics are written in: the way a reader would want to meet the rules.
3. One topic file per feature file, with the feature's name and description as its title and first paragraph, and the feature's scenarios copied unchanged to the end of the file (no `Feature:` line, no language tags).
4. Put each rule in the topic it belongs to as `## <phrase> (<symbol>)`. State changes are transitions `(#)` using `set`, `emit`, `do` and `stop`; what starts a new state is a creation `(+)`, which no transition can `do`; pure values are functions `(%)` or predicates `(?)` ending in `give`. `~` before the symbol keeps an item private.
5. Start the logic with `Then` on its first sentence only; the sentences after it start with their own word.
   A call of an export that takes a rule gets it in a line indented under the sentence (`where _point_ is open when ice has point`, `where next node of _node_, _step_ is ...`), one line per rule. The call must be the whole value of a `let`, `give` or `set`.
6. Every step sentence any scenario uses gets its meaning once, under `## Steps` in `game.hyway`. Use `native` only when hyway cannot say it: a game with a `native` step cannot have its step file written yet. A step has at most two placeholders; hand more over as a table. Each placeholder needs one line that fixes its type (an input it is handed to, a field it is put in, a value an `expect` compares it with, or a `where ... written` line). Give a transition's input a name of its own, not a state field's (`Where _wanted_ is *mood*`, not `Where _mood_`): the name would mean the input, so the item could not read or change that field.
   A board drawn as a table is `where _board_ is list of list of *cell* from the table`, with a `written: "#"` key on each of the choice's words. A refusal is `expect new game with options, seeded random of 0 refuses with message`. To compare two games, keep something of the first with `let _earlier board_ be grid` before the second starts.
7. Build the game after changing `## Steps`: its test files (`typescript/tests/`, `rust/tests/cucumber/`) are written from it. Then run the game's scenarios in both languages.
8. Say what a renderer reads and does under `## Engine` in `game.hyway`: `options` (the ones a host sets one by one), `random` (the export that makes a random from a seed, if the game draws), then `shows` and `does`, one indented line each, as `name` or `name: source` (`rocks: rocks of level`). What may cross is listed under Engine in the grammar; put a function that is dear to work out under `does`, so it runs only when asked; one of `does` must be a creation. Add `reports: events` only when a renderer animates from the events, since they are built and handed over on every call. Build the game after changing `## Engine`: the bindings (`rust/src/wasm.rs`) and the engines (`ui/engine*.ts`) are written from it.
9. Say what the player sees and does in `page.hyway` when the board is pictures, as snake's (they jump from cell to cell), 2048's and Ice slide's (they move), and Queue sort's and Shepherd's (they stand anywhere, in any size, and may be pressed): `## Page` (title, numbers shown, buttons, controls, settings and their groups, options from the address, keys, clock, steps, how long slides take, room around the board, what leaving does, a message, a line of help, overlays, a guide of cards) and `## Board` (`draw <picture> at <grid point>` or `at <number> across, <number> down, <number> wide`, back to front, ending in `, sliding`, `, popping in` or `, fading out` for a picture that moves; longer endings such as `pressed:`, `swiped:` and `named:` go on lines under it). Name every picture that can be pressed, or keys and screen readers cannot reach it. Constants and functions that word a text (`Providing *text*`, `give "{moves} slides"`) stand in the same file and are the page's own. See Page in the grammar. Everything it names must be under `## Engine` or be the page's own, `width` and `height` too, and each picture must be a file in `ui/svg/`. Build the game, delete the hand-written files it replaces, and play both boards in a browser. A picture fills its whole cell, so a gap between tiles goes into the picture (a wider `viewBox`). For a world that moves past, as Runner's, list each figure's size, frames and poses under `## Pictures`, draw it `standing` with `posed: <text>, for <ticks>`, let the land go `scrolling by <number>`, and keep a steady clock with `ticks: <count> each second while <condition>`; the condition should hold only while something moves, so that a page at rest draws nothing. For a board that plays out one event after another, as Match tile group's, give the page a state of its own (`## view ($)`, `## new view (+)`), a transition that takes an event in (`steps: see each event`) and pictures that say what they do now (`sliding to`, `falling from`, `bursting`, `freezing`, `breathing` and the like, each with its `after <number> ms` and `when <condition>`); the engine must say `reports: events`. What the player has picked goes in that state too, set by the page's own transitions.
10. When a topic is removed or renamed, delete its old feature file by hand: the build never deletes.
11. For a new game, or an engine or page that takes something new, say how the parity check plays it (`tools/parity/README.md`, "Adding a game") and run it: it compares the TypeScript and Rust versions as a player sees them.

## Check by hand

- Every phrase the logic calls has a wrapping or is an item of the same game.
- Every name resolves: an input, a `let`, a state field or a known phrase. No name starts or ends with a reserved word (grammar, Names).
- Every path of a function ends in `give`; a transition changes state only with `set`.
- At most 3 inputs, no boolean flag inputs, no numbers other than -1, 0, 1 and 2 without a name, at most 40 lines of logic.
- Scenario text matches a defined step exactly.
- No bare field name is shared by two things in scope, and no bare choice word is also a name in scope; where one is, write `of` or quote the word.
- The file follows the block order in `docs/hyway/grammar.md`, Formatting.

## Rules

- Never write into `languages/typescript` or `languages/rust` from a `.hyway` file's point of view: a wrapping describes, it does not replace.
- Do not invent syntax. If the grammar cannot say something, write it the closest legal way, add the gap to "Open points" in `docs/hyway/grammar.md`, and say so in your report.
- When the grammar does gain a word or a mark, add it to the site's highlighter (`site/scripts/lib/hyway-grammar.mjs`) in the same pull request.
- Do not bend a `.hyway` file to make the written code faster. The writer is where that is solved, for every game: add the cost and when it will be dealt with to `docs/hyway/optimization.md`. A change to the writer for speed says what it gained on `tools/benchmark`. In a wrapping, say `taking _input_ as impl IntoIterator<Item = ...>` where the Rust export goes through a list once, so that callers need not collect one.
- When you change code that a `.hyway` file describes, change the file in the same pull request, and the other way round.
- Before a pull request is ready for review, update whatever describes the change: `docs/hyway/`, `AGENTS.md`, the READMEs and the skills.
