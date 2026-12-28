use std::hint::black_box;

use game_runner::{Action, GameState, Options, Status};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;
/// Ticks between two actions, so that the player keeps jumping, sliding, shooting and kicking.
const ACTION_INTERVAL: u32 = 10;
const ACTIONS: [Action; 4] = [Action::Jump, Action::Shoot, Action::Slide, Action::Kick];

/// A game played from its start until something hits the player, over and over.
pub fn runs() -> Vec<Run> {
    let mut random = SeededRng::new(SEED);
    vec![Run::new("runner: tick", move || {
        let mut game = GameState::new(Options::default());
        game.start();
        let mut actions = ACTIONS.into_iter().cycle();
        let mut ticks = 0;
        while game.status == Status::Playing {
            if ticks % ACTION_INTERVAL == 0 {
                black_box(actions.next().map(|action| game.act(action)));
            }
            black_box(game.tick(&mut random));
            ticks += 1;
        }
        ticks
    })]
}
