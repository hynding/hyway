use super::{GridPoint, GridSize};

/// Every point of a grid of `size`, row by row from the top left.
///
/// # Panics
/// When a side of the grid does not fit in an `i32`, as a point's fields are.
#[must_use]
pub fn grid_points(size: GridSize) -> Vec<GridPoint> {
    let end = |cells: usize| i32::try_from(cells).expect("the grid's sides fit in an i32");
    let (width, height) = (end(size.width), end(size.height));
    (0..height)
        .flat_map(|y| (0..width).map(move |x| GridPoint { x, y }))
        .collect()
}
