use hyway_core::machine_learning::decision_trees::TrainingSet;
use hyway_core::machine_learning::isolation_forests::{IsolationForest, IsolationForestOptions};
use hyway_core::machine_learning::random_forests::{RandomForest, RandomForestOptions};
use hyway_core::math::random::Rng;

use crate::constants::{ISOLATION_TREE_COUNT, SHEPHERD_TREE_COUNT, STRAY_SCORE};
use crate::{Critter, Kind, ShepherdGuess};

/// What the shepherd says the critter is. An isolation forest grown on the penned critters and this
/// one scores how unusual it looks; at `STRAY_SCORE` or above it is a stray. (Growing on the
/// critter too lets splits fall between it and the herds, which is what isolates a stray quickly.)
/// Otherwise a random forest grown on the penned critters and their pens picks the pen.
pub fn shepherd_guess(pens: &[Critter], features: &[f64], rng: &mut impl Rng) -> ShepherdGuess {
    let mut samples: Vec<Vec<f64>> = pens
        .iter()
        .map(|critter| critter.features.clone())
        .collect();
    samples.push(features.to_vec());
    let isolation_options = IsolationForestOptions {
        tree_count: ISOLATION_TREE_COUNT,
        ..IsolationForestOptions::default()
    };
    let anomaly_score =
        IsolationForest::new(&samples, isolation_options, rng).anomaly_score(features);
    if anomaly_score >= STRAY_SCORE {
        return ShepherdGuess {
            choice: Kind::Stray,
            anomaly_score,
        };
    }
    samples.pop();
    let labels: Vec<Kind> = pens.iter().map(|critter| critter.kind).collect();
    let training_set = TrainingSet {
        samples: &samples,
        labels: &labels,
    };
    let forest_options = RandomForestOptions {
        tree_count: SHEPHERD_TREE_COUNT,
        ..RandomForestOptions::default()
    };
    let forest = RandomForest::new(training_set, forest_options, rng);
    ShepherdGuess {
        choice: *forest.prediction(features),
        anomaly_score,
    }
}
