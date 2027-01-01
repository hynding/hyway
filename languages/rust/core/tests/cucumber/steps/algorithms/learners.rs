//! Every way to learn, by its canonical name.

use hyway_core::machine_learning::boosting::{
    AdaBoost, AdaBoostOptions, GradientBoosting, GradientBoostingOptions,
};
use hyway_core::machine_learning::decision_trees::{regression_tree, DecisionTreeOptions};
use hyway_core::machine_learning::linear_models::{
    linear_regression, LogisticRegression, LogisticRegressionOptions,
};
use hyway_core::machine_learning::naive_bayes::NaiveBayes;
use hyway_core::machine_learning::nearest_neighbours::nearest_neighbour_prediction;
use hyway_core::machine_learning::support_vector_machines::{
    radial_kernel, SupportVectorMachine, SupportVectorOptions,
};
use hyway_core::machine_learning::TrainingSet;
use hyway_core::math::linear_algebra::dot_product;
use hyway_core::math::random::SeededRng;
use hyway_core::optimization::descent::GradientDescentOptions;

use super::parsing::{numbers_text, rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::tree_text;

/// What a scenario asks of a model, as text.
#[derive(Default)]
pub struct Learnt {
    pub model: String,
    pub predictions: Vec<String>,
    pub probabilities: Vec<Vec<f64>>,
}

/// What a method learns from, the options it is given and the samples it predicts.
#[derive(Clone, Copy)]
pub struct Lesson<'a> {
    pub samples: &'a [Vec<f64>],
    pub labels: &'a [String],
    pub options: &'a NumberOptions<'a>,
    pub to_predict: &'a [Vec<f64>],
}

impl Lesson<'_> {
    fn training_set(&self) -> TrainingSet<'_, String> {
        TrainingSet {
            samples: self.samples,
            labels: self.labels,
        }
    }

    fn number_labels(&self) -> Vec<f64> {
        let labels = self.labels.iter();
        labels.map(|label| label.parse().unwrap_or(0.0)).collect()
    }

    fn predict<T>(&self, prediction: impl Fn(&[f64]) -> T) -> Vec<T> {
        let samples = self.to_predict.iter();
        samples.map(|sample| prediction(sample)).collect()
    }
}

/// Learns by the method called `method`.
pub fn learn(method: &str, lesson: Lesson<'_>) -> Learnt {
    match method {
        "linear regression" => by_linear_regression(lesson),
        "logistic regression" => by_logistic_regression(lesson),
        "support vector machine" => match lesson.options.given_number("width") {
            Some(width) => by_support_vector_machine(lesson, radial_kernel(width)),
            None => by_support_vector_machine(lesson, dot_product),
        },
        "nearest neighbours" => by_nearest_neighbours(lesson),
        "naive bayes" => by_naive_bayes(lesson),
        "regression tree" => by_regression_tree(lesson),
        "ada boost" => by_ada_boost(lesson),
        "gradient boosting" => by_gradient_boosting(lesson),
        other => panic!("unknown method {other:?}"),
    }
}

fn by_linear_regression(lesson: Lesson<'_>) -> Learnt {
    let training_set = TrainingSet {
        samples: lesson.samples,
        labels: &lesson.number_labels(),
    };
    let model = linear_regression(training_set, lesson.options.number("ridge", 0.0));
    let (weights, bias) = (numbers_text(&model.weights), rounded_text(model.bias));
    Learnt {
        model: format!("weights {weights} bias {bias}"),
        predictions: lesson.predict(|sample| rounded_text(model.prediction(sample))),
        ..Learnt::default()
    }
}

