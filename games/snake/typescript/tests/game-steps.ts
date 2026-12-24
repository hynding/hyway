import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom, isSameGridPoint } from "hyway/core";
import { newGame, setDirection, start, tick, tickIntervalMs, togglePause } from "../src/index.ts";
import {
  deathReasonName,
  directionName,
  eventName,
  gridPointText,
  parseDirection,
  parseGridPoint,
  parseOptions,
  statusName,
} from "./parsing.ts";
import type { SnakeWorld } from "./world.ts";

Given("the options", function (this: SnakeWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("a new game with seed {int}", function (this: SnakeWorld, seed: number) {
  this.random = getSeededRandom(seed);
  const random = this.known(this.random, "random");
  ({ state: this.state, events: this.events } = newGame(this.options, random));
});

Given("the game has started", function (this: SnakeWorld) {
  this.state = start(this.game);
});

Given("the game is paused", function (this: SnakeWorld) {
  this.state = togglePause(this.game);
});

When("I toggle pause", function (this: SnakeWorld) {
  this.state = togglePause(this.game);
});

When("the game ticks", function (this: SnakeWorld) {
  const random = this.known(this.random, "random");
  ({ state: this.state, events: this.events } = tick(this.game, random));
});

When("the game ticks {int} times", function (this: SnakeWorld, times: number) {
  const random = this.known(this.random, "random");
  for (let turn = 0; turn < times; turn += 1) {
    ({ state: this.state, events: this.events } = tick(this.game, random));
  }
});

When("I turn {string}", function (this: SnakeWorld, directionsText: string) {
  const directions = directionsText.split(",").map(parseDirection);
  for (const turn of directions) {
    this.state = setDirection(this.game, turn);
  }
});

Given("I have turned {string}", function (this: SnakeWorld, directionsText: string) {
  const directions = directionsText.split(",").map(parseDirection);
  for (const turn of directions) {
    this.state = setDirection(this.game, turn);
  }
});

Given("the snake is at {string}", function (this: SnakeWorld, pointsText: string) {
  const points = pointsText.split(" ").map(parseGridPoint);
  this.state = { ...this.game, snake: points };
});

Given("the food is at {int},{int}", function (this: SnakeWorld, x: number, y: number) {
  this.state = { ...this.game, food: { x, y } };
});

Given("the tick interval is {int} ms", function (this: SnakeWorld, expected: number) {
  assert.equal(tickIntervalMs(this.game), expected);
});

Then("the tick interval should be {int} ms", function (this: SnakeWorld, expected: number) {
  assert.equal(tickIntervalMs(this.game), expected);
});

Then("the status should be {string}", function (this: SnakeWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});

Then("the death reason should be {string}", function (this: SnakeWorld, expected: string) {
  assert.equal(
    this.game.deathReason === null ? "none" : deathReasonName(this.game.deathReason),
    expected,
  );
});

Then("the score should be {int}", function (this: SnakeWorld, expected: number) {
  assert.equal(this.game.score, expected);
});

Then("the direction should be {string}", function (this: SnakeWorld, expected: string) {
  assert.equal(directionName(this.game.direction), expected);
});

Then("the snake should be at {string}", function (this: SnakeWorld, points: string) {
  assert.equal(this.game.snake.map(gridPointText).join(" "), points);
});

Then("the food should not be on the snake", function (this: SnakeWorld) {
  const food = this.game.food;
  assert.ok(food !== null);
  assert.ok(!this.game.snake.some((each) => isSameGridPoint(each, food)));
});

Then("the queued turns should be {string}", function (this: SnakeWorld, directions: string) {
  assert.equal(this.game.inputQueue.map(directionName).join(","), directions);
});

Then("no turn should be queued", function (this: SnakeWorld) {
  assert.ok(this.game.inputQueue.length === 0);
});

Then("the events should be {string}", function (this: SnakeWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the events should include {string}", function (this: SnakeWorld, expected: string) {
  const events = this.events;
  assert.ok(events.some((each) => eventName(each) === expected));
});

Then("there should be no events", function (this: SnakeWorld) {
  const events = this.events;
  assert.ok(events.length === 0);
});
