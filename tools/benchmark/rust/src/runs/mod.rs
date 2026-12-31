//! The calls that are measured, game by game.

mod game_2048;
mod ice_slide;
mod inner_circle;
mod match_tile_group;
mod queue_sort;
mod run;
mod runner;
mod shepherd;
mod snake;

pub use run::Run;

/// Every call that is measured, in the order they are printed.
pub fn runs() -> Vec<Run> {
    [
        snake::runs(),
        ice_slide::runs(),
        game_2048::runs(),
        runner::runs(),
        queue_sort::runs(),
        match_tile_group::runs(),
        shepherd::runs(),
        inner_circle::runs(),
    ]
    .into_iter()
    .flatten()
    .collect()
}
