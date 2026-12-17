use super::characters::{
    has_non_printable, is_flow_indicator, is_line_break, is_white_space,
    is_white_space_or_line_break,
};
use super::cursor::{Cursor, ANY_INDENT, END};
use super::ParseResult;

const PLAIN_FORBIDDEN_FIRST: [char; 11] = ['#', '&', '*', '!', '|', '>', '\'', '"', '%', '@', '`'];

/// Where a plain scalar sits: inside a flow collection, flow indicators end it.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum PlainContext {
    Block,
    Flow,
}

/// Reads an unquoted scalar, folding its lines, and returns its text, or `None` when none starts here.
/// Continuation lines must be indented at least `node_indent`.
pub(super) fn read_plain_scalar(
    cursor: &mut Cursor,
    node_indent: i64,
    context: PlainContext,
) -> ParseResult<Option<String>> {
    if !can_start_plain(cursor, context) {
        return Ok(None);
    }
    let mut plain = PlainText {
        text: String::new(),
        capture_start: cursor.position,
        capture_end: cursor.position,
        pending_line: None,
    };
    let mut ch = cursor.peek();
    while ch != END && !ends_plain(cursor, context) {
        if !is_line_break(ch) {
            read_character(cursor, &mut plain, ch)?;
        } else if !read_line_fold(cursor, node_indent, &mut plain)? {
            break;
        }
        ch = cursor.peek();
    }
    plain
        .text
        .push_str(&capture(cursor, plain.capture_start, plain.capture_end)?);
    Ok(Some(plain.text).filter(|text| !text.is_empty()))
}

/// A plain scalar's text so far, the span not yet added to it, and the line a fold started on.
struct PlainText {
    text: String,
    capture_start: usize,
    capture_end: usize,
    /// The line of the first line break not yet folded into the text.
    pending_line: Option<usize>,
}

// Skips the line breaks at the cursor and reports whether the scalar goes on after them. When
// it does not, the cursor goes back to the end of the text; the tab seen on the skipped lines
// stays recorded, as in js-yaml.
fn read_line_fold(
    cursor: &mut Cursor,
    node_indent: i64,
    plain: &mut PlainText,
) -> ParseResult<bool> {
    let saved = cursor.save();
    cursor.skip_space(ANY_INDENT)?;
    if cursor.line_indent >= node_indent {
        plain.pending_line.get_or_insert(saved.line);
        return Ok(true);
    }
    let first_tab_in_line = cursor.first_tab_in_line;
    cursor.restore(saved);
    cursor.position = plain.capture_end;
    cursor.first_tab_in_line = first_tab_in_line;
    Ok(false)
}

fn read_character(cursor: &mut Cursor, plain: &mut PlainText, ch: char) -> ParseResult<()> {
    if let Some(line) = plain.pending_line.take() {
        let captured = capture(cursor, plain.capture_start, plain.capture_end)?;
        plain.text.push_str(&captured);
        plain.text.push_str(&folded_lines(cursor.line - line));
        plain.capture_start = cursor.position;
        plain.capture_end = cursor.position;
    }
    if !is_white_space(ch) {
        plain.capture_end = cursor.position + 1;
    }
    cursor.advance();
    Ok(())
}

/// The text that `count` line breaks between two lines of a scalar fold into.
pub(super) fn folded_lines(count: usize) -> String {
    if count == 1 {
        return " ".to_string();
    }
    "\n".repeat(count.saturating_sub(1))
}

fn can_start_plain(cursor: &Cursor, context: PlainContext) -> bool {
    let ch = cursor.peek();
    if is_white_space_or_line_break(ch)
        || is_flow_indicator(ch)
        || PLAIN_FORBIDDEN_FIRST.contains(&ch)
        || ch == END
    {
        return false;
    }
    if ch != '?' && ch != '-' {
        return true;
    }
    let following = cursor.peek_ahead(1);
    !(is_white_space_or_line_break(following)
        || (context == PlainContext::Flow && is_flow_indicator(following)))
}

fn ends_plain(cursor: &Cursor, context: PlainContext) -> bool {
    let ch = cursor.peek();
    if ch == ':' {
        let following = cursor.peek_ahead(1);
        return is_white_space_or_line_break(following)
            || (context == PlainContext::Flow && is_flow_indicator(following));
    }
    if ch == '#' {
        return is_white_space_or_line_break(cursor.previous());
    }
    cursor.is_at_line_start_separator() || (context == PlainContext::Flow && is_flow_indicator(ch))
}

fn capture(cursor: &Cursor, start: usize, end: usize) -> ParseResult<String> {
    let text = cursor.text(start, end);
    if has_non_printable(text) {
        return Err(cursor.fail_at(start, "the stream contains non-printable characters"));
    }
    Ok(text.iter().collect())
}
