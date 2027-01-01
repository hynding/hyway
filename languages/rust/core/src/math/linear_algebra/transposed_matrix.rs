/// The matrix with its rows as columns; `getTransposedMatrix` in hyway/core.
///
/// # Panics
/// When a row is shorter than the first.
#[must_use]
pub fn transposed_matrix(matrix: &[Vec<f64>]) -> Vec<Vec<f64>> {
    let column_count = matrix.first().map_or(0, Vec::len);
    (0..column_count)
        .map(|column| matrix.iter().map(|row| row[column]).collect())
        .collect()
}
