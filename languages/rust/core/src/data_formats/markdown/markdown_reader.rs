use super::{MarkdownBlock, MarkdownDocument, FRONT_MATTER_MARKER, MARKDOWN_CODE_INDENT};

const MAX_HEADING_LEVEL: usize = 6;
const MIN_FENCE_LENGTH: usize = 3;
const FENCE_CHARACTERS: [char; 2] = ['`', '~'];

fn is_blank(line: &str) -> bool {
    line.trim().is_empty()
}

fn is_indented_code(line: &str) -> bool {
    !is_blank(line) && line.starts_with(MARKDOWN_CODE_INDENT)
}

/// A heading line's level and words: one to six hashes, then a space or tab.
fn heading(line: &str) -> Option<(usize, &str)> {
    let level = line.chars().take_while(|&c| c == '#').count();
    let rest = &line[level..];
    let is_heading = (1..=MAX_HEADING_LEVEL).contains(&level) && rest.starts_with([' ', '\t']);
    is_heading.then(|| (level, rest.trim()))
}

/// An opening fence line's fence and the text after it: three or more backticks or tildes.
fn opening_fence(line: &str) -> Option<(&str, &str)> {
    let character = line
        .chars()
        .next()
        .filter(|c| FENCE_CHARACTERS.contains(c))?;
    let length = line.chars().take_while(|&c| c == character).count();
    (length >= MIN_FENCE_LENGTH).then(|| line.split_at(length))
}

/// Whether the line starts a block that may follow a paragraph with no blank line between.
fn is_block_start(line: &str) -> bool {
    heading(line).is_some() || opening_fence(line).is_some()
}

/// Reads a Markdown text line by line into its front matter and blocks.
pub(super) struct MarkdownReader<'text> {
    lines: Vec<&'text str>,
    blocks: Vec<MarkdownBlock>,
    index: usize,
}

impl<'text> MarkdownReader<'text> {
    pub(super) fn new(text: &'text str) -> Self {
        let lines = text
            .split('\n')
            .flat_map(|line| line.strip_suffix('\r').unwrap_or(line).split('\r'))
            .collect();
        Self {
            lines,
            blocks: Vec::new(),
            index: 0,
        }
    }

    pub(super) fn read_document(mut self) -> MarkdownDocument {
        let front_matter = self.read_front_matter();
        while self.index < self.lines.len() {
            self.read_block();
        }
        MarkdownDocument {
            front_matter,
            blocks: self.blocks,
        }
    }

    fn read_front_matter(&mut self) -> Option<String> {
        let is_marker = |line: &str| line.trim_end() == FRONT_MATTER_MARKER;
        self.lines.first().filter(|line| is_marker(line))?;
        let rest = self.lines.iter().skip(1);
        let end = 1 + rest.into_iter().position(|line| is_marker(line))?;
        self.index = end + 1;
        Some(self.lines[1..end].join("\n"))
    }

    fn read_block(&mut self) {
        let line = self.lines[self.index];
        if is_blank(line) {
            self.index += 1;
        } else if let Some((level, text)) = heading(line) {
            self.read_heading(level, text);
        } else if let Some((fence, info)) = opening_fence(line) {
            self.read_fenced_code(fence, info);
        } else if is_indented_code(line) {
            self.read_indented_code();
        } else {
            self.read_paragraph();
        }
    }

    fn read_heading(&mut self, level: usize, text: &str) {
        self.blocks.push(MarkdownBlock::Heading {
            line: self.index + 1,
            level,
            text: text.to_owned(),
        });
        self.index += 1;
    }

    /// A paragraph runs to a blank line, a heading or a fence.
    fn read_paragraph(&mut self) {
        let start = self.index;
        let rest = &self.lines[start + 1..];
        let length = rest
            .iter()
            .position(|line| is_blank(line) || is_block_start(line))
            .unwrap_or(rest.len());
        self.index = start + 1 + length;
        self.blocks.push(MarkdownBlock::Paragraph {
            line: start + 1,
            text: self.lines[start..self.index].join("\n"),
        });
    }

    /// An indented block runs to its last indented line, across the blank lines between.
    fn read_indented_code(&mut self) {
        let start = self.index;
        let rest = &self.lines[start..];
        let stop = rest
            .iter()
            .position(|line| !is_blank(line) && !is_indented_code(line))
            .unwrap_or(rest.len());
        let length = rest[..stop]
            .iter()
            .rposition(|line| is_indented_code(line))
            .map_or(0, |last| last + 1);
        self.index = start + length;
        let lines: Vec<&str> = rest[..length]
            .iter()
            .map(|line| line.strip_prefix(MARKDOWN_CODE_INDENT).unwrap_or(""))
            .map(|line| if is_blank(line) { "" } else { line })
            .collect();
        self.blocks.push(MarkdownBlock::Code {
            line: start + 1,
            text: lines.join("\n"),
            fence: None,
            language: None,
        });
    }

    /// A fenced block runs to a line of the same fence, or to the end when none closes it.
    fn read_fenced_code(&mut self, fence: &str, info: &str) {
        let start = self.index;
        let rest = &self.lines[start + 1..];
        let length = rest
            .iter()
            .position(|line| line.trim_end() == fence)
            .unwrap_or(rest.len());
        let language = Some(info.trim()).filter(|word| !word.is_empty());
        self.blocks.push(MarkdownBlock::Code {
            line: start + 1,
            text: rest[..length].join("\n"),
            fence: Some(fence.to_owned()),
            language: language.map(str::to_owned),
        });
        self.index = start + length + 2;
    }
}
