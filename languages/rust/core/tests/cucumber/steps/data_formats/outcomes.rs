use cucumber::gherkin::Step;
use cucumber::then;
use hyway_core::data_formats::json::{parsed_json, JsonValue};

use super::parsing::{compact_json, docstring, parse_number};
use crate::world::{CoreWorld, Outcome};

fn outcome(world: &CoreWorld) -> &Outcome {
    world
        .data_formats
        .outcome
        .as_ref()
        .expect("no outcome: add a step that parses, writes or converts")
}

fn value(world: &CoreWorld) -> &JsonValue {
    match outcome(world) {
        Outcome::Value(value) => value,
        other => panic!("expected a value, got {other:?}"),
    }
}

fn text(world: &CoreWorld) -> &str {
    match outcome(world) {
        Outcome::Text(text) => text,
        other => panic!("expected a text, got {other:?}"),
    }
}

fn failure(world: &CoreWorld) -> &str {
    match outcome(world) {
        Outcome::Failure(message) => message,
        other => panic!("expected a failure, got {other:?}"),
    }
}

fn assert_value(world: &CoreWorld, json: &str) {
    let expected = parsed_json(json).expect("the scenario's json is valid");
    assert_eq!(compact_json(value(world)), compact_json(&expected));
}

#[then(regex = r"^the parsed value should be the json (.+)$")]
fn value_inline(world: &mut CoreWorld, json: String) {
    assert_value(world, &json);
}

#[then("the parsed value should be:")]
fn value_docstring(world: &mut CoreWorld, step: &Step) {
    assert_value(world, docstring(step));
}

#[then(regex = r"^the parsed value should be the number (.+)$")]
fn number(world: &mut CoreWorld, number_text: String) {
    let expected = parse_number(&number_text);
    let JsonValue::Number(actual) = value(world) else {
        panic!("expected a number, got {:?}", value(world));
    };
    // Like JavaScript's Object.is: NaN equals NaN, and 0 and -0 differ.
    let is_same = if expected.is_nan() {
        actual.is_nan()
    } else {
        actual.to_bits() == expected.to_bits()
    };
    assert!(is_same, "expected {number_text}, got {actual}");
}

// Written YAML ends with a line break, which a scenario's text leaves out.
#[then(regex = r"^the yaml should be (.+)$")]
fn yaml_inline(world: &mut CoreWorld, yaml: String) {
    assert_eq!(text(world), format!("{yaml}\n"));
}

#[then("the yaml should be:")]
fn yaml_docstring(world: &mut CoreWorld, step: &Step) {
    assert_eq!(text(world), format!("{}\n", docstring(step)));
}

#[then("the json should be:")]
fn json_docstring(world: &mut CoreWorld, step: &Step) {
    assert_eq!(text(world), docstring(step));
}

// A regular expression, because messages can quote names ("unidentified alias "x"").
#[then(regex = r#"^it should fail with "(.*)"$"#)]
fn fails_with(world: &mut CoreWorld, message: String) {
    assert_eq!(failure(world), message);
}

#[then("it should fail")]
fn fails(world: &mut CoreWorld) {
    failure(world);
}
