use std::collections::HashMap;

use super::characters::{is_line_break, is_white_space, is_white_space_or_line_break};
use super::cursor::{Cursor, ANY_INDENT, END};
use super::tag::{is_tag_handle, is_tag_uri, percent_decoded};
use super::ParseResult;

const SUPPORTED_MAJOR_VERSION: &str = "1";

/// The `%YAML` and `%TAG` directives before a document.
pub(super) struct Directives {
    pub count: usize,
    /// `%TAG` handles and the prefixes they stand for.
    pub handles: HashMap<String, String>,
}

/// Reads the directives at the start of a document; unknown directives are skipped.
pub(super) fn read_directives(cursor: &mut Cursor) -> ParseResult<Directives> {
    let mut directives = Directives {
        count: 0,
        handles: HashMap::new(),
    };
    let mut has_version = false;
    while !cursor.is_at_end() {
        cursor.skip_space_and_comments(ANY_INDENT)?;
        if cursor.line_indent > 0 || cursor.peek() != '%' {
            break;
        }
        directives.count += 1;
        let words = read_directive_words(cursor)?;
        let (name, args) = words.split_first().expect("a directive has a name");
        if name.is_empty() {
            return Err(cursor.fail("directive name must not be less than one character in length"));
        }
        if name == "YAML" {
            if has_version {
                return Err(cursor.fail("duplication of %YAML directive"));
            }
            check_yaml_version(cursor, args)?;
            has_version = true;
        }
        if name == "TAG" {
            add_tag_handle(cursor, args, &mut directives.handles)?;
        }
    }
    Ok(directives)
}

// The cursor is on `%`; reads the directive's name and arguments up to the end of its line.
fn read_directive_words(cursor: &mut Cursor) -> ParseResult<Vec<String>> {
    let mut words = vec![read_word(cursor, cursor.position + 1)];
    let mut ch = cursor.peek();
    while ch != END {
        while is_white_space(ch) {
            ch = cursor.advance();
        }
        if ch == '#' {
            while ch != END && !is_line_break(ch) {
                ch = cursor.advance();
            }
            break;
        }
        if is_line_break(ch) {
            break;
        }
        words.push(read_word(cursor, cursor.position));
        ch = cursor.peek();
    }
    if ch != END {
        cursor.read_line_break()?;
    }
    Ok(words)
}

fn read_word(cursor: &mut Cursor, start: usize) -> String {
    cursor.position = start;
    let mut ch = cursor.peek();
    while ch != END && !is_white_space_or_line_break(ch) {
        ch = cursor.advance();
    }
    cursor.text(start, cursor.position).iter().collect()
}

fn check_yaml_version(cursor: &Cursor, args: &[String]) -> ParseResult<()> {
    let [version] = args else {
        return Err(cursor.fail("YAML directive accepts exactly one argument"));
    };
    let Some((major, minor)) = version.split_once('.') else {
        return Err(cursor.fail("ill-formed argument of the YAML directive"));
    };
    let is_number = |part: &str| !part.is_empty() && part.chars().all(|ch| ch.is_ascii_digit());
    if !is_number(major) || !is_number(minor) {
        return Err(cursor.fail("ill-formed argument of the YAML directive"));
    }
    if major != SUPPORTED_MAJOR_VERSION {
        return Err(cursor.fail("unacceptable YAML version of the document"));
    }
    Ok(())
}

fn add_tag_handle(
    cursor: &Cursor,
    args: &[String],
    handles: &mut HashMap<String, String>,
) -> ParseResult<()> {
    let [handle, prefix] = args else {
        return Err(cursor.fail("TAG directive accepts exactly two arguments"));
    };
    if !is_tag_handle(handle) {
        return Err(cursor.fail("ill-formed tag handle (first argument) of the TAG directive"));
    }
    if handles.contains_key(handle) {
        return Err(cursor.fail(&format!(
            "there is a previously declared suffix for \"{handle}\" tag handle"
        )));
    }
    if !is_tag_uri(prefix) {
        return Err(cursor.fail("ill-formed tag prefix (second argument) of the TAG directive"));
    }
    let decoded = percent_decoded(prefix)
        .ok_or_else(|| cursor.fail(&format!("tag prefix is malformed: {prefix}")))?;
    handles.insert(handle.clone(), decoded);
    Ok(())
}
