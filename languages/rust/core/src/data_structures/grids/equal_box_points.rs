use super::equal_box_corners::equal_box_corners;
use super::{matching_points, GridPoint, GridSize};

/// The points in a box of one of the sizes that holds the same item in every cell, each once,
/// row by row from the top left. A run of items in a row or column is a box one cell wide.
///
/// # Panics
/// When a box has no cells, with "a box must be at least 1 by 1".
#[must_use]
pub fn equal_box_points<T: PartialEq>(rows: &[Vec<T>], sizes: &[GridSize]) -> Vec<GridPoint> {
    let mut marks: Vec<Vec<bool>> = rows.iter().map(|row| vec![false; row.len()]).collect();
    for &size in sizes {
        for (x, y) in equal_box_corners(rows, size) {
            for line in &mut marks[y..y + size.height] {
                line[x..x + size.width].fill(true);
            }
        }
    }
    matching_points(&marks, |is_marked| is_marked)
}
