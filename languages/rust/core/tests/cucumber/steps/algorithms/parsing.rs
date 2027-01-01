//! Step text to values and back, with no assertions.

use cucumber::gherkin::Step;
use hyway_core::data_formats::json::number_text;
use hyway_core::neural_networks::Activation;
use hyway_core::optimization::descent::StochasticDescentOptions;

use crate::steps::machine_learning::parsing::parse_numbers;
use crate::world::join;

const PLACES: f64 = 1e6;

/// A number rounded to 6 places, without a sign on 0.
pub fn rounded_text(value: f64) -> String {
    number_text((value * PLACES).round() / PLACES + 0.0)
}

/// Numbers rounded to 6 places, written "1,2.5,3".
pub fn numbers_text(values: &[f64]) -> String {
    join(values.iter().map(|&value| rounded_text(value)))
}

/// Points written "1,2 3,4".
pub fn rows_text<'a>(rows: impl IntoIterator<Item = &'a Vec<f64>>) -> String {
    let texts: Vec<String> = rows.into_iter().map(|row| numbers_text(row)).collect();
    texts.join(" ")
}

/// A matrix, or another list of rows, written "1,2;3,4".
pub fn matrix_text(rows: &[Vec<f64>]) -> String {
    let texts: Vec<String> = rows.iter().map(|row| numbers_text(row)).collect();
    texts.join(";")
}

/// Rows of numbers written "1,2 3,4", or parted by another text.
pub fn parse_rows(text: &str, separator: &str) -> Vec<Vec<f64>> {
    if text.is_empty() {
        return Vec::new();
    }
    text.split(separator).map(parse_numbers).collect()
}

/// Whole numbers written "1,2,3".
pub fn parse_counts(text: &str) -> Vec<usize> {
    let parts = text.split(',').filter(|part| !part.is_empty());
    parts
        .map(|part| part.parse().expect("the scenario gives whole numbers"))
        .collect()
}

/// What the step's two-column table gives for `name`.
pub fn row_value<'a>(step: &'a Step, name: &str) -> &'a str {
    let table = step.table.as_ref().expect("the step needs a table");
    let row = table.rows.iter().find(|row| row[0] == name);
    row.map_or_else(|| panic!("the table has no {name}"), |row| &row[1])
}

/// Options from a two-column table of canonical option names and numbers.
pub struct NumberOptions<'a>(pub &'a [(String, String)]);

impl NumberOptions<'_> {
    /// The text the table gives for `name`.
    fn text(&self, name: &str) -> Option<&str> {
        let row = self.0.iter().find(|(option, _)| option == name);
        row.map(|(_, value)| value.as_str())
    }

    /// The option called `name`, or `default` when the table leaves it out.
    pub fn number(&self, name: &str, default: f64) -> f64 {
        self.given_number(name).unwrap_or(default)
    }

    /// The number called `name`, when the table has it.
    pub fn given_number(&self, name: &str) -> Option<f64> {
        self.text(name)
            .map(|text| text.parse().expect("the scenario's option is a number"))
    }

    /// The whole number called `name`, when the table has it.
    pub fn given_count(&self, name: &str) -> Option<usize> {
        self.text(name)
            .map(|text| text.parse().expect("the option is a whole number"))
    }

    /// The whole number called `name`, or `default` when the table leaves it out.
    pub fn count(&self, name: &str, default: usize) -> usize {
        self.given_count(name).unwrap_or(default)
    }
}

/// A neuron's activation by its canonical word.
pub fn parse_activation(word: &str) -> Activation {
    match word {
        "relu" => Activation::Relu,
        "sigmoid" => Activation::Sigmoid,
        "tanh" => Activation::Tanh,
        other => panic!("unknown activation {other:?}"),
    }
}

/// The descent's options from a table of them.
pub fn parse_descent_options(rows: &[(String, String)]) -> StochasticDescentOptions {
    let rows = NumberOptions(rows);
    let defaults = StochasticDescentOptions::default();
    StochasticDescentOptions {
        learning_rate: rows.number("learning rate", defaults.learning_rate),
        momentum: rows.number("momentum", defaults.momentum),
        epoch_count: rows.count("epoch count", defaults.epoch_count),
        batch_size: rows.count("batch size", defaults.batch_size),
    }
}
