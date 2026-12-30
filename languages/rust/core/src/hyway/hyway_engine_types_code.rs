use super::writing::{typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// What a game's renderers and its engines share, in TypeScript, from the game file's `## Engine`:
/// `Snapshot`, one value per line of `shows` in the game's own type, and `Engine`, a `snapshot`
/// method and one method per line of `does`. The engines `hyway_engine_code` writes implement it.
/// The code is not laid out: Prettier does that.
///
/// # Errors
/// A `HywayError` for whatever `hyway_engine_code` gives one for.
pub fn hyway_engine_types_code(sources: &HywaySources) -> Result<String, HywayError> {
    typescript::engine::engine_types_code(&Game::new(sources, HywayLanguage::TypeScript)?)
}
