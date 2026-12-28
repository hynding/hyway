use super::{grid_item, replaced_grid_items, GridPoint};

/// The rows with the items at two points in each other's place.
///
/// # Panics
/// When a point is outside the rows.
#[must_use]
pub fn swapped_grid_items<T: Copy>(
    rows: &[Vec<T>],
    first: GridPoint,
    second: GridPoint,
) -> Vec<Vec<T>> {
    let items = [grid_item(rows, second), grid_item(rows, first)];
    replaced_grid_items(rows, &[first, second], &items)
}
