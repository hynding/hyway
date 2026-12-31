use super::masked;

const GROUP_START: char = '(';

/// What `text` holds in its parentheses when they are around all of it; `None` when they are not.
pub fn grouped(text: &str) -> Option<&str> {
    let hidden = masked(text);
    let mark = hidden.chars().next()?;
    // A group is hidden, so only a parenthesis with no other to it is still there to be read.
    if !text.starts_with(GROUP_START) || mark == GROUP_START || hidden.chars().any(|c| c != mark) {
        return None;
    }
    let inner = text.strip_suffix(')')?;
    // Without its last character, a text that is one group has nothing left to hide at its start.
    masked(inner)
        .starts_with(GROUP_START)
        .then(|| &inner[GROUP_START.len_utf8()..])
}
