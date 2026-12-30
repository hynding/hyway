use super::{is_field_kind, is_logic_kind, Chunk, ChunkKind};
use crate::hyway::named_words::is_word;

/// Where a block stands: the kind of its item, or the section that is not an item.
pub struct Context<'h> {
    pub item_kind: &'h str,
    pub section: &'h str,
}

const SCENARIO_STARTS: [&str; 4] = ["Scenario", "Background", "Rule", "@"];
const LOGIC_STARTS: [&str; 3] = ["Where ", "Given _", "But "];
const LOGIC_WORDS: [&str; 4] = ["Providing", "Gives", "How", "Then"];
const SENTENCE_WORDS: [&str; 13] = [
    "and", "let", "give", "set", "add", "take", "remove", "emit", "do", "stop", "refuse", "each",
    "when",
];
const OTHERWISE: &str = "otherwise";
const TEXT_MARK: &str = "\"\"\"";
const PICTURE: &str = "&";
/// The kinds in which a blank line before deeper lines says nothing, and is left out.
const JOINED: [ChunkKind; 2] = [ChunkKind::Logic, ChunkKind::Settings];

/// Whether the text starts with a language's name in bold on a line of its own.
fn is_native(first_line: &str) -> bool {
    let name = first_line
        .strip_prefix("**")
        .and_then(|rest| rest.strip_suffix("**"));
    name.is_some_and(|name| !name.is_empty() && name.chars().all(is_word))
}

fn is_logic(text: &str) -> bool {
    let is_word_start = |word: &&str| {
        let rest = text.strip_prefix(*word);
        rest.is_some_and(|rest| !rest.starts_with(is_word))
    };
    let first = text.split(char::is_whitespace).next().unwrap_or("");
    let first = first.to_ascii_lowercase();
    LOGIC_STARTS.iter().any(|start| text.starts_with(start))
        || LOGIC_WORDS.iter().any(is_word_start)
        || SENTENCE_WORDS.contains(&first.as_str())
        || first == OTHERWISE
}

fn item_chunk_kind(text: &str, item_kind: &str) -> ChunkKind {
    match text.split('\n').next() {
        Some("Wraps") => ChunkKind::Wraps,
        Some("Steps" | "Sentences") => ChunkKind::Steps,
        _ if is_logic_kind(item_kind) && is_logic(text) => ChunkKind::Logic,
        _ if is_field_kind(item_kind) => ChunkKind::Fields,
        _ => ChunkKind::Unknown,
    }
}

fn chunk_kind(text: &str, &Context { item_kind, section }: &Context) -> ChunkKind {
    let is_item = !item_kind.is_empty();
    match section {
        "Steps" => ChunkKind::Steps,
        "Layout" | "Engine" | "Page" | "Pictures" | "Look" | "Icons" | "Inks" => {
            ChunkKind::Settings
        }
        "Board" => ChunkKind::Logic,
        _ if item_kind == PICTURE => ChunkKind::Settings,
        _ if is_item && text.split('\n').next().is_some_and(is_native) => ChunkKind::Native,
        _ if SCENARIO_STARTS.iter().any(|start| text.starts_with(start)) => ChunkKind::Scenario,
        _ if is_item => item_chunk_kind(text, item_kind),
        _ => ChunkKind::Unknown,
    }
}

/// Whether `text` goes on with the chunk before it, whatever it would be alone.
fn is_continued(latest: &Chunk, text: &str) -> bool {
    let is_indented = text.starts_with(char::is_whitespace);
    match latest.kind {
        ChunkKind::Native => true,
        ChunkKind::Logic | ChunkKind::Settings => is_indented,
        ChunkKind::Scenario => {
            let marks = latest.text.split('\n');
            let marks = marks.filter(|line| line.trim_start_matches(' ').starts_with(TEXT_MARK));
            is_indented || !marks.count().is_multiple_of(2)
        }
        _ => false,
    }
}

/// What blank lines part in a block, each with the line breaks before it.
fn parted_texts(block: &str) -> Vec<(&str, &str)> {
    let mut texts = Vec::new();
    let mut gap = "";
    let mut rest = block;
    while let Some(start) = rest.find("\n\n") {
        let (text, after) = rest.split_at(start);
        texts.push((gap, text));
        rest = after.trim_start_matches('\n');
        gap = &after[..after.len() - rest.len()];
    }
    texts.push((gap, rest));
    texts.retain(|(_, text)| !text.trim().is_empty());
    texts
}

/// The chunks of a hyway block: what its blank lines part, but for native code and scenarios, which
/// run on across them, and an item's logic, which is one chunk however many blank lines are in it.
pub fn hyway_chunks(block: &str, context: &Context) -> Vec<Chunk> {
    let mut chunks: Vec<Chunk> = Vec::new();
    for (gap, text) in parted_texts(block) {
        let kind = chunk_kind(text, context);
        let is_logic = kind == ChunkKind::Logic;
        let latest = chunks.last_mut().filter(|latest| {
            is_continued(latest, text) || (is_logic && latest.kind == ChunkKind::Logic)
        });
        if let Some(latest) = latest {
            let is_joined = JOINED.contains(&latest.kind);
            latest.text.push_str(if is_joined { "\n" } else { gap });
            latest.text.push_str(text);
        } else {
            let text = text.to_owned();
            chunks.push(Chunk { kind, text });
        }
    }
    chunks
}
