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
pub(super) fn read_block_scalar(
    cursor: &mut Cursor,
    node_indent: i64,
) -> ParseResult<Option<String>> {
    let folding = match cursor.peek() {
        '|' => Folding::Literal,
        '>' => Folding::Folded,
        _ => return Ok(None),
    };
    let header = read_header(cursor, node_indent, folding)?;
    read_content(cursor, node_indent, &header).map(Some)
}

fn read_header(
    cursor: &mut Cursor,
    node_indent: i64,
    folding: Folding,
) -> ParseResult<BlockHeader> {
    let mut header = BlockHeader {
        folding,
        chomping: Chomping::Clip,
        text_indent: None,
    };
    let mut ch = cursor.advance();
    while ch != END {
        if ch == '+' || ch == '-' {
            if header.chomping != Chomping::Clip {
                return Err(cursor.fail("repeat of a chomping mode identifier"));
            }
            header.chomping = if ch == '+' {
                Chomping::Keep
            } else {
                Chomping::Strip
            };
        } else if let Some(digit) = ch.to_digit(10) {
            if digit == 0 {
                return Err(cursor.fail(
                    "bad explicit indentation width of a block scalar; it cannot be less than one",
                ));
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

/// A block scalar's text so far, and what the next line needs to know to join it.
struct BlockText {
    text: String,
    text_indent: i64,
    has_content: bool,
    empty_lines: usize,
    is_after_more_indented: bool,
}

impl BlockText {
    // The header's indentation, or once a line has content, the one that line set.
    fn is_indent_known(&self, header: &BlockHeader) -> bool {
        header.text_indent.is_some() || self.has_content
    }

    // Line breaks before the next content line: the ones after the last content line, if any.
    fn breaks(&self) -> usize {
        if self.has_content {
            1 + self.empty_lines
        } else {
            self.empty_lines
        }
    }
}

fn read_content(
    cursor: &mut Cursor,
    node_indent: i64,
    header: &BlockHeader,
) -> ParseResult<String> {
    let mut block = BlockText {
        text: String::new(),
        text_indent: header.text_indent.unwrap_or(node_indent),
        has_content: false,
        empty_lines: 0,
        is_after_more_indented: false,
    };
    let mut ch = cursor.peek();
    while ch != END {
        cursor.read_line_break()?;
        ch = read_indent(cursor, header, &mut block);
        if ch == END {
            break;
        }
        if is_line_break(ch) {
            block.empty_lines += 1;
            continue;
        }
        // A block scalar at the root may have no indentation; a document marker still ends it.
        if cursor.line_indent < block.text_indent || cursor.is_at_line_start_separator() {
            break;
        }
        append_line(cursor, header, &mut block)?;
        ch = cursor.peek();
    }
    let trailing = trailing_lines(header.chomping, &block);
    Ok(block.text + &trailing)
}

// Reads the line's indentation; until the text's indentation is known, the deepest one sets it.
fn read_indent(cursor: &mut Cursor, header: &BlockHeader, block: &mut BlockText) -> char {
    let is_indent_known = block.is_indent_known(header);
    let ch = read_line_indent(
        cursor,
        if is_indent_known {
            block.text_indent
        } else {
            i64::MAX
        },
    );
    if !is_indent_known && cursor.line_indent > block.text_indent {
        block.text_indent = cursor.line_indent;
    }
    ch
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

fn append_line(
    cursor: &mut Cursor,
    header: &BlockHeader,
    block: &mut BlockText,
) -> ParseResult<()> {
    let ch = cursor.peek();
    let joint = line_joint(header.folding, ch, block);
    block.text.push_str(&joint);
    if header.folding == Folding::Folded {
        block.is_after_more_indented = is_white_space(ch);
    }
    block.has_content = true;
    block.empty_lines = 0;
    block.text.push_str(&read_line(cursor)?);
    Ok(())
}

// What goes between the previous content line and this one: folded lines join with a space.
fn line_joint(folding: Folding, ch: char, block: &BlockText) -> String {
    if folding == Folding::Literal || is_white_space(ch) {
        return "\n".repeat(block.breaks());
    }
    if block.is_after_more_indented {
        return "\n".repeat(block.empty_lines + 1);
    }
    if block.empty_lines == 0 {
        return if block.has_content {
            " ".to_string()
        } else {
            String::new()
        };
    }
    "\n".repeat(block.empty_lines)
}

fn trailing_lines(chomping: Chomping, block: &BlockText) -> String {
    match chomping {
        Chomping::Keep => "\n".repeat(block.breaks()),
        Chomping::Clip if block.has_content => "\n".to_string(),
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
