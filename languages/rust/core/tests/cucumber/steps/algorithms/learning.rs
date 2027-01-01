use cucumber::{then, when};

use super::learners::{learn, Learnt, Lesson};
use super::parsing::{matrix_text, parse_rows, NumberOptions};
use crate::steps::machine_learning::parsing::panic_message;
use crate::world::CoreWorld;

fn learn_from(world: &CoreWorld, method: &str, to_predict: &[Vec<f64>]) -> Learnt {
    let state = &world.machine_learning;
    let lesson = Lesson {
        samples: &state.samples,
        labels: &state.labels,
        options: &NumberOptions(&world.data_formats.options),
        to_predict,
    };
    learn(method, lesson)
}

#[when(expr = "I learn by {string} and predict {string}")]
fn learn_and_predict(world: &mut CoreWorld, method: String, samples: String) {
    let learnt = learn_from(world, &method, &parse_rows(&samples, ";"));
    world.algorithms.keep([
        ("predictions", learnt.predictions.join(";")),
        ("probabilities", matrix_text(&learnt.probabilities)),
        ("model", learnt.model),
    ]);
}

#[then(expr = "the predictions should be {string}")]
fn predictions(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("predictions"), expected);
}

#[then(expr = "the probabilities should be {string}")]
fn probabilities(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("probabilities"), expected);
}

#[then(expr = "the model should be {string}")]
fn model(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("model"), expected);
}

#[then(expr = "learning by {string} should fail with {string}")]
fn learning_fails(world: &mut CoreWorld, method: String, message: String) {
    let samples = &world.machine_learning.samples[..1];
    let actual = panic_message(|| learn_from(world, &method, samples));
    assert_eq!(actual, message);
}

#[then(expr = "learning by {string} and predicting {string} should fail with {string}")]
fn predicting_fails(world: &mut CoreWorld, method: String, samples: String, message: String) {
    let samples = parse_rows(&samples, ";");
    let actual = panic_message(|| learn_from(world, &method, &samples));
    assert_eq!(actual, message);
}
