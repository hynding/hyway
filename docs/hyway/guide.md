# The hyway language

hyway is a way to write a rule once, as a document, and have it written out as code, scenarios and step definitions in every language the libraries support. A `.hyway` file is Markdown that mixes three things you already use here:

| Syntax | Job |
| --- | --- |
| Markdown | Structure and explanation: headings name things by their canonical phrase, prose describes them |
| YAML | Shape: fields, choices, options, written as indented `key: value` lines |
| Gherkin | Behavior: the scenarios every language must pass, and the look of everything else |

The rest is hyway's own: short sentences laid out the way Gherkin lays out steps, with `Where`, `Providing` and `Then` in place of `Given`, `When` and `Then`, and nothing said twice.

**Status.** This is phase 0: the format is written down and tried by hand on snake. No toolchain reads these files yet, so nothing is generated from them and the hand-written code is still the source. `grammar.md` is the reference; this guide is the tour. The first piece of phase 1 exists: the libraries can read a file's blocks (`getParsedMarkdown`, `parsed_markdown`) and write them back, and the library suite fails if a `.hyway` file is not in that layout. Snake's logic is also written out, to test the syntax on real code: its hyway files give all four of its feature files and every function and method of the game in TypeScript and in Rust as they stand, and a scenario fails when they part ways. None of it is a native block: Rust's number types are turned into one another from where each number is kept and put. Its two source files are now written whole: the description, the imports the code names, the types with the options' defaults, and the functions. So are its test files: the step definitions, the parsing module and the world of each language come from the `## Steps` of `game.hyway`. So are the adapters and the test runners. Only the renderers, the assets and the manifests are still written by hand (see "What is written out so far" in `grammar.md`). Ice slide is the second game: its logic, features, tests and adapters are what `games/ice-slide/hyway` writes. To see both sides at once, open either game's page on the site: the hyway files and the TypeScript, Rust and scenarios they write are in tabs beside the game.

## The two sorts of file

- A **wrapping** presents one export of the hand-written libraries under its canonical phrase, and says how each language reaches it. The libraries in `languages/typescript` and `languages/rust` stay hand-written; hyway never writes into them.
- A **definition** is new work written in hyway on top of wrappings: a game's rules, state and scenarios. It is written out per language as calls into that language's own library.

## How a file looks

There are no code fences. A heading names a thing, the prose under it describes it, and what the toolchain reads is indented four spaces beneath. An indented block is hyway unless it starts with `Scenario` (then it is Gherkin) or with a language's name in bold, such as `**rust**` (then it is that language's code).

Two marks carry meaning inside a block:

- `_name_` introduces a name. The site and the editor underline it.
- `*type*` is a type. They show it in italics.

## A wrapping

`languages/hyway/core/math/ramp/ramped-number.hyway` wraps `getRampedNumber` and `ramped_number`:

```text
# ramped number (%)

Starts at `start`, moves by `step` per count, and never passes `limit`.
Works for both rising and falling ramps.

    Where _start_ is *integer*
    And _limit_ is *integer*
    And _step_ is *integer*
    And _count_ is *integer*
    Providing *integer*

    Wraps
        In typescript, getRampedNumber from hyway/core
        In rust, ramped_number from hyway_core::math::ramp

    Steps
        Then ramping _start_ to _limit_ by _step_ over _count_ steps should give _result_
            expect ramped number of start, limit, step, count is result

    Scenario: a ramp stops at its limit
        Then ramping 140 to 60 by -4 over 100 steps should give 60
```

Reading it top to bottom:

- Nothing sits above the title. The folder says the file is a wrapping, and `hyway.yaml` at the repository's root says which version of the format the project writes.
- The **title** is the canonical phrase and its kind (`%`, a function). Everything else in hyway calls this export `ramped number`, whatever a language names it.
- **Where** and **Providing** are its inputs and output in hyway's own types.
- **Wraps** is where each language keeps it. An idiom is stated here once, with a reason, instead of in every file that uses the export:

  ```text
  In rust, random_item from hyway_core::data_structures::arrays
      called as random_item(&_items_, _random_)
      because it borrows the slice
  ```

- **Steps** gives each step sentence its meaning in hyway, so step definitions need no hand-written code.
- **Scenarios** are plain Gherkin. They run against every wrapped language, which is the proof that the languages agree.

## A definition

A game is one `game.hyway` plus one file per topic. This is snake's speed rule, from `games/snake/hyway/eating.hyway`:

```text
## tick interval ms (%)

Milliseconds between ticks; speeds up as food is eaten.

    Providing *count*
    Then give ramped number of base interval ms, min interval ms, -speedup ms, food eaten
```

`(%)` says the item is a function. `base interval ms` is a field of the options, and its bare name is enough because nothing else in scope has one. `ramped number` is looked up in its wrapping, so the same line becomes `getRampedNumber(...)` in TypeScript and `ramped_number(...)` in Rust, each with its own import.

Some exports ask a question as they work, and a line under the call answers it. `open path` goes on for as long as a point is open, and the game says what open means:

