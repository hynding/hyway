use cucumber::gherkin::Step;
use cucumber::when;
use hyway_core::data_formats::yaml::parsed_yaml;

use super::parsing::{attempt, docstring};
use crate::world::{CoreWorld, Outcome};

fn parse(world: &mut CoreWorld, yaml: &str) {
    world.data_formats.outcome = Some(attempt(|| parsed_yaml(yaml), Outcome::Value));
}

#[when(regex = r"^I parse the yaml (.+)$")]
fn parse_inline(world: &mut CoreWorld, yaml: String) {
    parse(world, &yaml);
}

#[when("I parse the yaml:")]
fn parse_docstring(world: &mut CoreWorld, step: &Step) {
    parse(world, docstring(step));
}
