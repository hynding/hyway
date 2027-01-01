use super::split_criterion::SplitCriterion;
use super::split_sweep::SplitSweep;
use crate::math::count_as_number;
use crate::math::statistics::{mean, variance};

/// Splits that leave numbers as close together as can be (variance). A leaf has their mean.
pub(crate) struct VarianceCriterion<'a> {
    /// The number of each sample.
    pub labels: &'a [f64],
}

impl VarianceCriterion<'_> {
    fn own_labels(&self, indices: &[usize]) -> Vec<f64> {
        indices.iter().map(|&index| self.labels[index]).collect()
    }
}

impl SplitCriterion for VarianceCriterion<'_> {
    type Label = f64;

    fn label(&self, indices: &[usize]) -> f64 {
        mean(&self.own_labels(indices))
    }

    fn impurity(&self, indices: &[usize]) -> f64 {
        let own = self.own_labels(indices);
        // Rounding can put the mean of equal numbers beside them.
        if own
            .windows(2)
            .all(|pair| pair[0].total_cmp(&pair[1]).is_eq())
        {
            return 0.0;
        }
        variance(&own)
    }

    fn sweep(&self, indices: &[usize]) -> impl SplitSweep {
        let own = self.own_labels(indices);
        let count = count_as_number(own.len());
        VarianceSweep {
            labels: self.labels,
            mean: mean(&own),
            squares: variance(&own) * count,
            count,
            count_below: 0.0,
            sum_below: 0.0,
        }
    }
}

/// A sweep that measures variance.
struct VarianceSweep<'a> {
    labels: &'a [f64],
    mean: f64,
    /// The squared distances of all the numbers from their mean, added up.
    squares: f64,
    count: f64,
    count_below: f64,
    /// The distances from the mean of the numbers below, added up.
    sum_below: f64,
}

impl SplitSweep for VarianceSweep<'_> {
    fn move_below(&mut self, index: usize) {
        self.count_below += 1.0;
        self.sum_below += self.labels[index] - self.mean;
    }

    fn impurity(&self) -> f64 {
        // Measured from the mean, the two sides add up to 0, so one sum tells both.
        let sides = 1.0 / self.count_below + 1.0 / (self.count - self.count_below);
        let apart = self.sum_below * self.sum_below * sides;
        (self.squares - apart).max(0.0) / self.count
    }
}
