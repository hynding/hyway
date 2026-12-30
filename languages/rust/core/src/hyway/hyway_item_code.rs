use super::writing::{rust, typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// The code of the item called `phrase`, written in `language` with its doc comment. A line too
/// long for the language's formatter is left for the formatter to lay out.
///
/// # Errors
/// A `HywayError` for an item, a name or a wrapped export it cannot find, for a change the state's
/// types do not allow, and for what it cannot write yet.
pub fn hyway_item_code(
    sources: &HywaySources,
    phrase: &str,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, language)?;
    match language {
        HywayLanguage::TypeScript => typescript::item_code(&game, phrase),
        HywayLanguage::Rust => rust::item_code(&game, phrase),
    }
}
