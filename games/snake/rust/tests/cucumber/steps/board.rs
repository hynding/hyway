use cucumber::{given, then};
use game_snake::Point;

use crate::parsing::{format_points, parse_points};
use crate::world::SnakeWorld;

#[given(expr = "the snake is at {string}")]
fn snake_is_at(world: &mut SnakeWorld, points: String) {
    world.game_mut().snake = parse_points(&points);
}

#[given(expr = "the food is at {int},{int}")]
fn food_is_at(world: &mut SnakeWorld, x: i32, y: i32) {
    world.game_mut().food = Some(Point { x, y });
}

#[then(expr = "the snake should be at {string}")]
fn snake_should_be_at(world: &mut SnakeWorld, points: String) {
    assert_eq!(format_points(&world.game().snake), points);
}

#[then("the food should not be on the snake")]
fn food_off_snake(world: &mut SnakeWorld) {
    let food = world.game().food.expect("no food on the board");
    assert!(!world.game().snake.contains(&food), "food is on the snake");
}
