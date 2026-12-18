use super::characters::{is_line_break, is_white_space};
use super::cursor::{Cursor, END};
use super::plain_scalar::folded_lines;
use super::single_quoted_scalar::capture_json;
use super::ParseResult;

const HEX_RADIX: u32 = 16;
const HIGH_SURROGATES: std::ops::RangeInclusive<u32> = 0xD800..=0xDBFF;
const LOW_SURROGATES: std::ops::RangeInclusive<u32> = 0xDC00..=0xDFFF;
const MAX_CODE_POINT: u32 = 0x0010_FFFF;

/// Reads a `"double quoted"` scalar, decoding its escapes, and returns its text, or `None` when
/// none starts here. Escaped UTF-16 surrogate pairs join; an unpaired surrogate becomes U+FFFD.
pub(super) fn read_double_quoted_scalar(
    cursor: &mut Cursor,
    node_indent: i64,
) -> ParseResult<Option<String>> {
    if cursor.peek() != '"' {
        return Ok(None);
    }
    let mut result = String::new();
    let mut ch = cursor.advance();
    let mut capture_start = cursor.position;
    let mut capture_end = cursor.position;
    while ch != END {
        if ch == '"' {
            result.push_str(&capture_json(cursor, capture_start, cursor.position)?);
            cursor.advance();
            return Ok(Some(result));
        }
        if ch == '\\' {
            result.push_str(&capture_json(cursor, capture_start, cursor.position)?);
            read_escape(cursor, node_indent, &mut result)?;
            capture_start = cursor.position;
            capture_end = cursor.position;
        } else if is_line_break(ch) {
            result.push_str(&capture_json(cursor, capture_start, capture_end)?);
            let breaks = cursor.skip_space(node_indent)?;
            result.push_str(&folded_lines(breaks));
            capture_start = cursor.position;
            capture_end = cursor.position;
        } else if cursor.is_at_line_start_separator() {
            return Err(cursor.fail("unexpected end of the document within a double quoted scalar"));
        } else {
            cursor.advance();
            if !is_white_space(ch) {
                capture_end = cursor.position;
            }
        }
        ch = cursor.peek();
    }
    Err(cursor.fail("unexpected end of the stream within a double quoted scalar"))
}

fn simple_escape(ch: char) -> Option<char> {
    let escaped = match ch {
        '0' => '\u{0}',
        'a' => '\u{7}',
        'b' => '\u{8}',
        't' | '\t' => '\t',
        'n' => '\n',
        'v' => '\u{B}',
        'f' => '\u{C}',
        'r' => '\r',
        'e' => '\u{1B}',
        ' ' => ' ',
        '"' => '"',
        '/' => '/',
        '\\' => '\\',
        'N' => '\u{85}',
        '_' => '\u{A0}',
        'L' => '\u{2028}',
        'P' => '\u{2029}',
        _ => return None,
    };
    Some(escaped)
}

fn hex_escape_length(ch: char) -> Option<usize> {
    match ch {
        'x' => Some(2),
        'u' => Some(4),
        'U' => Some(8),
        _ => None,
    }
}

// The cursor is on the backslash; leaves it after the escape.
fn read_escape(cursor: &mut Cursor, node_indent: i64, result: &mut String) -> ParseResult<()> {
    let ch = cursor.advance();
    if is_line_break(ch) {
        cursor.skip_space(node_indent)?;
        return Ok(());
    }
    if let Some(escaped) = simple_escape(ch) {
        cursor.advance();
        result.push(escaped);
        return Ok(());
    }
    let Some(length) = hex_escape_length(ch) else {
        return Err(cursor.fail("unknown escape sequence"));
    };
    let code = read_hex(cursor, length)?;
    result.push(decode_code_point(cursor, code)?);
    Ok(())
}

fn read_hex(cursor: &mut Cursor, length: usize) -> ParseResult<u32> {
    let mut code: u32 = 0;
    for _ in 0..length {
        let ch = cursor.advance();
        let Some(digit) = ch.to_digit(HEX_RADIX) else {
            return Err(cursor.fail("expected hexadecimal character"));
        };
        code = code.wrapping_mul(HEX_RADIX).wrapping_add(digit);
    }
    if length == 8 && code > MAX_CODE_POINT {
        return Err(cursor.fail("escaped character is out of the Unicode range"));
    }
    cursor.advance();
    Ok(code)
}

// A high surrogate escape followed by a `\u` low surrogate escape is one character.
fn decode_code_point(cursor: &mut Cursor, code: u32) -> ParseResult<char> {
    if !HIGH_SURROGATES.contains(&code) {
        return Ok(char::from_u32(code).unwrap_or(char::REPLACEMENT_CHARACTER));
    }
    let is_pair_next = cursor.peek() == '\\' && cursor.peek_ahead(1) == 'u';
    if !is_pair_next {
        return Ok(char::REPLACEMENT_CHARACTER);
    }
    let saved = cursor.save();
    cursor.advance();
    let low = read_hex(cursor, 4)?;
    if !LOW_SURROGATES.contains(&low) {
        cursor.restore(saved);
        return Ok(char::REPLACEMENT_CHARACTER);
    }
    let combined = 0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00);
    Ok(char::from_u32(combined).unwrap_or(char::REPLACEMENT_CHARACTER))
}