fn by_logistic_regression(lesson: Lesson<'_>) -> Learnt {
    let defaults = GradientDescentOptions::default();
    let options = LogisticRegressionOptions {
        descent: GradientDescentOptions {
            learning_rate: lesson
                .options
                .number("learning rate", defaults.learning_rate),
            max_steps: lesson.options.count("max steps", defaults.max_steps),
            ..defaults
        },
        penalty: lesson.options.number("penalty", 0.0),
    };
    let regression = LogisticRegression::new(lesson.training_set(), options);
    Learnt {
        predictions: lesson.predict(|sample| regression.prediction(sample).clone()),
        probabilities: lesson.predict(|sample| regression.probabilities(sample)),
        ..Learnt::default()
    }
}

fn by_support_vector_machine(lesson: Lesson<'_>, kernel: impl Fn(&[f64], &[f64]) -> f64) -> Learnt {
    let defaults = SupportVectorOptions::default();
    let options = SupportVectorOptions {
        penalty: lesson.options.number("penalty", defaults.penalty),
        ..defaults
    };
    let machine = SupportVectorMachine::new(lesson.training_set(), options, kernel);
    let mut parts: Vec<String> = machine
        .vectors
        .iter()
        .map(|vector| {
            let weight = rounded_text(vector.weight);
            format!("{} x {weight}", numbers_text(&vector.sample))
        })
        .collect();
    parts.push(format!("bias {}", rounded_text(machine.bias)));
    Learnt {
        model: parts.join("; "),
        predictions: lesson.predict(|sample| machine.prediction(sample).clone()),
        ..Learnt::default()
    }
}

fn by_nearest_neighbours(lesson: Lesson<'_>) -> Learnt {
    let count = lesson.options.count("count", 1);
    let set = lesson.training_set();
    Learnt {
        predictions: lesson
            .predict(|sample| nearest_neighbour_prediction(set, sample, count).clone()),
        ..Learnt::default()
    }
}

fn by_naive_bayes(lesson: Lesson<'_>) -> Learnt {
    let bayes = NaiveBayes::new(lesson.training_set());
    Learnt {
        predictions: lesson.predict(|sample| bayes.prediction(sample).clone()),
        probabilities: lesson.predict(|sample| bayes.probabilities(sample)),
        ..Learnt::default()
    }
}

fn by_regression_tree(lesson: Lesson<'_>) -> Learnt {
    let defaults = DecisionTreeOptions::default();
    let options = DecisionTreeOptions {
        max_depth: lesson.options.count("max depth", defaults.max_depth),
        ..defaults
    };
    let training_set = TrainingSet {
        samples: lesson.samples,
        labels: &lesson.number_labels(),
    };
    let tree = regression_tree(training_set, options, &mut SeededRng::new(0));
    Learnt {
        model: tree_text(&tree),
        predictions: lesson.predict(|sample| rounded_text(*tree.prediction(sample))),
        ..Learnt::default()
    }
}

fn by_ada_boost(lesson: Lesson<'_>) -> Learnt {
    let defaults = AdaBoostOptions::default();
    let options = AdaBoostOptions {
        tree_count: lesson.options.count("tree count", defaults.tree_count),
        ..defaults
    };
    let boost = AdaBoost::new(lesson.training_set(), options);
    let voters: Vec<String> = boost
        .voters
        .iter()
        .map(|voter| format!("{} x {}", tree_text(&voter.tree), rounded_text(voter.say)))
        .collect();
    Learnt {
        model: voters.join("; "),
        predictions: lesson.predict(|sample| boost.prediction(sample).clone()),
        ..Learnt::default()
    }
}

fn by_gradient_boosting(lesson: Lesson<'_>) -> Learnt {
    let defaults = GradientBoostingOptions::default();
    let options = GradientBoostingOptions {
        tree_count: lesson.options.count("tree count", defaults.tree_count),
        learning_rate: lesson
            .options
            .number("learning rate", defaults.learning_rate),
        ..defaults
    };
    let training_set = TrainingSet {
        samples: lesson.samples,
        labels: &lesson.number_labels(),
    };
    let boosting = GradientBoosting::new(training_set, options);
    Learnt {
        predictions: lesson.predict(|sample| rounded_text(boosting.prediction(sample))),
        ..Learnt::default()
    }
}
