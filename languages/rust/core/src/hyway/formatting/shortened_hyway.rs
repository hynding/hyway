use super::{
    bare_option_lines, hyway_chunks, read_heading, shortened_lines, Chunk, ChunkKind, Context,
    Vocabulary,
};
use crate::data_formats::markdown::{markdown_text, parsed_markdown, MarkdownBlock};

fn shortened_chunk(Chunk { kind, text }: Chunk, vocabulary: &Vocabulary) -> String {
    if ![ChunkKind::Logic, ChunkKind::Steps].contains(&kind) {
        return text;
    }
    let lines: Vec<&str> = text.split('\n').collect();
    let lines = shortened_lines(&lines, vocabulary);
    // A step may run before there is a state whose options a bare name could read.
    let lines = if kind == ChunkKind::Logic {
        bare_option_lines(lines, vocabulary)
    } else {
        lines
    };
    lines.join("\n")
}

/// A formatted file of a game with its logic and its steps shortened by what the game's vocabulary
/// says is safe (see `shortened_lines` and `bare_option_lines`).
pub fn shortened_hyway(text: &str, vocabulary: &Vocabulary) -> String {
    let mut document = parsed_markdown(text);
    let mut item = read_heading("");
    for block in &mut document.blocks {
        match block {
            MarkdownBlock::Heading { text, .. } => item = read_heading(text),
            MarkdownBlock::Code {
                text, fence: None, ..
            } => {
                let context = Context {
                    item_kind: &item.kind,
                    section: &item.phrase,
                };
                let chunks = hyway_chunks(text, &context).into_iter();
                let chunks = chunks.map(|chunk| shortened_chunk(chunk, vocabulary));
                let chunks: Vec<String> = chunks.collect();
                *text = chunks.join("\n\n");
            }
            _ => {}
        }
    }
    markdown_text(&document)
}
