use super::characters::{is_json_text, is_line_break, is_white_space};
use super::cursor::{Cursor, END};
use super::plain_scalar::folded_lines;
use super::ParseResult;

/// Reads a `'single quoted'` scalar and returns its text, or `None` when none starts here.
pub(super) fn read_single_quoted_scalar(
    cursor: &mut Cursor,
    node_indent: i64,
) -> ParseResult<Option<String>> {
    if cursor.peek() != '\'' {
        return Ok(None);
    }
    let mut result = String::new();
    let mut ch = cursor.advance();
    let mut capture_start = cursor.position;
    let mut capture_end = cursor.position;
    while ch != END {
        if ch == '\'' {
            result.push_str(&capture_json(cursor, capture_start, cursor.position)?);
            ch = cursor.advance();
            if ch != '\'' {
                return Ok(Some(result));
            }
            capture_start = cursor.position;
            ch = cursor.advance();
            capture_end = cursor.position;
        } else if is_line_break(ch) {
            result.push_str(&capture_json(cursor, capture_start, capture_end)?);
            let breaks = cursor.skip_space(node_indent)?;
            result.push_str(&folded_lines(breaks));
            capture_start = cursor.position;
            capture_end = cursor.position;
            ch = cursor.peek();
        } else if cursor.is_at_line_start_separator() {
            return Err(cursor.fail("unexpected end of the document within a single quoted scalar"));
        } else {
            let passed = ch;
            ch = cursor.advance();
            if !is_white_space(passed) {
                capture_end = cursor.position;
            }
        }
    }
    Err(cursor.fail("unexpected end of the stream within a single quoted scalar"))
}

/// The text between `start` and `end`, which must hold only JSON-compatible characters.
pub(super) fn capture_json(cursor: &Cursor, start: usize, end: usize) -> ParseResult<String> {
    let text = cursor.text(start, end);
    if !is_json_text(text) {
        return Err(cursor.fail_at(start, "expected valid JSON character"));
    }
    Ok(text.iter().collect())
}
