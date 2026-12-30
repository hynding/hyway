use super::writing::{rust, typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// A game's parsing module in `language`: the functions its step definitions name to read a value
/// from the text a scenario writes it as, and to write one that way. It may hold a reader of the
/// options table, a reader and a writer per choice, a writer of the events (by kind) and a reader
/// and a writer per type a step gives a pattern (`written "x,y"`). The code is not laid out.
///
/// # Errors
/// A `HywayError` for whatever `hyway_steps_code` gives one for, for an option that a table cannot
/// hold, and for a pattern whose fields are not parted by one text.
pub fn hyway_parsing_code(
    sources: &HywaySources,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, language)?;
    match language {
        HywayLanguage::TypeScript => typescript::steps::parsing_code(&game),
        HywayLanguage::Rust => rust::steps::parsing_code(&game),
    }
}
