# hyway grammar

The reference for `.hyway` files. Read `guide.md` first for the tour. This is version 1 of the format (`hyway: 1` in the project's `hyway.yaml`). The files are in `languages/hyway/` and `games/<game>/hyway/`, and `hyway build` writes all eight games from them (see "Building").

## A file

A `.hyway` file is Markdown. Headings name things, prose describes them, and everything the toolchain reads is in **blocks**: runs of lines indented by four spaces, with a blank line before and after. There are no code fences and no headings below level 2.

A block is known by how it starts:

| A block that starts with | Is |
| --- | --- |
| `Where`, `Providing`, `But`, `Then` | hyway: an item's inputs, output, refusals and logic |
| `Wraps`, `Steps` | hyway: how each language reaches an export; what each step sentence means |
| `Shape:`, `Choices:`, `Layout:` | hyway: a shape, written as indented `key: value` lines |
| a `name: ...` line, under a heading that says what the block is | The same shape with its label left out (see Labels a heading already says) |
| `Scenario`, `Scenario Outline`, `Background`, `Rule` or a `@tag` | Gherkin, exactly as in a feature file |
| a language's name in bold: `**rust**` | The item in that language, kept as written (see Native code) |

Anything else that is indented is hyway. Markdown shows an indented block as plain code, so a file reads sensibly on GitHub; the site and the editor add the styling (see Marks).

Everything outside a block is prose. Prose directly under a title or an item heading is that thing's description; prose anywhere else is documentation only.

### What a file holds

Nothing at the top of a file says what it is. Where it is says so:

| A file at | Is |
| --- | --- |
| `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway` | A wrapping: one library export under its canonical phrase. Its title carries the export's kind, as an item heading does: `# ramped number (%)` |
| `languages/hyway/<layer>/<area>/index.hyway` | A library folder: its name, purpose and layer |
| `games/<game>/hyway/game.hyway` | A game: its description, options, state, events, engine, shared steps and layout |
| `games/<game>/hyway/<topic>.hyway` | One topic of a game: several items and the topic's scenarios |
| `games/<game>/hyway/page.hyway` | A game's page: what the player sees and does, and what the board shows (see Page) |
| `games/<game>/hyway/pictures.hyway` | A game's pictures, each drawn a few words to a shape (see Pictures) |

The format's version is said once for the whole project, in `hyway.yaml` at the repository's root:

```yaml
hyway: 1
formatters:
  rs: rustfmt --edition 2021 --emit stdout
```

`formatters` gives the command that lays out written-out code, by file ending. It is run from the project's root without a shell, one file at a time; it reads the code from its standard input and gives it back, and `{file}` in it stands for the path the code is written to. A file whose ending has none is written as it is.

### Building

`npm run hyway -- build` writes every file that the hyway files of every game say, and `npm run hyway -- build snake` those of one game (`games/snake`). For a game that is:

| Files | Written when |
| --- | --- |
| `typescript/src/index.ts`, `rust/src/lib.rs` | always |
| `features/games/<title>/<topic>.feature` | the topic has scenarios |
| `rust/src/wasm.rs`, `ui/engine.ts`, `ui/engine-typescript.ts`, `ui/engine-rust.ts` | `game.hyway` has an `## Engine` |
| `ui/page.ts`, and `index.html`, `typescript.ts` and `rust.ts` in `ui/dom-elements/` and `ui/dom-canvas/` | a file has a `## Page` (`page.hyway`) |
| `ui/styles.css` | that file has a `## Look` |
| `ui/svg/<picture>.svg` | a file draws pictures (`pictures.hyway`) |
| `typescript/tests/{game-steps,parsing,world}.ts`, `typescript/cucumber.yaml`, `rust/tests/cucumber/{main,parsing,world}.rs`, `rust/tests/cucumber/steps/game.rs` | `game.hyway` has `## Steps` |

It writes only the files that differ, and none of a game's until all of them have been laid out, so a sentence it cannot read or a formatter that fails leaves the game as it was. It never deletes: the feature file of a topic, or the SVG of a picture, that was removed or renamed is removed by hand.

With `--check` it writes nothing, lists the files that are not as the hyway files say and fails when there are any. The checks on a pull request run it, so a game's committed files are byte for byte what its hyway files write. `features/library/hyway-build.feature` holds the scenarios.

#### What a build warns about

A name that a `let`, an `each`, a search (`any`, `every`, `those`) or a rule gives a value comes before an item of the same phrase: after `let _middle_ be ...`, `middle` is that value and no longer the constant `## middle`. That is allowed and seldom meant, so `build` and `build --check` say so, before what they wrote:

```text
games/inner-circle/hyway/balls.hyway:54: warning: the name "middle" hides the constant "middle" here: give it another name
```

Only a constant, a function or a predicate that takes no inputs can be hidden: one with inputs is called with them, which a name never is. In a page those are the page's own and the game's that it may use. An input (`Where _middle_`) and a step's placeholder are not warned about, since the line that gives them is the item's own heading or the step's sentence, and neither is a field of the state or the options (`let _width_ be width of options`). A warning stops nothing: the files are written, and the command passes. `getHywayWarnings` finds them, and `features/library/hyway-warnings.feature` holds the scenarios.

The same can be seen before anything is built: the editor (`tools/editor`, `/editor/` on the site) writes a game out in the browser as its files are typed, and lists what stops it, each problem at its line. It then plays the game and runs its scenarios, so a step that no `## Steps` block gives a meaning is a problem there too. The VS Code extension (`tools/vscode`) lists the same problems of the toolchain there, without playing the game. Both show the warnings beside the problems. `getHywayGameReport` finds them, and `features/library/hyway-editing.feature` holds the scenarios.

### Front matter

A file has front matter only to say something different from its place and the project:

```yaml
---
hyway: 2       # this file is written in another version of the format
kind: topic    # this file is not what its place says: wrapping, area, game or topic
---
```

`hyway format` removes front matter that only repeats the project's version or the kind the file's place gives it.

File names are the title in kebab-case: `ramped number` is `ramped-number.hyway`.

### Titles and items

- A wrapping holds one item. Its level-1 title is the item's canonical phrase and kind, `# <canonical phrase> (<kind>)`, and its blocks follow the description.
- A `game` or `topic` file holds several items. Its level-1 title is the game's or topic's display name. Each item is a level-2 heading, `## <canonical phrase> (<kind>)`, followed by its description and its blocks.
- A constant is a heading and nothing else: `## coin value = 5`, or `## middle = a vector with x -> arena radius, y -> arena radius` for one that holds a shape (see A constant that holds a shape). One that holds a list of a shape's values is a table under its heading (see A table of values).
- `## Steps` and `## Layout` head the file's steps and layout. Any other level-2 heading with no kind (`## Scenarios`, `## Notes`) is a signpost for the reader. `Scenario`, `Steps` and `Layout:` blocks belong to the file wherever they stand.

### Labels a heading already says

A label is left out when the heading above the block already says what the block is, and `hyway format` removes it there:

| Under | The first block is | So this label is left out |
| --- | --- | --- |
| a `type` (`@`), `options` (`*`), `state` (`$`) or `events` (`!`) item | its fields | `Shape:` |
| a `choice` (`\|`) item | its words | `Choices:` |
| `## Layout` | the layout | `Layout:` |
| `## Steps` | the steps | `Steps` |

A wrapping has no `## Steps` heading, so its `Wraps` and `Steps` keep their labels. A `type` (`@`) or `choice` (`|`) wrapping's fields or words are the block under its title, before `Wraps`. A label that is written anyway is still read.

### Kinds

The kind in an item heading or a wrapping's title is a word or its symbol. `~` before it makes the item private: other files cannot call it.

| Kind | Symbol | Also accepted | The item is |
| --- | --- | --- | --- |
| `function` | `%` | `f`, `fn` | A value worked out from inputs |
| `predicate` | `?` | | A yes or no question |
| `transition` | `#` | `t`, `trans` | A change to the state that gives the events it caused |
| `creation` | `+` | | What starts a new state (see A creation) |
| `type` | `@` | | A value with named fields |
| `choice` | `\|` | | One of a fixed set of words |
| `constant` | `=` | | A named value, a number or a shape, written in the heading: `## coin value = 5` |
| `options` | `*` | | Named settings with defaults |
| `state` | `$` | | What a game remembers |
| `events` | `!` | | What a transition reports |
| `picture` | `&` | | Written with its symbol only: what a page can draw (see Pictures) |
| `private` | `~` | | Prefix: `(~#)`, `(private transition)` |

`## die (~#)`, `## die (~ transition)` and `## die (private transition)` are the same heading.

### Marks

| Mark | Means | Shown as |
| --- | --- | --- |
| `_name_` | A name being introduced: an input, a `let`, the item of an `each`, a placeholder in a step sentence | Underlined |
| `*type*` | A type | Italic |
| `"words"` | A text, or a choice word that has to be told apart from a name (see Choice words) | As written |

Underscores are required where a name is introduced and allowed anywhere else to force one reading (see Names). Stars are optional; `hyway format` adds them.

## An item's blocks

A function, predicate, transition or creation reads top to bottom as one sentence: where these inputs, providing this, but refusing that, then the logic.

```text
## next head (~%)

Where the head goes next; nothing when it would leave the board.

    Providing *grid point* or nothing
    Then let _stepped_ be stepped point of first of snake, direction
    give wrapped point of stepped, width, height when wrap
    give stepped when point in grid of stepped, width, height
    give nothing
```

| Line | In | Holds |
| --- | --- | --- |
| `Where _name_ is *type*` | function, predicate, transition | One input. Inputs keep their order. `Where _direction_` alone when the name is the type's own |
| `Providing *type*` | function, transition | The output |
| `But refuses when <condition> with "<message>"` | function, predicate, transition | An invalid argument |
| `Then <sentence>` | function, predicate, transition | The first line of the logic |
| `And ...` | before `Then` | One more of the line above: another input, another refusal |
| fields (`Shape:`) | type, options, state, events | Named fields |
| words (`Choices:`) | choice | The lowercase canonical words, each with a description |
| `Wraps` | any wrapping | How each language reaches the export |

A wrapping has `Wraps`. A definition has `Then` (or fields, words or a value). A wrapping may have both: its `Then` is then the fallback for a language with no line under `Wraps`.

### Where

```text
Where _start_ is *integer*
And _limit_ is *integer*
And _wrap_ is *yes or no* by default no
```

- Injected randomness and time are last.
- A name that is its type's own is said once: `Where _direction_` is `Where _direction_ is *direction*`, and `And _random_` takes a `random`.
- `by default <value>` makes an input optional. `Where _wrap_ is no` is the short form: the type is read from the value (`yes`/`no` a `yes or no`, a quoted word a text, a number a `number`). Write the type when it is a `count`, an `integer` or a choice.
- In a game, a function or transition reads the state's fields by name without taking the state as an input. An item with no inputs has no `Where` and is used by its bare phrase: `next head`, `tick interval ms`.

### Providing

```text
Providing *integer*
```

One output goes on the same line. Several named outputs are a `Providing:` line with one indented `name: type` line each; unnamed outputs in a fixed order are hyphenated lines:

```text
Providing:
    state: game state
    events: list of event
```

A language that keeps the output in a type of its own says so on a line indented beneath, as a field says it with a language key:

```text
Providing *count*
    In rust, written as u32
```

A predicate has no `Providing`; it provides a `yes or no`. A function or transition that answers a question says `Providing yes or no`, with no stars: the words are the values it gives (`give yes`, `give no`). A transition changes the state and provides the events it emitted; it has a `Providing` only when it also answers a question, as `set direction` says whether the turn was accepted.

### But refuses

```text
But refuses when index < 0 or index >= length of items with "index {index} is outside an array of {length of items} items"
```

The condition is in the expression language. `{expression}` in the message is replaced by its value. In a wrapping the line documents what the export rejects; in a definition it is written out as the language's own error (`RangeError`, a panic) with that message. A message holds no `"`. `And when <condition> with "<message>"` and `And unless ...` add another refusal, and all of them are checked in order before the first sentence.

What can only be known on the way is refused by a sentence of the logic: `refuse with "the board must have one piece" unless length of pieces is 1`.

### Fields

`name: type` lines. A field whose name is its type's own is the name alone. A field with more to say takes keys of its own, in one of two layouts:

```text
## game state ($)

    options
    food: grid point or nothing
    score: { type: count, rust: u32 }
    input buffer:
        type: count
        default: 2
        about: Max queued direction inputs, so quick key sequences aren't lost.
        rust: usize
```

The layout is not a choice. A field goes on one line in braces when the line fits in 80 columns and none of its values holds a comma; otherwise each key goes on its own indented line. `hyway format` moves a field to the layout its length calls for, so a file never mixes them by habit.

Where no heading says the block holds fields, it starts with a `Shape:` line and the fields are indented beneath it.

`type` is required. `default` is required in `options`. `about` becomes the field's doc comment. A key named after a language overrides the mapped type for that language only.

In an `events` item each top-level key is one event and its value is that event's fields:

```text
## event (!)

    move:
        head: grid point
        tail: grid point or nothing
    win: {}
```

### Choices

```text
## death reason (|)

    wall: The snake left the board.
    self: { about: The snake ran into its own body., rust: SelfCollision, why: Self is reserved in Rust }
```

Each language spells a choice word by its map, unless the choice names the spelling and says `why`. Where no heading says the block holds choice words, it starts with a `Choices:` line.

### A constant that holds a shape

A constant may be one value of a shape, made in its heading as the logic makes one:

```text
## arena radius = 50

## middle = a vector with x -> arena radius, y -> arena radius

The middle of the arena.
```

Its fields hold numbers, sums and products of them, words (`yes`, `no`, `nothing`, choice words), other shapes, constants and parts of constants (`x of middle`). A constant is known before a game runs, so it reads only constants that stand above it, in its own file or in `game.hyway`, and calls nothing. These fail by name:

- `hyway cannot find a constant called "far" above "start"`
- `hyway cannot write "start": a constant holds numbers, words, shapes and other constants`
- `hyway cannot write "start" in rust: a constant cannot turn a whole number into another type`, where a field is kept in another Rust type than the constant it takes. Give both the same type, or write the number in digits.

`features/library/hyway-constants.feature` holds the scenarios.

### A table of values

A constant may be a list of one shape's values, written as a table under its description. The header row names the shape's fields, in any order, and each row is one value:

```text
## edges = list of *edge*

Every side, in the order that breaks ties between equally near ones.

    | side   | across | down |
    | top    | 0      | 1    |
    | bottom | 0      | -1   |
```

A cell holds a number, a choice word, or anything else a constant that holds a shape may hold in a field, such as a constant above the table. Every row has a cell for every column: one too few fails by name (`hyway cannot write the row "1 | pan" of "menu": it needs 3 cells`). The logic reads the table like any list (`those _edge_ in edges where ...`).

### Wraps

One line per language that has the export, with the idioms of that language indented beneath it:

```text
Wraps
    In typescript, getRandomItem from hyway/core
    In rust, random_item from hyway_core::data_structures::arrays
        called as random_item(&_items_, _random_)
        providing Option<&<item>>
        because it borrows the slice and the item
```

| Line | Meaning |
| --- | --- |
| `In <language>, <export> from <module>` | The exported name and the package entry point or module to import it from |
| `In <language>, written as <type>` | For a `type` wrapping with nothing to import: the type in that language's words |
| `In <language>, equal by <export> from <module>` | In a `type` wrapping: the export that says whether two values are equal, where the language's own way is not wanted (see Equality) |
| `called as <code>` | How to write the use, when it is not `export(inputs in order)`. Inputs appear as `_name_` |
| `also importing <export> from <module>` | An export the `called as` line names beside the wrapped one, one line each: `also importing getIsolationForest from hyway/core` |
| `written as <type>` | Under an export line: how the type is written where it is used (`&mut impl Rng`) |
| `providing <type>` | What the export really returns, in that language's words, when it differs from what `Providing` maps to |
| `taking _input_ as <type>` | The type the export takes an input as, when it differs from what the input's type maps to (`taking _width_ as i32`). A caller's number is turned into it (see Number types in Rust). `taking _occupied_ as impl IntoIterator<Item = usize>` says the export goes through a list once, so a list made for it is handed on uncollected |
| `changing _input_` | For an export that changes an input in place |
| `because <reason>` | Required with any line above, or with a name that breaks the language's naming rule |

`In rust, called as _items_[_index_]` has no export and imports nothing of its own: it is how a language's own syntax stands in for an export another language needs. Either language may say so, and both do for `flattened list` (`_lists_.flat()`, `_lists_.concat()`).

`called as` also takes the rules of an export that wants them in one value (`depth first steps`), and may make a value hyway has no type for on the way, as `anomaly score` grows its forest first.

**`npm run hyway -- check`** compares every wrapping with the exports it names, in both languages, and the checks on a pull request run it. The libraries stay hand-written: it reads each export where it is declared and says where the two part ways, by file (`features/library/hyway-check.feature` holds the scenarios):

- an export that is not there: no file is named after it, or the `index.ts` or `mod.rs` of its folder does not export it;
- inputs of another number, name, order or type. An input is called what the wrapping calls it, in the language's own case; a rule is `is ...` when it gives a yes or no and otherwise `get ...` in TypeScript, and only the first of these in Rust; a random is `rng` in Rust;
- a borrow that the `called as` line leaves out, or one too many (`&_items_`);
- another result than `Providing`, or than the `providing` line where there is one;
- other fields or words than the wrapping lists, or in another order;
- a line for a language that hyway cannot read;
- an export that no wrapping names and `languages/hyway/unwrapped.yaml` gives no reason for (see Exports without a wrapping).

`readonly`, an `Iterable` or `ArrayLike` in place of a list, a default, a slice or deque in place of a `Vec`, `FnMut` in place of `Fn` and lifetimes make no difference to a wrapping, so none of them is reported. Any type parameter of the export stands for a placeholder of the wrapping (`<item>`, `<key>`), whatever it is called and however many there are. The check reads declarations and compiles nothing: a `called as` line that does more than hand the inputs over (`_items_[_index_]`) is not judged, and neither is a refusal.

**Exports without a wrapping.** Some exports have nothing to offer a hyway file: a class that is changed in place, a type only TypeScript needs, a whole layer that draws or reads files. `languages/hyway/unwrapped.yaml` lists them, each with its reason:

```yaml
web: It works on the page, and hyway's logic does not.
core/math/geometry/Coordinate: It is a class whose fields change in place. `grid point` is the point games use.
```

A key is the layer, the folder and the export's name as its library spells it, with the folder in kebab-case for Rust too; a folder on its own leaves out all that is in it. An entry with no reason fails the check, and so does one that leaves out nothing, because its export has been wrapped or removed since.

## Maps

`languages/hyway/maps/<language>.yaml` says what one language calls the things every game has. The writers and `hyway check` read it, so a change there changes every written-out file that says it (`features/library/hyway-maps.feature` holds the scenarios). Its sections:

| Section | Says | Keys |
| --- | --- | --- |
| `naming` | How a phrase becomes a name: a casing (`camelCase`, `PascalCase`, `snake_case`, `UPPER_SNAKE_CASE`), or what the name starts with and a casing (`get + PascalCase`, `is_ + snake_case`) | `function` (`%`), `predicate` (`?`), `transition` (`#`), `creation` (`+`), `type` (every kind of type), `constant` |
| `types` | What a type is called | `number`, `integer`, `count`, `yes or no`, `text`, `list of {item}`, `{type} or nothing` |
| `values` | How a word is written, in the logic and as an option's default | `"yes"`, `"no"`, `nothing` |
| `operations` | How the simplest operations are written | `smaller of {a} and {b}`, `larger of {a} and {b}`, `{a} divided down by {b}`, `{a} modulo {b}`, `{value} is nothing`, `{value} is not nothing`, `{list} is empty`, `{list} is not empty` |
| `reserved` | Phrases the language cannot use as names, with the names to use for them (`move: apply_move` in Rust). It may be left out | any phrase |

- A `{name}` in a key stands for code that is already written, and what the map says for the key puts it in its place: `smaller of {a} and {b}: "Math.min({a}, {b})"`.
- A map says every key above and no other. One that is left out, one hyway does not read, a casing it does not know and a `{name}` that is missing or unknown each fail by name (`the rust map does not say types: count`).
- A game's layout wins over the map: a name under `names` is used in place of the one the map gives, reserved phrases included. A `rust:` key wins for the type of one field.
- What depends on more than the words stays with the language's writer: the case of fields, inputs, local names and choice words, lists made from other lists, comparing two values, borrowing and changing in place in Rust, how a state changes, the types that cross from Rust to the browser, and what the test files need for themselves. A new language needs a map and a writer.

## Names

A name is one or more lowercase words separated by single spaces: `tick interval ms`, `input queue`. It is the canonical phrase of `docs/naming.md`, and each language spells it its own way (`tickIntervalMs`, `tick_interval_ms`; see Maps).

- The words `a`, `an`, `the` before a name are ignored: `the snake` is `snake`.
- A predicate named as a question keeps its word: `can move` is `canMove` / `can_move` and `has fruit` is `hasFruit` / `has_fruit`, where `full` gains one (`isFull`).
- A game's title may start with a digit. What is named after it then starts with `Game`: the class of `2048` is `Game2048`.
- Reserved words cannot start or end a name: the expression words `of`, `is`, `not`, `and`, `or`, `with`, `without`, `in`, `as`, `where`, `when`, `otherwise`, `unless`, `followed`, `by`, `each`, `those`, `any`, `every`, `first`, `last`, `length`, `kind`, `has`, `from`, `nothing`, `yes`, `no`, `be`, `to`, `its`.
- The other sentence words (`let`, `give`, `set`, `add`, `take`, `remove`, `emit`, `do`, `stop`, `expect`) mean something only as the first word of a sentence, so a name may start with one: `do set direction with turn` runs the transition `set direction`.
- A line is split into names by the names in scope: inputs, `let` names, the fields of the state in a transition, and every phrase the library index knows. The longest name that matches wins. A name the reader cannot resolve is an error, never a guess.
- Underscores force a reading where two splits are possible: `_spawn gap_ of state`.

### Fields by their bare name

A name that is not in scope is looked for among the fields of the things that are: `width` is `width of options` when `options` is in scope and nothing else there has a `width`. The search goes one level deep. A name that two things have is an error that asks for `of`, and so is a field that shares its name with something in scope.

### Choice words

A choice word is written bare: `status is won`, `set direction to right`, `do die with wall`.

- A word is read as a choice only where no name matches, and the type of what it is compared with, set to or passed as picks the choice it belongs to.
- A choice word that is also a name in scope must be quoted, `"won"`, and the linter flags the clash. Quotes are always accepted.
- `up to` is the range operator, so `up` followed by `to` is never the direction; write `"up"` there.
- Scenarios are plain Gherkin and keep their quotes.

## Types

| Type | Means |
| --- | --- |
| `number` | A 64-bit float |
| `integer` | A whole number, positive or negative |
| `count` | A whole number of at least 0 |
| `yes or no` | `yes` or `no`. Written without stars after `Providing` |
| `text` | A string |
| `list of <type>` | An ordered list |
| `rule of <type>, <type> giving <type>` | In a wrapping: an input that is a function, with what it is asked about and what it gives (see Rules under a call) |
| `<type> or nothing` | A value that may be missing |
| `random` | A source of numbers in [0, 1) |
| a canonical phrase | A `type`, `choice`, `options`, `state` or `events` item: `grid point`, `direction` |
| `<name>` in angle brackets | A placeholder for any one type, the same wherever it repeats in the item: `list of <item>` |

A language's map says what each type is in that language (see Maps). A field may override it for one language (see Fields).

## Logic

The logic starts at `Then` and has one sentence per line. A line indented four spaces further belongs to the `when`, `otherwise`, `each` or call above it.

- Only the first sentence takes `Then`. The sentences after it start with their own word; an `And` before one is accepted and `hyway format` removes it. `And` stays in `Where` lines and in scenarios.
- Sentence words are written in lowercase. A capital is accepted and `hyway format` lowers it.

| Sentence | In | Meaning |
| --- | --- | --- |
| `let _name_ be <expression>` | all | Names a value. A name is given once and never changes. It comes before an item of the same phrase, which a build warns about (see What a build warns about) |
| `when <condition>` | all | Runs its indented lines when the condition holds |
| `otherwise when <condition>` | all | The next branch of the `when` above |
| `otherwise` | all | The last branch |
| `give <expression>` | function, predicate, a transition with `Providing` | The result. Every path ends in one |
| `set <field> to <expression>` | transition | Changes one field of the state |
| `add <expression> to <field>` | transition | A number field grows by the value; a list field gets the item at its end. The field's type says which |
| `take <expression> from <field>` | transition | A number field shrinks by the value |
| `remove <expression> from <field>` | transition | A list field loses every item equal to the value |
| `draw <picture> at <grid point>`, or `at <number> across, <number> down, <number> wide, <number> high`, with endings such as `, turned to <direction>` and `, sliding`, or on lines under it | board | Puts a picture on the board (see Page) |
| `emit <event>` or `emit <event> with <pairs>` | transition | Adds an event to the ones the transition provides. The event is one of the game's, and the pairs say everything it carries and nothing else |
| `do <transition>` or `do <transition> with <expression>, ...` | transition | Runs another transition of the same game on the same state; its events are added in order |
| `stop` | transition | Ends the transition here |
| `refuse with "<message>"` | all | Ends the item with an error. With `when _name_ is nothing` it proves the name is there afterwards |
| `each _name_ in <list>` | all | Runs its indented lines once per item, or per whole number of `<a> up to <b>` |

What the table allows in a transition it allows in a creation too. These two are the only places state changes. Each language applies `set` in its own idiom: TypeScript returns a new state, Rust changes the one it was given.

### A creation

A creation has no state to change: it starts one. Its symbol is `+`, and it is the game's constructor.

```text
## new game (+)

    Where _options_
    And _random_
    Then let _row_ be height divided down by 2
    set snake to each _offset_ in 0 up to initial length as a grid point with x -> offset, y -> row
    set direction to right
    ...
    let _spot_ be place food of random
    stop when spot is nothing
    set food to spot
    emit spawn food with at -> spot
```

- Its first sentences are `let` and `set` lines, and by the last `set` of that run every field of the state is set. An input named like a field gives that field its value, as `options` does here. Nothing before that may read the state; a field left unset fails by name.
- From then on it is written like a transition: it reads and changes the new state, does transitions and emits.
- It provides the new state, with its events when it reports any.
- `let` and `refuse` lines may stand among those first sentences.
- A game may have several, and one may begin with another in place of setting the fields: `do start level with level` gives the state that creation starts, and the sentences after it change that. The one it begins with cannot report events yet.
- What sets a field cannot read another field of the new state: name the value with a `let` first and use it for both.
- Starting over while keeping something is not a creation but a transition, `play again` in 2048, which keeps the best score.
- Once there is a state, nothing can `do` a creation (`hyway cannot do "new game" to a state: it starts a new one`). A step and an engine can.

In a transition, an input named like a state field is an ordinary input: the name means the input there, so that field cannot be read or changed in the item.

### Guards

Any sentence but `let` and `when` may end in `when <condition>` or `unless <condition>`, and then runs only if the condition holds, or only if it does not. It is the one-line form of a `when` with a single line beneath it, and the usual way to leave early:

```text
Then give no when status is not playing
give no unless on board of target
stop when next is nothing
```

`give <a> when <condition>, otherwise <b>` is not a guard: the `, otherwise` makes it one of two values, and it always gives.

### Pairs

A pair gives a field its value with `->`: `emit move with head -> next, tail -> tail`.

- A pair whose two sides are the same name is written once: `emit move with head -> next, tail`.
- `:` is accepted in place of `->` and `hyway format` writes `->`. The colon's own job is declaring a type (`score: count` among an item's fields); the arrow's is giving a value.
- The one-line form is flat. A value with fields of its own goes on indented lines after `with:`:

