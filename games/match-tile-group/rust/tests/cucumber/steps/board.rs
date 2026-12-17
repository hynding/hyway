use cucumber::gherkin::Step;
use cucumber::{given, then};
use game_match_tile_group::{GameState, GridPoint};

use crate::parsing::{format_grid, format_tile, parse_grid, parse_side, table_rows};
use crate::world::MatchTileGroupWorld;

#[given("the board")]
fn the_board(world: &mut MatchTileGroupWorld, step: &Step) {
    world.state = Some(GameState::from_grid(
        &parse_grid(step),
        world.options.clone(),
        &mut world.rng,
    ));
}

#[then("the board should be")]
fn board_should_be(world: &mut MatchTileGroupWorld, step: &Step) {
    assert_eq!(format_grid(&world.game().to_grid()), table_rows(step));
}

#[then(expr = "the board should be {int} by {int}")]
fn board_size(world: &mut MatchTileGroupWorld, width: usize, height: usize) {
    let grid = world.game().to_grid();
    assert_eq!(grid.len(), height);
    assert!(grid.iter().all(|row| row.len() == width));
}

#[then("the board should have no matches")]
fn no_matches(world: &mut MatchTileGroupWorld) {
    assert_eq!(world.game().matched_cells(), Vec::new());
}

#[then("a swap should be possible")]
fn swap_possible(world: &mut MatchTileGroupWorld) {
    assert!(world.game().can_swap());
}

#[then("the cell sides should be")]
fn cell_sides(world: &mut MatchTileGroupWorld, step: &Step) {
    for (y, row) in table_rows(step).iter().enumerate() {
        for (x, name) in row.iter().enumerate() {
            let point = GridPoint {
                x: x as i32,
                y: y as i32,
            };
            assert_eq!(
                world.game().cell_side(point),
                parse_side(name),
                "side of {x},{y}"
            );
        }
    }
}

#[then(expr = "there should be {int} incoming tiles")]
fn incoming_count(world: &mut MatchTileGroupWorld, count: usize) {
    assert_eq!(world.game().incoming.len(), count);
}

#[then(expr = "the incoming tiles from the {string} should be {string}")]
fn incoming_from_side(world: &mut MatchTileGroupWorld, side: String, letters: String) {
    let game = world.game();
    let side = parse_side(&side);
    let from_side: String = game
        .lanes()
        .iter()
        .zip(&game.incoming)
        .filter(|(lane, _)| lane.side == side)
        .map(|(_, &tile)| format_tile(tile))
        .collect();
    assert_eq!(from_side, letters);
}
