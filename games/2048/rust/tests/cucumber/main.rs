//! Cucumber runner for the `@rust` scenarios in `features/games/2048`.
#![expect(
    clippy::needless_pass_by_value,
    reason = "cucumber passes each captured value as its own owned step argument"
)]

mod parsing;
mod steps {
    mod game;
}
mod world;

use cucumber::World as _;
use world::Game2048World;

const FEATURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../features/games/2048");
const LANGUAGE_TAG: &str = "rust";

#[tokio::main]
async fn main() {
    // Fails on skipped steps so a shared scenario without a Rust step is an error.
    Game2048World::cucumber()
        .with_default_cli()
        .fail_on_skipped()
        .filter_run_and_exit(FEATURES, |feature, rule, scenario| {
            let rule_tags = rule.into_iter().flat_map(|r| r.tags.iter());
            feature
                .tags
                .iter()
                .chain(rule_tags)
                .chain(scenario.tags.iter())
                .any(|t| t == LANGUAGE_TAG)
        })
        .await;
}
