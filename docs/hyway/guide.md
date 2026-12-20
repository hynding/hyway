# The hyway language

hyway is a way to write a rule once, as a document, and have it written out as code, scenarios and step definitions in every language the libraries support. A `.hyway` file is Markdown that mixes three things you already use here:

| Syntax | Job |
| --- | --- |
| Markdown | Structure and explanation: headings name things by their canonical phrase, prose describes them |
| YAML | Shape: inputs, outputs, fields, choices, options |
| Gherkin | Behavior: the scenarios every language must pass |

A fourth, small piece states the logic in plain sentences: the `hyway` block.

**Status.** This is phase 0: the format is written down and tried by hand on snake. No toolchain reads these files yet, so nothing is generated from them and the hand-written code is still the source. `grammar.md` is the reference; this guide is the tour.

## The two sorts of file

- A **wrapping** presents one export of the hand-written libraries under its canonical phrase, and says how each language reaches it. The libraries in `languages/typescript` and `languages/rust` stay hand-written; hyway never writes into them.
- A **definition** is new work written in hyway on top of wrappings: a game's rules, state and scenarios. It is written out per language as calls into that language's own library.

## A wrapping

`languages/hyway/core/math/ramp/ramped-number.hyway` wraps `getRampedNumber` and `ramped_number`:

````markdown
---
hyway: 1
kind: function
---

# ramped number

Starts at `start`, moves by `step` per count, and never passes `limit`.
Works for both rising and falling ramps.

## Given

```yaml
start: integer
limit: integer
step: integer
count: integer
```

## Gives

```yaml
integer
```

## Wraps

```yaml
typescript:
  from: hyway/core
  export: getRampedNumber
rust:
  from: hyway_core::math::ramp
  export: ramped_number
```

## Sentences

```yaml
- then: ramping {start} to {limit} by {step} over {count} steps should give {result}
  expect: ramped number of start, limit, step, count is result
```

## Scenarios

```gherkin
Scenario: a ramp stops at its limit
    Then ramping 140 to 60 by -4 over 100 steps should give 60
```
````

Reading it top to bottom:

- The **title** is the canonical phrase. Everything else in hyway calls this export `ramped number`, whatever a language names it.
- **Given** and **Gives** are its shape in hyway's own types.
- **Wraps** is where each language keeps it. An idiom is stated here once, with a reason, instead of in every file that uses the export:

  ```yaml
  rust:
    from: hyway_core::math::geometry
    export: Direction
    call: "{direction}.opposite()"
    why: Rust reads better with a method on the enum
  ```

- **Sentences** binds each step sentence to one line of hyway, so step definitions need no hand-written code.
- **Scenarios** are plain Gherkin. They run against every wrapped language, which is the proof that the languages agree.

## A definition

A game is one `game.hyway` plus one file per topic. This is snake's speed rule, from `games/snake/hyway/eating.hyway`:

````markdown
## tick interval ms (function)

Milliseconds between ticks; speeds up as food is eaten.

### Gives

```yaml
count
```

### How

```hyway
Give ramped number of base interval ms of options, min interval ms of options, -speedup ms of options, food eaten
```
````

`ramped number` is looked up in its wrapping, so the same line becomes `getRampedNumber(...)` in TypeScript and `ramped_number(...)` in Rust, each with its own import.

Rules that change the game are **transitions**. They read like the rule you would say out loud:

```hyway
When status is not "playing"
  Stop
Do take queued direction
Let next be next head
When next is nothing
  Do die with "wall"
  Stop
```

- `Set` changes a field of the state, `Emit` adds an event, `Do` runs another transition, `Stop` ends this one.
- TypeScript writes a transition as a function returning a new state and its events; Rust writes it as a method that changes the state and returns the events. The hyway file says what changes, not how.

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

1. Find or choose the canonical phrase (`docs/naming.md`). It is the title and the file name.
2. For a library export, write a wrapping: Given, Gives, Wraps, then Sentences and Scenarios taken from the export's existing feature.
3. For a game rule, add an item to the topic it belongs to. Use only phrases that have a wrapping or are defined in the same game.
4. Put the topic's scenarios in its `## Scenarios` block and any new step sentence in `## Sentences` (in `game.hyway` when more than one topic uses it).
5. Keep to the limits the code rules already set: at most 3 inputs, no boolean flag inputs, no magic numbers, 40 lines to a `How`.

## What comes next

The build plan has ten phases. Phase 1 reads these files (Markdown and Gherkin readers, the document model). Phase 2 checks wrappings against the real exports and writes their scenarios and steps. Later phases run definitions in memory and then write them out, with the bar fixed in advance: the code already in `games/`, reproduced exactly. The open points that the snake pilot raised are listed at the end of `grammar.md`.
