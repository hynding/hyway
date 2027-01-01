//! Step text to values and back, with no assertions.

use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use hyway_core::machine_learning::decision_trees::{DecisionTree, DecisionTreeOptions};
use hyway_core::machine_learning::isolation_forests::{IsolationForestOptions, IsolationTree};
use hyway_core::machine_learning::random_forests::RandomForestOptions;

/// Items written "a,b,c"; an empty text is no items.
pub fn parse_list(text: &str) -> Vec<String> {
    if text.is_empty() {
        return Vec::new();
    }
    text.split(',').map(ToString::to_string).collect()
}

/// Numbers written "1,2.5,3".
pub fn parse_numbers(text: &str) -> Vec<f64> {
    parse_list(text)
        .iter()
        .map(|item| item.parse().expect("the scenario's numbers are numbers"))
        .collect()
}

/// The rows of a step's table, without the header row.
fn body_rows(step: &Step) -> &[Vec<String>] {
    let table = step.table.as_ref().expect("the step needs a table");
    &table.rows[1..]
}

/// Feature values and labels from a table whose last column, "label", names each row's label.
pub fn parse_training_set(step: &Step) -> (Vec<Vec<f64>>, Vec<String>) {
    let rows = body_rows(step);
    let samples = rows
        .iter()
        .map(|row| parse_numbers(&row[..row.len() - 1].join(",")))
        .collect();
    let labels = rows
        .iter()
        .map(|row| row.last().cloned().unwrap_or_default())
        .collect();
    (samples, labels)
}

/// Feature values from a table with a header row.
pub fn parse_samples(step: &Step) -> Vec<Vec<f64>> {
    body_rows(step)
        .iter()
        .map(|row| parse_numbers(&row.join(",")))
        .collect()
}

/// A whole number option's value.
fn parse_count(value: &str) -> usize {
    value
        .parse()
        .expect("the scenario's option is a whole number")
}

/// Decision tree options from a two-column table of canonical option names and values.
pub fn parse_decision_tree_options(rows: &[(String, String)]) -> DecisionTreeOptions {
    let forest = parse_random_forest_options(rows);
    DecisionTreeOptions {
        max_depth: forest.max_depth,
        min_samples_split: forest.min_samples_split,
        feature_count: forest.feature_count,
    }
}

/// Random forest options from a two-column table of canonical option names and values.
pub fn parse_random_forest_options(rows: &[(String, String)]) -> RandomForestOptions {
    let mut options = RandomForestOptions::default();
    for (name, value) in rows {
        match name.as_str() {
            "max depth" => options.max_depth = parse_count(value),
            "min samples split" => options.min_samples_split = parse_count(value),
            "feature count" => options.feature_count = Some(parse_count(value)),
            "tree count" => options.tree_count = parse_count(value),
            "sample size" => options.sample_size = Some(parse_count(value)),
            other => panic!("unknown option {other:?}"),
        }
    }
    options
}

/// Isolation forest options from a two-column table of canonical option names and values.
pub fn parse_isolation_forest_options(rows: &[(String, String)]) -> IsolationForestOptions {
    let mut options = IsolationForestOptions::default();
    for (name, value) in rows {
        match name.as_str() {
            "max depth" => options.max_depth = Some(parse_count(value)),
            "tree count" => options.tree_count = parse_count(value),
            "sample size" => options.sample_size = parse_count(value),
            other => panic!("unknown option {other:?}"),
        }
    }
    options
}

/// A decision tree written "(f0 <= 2.5 ? a : b)".
pub fn tree_text<L: ToString>(tree: &DecisionTree<L>) -> String {
    match tree {
        DecisionTree::Leaf { label } => label.to_string(),
        DecisionTree::Split {
            feature,
            threshold,
            at_or_below,
            above,
        } => format!(
            "(f{feature} <= {threshold} ? {} : {})",
            tree_text(at_or_below),
            tree_text(above)
        ),
    }
}

/// An isolation tree written "(f0 <= 5.5 ? [2] : [1])".
pub fn isolation_tree_text(tree: &IsolationTree) -> String {
    match tree {
        IsolationTree::Leaf { size } => format!("[{size}]"),
        IsolationTree::Split {
            feature,
            threshold,
            at_or_below,
            above,
        } => format!(
            "(f{feature} <= {threshold} ? {} : {})",
            isolation_tree_text(at_or_below),
            isolation_tree_text(above)
        ),
    }
}

/// The message `action` panics with; fails when it does not panic.
pub fn panic_message<T>(action: impl FnOnce() -> T) -> String {
    let payload = catch_unwind(AssertUnwindSafe(action))
        .err()
        .expect("expected a failure, but it succeeded");
    payload
        .downcast_ref::<&str>()
        .map(ToString::to_string)
        .or_else(|| payload.downcast_ref::<String>().cloned())
        .expect("the panic has a message")
}
