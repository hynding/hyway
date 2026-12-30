/// Reads a table of `| cell | cell |` lines: the cells of each row, its header first.
pub fn parsed_rows(lines: &[&str]) -> Vec<Vec<String>> {
    lines
        .iter()
        .map(|line| {
            let row = line.trim();
            let row = row.strip_prefix('|').unwrap_or(row);
            let row = row.strip_suffix('|').unwrap_or(row);
            row.split('|').map(|cell| cell.trim().to_owned()).collect()
        })
        .collect()
}
