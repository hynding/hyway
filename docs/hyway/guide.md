# The hyway language

hyway is a way to write a rule once, as a document, and have it written out as code, scenarios and step definitions in every language the libraries support. A `.hyway` file is Markdown that mixes three things you already use here:

| Syntax | Job |
| --- | --- |
| Markdown | Structure and explanation: headings name things by their canonical phrase, prose describes them |
| YAML | Shape: fields, choices, options, written as indented `key: value` lines |
| Gherkin | Behavior: the scenarios every language must pass, and the look of everything else |

The rest is hyway's own: short sentences laid out the way Gherkin lays out steps, with `Where`, `Providing` and `Then` in place of `Given`, `When` and `Then`, and nothing said twice.

**Status.** All eight games are written from their hyway files: `npm run hyway -- build` writes their logic, features, tests, test runners and engine adapters in TypeScript and Rust, and `npm run hyway -- build --check` fails when a committed file is not what the hyway files write (see "Building" in `grammar.md`). None of it is a native block. Their pages (what the player sees, what it looks like and what each key does) are written from their `page.hyway` too, and their SVG pictures from their `pictures.hyway`. Only a game's manifests are still written by hand. `npm run hyway -- check` fails when a wrapping is not as the library export it names (see "Wraps" there). The toolchain is in TypeScript and in Rust (`hyway_core::hyway`), each with a hyway command of its own that builds games, checks wrappings and formats hyway files; the two write the same files to the byte. `grammar.md` is the reference; this guide is the tour. To see both sides at once, open any game's page on the site: the hyway files and the TypeScript, Rust and scenarios they write are in tabs beside the game.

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
- Parentheses hold a part of a line together. A call with a comma of its own goes in them inside another call: `limited vector of (vector difference of target, player), grip`.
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
- `max gems` is a constant, `## max gems = 12`. One may hold a shape, `## middle = a vector with x -> arena radius, y -> arena radius`, made of numbers, words and constants above it. A shape only this game has is an item too, `## level (@)`.
- `each _cell_ in collected` with lines indented under it runs them once per item.
- `any _tile_ in tiles where value of tile >= target` and `every _row_ in rows where ...` answer yes or no about a list, and `those _tile_ in tiles where ...` is the part of it that fits.

A list of values that never changes is a table, which is how Runner says what comes in each wave:

```text
## wave pieces = list of *wave piece*

Every wave, piece by piece.

    | wave | kind   | offset |
    | 0    | hurdle | 0      |
    | 1    | beam   | 0      |
```

The kinds and their symbols:

| Symbol | Kind | Symbol | Kind |
| --- | --- | --- | --- |
| `%` | function | `@` | type |
| `?` | predicate | `\|` | choice |
| `#` | transition | `=` | constant |
| `$` | state | `*` | options |
| `!` | events | `+` | creation |
| `~` | private, before another symbol | | |

The word works too (`## tick (transition)`); `npm run hyway -- format` writes the symbol.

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

## A game's page

`page.hyway` says what a player sees and what each key and button does. This is most of snake's:

```text
## Page

    title: Snake
    shows:
        Score: score
    buttons:
        restart: restart
    keys:
        space: toggle pause
        arrows: set direction
    ticks: every interval ms while status is playing
    leaving: toggle pause when status is playing
    overlay:
        | status | picture    | text      |
        | paused | icon pause | Paused    |
        | lost   | icon skull | Game over |

## Board

    Then draw food at food when food is not nothing
    draw snake head at first of snake, turned to direction
    each _part_ in snake without its first
        draw snake body at part
```

A picture's name is its file in `ui/svg/` (`snake head` is `snake-head.svg`), and what is drawn later lies on top. The names are the ones the game's `## Engine` shows and does, so the same page runs over the TypeScript game and the Rust one, and it is written for both boards, HTML elements and a canvas (grammar, Page).

Pictures can move too. Ice slide's piece slides at 45 milliseconds a cell, and a gem fades as the piece reaches it:

```text
    moving: 45 ms a cell when moves > 0

## Board

    Then draw piece at piece, sliding
    each _gem_ in gems
        draw gem at gem, fading out
```

Nor do they have to fill cells. Queue sort draws its tubes between them, `at 0.55 across, 1.3 down, 1.25 wide`, and what such a picture does stands on lines under it: `pressed: select queue with place`, `named: Queue {place + 1}`, `shaking when rejected`. Buttons with words on them are `controls`, and options the player may choose are `settings`. Its `page.hyway` and Shepherd's show them all.

A game may also be steered freely rather than cell by cell. `arrows held: steer` under `keys` hands it the way the arrow keys point for as long as they are held, and `pointing: head to` the place on the board under the mouse or finger, both as a vector.

And the board may be a world that moves past. Runner's `## Pictures` says which frames of a picture make each pose, and its board stands figures on the ground in them, over land that scrolls more slowly the further away it is:

```text
player: 107 wide, 160 high, 26 frames
    running: 0, 1, 2, 3, every 6 ticks, over and over
    jumping: 4
```

