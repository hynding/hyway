//! Cucumber runner for the `@rust` scenarios in `features/library`.
#![expect(
    clippy::needless_pass_by_value,
    clippy::too_many_arguments,
    reason = "cucumber passes each captured value as its own owned step argument"
)]
#![expect(
    clippy::expect_used,
    reason = "a failed expectation is how a step reports a failed scenario"
)]

mod steps;
mod world;

use cucumber::World as _;
use world::CoreWorld;

const FEATURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../features/library");
const LANGUAGE_TAG: &str = "rust";

#[tokio::main]
async fn main() {
    // Runs every scenario tagged @rust (on the feature, rule or scenario).
    // Fails on skipped steps so a shared scenario without a Rust step is an error.
    CoreWorld::cucumber()
        .with_default_cli()
        .fail_on_skipped()
        .filter_run(FEATURES, |feature, rule, scenario| {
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
