use super::{AdaBoostOptions, AdaBoostVoter};
use crate::assertions::assert_at_least;
use crate::data_structures::arrays::highest_index;
use crate::machine_learning::decision_trees::{
    DecisionTree, DecisionTreeOptions, GiniCriterion, Growth,
};
use crate::machine_learning::TrainingSet;
use crate::math::count_as_number;
use crate::math::random::SeededRng;
use crate::math::statistics::mean;

/// A tree that is never wrong counts as wrong this often, so that its say stays a number.
const LEAST_ERROR: f64 = 1e-10;

/// Small trees that vote, each with a say as large as it is often right.
#[derive(Clone, Debug, PartialEq)]
pub struct AdaBoost<L> {
    /// The trees, in the order they were grown.
    pub voters: Vec<AdaBoostVoter<L>>,
}

impl<L: Clone + PartialEq> AdaBoost<L> {
    /// `AdaBoost` (SAMME, for two labels or more): grows small trees one after another, each minding
    /// most the samples that those before it got wrong; `getAdaBoost` in hyway/core. Stops early at
    /// a tree that is never wrong, or is no better than a guess.
    ///
    /// # Panics
    /// When the training set is unusable or `tree_count` is 0 ("tree count must be a whole number of
    /// at least 1").
    #[must_use]
    pub fn new(training_set: TrainingSet<'_, L>, options: AdaBoostOptions) -> Self {
        training_set.feature_count();
        assert_at_least(options.tree_count, 1, "tree count");
        // The weights add up to the number of samples, so that they start out whole.
        let mut criterion = GiniCriterion::new(training_set.labels);
        let odds_of_guess = count_as_number(criterion.labels.len()) - 1.0;
        let mut voters: Vec<AdaBoostVoter<L>> = Vec::new();
        while voters.len() < options.tree_count {
            let tree = grown_tree(training_set.samples, &criterion, options);
            let mistakes = mistakes_of(&tree, training_set, &criterion.weights);
            let error = mean(&mistakes);
            let is_guess = error >= 1.0 - 1.0 / (odds_of_guess + 1.0);
            if is_guess && !voters.is_empty() {
                break;
            }
            let odds = odds_of_guess * (1.0 - error) / error.max(LEAST_ERROR);
            let say = if is_guess { 1.0 } else { odds.ln() };
            voters.push(AdaBoostVoter { tree, say });
            if is_guess || error <= LEAST_ERROR {
                break;
            }
            raise_mistaken(&mut criterion.weights, &mistakes, odds);
        }
        Self { voters }
    }

    /// The label whose trees have the largest say together, the first voted for of equals;
    /// `getAdaBoostPrediction` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> &L {
        let mut labels: Vec<&L> = Vec::new();
        let mut says: Vec<f64> = Vec::new();
        for AdaBoostVoter { tree, say } in &self.voters {
            let label = tree.prediction(sample);
            if let Some(place) = labels.iter().position(|seen| *seen == label) {
                says[place] += say;
            } else {
                labels.push(label);
                says.push(*say);
            }
        }
        labels[highest_index(&says).expect("there is at least one tree")]
    }
}

fn grown_tree<L: Clone + PartialEq>(
    samples: &[Vec<f64>],
    criterion: &GiniCriterion<L>,
    options: AdaBoostOptions,
) -> DecisionTree<L> {
    let tree_options = DecisionTreeOptions {
        max_depth: options.max_depth,
        ..DecisionTreeOptions::default()
    };
    // Every feature is tried at each split, so nothing is drawn.
    let mut rng = SeededRng::new(0);
    Growth::new((samples, criterion), tree_options, &mut rng).tree()
}

/// The weight of each sample that the tree gets wrong, and 0 for the others.
fn mistakes_of<L: PartialEq>(
    tree: &DecisionTree<L>,
    training_set: TrainingSet<'_, L>,
    weights: &[f64],
) -> Vec<f64> {
    let labelled = training_set.samples.iter().zip(training_set.labels);
    let weighted = labelled.zip(weights);
    weighted
        .map(|((sample, label), &weight)| {
            if tree.prediction(sample) == label {
                0.0
            } else {
                weight
            }
        })
        .collect()
}

/// Makes the samples gotten wrong weigh `odds` times as much, then all of them as much as before.
fn raise_mistaken(weights: &mut [f64], mistakes: &[f64], odds: f64) {
    for (weight, &mistake) in weights.iter_mut().zip(mistakes) {
        if mistake > 0.0 {
            *weight *= odds;
        }
    }
    let middle = mean(weights);
    for weight in weights {
        *weight /= middle;
    }
}
