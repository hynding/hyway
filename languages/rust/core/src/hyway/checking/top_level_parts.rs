const OPENING: &str = "([{<";
const CLOSING: &str = ")]}>";

/// How the `character` that follows `before` changes how many brackets are open.
fn depth_change(before: &str, character: char) -> i32 {
    if OPENING.contains(character) {
        return 1;
    }
    // A `>` may also be the end of an arrow.
    let is_arrow = character == '>' && before.ends_with(['=', '-']);
    if CLOSING.contains(character) && !is_arrow {
        -1
    } else {
        0
    }
}

/// `code` split at each `separator` that stands outside every bracket, with the space around the
/// parts taken off: `a: (b, c) => d, e` splits at `,` into two.
pub fn top_level_parts<'c>(code: &'c str, separator: &str) -> Vec<&'c str> {
    let mut parts = Vec::new();
    let mut depth = 0;
    let mut start = 0;
    for (place, character) in code.char_indices() {
        if depth == 0 && place >= start && code[place..].starts_with(separator) {
            parts.push(code[start..place].trim());
            start = place + separator.len();
        }
        depth += depth_change(&code[..place], character);
    }
    parts.push(code[start..].trim());
    parts
}
