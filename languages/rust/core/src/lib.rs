//! Dependency-free core utilities; the Rust counterpart of `languages/typescript/src/core`.

/// Conversion between YAML and JSON, matching js-yaml's `load` and `dump`, and reading Markdown.
pub mod data_formats;
/// Collections: lines, grids and runs of items.
pub mod data_structures;
/// The hyway language: reading hyway files and writing out what they say.
pub mod hyway;
/// Decision trees, random forests and isolation forests.
pub mod machine_learning;
/// Numbers, geometry and randomness.
pub mod math;
/// How names are written, by convention.
pub mod patterns;
