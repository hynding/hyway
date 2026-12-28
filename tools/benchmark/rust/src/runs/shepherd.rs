use std::hint::black_box;

use game_shepherd::{GameState, Kind, Options};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;

pub fn runs() -> Vec<Run> {
    vec![new_game_run(), sort_run()]
}

fn new_game_run() -> Run {
    let mut random = SeededRng::new(SEED);
    Run::new("shepherd: new game", move || {
        black_box(GameState::new(Options::default(), &mut random));
        1
    })
}

/// The first round again and again, each on a copy of the game: the shepherd grows both of its
/// forests to answer.
fn sort_run() -> Run {
    let mut random = SeededRng::new(SEED);
    let game = GameState::new(Options::default(), &mut random);
    Run::new("shepherd: sort", move || {
        let mut game = game.clone();
        black_box(game.sort(Kind::Left, &mut random));
        1
    })
}
