use crate::data_formats::markdown::MarkdownBlock;
use crate::hyway::parsing::parsed_heading;
use crate::hyway::HywayItem;

/// A heading of a hyway file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Heading {
    pub line: usize,
    pub level: usize,
    pub text: String,
}

/// A heading, `None` for what stands before the first one, and the blocks under it.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Section {
    pub heading: Option<Heading>,
    pub blocks: Vec<MarkdownBlock>,
}

/// The item a heading starts, or one with no kind whose phrase is what the heading says.
pub fn read_heading(text: &str) -> HywayItem {
    parsed_heading(text).unwrap_or_else(|| HywayItem {
        phrase: text.to_owned(),
        ..HywayItem::default()
    })
}

/// The blocks of a hyway file by the heading they stand under.
pub fn sections(blocks: Vec<MarkdownBlock>) -> Vec<Section> {
    let mut sections: Vec<Section> = Vec::new();
    for block in blocks {
        if let MarkdownBlock::Heading { line, level, text } = block {
            sections.push(Section {
                heading: Some(Heading { line, level, text }),
                blocks: Vec::new(),
            });
        } else if let Some(latest) = sections.last_mut() {
            latest.blocks.push(block);
        } else {
            sections.push(Section {
                heading: None,
                blocks: vec![block],
            });
        }
    }
    sections
}

/// The blocks of a section, its heading first.
pub fn section_blocks(Section { heading, blocks }: Section) -> impl Iterator<Item = MarkdownBlock> {
    let heading =
        heading.map(|Heading { line, level, text }| MarkdownBlock::Heading { line, level, text });
    heading.into_iter().chain(blocks)
}
