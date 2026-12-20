# hyway grammar

The reference for `.hyway` files. Read `guide.md` first for the tour. This is version 1 of the format (`hyway: 1` in the front matter), written by hand before any toolchain exists; the pilots it was checked against are in `languages/hyway/` and `games/snake/hyway/`.

## A file

A `.hyway` file is Markdown with YAML front matter. Three block languages appear inside it, each in a fenced code block tagged with its name:

| Fence | Holds |
| --- | --- |
| `yaml` | Shapes: inputs, outputs, fields, choices, values, wraps, refusals, sentences |
| `hyway` | Logic: the sentences under a `How` heading |
| `gherkin` | Behavior: the scenarios under a `Scenarios` heading |

Everything outside a fenced block is prose. Prose directly under a title or an item heading is that thing's description; prose anywhere else is documentation only.

### Front matter

```yaml
---
hyway: 1          # format version, required
kind: function    # what the file holds, required
---
```

| `kind` | The file is | Lives in |
| --- | --- | --- |
| `function`, `predicate`, `type`, `choice`, `constant`, `options` | A wrapping: one library export under its canonical phrase | `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway` |
| `area` | A library folder: its name, purpose and layer | `languages/hyway/<layer>/<area>/index.hyway` |
| `game` | A game: its description, options, state, events, shared sentences and layout | `games/<game>/hyway/game.hyway` |
| `topic` | One topic of a game: several items and the topic's scenarios | `games/<game>/hyway/<topic>.hyway` |

File names are the title in kebab-case: `ramped number` is `ramped-number.hyway`.

### Titles and items

- A wrapping holds one item. Its level-1 title is the item's canonical phrase and its parts are level-2 headings.
- A `game` or `topic` file holds several items. Its level-1 title is the game's or topic's display name. Each item is a level-2 heading, `## <canonical phrase> (<kind>)`, and the item's parts are level-3 headings. The kind may be prefixed with `private` for an item other files cannot call.
- `## Scenarios`, `## Sentences` and `## Layout` at level 2 of a `game` or `topic` file belong to the file, not to an item.

Item kinds: `function`, `predicate`, `transition`, `type`, `choice`, `constant`, `options`, `state`, `events`.

### Parts

| Heading | Block | In | Holds |
| --- | --- | --- | --- |
| `Given` | `yaml` | function, predicate, transition | Inputs, in order: `name: type` |
| `Gives` | `yaml` | function | The output type, as one YAML scalar |
| `Wraps` | `yaml` | any wrapping | How each language reaches the export |
| `How` | `hyway` | function, predicate, transition | The logic |
| `Refuses` | `yaml` | function, predicate, transition | Invalid arguments: a list of `when` and `message` |
| `Fields` | `yaml` | type, options, state, events | Named fields |
| `Choices` | `yaml` | choice | The lowercase canonical words, each with a description |
| `Value` | `yaml` | constant | The value |
| `Sentences` | `yaml` | any | The step sentences its scenarios use |
| `Scenarios` | `gherkin` | any | Scenarios, exactly as in a feature file |
| `Notes` | prose | any | Documentation that is never compiled |
| `Native` | one block per language | function, predicate, transition | Hand-written code for what `How` cannot say |

A wrapping has `Wraps`. A definition has `How` (or `Fields`, `Choices`, `Value`). A wrapping may have both: its `How` is then the fallback for a language with no entry under `Wraps`.

## Names

A name is one or more lowercase words separated by single spaces: `tick interval ms`, `input queue`. It is the canonical phrase of `docs/naming.md`, and each language's map spells it (`tickIntervalMs`, `tick_interval_ms`).

- The words `a`, `an`, `the` before a name are ignored: `the snake` is `snake`.
- Reserved words cannot start or end a name: the sentence words (`Let`, `When`, `Otherwise`, `Give`, `Set`, `Emit`, `Do`, `Stop`) and the expression words (`of`, `is`, `not`, `and`, `or`, `with`, `without`, `in`, `as`, `where`, `when`, `otherwise`, `then`, `each`, `those`, `any`, `every`, `first`, `last`, `count`, `nothing`, `yes`, `no`, `be`, `to`, `its`).
- A line is split into names by the names in scope: inputs, `Let` names, the fields of the state in a transition, and every phrase the library index knows. The longest name that matches wins. A name the reader cannot resolve is an error, never a guess.
- Backticks force a reading where two splits are possible: `` `spawn gap` of state ``.

## Types

| Type | Means |
| --- | --- |
| `number` | A 64-bit float |
| `integer` | A whole number, positive or negative |
| `count` | A whole number of at least 0 |
| `boolean` | `yes` or `no` |
| `text` | A string |
| `list of <type>` | An ordered list |
| `<type> or nothing` | A value that may be missing |
| `random` | A source of numbers in [0, 1) |
| a canonical phrase | A `type`, `choice`, `options`, `state` or `events` item: `grid point`, `direction` |
| `<name>` in angle brackets | A placeholder for any one type, the same wherever it repeats in the item: `list of <item>` |

A language's map says what each type is in that language. A field or input may override it for one language with a key named after the language (see Fields).

## YAML shapes

