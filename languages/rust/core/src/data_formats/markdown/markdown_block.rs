/// One block of a Markdown document, with the 1-based line it starts on.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MarkdownBlock {
    /// A `#` to `######` heading.
    Heading {
        /// The line the block starts on, from 1.
        line: usize,
        /// The number of hashes, 1 to 6.
        level: usize,
        /// The heading's words.
        text: String,
    },
    /// A run of lines that is no other block. Lists, quotes and tables are paragraphs too.
    Paragraph {
        /// The line the block starts on, from 1.
        line: usize,
        /// The lines, with their line breaks.
        text: String,
    },
    /// An indented or fenced code block.
    Code {
        /// The line the block starts on, from 1.
        line: usize,
        /// The code, with its indentation or fences removed.
        text: String,
        /// The fence that opens and closes the block; `None` for an indented block.
        fence: Option<String>,
        /// The word after the opening fence, if any.
        language: Option<String>,
    },
}
