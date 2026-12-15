use super::characters::{has_non_printable, is_flow_indicator, is_line_break, is_white_space, is_white_space_or_line_break};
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
pub(super) fn read_plain_scalar(cursor: &mut Cursor, node_indent: i64, context: PlainContext) -> ParseResult<Option<String>> {
    if !can_start_plain(cursor, context) {
        return Ok(None);
    }
    let mut result = String::new();
    let mut capture_start = cursor.position;
    let mut capture_end = cursor.position;
    let mut pending_line: Option<usize> = None;
    let mut ch = cursor.peek();
    while ch != END {
        if ends_plain(cursor, context) {
            break;
        }
        if is_line_break(ch) {
            let saved = cursor.save();
            cursor.skip_space(ANY_INDENT)?;
            if cursor.line_indent >= node_indent {
                pending_line.get_or_insert(saved.line);
                ch = cursor.peek();
                continue;
            }
            // Like js-yaml, the tab seen on the skipped lines is kept.
            let first_tab_in_line = cursor.first_tab_in_line;
            cursor.restore(saved);
            cursor.position = capture_end;
            cursor.first_tab_in_line = first_tab_in_line;
            break;
        }
        if let Some(line) = pending_line.take() {
            result.push_str(&capture(cursor, capture_start, capture_end)?);
            result.push_str(&folded_lines(cursor.line - line));
            capture_start = cursor.position;
            capture_end = cursor.position;
        }
        if !is_white_space(ch) {
            capture_end = cursor.position + 1;
        }
        ch = cursor.advance();
    }
    result.push_str(&capture(cursor, capture_start, capture_end)?);
    Ok(if result.is_empty() { None } else { Some(result) })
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
    if is_white_space_or_line_break(ch) || is_flow_indicator(ch) || PLAIN_FORBIDDEN_FIRST.contains(&ch) || ch == END {
        return false;
    }
    if ch != '?' && ch != '-' {
        return true;
    }
    let following = cursor.peek_ahead(1);
    !(is_white_space_or_line_break(following) || (context == PlainContext::Flow && is_flow_indicator(following)))
}

fn ends_plain(cursor: &Cursor, context: PlainContext) -> bool {
    let ch = cursor.peek();
    if ch == ':' {
        let following = cursor.peek_ahead(1);
        return is_white_space_or_line_break(following) || (context == PlainContext::Flow && is_flow_indicator(following));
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
