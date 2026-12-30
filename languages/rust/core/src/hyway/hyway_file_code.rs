use super::writing::{rust, typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// A game's whole module in `language`: its description, what it imports from the wrapped exports
/// its code names, the types its game file defines (choices, options with their defaults, events
/// and state) and every creation, transition, function and predicate of its topics, in the order
/// its layout's `topics` gives, or the order given where it does not say. The code is not laid
/// out: its language's formatter does that.
///
/// # Errors
/// A `HywayError` for whatever `hyway_item_code` gives one for, for an option with no default and
/// for a topic the layout lists that is not among the sources.
pub fn hyway_file_code(
    sources: &HywaySources,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, language)?;
    match language {
        HywayLanguage::TypeScript => typescript::file_code(&game),
        HywayLanguage::Rust => rust::file_code(&game),
    }
}
