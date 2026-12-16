import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { setDirection, tick } from "../src/index.ts";
import { eventName, parseDirections } from "./parsing.ts";
import type { SnakeWorld } from "./world.ts";

// Food placement after eating is random; a fixed seed keeps runs repeatable.
const TICK_SEED = 1;

function tickTimes(world: SnakeWorld, count: number): void {
  const random = getSeededRandom(TICK_SEED);
  for (let i = 0; i < count; i++) {
    const result = tick(world.game, random);
    world.state = result.state;
    world.events = result.events;
  }
}

function turn(world: SnakeWorld, directions: string): void {
  world.state = parseDirections(directions).reduce(setDirection, world.game);
}

When("the game ticks", function (this: SnakeWorld) {
  tickTimes(this, 1);
});

When("the game ticks {int} times", function (this: SnakeWorld, count: number) {
  tickTimes(this, count);
});

When("I turn {string}", function (this: SnakeWorld, directions: string) {
  turn(this, directions);
});

Given("I have turned {string}", function (this: SnakeWorld, directions: string) {
  turn(this, directions);
});

Then("the direction should be {string}", function (this: SnakeWorld, direction: string) {
  assert.equal(this.game.direction, direction);
});

Then("the queued turns should be {string}", function (this: SnakeWorld, directions: string) {
  assert.equal(this.game.inputQueue.join(","), directions);
});

Then("no turn should be queued", function (this: SnakeWorld) {
  assert.deepEqual(this.game.inputQueue, []);
});

Then("the events should be {string}", function (this: SnakeWorld, names: string) {
  assert.equal(this.events.map(eventName).join(","), names);
});

Then("the events should include {string}", function (this: SnakeWorld, name: string) {
  assert.ok(
    this.events.some((event) => eventName(event) === name),
    `no "${name}" event`,
  );
});

Then("there should be no events", function (this: SnakeWorld) {
  assert.deepEqual(this.events, []);
});
