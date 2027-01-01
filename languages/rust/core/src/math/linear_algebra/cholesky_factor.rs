use super::dot_product;

/// The matrix with nothing above its diagonal that makes `matrix` when it is multiplied by its own
/// transposed matrix: a square root of a kind; `getCholeskyFactor` in hyway/core. Row by row, each up
/// to its diagonal. `None` unless the matrix is symmetric, which is not checked, and positive
/// definite, as covariances are.
///
/// # Panics
/// When a row ends before the diagonal.
#[must_use]
pub fn cholesky_factor(matrix: &[Vec<f64>]) -> Option<Vec<Vec<f64>>> {
    let mut rows: Vec<Vec<f64>> = Vec::with_capacity(matrix.len());
    for (place, given) in matrix.iter().enumerate() {
        let mut row = Vec::with_capacity(place + 1);
        for (column, other) in rows.iter().enumerate() {
            let known = dot_product(&row, &other[..column]);
            row.push((given[column] - known) / other[column]);
        }
        let square = given[place] - dot_product(&row, &row);
        if square <= 0.0 || square.is_nan() {
            return None;
        }
        row.push(square.sqrt());
        rows.push(row);
    }
    Some(rows)
}
