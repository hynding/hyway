mod steps;
mod world;

use cucumber::World as _;
use world::CoreWorld;

#[tokio::main]
async fn main() {
    // Runs every scenario tagged @rust (on the feature or the scenario).
    // Fails on skipped steps so a shared scenario without a Rust step is an error.
    CoreWorld::cucumber()
        .with_default_cli()
        .fail_on_skipped()
        .filter_run("../../../features", |feature, _, scenario| {
            feature.tags.iter().chain(scenario.tags.iter()).any(|t| t == "rust")
        })
        .await;
}
