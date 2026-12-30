use super::writing::{rust, typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// A game's world in `language`: the scenario state its step definitions share. It holds the
/// options, the game, the events the last transition provided and each name a step keeps with
/// `let`. The code is not laid out.
///
/// # Errors
/// A `HywayError` for a hyway file that cannot be read, and for a value a step keeps that the game
/// does not know.
pub fn hyway_world_code(
    sources: &HywaySources,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, language)?;
    match language {
        HywayLanguage::TypeScript => typescript::steps::world_code(&game),
        HywayLanguage::Rust => rust::steps::world_code(&game),
    }
}
