use cucumber::{given, then, when};
use game_match_tile_group::Event;

use crate::parsing::{event_name, parse_point};
use crate::world::MatchTileGroupWorld;

#[given(regex = r"^I swap (-?\d+,-?\d+) with (-?\d+,-?\d+)$")]
#[when(regex = r"^I swap (-?\d+,-?\d+) with (-?\d+,-?\d+)$")]
fn swap(world: &mut MatchTileGroupWorld, from: String, to: String) {
    let game = world.state.as_mut().expect("no game: add a step that creates the board or a new game");
    world.events = game.swap(parse_point(&from), parse_point(&to), &mut world.rng);
}

#[then(expr = "the swap should be {string}")]
fn swap_outcome(world: &mut MatchTileGroupWorld, outcome: String) {
    let name = match world.events.first() {
        Some(Event::Swap { .. }) => "accepted",
        Some(Event::Reject { .. }) => "rejected",
        _ => "none",
    };
    assert_eq!(name, outcome);
}

#[then(expr = "the events should be {string}")]
fn events_should_be(world: &mut MatchTileGroupWorld, names: String) {
    let actual: Vec<&str> = world.events.iter().map(event_name).collect();
    assert_eq!(actual.join(", "), names);
}

fn assert_drop(world: &MatchTileGroupWorld, from: &str, to: &str, is_new: bool) {
    let (from, to) = (parse_point(from), parse_point(to));
    let found = world.events.iter().any(|event| match event {
        Event::Drop { drops } => drops.iter().any(|d| d.is_new == is_new && d.from == from && d.to == to),
        _ => false,
    });
    assert!(found, "no matching drop from {from:?} to {to:?}");
}

#[then(regex = r"^a new tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$")]
fn new_tile_drops(world: &mut MatchTileGroupWorld, from: String, to: String) {
    assert_drop(world, &from, &to, true);
}

#[then(regex = r"^a tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$")]
fn tile_drops(world: &mut MatchTileGroupWorld, from: String, to: String) {
    assert_drop(world, &from, &to, false);
}
