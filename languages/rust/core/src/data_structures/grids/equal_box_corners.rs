use super::GridSize;

/// The column and row of the top left cell of each box of `size` in `rows` that holds the same
/// item in every cell, row by row.
///
/// # Panics
/// When the box has no cells, with "a box must be at least 1 by 1".
pub(super) fn equal_box_corners<T: PartialEq>(
    rows: &[Vec<T>],
    size: GridSize,
) -> impl Iterator<Item = (usize, usize)> + '_ {
    let GridSize { width, height } = size;
    assert!(width >= 1 && height >= 1, "a box must be at least 1 by 1");
    let columns = rows.first().map_or(0, Vec::len);
    let corners = (0..(rows.len() + 1).saturating_sub(height))
        .flat_map(move |y| (0..(columns + 1).saturating_sub(width)).map(move |x| (x, y)));
    corners.filter(move |&(x, y)| {
        let item = &rows[y][x];
        let mut lines = rows[y..y + height].iter().map(|row| &row[x..x + width]);
        lines.all(|line| line.iter().all(|other| other == item))
    })
}
