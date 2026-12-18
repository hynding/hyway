use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_shepherd::{Critter, Event, GameState, Kind, Status};

use crate::parsing::{
    event_name, kind_name, panic_message, parse_features, parse_kind, parse_pens,
};
use crate::world::ShepherdWorld;

#[given("the pens")]
fn pens(world: &mut ShepherdWorld, step: &Step) {
    world.pens = parse_pens(step);
}

#[given(expr = "the critter is a {string} critter that looks like {string}")]
fn critter(world: &mut ShepherdWorld, kind: String, features: String) {
    let critter = Critter {
        kind: parse_kind(&kind),
        features: parse_features(&features),
    };
    world.state = Some(GameState::from_pens(
        world.pens.clone(),
        critter,
        world.options,
    ));
}

#[when(expr = "I sort the critter into {string}")]
fn sort(world: &mut ShepherdWorld, choice: String) {
    let state = world.state.as_mut().expect("no game");
    world.events = state.sort(parse_kind(&choice), &mut world.rng);
}

#[when(expr = "I sort every critter into {string}")]
fn sort_all(world: &mut ShepherdWorld, choice: String) {
    let state = world.state.as_mut().expect("no game");
    while state.status == Status::Playing {
        state.sort(parse_kind(&choice), &mut world.rng);
    }
}

#[then(expr = "the shepherd should have chosen {string}")]
fn shepherd_chose(world: &mut ShepherdWorld, expected: String) {
    let chosen = world.events.iter().find_map(|event| match event {
        Event::Sorted {
            shepherd_choice, ..
        } => Some(kind_name(*shepherd_choice)),
        _ => None,
    });
    assert_eq!(chosen, Some(expected.as_str()));
}

#[then(expr = "the scores should be {int} for me and {int} for the shepherd")]
fn scores(world: &mut ShepherdWorld, mine: usize, shepherds: usize) {
    assert_eq!(world.game().player_score, mine);
    assert_eq!(world.game().shepherd_score, shepherds);
}

#[then(expr = "my score should be {int}")]
fn my_score(world: &mut ShepherdWorld, score: usize) {
    assert_eq!(world.game().player_score, score);
}

#[then(expr = "the {string} pen should have {int} critters")]
fn pen_size(world: &mut ShepherdWorld, pen: String, count: usize) {
    let kind = parse_kind(&pen);
    let penned = world.game().pens.iter().filter(|c| c.kind == kind).count();
    assert_eq!(penned, count);
}

#[then(expr = "the events should be {string}")]
fn events(world: &mut ShepherdWorld, expected: String) {
    let names: Vec<&str> = world.events.iter().map(event_name).collect();
    assert_eq!(names.join(","), expected);
}

#[then(expr = "starting from only the {string} pen should fail with {string}")]
fn one_pen_fails(world: &mut ShepherdWorld, pen: String, message: String) {
    let kind: Kind = parse_kind(&pen);
    let pens: Vec<Critter> = world
        .pens
        .iter()
        .filter(|c| c.kind == kind)
        .cloned()
        .collect();
    let critter = world.game().critter.clone();
    let options = world.options;
    assert_eq!(
        panic_message(|| GameState::from_pens(pens, critter, options)),
        message
    );
}
