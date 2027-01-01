use super::Eigenpair;
use crate::data_structures::arrays::highest_index;

/// More than enough: a matrix of hundreds of rows settles in about ten.
const MAX_SWEEPS: usize = 50;
/// A number this small beside the largest of the matrix counts as 0.
const LEAST_SHARE: f64 = 1e-15;
/// How unequal two mirrored numbers may be, beside the largest of the matrix, for rounding's sake.
const SYMMETRY_TOLERANCE: f64 = 1e-9;

/// The eigenvalues of a symmetric matrix and the eigenvector of each, the highest value first. The
/// vectors stand at right angles. Found by Jacobi's method: turning two rows at a time;
/// `getSymmetricEigenpairs` in hyway/core.
///
/// # Panics
/// When the matrix is not symmetric, with "the matrix must be symmetric".
#[must_use]
pub fn symmetric_eigenpairs(matrix: &[Vec<f64>]) -> Vec<Eigenpair> {
    let numbers = matrix.iter().flatten();
    let scale = numbers.fold(0.0_f64, |most, value| most.max(value.abs()));
    assert!(
        is_symmetric(matrix, scale * SYMMETRY_TOLERANCE),
        "the matrix must be symmetric"
    );
    let mut rows = matrix.to_vec();
    let mut vectors = vec![vec![0.0; rows.len()]; rows.len()];
    for (place, vector) in vectors.iter_mut().enumerate() {
        vector[place] = 1.0;
    }
    for _ in 0..MAX_SWEEPS {
        if !sweep(&mut rows, &mut vectors, scale * LEAST_SHARE) {
            break;
        }
    }
    let placed = vectors.into_iter().enumerate();
    let mut pairs: Vec<Eigenpair> = placed
        .map(|(place, vector)| Eigenpair {
            value: rows[place][place],
            vector: upright(vector),
        })
        .collect();
    pairs.sort_by(|pair, other| other.value.total_cmp(&pair.value));
    pairs
}

fn is_symmetric(matrix: &[Vec<f64>], tolerance: f64) -> bool {
    let size = matrix.len();
    let is_mirrored =
        |(row, column): (usize, usize)| (matrix[row][column] - matrix[column][row]).abs();
    matrix.iter().all(|row| row.len() == size)
        && (0..size)
            .flat_map(|row| (0..row).map(move |column| (row, column)))
            .all(|place| is_mirrored(place) <= tolerance)
}

/// An angle, by its cosine and sine.
#[derive(Clone, Copy)]
struct Rotation {
    cos: f64,
    sin: f64,
}

impl Rotation {
    /// The turn that takes `link`, the number two rows share, to 0.
    fn removing(link: f64, one: f64, other: f64) -> Self {
        let slope = (other - one) / (2.0 * link);
        let side = if slope >= 0.0 { 1.0 } else { -1.0 };
        let tangent = side / (slope.abs() + slope.hypot(1.0));
        let cos = 1.0 / tangent.hypot(1.0);
        Self {
            cos,
            sin: tangent * cos,
        }
    }

    fn turn(self, one: &mut f64, other: &mut f64) {
        let (before, other_before) = (*one, *other);
        *one = self.cos * before - self.sin * other_before;
        *other = self.sin * before + self.cos * other_before;
    }

    /// Turns the numbers that two rows have in each column; `first` comes before `second`.
    fn turn_rows(self, rows: &mut [Vec<f64>], (first, second): (usize, usize)) {
        let (before, after) = rows.split_at_mut(second);
        for (one, other) in before[first].iter_mut().zip(&mut after[0]) {
            self.turn(one, other);
        }
    }

    /// Turns the numbers that two columns have in each row; `first` comes before `second`.
    fn turn_columns(self, rows: &mut [Vec<f64>], (first, second): (usize, usize)) {
        for row in rows {
            let (before, after) = row.split_at_mut(second);
            self.turn(&mut before[first], &mut after[0]);
        }
    }
}

/// Takes each number off the diagonal to 0 once. Gives whether any was still above `least`.
fn sweep(rows: &mut [Vec<f64>], vectors: &mut [Vec<f64>], least: f64) -> bool {
    let size = rows.len();
    let mut has_turned = false;
    for pair in (0..size).flat_map(|first| (first + 1..size).map(move |second| (first, second))) {
        let (first, second) = pair;
        let link = rows[first][second];
        if link.abs() <= least {
            continue;
        }
        let rotation = Rotation::removing(link, rows[first][first], rows[second][second]);
        rotation.turn_rows(rows, pair);
        rotation.turn_columns(rows, pair);
        rotation.turn_rows(vectors, pair);
        has_turned = true;
    }
    has_turned
}

/// The vector, or its opposite when its largest number is below 0.
fn upright(mut vector: Vec<f64>) -> Vec<f64> {
    let sizes: Vec<f64> = vector.iter().map(|value| value.abs()).collect();
    if highest_index(&sizes).is_some_and(|largest| vector[largest] < 0.0) {
        for value in &mut vector {
            *value = -*value;
        }
    }
    vector
}
