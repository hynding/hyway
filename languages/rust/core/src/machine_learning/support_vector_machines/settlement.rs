use super::SupportVectorOptions;

/// The least two samples count as apart, so that no step divides by 0.
const LEAST_DISTANCE: f64 = 1e-12;

/// A sample while the machine learns: weights of the first label go from 0 up, of the second down.
#[derive(Clone, Copy, Debug)]
pub(super) struct Pull {
    pub weight: f64,
    pub low: f64,
    pub high: f64,
    /// How far the score, without the bias, falls short of the sample's own side: 1 or -1.
    pub shortfall: f64,
}

/// Shifts weight between the worst pair, over and over, until one bias fits all. Gives that bias.
pub(super) fn settle(
    pulls: &mut [Pull],
    likenesses: &[Vec<f64>],
    options: SupportVectorOptions,
) -> f64 {
    let mut steps = 0..options.max_steps;
    loop {
        let (raised, lowered) = worst_pair(pulls);
        let (up, down) = (pulls[raised], pulls[lowered]);
        let gap = up.shortfall - down.shortfall;
        if gap <= options.tolerance || steps.next().is_none() {
            return f64::midpoint(up.shortfall, down.shortfall);
        }
        let (rows, other_rows) = (&likenesses[raised], &likenesses[lowered]);
        let distance = rows[raised] + other_rows[lowered] - 2.0 * rows[lowered];
        let shift = (gap / distance.max(LEAST_DISTANCE))
            .min(up.high - up.weight)
            .min(down.weight - down.low);
        pulls[raised].weight += shift;
        pulls[lowered].weight -= shift;
        for (pull, (likeness, other)) in pulls.iter_mut().zip(rows.iter().zip(other_rows)) {
            pull.shortfall -= shift * (likeness - other);
        }
    }
}

/// The pair whose weights are furthest from fitting one bias: one to raise and one to lower.
fn worst_pair(pulls: &[Pull]) -> (usize, usize) {
    let mut raised = (0, f64::NEG_INFINITY);
    let mut lowered = (0, f64::INFINITY);
    for (index, pull) in pulls.iter().enumerate() {
        if pull.weight < pull.high && pull.shortfall > raised.1 {
            raised = (index, pull.shortfall);
        }
        if pull.weight > pull.low && pull.shortfall < lowered.1 {
            lowered = (index, pull.shortfall);
        }
    }
    (raised.0, lowered.0)
}
