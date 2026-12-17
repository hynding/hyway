use cucumber::{given, then};
use game_runner::Obstacle;

use crate::parsing::parse_obstacle_kind;
use crate::world::RunnerWorld;

#[given(expr = "a {word} at {int}")]
fn obstacle_at(world: &mut RunnerWorld, kind: String, x: i32) {
    let game = world.game_mut();
    game.obstacles.push(Obstacle {
        id: game.next_id,
        kind: parse_obstacle_kind(&kind),
        x,
        defeated: false,
        ticks: 0,
    });
    game.next_id += 1;
}

#[given(expr = "the distance is {int}")]
fn distance_is(world: &mut RunnerWorld, distance: i64) {
    world.game_mut().distance = distance;
}

#[then(expr = "the distance should be {int}")]
fn distance_should_be(world: &mut RunnerWorld, distance: i64) {
    assert_eq!(world.game().distance, distance);
}

#[then(expr = "the {word} should be defeated")]
fn obstacle_defeated(world: &mut RunnerWorld, kind: String) {
    let wanted = parse_obstacle_kind(&kind);
    let obstacle = world
        .game()
        .obstacles
        .iter()
        .find(|o| o.kind == wanted)
        .unwrap_or_else(|| panic!("no {kind}"));
    assert!(obstacle.defeated, "the {kind} is not defeated");
}

#[then(expr = "there should be {int} obstacle(s)")]
fn obstacle_count(world: &mut RunnerWorld, count: usize) {
    assert_eq!(world.game().obstacles.len(), count);
}

#[then(expr = "there should be {int} shot(s)")]
fn shot_count(world: &mut RunnerWorld, count: usize) {
    assert_eq!(world.game().projectiles.len(), count);
}

#[then(expr = "the speed should be {int}")]
fn speed_should_be(world: &mut RunnerWorld, expected: i64) {
    assert_eq!(world.game().speed(), expected);
}

#[then(expr = "the spawn gap should be {int}")]
fn spawn_gap_should_be(world: &mut RunnerWorld, expected: i64) {
    assert_eq!(world.game().spawn_gap(), expected);
}

#[then(expr = "the wave size should be {int}")]
fn wave_size_should_be(world: &mut RunnerWorld, expected: i64) {
    assert_eq!(world.game().wave_size(), expected);
}
