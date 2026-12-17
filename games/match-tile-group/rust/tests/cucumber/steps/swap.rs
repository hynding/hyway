use cucumber::{given, then, when};
use game_match_tile_group::{Event, GridPoint};

use crate::parsing::{event_name, format_points, format_tile, parse_point, parse_side};
use crate::world::MatchTileGroupWorld;

#[given(regex = r"^I swap (-?\d+,-?\d+) with (-?\d+,-?\d+)$")]
#[when(regex = r"^I swap (-?\d+,-?\d+) with (-?\d+,-?\d+)$")]
fn swap(world: &mut MatchTileGroupWorld, from: String, to: String) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates the board or a new game");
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
fn incoming_after_drop(
    world: &mut MatchTileGroupWorld,
    side: String,
    drop: usize,
    letters: String,
) {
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
    let from_side: String = world
        .game()
        .lanes()
        .iter()
        .zip(incoming)
        .filter(|(lane, _)| lane.side == side)
        .map(|(_, &tile)| format_tile(tile))
        .collect();
    assert_eq!(from_side, letters);
}

/// Whether each drop from `from` to `to` in the events brought in a new tile.
fn drop_newness(world: &MatchTileGroupWorld, from: &str, to: &str) -> Vec<bool> {
    let (from, to) = (parse_point(from), parse_point(to));
    world
        .events
        .iter()
        .flat_map(|event| match event {
            Event::Drop { drops, .. } => drops.as_slice(),
            _ => &[],
        })
        .filter(|d| d.from == from && d.to == to)
        .map(|d| d.is_new)
        .collect()
}

#[then(regex = r"^a new tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$")]
fn new_tile_drops(world: &mut MatchTileGroupWorld, from: String, to: String) {
    let found = drop_newness(world, &from, &to).contains(&true);
    assert!(found, "no new tile drops from {from} to {to}");
}

#[then(regex = r"^a tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$")]
fn tile_drops(world: &mut MatchTileGroupWorld, from: String, to: String) {
    let found = drop_newness(world, &from, &to).contains(&false);
    assert!(found, "no tile drops from {from} to {to}");
}
