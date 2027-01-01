use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::machine_learning::associations::{
    association_rules, frequent_item_sets, AssociationOptions, AssociationRule,
};

use super::parsing::{rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_list};
use crate::world::CoreWorld;

fn find_rules(world: &CoreWorld) -> Vec<AssociationRule<String>> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = AssociationOptions::default();
    let options = AssociationOptions {
        min_support: rows.number("min support", defaults.min_support),
        min_confidence: rows.number("min confidence", defaults.min_confidence),
    };
    association_rules(&world.algorithms.baskets, options)
}

#[given(expr = "the baskets {string}")]
fn given_baskets(world: &mut CoreWorld, baskets: String) {
    world.algorithms.baskets = if baskets.is_empty() {
        Vec::new()
    } else {
        baskets.split(';').map(parse_list).collect()
    };
}

#[then(expr = "the frequent item sets with a support of {float} should be {string}")]
fn item_sets_are(world: &mut CoreWorld, min_support: f64, expected: String) {
    let sets = frequent_item_sets(&world.algorithms.baskets, min_support);
    let texts: Vec<String> = sets
        .iter()
        .map(|set| format!("{} {}", set.items.join(","), rounded_text(set.support)))
        .collect();
    assert_eq!(texts.join("; "), expected);
}

#[when("I find the association rules")]
fn find_association_rules(world: &mut CoreWorld) {
    let rows: Vec<String> = find_rules(world)
        .iter()
        .map(|rule| {
            let shares = [rule.support, rule.confidence, rule.lift].map(rounded_text);
            let (given, implied) = (rule.given.join(","), rule.implied.join(","));
            format!("{given} | {implied} | {}", shares.join(" | "))
        })
        .collect();
    world.algorithms.keep([("rules", rows.join("\n"))]);
}

#[then("the association rules should be")]
fn association_rules_are(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let rows: Vec<String> = table.rows[1..].iter().map(|row| row.join(" | ")).collect();
    assert_eq!(world.algorithms.result("rules"), rows.join("\n"));
}

#[then(expr = "finding the association rules should fail with {string}")]
fn association_rules_fail(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| find_rules(world)), message);
}
