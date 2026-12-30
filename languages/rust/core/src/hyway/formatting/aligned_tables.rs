use super::Line;
use crate::hyway::parsing::parsed_rows;

fn is_row(Line { text, inner }: &Line) -> bool {
    inner.is_empty() && text.len() > 1 && text.starts_with('|') && text.ends_with('|')
}

fn width(cell: &str) -> usize {
    cell.chars().count()
}

/// The rows of one table with their cells padded; as they are when they differ in how many they have.
fn aligned_rows(rows: &[Line]) -> Vec<Line> {
    let texts: Vec<&str> = rows.iter().map(|row| row.text.as_str()).collect();
    let cells = parsed_rows(&texts);
    let count = cells.first().map_or(0, Vec::len);
    if cells.iter().any(|row| row.len() != count) {
        return rows.to_vec();
    }
    let mut widths = vec![0; count];
    for row in &cells {
        for (widest, cell) in widths.iter_mut().zip(row) {
            *widest = width(cell).max(*widest);
        }
    }
    let aligned = cells.iter().map(|row| {
        let padded = row.iter().zip(&widths);
        let padded = padded.map(|(cell, widest)| format!("{cell:<widest$}"));
        let padded: Vec<String> = padded.collect();
        Line::alone(format!("| {} |", padded.join(" | ")))
    });
    aligned.collect()
}

/// The lines of a tree with the bars of each table, at any level, under one another.
pub fn aligned_tables(lines: &[Line]) -> Vec<Line> {
    let runs = lines.chunk_by(|line, next| is_row(line) == is_row(next));
    let aligned = runs.flat_map(|run| {
        if run.first().is_some_and(is_row) {
            return aligned_rows(run);
        }
        let lines = run.iter().map(|Line { text, inner }| Line {
            text: text.clone(),
            inner: aligned_tables(inner),
        });
        lines.collect()
    });
    aligned.collect()
}
