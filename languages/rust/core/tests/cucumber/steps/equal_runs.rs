use cucumber::{then, when};
use hyway_core::data_structures::arrays::equal_runs;

use crate::world::CoreWorld;

fn items(text: &str) -> Vec<String> {
    if text.is_empty() {
        return Vec::new();
    }
    text.split(',').map(str::to_string).collect()
}

#[when(expr = "I find the equal runs of at least {int} in {string}")]
fn find(world: &mut CoreWorld, min_length: usize, text: String) {
    let runs = equal_runs(&items(&text), min_length);
    world.text = runs
        .iter()
        .map(|r| format!("{}:{}", r.start, r.length))
        .collect::<Vec<_>>()
        .join(",");
}

#[then(expr = "the equal runs should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}

#[then(expr = "finding equal runs of at least {int} should fail with {string}")]
fn fails(_: &mut CoreWorld, min_length: usize, message: String) {
    let outcome = std::panic::catch_unwind(|| equal_runs(&["a"], min_length));
    let payload = outcome.expect_err("expected a panic");
    let text = payload
        .downcast_ref::<&str>()
        .map(ToString::to_string)
        .or_else(|| payload.downcast_ref::<String>().cloned());
    assert_eq!(text.as_deref(), Some(message.as_str()));
}
