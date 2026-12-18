use cucumber::gherkin::Step;
use cucumber::{given, then};
use game_queue_sort::GameState;

use crate::parsing::{format_queues, parse_queue_table, parse_queue_text, status_name, QueueRows};
use crate::steps::panic_message;
use crate::world::QueueSortWorld;

fn set_queues(world: &mut QueueSortWorld, rows: QueueRows) {
    world.state = Some(GameState::from_queues(rows.queues, rows.queue_size));
}

#[given("the queues")]
fn the_queues(world: &mut QueueSortWorld, step: &Step) {
    set_queues(world, parse_queue_table(step));
}

#[given(expr = "the queues {string}")]
fn the_queues_text(world: &mut QueueSortWorld, text: String) {
    set_queues(world, parse_queue_text(&text));
}

#[then("the queues should be")]
fn queues_should_be(world: &mut QueueSortWorld, step: &Step) {
    let expected = parse_queue_table(step);
    let game = world.game();
    assert_eq!(
        format_queues(&game.queues, game.queue_size),
        format_queues(&expected.queues, expected.queue_size)
    );
}

#[then(expr = "queue {int} should be complete")]
fn queue_complete(world: &mut QueueSortWorld, queue: usize) {
    assert!(world.game().is_queue_complete(queue - 1));
}

#[then(expr = "queue {int} should not be complete")]
fn queue_not_complete(world: &mut QueueSortWorld, queue: usize) {
    assert!(!world.game().is_queue_complete(queue - 1));
}

#[then(expr = "queue {int} can pour into queue {int}")]
fn can_pour(world: &mut QueueSortWorld, from: usize, to: usize) {
    assert!(world.game().can_pour(from - 1, to - 1));
}

#[then(expr = "queue {int} can't pour into queue {int}")]
fn cannot_pour(world: &mut QueueSortWorld, from: usize, to: usize) {
    assert!(!world.game().can_pour(from - 1, to - 1));
}

#[then(expr = "the status should be {string}")]
fn status_should_be(world: &mut QueueSortWorld, status: String) {
    assert_eq!(status_name(world.game().status), status);
}

#[then(expr = "the moves should be {int}")]
fn moves_should_be(world: &mut QueueSortWorld, moves: u32) {
    assert_eq!(world.game().moves, moves);
}

#[then(expr = "a game on the queues {string} of {int} should fail with {string}")]
#[expect(
    clippy::too_many_arguments,
    reason = "cucumber passes the world and each captured value as its own argument"
)]
fn game_on_queues_fails(_: &mut QueueSortWorld, text: String, queue_size: usize, message: String) {
    let queues = parse_queue_text(&text).queues;
    assert_eq!(
        panic_message(|| GameState::from_queues(queues, queue_size)),
        message
    );
}
