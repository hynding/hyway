//! Dependency-free core utilities; the Rust counterpart of `languages/typescript/src/core`.

/// Conversion between YAML and JSON, matching js-yaml's `load` and `dump`.
pub mod data_formats;
/// Collections: lines, grids and runs of items.
pub mod data_structures;
/// Numbers, geometry and randomness.
pub mod math;
