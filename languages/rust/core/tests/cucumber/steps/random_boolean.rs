use cucumber::{then, when};
use hyway_core::math::random::{random_boolean, Rng};

use crate::world::CoreWorld;

pub struct Fixed(pub f64);

impl Rng for Fixed {
    fn next_f64(&mut self) -> f64 {
        self.0
    }
}

#[when(expr = "I roll a random boolean with probability {float} and a fixed random of {float}")]
fn roll(world: &mut CoreWorld, probability: f64, fixed: f64) {
    world.boolean = random_boolean(probability, &mut Fixed(fixed));
}

#[then(expr = "the random boolean should be {word}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.boolean, expected == "true");
}

#[then(expr = "a random boolean with probability {float} should panic")]
fn panics(_: &mut CoreWorld, probability: f64) {
    let outcome = std::panic::catch_unwind(|| random_boolean(probability, &mut Fixed(0.0)));
    assert!(outcome.is_err());
}
