use super::share_impurity::share_impurity;
use super::split_criterion::SplitCriterion;
use super::split_sweep::SplitSweep;
use crate::data_structures::arrays::highest_index;
use crate::machine_learning::label_indices;

/// Splits that leave labels as unmixed as can be (Gini impurity), each sample counting for its
/// weight. A leaf has the label that weighs most, the first to appear in it of equals.
pub(crate) struct GiniCriterion<L> {
    /// The distinct labels, in order of first appearance.
    pub labels: Vec<L>,
    /// The place among them of each sample's label.
    places: Vec<usize>,
    /// The weight of each sample.
    pub weights: Vec<f64>,
}

impl<L: Clone + PartialEq> GiniCriterion<L> {
    /// The criterion for samples with these labels, which all weigh 1.
    pub(crate) fn new(labels: &[L]) -> Self {
        let (labels, places) = label_indices(labels);
        let weights = vec![1.0; places.len()];
        Self {
            labels,
            places,
            weights,
        }
    }

    /// The place and the weight of each label among the samples, in order of first appearance.
    fn tallies(&self, indices: &[usize]) -> Vec<(usize, f64)> {
        let mut rows: Vec<Option<usize>> = vec![None; self.labels.len()];
        let mut tallies: Vec<(usize, f64)> = Vec::new();
        for &index in indices {
            let label = self.places[index];
            let row = *rows[label].get_or_insert(tallies.len());
            if row == tallies.len() {
                tallies.push((label, 0.0));
            }
            tallies[row].1 += self.weights[index];
        }
        tallies
    }
}

impl<L: Clone + PartialEq> SplitCriterion for GiniCriterion<L> {
    type Label = L;

    fn label(&self, indices: &[usize]) -> L {
        let tallies = self.tallies(indices);
        let amounts: Vec<f64> = tallies.iter().map(|&(_, amount)| amount).collect();
        let heaviest = highest_index(&amounts).expect("a node always holds a sample");
        self.labels[tallies[heaviest].0].clone()
    }

    fn impurity(&self, indices: &[usize]) -> f64 {
        let tallies = self.tallies(indices);
        // One label is unmixed, whatever rounding makes of its share.
        if tallies.len() == 1 {
            return 0.0;
        }
        let amounts = tallies.iter().map(|&(_, amount)| amount);
        share_impurity(amounts.clone(), amounts.sum())
    }

    fn sweep(&self, indices: &[usize]) -> impl SplitSweep {
        let tallies = self.tallies(indices);
        let mut rows = vec![0; self.labels.len()];
        for (row, &(label, _)) in tallies.iter().enumerate() {
            rows[label] = row;
        }
        let above: Vec<f64> = tallies.iter().map(|&(_, amount)| amount).collect();
        GiniSweep {
            criterion: self,
            rows,
            below: vec![0.0; above.len()],
            total: above.iter().sum(),
            above,
            total_below: 0.0,
        }
    }
}

/// A sweep that measures Gini impurity.
struct GiniSweep<'a, L> {
    criterion: &'a GiniCriterion<L>,
    /// The place in `above` and `below` of each label.
    rows: Vec<usize>,
    above: Vec<f64>,
    below: Vec<f64>,
    total: f64,
    total_below: f64,
}

impl<L> SplitSweep for GiniSweep<'_, L> {
    fn move_below(&mut self, index: usize) {
        let row = self.rows[self.criterion.places[index]];
        let weight = self.criterion.weights[index];
        self.above[row] -= weight;
        self.below[row] += weight;
        self.total_below += weight;
    }

    fn impurity(&self) -> f64 {
        let total_above = self.total - self.total_below;
        let below = share_impurity(self.below.iter().copied(), self.total_below);
        let above = share_impurity(self.above.iter().copied(), total_above);
        (self.total_below * below + total_above * above) / self.total
    }
}
