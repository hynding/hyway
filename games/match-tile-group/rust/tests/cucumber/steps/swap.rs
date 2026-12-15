use cucumber::{given, then, when};
use game_match_tile_group::{Event, GridPoint};

use crate::parsing::{event_name, format_points, format_tile, parse_point, parse_side};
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

#[then(expr = "the exploded tiles should be {string}")]
fn exploded_tiles(world: &mut MatchTileGroupWorld, points: String) {
    let exploded: Vec<GridPoint> = world
        .events
        .iter()
        .flat_map(|event| match event {
            Event::Clear { exploded, .. } => exploded.iter().map(|e| e.cell).collect(),
            _ => Vec::new(),
        })
        .collect();
    assert_eq!(format_points(&exploded), points);
}

#[then(expr = "the incoming tiles from the {string} after drop {int} should be {string}")]
fn incoming_after_drop(world: &mut MatchTileGroupWorld, side: String, drop: usize, letters: String) {
    let incoming = world
        .events
        .iter()
        .filter_map(|event| match event {
            Event::Drop { incoming, .. } => Some(incoming),
            _ => None,
        })
        .nth(drop - 1)
        .unwrap_or_else(|| panic!("there is no drop {drop}"));
    let side = parse_side(&side);
    let from_side: String =
        world.game().lanes().iter().zip(incoming).filter(|(lane, _)| lane.side == side).map(|(_, &tile)| format_tile(tile)).collect();
    assert_eq!(from_side, letters);
}

fn assert_drop(world: &MatchTileGroupWorld, from: &str, to: &str, is_new: bool) {
    let (from, to) = (parse_point(from), parse_point(to));
    let found = world.events.iter().any(|event| match event {
        Event::Drop { drops, .. } => drops.iter().any(|d| d.is_new == is_new && d.from == from && d.to == to),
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
