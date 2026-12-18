use cucumber::gherkin::Step;
use cucumber::{given, when};
use hyway_core::data_formats::json::parsed_json;
use hyway_core::data_formats::yaml::yaml_text;

use super::parsing::{attempt, docstring, option_rows, parse_yaml_options};
use crate::world::{CoreWorld, Outcome};

#[given("the options")]
fn options(world: &mut CoreWorld, step: &Step) {
    world.data_formats.options = option_rows(step);
}

fn write(world: &mut CoreWorld, json: &str) {
    let value = parsed_json(json).expect("the scenario's json is valid");
    let rows = &world.data_formats.options;
    let outcome = attempt(
        || Ok::<_, String>(yaml_text(&value, &parse_yaml_options(rows))),
        Outcome::Text,
    );
    world.data_formats.outcome = Some(outcome);
}

#[when(regex = r"^I write the json (.+) as yaml$")]
fn write_inline(world: &mut CoreWorld, json: String) {
    write(world, &json);
}

#[when("I write the json as yaml:")]
fn write_docstring(world: &mut CoreWorld, step: &Step) {
    write(world, docstring(step));
}
