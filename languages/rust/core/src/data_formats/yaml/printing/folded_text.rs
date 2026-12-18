//! Folding for `>` block scalars, as js-yaml's presenter does it: long lines break at single
//! spaces, and a line break between two ordinary lines is doubled so it survives folding.

use super::characters::utf16_length;
use super::scalar_style::is_fold_point;

/// The text of a folded block scalar whose lines are at most `width` UTF-16 units long where a
/// space allows a break.
pub(super) fn folded_text(text: &str, width: usize) -> String {
    let chars: Vec<char> = text.chars().collect();
    let first_break = chars
        .iter()
        .position(|&ch| ch == '\n')
        .unwrap_or(chars.len());
    let mut result = folded_line(&chars[..first_break], width);
    let mut previous_is_more_indented = chars.first() == Some(&'\n') || is_more_indented(&chars);
    let mut position = first_break;
    while position < chars.len() {
        let breaks_end = position
            + chars[position..]
                .iter()
                .take_while(|&&ch| ch == '\n')
                .count();
        let line_end = breaks_end
            + chars[breaks_end..]
                .iter()
                .take_while(|&&ch| ch != '\n')
                .count();
        let line = &chars[breaks_end..line_end];
        let more_indented = is_more_indented(line);
        result.extend(&chars[position..breaks_end]);
        if !previous_is_more_indented && !more_indented && !line.is_empty() {
            result.push('\n');
        }
        result.push_str(&folded_line(line, width));
        previous_is_more_indented = more_indented;
        position = line_end;
    }
    result
}

fn is_more_indented(line: &[char]) -> bool {
    matches!(line.first(), Some(' ' | '\t'))
}

// Breaks at the last space that keeps a piece within `width`, or at the first space after it.
fn folded_line(line: &[char], width: usize) -> String {
    if line.is_empty() || is_more_indented(line) {
        return line.iter().collect();
    }
    let offsets = utf16_offsets(line);
    let mut pieces: Vec<&[char]> = Vec::new();
    let mut start = 0;
    let mut current = 0;
    for next in (0..line.len()).filter(|&index| is_fold_point(line, index)) {
        if offsets[next] - offsets[start] > width {
            let end = if current > start { current } else { next };
            pieces.push(&line[start..end]);
            start = end + 1;
        }
        current = next;
    }
    if utf16_length(line) - offsets[start] > width && current > start {
        pieces.push(&line[start..current]);
        pieces.push(&line[current + 1..]);
    } else {
        pieces.push(&line[start..]);
    }
    pieces
        .iter()
        .map(|piece| piece.iter().collect::<String>())
        .collect::<Vec<_>>()
        .join("\n")
}

// The UTF-16 offset of each character, plus the total length at the end.
fn utf16_offsets(line: &[char]) -> Vec<usize> {
    let mut offsets = Vec::with_capacity(line.len() + 1);
    let mut offset = 0;
    for ch in line {
        offsets.push(offset);
        offset += ch.len_utf16();
    }
    offsets.push(offset);
    offsets
}
