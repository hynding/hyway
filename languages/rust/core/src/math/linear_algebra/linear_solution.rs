use super::dot_product;

/// A pivot this small beside the largest number of the matrix counts as 0.
const LEAST_PIVOT: f64 = 1e-12;

/// The numbers that `matrix` turns into `constants`: one equation per row, one unknown per column.
/// `None` when they do not settle on one solution. Gaussian elimination with partial pivoting;
/// `getLinearSolution` in hyway/core.
///
/// # Panics
/// When the sizes differ, with "the matrix must have as many rows and columns as there are
/// constants".
#[must_use]
pub fn linear_solution(matrix: &[Vec<f64>], constants: &[f64]) -> Option<Vec<f64>> {
    let size = matrix.len();
    assert!(
        constants.len() == size && matrix.iter().all(|row| row.len() == size),
        "the matrix must have as many rows and columns as there are constants"
    );
    let numbers = matrix.iter().flatten();
    let least = numbers.fold(0.0_f64, |most, value| most.max(value.abs())) * LEAST_PIVOT;
    let mut rows: Vec<Vec<f64>> = matrix.to_vec();
    for (row, &constant) in rows.iter_mut().zip(constants) {
        row.push(constant);
    }
    for column in 0..size {
        let place = pivot_place(&rows, column);
        // Takes the row out and puts it back, so that the others keep their order.
        rows[column..=place].rotate_right(1);
        if rows[column][column].abs() <= least || rows[column][column].is_nan() {
            return None;
        }
        reduce_below(&mut rows, column);
    }
    Some(solution_of(&rows))
}

/// The row from `column` down with the largest number in that column, the first of equals.
fn pivot_place(rows: &[Vec<f64>], column: usize) -> usize {
    (column..rows.len()).fold(column, |best, place| {
        if rows[place][column].abs() > rows[best][column].abs() {
            place
        } else {
            best
        }
    })
}

/// Takes the pivot row out of each row below it, so often that the unknown of `column` is gone.
fn reduce_below(rows: &mut [Vec<f64>], column: usize) {
    let (done, rest) = rows.split_at_mut(column + 1);
    let pivot_row = &done[column];
    for row in rest {
        let factor = row[column] / pivot_row[column];
        for (value, pivot) in row.iter_mut().zip(pivot_row).skip(column + 1) {
            *value -= factor * pivot;
        }
    }
}

/// The unknowns of rows that each have one unknown more than the one below, from the last up.
fn solution_of(rows: &[Vec<f64>]) -> Vec<f64> {
    let size = rows.len();
    let mut solution = vec![0.0; size];
    for (place, row) in rows.iter().enumerate().rev() {
        let known = dot_product(&row[place + 1..size], &solution[place + 1..]);
        solution[place] = (row[size] - known) / row[place];
    }
    solution
}
