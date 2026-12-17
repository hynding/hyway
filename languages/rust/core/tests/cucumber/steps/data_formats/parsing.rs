//! Step text to values and back, with no assertions.

use std::fmt::Display;
use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use hyway_core::data_formats::json::{json_text, JsonOptions, JsonValue};
use hyway_core::data_formats::yaml::YamlOptions;

use crate::world::Outcome;

const UNLIMITED_LINE_WIDTH: &str = "-1";

/// A step's doc string without the line breaks after the opening and before the closing quotes.
pub fn docstring(step: &Step) -> &str {
    let text = step
        .docstring
        .as_deref()
        .expect("the step needs a doc string");
    let text = text.strip_prefix('\n').unwrap_or(text);
    text.strip_suffix('\n').unwrap_or(text)
}

/// The rows of a step's two-column table.
pub fn option_rows(step: &Step) -> Vec<(String, String)> {
    let table = step.table.as_ref().expect("the step needs a table");
    table
        .rows
        .iter()
        .map(|row| (row[0].clone(), row[1].clone()))
        .collect()
}

/// A number from its canonical word: "infinity", "-infinity", "nan" or digits.
pub fn parse_number(word: &str) -> f64 {
    match word {
        "infinity" => f64::INFINITY,
        "-infinity" => f64::NEG_INFINITY,
        "nan" => f64::NAN,
        digits => digits
            .parse()
            .unwrap_or_else(|_| panic!("not a number: {digits:?}")),
    }
}

/// Options for writing YAML from canonical option names; a line width of -1 never folds.
pub fn parse_yaml_options(rows: &[(String, String)]) -> YamlOptions {
    rows.iter().fold(
        YamlOptions::default(),
        |options, (name, value)| match name.as_str() {
            "indent" => YamlOptions {
                indent: parse_count(value),
                ..options
            },
            "sort keys" => YamlOptions {
                sort_keys: value == "true",
                ..options
            },
            "line width" if value == UNLIMITED_LINE_WIDTH => YamlOptions {
                line_width: None,
                ..options
            },
            "line width" => YamlOptions {
                line_width: Some(parse_count(value)),
                ..options
            },
            other => panic!("unknown yaml option {other:?}"),
        },
    )
}

/// Options for writing JSON from canonical option names.
pub fn parse_json_options(rows: &[(String, String)]) -> JsonOptions {
    rows.iter()
        .fold(JsonOptions::default(), |_, (name, value)| {
            match name.as_str() {
                "indent" => JsonOptions {
                    indent: parse_count(value),
                },
                other => panic!("unknown json option {other:?}"),
            }
        })
}

fn parse_count(value: &str) -> usize {
    value
        .parse()
        .unwrap_or_else(|_| panic!("not a count: {value:?}"))
}

/// A value as compact JSON text, for comparing values.
pub fn compact_json(value: &JsonValue) -> String {
    json_text(value, &JsonOptions { indent: 0 })
}

/// Runs `action` and keeps its value, its error's message or its panic's message.
pub fn attempt<T, E: Display>(
    action: impl FnOnce() -> Result<T, E>,
    into_outcome: fn(T) -> Outcome,
) -> Outcome {
    match catch_unwind(AssertUnwindSafe(action)) {
        Ok(Ok(value)) => into_outcome(value),
        Ok(Err(error)) => Outcome::Failure(error.to_string()),
        Err(payload) => {
            let message = payload
                .downcast_ref::<&str>()
                .map(ToString::to_string)
                .or_else(|| payload.downcast_ref::<String>().cloned());
            Outcome::Failure(message.unwrap_or_default())
        }
    }
}
