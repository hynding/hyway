/// The product of two matrices: a row per row of the first, a column per column of the second;
/// `getMatrixProduct` in hyway/core.
///
/// # Panics
/// When they do not fit, with "the first matrix must have as many columns as the second has rows".
#[must_use]
pub fn matrix_product(matrix: &[Vec<f64>], other_matrix: &[Vec<f64>]) -> Vec<Vec<f64>> {
    assert!(
        matrix.iter().all(|row| row.len() == other_matrix.len()),
        "the first matrix must have as many columns as the second has rows"
    );
    let column_count = other_matrix.first().map_or(0, Vec::len);
    let product_row = |row: &Vec<f64>| {
        let mut product = vec![0.0; column_count];
        // Goes along the second matrix's rows, which lie together in memory.
        for (factor, other_row) in row.iter().zip(other_matrix) {
            for (sum, value) in product.iter_mut().zip(other_row) {
                *sum += factor * value;
            }
        }
        product
    };
    matrix.iter().map(product_row).collect()
}