```text
emit move with:
    head ->
        x -> 1
        y -> 2
    tail
```

### Expressions

From loosest to tightest binding:

| Form | Meaning |
| --- | --- |
| `<a> when <condition>, otherwise <b>` | One of two values |
| `<a> or <b>` | Either holds |
| `<a> and <b>` | Both hold |
| `not <a>` | The opposite |
| `<a> is <b>`, `<a> is not <b>`, `<`, `<=`, `>`, `>=` | Comparison. `is` compares values, never identity |
| `<a> is about <b>` | Two numbers less than 0.001 apart, since `is` tells numbers with fractions apart that only rounding does. Of a `number` only; its opposite is `not <a> is about <b>` |
| `<a> + <b>`, `<a> - <b>` | Sum, difference |
| `<a> * <b>`, `<a> / <b>`, `<a> divided down by <b>`, `<a> modulo <b>` | Product, quotient, whole quotient rounded down, remainder |
| `-<a>` | Negation |
| `<field> of <value>` | A field |
| `<phrase> of <a>, <b>, ...` | A call to a wrapping or a function, inputs in order |
| `( ... )` | Grouping: a part of its own, whatever it holds |

What stands in parentheses is read on its own first, and the text around it as though it were one word there. So a call may be an input of another, a sum may be worked out before a product, and a condition may hold others:

