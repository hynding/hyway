/// The sums of the numbers at each place of two matrices of one size; `getMatrixSum` in hyway/core.
///
/// # Panics
/// When their sizes differ, with "matrices must have the same size".
#[must_use]
pub fn matrix_sum(matrix: &[Vec<f64>], other_matrix: &[Vec<f64>]) -> Vec<Vec<f64>> {
    let mut rows = matrix.iter().zip(other_matrix);
    assert!(
        matrix.len() == other_matrix.len() && rows.all(|(row, other)| row.len() == other.len()),
        "matrices must have the same size"
    );
    let sum_of = |(row, other): (&Vec<f64>, &Vec<f64>)| {
        let pairs = row.iter().zip(other);
        pairs.map(|(value, other)| value + other).collect()
    };
    matrix.iter().zip(other_matrix).map(sum_of).collect()
}
