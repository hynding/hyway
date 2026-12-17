//! The YAML 1.2 grammar for unquoted scalars in block context (productions ns-plain-one-line and
//! ns-plain-multi-line, flow-out), as js-yaml's presenter checks it.

use super::characters::{is_nb_char, is_ns_char, is_white_space};

const INDICATORS: &str = "-?:,[]{}#&*!|>'\"%@`";
const INDICATORS_BEFORE_CONTENT: &str = "?:-";
const DOCUMENT_MARKERS: [&str; 2] = ["---", "..."];

/// Whether `text` may be written unquoted as a mapping key (one line only).
pub(super) fn can_be_plain_key(text: &str) -> bool {
    let line: Vec<char> = text.chars().collect();
    !line.is_empty() && is_plain_line(&line, LineKind::First)
}

/// Whether `text` may be written unquoted as a value.
pub(super) fn can_be_plain_value(text: &str) -> bool {
    let lines: Vec<Vec<char>> = text
        .split('\n')
        .map(|line| line.chars().collect())
        .collect();
    let (first, rest) = lines.split_first().expect("split gives at least one line");
    if first.is_empty() || rest.last().is_some_and(Vec::is_empty) {
        return false;
    }
    is_plain_line(first, LineKind::First)
        && rest
            .iter()
            .all(|line| line.is_empty() || is_plain_line(line, LineKind::Next))
}

/// Whether `text` is a document marker (`---` or `...`) at its start.
pub(super) fn starts_with_document_marker(text: &str) -> bool {
    DOCUMENT_MARKERS.iter().any(|marker| {
        text.strip_prefix(marker).is_some_and(|rest| {
            rest.chars()
                .next()
                .is_none_or(|ch| matches!(ch, ' ' | '\t' | '\n' | '\r'))
        })
    })
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum LineKind {
    /// The first line, whose first character may not be an indicator.
    First,
    /// A continuation line, which starts like any plain character.
    Next,
}

// One non-empty line: `#` only right after content, `:` only before content, no white space at
// either end.
fn is_plain_line(line: &[char], kind: LineKind) -> bool {
    let next_is_content = |index: usize| line.get(index + 1).is_some_and(|&ch| is_ns_char(ch));
    if !is_ns_char(line[0]) || !is_plain_start(line, kind) {
        return false;
    }
    line.iter()
        .enumerate()
        .skip(1)
        .all(|(index, &ch)| match ch {
            ' ' | '\t' => line[index + 1..]
                .iter()
                .any(|&after| !is_white_space(after)),
            '#' => !is_white_space(line[index - 1]),
            ':' => next_is_content(index),
            _ => is_nb_char(ch),
        })
}

// Whether the line's first character may start it; `line` is not empty.
fn is_plain_start(line: &[char], kind: LineKind) -> bool {
    let ch = line[0];
    let is_before_content = line.get(1).is_some_and(|&next| is_ns_char(next));
    if kind == LineKind::Next {
        return ch != '#' && (ch != ':' || is_before_content);
    }
    !INDICATORS.contains(ch) || (INDICATORS_BEFORE_CONTENT.contains(ch) && is_before_content)
}
