use super::writing::{typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// The engine a renderer drives, over a game as `language` writes it, from the game file's
/// `## Engine`: a snapshot of what it shows and a method for each thing it does. Either one is
/// TypeScript: over the TypeScript game it calls the game's own functions and keeps the latest
/// state; over the Rust game it calls the class the WebAssembly bindings give
/// (`hyway_bindings_code`) and turns its flat values back into the game's own. The code is not laid
/// out: Prettier does that.
///
/// # Errors
/// A `HywayError` when the game has no engine, for a value a flat API cannot carry yet and for an
/// input an engine has no way to give.
pub fn hyway_engine_code(
    sources: &HywaySources,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, HywayLanguage::TypeScript)?;
    match language {
        HywayLanguage::TypeScript => typescript::engine::engine_code(&game),
        HywayLanguage::Rust => {
            let bound = Game::new(sources, HywayLanguage::Rust)?;
            typescript::engine::rust_engine_code(&game, &bound)
        }
    }
}