```text
let _change_ be limited vector of (vector difference of wanted velocity, velocity), grip
give no when open and (hens > 3 or not (weather is wet and nests is empty))
set hens to (hens + 1) * 2
each _bird_ in (those _other_ in birds where age of other > 3)
```

Parentheses go around whole parts, never around some of a call's inputs (`limited vector of (change, grip)` is not two inputs). A parenthesis in a text in quotes is a character of it, and one with no other to it is read as part of a name, which is then not found. They are only for the parts of a line: `when` and `unless` at its end are the line's own, whatever stands before them.

A call with several inputs runs to the end of its expression: the commas are its own, so each input is a whole expression (`unoccupied indices of width * height, occupied` takes the product and the list). It may stand last in a sum or a product: `0.45 + 0.55 * required item of look, 0`. Anywhere else, and as an input of another call, it goes in parentheses. A call with more or fewer inputs than its phrase takes is refused, which is what becomes of two calls whose commas run together. `smaller of <a> and <b>` runs to the end the same way. A call with one input and a field's `of` bind tightest (`y of part * width` is the field times the width).

Values:

| Form | Meaning |
| --- | --- |
| `12`, `-3`, `0.5` | Numbers |
| `playing` | A choice word (see Choice words) |
| `"Game over"`, `"{moves} slides"` | A text. What stands in braces is an expression, whose value takes its place, a list's with spaces between its items |
| `<number> to 2 places` | A text of the number with so many decimals, on a page only |
| `nearest whole of <number>` | The number rounded to a whole one, on a page only |
| `yes`, `no` | Booleans |
| `nothing` | The missing value |
| `a <type> with <pairs>` | A new value of a `type`. It may be the one input of a call: `shown cell of a grid point with x, y` |
| `<value> with <pairs>` | The same value but for the fields the pairs name: `bare with gems` |
| `no <plural>` | An empty list: `no events` |
| `smaller of <a> and <b>`, `larger of <a> and <b>` | The lesser or greater of two numbers |
| `kind of <event>` | An event's name, as a choice word: `spawn food` |

Lists:

| Form | Meaning |
| --- | --- |
| `first of <list>`, `last of <list>` | An end of a list that is known not to be empty |
| `first of <list> or nothing` | An end of a list that may be empty |
| `length of <list>` | How many items it has |
| `first of`, `last of`, `length of` a list that may be nothing | Nothing when the list is; an end is nothing for an empty list too |
| `<list> is empty`, `<list> is not empty` | Whether it has no items. A longer name wins: an item called `empty cells` is that item, not the test |
| `<list> has <item>` | Whether an item equal to it is in the list |
| `<list> without its first`, `<list> without its last` | The list less one end |
| `<item> followed by <list>`, `<list> followed by <item>` | The list with one more item at the start or the end |
| `each _name_ in <list> as <expression>` | A new list, one value per item |
| `those _name_ in <list> where <condition>` | The items that pass |
| `any _name_ in <list> where <condition>`, `every _name_ in <list> where <condition>` | Whether some or all pass |
| `<list> followed by <list>` | The items of both, one list after the other |
| `<field> of each <event> in <events>` | What every event of that kind carried in that field, in order: `drops of each drop in events` |
| `first <event> in <events>` | The first event of that kind, or nothing, on a page only |
| `<a> up to <b>` | The whole numbers from `a` to just below `b` |

`any` and `every` take the rest of the line as their condition, `and` and `or` included, so what is asked beside them comes first: `playing and any _spot_ in yard where spot is door or open`. They may stand inside one another, and go through whole numbers too: `any _earlier_ in 0 up to place where ...`.

The logic has no loop but `each`, no reassignment and no I/O. What needs them belongs in a library, behind a wrapping.

### Rules under a call

Some library functions ask their caller a question as they work: whether a point is open, where a step leads. The caller answers with a rule, a `where` line indented under the sentence that makes the call:

```text
let _path_ be open path of piece, direction
    where _point_ is open when ice has point

give shortest steps of graph
    where next node of _node_, _step_ is smaller of node + step and door
    where _node_ is goal when node is door
```

| Rule | Gives |
| --- | --- |
| `where _item_ is <rule> when <condition>` | Yes when the condition holds. `unless` turns it around |
| `where <rule> of _item_, _item_ is <expression>` | The value of the expression |

- A rule that asks about two things names both: `where _first_, _second_ are joined when value of first is value of second`.
- What a rule is about may be of the function's own type (`<node>`): it is whatever type the call's other inputs give it.
- `<rule>` is the name of the input the wrapping declares as one: `And _open_ is rule of *grid point* giving yes or no`, `And _next node_ is rule of *count*, *count* giving *count*`.
- The underscored names stand for what the function asks about, in its order, and mean something only inside their rule. A rule reads everything else in scope too, and changes nothing.
- A call has every rule its function takes, in any order. The other inputs stay on the call's own line, in theirs.
- The call is the whole value of a `let`, `give` or `set`. A rule for a call inside a longer expression, or in a guard, needs a `let` for that call first, in parentheses or not.
- Only a wrapping takes a rule so far: an item of a game cannot declare one.

### Equality

Two values are equal when every field is equal. `is`, `is not`, `has` and `remove ... from` all use that one meaning, and a definition never says how.

Each language's map says how it spells equality (its `equality` entry): Rust derives `PartialEq` on every written-out type and writes `==`; TypeScript writes `===` for words and numbers and compares a type's fields one by one. A `type` wrapping names an export in its place with `In <language>, equal by <export> from <module>`, as `grid point` does for TypeScript's `isSameGridPoint`. The line is left out wherever the language's own way is right.

A value that may be `nothing` is never equal to a value that is there, so `next is food` needs no check for a missing `food`.

### Native code

A block whose first line is a language's name in bold is the item in that language, written out as it stands in place of what the item's `Then` would write: its attributes, its signature and its body, under the doc comment the item's description gives. It is the last resort for what the logic cannot say, and each one needs a sentence of prose above it saying why.

```text
## turn over (#)

Brings the tail to the front.

    Then set snake to last of snake followed by snake without its last

Rust turns the deque in place, which the logic cannot say.

    **rust**
    pub fn turn_over(&mut self) {
        self.snake.rotate_right(1);
    }
```

The code runs to the end of its block, blank lines and all, or to the next language's name in bold. The item keeps its `Then`: the other languages are written from it, and it says what the native code must do. Snake has none: its last ones, such as `tick interval ms` in Rust, are written from their `Then` now that numbers are turned from one Rust type into another (see Number types in Rust).

### Number types in Rust

hyway has three kinds of number (`count`, `integer`, `number`) and Rust has many types for them. Nothing in the logic says how one becomes another: the writer works it out from where each number is kept and where it is put.

- **Where a number is kept.** A field, an option or a type's field is kept in the type its `rust:` key gives (`score: { type: count, rust: u32 }`), then in the one the layout's `types` give, and otherwise in the one the map gives its hyway type (`usize`, `i64`, `f64`). An item provides the type under its `Providing` (`In rust, written as u32`) or the map's. A name a sentence introduces has the type of its value, and the name of an `each` the type of the list's items. A number written in digits takes whatever type is wanted.
- **Where a number is put.** An input of a call wants the type the called item's input maps to, or the one its wrapping says with `taking`. A `give` wants what the item provides, `set` and `add` what the field is kept in, and a pair of a new value what that field is kept in. The values of an `each` handed to a call want the type of that input's items.
- **How it is turned.** Where the two differ, the number is turned with `from` when every value fits (`i64::from(self.food_eaten)` for a `u32`) and with `try_from` when one might not (`usize::try_from(n).expect("the number fits in a usize")`). A number that does not fit panics; it is never cut short, and no `as` is written. The method's doc comment gains a `# Panics` section when it holds a `try_from`.
- **Sums and products.** Sides of one type are worked out in it and turned as a whole (`usize::try_from(part.y * self.options.width + part.x)`). Sides of different types are each turned into the wanted type first (`i32::try_from(index).expect(...) % self.options.width`), or into the left side's when no type is wanted. A negated number is turned before it is negated (`-i64::from(self.options.speedup_ms)`).
- **Lists.** A list whose items are of another type than the export takes is made anew, item by item (`occupied.iter().map(|&item| usize::try_from(item).expect(...)).collect::<Vec<_>>()`). An export that takes `impl IntoIterator<...>` is handed the items as they are turned (`occupied.map(|item| usize::try_from(item).expect(...))`).

- **Whole numbers as numbers with fractions.** A whole number may stand wherever a `number` is wanted: in a field, a call, an event, a list, a comparison or a sum. Rust writes `f64::from(self.score)` for a type of 32 bits or fewer. An `f64` cannot hold every `i64`, `u64` or `usize`, so these go by way of 32 bits (`f64::from(u32::try_from(self.rows).expect("the number fits in a u32"))`, `i32` for a signed one), and a number beyond those panics. In a sum or product each side is turned first, so `score - limit` may go below zero; `divided down by` and `modulo` are worked out whole and then turned.
- **`/` always gives a fraction**, of two whole numbers too, in both languages. `divided down by` is the one that gives a whole number.
- **A number with a fraction is not made whole**, since nothing says how to round it: `hyway cannot turn f64 into usize in rust yet`.

`features/library/hyway-fractions.feature` holds the scenarios of the last three.

## Steps

The steps say what each step sentence of the file's scenarios means. Each step is written as the Gherkin line it matches, with its meaning indented beneath it. In a game they are the block under `## Steps`:

```text
## Steps

    Given the game has started
        do start
    Given the food is at _x_,_y_
        set food to a grid point with x, y
    When I turn _directions_
        each _turn_ in directions
            do set direction with turn
    Then the status should be _expected_
        expect status is expected
```

In a wrapping, which has no such heading, the block starts with a `Steps` line and the steps are indented beneath it.

| Line | Meaning |
| --- | --- |
| `Given`, `When`, `Then` + the sentence | The sentence. `_name_` is a placeholder; its type is the type of that name in the lines beneath. In a scenario a number is written bare, a text or choice in double quotes, and a list comma-separated inside one pair of quotes |
| a logic sentence (`let`, `set`, `add`, `do`) | Runs when the step runs |
| `each _name_ in <list>` | Runs its indented lines once per item |
| `expect <condition>` | The condition must hold; `expect not <condition>` that it must not. `expect <call> refuses with <message>` expects the call, one of a creation (`expect new game with options, seeded random of 0 refuses with message`), to be refused with that message |
| `expect <name> is not nothing` | The value must be there, and the lines after it read the name as that value |
| `fill <options> from the table` | For a sentence followed by a two-column table: the `options` item it fills. Values are written as in a feature file: numbers, `true` or `false`, a choice's word, `none` for a number that may be nothing, and a list of a choice's words parted by commas |
| `where _name_ is *<type>*` | The type of a placeholder no other line fixes |
| `where _name_ is <type> written "<pattern>"` | The type of a placeholder the other lines do not fix, and how one value is written: `list of grid point written "x,y"` (items of such a list are space-separated) |
| `where _name_ is list of list of *<choice>* from the table` | For a sentence followed by a table of a choice's words, such as a board: the name is the table's rows, read before the lines under it run |
| `where _name_ is list of list of *count* from the table` | The same for a table of numbers, in which `.` is 0. Rows may also stand in the sentence itself, as `"1,2/.,."` |
| `where _name_ is list of *<shape>* from the table` | For a table whose header row names the shape's fields, in any order: a value per row |
| `native` | Each language's step code binds this sentence by hand, because hyway cannot say it |

**Every step of a scenario needs its meaning here.** A build refuses one that has none, by its word and what it says (`hyway cannot find the step "Then the score should be ten"`): a sentence no step has, a word where a number goes, a text without its quotes. The word counts, since Rust's cucumber goes by it: a step written under `When` does not answer to `Given`, and `And`, `But` and `*` stand for the word before them. A step of an outline is asked about with each row of its examples. A step's sentence is a cucumber expression, so `tile(s)` may leave the `s` out and `is/are` is either word. A game with no `## Steps` is not asked, as its tests are written by hand. `features/library/hyway-step-mistakes.feature` covers it.

A step has at most two placeholders, since its Rust function takes the world too and a function takes at most three. A position is one of them, written with a pattern: `where _start_ is *grid point* written "x,y"`.

A name never holds an underscore, so placeholders may touch the text around them: `_width_x_height_` is `_width_`, an `x`, then `_height_`, and matches `4x4`.

**A placeholder's type** is fixed by the first line that says it or uses the name where one type is expected: a `where ... written` line, an input of an item it is handed to (`do set direction with turn`), a field it is put in (`set food to a grid point with x, y`), the end of a run (`0 up to times`, a count), the list an `each` goes through (a list of whatever its items are used as), or the value an `expect` compares it with (`expect score is expected`, `expect events has expected`). A placeholder no line fixes is an error.

**How a scenario writes a value.** A number is bare. A choice is its word in quotes, or what the word's `written` key gives (`gem: { about: A gem not collected yet., written: "*" }`), which suits a board drawn as a table, and an event is written as its kind (`"spawn food"`), so `expect events is expected` compares the kinds in order and `expect events has expected` looks for one. A value that may be nothing and is, is `"none"`. A list is in one pair of quotes: choice words and numbers parted by a comma (`"up,left"`, `"1,0,2"`), values with a pattern by a space (`"2,1 1,1"`). A placeholder that is put somewhere is read from its text before the step runs; one that an `expect` compares with is left as text, and the value is written the same way to be compared with it.

