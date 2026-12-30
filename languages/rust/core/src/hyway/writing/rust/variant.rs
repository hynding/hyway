use super::LANGUAGE;
use crate::hyway::HywayField;
use crate::patterns::naming_conventions::pascal_case;

/// The variant a word of a choice, or an event, is written as: its own name for the language, or its
/// phrase.
pub fn variant(word: &HywayField) -> String {
    let own = word.keys.get(LANGUAGE).cloned();
    own.unwrap_or_else(|| pascal_case(&word.name))
}
