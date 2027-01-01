//! Dependency-free core utilities; the Rust counterpart of `languages/typescript/src/core`.

/// Checks of arguments, for the library itself.
mod assertions;
/// Conversion between YAML and JSON, matching js-yaml's `load` and `dump`, and reading Markdown.
pub mod data_formats;
/// Collections: lines, grids and runs of items.
pub mod data_structures;
/// The hyway language: reading hyway files and writing out what they say.
pub mod hyway;
/// What is likely behind what was seen.
pub mod inference;
/// Models that learn from samples: labels, numbers, groups and ways to act.
pub mod machine_learning;
/// Numbers, geometry and randomness.
pub mod math;
/// Networks of neurons, and nodes that move to where the samples are.
pub mod neural_networks;
/// Ways to make something as cheap as possible.
pub mod optimization;
/// How names are written, by convention.
pub mod patterns;
/// Ways to put a solution together.
pub mod problem_solving;
/// What follows, what can hold together, and what to do.
pub mod reasoning;
/// Ways to a goal through a graph, and the best move in a game.
pub mod search;
