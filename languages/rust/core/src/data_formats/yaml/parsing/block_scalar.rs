use super::characters::{has_non_printable, is_line_break, is_white_space};
use super::cursor::{Cursor, END};
use super::ParseResult;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Chomping {
    Clip,
    Strip,
    Keep,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Folding {
    Literal,
    Folded,
}

struct BlockHeader {
    folding: Folding,
    chomping: Chomping,
    /// Indentation of the content when the header gives it, otherwise `None` to detect it.
    text_indent: Option<i64>,
}

/// Reads a `|` literal or `>` folded block scalar and returns its text, or `None` when none starts here.
pub(super) fn read_block_scalar(cursor: &mut Cursor, node_indent: i64) -> ParseResult<Option<String>> {
    let folding = match cursor.peek() {
        '|' => Folding::Literal,
        '>' => Folding::Folded,
        _ => return Ok(None),
    };
    let header = read_header(cursor, node_indent, folding)?;
    read_content(cursor, node_indent, &header).map(Some)
}

fn read_header(cursor: &mut Cursor, node_indent: i64, folding: Folding) -> ParseResult<BlockHeader> {
    let mut header = BlockHeader { folding, chomping: Chomping::Clip, text_indent: None };
    let mut ch = cursor.advance();
    while ch != END {
        if ch == '+' || ch == '-' {
            if header.chomping != Chomping::Clip {
                return Err(cursor.fail("repeat of a chomping mode identifier"));
            }
            header.chomping = if ch == '+' { Chomping::Keep } else { Chomping::Strip };
        } else if let Some(digit) = ch.to_digit(10) {
            if digit == 0 {
                return Err(cursor.fail("bad explicit indentation width of a block scalar; it cannot be less than one"));
            }
            if header.text_indent.is_some() {
                return Err(cursor.fail("repeat of an indentation width identifier"));
            }
            header.text_indent = Some(node_indent + i64::from(digit) - 1);
        } else {
            break;
        }
        ch = cursor.advance();
    }
    skip_header_comment(cursor);
    Ok(header)
}

fn skip_header_comment(cursor: &mut Cursor) {
    let mut ch = cursor.peek();
    if !is_white_space(ch) {
        return;
    }
    while is_white_space(ch) {
        ch = cursor.advance();
    }
    if ch != '#' {
        return;
    }
    while ch != END && !is_line_break(ch) {
        ch = cursor.advance();
    }
}

fn read_content(cursor: &mut Cursor, node_indent: i64, header: &BlockHeader) -> ParseResult<String> {
    let mut text_indent = header.text_indent.unwrap_or(node_indent);
    let mut has_indent = header.text_indent.is_some();
    let mut result = String::new();
    let mut has_content = false;
    let mut empty_lines = 0;
    let mut at_more_indented = false;
    let mut ch = cursor.peek();
    while ch != END {
        cursor.read_line_break()?;
        ch = read_line_indent(cursor, if has_indent { text_indent } else { i64::MAX });
        if !has_indent && cursor.line_indent > text_indent {
            text_indent = cursor.line_indent;
        }
        if ch == END {
            break;
        }
        if is_line_break(ch) {
            empty_lines += 1;
            continue;
        }
        // A block scalar at the root may have no indentation; a document marker still ends it.
        if cursor.line_indent < text_indent || cursor.is_at_line_start_separator() {
            result.push_str(&trailing_lines(header.chomping, has_content, empty_lines));
            return Ok(result);
        }
        result.push_str(&line_joint(header.folding, ch, &Joint { has_content, empty_lines, at_more_indented }));
        if header.folding == Folding::Folded {
            at_more_indented = is_white_space(ch);
        }
        has_content = true;
        has_indent = true;
        empty_lines = 0;
        result.push_str(&read_line(cursor)?);
        ch = cursor.peek();
    }
    result.push_str(&trailing_lines(header.chomping, has_content, empty_lines));
    Ok(result)
}

// Consumes up to `limit` spaces of indentation and returns the character after them.
fn read_line_indent(cursor: &mut Cursor, limit: i64) -> char {
    cursor.line_indent = 0;
    let mut ch = cursor.peek();
    while cursor.line_indent < limit && ch == ' ' {
        cursor.line_indent += 1;
        ch = cursor.advance();
    }
    ch
}

struct Joint {
    has_content: bool,
    empty_lines: usize,
    at_more_indented: bool,
}

// What goes between the previous content line and this one: folded lines join with a space.
fn line_joint(folding: Folding, ch: char, joint: &Joint) -> String {
    let breaks = if joint.has_content { 1 + joint.empty_lines } else { joint.empty_lines };
    if folding == Folding::Literal || is_white_space(ch) {
        return "\n".repeat(breaks);
    }
    if joint.at_more_indented {
        return "\n".repeat(joint.empty_lines + 1);
    }
    if joint.empty_lines == 0 {
        return if joint.has_content { " ".to_string() } else { String::new() };
    }
    "\n".repeat(joint.empty_lines)
}

fn trailing_lines(chomping: Chomping, has_content: bool, empty_lines: usize) -> String {
    match chomping {
        Chomping::Keep => "\n".repeat(if has_content { 1 + empty_lines } else { empty_lines }),
        Chomping::Clip if has_content => "\n".to_string(),
        _ => String::new(),
    }
}

fn read_line(cursor: &mut Cursor) -> ParseResult<String> {
    let start = cursor.position;
    let mut ch = cursor.peek();
    while ch != END && !is_line_break(ch) {
        ch = cursor.advance();
    }
    let text = cursor.text(start, cursor.position);
    if has_non_printable(text) {
        return Err(cursor.fail_at(start, "the stream contains non-printable characters"));
    }
    Ok(text.iter().collect())
}
