use super::writing::{rust, typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// A game's step definitions in `language`: one per step of its game file's `## Steps`, in that
/// order, under what they import. A placeholder's type is the one its step's lines fix; a text the
/// step reads is read by the game's parsing module (`hyway_parsing_code`), and what the steps share
/// is in its world (`hyway_world_code`). The code is not laid out: its language's formatter does
/// that.
///
/// # Errors
/// A `HywayError` for a step line hyway cannot write yet, for a placeholder whose type no line
/// fixes, and for a value a scenario cannot write yet.
pub fn hyway_steps_code(
    sources: &HywaySources,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, language)?;
    match language {
        HywayLanguage::TypeScript => typescript::steps::steps_code(&game),
        HywayLanguage::Rust => rust::steps::steps_code(&game),
    }
}
