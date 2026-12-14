# Naming across languages

A shared function has one **canonical name**: a short English phrase naming what it returns or checks (`ramped number`, `point in grid`). Each language spells that phrase with its own rules, so a TypeScript name maps to its Rust name mechanically.

## Rules

| Kind | Canonical phrase | TypeScript | Rust |
| --- | --- | --- | --- |
| Function returning a value | `ramped number` | `getRampedNumber` (`get` + PascalCase) | `ramped_number` (snake_case, no `get_`) |
| Predicate | `point in grid` | `isPointInGrid` | `is_point_in_grid` |
| Function that changes its input | `queue direction` | `queueDirection` (verb first, no `get`) | `queue_direction` |
| Type, interface, struct, enum | `grid point` | `GridPoint` | `GridPoint` |
| Constant | `direction deltas` | `DIRECTION_DELTAS` | `DIRECTION_DELTAS` |
| Module / folder | `data structures` | `data-structures/` | `data_structures/` |
| File | one exported item | `getRampedNumber.ts` (same as the export) | `ramped_number.rs` (same as the item) |

- Same words, same order, in every language. Do not add a container suffix in one language only (`...Array`, `...FromArray`, `_vec`).
- Parameters: same names and order in every language (camelCase in TS, snake_case in Rust). Injected randomness is last: `random: () => number` in TS, `rng: &mut impl Rng` in Rust.
- Folder paths match: `languages/typescript/src/core/<area>/...` and `languages/rust/core/src/<area>/...`.
- Names say what, not how: no `helper`, `util`, `data`, `do`, `handle`, `manager`.
- Booleans read as yes/no questions: `isPlaying`, `has_won`.
- A language-specific idiom is fine when the other language has no equivalent (a Rust method `Direction::opposite()` for TS `getOppositeDirection`). List it in the table below.
- Cucumber step text uses the canonical phrase (`When I merge the game line`), so one scenario binds in every language.

## Current shared names

| Canonical | TypeScript (`hyway/core`) | Rust (`hyway-core`) | Status |
| --- | --- | --- | --- |
| ramped number | `getRampedNumber` | `ramped_number` | matches |
| random integer | `getRandomInteger` | `random_integer` | matches |
| random boolean | `getRandomBoolean` | `random_boolean` | matches |
| stepped point | `getSteppedPoint` | `stepped_point` | matches |
| wrapped point | `getWrappedPoint` | `wrapped_point` | matches |
| point in grid | `isPointInGrid` | `is_point_in_grid` | matches |
| grid point | `GridPoint` | `GridPoint` | matches |
| merged line entry | `MergedLineEntry` | `MergedLineEntry` | matches |
| direction | `Direction` (string union) | `Direction` (enum) | idiom |
| opposite direction | `getOppositeDirection` | `Direction::opposite` | idiom |
| merged line | `getMergedLineArray` | `merged_line` | rename TS to `getMergedLine` |
| random item | `getRandomItemFromArray` | `random_item` | rename TS to `getRandomItem` |
| unoccupied indices | `getUnoccupiedIndicesArray` | `unoccupied_indices` | rename TS to `getUnoccupiedIndices` |
| direction queue | `getDirectionQueueArray` | `queue_direction` | pick one name for both |
| seeded random | `getSeededRandom` (returns a function) | `SeededRng` (struct) | idiom |

Renaming an exported TypeScript name breaks users of the published `hyway` package: add the new name, keep the old one as a deprecated alias for one minor version, then remove it.