```text
draw hills at 0 across, 560 down, 1800 wide, 300 high, scrolling by distance * 0.25
draw player at feet across, ground down, standing
    posed: player pose, for player pose ticks
```

Its clock is steady, `ticks: ticks per second each second`, where snake's waits `every interval ms`.

Such a game draws every frame, so what happens in one of them would be gone in the next. `once` keeps a picture on the board until its motion ends. When a spot is collected in Inner circle, a ring spreads from it and its points rise:

```text
let _found_ be first collect in events
when found is not nothing
    let _place_ be at of found
    draw spot ring at x of place across, y of place down, 9 * spot radius wide, once
        centred
        rippling
```

Last, a game may work out in one go what a player should see bit by bit. A swap in Match tile group clears tiles, drops others and may set off a chain, and its page plays those events one at a time. It keeps a state of its own, `## view ($)`, with the board as the player has seen it so far; `steps: see each event` takes each event into it; and the pictures say what they do in the meantime:

```text
draw tile {grid item of tiles seen, spot} at spot, 0.86 wide
    centred
    sliding to other when other is not nothing
    bursting when bursting has spot
```

What it all looks like is `## Look`, a line for each part of the page that has something of its own to say. This is all of snake's:

```text
page: white on #4a752c, at most 560 wide
header: on #578a34, 8 by 12 inside, 8 round at the top
title: 28 tall
numbers: 14 tall, capitals
values: 22 tall
buttons: on black at 0.25
overlay: on black at 0.45
```

The pictures are hyway too. `pictures.hyway` draws each a few words to a shape, and the build writes the SVG files. Snake's head, looking right:

```text
## snake head (&)

    100 wide, 100 high
    box at 4 across, 4 down, 92 wide, 92 high, 30 round, filled #4674e9
    each _side_ in 30, 70
        circle at 68 across, {side} down, 12 round, filled white
        circle at 72 across, {side} down, 6 round, filled #1b2a5c
```

2048 draws its eleven numbered tiles from one such picture and a table, and Runner's figures are strips of frames made of parts they share.

## Names are plain words

A name is the canonical phrase itself, spaces included: `tick interval ms`, `input queue`, `food eaten`. Each language spells it its own way: `tickIntervalMs`, `tick_interval_ms`. How a language names functions, types and constants, what it calls `count`, `list of` and `nothing`, and how it writes `smaller of` is in its map, `languages/hyway/maps/<language>.yaml` (grammar, Maps). Leading `a`, `an` and `the` are ignored, so a line can read as a sentence.

## Where files go

| What | Path |
| --- | --- |
| A wrapping | `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway`, mirroring the library's folders |
| A language's map | `languages/hyway/maps/<language>.yaml` |
| A game | `games/<game>/hyway/game.hyway` and `games/<game>/hyway/<topic>.hyway` |
| A game's page | `games/<game>/hyway/page.hyway` |
| A game's pictures | `games/<game>/hyway/pictures.hyway` |
| This guide and the grammar | `docs/hyway/` |

## Writing one

1. Find or choose the canonical phrase (`docs/naming.md`). It is the title and the file name. A file starts at its title, with no front matter.
2. For a library export, write a wrapping: `Where`, `Providing`, `Wraps`, then `Steps` and the scenarios taken from the export's existing feature. `npm run hyway -- check` says where it and the export part ways, and which exports have neither a wrapping nor a reason in `languages/hyway/unwrapped.yaml`.
3. For a game rule, add an item to the topic it belongs to. Use only phrases that have a wrapping or are defined in the same game.
4. Put the topic's scenarios at the end of its file and any new step sentence under `## Steps` in `game.hyway`.
5. Say what a renderer reads from the game and does to it under `## Engine` in `game.hyway`; the adapters between the game and its renderers are written from it (grammar, Engine).
6. Say what the player sees and does in `page.hyway`, when the board is pictures, on cells or between them, still, moving, posed or playing out one event after another (grammar, Page), and draw its pictures in `pictures.hyway` (grammar, Pictures).
7. Keep to the limits the code rules already set: at most 3 inputs, no boolean flag inputs, no magic numbers, 40 lines of logic.
8. Run `npm run hyway -- format` to lay the hyway files out one way (grammar, Formatting), then `npm run hyway -- build <game>` from the repository's root to write the game's files, and commit them with the hyway files. A build warns where a name hides a constant or a function of the same phrase (grammar, What a build warns about).

## What comes next

Reading these files and the language maps, formatting them, checking wrappings against the real exports and writing whole games, their pages and their pictures is done, for every game. The [editor](https://hynding.github.io/hyway/editor/) (`tools/editor`) edits a game's hyway files in the browser, shows what they write as you type, plays the game and runs its scenarios. The VS Code extension (`tools/vscode`) shows the same problems and offers the same phrases in VS Code. Still to come: the rest of the same toolchain in Rust. The points that the snake pilot raised, and what was decided about each, are at the end of `grammar.md`. How the written-out code gets faster, and when, is in `optimization.md`.