### Given and Gives

```yaml
# Given
start: integer
limit: integer
```

```yaml
# Gives
integer
```

Inputs keep their order. Injected randomness and time are last. A predicate has no `Gives`; it gives a `boolean`. A transition changes the state and gives the events it emitted; it has a `Gives` only when it also answers a question, as `set direction` says whether the turn was accepted.

In a game, a function or transition reads the state's fields by name without taking the state as an input. An item with no inputs is used by its bare phrase: `next head`, `empty cells`.

### Wraps

One entry per language that has the export. Keys:

| Key | Meaning |
| --- | --- |
| `from` | The package entry point or module to import from |
| `export` | The exported name to import |
| `call` | How to write the use, when it is not `export(inputs in order)`. Inputs appear as `{name}` |
| `type` | For a `type` wrapping with no export: the type as written in that language |
| `gives` | The type the export really returns, in that language's words, when it differs from what `Gives` maps to |
| `changes` | For an export that changes an input in place: the input's name |
| `why` | Required with `call`, `gives`, `changes` or a name that breaks the language's naming rule: the reason for the idiom |

```yaml
typescript:
  from: hyway/core
  export: getOppositeDirection
rust:
  from: hyway_core::math::geometry
  export: Direction
  call: "{direction}.opposite()"
  why: Rust reads better with a method on the enum
```

An entry with a `call` and no `from` imports nothing: it is how a language's own syntax stands in for an export another language needs.

### Fields

```yaml
input buffer:
  type: count
  default: 2
  about: Max queued direction inputs, so quick key sequences aren't lost.
  rust: usize
```

`type` is required. `default` is required in `options`. `about` becomes the field's doc comment. A language key overrides the mapped type for that language only. `name: type` is the short form for a field with nothing else to say.

In an `events` item each top-level key is one event and its value is that event's fields:

```yaml
move:
  head: grid point
  tail: grid point or nothing
win: {}
```

### Choices

```yaml
wall: The snake left the board.
self: The snake ran into its own body.
```

Each language spells a choice by its map, unless the choice names the spelling: `self: { about: ..., rust: SelfCollision, why: Self is reserved in Rust }`.

### Refuses

```yaml
- when: count < 0
  message: count must not be negative
```

`when` is a condition in the expression language. In a wrapping it documents what the export rejects; in a definition it is written out as the language's own error (`RangeError`, a panic) with that message.

### Sentences

The step sentences the file's scenarios use, each bound to a line of the `hyway` language.

```yaml
- given: the game has started
  do: Do start
- given: the food is at {x},{y}
  do: Set food to a grid point with x: x, y: y
- when: I turn {directions}
  each: direction in directions
  do: Do set direction with direction
- then: the status should be {status}
  expect: status is status
```

| Key | Meaning |
| --- | --- |
| `given`, `when`, `then` | The sentence. `{name}` is a parameter; its type is the type of that name in the bound line. In a scenario a number is written bare, a text or choice in double quotes, and a list comma-separated inside one pair of quotes |
| `do` | One `hyway` line to run, or several as a YAML block (`do: \|`) |
| `each` | Runs `do` once per item of a list parameter |
| `expect` | A condition that must hold. `<call> refuses with <message>` expects the call to be refused with that message |
| `table` | For a sentence followed by a two-column table: the `options` item it fills |
| `as` | The type of a parameter the bound line does not fix, and how a value is `written`: `points: list of grid point written "x,y"` (items of such a list are space-separated) |
| `native` | `yes` for a sentence that each language's step code binds by hand, because a line of hyway cannot say it |

A scenario has a world: a name bound by `Let` in one sentence is there for the sentences after it, and `Set` may change it. In a game the world also holds the game's state, so state fields are in scope by name, and `events` is the list the last transition gave.

A sentence is defined once per game (in `game.hyway`) or once per wrapping. A scenario using a sentence no file defines is an error.

## The `hyway` block

One sentence per line. Indentation of two spaces makes a line belong to the `When` or `Otherwise` above it. A sentence starts with a capitalised sentence word.

| Sentence | In | Meaning |
| --- | --- | --- |
| `Let <name> be <expression>` | all | Names a value. A name is given once and never changes |
| `When <condition>` | all | Runs its indented lines when the condition holds |
| `Otherwise when <condition>` | all | The next branch of the `When` above |
| `Otherwise` | all | The last branch |
| `Give <expression>` | function, predicate, a transition with `Gives` | The result. Every path ends in one |
| `Set <field> to <expression>` | transition | Changes one field of the state |
| `Emit <event>` or `Emit <event> with <field>: <expression>, ...` | transition | Adds an event to the ones the transition gives |
| `Do <transition>` or `Do <transition> with <expression>, ...` | transition | Runs another transition of the same game on the same state; its events are added in order |
| `Stop` | transition | Ends the transition here |

A transition is the only place state changes. Each language applies `Set` in its own idiom: TypeScript returns a new state, Rust changes the one it was given.

### Expressions

From loosest to tightest binding:

