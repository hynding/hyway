use super::MarkdownBlock;

/// A Markdown document: its front matter, if any, and its blocks in order.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct MarkdownDocument {
    /// The text between the front matter's `---` lines.
    pub front_matter: Option<String>,
    /// The blocks, in the order they are written.
    pub blocks: Vec<MarkdownBlock>,
}
