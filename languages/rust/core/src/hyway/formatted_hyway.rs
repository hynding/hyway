use super::formatting::{
    formatted_front_matter, formatted_section, hyway_place, is_other_version, ordered_sections,
    section_blocks, sections,
};
use crate::data_formats::markdown::{
    markdown_text, parsed_markdown, MarkdownBlock, MarkdownDocument,
};

/// Whether a title ends with a kind in brackets.
fn has_kind(title: &str) -> bool {
    let said = title
        .strip_suffix(')')
        .and_then(|rest| rest.rsplit_once('('));
    said.is_some_and(|(_, kind)| !kind.is_empty() && !kind.contains(')'))
}

/// A hyway file as `hyway format` writes it: today's words for the earlier ones, each block in its
/// place and laid out one way. `path` is the file's from the project's root, which says what the file
/// is. What hyway does not know is kept as it is, and so is a whole file written in another version of
/// the format.
#[must_use]
pub fn formatted_hyway(text: &str, path: &str) -> String {
    let MarkdownDocument {
        front_matter,
        mut blocks,
    } = parsed_markdown(text);
    if is_other_version(front_matter.as_deref()) {
        return text.to_owned();
    }
    let (front_matter, kind) = formatted_front_matter(front_matter.as_deref(), hyway_place(path));
    // The title gets the kind that front matter gave it, unless it has one.
    if let (Some(kind), Some(MarkdownBlock::Heading { text, .. })) = (kind, blocks.first_mut()) {
        if !has_kind(text) {
            *text = format!("{text} ({kind})");
        }
    }
    let sections = sections(blocks).into_iter().map(formatted_section);
    let sections = ordered_sections(sections.collect()).into_iter();
    markdown_text(&MarkdownDocument {
        front_matter,
        blocks: sections.flat_map(section_blocks).collect(),
    })
}
