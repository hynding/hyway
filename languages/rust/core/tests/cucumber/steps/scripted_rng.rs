use cucumber::{then, when};
use hyway_core::math::random::{random_integer, ScriptedRng};

use super::machine_learning::parsing::panic_message;
use crate::world::{join, CoreWorld};

#[when(expr = "I draw {int} random integers below {int} from the scripted picks {string}")]
fn draw(world: &mut CoreWorld, draws: usize, count: usize, picks: String) {
    let picks: Vec<usize> = picks
        .split(',')
        .map(|pick| pick.parse().expect("a pick is a whole number"))
        .collect();
    let mut rng = ScriptedRng::new(&picks, count);
    let last = i64::try_from(count).expect("the count fits in an i64") - 1;
    world.text = join((0..draws).map(|_| random_integer(0, last, &mut rng)));
}

#[then(expr = "the drawn integers should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}

#[then(expr = "a scripted random with no picks should fail with {string}")]
fn fails(_: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| ScriptedRng::new(&[], 1)), message);
}