```text
let _path_ be open path of piece, direction
    where _point_ is open when ice has point
```

Rules that change the game are **transitions**, marked `(#)`. They read like the rule you would say out loud:

```text
## tick (#)

    Where _random_
    Then stop unless status is playing
    do take queued direction
    let _next_ be next head
    when next is nothing
        do die with wall
        stop
    let _eating_ be next is food
    let _body_ be snake when eating, otherwise snake without its last
    when body has next
        do die with self
        stop
    let _tail_ be nothing when eating, otherwise last of snake
    set snake to next followed by body
    emit move with head -> next, tail
    do eat with random when eating
```

- Only the first sentence takes `Then`. `Where _random_` needs no type, because the name is the type's own.
- `set` changes a field of the state, `add ... to` and `take ... from` grow and shrink a number, `add ... to` and `remove ... from` do the same for a list, `emit` adds an event, `do` runs another transition, `stop` ends this one.
- A sentence may end in `when` or `unless`, which is how a rule leaves early on one line.
- Choice words are bare (`playing`, `wall`), and a list answers `has` and `is empty`.
- A field gets its value with an arrow, `emit move with head -> next, tail`, and a pair whose two sides are the same name is written once.
- TypeScript writes a transition as a function returning a new state and its events; Rust writes it as a method that changes the state and returns the events. The hyway file says what changes, not how, so a faster way to write it reaches every game (`optimization.md` lists what is planned).

What starts a game is a **creation**, marked `(+)`: `## new game (+)`. It is written like a transition, but has no state yet, so it first sets every field the state has. A game may have several, and one may begin with what another gives:

```text
## new game (+)

    Where _options_
    And _random_
    But refuses when gems of options > max gems with "gems must be at most {max gems}"
    Then let _level_ be retried result of generation attempts
        where attempt is tried level of options, random
    refuse with "could not generate a level with these options" when level is nothing
    do start level with level
```

- `But refuses when` checks what the item is given before anything else, and `refuse with` stops on the way. Both are an error with that message.
- `max gems` is a constant, `## max gems = 12`. A shape only this game has is an item too, `## level (@)`.
- `each _cell_ in collected` with lines indented under it runs them once per item.

The kinds and their symbols:

| Symbol | Kind | Symbol | Kind |
| --- | --- | --- | --- |
| `%` | function | `@` | type |
| `?` | predicate | `\|` | choice |
| `#` | transition | `=` | constant |
| `$` | state | `*` | options |
| `!` | events | `+` | creation |
| `~` | private, before another symbol | | |

The word works too (`## tick (transition)`); `hyway format` will write the symbol.

A yes or no answer is `Providing yes or no`, the same words `give yes` and `give no` use.

The kinds that hold data need no label, because the heading has said what follows, and a constant is its heading alone. A field with more than a type is on one line in braces when it fits in 80 columns, and on indented lines otherwise:

```text
## status (|)

    ready: A new game that has not started.
    playing: The snake moves on every tick.

## game state ($)

    options
    food: grid point or nothing
    status

## coin value = 5
```

## Names are plain words

A name is the canonical phrase itself, spaces included: `tick interval ms`, `input queue`, `food eaten`. Each language's map (`languages/hyway/maps/<language>.yaml`) spells it: `tickIntervalMs`, `tick_interval_ms`. Leading `a`, `an` and `the` are ignored, so a line can read as a sentence.

## Where files go

| What | Path |
| --- | --- |
| A wrapping | `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway`, mirroring the library's folders |
| A language's map | `languages/hyway/maps/<language>.yaml` |
| A game | `games/<game>/hyway/game.hyway` and `games/<game>/hyway/<topic>.hyway` |
| This guide and the grammar | `docs/hyway/` |

## Writing one

1. Find or choose the canonical phrase (`docs/naming.md`). It is the title and the file name. A file starts at its title, with no front matter.
2. For a library export, write a wrapping: `Where`, `Providing`, `Wraps`, then `Steps` and the scenarios taken from the export's existing feature.
3. For a game rule, add an item to the topic it belongs to. Use only phrases that have a wrapping or are defined in the same game.
4. Put the topic's scenarios at the end of its file and any new step sentence under `## Steps` in `game.hyway`.
5. Say what a renderer reads from the game and does to it under `## Engine` in `game.hyway`; the adapters between the game and its renderers are written from it (grammar, Engine).
6. Keep to the limits the code rules already set: at most 3 inputs, no boolean flag inputs, no magic numbers, 40 lines of logic.

## What comes next

The build plan has ten phases. Phase 1 reads these files (Markdown and Gherkin readers, the document model). Phase 2 checks wrappings against the real exports and writes their scenarios and steps. Later phases run definitions in memory and then write them out, with the bar fixed in advance: the code already in `games/`, reproduced exactly. The points that the snake pilot raised, and what was decided about each, are at the end of `grammar.md`. How the written-out code gets faster, and when, is in `optimization.md`.
