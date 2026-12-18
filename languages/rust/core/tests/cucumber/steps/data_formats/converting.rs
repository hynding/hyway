use cucumber::gherkin::Step;
use cucumber::when;
use hyway_core::data_formats::yaml::{json_from_yaml, yaml_from_json};

use super::parsing::{attempt, docstring, parse_json_options, parse_yaml_options};
use crate::world::{CoreWorld, Outcome};

#[when("I convert the yaml to json:")]
fn yaml_to_json(world: &mut CoreWorld, step: &Step) {
    let rows = &world.data_formats.options;
    let outcome = attempt(
        || json_from_yaml(docstring(step), &parse_json_options(rows)),
        Outcome::Text,
    );
    world.data_formats.outcome = Some(outcome);
}

#[when("I convert the json to yaml:")]
fn json_to_yaml(world: &mut CoreWorld, step: &Step) {
    let rows = &world.data_formats.options;
    let outcome = attempt(
        || yaml_from_json(docstring(step), &parse_yaml_options(rows)),
        Outcome::Text,
    );
    world.data_formats.outcome = Some(outcome);
}
