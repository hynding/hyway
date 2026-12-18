use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_queue_sort::{GameState, SeededRng};

use crate::parsing::parse_options;
use crate::steps::panic_message;
use crate::world::QueueSortWorld;

#[given("the options")]
fn the_options(world: &mut QueueSortWorld, step: &Step) {
    world.options = parse_options(step);
}

#[when(expr = "I start a new game with seed {int}")]
fn start_new_game(world: &mut QueueSortWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I start two new games with seed {int}")]
fn start_two_new_games(world: &mut QueueSortWorld, seed: u64) {
    world.compared_states = vec![
        GameState::new(world.options, &mut SeededRng::new(seed)),
        GameState::new(world.options, &mut SeededRng::new(seed)),
    ];
}

#[then(expr = "there should be {int} queues of {int}")]
fn queue_count(world: &mut QueueSortWorld, count: usize, queue_size: usize) {
    assert_eq!(world.game().queues.len(), count);
    assert_eq!(world.game().queue_size, queue_size);
}

#[then("each kind should fill one queue")]
fn each_kind_fills_one_queue(world: &mut QueueSortWorld) {
    let game = world.game();
    let mut counts = vec![0; world.options.kinds];
    for &item in game.queues.iter().flatten() {
        counts[usize::from(item)] += 1;
    }
    assert_eq!(counts, vec![game.queue_size; world.options.kinds]);
}

#[then("no queue should be complete")]
fn no_queue_complete(world: &mut QueueSortWorld) {
    let game = world.game();
    assert!(!(0..game.queues.len()).any(|queue| game.is_queue_complete(queue)));
}

#[then("the game should be solvable")]
fn solvable(world: &mut QueueSortWorld) {
    assert!(world.game().solve().is_some());
}

#[then("both games should have the same queues")]
fn same_queues(world: &mut QueueSortWorld) {
    let [first, second] = world.compared_states.as_slice() else {
        panic!("start two games first");
    };
    assert_eq!(first.queues, second.queues);
}

#[then(expr = "a new game should fail with {string}")]
fn new_game_fails(world: &mut QueueSortWorld, message: String) {
    let options = world.options;
    assert_eq!(
        panic_message(|| GameState::new(options, &mut SeededRng::new(0))),
        message
    );
}
