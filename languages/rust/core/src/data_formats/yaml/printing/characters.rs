//! Character classes and UTF-16 lengths shared by the scalar writers.

/// A printable character other than a line break or the byte order mark (YAML's nb-char).
pub(super) fn is_nb_char(ch: char) -> bool {
    matches!(ch, '\t' | '\u{20}'..='\u{7E}' | '\u{85}' | '\u{A0}'..='\u{D7FF}' | '\u{E000}'..='\u{FFFD}' | '\u{10000}'..)
        && ch != '\u{FEFF}'
}

/// A printable character that is not white space (YAML's ns-char).
pub(super) fn is_ns_char(ch: char) -> bool {
    is_nb_char(ch) && !is_white_space(ch)
}

pub(super) fn is_white_space(ch: char) -> bool {
    ch == ' ' || ch == '\t'
}

/// The length of `text` in UTF-16 code units, as JavaScript counts it.
pub(super) fn utf16_length(text: &[char]) -> usize {
    text.iter().map(|ch| ch.len_utf16()).sum()
}

/// Whether `text` starts with any number of line breaks and then a space.
pub(super) fn has_leading_space(text: &str) -> bool {
    text.trim_start_matches('\n').starts_with(' ')
}