A scenario has a world: a name bound by `let` in one step is there for the steps after it, which may give it a new value made from the old one (`let _herd critters_ be herd of herd critters, pen`). A name no other step reads is a name of its own step only. In a game the world also holds the game's state, so state fields are in scope by name, and `events` is the list the last transition provided.

A step is defined once per game (in `game.hyway`) or once per wrapping. A scenario using a sentence no file defines is an error.

## Engine

A game's engine is what a renderer reads from the game and does to it. It is said once, under `## Engine` in `game.hyway`, and is the same over each language's game, so one renderer can drive any of them:

```text
## Engine

    options: width, height, wrap
    random: seeded random
    shows:
        width
        snake
        food
        status
        interval ms: tick interval ms
    does:
        set direction
        toggle pause
        tick
        restart: new game
```

| Line | Meaning |
| --- | --- |
| `options: <name>, <name>` | The options a host sets one by one where it cannot hand over the whole shape (a WebAssembly constructor takes flat values). The others keep their defaults. Left out, every option keeps its default there. A number, a number that may be nothing, a yes or no and a list of a choice's words can be set; anything else fails by name |
| `random: <phrase>` | The export that makes the game's random from a seed, where a host can pass a seed but not a random. Left out for a game that draws nothing |
| `reports: events` | What the engine does hands the events it caused to the renderer, for it to animate. Left out where no renderer uses them, so that nothing is built to be thrown away: snake and Ice slide leave it out |
| `shows:` | One indented line per value of the snapshot a renderer reads. A bare name is a field of the state, else an option, else a function of the game; `name: source` shows the source under another name, and the source may be a field of a field (`rocks: rocks of level`) or a length (`moves: length of history`) |
| `does:` | One indented line per thing a renderer does: a transition or a creation, under its own name or another (`restart: new game`). What starts over is a creation, or a transition where something is kept (`restart: play again`, 2048's best score); the engine itself starts with the creation that needs only the options and the random. A function here is worked out when the renderer asks for it, not in every snapshot, which suits what is dear to work out (Ice slide's `hint`, which runs its solver) |

**What crosses a flat API.** All that `shows` lists crosses at once, as one flat array of numbers laid out as events are (below), and is read back in the same order. A function under `does` crosses alone, when it is asked for: a number and a yes or no as they are, a choice as its word, any of them that may be nothing as itself or `undefined`, and anything with parts (a shape, a list) as a flat array of its own. A text cannot cross. A transition takes its inputs from the engine where it can: the options it was started with and its own random. The host gives it numbers, shapes made of numbers (one after another in Rust, whole in TypeScript: `swap(pair)`) and at most one choice, as its word. A word that is not one of the choice's is ignored, and a transition that provides a yes or no then answers no. Words cross as TypeScript spells them (`"softBreeze"`).

**How events cross.** Each call's events are one flat array of numbers: an event is its place among the game's events, then what it carries in the order it is listed. A number is itself, a yes or no is 1 or 0, a choice is its word's place, a type is its fields one after another, a value that may be nothing is 0, or 1 and the value, and a list is its length and then its items. A text cannot cross yet. A transition that reports events gives them and no yes or no: an empty list says nothing happened.

## Page

A game's page is what the player sees around the board and what each key and button does. It is said once, under `## Page` in `page.hyway`, over the values and actions of the game's `## Engine`, and `## Board` beside it says what the board shows. Snake's:

```text
## Page

    title: Snake
    shows:
        Score: score
    buttons:
        pause: toggle pause, shown as icon play when status is paused
        restart: restart
    keys:
        space: toggle pause
        arrows: set direction
    ticks: every interval ms while status is playing
    leaving: toggle pause when status is playing
    overlay:
        | status | picture     | text                        |
        | ready  | icon play   | Press an arrow key to start |
        | paused | icon pause  | Paused                      |
```

| Line | Meaning |
| --- | --- |
| `title: <text>` | The page's title |
| `shows:` | One indented line per number under its label, `<Label>: <value>`. A label is written as the player reads it. A number that is nothing is shown as a dash. A text may stand there too: `Round: {round}/{rounds}` |
| `buttons:` | One indented line per button, `<name>: <action>`. Its picture is `icon <name>`, and `, shown as <picture> when <condition>` gives it another for as long as the condition holds. `<question>, answered by <item>` asks the engine something instead of changing the game (see below) |
| `controls:` | Buttons with words on them, under the board: `<Label>: <action>`, or a question as under `buttons` |
| `keys:` | One indented line per key, `<key>: <action>`. A key is `space`, `enter`, `escape`, `backspace` or a letter. `arrows` is the arrow keys, W A S D and swipes together, for an action that takes a direction. `up`, `down`, `left` and `right` are one of them each: the arrow, its letter and the swipe that way. `arrows held` is where the arrow keys and W A S D point together for as long as they are held, for an action that takes a vector: -1, 0 or 1 across and down, handed over each time it changes and as 0, 0 once the last is let go of or the window is left. A page has one of `arrows`, `arrows held` and some of the four. An action may end in `when` or `unless`: `enter: restart when status is lost`. While that does not hold, the browser has the key for itself. A key that is held down acts once, and a touch that scrolls the page is no swipe |
| `message: <value>` | A line under the board with a text that is worked out after every change. The answer to a question takes its place until the game changes |
| `settings:` | One indented line per option the player may choose, `<Label>: <option>, from <number> to <number>`, each a number field that starts at the option's default. A "New game" button starts a game with them; an option without a line stays as it is by default. An end is a number or a constant of the game. Other kinds of option, groups and lines that depend on others are below |
| `address: <option>, <option>` | Options of the `## Engine` that the page's address may set: `address: max speed` lets `?maxSpeed=24` do so. Only a whole number above 0 counts; anything else leaves the option as it is by default. Not on a page with `settings` |
| `address: settings` | The address holds all the settings, each under its option's name: `?matchSize=4&sides=top,left&moveLimit=none&boxMatches=1`. An address with any of them starts the first game with it, and the New game button writes them there, so a link brings the same options back |
| `ticks: every <milliseconds>` | Does the engine's `tick` each time that long has passed, and only `while <condition>` when that follows. The time is read again after each change, so it may shrink as the game goes on. A key pressed meanwhile does not put a tick off |
| `ticks: <count> each second` | Keeps a steady pace, for a world that moves on every frame: it does the engine's `tick` as often as the time since the last frame asks for, at most five times, and draws once for all of them. The count is a number or a constant of the game, and `while <condition>` may follow. Nothing is drawn while the clock stands still. `events` holds what all the ticks of a frame reported, in order. A page with a state of its own (`## view ($)`) cannot have it |
| `pointing: <action>` | What happens when the player points at the board, for an action that takes a vector: it is handed the place in cells, where a mouse or a finger comes down and wherever it is dragged to, off the board too. It may end in `when` or `unless`. An overlay lets pointing through, all but its button, and a touch on the board neither scrolls the page nor swipes for `arrows` |
| `leaving: <action>` | What happens when the player looks away: another tab of the page, or of the browser. It may end in `when` or `unless` |
| `moving: <number> ms` | How long a picture takes to slide to another cell, however far, and `<number> ms a cell` how long over each cell. With `when <condition>`, every picture is where it belongs at once while the condition does not hold. A board with pictures that move needs this line |
| `steps: <transition> each event` | Plays out what the game reports, one event at a time, on a page with a state of its own (see below) |
| `margin: <number>` | How many cells of room there are around the board, for pictures that lie outside it. The cells are numbered as before, so the room is at -1 and at `width` |
| `help: <text>` | A line of text under the board |
| `overlay:` | A table of what covers the board: a choice the engine shows, then a row per word that covers it. A word without a row leaves the board clear. The columns are `text` and, where the table has them, `picture` over it, `detail`, a smaller line under it, and `button`, `<Label>: <action>`, for the rows that fill it in. `overlay unless <condition>:`, or `when`, holds it back whatever the choice says |
| `guide:` | A table of small cards under the overlay's text, one per row: a `picture` of `## Pictures`, the `key` that does something about it and the `text` that says what. `guide when <condition>:` shows them only then. A very tall picture shows its bottom |

Only `title` is needed. An action is a line of the engine's `does` and a value or a condition reads a line of its `shows`, so a page can neither say nor do what the engine does not hand over; anything else fails by name. An action that takes values says them, `sort with left`, but for `arrows`, which has the direction to give, and `arrows held` and `pointing`, which have a vector. Two labels may not come to the same name on the page: `← Left pen` is `left pen`, without its symbols.

**A page's own items** stand beside `## Page` and `## Board`: constants, functions and predicates that read what the engine shows. They are the page's alone, so the game cannot call them. A page may use the constants of `game.hyway` (`2 * ball radius wide`) and the game's functions that read no state; a topic keeps its constants to itself, and an item of the page stands in place of the game's by the same name. Ice slide's page words its result and its hint with them:

```text
## Page

    buttons:
        hint: hint, answered by hint answer
    overlay:
        | status | picture     | text     | button                |
        | won    | icon trophy | {result} | Next level: new level |

## hint answer (%)

    Where _direction_ is *direction or nothing*
    Providing *text*
    Then give "No solution from here: restart" when direction is nothing
    give "Try {direction}"

## result (%)

    Providing *text*
    Then give "Solved in {slides taken}" when par is nothing
    give "Solved in {slides taken}, right on par!" when moves <= par
    give "Solved in {slides taken}. Par is {par}."
```

- A text of the overlay's table may hold values in braces, as any text does.
- `answered by <item>` names a function of the page that takes what the engine gives back and provides a text. The question is a function under the engine's `does`. The text stays on the page until the game changes.

**What a page keeps.** A page shows what the engine shows now. Three things last a little longer, and Queue sort's page uses each:

```text
    controls:
        Hint: solution, kept as _hint_, answered by hint answer
        Solve: solution, played by pour every 450 ms, answered by hint answer
```

- `, kept as _name_` lets the board and the page's own items read an answer by that name until the player does something else. Before that it is nothing, so `let _pour_ be first of hint` may be nothing too.
- `, played by <action> every <number> ms` does the action once for each item of an answer that is a list. The action's inputs are the item's fields of the same names. Whatever the player does next ends it, and so does looking away.
- `events` is what the last action reported, for an engine that says `reports: events`. An action that reports nothing leaves them as they were, and one that never reports, such as a restart, clears them. On a page whose clock is steady (`ticks: <count> each second`), an action that never reports, such as steering, leaves them too, and only another game clears them. `first sorted in events` is the first of that kind, or nothing, and has its fields: `choice of report`.

**More of `settings`.** Each line is a field that suits its option's type, and Match tile group's page has every kind:

```text
    settings:
        Board:
            Columns: width, from min board length to max board length
        Boxes:
            Match {box name of match size} boxes: box matches
            Exploding boxes: exploding boxes, shown when box matches
            Blast radius: blast radius, from 1 to max blast radius of width, height, shown when exploding boxes
        New tiles come from: sides
        Moves:
            Move limit: move limit, from 1 to 999, or No limit
```

- A number has `, from <number> to <number>`. One that may be nothing also has `, or No <thing>`, a box beside it that takes it away.
- A yes or no is a box to tick, and a list of a choice is a box for each of its words, under the line's label.
- A line with nothing after its colon heads a group, whose settings are indented under it.
- `, shown when <condition>` shows a number or a yes or no only while the condition holds.
- A condition, the higher end of a number and values in a label's braces read the other settings by their options' names, as the form has them. The lines they are on follow at once when the player changes one.
- What the game refuses is shown under the form with the game's own words, and the game that was being played goes on.

**A page with a state of its own** remembers what the player has seen and picked, and shows a move bit by bit where the game has worked it out at once. Match tile group's, in part:

```text
## Page

    keys:
        arrows: steer
    steps: see each event

## options (*)

    show next tiles: { type: yes or no, default: yes }

## view ($)

    tiles seen: list of list of count
    selected: grid point or nothing

## new view (+)

    Then set tiles seen to tiles
    set selected to nothing

## see (#)

    Then each _pair_ in pair of each swap in events
        set tiles seen to swapped grid items of tiles seen, one of pair, other of pair
```

- The state `($)` lists the page's own fields. The page's items and its board read them beside what the engine shows.
- The creation `(+)` fills the state in, each time a game starts. It takes nothing.
- The page's transitions `(#)` `set` those fields and `do` actions of the engine. Keys, buttons, presses and swipes may name them as they name the engine's.
- `steps` names the transition that takes in an event. When an action reports events, the page shows them one at a time: `events` holds the one being played, the board draws it, and once its pictures have moved the transition runs and the next one's turn comes. What the player does to the game meanwhile is let go, but for starting another. The overlay waits until everything has played.
- `dealing` holds while a game that has just started is shown for the first time, for the pictures that come in.
- `options (*)` are options only the page knows. They may be asked for under `settings`, and the page's items read them by name.
- The engine must say `reports: events`. Such a page cannot have `ticks`, or a button that asks something, so far.

**`## Board`** draws one picture after another, and what is drawn later lies on top:

```text
## Board

    Then let _size_ be a grid size with width, height
    each _cell_ in grid points of size
        let _shade_ be x of cell + y of cell
        draw cell light at cell when shade modulo 2 is 0
        draw cell dark at cell when shade modulo 2 is 1
    draw food at food when food is not nothing
    draw snake head at first of snake, turned to direction
    each _part_ in snake without its first
        draw snake body at part
```

- `draw <picture> at <grid point>` puts a picture on a cell. The picture's name is its file in `ui/svg/`: `snake head` is `snake-head.svg`, which is drawn facing right. In a game that draws its pictures (`pictures.hyway`), one that the page shows, on the board, a button, an overlay, a card or under `## Pictures`, and that no file draws is refused by name (`hyway cannot find the picture "snake hed"`). One with numbers in its name (`tile {value}`) needs a picture called the same but for the numbers.
- `, turned to <direction>` turns it from facing right to that way, and `, turned to <number>` by that many degrees, clockwise.
- A trailing `when` or `unless` draws it only then. A place that may be nothing needs one that says it is not.
- `let`, `each`, and `when` blocks are as in any logic. The board changes nothing: `set`, `do` and the like are refused, and `draw` is refused everywhere else.
- The board is `width` by `height` cells. The engine shows them, or the page has constants or functions of those names.

**Pictures between the cells.** A place may be said in numbers, counted in cells from the top left corner, and a picture may be of any size. What a drawing does stands on lines of its own under it when it is more than a word or two:

```text
draw tube at left across, top down, 1.25 wide, queue size + 0.3 high
    with high -> queue size + 0.3, line -> line colour of place
    pressed: select queue with place
    named: Queue {place + 1}: {contents of queue}
    shaking when rejected
    glowing when queue of each fill in events has place
```

- `at <number> across, <number> down` is the top left corner of the picture, and with `centred` its middle. `, <number> wide` makes it as high as it is wide, `, <number> high` says another height, and without either it is one cell.
- `with <blank> -> <value>` fills a blank of the picture: each `{line}` in `tube.svg` becomes the colour. One picture then does for every colour and size.
- `pressed: <action>` does it when the player presses the picture. A picture without it lets a press through to the one under it.
- `swiped: <action>` does it when the player drags the picture to a side, and hands it that direction after the values it says. Arrow keys still go to the page's `arrows`, but a swipe then goes to the pictures alone.
- `faded to <number>` draws it see-through, from 0 for nothing at all to 1 for the whole picture.
- `named: <text>` is what a screen reader calls it. A picture that has a name and can be pressed is a button on the elements board, which keys reach too.
- `shaking when <condition>` and `glowing when <condition>` play once, when an action made the condition hold. A scene that is shown again does not play them again.

**Pictures that move.** A picture jumps from cell to cell unless its sentence ends otherwise. The endings below follow commas or stand on lines of their own, in any order, and 2048 uses two of them:

```text
each _tile_ in tiles
    let _spot_ be at of tile
    when value of tile <= largest drawn value
        draw tile {value of tile} at spot, sliding as id of tile, popping in
    otherwise
        draw tile super at spot, sliding as id of tile, popping in
```

- `, sliding` moves the picture to its new cell when it was drawn on another one before. That is enough for a picture drawn once (`draw piece at piece, sliding`); of several, `, sliding as <number>` says which one it is, by a number no other picture has.
- `, popping in` grows the picture when it is new to the board, and `, dropping in` lets it fall into its place.
- `, fading out` lets it fade once it is no longer drawn. One that a sliding picture runs over fades when that picture gets there.
- `{<number>}` in a picture's name puts a value there: `tile {value of tile}` is `tile-8.svg` for a tile of 8.
- How long a slide takes is the page's `moving` line, which a page with any of these motions needs. Growing, dropping, fading, shaking and glowing take the same short time in every game.

**Motions a picture is told.** The endings above follow from the scene before. These say outright what a picture does now, which suits a page that plays events out:

```text
draw tile {grid item of tiles seen, spot} at spot, 0.86 wide
    centred
    sliding to other when other is not nothing
    blowing up after blast wait of ring of blast ms when blast is not nothing
    bursting when bursting has spot
    freezing when frozen
    breathing
```

| Ending | What the picture does |
| --- | --- |
| `sliding to <grid point>` | Goes there from its place |
| `nudging to <grid point>` | Goes some of the way there and back |
| `falling from <grid point>` | Falls from there to its place and bounces a little; twice as far takes less than twice as long |
| `bursting` | Swells and flares, then spins away to nothing |
| `blowing up` | Grows, turns and flares while it fades |
| `freezing` | Shakes, tilts and turns grey, and stays so |
| `floating up` | Rises while it fades |
| `rippling` | Grows from small to its size while it fades |
| `fading in` | Comes in from nothing |
| `breathing` | Swells and sinks a little for as long as it is drawn |

- `after <number> ms`, as in `bursting after 90 ms`, makes it wait first, and a trailing `when <condition>` has it do so only then. A wait comes before the condition.
- Of several, the first that holds is played, so `breathing` with no condition comes last.
- They need no `moving` line: how long each takes is the same in every game. A step of the page lasts until the last picture is done, breathing aside.
- How far a picture rises, shakes, flares or drops in is measured in cells. On a board whose shorter side is more than 20 cells it grows with that side, so that it shows on one that counts in finer units too, such as Inner circle's 1000 by 1000.

**Pictures played once.** `, once` puts a picture on the board for something that has just happened, and takes it away when its motion ends, whatever the scenes in between hold. That is how a game with a steady clock, which draws a new scene every frame, shows an event. Inner circle's, for a spot collected:

```text
let _found_ be first collect in events
when found is not nothing
    let _place_ be at of found
    draw spot ring at x of place across, y of place down, 9 * spot radius wide, once
        centred
        rippling
```

- It comes once for each time something is reported, and stays where it was put.
- It needs a motion that ends, so not `breathing` alone, and nothing else that moves it or lets it be pressed: no `sliding`, `popping in`, `fading out`, `shaking`, `glowing`, `pressed:` or `swiped:`. The build refuses it otherwise, and on a page that reads no `events`.

**Figures and land that scrolls.** A figure's file holds its frames side by side, all of the same width. `## Pictures` says how large each picture is drawn and which frames make each of its poses. Runner's, in part:

```text
## Pictures

    player: 107 wide, 160 high, 26 frames
        running: 0, 1, 2, 3, every 6 ticks, over and over
        jumping: 4
        hit hurdle: 14, 15, 16, every 8 ticks
    drone: 90 wide, 200 high, 3 frames
        coming: 0, 1, every 4 ticks, over and over
        defeated: 2
    hurdle: 60 wide, 80 high

## Board

    Then draw hills at 0 across, 560 down, 1800 wide, 300 high, scrolling by distance * 0.25
    each _obstacle_ in obstacles
        let _body_ be body of obstacle
        draw {kind of obstacle} at x of body + width of body / 2 across, ground - y of body down
            standing
            posed: "defeated" when defeated of obstacle, otherwise "coming", for ticks of obstacle
```

- `<picture>: <number> wide, <number> high, <count> frames` is a picture's size, for every drawing that says none of its own, and how many frames its file holds, one when it is left out. The first frame is 0.
- `<pose>: <frame>, <frame>, every <count> ticks` is a pose. It plays once and stays at its last frame, or `, over and over`. A pose of one frame needs no pace.
- `posed: <text>, for <count>` shows the frame of the pose the text names, once it has been in it for so many ticks. A picture with no poses shows its first frame in any of them, so a hurdle and a drone can be drawn by one sentence. A pose the picture does not have is refused when it is written out as `"<pose>"`, and fails as the page runs when it is worked out.
- `length of <text> in <picture>` is how many ticks a pose plays: `length of player pose in player`. Only a page's own items and its board can ask.
- `{<choice>}` alone as a picture's name draws the picture called as its word is. Every word of the choice must be under `## Pictures`.
- `, standing` puts the middle of the picture's bottom edge at the place, where `centred` puts its middle.
- `, scrolling by <number>` repeats a picture across the whole board and moves it that many cells to the left. Land further away scrolls by less.
- What lies past the edge of a board with a scrolling picture is cut off.

**`## Look`** says what the page looks like, and the build writes `ui/styles.css` from it. What every page with such parts looks like is known already (the parts lie one under the other, the board as wide as they are, the overlay over it), so a look holds only what is the game's own. Ice slide's, in part:

```text
## Look

    colours:
        night: #0f1d2b
        panel: #18324a
        ice: #5fd0e6
    layout: numbers under the title
    page: #cfe6f5 on from #1c3a55 to night, in Trebuchet MS, at most 480 wide
    numbers: on panel, 12 tall, capitals, spaced, 8 round, 6 by 10 inside
    buttons: on panel, lined #2c5577, 8 round, 8 inside
    buttons when hovered: lined ice
```

- `colours:` gives colours names of the game's own. A colour is one of those names, `white`, `black`, `#4a752c` or `#fff`, and `<colour> at 0.45` lets what lies under it through.
- `layout:` is `numbers under the title`, `settings beside the board` (under it on a narrow screen) or `over the board` (the board as wide as the window, the rest on top of it). Left out, the parts lie one under the other.
- Every other line is a part and what is said of it, with commas between. The parts are `page`, `header`, `title`, `numbers`, `values` (the numbers themselves), `buttons`, `links`, `answer`, `board`, `message`, `controls`, `settings`, `fields`, `settings button`, `help`, `overlay`, `overlay text`, `overlay button` and `guide` (its cards).
- `<part> when hovered` says it for while the pointer is on the part, and `board when status is <word>` for while the game's `status` is that word.

| Phrase | What it says |
| --- | --- |
| `<colour>`, `on <colour>`, `<colour> on <colour>` | The colour of the text, of what is behind it, or of both |
| `on from <colour> to <colour>` | What is behind runs from one colour, at the middle of the top edge, into the other |
| `in <font>` | The font, with Helvetica or Arial where a player does not have it |
| `<number> tall`, `bold`, `capitals`, `spaced`, `centred` | The text: its size in pixels, its weight, its case, room between its letters, its place |
| `<number> round`, `<number> round at the top` | How round the corners are |
| `<number> inside`, `<number> by <number> inside` | The room between the edge and what is in it, above and below by left and right |
| `<number> apart`, `<number> wide`, `at most <number> wide` | The room between the things in it, and its width |
| `lined <colour>`, `ringed <colour>` | A thin line round it, or a thick one outside its edge |
| `shaded`, `faded to <number>` | A shadow under it, or how much of it shows, from 0 to 1 |
| `stretched`, `under their labels` | `controls` that share the whole width, and `values` on a line of their own |

A part, state, layout, phrase or colour that is none of these is refused by name. A page with no `## Look` keeps its hand-written `ui/styles.css`.

## Pictures

`pictures.hyway` draws what the board and the buttons show. Each `## <name> (&)` is a picture, and the build writes it to `ui/svg/`: `snake head` is `snake-head.svg`. Snake's, in part:

```text
## Icons

    white: restart, pause, play, skull
    #edc22e: trophy

## snake head (&)

It looks to the right; the board turns it to where the snake goes.

    100 wide, 100 high
    box at 4 across, 4 down, 92 wide, 92 high, 30 round, filled #4674e9
    each _side_ in 30, 70
        circle at 68 across, {side} down, 12 round, filled white
        circle at 72 across, {side} down, 6 round, filled #1b2a5c
```

- The first line is the picture's size, in units of its own: the page says how large it is drawn. `, 5.3 around` leaves that much room outside it, for tiles that lie apart.
- Every other line is a shape and what is said of it, with commas between. Later shapes lie over earlier ones. A shape is filled and lined only where it says so, and its lines end round.
- `<shape> at <number> across, <number> down` is where the shape is: a box's top left corner, the middle of a circle, an oval or a text, and how far a path, a line, a part or a group is moved. Left out, it is 0.
- `each _x_, _y_ in 10 40, 30 20` draws the lines under it once for each, with the values in `{x}` and `{y}`.
- A blank that nothing here fills, such as `{colour}`, is left in the file for the page to fill (`with colour -> ...`).

| Shape | What it is |
| --- | --- |
| `box`, `<number> wide`, `<number> high` | A rectangle, whose corners are `<number> round` |
| `circle`, `<number> round` | A circle, by its radius |
| `oval`, `<number> wide`, `<number> high` | An ellipse |
| `line from 26 90 to 14 120 to 20 146` | A line through points, each its place across and down |
| `path M50 8L93 86Z` | A curve in SVG's own letters |
| `text "GO"`, `<number> tall` | Words round their middle |
| `together` | The lines indented under it as one, to move, turn or fade at once |
| `<name>` | Another picture of the file, but not the one it is drawn in. One with no size is only a part of others and has no file |

| Phrase | What it says |
| --- | --- |
| `filled <paint>`, `lined <paint>`, `<number> thick` | What is inside, the line round it and how thick that is |
| `dashed <number> by <number>` | A line of dashes, by how long each is and the gap after it |
| `turned <degrees>`, `turned <degrees> about <x> <y>` | Turned clockwise, about its own middle or a place |
| `squashed to <number>` | Its height is that share of what it was |
| `<count> times about <x> <y>` | Drawn so many times, spread evenly round a place |
| `faded to <number>` | How much of it shows, from 0 to 1 |
| `bold` | Of a text |
| `pierced` | A path within a path is a hole |

A paint is a colour as in `## Look` (`white`, `#5b87f5`, `white at 0.4`), a blank, `hsl(...)`, or one of these:

- `<way> from <colour> to <colour>` and `<way> from <colour> through <colour> to <colour>` run from one colour into the next. The way is `downwards`, `sideways`, `slantwise` (from the top left corner), `outwards` (from the middle) or `glossy` (from a little above it to the left, as light falls on a ball).
- `striped <colour> and <colour> every <number>` is slanted stripes of that width.

**What is not said twice.** `## Inks` gives names to phrases a file repeats: `limb: lined #264653, 7 thick` lets a line end in `, limb`. `## Icons` asks for icons that come with hyway, by colour: `restart`, `pause`, `play`, `hint`, `new level`, `trophy` and `skull`, written to `icon-<name>.svg`. A family of pictures has blanks in its name and a table above its lines, with a row for each picture:

```text
## tile {value} (&)

    | value | colour  | ink     | size |
    | 2     | #eee4da | #776e65 | 52   |
    | 16    | #f59563 | #f9f6f2 | 46   |

    100 wide, 100 high, 5.3 around
    box, 100 wide, 100 high, 8 round, filled {colour}
    text "{value}" at 50 across, 50 down, {size} tall, bold, filled {ink}
```

**Figures.** The frames of a figure are drawn side by side, each under a line `frame`. The size is that of one frame, and `## Pictures` in `page.hyway` says which of them make a pose, counted from 0:

```text
## hurt drone (&)

    90 wide, 200 high
    frame
        pod
    frame
        pod at 0 across, 8 down, faded to 0.5
```

A line, icon or phrase that is none of these is refused by name, and so are two pictures of one name.

## Game files

`game.hyway` holds what every topic shares:

- The title is the game's display name; the prose under it is the game's description (the `//!` comment the site reads).
- `## options (*)`, `## game state ($)`, `## event (!)` and the game's choice items.
- `## coin value = 5` style headings for its constants, each with its description beneath, one that another reads above it. Those of `game.hyway` are the game's to hand on; a topic file's are its own.
- `## level (@)` items for the shapes only this game has. What two games share is wrapped from the library instead.
- `## Steps` for the sentences more than one topic uses.
- `## Engine` for what a renderer reads from the game and does to it (see Engine).
- `## Layout`. Its first line, `topics: movement, steering, eating`, is the order a whole file's items are written in: each topic by its title without the game's. Topics it does not list follow in the order of their file names, and so do all of them when the line is left out. The rest is one key per language: `module` names the one written-out file every item goes to, for a game whose modules are not one per topic, `names` lists the items this game's code calls something other than what the map would spell, `types` the number types all of this game's own numbers are kept in where the map's do not suit (`count: i32` in Runner's Rust, whose distances are added to altitudes), and `features` lists the modules a language builds only with a feature, each under its feature's name (`wasm: wasm` is `#[cfg(feature = "wasm")] pub mod wasm;` in Rust: where the bindings are let in).

