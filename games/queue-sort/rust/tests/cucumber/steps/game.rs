use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_queue_sort::{Board, GameState, ListMove};
use hyway_core::math::random::SeededRng;

use crate::parsing::{
    event_name, parse_count_rows, parse_count_table, parse_list_move_table, parse_options,
    refusal_message, status_name,
};
use crate::world::QueueSortWorld;

#[given("the options")]
fn the_options(world: &mut QueueSortWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given("the queues")]
fn the_queues(world: &mut QueueSortWorld, step: &Step) {
    let rows = parse_count_table(step);
    world.state = Some(GameState::from_board(GameState::filled_board(&rows)));
}

#[given(expr = "the queues {string}")]
fn the_queues_rows(world: &mut QueueSortWorld, rows_text: String) {
    let rows = parse_count_rows(&rows_text);
    world.state = Some(GameState::from_board(GameState::filled_board(&rows)));
}

#[when(expr = "I start a new game with seed {int}")]
fn i_start_a_new_game_with_seed_seed(world: &mut QueueSortWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I start two new games with seed {int}")]
fn i_start_two_new_games_with_seed_seed(world: &mut QueueSortWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    world.earlier_board = Some(game.board.clone());
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I pour queue {int} into queue {int}")]
fn i_pour_queue_from_into_queue_to(world: &mut QueueSortWorld, from: usize, to: usize) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.pour(from - 1, to - 1);
}

#[when(expr = "I select queue {int}")]
fn i_select_queue_queue(world: &mut QueueSortWorld, queue: usize) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.select_queue(queue - 1);
}

#[when("I undo")]
fn i_undo(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.undo();
}

#[when("I restart")]
fn i_restart(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.restart();
}

#[when("I follow the solution")]
fn i_follow_the_solution(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    let pours = game.solution();
    let pours = pours.expect("pours is nothing");
    for found_pour in pours {
        world.events = game.pour(found_pour.from, found_pour.to);
    }
}

#[then(expr = "a new game should fail with {string}")]
fn a_new_game_should_fail_with_message(world: &mut QueueSortWorld, message: String) {
    assert_eq!(
        refusal_message(|| GameState::new(world.options, &mut SeededRng::new(0))),
        message
    );
}

#[then(expr = "a game on the queues {string} should fail with {string}")]
fn a_game_on_the_queues_rows_should_fail_with_message(
    world: &mut QueueSortWorld,
    rows_text: String,
    message: String,
) {
    let rows = parse_count_rows(&rows_text);
    let options = world.options;
    let unplayable = Board {
        queues: rows,
        queue_size: options.queue_size,
    };
    assert_eq!(
        refusal_message(|| GameState::from_board(unplayable)),
        message
    );
}

#[then(expr = "there should be {int} queues of {int}")]
fn there_should_be_count_queues_of_size(world: &mut QueueSortWorld, count: usize, size: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.board.queues.len(), count);
    assert_eq!(game.board.queue_size, size);
}

#[then("the queues should be")]
fn the_queues_should_be(world: &mut QueueSortWorld, step: &Step) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let rows = parse_count_table(step);
    assert_eq!(game.board, GameState::filled_board(&rows));
}

#[then("both games should have the same queues")]
fn both_games_should_have_the_same_queues(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let earlier_board = world
        .earlier_board
        .as_ref()
        .expect("no earlier board: add a step that sets it");
    assert_eq!(game.board, *earlier_board);
}

#[then("each kind should fill one queue")]
fn each_kind_should_fill_one_queue(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let options = world.options;
    assert!(GameState::all_kinds(options)
        .iter()
        .copied()
        .all(|kind| game.item_count(kind) == game.board.queue_size));
}

#[then(expr = "queue {int} should be complete")]
fn queue_queue_should_be_complete(world: &mut QueueSortWorld, queue: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let place = queue - 1;
    assert!(game.is_queue_complete(place));
}

#[then(expr = "queue {int} should not be complete")]
fn queue_queue_should_not_be_complete(world: &mut QueueSortWorld, queue: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let place = queue - 1;
    assert!(!game.is_queue_complete(place));
}

#[then("no queue should be complete")]
fn no_queue_should_be_complete(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!((0..game.board.queues.len()).all(|queue| !game.is_queue_complete(queue)));
}

#[then(expr = "queue {int} can pour into queue {int}")]
fn queue_from_can_pour_into_queue_to(world: &mut QueueSortWorld, from: usize, to: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.can_pour(from - 1, to - 1));
}

#[then(expr = "queue {int} can't pour into queue {int}")]
fn queue_from_can_t_pour_into_queue_to(world: &mut QueueSortWorld, from: usize, to: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(!game.can_pour(from - 1, to - 1));
}

#[then("the game should be solvable")]
fn the_game_should_be_solvable(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.solution().is_some());
}

#[then("there should be no solution")]
fn there_should_be_no_solution(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.solution().is_none());
}

#[then(expr = "the solution should have {int} pours")]
fn the_solution_should_have_count_pours(world: &mut QueueSortWorld, count: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.solution().map(|found| found.len()), Some(count));
}

#[then("the solution should be")]
fn the_solution_should_be(world: &mut QueueSortWorld, step: &Step) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let pours = parse_list_move_table(step);
    let numbered: Vec<_> = pours
        .iter()
        .copied()
        .map(|pour| ListMove {
            from: pour.from - 1,
            to: pour.to - 1,
            count: pour.count,
        })
        .collect();
    assert_eq!(game.solution(), Some(numbered));
}

#[then(expr = "the last pour should move {int} items")]
fn the_last_pour_should_move_count_items(world: &mut QueueSortWorld, count: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.history[game.history.len() - 1].count, count);
}

#[then(expr = "queue {int} should be selected")]
fn queue_queue_should_be_selected(world: &mut QueueSortWorld, queue: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.selected, Some(queue - 1));
}

#[then("no queue should be selected")]
fn no_queue_should_be_selected(world: &mut QueueSortWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.selected.is_none());
}

#[then(expr = "the moves should be {int}")]
fn the_moves_should_be_moves(world: &mut QueueSortWorld, moves: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.history.len(), moves);
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut QueueSortWorld, expected: String) {
    let events = &world.events;
    assert_eq!(
        events
            .iter()
            .copied()
            .map(event_name)
            .collect::<Vec<_>>()
            .join(","),
        expected
    );
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut QueueSortWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}
