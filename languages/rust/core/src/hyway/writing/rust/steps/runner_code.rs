use crate::hyway::writing::steps::{features_folder, world_name};
use crate::hyway::writing::Game;

/// A game's Rust test runner: it takes in the parsing module, the steps and the world, and runs the
/// scenarios of the game's features folder that are tagged for Rust. The test run fails on a failed
/// or skipped step and on a feature that cannot be read. The one step file is named in it, after the
/// game file its steps are in, so the steps folder needs no module file of its own.
pub fn runner_code(game: &Game) -> String {
    let folder = features_folder(game);
    let world = world_name(game);
    format!(
        r#"//! Cucumber runner for the `@rust` scenarios in `{folder}`.
#![expect(
clippy::needless_pass_by_value,
reason = "cucumber passes each captured value as its own owned step argument"
)]

mod parsing;
mod steps {{
mod game;
}}
mod world;

use cucumber::World as _;
use world::{world};

const FEATURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../{folder}");
const LANGUAGE_TAG: &str = "rust";

#[tokio::main]
async fn main() {{
// Fails on skipped steps so a shared scenario without a Rust step is an error.
{world}::cucumber()
.with_default_cli()
.fail_on_skipped()
.filter_run_and_exit(FEATURES, |feature, rule, scenario| {{
let rule_tags = rule.into_iter().flat_map(|r| r.tags.iter());
feature.tags.iter().chain(rule_tags).chain(scenario.tags.iter()).any(|t| t == LANGUAGE_TAG)
}})
.await;
}}
"#
    )
}
