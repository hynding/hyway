/// How many spaces a line starts with.
pub fn depth(line: &str) -> usize {
    line.len() - line.trim_start_matches(' ').len()
}

/// The lines `lines` starts with that are indented deeper than `depth`.
pub fn inner_lines<'a, 't>(lines: &'a [&'t str], outer_depth: usize) -> &'a [&'t str] {
    let end = lines.iter().position(|line| depth(line) <= outer_depth);
    &lines[..end.unwrap_or(lines.len())]
}
