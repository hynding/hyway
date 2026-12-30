use super::writing::{rust, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// A game's Rust bindings for WebAssembly, from the game file's `## Engine`: a class that holds a
/// game, its options and its random, made from a seed and the options the engine names, with a
/// method for each value the engine shows and each thing it does. Values cross as numbers, words and
/// flat arrays of numbers. The code is not laid out: rustfmt does that.
///
/// # Errors
/// A `HywayError` for whatever `hyway_engine_code` gives one for.
pub fn hyway_bindings_code(sources: &HywaySources) -> Result<String, HywayError> {
    rust::engine::bindings_code(&Game::new(sources, HywayLanguage::Rust)?)
}