```text
## Layout

    topics: movement, steering, eating, collisions
    typescript:
        module: index
        names:
            status: GameStatus
    rust:
        module: lib
        features:
            wasm: wasm
```

With no layout, a topic file writes one module named after the topic, in each language's file style.

A topic file's title and first paragraph are the feature's name and description. Its scenario blocks hold the topic's scenarios and an optional `Background`; the `Feature:` line and the language tags are written from the title and from the languages the game targets.

## Earlier words

`hyway format` writes the words that replaced these. Format a file that uses them before building it: the build reads only today's words.

| Accepted | Written by `hyway format` |
| --- | --- |
| `Given _name_ is ...` at the top of an item | `Where` |
| `Gives` | `Providing` |
| `How` on a line of its own before the logic | `Then` on the first sentence |
| `Fields:` | `Shape:` |
| `Sentences` | `Steps` |
| `f`, `fn`, `t`, `trans` and the kind words | The kind's symbol |
| `:` in a pair | `->` |
| A capitalised sentence word (`Let`, `Set`) | Lowercase |
| `And` before a sentence of the logic | Nothing |
| A label under a heading that already says it (`Shape:` under `(*)`, `Steps` under `## Steps`) | Nothing |
| `## coin value (=)` with a `Value: 5` block | `## coin value = 5` |
| `Where _direction_ is *direction*`, `status: status` | `Where _direction_`, `status` |
| `boolean` | `yes or no` |
| Front matter that repeats the project's version or the file's place (`hyway: 1`, `kind: function`) | Nothing; a wrapping's kind moves to its title |
| A field in braces that is too long, or a short one on indented lines | The layout its length calls for |

Three more are written in a game's logic only where the whole game says that nothing changes its meaning:

| Accepted | Written by `hyway format` | Kept |
| --- | --- | --- |
| A quoted choice word (`"won"`) | The bare word, in steps too | when a name is the same, or anything in the game is a text |
| `<field> of options` | The bare field | when something else in scope has that name or field, and where the options are an input: a bare name reads the state's |
| `take <item> from <list>` | `remove <item> from <list>`, in steps too | when the name is not a list of the state |

The field of anything but the options is yours to shorten.

## Formatting

`npm run hyway -- format` writes every hyway file of the project, wrappings and games, this way, and `npm run hyway -- format snake` those of one game. With `--check` it writes nothing, lists the files that differ and fails when there are any; the checks on a pull request run it. `features/library/hyway-format.feature` holds the scenarios.

- The title first, then the description. Front matter, where a file needs it, goes before the title.
- An item's blocks in this order: `Where`, `Providing`, `But refuses`, `Then`, fields or choice words, `Wraps`, steps, scenarios. Native code follows, since it runs to the end of its block. Blocks with prose between them keep their order.
- A file's items, then `## Layout`, `## Engine`, `## Steps`, `## Scenarios` and `## Notes`. A file with any other section that is not an item, such as a page, keeps the order it has.
- `Where` through `Then` are one block with no blank lines inside it.
- Every type after `Where` and `Providing` has its stars (`list of *grid point* or nothing`).
- Blocks are indented four spaces, and each level inside a block four more.
- One blank line around headings and blocks.
- A field is on one line in braces when it fits in 80 columns and no value holds a comma, and on indented lines otherwise.
- The bars of a table in a page or among a game's pictures stand under one another. One whose rows differ in how many cells they have is kept.

What the formatter does not know it keeps as it is: prose, fenced code, native code, texts between `"""` in a scenario, and any block or line it cannot tell the meaning of. Under `## Page`, `## Pictures` and `## Look`, and in all of `pictures.hyway`, it sets the levels, lines up the bars of each table and keeps the words, and `## Board` is laid out as logic is. Whether what a drawing does follows a comma or stands on lines of its own is the writer's choice. A file whose front matter names another version of the format is not touched.

## What is written out so far

All eight games are written from their hyway files: their logic, features, tests, test runners and engine adapters, in both languages. Inner circle is the only one that was never anything else. Snake came first, as a test of the syntax against code that was there already: `getHywayFileCode` in the TypeScript library (`hyway/core`) reads `games/snake/hyway` and the wrappings and writes `games/snake/typescript/src/index.ts` and `games/snake/rust/src/lib.rs` as they stand, layout aside (see "A whole file" below). `getHywayFeatureText` and `getHywayItemCode` write the parts:

- all four of snake's feature files (`steering`, `movement`, `eating`, `collisions`), whole and byte for byte;
- from `steering.hyway`: `setDirection` / `set_direction`;
- from `movement.hyway`: `newGame` / `GameState::new`, `start`, `togglePause` / `toggle_pause`, `takeQueuedDirection` / `take_queued_direction`, `getNextHead` / `next_head` and `tick`;
- from `eating.hyway`: `tickIntervalMs` / `tick_interval_ms`, `placeFood` / `place_food` and `eat`;
- from `collisions.hyway`: `die`;

each as it stands in `games/snake/typescript/src/index.ts` and `games/snake/rust/src/lib.rs`. None of them is a native block: all of snake's logic is written from its `Then` lines in both languages.

Ice slide is the second game, and the first whose code came from its hyway files rather than the other way round: its `typescript/src/index.ts`, `rust/src/lib.rs`, four feature files, adapters and test files are what `games/ice-slide/hyway` writes. They took the place of 16 hand-written files of logic and 14 of tests. 2048, Shepherd, Queue sort, Runner and Match tile group followed the same way, and no game's logic is written by hand any more. No native block was needed in any of them.

`features/library/hyway.feature` holds the scenarios, so the library suite fails when the hyway files and the code part ways. The test files and the engine adapters are written too (see "A game's test files" and "A game's adapters" below). So are the pages of every game, with their styles and pictures (see "A game's page" below). All of it is in Rust too (`hyway_core::hyway`): the reader, every writer, the check, the formatter and a command that runs them (`src/bin/hyway` of the crate). The same scenarios hold both toolchains, by their tags, and CI checks that each writes every game's files as they are committed.

**A whole file** is, in this order, with a blank line between each:

- **The game's description**, from the prose under `game.hyway`'s title: a `/** */` block in TypeScript, `//!` lines in Rust. It is written as it stands, so an item it names keeps its hyway spelling (`tick interval ms`).
- **Rust's feature modules**, from the layout's `features` (`#[cfg(feature = "wasm")] pub mod wasm;`).
- **What the code names of the wrappings.** Nothing lists the imports: an export is brought in when the written code names it, and so is the export a type's `equal by` line names (taken from the type's own module). An export that several wrappings name is brought in once, and a phrase the game defines itself never brings in the wrapping of that phrase. TypeScript writes one `import { ... }` per module, names in order, and one `import type { ... }` for the wrapped types. Rust writes `use std::collections::VecDeque;` when a field is kept in one, then one `use` per module (`{a, b}` for several), then one `pub use` per wrapped type.
- **Wrapped types under the game's own names.** A wrapped type the game's layout renames is brought in under that name and handed on: `import type { Direction, GridPoint as Point } from "hyway/core";` with `export type { Direction, Point };`, and `pub use hyway_core::data_structures::grids::GridPoint as Point;`. A type a language writes in its own words is declared (`export type Rng = () => number;` from `In typescript, written as () => number`); where the words are only how it is used (`&mut impl Rng`), the type keeps its own name (`pub use hyway_core::math::random::Rng;`).
- **The constants**, the game file's and then each topic's, under their descriptions: `export const MAX_GEMS = 12;` / `pub const MAX_GEMS: usize = 12;`, and without `export` / `pub` for a topic's. A whole number of at least 0 is a count, one below 0 an integer and one with a point a number. One that holds a shape is `export const MIDDLE: Vector = { x: ARENA_RADIUS, y: ARENA_RADIUS };` / `pub const MIDDLE: Vector = Vector { x: ARENA_RADIUS, y: ARENA_RADIUS };`.
- **The types of the game file, in its order.** A shape (`@`) is written as the state is. The options are an `interface` / a `struct` with public fields, each field's `about` its doc comment and its `rust:` key its Rust type; their defaults follow as `export const DEFAULT_OPTIONS: Options = { ... };` (under a fixed doc comment) and `impl Default for Options`, where a `number` such as `8` is `8.0`. A choice is a union of its words (`"ready" | "playing"`) / an `enum`. The events are a union of objects told apart by `type` (`| { type: "eat"; at: Point; score: number }`) / an `enum` whose variants carry their fields (`Eat { at: Point, score: u32 }`). The state is an `interface` / a `struct`. In TypeScript, what a transition with events returns follows the state (`export interface TickResult { state: GameState; events: GameEvent[]; }`, named by the layout's `result`) when the game reports any. An item's description is its doc comment. An option with no `default` fails by name.
- **Rust's derives** are worked out: `Clone`, `Debug` and `PartialEq` always, `Copy` when the type holds no list and no text, `Eq` when it holds no `number` (an `f64`), looking through the shapes it holds, wrapped ones by the fields their wrappings list. A `type` wrapping that lists no fields (`json value`, `isolation tree`) says nothing of what it holds, so Rust neither copies it nor derives `Copy` or `Eq` for what holds it.
- **Every creation, transition, function and predicate**, in the order the layout's `topics` gives (for snake `movement`, `steering`, `eating`, `collisions`) and in each topic's own order. TypeScript writes them as functions; Rust writes them as the methods of one `impl` of the state.

A choice word's `about` is not written yet.

**A game's test files** are written from the `## Steps` of its game file, three per language: `getHywayStepsCode` writes the step definitions, `getHywayParsingCode` the parsing module and `getHywayWorldCode` the world. They are snake's and Ice slide's `tests/game-steps.ts`, `tests/parsing.ts` and `tests/world.ts` in TypeScript and `tests/cucumber/steps/game.rs`, `parsing.rs` and `world.rs` in Rust, layout aside.

- **The world** holds the options (their defaults until `fill options from the table`), the game (`state`, nothing until a step starts one), the `events` the last transition provided, and each name a step's `let` keeps. In Rust a kept value of a type written in other words (`&mut impl Rng`, a trait) is stored as the export that made it (`SeededRng`).
- **A step** is one definition, in the order of the game file: its sentence as a cucumber expression (`{int}` for a whole number, `{float}` for a number, `{string}` for anything written as text) and a function. TypeScript's is `function (this: SnakeWorld, ...)`; Rust's is named after the sentence (`the_food_is_at_x_y`). A placeholder the step reads arrives as `<name>Text` / `<name>_text` and is read on the first line (`const points = pointsText.split(" ").map(parseGridPoint);`).
- **`do`** calls the item with the world's game. TypeScript puts back what it returns (`this.state = start(this.game);`, or `({ state: this.state, events: this.events } = tick(this.game, random));` when the item reports events); Rust calls the method on the game it borrows and keeps the events (`world.events = game.tick(random);`). A creation takes the options, and any of the state's fields it is given, from the world (`newGame(this.options, random)`, `GameState::new(world.options, random)`). A random made on the spot is lent to Rust (`&mut SeededRng::new(seed)`).
- **`let`** puts the value in the world (`this.random = ...`, `world.random = Some(...)`). A step that reads a kept name gets it as a variable first, which fails with `no random: add a step that sets it` when no step has run that sets it. Rust borrows the game the same way (`as_mut` when a line changes it, `as_ref` otherwise).
- **`set`** makes the next state with the field changed in TypeScript and assigns the field in Rust; a list put in a field kept as another collection is gathered into it (`.into_iter().collect()`).
- **`each`** is a `for` loop; over `0 up to times` Rust writes `for _ in 0..times` when the lines do not read the name. A list of the state stays there, so Rust goes through a borrow of it (`for ball in &game.balls`).
- **`expect`** is `assert.equal` / `assert_eq!` for `a is b`, with the value written as the scenario writes it when `b` is a placeholder in text, and `assert.deepEqual` in TypeScript for lists and types with fields. A choice that may be nothing and is worked out by an item is kept in `found` first, so that it is worked out once. Any other condition (`is nothing`, `has`, one with `not`) is `assert.ok` / `assert!`. `expect new game with ... refuses with message` is `assert.throws(() => newGame(...), { name: "RangeError", message });` and `assert_eq!(refusal_message(|| GameState::new(...)), message);`. In Rust, `expect events is empty` is `assert_eq!(events.as_slice(), [])`, which Clippy asks for so that a failure shows what the list held. `expect food is not nothing` is `const food = this.game.food; assert.ok(food !== null);` and `let food = game.food.expect("food is nothing");`.
- **The parsing module** holds only the functions the steps name: `parseOptions` / `parse_options` for the table, `parse<Type>` and `<type>Name` for a choice (an event has only the second, which gives its kind), and `parse<Type>` and `<type>Text` for a type with a pattern, whose fields are numbers parted by one text. A choice a step reads a table of has `parse<Type>Table` / `parse_<type>_table` too, and Rust has `refusal_message` when a step expects a refusal.
- **Imports** are found as in a whole file, by the names the written code uses, the constants of the game file among them. A game's tests reach its code at `../src/index.ts` in TypeScript and as the crate `game_<title>` in Rust; no hyway file says so yet.

