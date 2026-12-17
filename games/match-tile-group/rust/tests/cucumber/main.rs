//! Cucumber runner for the `@rust` scenarios in `features/games/match-tile-group`.
#![expect(
    clippy::needless_pass_by_value,
    clippy::too_many_arguments,
    reason = "cucumber passes each captured value as its own owned step argument"
)]
#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_precision_loss,
    reason = "scenario boards and tile kinds are tiny"
)]

mod parsing;
mod steps;
mod world;

use cucumber::World as _;
use world::MatchTileGroupWorld;

const FEATURES: &str = concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../../../features/games/match-tile-group"
);
const LANGUAGE_TAG: &str = "rust";

#[tokio::main]
async fn main() {
    // Fails on skipped steps so a shared scenario without a Rust step is an error.
    MatchTileGroupWorld::cucumber()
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
