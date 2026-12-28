use super::{has_equal_box, GridSize};

/// A column and a row.
type Cell = (usize, usize);

/// Whether swapping some two items that share an edge leaves a box of one of the sizes with the
/// same item in every cell, as `has_equal_box` finds them.
///
/// # Panics
/// When a box has no cells, with "a box must be at least 1 by 1".
#[must_use]
pub fn has_equal_box_swap<T: Copy + PartialEq>(rows: &[Vec<T>], sizes: &[GridSize]) -> bool {
    // A box that is there already outlasts a swap of two of its own items, so any swap will do.
    let has_box = has_equal_box(rows, sizes);
    let columns = rows.first().map_or(0, Vec::len);
    let mut tried = rows.to_vec();
    let mut cells = (0..rows.len()).flat_map(|y| (0..columns).map(move |x| (x, y)));
    cells.any(|(x, y)| {
        let mut besides = [(x + 1, y), (x, y + 1)].into_iter();
        besides.any(|other| {
            other.0 < columns
                && other.1 < rows.len()
                && (has_box || is_making_box(&mut tried, [(x, y), other], sizes))
        })
    })
}

/// Swaps two items, looks only at the boxes that they can have changed, and swaps them back.
fn is_making_box<T: Copy + PartialEq>(
    rows: &mut [Vec<T>],
    [first, second]: [Cell; 2],
    sizes: &[GridSize],
) -> bool {
    let items = [rows[first.1][first.0], rows[second.1][second.0]];
    if items[0] == items[1] {
        return false;
    }
    rows[first.1][first.0] = items[1];
    rows[second.1][second.0] = items[0];
    let is_made = sizes
        .iter()
        .any(|&size| is_in_equal_box(rows, first, size) || is_in_equal_box(rows, second, size));
    rows[first.1][first.0] = items[0];
    rows[second.1][second.0] = items[1];
    is_made
}

/// Whether some box of `size` with the cell in it holds the same item in every cell.
fn is_in_equal_box<T: PartialEq>(rows: &[Vec<T>], (x, y): Cell, size: GridSize) -> bool {
    let GridSize { width, height } = size;
    let item = &rows[y][x];
    let mut tops = (y + 1).saturating_sub(height)..=y;
    tops.any(|top| {
        let mut lefts = (x + 1).saturating_sub(width)..=x;
        let Some(lines) = rows.get(top..top + height) else {
            return false;
        };
        lefts.any(|left| {
            let mut spans = lines.iter().map(|line| line.get(left..left + width));
            spans.all(|span| span.is_some_and(|items| items.iter().all(|other| other == item)))
        })
    })
}
