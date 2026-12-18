//! How js-yaml's presenter picks a string's style: plain when that reads back as the same
//! string, block styles for multi-line or long text, quotes otherwise.

use super::can_be_plain::{can_be_plain_key, can_be_plain_value, starts_with_document_marker};
use super::characters::{has_leading_space, is_nb_char, utf16_length};
use super::implicit_scalar::is_implicit_scalar;
use super::scalar_layout::ScalarLayout;

const MIN_FOLD_WIDTH: usize = 40;
const MAX_INDENT_INDICATOR: i64 = 9;
/// Quoted like js-yaml does, because YAML 1.1 reads a plain `=` as its `!!value` type.
const VALUE_KEY: &str = "=";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum ScalarStyle {
    Plain,
    SingleQuoted,
    DoubleQuoted,
    Literal,
    Folded,
}

impl ScalarStyle {
    pub(super) fn is_block(self) -> bool {
        matches!(self, ScalarStyle::Literal | ScalarStyle::Folded)
    }
}

/// Spaces before the string's content lines.
pub(super) fn content_shift(layout: &ScalarLayout) -> usize {
    layout.indent * layout.level.max(1)
}

/// Spaces before the line that holds the parent collection, or -1 at the root.
pub(super) fn parent_shift(layout: &ScalarLayout) -> i64 {
    if layout.level == 0 {
        return -1;
    }
    shift(layout.indent * (layout.level - 1))
}

/// How much deeper the content lines sit than the parent's line: a block's indentation indicator.
pub(super) fn content_indent(layout: &ScalarLayout) -> i64 {
    shift(content_shift(layout)) - parent_shift(layout)
}

fn shift(spaces: usize) -> i64 {
    i64::try_from(spaces).expect("an indentation is shorter than i64::MAX")
}

/// Width a folded line may take: the line width less the indentation, but at least 40;
/// `None` when lines are never folded.
pub(super) fn fold_width(layout: &ScalarLayout) -> Option<usize> {
    let line_width = layout.line_width?;
    Some(
        line_width
            .min(MIN_FOLD_WIDTH)
            .max(line_width.saturating_sub(content_shift(layout))),
    )
}

/// The style a string is written in.
pub(super) fn scalar_style(layout: &ScalarLayout) -> ScalarStyle {
    let text = layout.text;
    if text.chars().any(is_invisible) || is_white_space_only(text) {
        return ScalarStyle::DoubleQuoted;
    }
    let style = if layout.is_key {
        ScalarStyle::Plain
    } else {
        long_or_multiline_style(layout)
    };
    if style.is_block() {
        return if layout.level == 0 && has_leading_space(text) {
            ScalarStyle::DoubleQuoted
        } else {
            style
        };
    }
    if style != ScalarStyle::Plain || can_be_plain(layout) {
        return style;
    }
    if can_be_single_quoted(layout) {
        ScalarStyle::SingleQuoted
    } else {
        ScalarStyle::DoubleQuoted
    }
}

fn is_invisible(ch: char) -> bool {
    matches!(
        ch,
        '\t' | '\u{7F}'..='\u{A0}' | '\u{2028}' | '\u{2029}' | '\u{FEFF}' | '\u{FFFE}' | '\u{FFFF}'
    )
}

// JavaScript's `/^\s+$/`.
fn is_white_space_only(text: &str) -> bool {
    !text.is_empty()
        && text
            .chars()
            .all(|ch| ch.is_whitespace() || ch == '\u{FEFF}')
}

fn long_or_multiline_style(layout: &ScalarLayout) -> ScalarStyle {
    let is_multiline = layout.text.contains('\n');
    if !can_be_block(layout) {
        return if is_multiline {
            ScalarStyle::DoubleQuoted
        } else {
            ScalarStyle::Plain
        };
    }
    if has_foldable_line(layout) {
        return ScalarStyle::Folded;
    }
    if is_multiline {
        ScalarStyle::Literal
    } else {
        ScalarStyle::Plain
    }
}

fn has_foldable_line(layout: &ScalarLayout) -> bool {
    let Some(width) = fold_width(layout) else {
        return false;
    };
    layout.text.split('\n').any(|line| {
        let chars: Vec<char> = line.chars().collect();
        utf16_length(&chars) > width && !line.starts_with(' ') && has_fold_point(&chars)
    })
}

/// Whether `line` has a space followed by something other than a space or tab.
pub(super) fn is_fold_point(line: &[char], index: usize) -> bool {
    line[index] == ' '
        && line
            .get(index + 1)
            .is_some_and(|&ch| ch != ' ' && ch != '\t')
}

fn has_fold_point(line: &[char]) -> bool {
    (0..line.len()).any(|index| is_fold_point(line, index))
}

fn can_be_plain(layout: &ScalarLayout) -> bool {
    let text = layout.text;
    let is_plain_text = if layout.is_key {
        can_be_plain_key(text)
    } else {
        can_be_plain_value(text)
    };
    if !text.is_empty() && !is_plain_text {
        return false;
    }
    if first_line_shift(layout) == 0 && starts_with_document_marker(text) {
        return false;
    }
    !is_implicit_scalar(text) && text != VALUE_KEY
}

fn first_line_shift(layout: &ScalarLayout) -> usize {
    if layout.is_key {
        return layout.indent * layout.level.saturating_sub(1);
    }
    layout.indent * layout.level
}

fn can_be_single_quoted(layout: &ScalarLayout) -> bool {
    let text = layout.text;
    let is_json_text = text
        .chars()
        .all(|ch| ch == '\t' || ch >= ' ' || (ch == '\n' && !layout.is_key));
    let has_space_around_break = ["\n ", "\n\t", " \n", "\t\n"]
        .iter()
        .any(|pair| text.contains(pair));
    is_json_text && !has_space_around_break
}

fn can_be_block(layout: &ScalarLayout) -> bool {
    if !layout.text.chars().all(|ch| ch == '\n' || is_nb_char(ch)) {
        return false;
    }
    !(content_indent(layout) > MAX_INDENT_INDICATOR && has_leading_space(layout.text))
}
