use super::markdown_reader::MarkdownReader;
use super::MarkdownDocument;

/// The front matter and blocks of a Markdown document. Reads front matter, headings (`#` to
/// `######`), code blocks (indented four spaces, or fenced) and paragraphs; lists, quotes and
/// tables stay as the text of their paragraph. Any text is a document, so this never fails.
#[must_use]
pub fn parsed_markdown(text: &str) -> MarkdownDocument {
    MarkdownReader::new(text).read_document()
}
