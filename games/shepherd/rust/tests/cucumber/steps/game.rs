use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_shepherd::{distance, GameState, SeededRng, Status};

use crate::parsing::{panic_message, parse_options, status_name};
use crate::world::ShepherdWorld;

#[given("the options")]
fn options(world: &mut ShepherdWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given(expr = "a seeded random with seed {int}")]
fn seeded(world: &mut ShepherdWorld, seed: u64) {
    world.rng = SeededRng::new(seed);
}

#[when("I start a new game")]
fn start(world: &mut ShepherdWorld) {
    world.state = Some(GameState::new(world.options, &mut world.rng));
}

#[then(expr = "starting a new game should fail with {string}")]
fn start_fails(world: &mut ShepherdWorld, message: String) {
    let options = world.options;
    let rng = &mut world.rng;
    assert_eq!(panic_message(|| GameState::new(options, rng)), message);
}

#[then(expr = "the game should be at round {int} of {int}")]
fn at_round(world: &mut ShepherdWorld, round: usize, rounds: usize) {
    assert_eq!(world.game().round, round);
    assert_eq!(world.game().options.rounds, rounds);
}

#[then(expr = "the game should be {string}")]
fn status(world: &mut ShepherdWorld, expected: String) {
    assert_eq!(status_name(world.game().status), expected);
}

#[then("the game should be over")]
fn over(world: &mut ShepherdWorld) {
    assert_ne!(world.game().status, Status::Playing);
}

#[then(expr = "every critter should look like something between {int} and {int}")]
fn looks_in_range(world: &mut ShepherdWorld, min: u8, max: u8) {
    let game = world.game();
    let range = f64::from(min)..=f64::from(max);
    for critter in game.pens.iter().chain(std::iter::once(&game.critter)) {
        assert_eq!(critter.features.len(), 3);
        assert!(critter.features.iter().all(|value| range.contains(value)));
    }
}

#[then(expr = "the herds should look at least {float} apart")]
fn herds_apart(world: &mut ShepherdWorld, apart: f64) {
    let herds = &world.game().herds;
    assert!(distance(&herds[0], &herds[1]) >= apart);
}
