use super::captures::Part;
use super::parsed_expression;
use crate::hyway::{HywayGuard, HywayGuardWord};

/// The words a guard starts with, a space on each side.
pub const GUARD_WORDS: Part = Part::OneOf(&[" when ", " unless "]);

/// Whether what `GUARD_WORDS` captured says that the condition has to hold.
pub fn guard_word(words: &str) -> HywayGuardWord {
    if words.trim() == "when" {
        HywayGuardWord::When
    } else {
        HywayGuardWord::Unless
    }
}

/// The guard of the condition after what `GUARD_WORDS` captured.
pub fn guard(words: &str, condition: &str) -> HywayGuard {
    HywayGuard {
        word: guard_word(words),
        condition: parsed_expression(condition),
    }
}
