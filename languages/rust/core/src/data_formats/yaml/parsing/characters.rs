//! Character classes from the YAML 1.2 grammar, shared by the scalar readers.

pub(super) fn is_line_break(ch: char) -> bool {
    ch == '\n' || ch == '\r'
}

pub(super) fn is_white_space(ch: char) -> bool {
    ch == ' ' || ch == '\t'
}

pub(super) fn is_white_space_or_line_break(ch: char) -> bool {
    is_white_space(ch) || is_line_break(ch)
}

pub(super) fn is_flow_indicator(ch: char) -> bool {
    matches!(ch, ',' | '[' | ']' | '{' | '}')
}

/// Whether `text` holds a character YAML does not allow outside quoted scalars.
pub(super) fn has_non_printable(text: &[char]) -> bool {
    text.iter().any(|&ch| {
        matches!(ch, '\u{0}'..='\u{8}' | '\u{B}' | '\u{C}' | '\u{E}'..='\u{1F}' | '\u{7F}'..='\u{84}' | '\u{86}'..='\u{9F}' | '\u{FFFE}' | '\u{FFFF}')
    })
}

/// Whether every character of `text` is allowed in a quoted (JSON-compatible) scalar.
pub(super) fn is_json_text(text: &[char]) -> bool {
    text.iter().all(|&ch| ch == '\t' || ch >= ' ')
}
