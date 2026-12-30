use super::{
    aligned_tables, formatted_fields, formatted_logic, formatted_scenario, formatted_steps,
    line_tree, tree_text, Chunk, ChunkKind, Line,
};

/// The labels a heading over the block may say already.
const LABELS: [&str; 6] = [
    "Shape:",
    "Fields:",
    "Choices:",
    "Layout:",
    "Steps",
    "Sentences",
];

/// The lines of a block without a label at its start.
fn unlabelled(mut lines: Vec<Line>) -> Vec<Line> {
    let is_label = |first: &Line| LABELS.contains(&first.text.as_str());
    if !lines.first().is_some_and(is_label) {
        return lines;
    }
    let mut unlabelled = lines.remove(0).inner;
    unlabelled.append(&mut lines);
    unlabelled
}

fn labelled_steps(lines: Vec<Line>, item_kind: &str) -> Vec<Line> {
    let steps = formatted_steps(unlabelled(lines));
    if item_kind.is_empty() {
        return steps;
    }
    // A wrapping has no heading over its steps.
    vec![Line {
        text: "Steps".to_owned(),
        inner: steps,
    }]
}

/// A chunk of a block as `hyway format` writes it; `item_kind` is that of the item it is in, or "".
pub fn formatted_chunk(Chunk { kind, text }: Chunk, item_kind: &str) -> String {
    let lines: Vec<&str> = text.split('\n').collect();
    let tree = || line_tree(&lines);
    match kind {
        ChunkKind::Native | ChunkKind::Unknown => text,
        ChunkKind::Scenario => formatted_scenario(&text),
        ChunkKind::Logic => formatted_logic(&lines),
        ChunkKind::Fields => tree_text(&formatted_fields(unlabelled(tree()), item_kind)),
        ChunkKind::Steps => tree_text(&labelled_steps(tree(), item_kind)),
        ChunkKind::Settings => tree_text(&aligned_tables(&unlabelled(tree()))),
        ChunkKind::Wraps => tree_text(&tree()),
    }
}
