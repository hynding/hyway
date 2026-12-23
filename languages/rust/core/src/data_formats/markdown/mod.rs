mod markdown_block;
mod markdown_document;
mod markdown_reader;
mod markdown_text;
mod parsed_markdown;

pub use markdown_block::MarkdownBlock;
pub use markdown_document::MarkdownDocument;
pub use markdown_text::markdown_text;
pub use parsed_markdown::parsed_markdown;

/// The indentation that makes a line part of an indented code block.
const MARKDOWN_CODE_INDENT: &str = "    ";
/// The line that opens and closes a document's front matter.
const FRONT_MATTER_MARKER: &str = "---";