| Form | Meaning |
| --- | --- |
| `<a> when <condition>, otherwise <b>` | One of two values |
| `<a> or <b>` | Either holds |
| `<a> and <b>` | Both hold |
| `not <a>` | The opposite |
| `<a> is <b>`, `<a> is not <b>`, `<`, `<=`, `>`, `>=` | Comparison. `is` compares values, never identity |
| `<a> + <b>`, `<a> - <b>` | Sum, difference |
| `<a> * <b>`, `<a> / <b>`, `<a> divided down by <b>`, `<a> modulo <b>` | Product, quotient, whole quotient rounded down, remainder |
| `-<a>` | Negation |
| `<field> of <value>` | A field |
| `<phrase> of <a>, <b>, ...` | A call to a wrapping or a function, inputs in order |
| `( ... )` | Grouping |

Values:

| Form | Meaning |
| --- | --- |
| `12`, `-3`, `0.5` | Numbers |
| `"playing"` | A choice word or a text |
| `yes`, `no` | Booleans |
| `nothing` | The missing value |
| `a <type> with <field>: <expression>, ...` | A new value of a `type` |
| `no <plural>` | An empty list: `no events` |
| `smaller of <a> and <b>`, `larger of <a> and <b>` | The lesser or greater of two numbers |
| `kind of <event>` | An event's name, as a choice word: `"spawn food"` |

Lists:

| Form | Meaning |
| --- | --- |
| `first of <list>`, `last of <list>` | An end of a list that is known not to be empty |
| `first of <list> or nothing` | An end of a list that may be empty |
| `count of <list>` | Its length |
| `<list> without its first`, `<list> without its last` | The list less one end |
| `<item> then <list>`, `<list> then <item>` | The list with one more item at the start or the end |
| `each <name> in <list> as <expression>` | A new list, one value per item |
| `those <name> in <list> where <condition>` | The items that pass |
| `any <name> in <list> where <condition>`, `every <name> in <list> where <condition>` | Whether some or all pass |
| `<a> up to <b>` | The whole numbers from `a` to just below `b` |

A `hyway` block has no loops, no reassignment and no I/O. What needs them belongs in a library, behind a wrapping.

## Game files

`game.hyway` holds what every topic shares:

- The title is the game's display name; the prose under it is the game's description (the `//!` comment the site reads).
- `## options (options)`, `## game state (state)`, `## event (events)` and the game's `choice` items.
- `## Sentences` for the sentences more than one topic uses.
- `## Layout`, a YAML map per language: `module` names the one written-out file every item goes to, for a game whose modules are not one per topic, and `names` lists the items this game's code calls something other than what the map would spell.

```yaml
typescript:
  module: index
  names:
    status: GameStatus
rust:
  module: lib
```

With no `Layout`, a topic file writes one module named after the topic, in each language's file style.

A topic file's title and first paragraph are the feature's name and description. Its `## Scenarios` block holds the topic's scenarios and an optional `Background`; the `Feature:` line and the language tags are written from the title and from the languages the game targets.

## Formatting

`hyway format` will enforce these; write them by hand until it exists.

- Front matter first, then the title, then the description.
- Parts in this order: Given, Gives, Wraps, Refuses, How, Fields, Choices, Value, Native, Sentences, Scenarios, Notes.
- One blank line around headings and fenced blocks.
- YAML uses two-space indentation and no flow style past one line.
- Gherkin uses four-space indentation, as the feature files do.

## Open points from the snake pilot

Writing snake by hand showed what version 1 does not settle. Each needs an answer before the emitters are built.

1. **Numeric width in Rust.** Snake's Rust fields are `i32`, `u32` and `usize` while the library's `ramped_number` takes `i64`. The pilot records each width as a per-field language override and leaves the conversions (`i64::from`, `u32::try_from(...).expect(...)`) to the emitter. The `expect` message has no source in the hyway file yet.
2. **Borrowing and copying.** `random_item` returns `Option<&T>` in Rust and snake calls `.copied()`. The wrapping states that with `gives`; when to copy is the emitter's decision and needs a rule.
3. **Collections.** Rust's snake and input queue are `VecDeque`; `list of` maps to `Vec`. The pilot overrides the type per field. `then`, `without its last` and `first of` must then be written as `push_front`, `pop_back` and `front` for that field.
4. **Private helpers differ between the languages.** TypeScript names `takeQueuedDirection`, `getNextHead` and `isSamePoint`; Rust inlines them. One source can only write one shape, so the two must be brought to the same set of helpers first (see the plan, "What exactly the same code means").
5. **Constructors.** `new game` is a function returning a state and events in TypeScript and `GameState::new` returning a tuple in Rust. The pilot marks it as a transition that starts from a new state; the `Layout` or the map must say which form each language takes.
6. **Queries on the state.** `tick interval ms` and `empty cells` are functions of the state in TypeScript and methods in Rust. The pilot writes them as functions that read state fields by name.
7. **Step files.** Snake's step definitions are grouped into `board`, `game` and `tick` files, not by topic. `Sentences` does not yet say which step file a sentence is written to.
8. **Sentences that only one test needs.** `the food should not be on the snake` and `the events should include {name}` assert through helper code in the step files. `expect` covers them as conditions, but the written-out step will not match the hand-written one until those are normalised.
