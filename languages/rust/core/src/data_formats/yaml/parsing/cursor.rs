use super::characters::{is_line_break, is_white_space, is_white_space_or_line_break};
use super::ParseResult;
use crate::data_formats::yaml::YamlError;

/// Marks the end of the input, so reading past it never needs a bounds check.
pub(super) const END: char = '\0';
/// A minimum indentation that is never checked.
pub(super) const ANY_INDENT: i64 = -1;
const BYTE_ORDER_MARK: char = '\u{FEFF}';

/// Whether comments are skipped too: they may sit between nodes but not inside multi-line scalars.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Comments {
    Skip,
    Keep,
}

/// Where the cursor is, to come back to it.
#[derive(Clone, Copy)]
pub(super) struct CursorState {
    pub position: usize,
    pub line: usize,
    pub line_start: usize,
    pub line_indent: i64,
    pub first_tab_in_line: Option<usize>,
}

/// Reads YAML text one character at a time and tracks the line and indentation it is on.
pub(super) struct Cursor {
    pub input: Vec<char>,
    /// Length of the text being read, without the end marker.
    pub length: usize,
    /// Length of the text as given, for error positions at the end of the stream.
    source_length: usize,
    pub position: usize,
    pub line: usize,
    pub line_start: usize,
    pub line_indent: i64,
    pub first_tab_in_line: Option<usize>,
}

impl Cursor {
    pub fn new(source: &str) -> ParseResult<Cursor> {
        let mut chars: Vec<char> = source.chars().collect();
        if chars.first() == Some(&BYTE_ORDER_MARK) {
            chars.remove(0);
        }
        let source_length = chars.len();
        let null_index = chars.iter().position(|&ch| ch == END);
        if chars.last().is_some_and(|&ch| !is_line_break(ch)) {
            chars.push('\n');
        }
        let length = chars.len();
        chars.push(END);
        let cursor = Cursor {
            input: chars,
            length,
            source_length,
            position: 0,
            line: 0,
            line_start: 0,
            line_indent: 0,
            first_tab_in_line: None,
        };
        match null_index {
            Some(index) => Err(cursor.fail_at(index, "null byte is not allowed in input")),
            None => Ok(cursor),
        }
    }

    /// The character at the cursor.
    pub fn peek(&self) -> char {
        self.peek_ahead(0)
    }

    /// The character `offset` characters after the cursor.
    pub fn peek_ahead(&self, offset: usize) -> char {
        self.input
            .get(self.position + offset)
            .copied()
            .unwrap_or(END)
    }

    /// The character before the cursor, or END at the start.
    pub fn previous(&self) -> char {
        if self.position == 0 {
            return END;
        }
        self.input[self.position - 1]
    }

    /// Moves one character forward and returns the new current character.
    pub fn advance(&mut self) -> char {
        self.position += 1;
        self.peek()
    }

    pub fn is_at_end(&self) -> bool {
        self.peek() == END
    }

    pub fn text(&self, start: usize, end: usize) -> &[char] {
        &self.input[start..end]
    }

    pub fn save(&self) -> CursorState {
        CursorState {
            position: self.position,
            line: self.line,
            line_start: self.line_start,
            line_indent: self.line_indent,
            first_tab_in_line: self.first_tab_in_line,
        }
    }

    pub fn restore(&mut self, state: CursorState) {
        self.position = state.position;
        self.line = state.line;
        self.line_start = state.line_start;
        self.line_indent = state.line_indent;
        self.first_tab_in_line = state.first_tab_in_line;
    }

    /// Consumes one line break (LF, CR or CRLF).
    pub fn read_line_break(&mut self) -> ParseResult<()> {
        match self.peek() {
            '\n' => self.position += 1,
            '\r' => self.position += if self.peek_ahead(1) == '\n' { 2 } else { 1 },
            _ => return Err(self.fail("a line break is expected")),
        }
        self.line += 1;
        self.line_start = self.position;
        self.first_tab_in_line = None;
        Ok(())
    }

    /// Skips spaces, line breaks and comments; returns how many line breaks it crossed.
    /// Fails when it crosses a line break onto a line indented less than `min_indent`.
    pub fn skip_space_and_comments(&mut self, min_indent: i64) -> ParseResult<usize> {
        self.skip_separation(Comments::Skip, min_indent)
    }

    /// Skips spaces and line breaks but not comments, like `skip_space_and_comments`.
    pub fn skip_space(&mut self, min_indent: i64) -> ParseResult<usize> {
        self.skip_separation(Comments::Keep, min_indent)
    }

    /// Whether the cursor is at `---` or `...` followed by a space, line break or the end.
    pub fn is_at_document_separator(&self) -> bool {
        let ch = self.peek();
        if ch != '-' && ch != '.' {
            return false;
        }
        if self.peek_ahead(1) != ch || self.peek_ahead(2) != ch {
            return false;
        }
        let following = self.peek_ahead(3);
        following == END || is_white_space_or_line_break(following)
    }

    /// Whether the cursor is at the start of a line and on a document separator.
    pub fn is_at_line_start_separator(&self) -> bool {
        self.position == self.line_start && self.is_at_document_separator()
    }

    /// An error at the cursor.
    pub fn fail(&self, reason: &str) -> YamlError {
        self.fail_at(self.position, reason)
    }

    /// An error at `position`.
    pub fn fail_at(&self, position: usize, reason: &str) -> YamlError {
        let end = position.min(self.source_length);
        let mut line = 1;
        let mut line_start = 0;
        for index in 0..end {
            let ch = self.input[index];
            if ch == '\r' && self.input.get(index + 1) == Some(&'\n') {
                continue;
            }
            if !is_line_break(ch) {
                continue;
            }
            line += 1;
            line_start = index + 1;
        }
        YamlError {
            reason: reason.to_string(),
            line,
            column: end - line_start + 1,
        }
    }

    fn skip_separation(&mut self, comments: Comments, min_indent: i64) -> ParseResult<usize> {
        let mut line_breaks = 0;
        let mut ch = self.peek();
        while ch != END {
            ch = self.skip_white_space();
            if comments == Comments::Skip && ch == '#' && self.is_after_separator() {
                ch = self.skip_to_line_end();
            }
            if !is_line_break(ch) {
                break;
            }
            self.read_line_break()?;
            line_breaks += 1;
            ch = self.read_indent();
        }
        let is_deficient =
            min_indent != ANY_INDENT && line_breaks != 0 && self.line_indent < min_indent;
        if is_deficient && ch != END {
            return Err(self.fail("deficient indentation"));
        }
        Ok(line_breaks)
    }

    // A `#` starts a comment only at the start of a line or after a space.
    fn is_after_separator(&self) -> bool {
        self.position == self.line_start || is_white_space(self.previous())
    }

    fn skip_white_space(&mut self) -> char {
        let mut ch = self.peek();
        while is_white_space(ch) {
            if ch == '\t' && self.first_tab_in_line.is_none() {
                self.first_tab_in_line = Some(self.position);
            }
            ch = self.advance();
        }
        ch
    }

    fn skip_to_line_end(&mut self) -> char {
        let mut ch = self.peek();
        while ch != END && !is_line_break(ch) {
            ch = self.advance();
        }
        ch
    }

    fn read_indent(&mut self) -> char {
        self.line_indent = 0;
        let mut ch = self.peek();
        while ch == ' ' {
            self.line_indent += 1;
            ch = self.advance();
        }
        ch
    }
}