**A game's adapters** are written from the `## Engine` of its game file, layout aside: `getHywayBindingsCode` writes Rust's WebAssembly bindings (snake's `rust/src/wasm.rs`), and `getHywayEngineCode` writes the engine a renderer drives over one language's game, in TypeScript either way (`ui/engine-typescript.ts`, `ui/engine-rust.ts`). `features/library/hyway-engine.feature` holds the scenarios.

- **The bindings** are a class named after the game (`SnakeGame`) that holds the state, and the options and the random when something it does reads them. Its constructor takes a seed (a `u32`, turned into what the `random` export takes) and the engine's `options`, each in the type it is kept in; the rest come from `Options::default()`. The exceptions Clippy needs for flat inputs are written only when they apply: `too_many_arguments` past three inputs, `fn_params_excessive_bools` for a yes or no.
- **What it shows** is one method, `snapshot`, which gives a `Vec<f64>`: every line of `shows` in order, laid out through one `push_<type>` function per type and one `<choice>_place` per choice, which events share. The doc comment names the values in their order. A function under `does` is a method of its own with no input: a number or yes or no in its own type, a choice as a `String` through a `match` on its words, either as an `Option` when it may be nothing, and anything with parts as a `Vec<f64>`.
- **What it does** is a method per line of `does`. A choice comes as `&str` and is read by a `parse_<type>` function written above the class; the item's description is the doc comment. The one that starts a new game puts a new state in place from the same options and random.
- **The engine over TypeScript** is `createTypeScriptEngine(options, random)`: it keeps the latest state in a variable, gives the snapshot by reading it (its lists are lent, not copied, since a state is never changed once it is made), and puts back what each transition returns. A transition that provides a yes or no answers whether the state it gave is another one.
- **The engine over Rust** is `createRustEngine(game)`, with a `RustGame` interface that says what the bound class looks like. `getFlatValue` hands the numbers of the snapshot out one after another, with one function per shape (`getPoint`) and one list of words per choice (`DIRECTION_WORDS`) to read them by. A word that crosses alone is taken as the choice's type.
- **What reports events**, under `reports: events`, gives them. Over TypeScript the method returns the list the transition made (`return result.events;`). In Rust it returns a `Vec<f64>`, which JavaScript gets as a `Float64Array`: `flat_events` lays the events out through one `push_<type>` function per type they carry and one `<choice>_place` per choice. The engine over Rust reads them back with `EVENT_READERS`, one function per event in the order the game lists them. Snake's engine does not report, so the scenarios for it are a small game of their own.
- **What the engines share** is `ui/engine.ts`, which `getHywayEngineTypesCode` writes: `Snapshot`, one value per line of `shows` in the game's own type under the field's `about` with a list as `readonly`, and `Engine`, a `snapshot` method and one method per line of `does` under the item's description. A function under `does` is a method that gives its value (`hint(): Direction | null`).
- **Imports** are the names the written code uses, as elsewhere. An engine reaches the game at `../typescript/src/index.ts` and what the engines share at `./engine.ts`; no hyway file says so yet.

**A game's page** is written by `getHywayPageFiles` from `## Page`, `## Board`, `## Pictures` and `## Look`, in eight files. `features/library/hyway-page.feature` and the other `hyway-page-*.feature` files hold the scenarios.

- **`ui/page.ts`** holds what is the game's own, and is the same for both boards and both languages' engines: the page's own constants and functions, which take a `Snapshot` where the game's take its state; `getOverlay(snapshot)`, a case per word of the choice, which takes the engine too when a row has a button; `getScene(snapshot)`, the board as a list of sprites (`{ url, at, turn, id, isPoppingIn, isFadingOut }` and the like, a field per ending) and how long a slide takes, written as any TypeScript logic is but reading `snapshot` in place of the state, and taking the engine too when a picture is pressed; and `getPage(engine)`, a `GamePage` with a function for each number shown, picture, button, question, play, setting, key, tick and leaving. Lines the page file leaves out are left out here. A game whose engine shows a choice called `status` has it in the page's `data-status`, for the styles. A page that keeps something has `Kept`, what it keeps, `View`, a snapshot together with that, which stands in place of `Snapshot` everywhere, and `report`, which every action goes through. A page with settings takes `createEngine` in place of an engine, and makes one for each game; `readSettings(form)` gives the options, and Rust's `rust.ts` starts a TypeScript game with them first, whose refusal can be shown where Rust's would end the module. A page with a state of its own has `View` too, holding its fields, its options, the engine, a snapshot and what is being played, and `Change`, through which every action gives the next one. Each of the page's transitions is a function from one `View` to the next, `playNext` takes in the event that has played and starts the one after it, and a sprite has a list of `motions`, of which the board plays the first that holds. What `## Pictures` says is a constant `PICTURES`, from which a drawing takes its picture's `url`, `size` and, with `getPosedFrame`, its `frame`. The file is exempt from the lint rules on numbers, complexity and length, since the board's measures and drawings are read in `page.hyway`. A text is a string, or a template where it holds values; Rust has none yet, but as the message of a refusal, so an item of a game cannot provide one.
- **`ui/styles.css`** is written when the page file has a `## Look`: the look's colours as custom properties (`--old-gold`), the styles every page with such parts has (`BASE_STYLES`, only for the parts this page has), those of its layout, and a rule per line of the look, in the look's order. Both boards share it, and `hyway.yaml` names the formatter that lays it out.
- **`ui/svg/`** is written by `getHywayPictureFiles`, from the file that draws the game's pictures: one element per shape, with a run of colours or stripes defined once however many shapes are painted with it. `features/library/hyway-pictures.feature` holds the scenarios.- **`ui/dom-elements/` and `ui/dom-canvas/`** differ only in the board they make (`createElementBoard`, `createCanvasBoard`). `index.html` holds the title, a place per number shown, a button per line of `buttons`, the board and, under it, the message, a button per line of `controls` and the form of `settings`; `typescript.ts` and `rust.ts` make the engine from the game's default options, changed by the page's `address` where it has one, or from those the page asks for, and hand it to `startGamePage`.
- **What runs a page** is `startGamePage` in `hyway/web`: it takes one snapshot after each action, hands it to the board, the texts, the pictures and the overlay, shows answers, keeps the clock, and calls for the next step once the pictures of the last have moved. The boards compare each scene with the one before it, and move, grow, drop and fade the pictures between them. A picture played once is a sprite with `isOnce`, which a board takes in when the scene's `events` are not those of the scene before, and then keeps by itself until its motion ends. On a steady clock `tickTimes` does the ticks of a frame and joins their events into one list. The canvas board draws a picture that it draws alike more than once from a copy in pixels, and paints at most once a frame.

**A game's test runners** are written by `getHywayRunnerCode`: Rust's `tests/cucumber/main.rs`, which takes in the parsing module, the one step file (`mod steps { mod game; }`, so the steps folder has no `mod.rs`) and the world, and runs the scenarios tagged `rust` in `features/games/<title>`, failing on a skipped step; and TypeScript's `cucumber.yaml`, which names the same folder, the `@typescript` tag and every file of `tests/`. The folder is the game's title in lowercase with hyphens for anything that is not a letter or a digit.

**What is read.** Fields, choice words, events, constants, `Where`, `Providing` with its `In <language>, written as` lines, `But refuses`, `Wraps` (with `called as`, `also importing`, `providing`, `taking`, `written as` and `equal by`), the layout's `topics`, `names`, `types` and `features`, tables of values, and native blocks. Of the sentences: `give`, `add`, `set`, `stop`, `let`, `do`, `emit` and `refuse with`, a trailing `when` or `unless` on any of them but `let` and `emit`, and `when` / `otherwise when` / `otherwise` and `each` blocks, and in a board `draw`. Of the values: names, numbers, `is`, `is not`, `is about`, `<`, `<=`, `>`, `>=`, `has`, `not`, `and`, `or`, a call with `of`, a field with `of`, `first of`, `last of` and `length of`, `those ... where`, `any ... where`, `every ... where`, `a when c, otherwise b`, `without its first` / `without its last`, `followed by`, `+`, `-`, `*`, `/`, `divided down by`, `modulo`, a negation, `smaller of` / `larger of`, `up to`, `each ... as`, `<field> of each <event> in`, `a <type> with <pairs>`, `<value> with <pairs>` and `no <plural>`, and for a page, which is TypeScript only, `first <event> in`, `to <number> places` and `nearest whole of`. A sentence the reader does not know is kept as unknown, so the rest of its file can be read, and fails by name when its item is written (`hyway cannot read this sentence yet`). Any value may stand in parentheses. `take` and `remove` are not read yet, and neither is a run that does not start at 0 as the list of an `each ... as`. `a when c, otherwise b` inside an `each ... as`, and a call with a comma of its own inside another call's inputs, are read in parentheses only. Rust cannot write `without its last` of a list that is made in the same line: give the list a name with `let` first.

**What is checked before either language is written.** A change (`add`, `set`) must be to a field of the state. `add` goes by the field's type: a list gains the item, a number grows, and anything else is refused. A value whose type is known must be the type the field takes; a field that may be nothing takes its type or nothing. These fail by name (`hyway cannot add to "mode": it is a mode, not a list or a number`). An `emit` must be of one of the game's events and say each field the event carries (`hyway cannot find the event "et"`, `hyway cannot write "emit eat with at": the event carries "score" too`), and so must an event that is looked for in a list (`first clear in events`, `points of each clear in events`). `features/library/hyway-mistakes.feature` covers these and the pictures a page shows.

**How each kind of item is written.**

- **A function (`%`) or predicate (`?`)** reads the state: a TypeScript function of the state named `get...` or `is...`, a Rust `&self` method, marked `#[must_use]` when it is public. A `give` under a guard returns early and the last `give` is the result. One that reads nothing of the state or the options, itself or through another item, is written without it: `getSlidePath(level, place, direction)` / `Self::slide_path(&level, place, direction)`.
- **A transition whose changes all come at its end** (guards that leave, then changes that do not read or repeat one another, by name or through one of the game's items) is one next state built once in TypeScript: `return { ...state, a, b };`, with `return state;` under each guard. This is how `setDirection` and `takeQueuedDirection` are written.
- **Any other transition is written step by step.** TypeScript keeps the state in a variable named for it (`let game = state;` for `game state`), and each change replaces it (`game = { ...game, status: "paused" };`), so a later sentence reads what an earlier one changed, exactly as in Rust, where each change is made to `self` in place. Changes in a row that do not read or repeat one another are made at once (`game = { ...game, score: ..., foodEaten: ..., food: null };`), so the state is copied once for all of them. The parameter is never changed and the function stays pure.
- **A transition that reports events** (it has an `emit`, or does an item that has) collects them in `events` and returns them with the state in TypeScript (`{ state: game, events }`, typed by the layout name `result`) and alone in Rust (`Vec<Event>`). `do` of such an item hands its events on (`events.push(...dieResult.events)`, `events.extend(self.die(...))`).
- **TypeScript gives the state alone** when a transition provides a yes or no: a caller reads it as whether the state changed (`next !== state`). Rust returns the value. Rust cannot write a transition that both gives and reports events yet.
- **A creation (`+`)** takes no state. Its first `let` and `refuse` lines come first, then the state is what the creation it begins with gives (`startLevel(level)` / `Self::start_level(level)`), or is built once with every field (`let game: GameState = { options, snake: ..., ... };` in TypeScript, `let mut state = Self { options, snake: ..., ... };` in Rust), and the rest is written step by step on that variable. It returns the state with its events: `{ state: game, events }`, and `(state, events)` from a Rust function with no `self`, named by the layout (`new game: new`). Before the state exists, an option is read from the input (`options.width`). In Rust a creation that changes nothing after the state is built returns it at once, a field moved from an input is written last, since the others may still read that input, and a public creation is `#[must_use]`.
- **A refusal** is `if (condition) throw new RangeError("...");` in TypeScript, and in Rust `assert!(<the opposite>, "...")`, or `panic!("...")` where there is no condition or the refusal proves a name is there (`let Some(level) = level else { panic!("...") };`). A value in the message is put in by name (`{MAX_GEMS}`) or handed after it. The doc comment gains a `# Panics` section.
- **An `each` block** is `for (const cell of list) { ... }` / `for &cell in &list { ... }`, and over `a up to b` `for (let i = a; i < b; i++)` / `for i in a..b`.
- **An item with a native block** for a language is that block, under the doc comment its description gives. The other languages are written from its `Then`.

**How the values are written.**

- **A name a sentence introduces** (`let _eating_ be ...`) is a `const` / `let`. A yes or no that does not read as a question gains `is` (`isEating`, `is_eating`), as the naming rules ask.
- **Conditions** join from the inside out: comparisons first, then `not`, then `and`, then `or`, so `open and hens > 0 or weather is dry` is `(open && hens > 0) || weather === "dry"`. Parentheses join otherwise, and `not` may stand before them: without any it is of the one comparison after it. `(those ... where ...) is empty` is written as a search that finds nothing, so the list is not made only to be counted. An opposite is written into the condition (`unless hens < 3` is `hens >= 3`), and `x < low or x > high` is `!(low..=high).contains(&x)` in Rust, as Clippy asks. The two sides of an order are compared in the left one's number type in Rust.
- **`unless a or b`** is `!a && !b` in TypeScript. In Rust, several words of one choice for one value become `!matches!(value, A | B)`.
- **A wrapping's `called as`** is filled in by input name, which is how Rust's `&self.input_queue` is written. One of the game's own items is called with the state (`getNextHead(game)`, `self.next_head()`).
- **Nothing.** `x is nothing` is `x === null` / `x.is_none()`. A value put where nothing is allowed is wrapped for Rust (`Some(reason)`). When only one side of `is` may be nothing, TypeScript checks it first (`game.food !== null && isSameGridPoint(next, game.food)`) and Rust wraps the other (`self.food == Some(next)`).
- **A `when name is nothing` block that always leaves**, or `stop when name is nothing`, proves the name is there afterwards. TypeScript narrows by itself; Rust writes `let Some(next) = next else { ... };`. In a function or predicate the name may be a field of the state, which gets a name of its own for the rest of that block where it is read there (`let Some(target) = self.target else { ... };`, with a borrow where it is not copied). A transition may change the field afterwards, so there give it a name first (`let _place_ be target`).
- **Numbers.** `+`, `-`, `*` and `/` are themselves. `divided down by` is `Math.floor(a / b)` and `modulo` is `%` in TypeScript. In Rust both are `/` and `%`, which round toward zero, so they are written for two counts only and refused by name for an integer. `a modulo b is 0` is `a.is_multiple_of(b)` there, as Clippy asks. `a is about b` is `Math.abs(a - b) < 0.001` / `(a - b).abs() < 0.001`. `smaller of a and b` is `Math.min(a, b)` / `a.min(b)`. Rust turns a number into the type it is wanted in wherever it is kept in another (see Number types in Rust).
- **A field of a value** (`x of part`) is `part.x` in both. `a grid point with x -> 1, y -> row` is `{ x: 1, y: row }` / `Point { x: 1, y: row }`, and `no directions` is `[]` / `Vec::new()` (`VecDeque::new()` for a field kept as a deque).
- **`any` and `every`** are `list.some((name) => condition)` / `.any(|name| condition)` and `.every` / `.all`. Over a run of whole numbers Rust searches the range itself (`(0..place).any(...)`). TypeScript does so in a loop where the search is all an item gives (`if (condition) return true;` in the loop and `return false;` after it), and lists the numbers first anywhere else.
- **A list joined to a list** is `[...a, ...b]` / `a.iter().copied().chain(b).collect()`, and `a.into_iter().chain(b).collect()` where nothing reads `a` later.
- **`drops of each drop in events`** is `events.flatMap((event) => (event.type === "drop" ? [event.drops] : []))` in TypeScript and a `filter_map` over a `match` in Rust.
- **A table of values** is `const EDGES: readonly Edge[] = [{ ... }, ...];` / `const EDGES: [Edge; 4] = [Edge { ... }, ...];`.
- **An `each` block over a list's places that starts by reading the item there** goes through both at once in Rust: `for (place, basket) in baskets.iter().enumerate()`, and through the items alone when nothing else reads the place.
- **A field set from itself** is changed in place in Rust: `self.heat += 1`, `self.heat *= 2`.
- **`each _name_ in list as value`** is `list.map((name) => value)` in TypeScript and `list.iter().copied().map(|name| value).collect()` in Rust. Over `0 up to count` it is `getCountedItems(count, (name) => value)` / `(0..count).map(|name| value).collect()`. In Rust a name it is kept under says what it is collected into (`let occupied: Vec<_> = ...`), and as an input of a call it is `.collect::<Vec<_>>()`; neither is collected for an export that goes through it once. The items of a list that a call makes are taken out of it (`Self::open_edges(options).into_iter()`), and not copied or cloned. TypeScript writes a run from 0 only; `up to` by itself is not written yet.
- **`those _name_ in list where condition`** is `list.filter((name) => condition)` in TypeScript and `list.iter().copied().filter(|&name| condition).collect()` in Rust, and `length of list` is `list.length` / `list.len()`.
- **Lists made one from another**, where each is an `each` or a `those` that a `let` names and only the next one reads, are gone through once. TypeScript writes one loop that fills the last list (`const pours: ListMove[] = [];`, then `const pour = ...;` and `if (pour.count > 0) pours.push(pour);` for each item), or answers an `any` or `every` that is given of it. A list that is given goes by the name of the one it holds items of, or else by `kept` or `made`. Lists are kept apart where more than one draws at random, or where an item's name would hide one that is still read. Rust leaves out the `collect()` of a list that one later sentence goes through, with nothing but such lists between, so that `let falls = (0..left).map(...);` and `let moving = falls.filter(...);` cost nothing until something collects them. What draws at random is always collected where it is written.
- **A rule under a call** is a function written in the place of the input it is handed as: `getOpenPath(state.piece, direction, (point) => ...)` in TypeScript and `open_path(self.piece, direction, |point| ...)` in Rust. A number it gives in Rust is turned into the type its hyway type maps to. Snake hands no rule, so `features/library/hyway-rules.feature` tries it on a small game of its own, with the wrappings of `open path` and `shortest steps`. A rule left out, one the function does not take, one that names too many things, and a line under a sentence that is no rule each fail by name (`hyway cannot call "open path" without its rule "open"`).
- **An export that lends its result** (a wrapping whose Rust line says `providing Option<&<item>>`) is given `.copied()`, as `random_item(&self.presses, random).copied()`.
- **What Rust borrows.** A number, a choice, a point and any shape that holds no list and no text are copied. Anything else is lent to the game's items that take it (`level: &Level`, `points: &[GridPoint]`) and cloned only where it is kept and stays where it was: a list of the state put in another field or given (`self.gems.clone()`), or something borrowed (`spots.to_vec()`). A `let` of an item of a list, or of a field of a value, is a borrow where that stays as it is (`let cells = &lane.cells;`), so not in an item that changes the state it reads it from. A name a sentence gave a list to is cloned only where a later line still reads it, and handed over where none does. A creation takes what becomes a field of its state as its own, unless it begins with another creation and hands it no further. Clones made into a field that is there already reuse its room (`self.gems.clone_from(&self.level.gems)`).
- **A value like another** (`bare with gems`) is `{ ...bare, gems }` / `Level { gems, ..bare }`.
- **A part of what may be nothing** is `solution?.length ?? null` / `.map(|found| found.len())`, and `solution?.[0] ?? null` / `.and_then(|found| found.first().copied())`.
- **Equality** is `===` / `==`, or the export a type wrapping names with `equal by` (TypeScript's `isSameGridPoint`); `list has item` is `includes` or `some((each) => equal)` in TypeScript and `contains(&item)` in Rust.
- **Lists.** `first of` and `last of` are `getRequiredItem(list, 0)` and an index in Rust. `without its last` is `slice(0, -1)` / `iter().take(len - 1).copied().collect()`, and `item followed by list` is `[item, ...list]` / `std::iter::once(item).chain(list).collect()`. Setting a field to itself `without its first` is `pop_front()` on a Rust deque, setting it to an item followed by itself is `push_front(item)`, and setting one to `those` of itself is `retain`. A name for the start of a deque that is only searched and then put back (`body` in `tick`) is its length: `self.snake.range(..body_length).any(|each| *each == next)`, then `self.snake.truncate(body_length)` and `push_front`. TypeScript does the same with any list of the state: `game.snake.some((each, index) => index < bodyLength && isSameGridPoint(each, next))`, then `getPrependedItems(next, game.snake, bodyLength)`, which is also what `item followed by list without its last` is. Such a list must have a last item: an empty one is refused there.
- **`give nothing when <name> is nothing`** is `let name = name?;` in Rust.

**Layout is the formatter's.** In TypeScript a guard goes on one line when it fits in 100 columns and otherwise opens a block, and a side of a sum or product gets the parentheses Prettier would add. Parentheses in a hyway file say how it is read, and are written out only where the language would read it otherwise without them. Everything else the writer writes on one line and leaves to Prettier and rustfmt, as the build will: the scenarios compare code with its layout taken out (no white space, no comma before a closing bracket).

**What had to change in snake** so that one source could write both languages:

- The input is `turn` in both (it was `dir`, an abbreviation the naming rules forbid), and one description writes both doc comments.
- `tick`, `start`, `togglePause`, `takeQueuedDirection` and `getNextHead` in TypeScript, and `tick` and `toggle_pause` in Rust, were rewritten to the step-by-step pattern above. TypeScript's `tick` no longer names in-between states (`turned`, `moved`, `fed`), and Rust has `take_queued_direction` and `next_head` as methods of their own, as TypeScript had.
- `tick` takes `random` with no default in TypeScript, since a hyway input has none; the engine is given one (`Math.random`, by each renderer's entry file).
- Rust's `eat` reads the head from the snake instead of taking it as an input, as TypeScript's does.
- `tick` names the body as a list (`let _body_ be snake when eating, otherwise snake without its last`), and both languages write only its length (see "Lists" above and `optimization.md`).
- `new game` takes the options first and the random last in both languages (`newGame(options, random)`, `GameState::new(options, random)`), as the code rules ask; both took the random first.
- TypeScript's `Options` has every field, as Rust's struct has, and the defaults are the exported `DEFAULT_OPTIONS` (Rust's `Options::default()`): a caller spreads them under the options it changes. `newGame` no longer fills in defaults or takes a default random.
- TypeScript's state no longer copies `width`, `height` and `wrap` out of the options; everything reads `state.options`, as Rust does.
- `eat` and `die` collect their events step by step in both languages, and the random input is `random` everywhere (it was `rng` in places).
- For the test files: each language has one step file (`game-steps.ts`, `steps/game.rs`) in place of `board`, `game` and `tick`, since every step is in `game.hyway`. A step that ticks uses the random the scenario's `a new game with seed` step made, where each used a fresh one with a fixed seed; no scenario depends on where a seed puts things. A new game's events are kept, so `the events should be` can follow it. `the food should not be on the snake` is two `expect` lines, and the two event steps say `expect events is expected` and `expect events has expected` in place of `each ... as kind of event` and `any ... where`, which nothing reads yet. Values are compared as the scenario writes them in both languages (TypeScript compared some directly), every option can be set from the table (three could not), and the failure messages of the old hand-written assertions are gone.
- For the whole files: both follow the order above (the options first, then the choices, the events and the state, then the topics as the layout lists them). TypeScript's `Point` is the library's `GridPoint` under that name where it was an interface of its own, and its description says "the resulting state" and `tick interval ms` as Rust's does. Rust no longer hands on `SeededRng`, which only its adapter and its steps use: they take it from `hyway_core`. `Options` and `GameState` derive `Eq` and `Event` derives `Copy`, as the rule above works out, and the events have their description as a doc comment in both.
- Rust's `tick_interval_ms` and `place_food` turn their numbers with `from` and `try_from` in place of `as` casts under a Clippy exception.
- `emptyCells` / `empty_cells` is gone: `place food` was its only reader, and picks a free cell with `random unoccupied index` in place of listing them all. A seed gives the same game.
- For the adapters: `createTypeScriptEngine` takes the options and the random, where it took some options, filled in the board size itself and drew from `Math.random`; each renderer's `typescript.ts` now hands them over. The bindings no longer give `death_reason`, which no renderer read. The input of `set_direction` is `turn`, as the item's is. The engine over Rust reads one flat array in place of a method per value, and takes the game's own `Direction` and `GameStatus` types from the game where it took copies from `engine.ts`. Doc comments are the items' descriptions and the fields' `about`. `ui/engine.ts` holds `Snapshot` and `Engine` alone, in the game's own types: its copies of `Point`, `Status` and `Direction` are gone (the renderers take `Point` from the game), and `BoardRenderer`, which is the renderers' and not the engine's, is in a hand-written `ui/renderer.ts`. Rust's `steps/mod.rs` is gone, since the runner names the step file.

## Open points from the snake pilot

Writing snake by hand showed what version 1 did not settle. Each was answered on 2026-12-24, after snake was written out whole: **decided** points are how the format works from here, and **parked** ones wait until a game needs them. A new gap gets the next number.

1. **Numeric width in Rust.** Decided: as written out. Snake's Rust fields are `i32`, `u32` and `usize` while the library's `ramped_number` takes `i64`. The pilot records each width as a per-field language override and leaves the conversions (`i64::from`, `u32::try_from(...).expect(...)`) to the emitter (see Number types in Rust): the writer turns a number wherever the type it is kept in differs from the type it is put into, with `from` or `try_from(...).expect("the number fits in a u32")`, and two new lines say the types the fields do not (`taking _width_ as i32` in a wrapping, `In rust, written as u32` under `Providing`). `tick interval ms` and `place food` are written this way, so snake has no native block left. What it leaves as it is: every `expect` has the same message, where hand-written code would say why the number fits (`the ramp stays between two u32 intervals`); a `try_from` is written even where the author knows it cannot fail; and an `f64` is not turned into a whole number.
2. **Borrowing and copying.** Decided: as written out. `random_item` returns `Option<&T>` in Rust and snake calls `.copied()`. The wrapping states that with `providing`. The rule: an export whose `providing` is `Option<&...>` is given `.copied()` wherever it is called. A caller that only looks at the item would not need the copy; none exists yet.
3. **Collections.** Decided: a hyway file says lists as values, and Rust changes a field in place where that comes to the same (see "Done" in `optimization.md`). Rust's snake and input queue are `VecDeque`; `list of` maps to `Vec`. The pilot overrides the type per field, and only a field kept in a `VecDeque` is changed at its start in place.
4. **Private helpers differ between the languages.** Decided: the languages get the same ones. Rust now has `take_queued_direction` and `next_head` as TypeScript had, and its `eat` reads the head as TypeScript's does. One source can only write one shape, so each topic's helpers must be brought to the same set first (see the plan, "What exactly the same code means").
5. **Constructors.** Decided: a kind of its own, `## new game (+)` (see A creation). It was a transition known by taking a field of the state as an input, which made an innocent input name change what an item was. The layout gives Rust's name (`new game: new`).
6. **Queries on the state.** Decided: as written out. `tick interval ms` is a function of the state in TypeScript and a method in Rust. The pilot writes it as a function that reads state fields by name, and that is how it is written out.
7. **Step files.** Decided: every step is in `game.hyway`, so each language has one step file named after it (`game-steps.ts`, `steps/game.rs`). A topic's own `## Steps` would give that topic a step file; nothing reads one yet.
8. **Steps that only one test needs.** Parked. For snake, `the food should not be on the snake` and the event steps are written from `expect` lines like any other. What an `expect` cannot say yet still needs `native`, which no writer writes around: a game with a `native` step cannot have its step file written.
9. **Scenarios shared by two exports.** Parked. `features/library/game-primitives.feature` checks `wrapped point` and `ramped number` in one scenario. Each wrapping holds its own half under a new scenario name, so the written-out feature will differ from today's until the feature is split the same way.
10. **The order of a whole file.** Decided: the layout's `topics` line gives it, and file names where it does not. The derives Rust needs are worked out from the fields, a wrapped type's as well. What it leaves as it is: a description names items in hyway's words (`tick interval ms`) in both languages, where hand-written code would use each language's spelling.
11. **What the steps take for granted.** Parked. A scenario writes nothing as `"none"`, parts choice words with a comma and patterned values with a space, and writes an event as its kind; none of that can be said otherwise in a file. Where a game's tests find its code (`../src/index.ts`, the crate `game_<title>`) is a convention, not a layout key. A value that must be there (`expect food is not nothing`) is copied out in Rust, which only a type that is `Copy` allows, and a kept number is stored in Rust as its hyway type's default (`usize` for a count), whatever type its value came in. A written-out assertion carries no message of its own.
12. **What the engine takes for granted.** Decided for events: `reports: events` hands them to the renderer (see Engine). Parked for the rest. Where an engine finds the game and the types the engines share, where a game's features are (`features/games/<title>`), the name of the bound class (`<Title>Game`), the `wasm` feature and the seed's type (`u32`) are conventions. A text cannot be shown, and a transition can take one choice from the host beside its numbers and shapes of numbers, and no list. The engine over Rust takes a word as the choice's type unchecked (`as Direction`).
