use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_match_tile_group::{Event, GameState, TilePair};
use hyway_core::math::random::{ScriptedRng, SeededRng};

use crate::parsing::{
    count_text, event_name, grid_point_text, grid_size_text, over_reason_name, parse_count,
    parse_count_table, parse_grid_point, parse_options, parse_side, parse_side_table,
    refusal_message, status_name,
};
use crate::world::MatchTileGroupWorld;

#[given("the options")]
fn the_options(world: &mut MatchTileGroupWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given(expr = "the incoming tiles are {string}")]
fn the_incoming_tiles_are_picks(world: &mut MatchTileGroupWorld, picks_text: String) {
    let picks = picks_text.split(',').map(parse_count).collect::<Vec<_>>();
    let options = &world.options;
    world.random = Some(ScriptedRng::new(&picks, options.tile_kinds));
}

#[given("the board")]
fn the_board(world: &mut MatchTileGroupWorld, step: &Step) {
    let random = world
        .random
        .as_mut()
        .expect("no random: add a step that sets it");
    let rows = parse_count_table(step);
    world.state = Some(GameState::from_rows(&rows, &world.options, random));
}

#[when(expr = "I start a new game with seed {int}")]
fn i_start_a_new_game_with_seed_seed(world: &mut MatchTileGroupWorld, seed: u64) {
    world.state = Some(GameState::new(&world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I swap {string} with {string}")]
fn i_swap_one_with_other(world: &mut MatchTileGroupWorld, one_text: String, other_text: String) {
    let one = parse_grid_point(&one_text);
    let other = parse_grid_point(&other_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    let random = world
        .random
        .as_mut()
        .expect("no random: add a step that sets it");
    let pair = TilePair { one, other };
    world.events = game.swap(pair, random);
}

#[then(expr = "a new game should fail with {string}")]
fn a_new_game_should_fail_with_message(world: &mut MatchTileGroupWorld, message: String) {
    assert_eq!(
        refusal_message(|| GameState::new(&world.options, &mut SeededRng::new(0))),
        message
    );
}

#[then("the board should be")]
fn the_board_should_be(world: &mut MatchTileGroupWorld, step: &Step) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let expected = parse_count_table(step);
    assert_eq!(game.tiles, expected);
}

#[then(expr = "the board should be {int} by {int}")]
fn the_board_should_be_width_by_height(
    world: &mut MatchTileGroupWorld,
    width: usize,
    height: usize,
) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.tiles.len(), height);
    assert!(game.tiles.iter().all(|row| row.len() == width));
}

#[then("the board should have no matches")]
fn the_board_should_have_no_matches(world: &mut MatchTileGroupWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.matched_points().as_slice(), []);
}

#[then("a swap should be possible")]
fn a_swap_should_be_possible(world: &mut MatchTileGroupWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.can_swap());
}

#[then("the cell sides should be")]
fn the_cell_sides_should_be(world: &mut MatchTileGroupWorld, step: &Step) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let expected = parse_side_table(step);
    assert_eq!(game.cell_sides(), expected);
}

#[then(expr = "there should be {int} incoming tiles")]
fn there_should_be_count_incoming_tiles(world: &mut MatchTileGroupWorld, count: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.incoming.len(), count);
}

#[then(expr = "the incoming tiles from the {string} should be {string}")]
fn the_incoming_tiles_from_the_side_should_be_expected(
    world: &mut MatchTileGroupWorld,
    side_text: String,
    expected: String,
) {
    let side = parse_side(&side_text);
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.side_queue(side)
            .iter()
            .copied()
            .map(count_text)
            .collect::<Vec<_>>()
            .join(","),
        expected
    );
}

#[then(expr = "the box for a match size of {int} should be {string}")]
fn the_box_for_a_match_size_of_match_size_should_be_expected(
    _: &mut MatchTileGroupWorld,
    match_size: usize,
    expected: String,
) {
    assert_eq!(grid_size_text(GameState::box_size(match_size)), expected);
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut MatchTileGroupWorld, expected: String) {
    let events = &world.events;
    assert_eq!(
        events.iter().map(event_name).collect::<Vec<_>>().join(","),
        expected
    );
}

#[then(expr = "the exploded tiles should be {string}")]
fn the_exploded_tiles_should_be_points(world: &mut MatchTileGroupWorld, points: String) {
    let events = &world.events;
    let explosions: Vec<_> = events
        .iter()
        .filter_map(|event| match event {
            Event::Clear { exploded, .. } => Some(exploded.clone()),
            _ => None,
        })
        .collect();
    let blasts = explosions.concat();
    let cells: Vec<_> = blasts.iter().copied().map(|blast| blast.cell).collect();
    assert_eq!(
        cells
            .iter()
            .copied()
            .map(grid_point_text)
            .collect::<Vec<_>>()
            .join(" "),
        points
    );
}

#[then(expr = "the incoming tiles after drop {int} should be {string}")]
fn the_incoming_tiles_after_drop_number_should_be_expected(
    world: &mut MatchTileGroupWorld,
    number: usize,
    expected: String,
) {
    let events = &world.events;
    let queues: Vec<_> = events
        .iter()
        .filter_map(|event| match event {
            Event::Drop { incoming, .. } => Some(incoming.clone()),
            _ => None,
        })
        .collect();
    let queue = &queues[number - 1];
    assert_eq!(
        queue
            .iter()
            .copied()
            .map(count_text)
            .collect::<Vec<_>>()
            .join(","),
        expected
    );
}

#[then(expr = "a tile should drop from {string} to {string}")]
fn a_tile_should_drop_from_start_to_end(
    world: &mut MatchTileGroupWorld,
    start_text: String,
    end_text: String,
) {
    let start = parse_grid_point(&start_text);
    let end = parse_grid_point(&end_text);
    let events = &world.events;
    let falls: Vec<_> = events
        .iter()
        .filter_map(|event| match event {
            Event::Drop { drops, .. } => Some(drops.clone()),
            _ => None,
        })
        .collect();
    let landed = falls.concat();
    assert!(landed
        .iter()
        .copied()
        .any(|drop| drop.from == start && drop.to == end));
}

#[then(expr = "a new tile should drop from {string} to {string}")]
fn a_new_tile_should_drop_from_start_to_end(
    world: &mut MatchTileGroupWorld,
    start_text: String,
    end_text: String,
) {
    let start = parse_grid_point(&start_text);
    let end = parse_grid_point(&end_text);
    let events = &world.events;
    let falls: Vec<_> = events
        .iter()
        .filter_map(|event| match event {
            Event::Drop { drops, .. } => Some(drops.clone()),
            _ => None,
        })
        .collect();
    let landed = falls.concat();
    assert!(landed
        .iter()
        .copied()
        .any(|drop| drop.is_new && drop.from == start && drop.to == end));
}

#[then(expr = "the score should be {int}")]
fn the_score_should_be_expected(world: &mut MatchTileGroupWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.score, expected);
}

#[then(expr = "the moves left should be {int}")]
fn the_moves_left_should_be_expected(world: &mut MatchTileGroupWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.moves_left, Some(expected));
}

#[then("the moves should be unlimited")]
fn the_moves_should_be_unlimited(world: &mut MatchTileGroupWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.moves_left.is_none());
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut MatchTileGroupWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}

#[then(expr = "the over reason should be {string}")]
fn the_over_reason_should_be_expected(world: &mut MatchTileGroupWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.over_reason.map_or("none", over_reason_name), expected);
}
