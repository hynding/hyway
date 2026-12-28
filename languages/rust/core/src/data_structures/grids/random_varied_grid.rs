use super::{GridSize, VariedGridPlan};
use crate::data_structures::arrays::random_item;
use crate::math::random::Rng;

/// Whether `kind` in the next cell of the last row would fill a box that ends there with the
/// cells before it.
fn is_completing_box(rows: &[Vec<usize>], kind: usize, size: GridSize) -> bool {
    let GridSize { width, height } = size;
    let (last, above) = rows.split_last().expect("the row being filled");
    let end = last.len() + 1;
    if end < width || rows.len() < height {
        return false;
    }
    let start = end - width;
    let mut lines = above[rows.len() - height..]
        .iter()
        .map(|row| &row[start..end])
        .chain([&last[start..]]);
    lines.all(|line| line.iter().all(|&other| other == kind))
}

/// A grid of random numbers in which no box of the plan holds one number in every cell, filled
/// row by row.
///
/// # Panics
/// When a cell is left with no number to take, with "every kind would fill a box".
pub fn random_varied_grid(plan: &VariedGridPlan, rng: &mut impl Rng) -> Vec<Vec<usize>> {
    let VariedGridPlan { size, kinds, boxes } = plan;
    let mut rows: Vec<Vec<usize>> = Vec::with_capacity(size.height);
    for y in 0..size.height {
        rows.push(Vec::with_capacity(size.width));
        for _ in 0..size.width {
            let is_free = |&kind: &usize| {
                !boxes
                    .iter()
                    .any(|&cells| is_completing_box(&rows, kind, cells))
            };
            let free: Vec<usize> = (0..*kinds).filter(is_free).collect();
            let picked = *random_item(&free, rng).expect("every kind would fill a box");
            rows[y].push(picked);
        }
    }
    rows
}
