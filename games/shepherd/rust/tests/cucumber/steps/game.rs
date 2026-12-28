use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_shepherd::{Critter, GameState, Status};
use hyway_core::math::geometry::euclidean_distance;
use hyway_core::math::random::SeededRng;

use crate::parsing::{
    event_name, kind_name, parse_critter_table, parse_kind, parse_number, parse_options,
    refusal_message, status_name,
};
use crate::world::ShepherdWorld;

#[given("the options")]
fn the_options(world: &mut ShepherdWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given("the penned critters")]
fn the_penned_critters(world: &mut ShepherdWorld, step: &Step) {
    let rows = parse_critter_table(step);
    world.herd_critters = Some(rows);
}

#[given(expr = "only the {string} pen has critters")]
fn only_the_pen_pen_has_critters(world: &mut ShepherdWorld, pen_text: String) {
    let pen = parse_kind(&pen_text);
    let herd_critters = world
        .herd_critters
        .as_ref()
        .expect("no herd critters: add a step that sets it");
    world.herd_critters = Some(GameState::herd(herd_critters, pen));
}

#[given(expr = "the critter is a {string} critter that looks like {string}")]
fn the_critter_is_a_kind_critter_that_looks_like_look(
    world: &mut ShepherdWorld,
    kind_text: String,
    look_text: String,
) {
    let kind = parse_kind(&kind_text);
    let look = look_text.split(',').map(parse_number).collect::<Vec<_>>();
    let herd_critters = world
        .herd_critters
        .as_ref()
        .expect("no herd critters: add a step that sets it");
    world.newcomer = Some(Critter { look, kind });
    let newcomer = world
        .newcomer
        .as_ref()
        .expect("no newcomer: add a step that sets it");
    world.state = Some(GameState::from_pens(
        herd_critters,
        newcomer.clone(),
        world.options,
    ));
}

#[when(expr = "I start a new game with seed {int}")]
fn i_start_a_new_game_with_seed_seed(world: &mut ShepherdWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I sort the critter into {string} with seed {int}")]
fn i_sort_the_critter_into_choice_with_seed_seed(
    world: &mut ShepherdWorld,
    choice_text: String,
    seed: u64,
) {
    let choice = parse_kind(&choice_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.sort(choice, &mut SeededRng::new(seed));
}

#[when(expr = "I sort every critter into {string} with seed {int}")]
fn i_sort_every_critter_into_choice_with_seed_seed(
    world: &mut ShepherdWorld,
    choice_text: String,
    seed: u64,
) {
    let choice = parse_kind(&choice_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    for _ in 0..game.options.rounds {
        world.events = game.sort(choice, &mut SeededRng::new(seed));
    }
}

#[then(expr = "a new game should fail with {string}")]
fn a_new_game_should_fail_with_message(world: &mut ShepherdWorld, message: String) {
    assert_eq!(
        refusal_message(|| GameState::new(world.options, &mut SeededRng::new(0))),
        message
    );
}

#[then(expr = "a game with these pens should fail with {string}")]
fn a_game_with_these_pens_should_fail_with_message(world: &mut ShepherdWorld, message: String) {
    let herd_critters = world
        .herd_critters
        .as_ref()
        .expect("no herd critters: add a step that sets it");
    assert_eq!(
        refusal_message(|| GameState::from_pens(
            herd_critters,
            herd_critters[0].clone(),
            world.options
        )),
        message
    );
}

#[then(expr = "the {string} pen should have {int} critters")]
fn the_pen_pen_should_have_count_critters(
    world: &mut ShepherdWorld,
    pen_text: String,
    count: usize,
) {
    let pen = parse_kind(&pen_text);
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.pen_count(pen), count);
}

#[then(expr = "the game should be at round {int} of {int}")]
fn the_game_should_be_at_round_expected_of_last(
    world: &mut ShepherdWorld,
    expected: usize,
    last: usize,
) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.round, expected);
    assert_eq!(game.options.rounds, last);
}

#[then(expr = "the scores should be {int} for me and {int} for the shepherd")]
fn the_scores_should_be_mine_for_me_and_theirs_for_the_shepherd(
    world: &mut ShepherdWorld,
    mine: usize,
    theirs: usize,
) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.player_score, mine);
    assert_eq!(game.shepherd_score, theirs);
}

#[then(expr = "my score should be {int}")]
fn my_score_should_be_mine(world: &mut ShepherdWorld, mine: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.player_score, mine);
}

#[then("the game should be over")]
fn the_game_should_be_over(world: &mut ShepherdWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_ne!(game.status, Status::Playing);
}

#[then("every critter should look like something between 0 and 1")]
fn every_critter_should_look_like_something_between_0_and_1(world: &mut ShepherdWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.pens.iter().all(|penned| penned
        .look
        .iter()
        .copied()
        .all(|feature| (0.0..=1.0).contains(&feature))));
}

#[then(expr = "the herds should look at least {float} apart")]
fn the_herds_should_look_at_least_distance_apart(world: &mut ShepherdWorld, distance: f64) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(euclidean_distance(&game.herds.left.look, &game.herds.right.look) >= distance);
}

#[then(expr = "the shepherd should have chosen {string}")]
fn the_shepherd_should_have_chosen_expected(world: &mut ShepherdWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.shepherd_choice.map_or("none", kind_name), expected);
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut ShepherdWorld, expected: String) {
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

#[then("nothing should have happened")]
fn nothing_should_have_happened(world: &mut ShepherdWorld) {
    let events = &world.events;
    assert_eq!(events.as_slice(), []);
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut ShepherdWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}
