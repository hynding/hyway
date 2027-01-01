//! Whether a slope is the one of a cost, by measuring it.

const STEP: f64 = 1e-5;
const NEARNESS: f64 = 1e-6;

/// Whether a gradient is what the cost changes by when one number of the point changes a little.
pub fn is_steep_as(gradient: &[f64], cost: impl Fn(&[f64]) -> f64, point: &[f64]) -> bool {
    let cost_of_moved = |index: usize, change: f64| {
        let mut moved = point.to_vec();
        moved[index] += change;
        cost(&moved)
    };
    let mut slopes = gradient.iter().enumerate();
    gradient.len() == point.len()
        && slopes.all(|(index, slope)| {
            let change = cost_of_moved(index, STEP) - cost_of_moved(index, -STEP);
            (change / (2.0 * STEP) - slope).abs() < NEARNESS
        })
}
