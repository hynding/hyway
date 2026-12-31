use std::hint::black_box;

use game_inner_circle::{GameState, Options, Status};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;
/// Every ball the arena takes, all of them there from the start.
const BALLS: usize = 10;

/// A game whose player chases each spot until a ball touches it, over and over.
pub fn runs() -> Vec<Run> {
    let mut random = SeededRng::new(SEED);
    vec![Run::new("inner circle: tick, 10 balls", move || {
        let options = Options {
            starting_balls: BALLS,
            ..Options::default()
        };
        let (mut game, _) = GameState::new(options, &mut random);
        let mut ticks = 0;
        loop {
            game.head_to(game.spot);
            black_box(game.tick(&mut random));
            ticks += 1;
            if game.status != Status::Playing {
                return ticks;
            }
        }
    })]
}
