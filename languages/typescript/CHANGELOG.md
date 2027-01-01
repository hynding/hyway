# Changelog

What changed in each version of the npm package `hyway`, newest first. The release tool writes a section per version from its commit messages (see [tools/release](https://github.com/hynding/hyway/blob/master/tools/release/README.md)).

- **Not every version is on npm.** Versions wait there for approval and usually only the newest is approved, so when you upgrade, read every section after the version you have. [npm lists](https://www.npmjs.com/package/hyway?activeTab=versions) the ones you can install.
- **Minor versions can break.** While hyway is held on 1.x, breaking changes come in minor versions, under "Breaking changes". Pin with `~` rather than `^` if you want to pick when to take them.

## 1.54.0 (2027-01-01)

### Added

- divided, memoized and greedy solutions, for problems made of smaller ones
- dense and recurrent neural networks trained by backpropagation, learning vector quantization, and growing self-organizing maps
- forward and backward chaining, satisfiability (DPLL), refutation by resolution, and parallel plans (Graphplan)
- hidden Markov models, Gaussian mixtures, the Kalman filter, belief propagation, Markov chain Monte Carlo and Bayes' theorem
- add clustering, association rules, principal components, non-negative factors and reinforcement learning
- add linear and logistic regression, support vector machines, nearest neighbours, naive Bayes, AdaBoost, gradient boosting and regression trees
- find paths, choose moves and optimize with shared search algorithms

## 1.53.0 (2026-12-31)

### Added

- read parentheses and calls inside calls in hyway files

## 1.52.0 (2026-12-31)

### Added

- pages with a steady clock read events, and draw pictures once for them

## 1.51.0 (2026-12-31)

### Added

- use a game's own constants on its hyway page
- steer hyway pages with the arrows held and by pointing at the board

### Changed

- tell boards where the player points through their view

## 1.50.0 (2026-12-31)

### Added

- compare hyway numbers with `is about`, and write what steps and Rust need of real numbers
- read a project's hyway files and maps from hyway/node

## 1.49.0 (2026-12-31)

### Added

- refuse scenario steps with no meaning in hyway builds

## 1.48.0 (2026-12-31)

### Added

- refuse unknown events and undrawn pictures in hyway builds

## 1.47.0 (2026-12-31)

### Added

- vectors that add, limit, bounce and turn up at random in both libraries

## 1.46.0 (2026-12-30)

The first version on npm since 1.2.0; it holds everything from 1.3.0 on.

### Upgrading from 1.2.0

These exports are gone from the entry points:

| Entry point | Gone | Use instead |
| --- | --- | --- |
| `hyway`, `hyway/core` | `getMergedLineArray` | `getMergedLine`, the same function |
| | `getRandomItemFromArray` | `getRandomItem`, the same function |
| | `getUnoccupiedIndicesArray` | `getUnoccupiedIndices`, the same function |
| | `getRandomIndexFromArray` | `getRandomIndex(items)`, or `getRandomIndexOf(items, value)` for an item equal to a value; both return `null` when there is none |
| | `getDirectionQueueArray` | `isDirectionQueueable`, then append the direction yourself |
| | `getExclusiveValueSetIndicesFromMatrix` | nothing; it was a stub |
| `hyway/web` | `Registry` | `registerTemplate`, `getRegisteredTemplate`, `setLocalName`, `getLocalName` |
| | `renderer`, `nodeRenderer` | `new NodeRenderer()` |
| | `Renderer` | nothing; it was an empty base class |
| | `NodeArray` (type) | `NodeTemplate` |
| | `componentConfig` (type) | `ComponentConfig` |
| | `SwipeDirection` (type) | `Direction` from `hyway/core` |
| `hyway/node` | `getDefaultGenerateIndexFilesOptions` | nothing; leave out the options you don't change |

Some that stayed take other arguments or return something else, and some deep paths moved: see "Breaking changes" under 1.5.0. The breaking changes after 1.5.0 are to exports that 1.2.0 did not have.

### Added

- a page that edits hyway files and shows what they write
- report a game's problems by line, outline hyway files and suggest phrases

## 1.45.0 (2026-12-30)

### Added

- hyway format lays out a game's pictures

## 1.44.0 (2026-12-30)

### Added

- write pages, looks and pictures from the Rust toolchain

## 1.43.1 (2026-12-30)

### Fixed

- make every module of the npm package load, and pack the license

## 1.43.0 (2026-12-30)

### Added

- write every game's pictures from a pictures file

### Fixed

- fail a Rust test run when a scenario fails or cannot be read

## 1.42.0 (2026-12-30)

### Added

- write every game's styles from a look in its page file

## 1.41.1 (2026-12-30)

### Faster

- the canvas board draws pictures from copies

## 1.41.0 (2026-12-30)

### Added

- hyway format lays out a page's blocks

## 1.40.0 (2026-12-30)

### Breaking changes

- write Match tile group's page from its hyway file: GamePage.applySettings is replaced by GamePage.settings, and the fields of a settings form are found by name.

## 1.39.0 (2026-12-30)

### Added

- Runner's page is written from hyway, with poses, scrolling and a steady clock
- boards show poses, scrolling and standing pictures, and pages keep a steady clock

## 1.38.1 (2026-12-30)

### Faster

- a snapshot crosses from Rust as one flat array and copies no list

## 1.38.0 (2026-12-30)

### Added

- sift lists while they are made and lend in place of cloning in written-out code
- hyway check reports library exports with neither a wrapping nor a reason

## 1.37.0 (2026-12-30)

### Added

- hyway format shortens what the whole game says is safe

## 1.36.0 (2026-12-30)

### Added

- hyway format lays out hyway files
- hyway wrappings for the rest of the library, and written-out code that can use them

## 1.35.0 (2026-12-30)

### Added

- pages with pressed pictures, messages, controls and settings, and Queue sort's and Shepherd's written from hyway
- boards with pictures of any size that can be pressed, and pages with plays, messages and settings

## 1.34.0 (2026-12-29)

### Added

- write 2048's and Ice slide's pages from hyway

## 1.33.0 (2026-12-29)

### Added

- Snake's page written from hyway, with Page and Board blocks
- boards that show pictures on cells, with elements or a canvas

## 1.32.0 (2026-12-28)

### Added

- speed up the games that moved to hyway last

## 1.31.0 (2026-12-28)

### Added

- write Match tile group from its hyway files
- write Runner from its hyway files
- write Queue sort from its hyway files
- write Shepherd from its hyway files
- write 2048 from its hyway files

### Fixed

- compare a list that must not be empty by value in Rust steps

## 1.30.0 (2026-12-28)

### Breaking changes

- read the language maps when building and checking hyway files: HywaySources takes the maps' texts, and getHywayWrappingProblems takes them as its second input.

## 1.29.0 (2026-12-27)

### Added

- check wrappings against the library exports they name

## 1.28.0 (2026-12-27)

### Added

- a hyway command that builds and checks games from their hyway files

## 1.27.0 (2026-12-26)

### Added

- copy a list once to put an item before the start of it in written-out TypeScript

## 1.26.0 (2026-12-26)

### Added

- show each game's hyway source and written-out code in tabs, and pause games on leaving

## 1.25.0 (2026-12-25)

### Added

- change lists in place and pick a free cell by counting in written-out code

## 1.24.0 (2026-12-25)

### Added

- write Ice slide's test steps from its hyway files

## 1.23.0 (2026-12-25)

### Added

- write Ice slide's logic, scenarios and engine from its hyway files

## 1.22.0 (2026-12-25)

### Added

- write a game's own shapes, constants, refusals and several creations from hyway

## 1.21.0 (2026-12-25)

### Added

- add visiting directions, random walk, matching points and retried result

## 1.20.0 (2026-12-25)

### Added

- read and, not, comparisons, those and length of in hyway files

## 1.19.0 (2026-12-25)

### Added

- hand a rule to a library function in a line under its call

## 1.18.0 (2026-12-25)

### Added

- shortest steps and open path in both libraries, used by Ice slide

## 1.17.0 (2026-12-25)

### Breaking changes

- settle hyway's open points: creations, reported events and topic order: a hyway item that starts a new state is marked `(+)`; a transition `(#)` that takes a state field as an input no longer starts one.

## 1.16.0 (2026-12-24)

### Added

- write snake's engine types and test runners from its hyway files

## 1.15.0 (2026-12-24)

### Added

- write snake's engine adapters from its hyway files

## 1.14.0 (2026-12-24)

### Added

- write snake's step definitions, parsing and world from its hyway files

### Fixed

- write an empty-list expectation in Rust as assert_eq on the slice

## 1.13.0 (2026-12-24)

### Added

- write snake's whole files from its hyway files

## 1.12.0 (2026-12-24)

### Added

- turn Rust's number types into one another from hyway

## 1.11.0 (2026-12-24)

### Breaking changes

- write the rest of snake's logic from its hyway files: HywayExpression has new kinds, HywayItem has native and HywayExport has provides. A call with several inputs now runs to the end of its expression.

## 1.10.0 (2026-12-24)

### Breaking changes

- write snake's movement from its hyway file: HywaySources takes `topics` (a list) in place of `topic`, HywaySentence and HywayExpression have new kinds, and a sentence the reader does not know is read as `unknown` instead of throwing.

### Fixed

- check a transition's types and order before any language is written

### Changed

- write snake's movement step by step in both languages

## 1.9.0 (2026-12-23)

### Added

- write snake's steering from its hyway file

## 1.8.0 (2026-12-23)

### Added

- add isSameGridPoint and use it in snake
- read and write Markdown documents as front matter and blocks

## 1.7.0 (2026-12-18)

### Added

- **core:** add decision trees, random forests and isolation forests

## 1.6.0 (2026-12-18)

### Added

- **core:** seedable getShuffledArray and Rust shuffled_array

## 1.5.0 (2026-12-18)

### Breaking changes

- clear the last lint baseline (prepared as 2.0, released as 1.5.0):
  - Unit enums LENGTH_UNIT/MASS_UNIT/TIME_UNIT/LENGTH_CONVERSION are replaced by
    LENGTH_UNITS, MASS_UNITS, TIME_UNITS (const objects), LengthUnit, MassUnit,
    TimeUnit and METERS_PER_LENGTH_UNIT, exported from hyway/core.
  - getAdjacentMathendArray(array, options) takes { side, equation, emptyValue,
    matchCount } instead of four positional parameters.
  - getRandomIndexFromArray is replaced by getRandomIndex and getRandomIndexOf,
    which take an injected random and return null for no index.
  - Removed deprecated aliases getMergedLineArray, getRandomItemFromArray,
    getUnoccupiedIndicesArray and getDirectionQueueArray.
  - Removed the stubs getExclusiveValueSetIndicesFromMatrix and YamlSerializer,
    the NamingConvention static class (use the naming-convention functions, now
    exported from hyway/core) and the empty Renderer base class.
  - DirectAcyclicGraph: topologicalSort now sorts (parents before children),
    addEdge throws RangeError for an unknown node, a duplicate edge or a cycle,
    topologicalSortUtil is private and print is removed.
  - Circle styles are ShapeStyles, not CanvasRenderingContext2D.
  - Canvas2dRenderer.drawRectangle(rect, color), drawCircle(circle),
    drawLine(from, to, stroke) and drawText(text, position, style).
  - Web components: componentConfig is ComponentConfig; Registry is replaced by
    registerTemplate, getRegisteredTemplate, setLocalName and getLocalName;
    iterate(onIteration) no longer takes a renderer; elements/box and
    elements/list are elements/registerBoxComponent and
    elements/registerListComponent.
  - elementFactory(reference) always makes a new element;
    existingElementFactory(selector) wraps the element in the page.
  - qs returns Element | null; abbreviations.ts is split into qs, qsa and ce.
  - SwipeDirection is replaced by Direction from hyway/core.
  - renderer(), nodeRenderer() and NodeArray are removed; NodeRenderer.render
    has no type parameter.
  - generateIndexFiles(path, language, options) returns nothing, drops unused
    options and skips folders with nothing to export.
  - Deep paths moved: one export per file (Direction, GridPoint, node types,
    StringTree, CoordinateObject and others have their own files).

### Added

- **core:** make the TypeScript YAML converter type-first
- **core:** add YAML and JSON conversion that matches js-yaml

### Fixed

- **core:** fit the Rust YAML converter to clippy pedantic and cover it with scenarios
- **core:** cap alias expansion and speed up large YAML and JSON objects
- toPascalCase and toCamelCase split camel humps, and toCamelCase no longer lowercases every word

### Changed

- **core:** fit the YAML converter to hyway 2.0 lint rules

## 1.4.0 (2026-12-17)

### Added

- **core:** add getRequiredItem and getRequiredItems
- **web:** add getRequiredElement and getCanvasContext

### Fixed

- **web:** rewrite Canvas and Canvas2dRenderer with cucumber scenarios
- **web:** rewrite the web components with cucumber scenarios

### Changed

- **web:** clear the last non-breaking lint items in nodeToArray and the site
- **web:** clear lint violations in the DOM helpers and renderers
- **node:** type generateIndexFiles against Node's types
- **core:** clear the core library's non-breaking lint violations
- **lint:** name magic numbers and allow numbers in templates
- apply ESLint autofixes (type imports, nullish checks, inferrable types)

## 1.3.0 (2026-12-15)

### Added

- **core:** add equal runs to find stretches of equal neighbours in a line
- add getAnimationFrame and getFixedSteps for sprite animation and fixed-step loops
- add Rect and isRectOverlapping to both libraries

## 1.2.0 and earlier

Not recorded here; see the [commits](https://github.com/hynding/hyway/commits/hyway@v1.2.0/languages/typescript).
