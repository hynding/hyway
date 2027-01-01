use super::NonnegativeFactorsOptions;
use crate::assertions::assert_at_least;
use crate::machine_learning::feature_count;
use crate::math::geometry::squared_distance;
use crate::math::linear_algebra::{matrix_product, transposed_matrix};
use crate::math::random::Rng;

/// Keeps a number of a factor from dividing by 0.
const LEAST_NUMBER: f64 = 1e-12;

/// Two matrices without a number below 0 whose product is nearly a third.
#[derive(Clone, Debug, PartialEq)]
pub struct NonnegativeFactors {
    /// How much of each part is in each row of the matrix.
    pub weights: Vec<Vec<f64>>,
    /// What the rows are put together from.
    pub parts: Vec<Vec<f64>>,
    /// The squared difference between the product and the matrix, added up.
    pub cost: f64,
}

impl NonnegativeFactors {
    /// Non-negative matrix factorization: takes the rows of a matrix apart into a few parts that only
    /// add up, by multiplicative updates from random factors; `getNonnegativeFactors` in hyway/core.
    /// Rows are often pictures, or counts of words.
    ///
    /// # Panics
    /// When the matrix is unusable (see [`feature_count`]) or has a number below 0 ("the matrix must
    /// have no number below 0"), or there are to be no parts ("part count must be a whole number of at
    /// least 1").
    pub fn new(
        matrix: &[Vec<f64>],
        options: NonnegativeFactorsOptions,
        rng: &mut impl Rng,
    ) -> Self {
        let column_count = feature_count(matrix);
        assert!(
            matrix.iter().flatten().all(|&value| value >= 0.0),
            "the matrix must have no number below 0"
        );
        assert_at_least(options.part_count, 1, "part count");
        let mut weights = random_matrix(matrix.len(), options.part_count, rng);
        let mut parts = random_matrix(options.part_count, column_count, rng);
        for _ in 0..options.round_count {
            let turned_weights = transposed_matrix(&weights);
            let weight_products = matrix_product(&turned_weights, &weights);
            let made = matrix_product(&weight_products, &parts);
            put_right(&mut parts, &matrix_product(&turned_weights, matrix), &made);
            let turned_parts = transposed_matrix(&parts);
            let part_products = matrix_product(&parts, &turned_parts);
            let made = matrix_product(&weights, &part_products);
            put_right(&mut weights, &matrix_product(matrix, &turned_parts), &made);
        }
        let product = matrix_product(&weights, &parts);
        let rows = product.iter().zip(matrix);
        let cost = rows.fold(0.0, |sum, (row, wanted)| {
            sum + squared_distance(row, wanted)
        });
        Self {
            weights,
            parts,
            cost,
        }
    }
}

fn random_matrix(row_count: usize, column_count: usize, rng: &mut impl Rng) -> Vec<Vec<f64>> {
    (0..row_count)
        .map(|_| (0..column_count).map(|_| rng.next_f64()).collect())
        .collect()
}

/// Takes each number of a factor times how much too low its part of the product is.
fn put_right(factor: &mut [Vec<f64>], wanted: &[Vec<f64>], made: &[Vec<f64>]) {
    let numbers = factor.iter_mut().flatten();
    let shares = wanted.iter().flatten().zip(made.iter().flatten());
    for (value, (wanted, made)) in numbers.zip(shares) {
        *value = *value * wanted / (made + LEAST_NUMBER);
    }
}
