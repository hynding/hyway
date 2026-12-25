use cucumber::{then, when};
use game_ice_slide::Direction;

use crate::parsing::direction_name;
use crate::world::IceSlideWorld;

fn required_solution(world: &IceSlideWorld) -> Vec<Direction> {
    world.game().solution().expect("the level has no solution")
}

#[when("I follow the solution")]
fn follow_solution(world: &mut IceSlideWorld) {
    for direction in required_solution(world) {
        world.events = world.game_mut().slide(direction);
    }
}

#[then(expr = "the par should be {int}")]
fn par_should_be(world: &mut IceSlideWorld, par: usize) {
    assert_eq!(world.game().par, Some(par));
}

#[then(expr = "the solution should be {string}")]
fn solution_should_be(world: &mut IceSlideWorld, directions: String) {
    let names: Vec<_> = required_solution(world)
        .into_iter()
        .map(direction_name)
        .collect();
    assert_eq!(names.join(","), directions);
}

#[then(expr = "the hint should be {string}")]
fn hint_should_be(world: &mut IceSlideWorld, direction: String) {
    let hint = world.game().hint().map_or("none", direction_name);
    assert_eq!(hint, direction);
}

#[then("the level should have no solution")]
fn no_solution(world: &mut IceSlideWorld) {
    assert_eq!(world.game().solution(), None);
    assert_eq!(world.game().par, None);
}

#[then("the moves should equal the par")]
fn moves_equal_par(world: &mut IceSlideWorld) {
    let game = world.game();
    assert_eq!(Some(game.moves as usize), game.par);
}
