use super::{
    formatted_chunk, formatted_heading, hyway_chunks, read_heading, Chunk, ChunkKind, Context,
    Section,
};
use crate::data_formats::markdown::MarkdownBlock;
use crate::hyway::parsing::depth;
use crate::hyway::HywayItem;

const CONSTANT: &str = "=";

/// The value a block of its own gives a constant.
fn value(block: &MarkdownBlock) -> Option<&str> {
    let MarkdownBlock::Code { text, .. } = block else {
        return None;
    };
    let value = text.strip_prefix("Value: ")?;
    (!value.is_empty() && !value.contains('\n')).then_some(value)
}

/// A block without the indent that all its lines share.
fn unindented(text: &str) -> String {
    let lines = || text.split('\n');
    let depths = lines().filter(|line| !line.is_empty()).map(depth);
    let shared = depths.min().unwrap_or(0);
    let lines: Vec<&str> = lines()
        .map(|line| line.get(shared..).unwrap_or(""))
        .collect();
    lines.join("\n")
}

/// The section with today's words in its heading, and a constant's value there where it stood in a
/// block of its own.
fn headed_section(mut section: Section) -> Section {
    let Some(heading) = &mut section.heading else {
        return section;
    };
    heading.text = formatted_heading(&heading.text);
    let item = read_heading(&heading.text);
    let said = section.blocks.iter().find_map(value);
    let is_open = item.kind == CONSTANT && item.value.is_none();
    if let Some(said) = said.filter(|_| is_open) {
        heading.text = format!("{} = {said}", item.phrase);
        section.blocks.retain(|block| value(block).is_none());
    }
    section
}

/// Puts an item's chunks in the order they are written in. They stay as they are when one of them has
/// no place in it: native code runs to the end of its block, so it stays last.
fn order_chunks(chunks: &mut [Chunk]) {
    if chunks.iter().all(|chunk| chunk.kind <= ChunkKind::Scenario) {
        chunks.sort_by_key(|chunk| chunk.kind);
    }
}

/// The text of a hyway block as `hyway format` writes it; `None` when hyway does not know what it is.
fn formatted_block(text: &str, item: &HywayItem) -> Option<String> {
    let HywayItem { phrase, kind, .. } = item;
    let context = Context {
        item_kind: kind,
        section: phrase,
    };
    let mut chunks = hyway_chunks(&unindented(text), &context);
    if chunks.iter().all(|chunk| chunk.kind == ChunkKind::Unknown) {
        return None;
    }
    if !kind.is_empty() {
        order_chunks(&mut chunks);
    }
    let chunks = chunks.into_iter();
    let chunks: Vec<String> = chunks.map(|chunk| formatted_chunk(chunk, kind)).collect();
    Some(chunks.join("\n\n"))
}

/// A heading and the blocks under it as `hyway format` writes them. Prose and fenced code are kept.
pub fn formatted_section(section: Section) -> Section {
    let mut section = headed_section(section);
    let heading = section.heading.as_ref();
    let item = read_heading(heading.map_or("", |heading| &heading.text));
    for block in &mut section.blocks {
        if let MarkdownBlock::Code {
            text, fence: None, ..
        } = block
        {
            *text = formatted_block(text, &item).unwrap_or_else(|| std::mem::take(text));
        }
    }
    section
}
