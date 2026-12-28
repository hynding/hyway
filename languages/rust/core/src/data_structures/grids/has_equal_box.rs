use super::equal_box_corners::equal_box_corners;
use super::GridSize;

/// Whether some box of one of the sizes holds the same item in every cell. A run of items in a
/// row or column is a box one cell wide.
///
/// # Panics
/// When a box has no cells, with "a box must be at least 1 by 1".
#[must_use]
pub fn has_equal_box<T: PartialEq>(rows: &[Vec<T>], sizes: &[GridSize]) -> bool {
    let mut boxes = sizes.iter().flat_map(|&size| equal_box_corners(rows, size));
    boxes.next().is_some()
}
