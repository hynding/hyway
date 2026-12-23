use super::{MarkdownBlock, MarkdownDocument, FRONT_MATTER_MARKER, MARKDOWN_CODE_INDENT};

fn indented_text(text: &str) -> String {
    let lines: Vec<String> = text
        .split('\n')
        .map(|line| match line {
            "" => String::new(),
            code => format!("{MARKDOWN_CODE_INDENT}{code}"),
        })
        .collect();
    lines.join("\n")
}

fn fenced_text(text: &str, fence: &str, language: Option<&str>) -> String {
    let language = language.unwrap_or("");
    let body = if text.is_empty() {
        String::new()
    } else {
        format!("{text}\n")
    };
    format!("{fence}{language}\n{body}{fence}")
}

fn block_text(block: &MarkdownBlock) -> String {
    match block {
        MarkdownBlock::Heading { level, text, .. } => format!("{} {text}", "#".repeat(*level)),
        MarkdownBlock::Paragraph { text, .. } => text.clone(),
        MarkdownBlock::Code {
            text, fence: None, ..
        } => indented_text(text),
        MarkdownBlock::Code {
            text,
            fence: Some(fence),
            language,
            ..
        } => fenced_text(text, fence, language.as_deref()),
    }
}

/// A document as Markdown text: its front matter, then its blocks with one blank line between
/// them, ending in a line break. A document with nothing in it is the empty text.
#[must_use]
pub fn markdown_text(document: &MarkdownDocument) -> String {
    let opening = document.front_matter.iter().map(|front_matter| {
        format!("{FRONT_MATTER_MARKER}\n{front_matter}\n{FRONT_MATTER_MARKER}")
    });
    let parts: Vec<String> = opening
        .chain(document.blocks.iter().map(block_text))
        .collect();
    if parts.is_empty() {
        return String::new();
    }
    format!("{}\n", parts.join("\n\n"))
}
