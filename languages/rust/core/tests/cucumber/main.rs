mod steps;
mod world;

use cucumber::World as _;
use world::CoreWorld;

#[tokio::main]
async fn main() {
    CoreWorld::cucumber()
        .with_default_cli()
        .filter_run("../../../features", |feature, _, scenario| {
            feature.tags.iter().chain(scenario.tags.iter()).any(|t| t == "Rust")
        })
        .await;
}
