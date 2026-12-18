use cucumber::{then, when};
use game_queue_sort::Status;

use crate::parsing::format_pours;
use crate::world::QueueSortWorld;

#[when("I ask for a solution")]
fn ask_for_solution(world: &mut QueueSortWorld) {
    world.solution = world.game().solve();
}

#[then(expr = "the solution should be {string}")]
fn solution_should_be(world: &mut QueueSortWorld, pours: String) {
    assert_eq!(format_pours(world.solution()), pours);
}

#[then(expr = "the solution should have {int} pours")]
fn solution_length(world: &mut QueueSortWorld, count: usize) {
    assert_eq!(world.solution().len(), count);
}

#[then("following the solution should solve the game")]
fn following_solves(world: &mut QueueSortWorld) {
    let mut game = world.game().clone();
    for pour in world.solution() {
        game.pour(pour.from, pour.to);
    }
    assert_eq!(game.status, Status::Solved);
}

#[then("there should be no solution")]
fn no_solution(world: &mut QueueSortWorld) {
    assert!(world.solution.is_none());
}
