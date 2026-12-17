use std::collections::HashMap;

use super::characters::{is_flow_indicator, is_white_space_or_line_break};
use super::cursor::{Cursor, END};
use super::ParseResult;

/// Prefix of the standard tags written as `!!name`.
pub(super) const STANDARD_TAG_PREFIX: &str = "tag:yaml.org,2002:";
const URI_PUNCTUATION: &str = "-#;/?:@&=+$,_.!~*'()[]";
const PERCENT_ESCAPE_LENGTH: usize = 3;

/// A node's tag: a full tag name, or the non-specific `!` that keeps a scalar's text as a string.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) enum Tag {
    Named(String),
    NonSpecific,
}

/// Reads the `!tag` property the cursor is on. `handles` maps `%TAG` handles to their prefixes.
pub(super) fn read_tag(cursor: &mut Cursor, handles: &HashMap<String, String>) -> ParseResult<Tag> {
    let ch = cursor.advance();
    if ch == '<' {
        return read_verbatim_tag(cursor).map(Tag::Named);
    }
    let (handle, suffix) = read_shorthand_tag(cursor)?;
    let name = decode_tag_name(cursor, &suffix)?;
    if let Some(prefix) = handles.get(&handle) {
        return Ok(Tag::Named(format!("{prefix}{name}")));
    }
    match handle.as_str() {
        "!" if name.is_empty() => Ok(Tag::NonSpecific),
        "!" => Ok(Tag::Named(format!("!{name}"))),
        "!!" => Ok(Tag::Named(format!("{STANDARD_TAG_PREFIX}{name}"))),
        _ => Err(cursor.fail(&format!("undeclared tag handle \"{handle}\""))),
    }
}

/// Whether `handle` is a valid `%TAG` handle: `!`, `!!` or `!name!`.
pub(super) fn is_tag_handle(handle: &str) -> bool {
    if handle == "!" || handle == "!!" {
        return true;
    }
    let Some(name) = handle
        .strip_prefix('!')
        .and_then(|rest| rest.strip_suffix('!'))
    else {
        return false;
    };
    !name.is_empty()
        && name
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || ch == '-')
}

/// Whether `text` is a valid tag prefix or tag name: a first character that is not a flow
/// indicator, then URI characters and `%XX` escapes.
pub(super) fn is_tag_uri(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    let Some(&first) = chars.first() else {
        return false;
    };
    if first != '!' && is_flow_indicator(first) {
        return false;
    }
    let mut index = 1;
    while index < chars.len() {
        let ch = chars[index];
        if ch == '%'
            && chars
                .get(index + 1..index + PERCENT_ESCAPE_LENGTH)
                .is_some_and(|hex| hex.iter().all(char::is_ascii_hexdigit))
        {
            index += PERCENT_ESCAPE_LENGTH;
            continue;
        }
        if !(ch.is_ascii_alphanumeric() || URI_PUNCTUATION.contains(ch)) {
            return false;
        }
        index += 1;
    }
    true
}

/// `text` with its `%XX` escapes decoded as UTF-8, or `None` when they are malformed.
pub(super) fn percent_decoded(text: &str) -> Option<String> {
    let bytes = text.as_bytes();
    let mut decoded = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        if bytes[index] != b'%' {
            decoded.push(bytes[index]);
            index += 1;
            continue;
        }
        let hex = std::str::from_utf8(bytes.get(index + 1..index + PERCENT_ESCAPE_LENGTH)?).ok()?;
        decoded.push(u8::from_str_radix(hex, 16).ok()?);
        index += PERCENT_ESCAPE_LENGTH;
    }
    String::from_utf8(decoded).ok()
}

// The cursor is after `!<`; reads up to `>`.
fn read_verbatim_tag(cursor: &mut Cursor) -> ParseResult<String> {
    let start = cursor.position + 1;
    let mut ch = cursor.advance();
    while ch != END && ch != '>' {
        ch = cursor.advance();
    }
    if ch == END {
        return Err(cursor.fail("unexpected end of the stream within a verbatim tag"));
    }
    let name: String = cursor.text(start, cursor.position).iter().collect();
    cursor.advance();
    decode_tag_name(cursor, &name)
}

// The cursor is after the first `!`; reads `!suffix`, `!!suffix` or `!handle!suffix`.
fn read_shorthand_tag(cursor: &mut Cursor) -> ParseResult<(String, String)> {
    let mut handle = "!".to_string();
    let mut is_named = false;
    let mut start = cursor.position;
    let mut ch = cursor.peek();
    if ch == '!' {
        handle = "!!".to_string();
        is_named = true;
        ch = cursor.advance();
        start = cursor.position;
    }
    while ch != END && !is_white_space_or_line_break(ch) {
        if ch == '!' {
            if is_named {
                return Err(cursor.fail("tag suffix cannot contain exclamation marks"));
            }
            handle = cursor.text(start - 1, cursor.position + 1).iter().collect();
            if !is_tag_handle(&handle) {
                return Err(cursor.fail("named tag handle cannot contain such characters"));
            }
            is_named = true;
            start = cursor.position + 1;
        }
        ch = cursor.advance();
    }
    let suffix: String = cursor.text(start, cursor.position).iter().collect();
    if suffix.chars().any(is_flow_indicator) {
        return Err(cursor.fail("tag suffix cannot contain flow indicator characters"));
    }
    Ok((handle, suffix))
}

fn decode_tag_name(cursor: &Cursor, name: &str) -> ParseResult<String> {
    if !name.is_empty() && !is_tag_uri(name) {
        return Err(cursor.fail(&format!("tag name cannot contain such characters: {name}")));
    }
    percent_decoded(name).ok_or_else(|| cursor.fail(&format!("tag name is malformed: {name}")))
}
