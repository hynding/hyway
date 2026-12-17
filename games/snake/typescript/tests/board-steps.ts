import assert from "node:assert/strict";
import { Given, Then } from "@cucumber/cucumber";
import { formatPoints, parsePoints } from "./parsing.ts";
import type { SnakeWorld } from "./world.ts";

Given("the snake is at {string}", function (this: SnakeWorld, points: string) {
  this.state = { ...this.game, snake: parsePoints(points) };
});

Given("the food is at {int},{int}", function (this: SnakeWorld, x: number, y: number) {
  this.state = { ...this.game, food: { x, y } };
});

Then("the snake should be at {string}", function (this: SnakeWorld, points: string) {
  assert.equal(formatPoints(this.game.snake), points);
});

Then("the food should not be on the snake", function (this: SnakeWorld) {
  const food = this.game.food;
  assert.ok(food, "no food on the board");
  assert.ok(
    !this.game.snake.some(({ x, y }) => x === food.x && y === food.y),
    "food is on the snake",
  );
});
