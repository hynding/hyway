use super::INDENT;
use crate::hyway::parsing::{depth, inner_lines};

/// A line of a block without its indent, with the lines indented under it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Line {
    pub text: String,
    pub inner: Vec<Line>,
}

impl Line {
    /// A line with nothing under it.
    pub fn alone(text: impl Into<String>) -> Self {
        Self {
            text: text.into(),
            inner: Vec::new(),
        }
    }
}

/// The lines of a block as a tree: a line holds the deeper lines after it, however deep they are.
pub fn line_tree(lines: &[&str]) -> Vec<Line> {
    let mut tree = Vec::new();
    let mut rest = lines;
    while let Some((line, after)) = rest.split_first() {
        let inner = inner_lines(after, depth(line));
        tree.push(Line {
            text: line.trim().to_owned(),
            inner: line_tree(inner),
        });
        rest = &after[inner.len()..];
    }
    tree
}

fn add_lines(tree: &[Line], level: usize, lines: &mut Vec<String>) {
    for Line { text, inner } in tree {
        lines.push(format!("{}{text}", INDENT.repeat(level)));
        add_lines(inner, level + 1, lines);
    }
}

/// The lines of a tree, each level four spaces deeper than the one above it.
pub fn tree_text(tree: &[Line]) -> String {
    let mut lines = Vec::new();
    add_lines(tree, 0, &mut lines);
    lines.join("\n")
}
