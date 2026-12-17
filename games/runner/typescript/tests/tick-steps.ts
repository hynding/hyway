import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { act, tick } from "../src/index.ts";
import type { GameEvent } from "../src/index.ts";
import { eventName, parseActions } from "./parsing.ts";
import type { RunnerWorld } from "./world.ts";

// Wave patterns are picked at random; a fixed seed keeps runs repeatable.
const TICK_SEED = 1;

/** Ticks `count` times and keeps every event of those ticks. */
function tickTimes(world: RunnerWorld, count: number): void {
  const random = getSeededRandom(TICK_SEED);
  const events: GameEvent[] = [];
  for (let i = 0; i < count; i++) {
    const result = tick(world.game, random);
    world.state = result.state;
    events.push(...result.events);
  }
  world.events = events;
}

/** Sends each action in order, within the same tick. */
function press(world: RunnerWorld, actions: string): void {
  const events: GameEvent[] = [];
  for (const action of parseActions(actions)) {
    const result = act(world.game, action);
    world.state = result.state;
    events.push(...result.events);
  }
  world.events = events;
}

When("the game ticks", function (this: RunnerWorld) {
  tickTimes(this, 1);
});

When("the game ticks {int} times", function (this: RunnerWorld, count: number) {
  tickTimes(this, count);
});

Given("the game has ticked {int} times", function (this: RunnerWorld, count: number) {
  tickTimes(this, count);
});

When("I press {string}", function (this: RunnerWorld, actions: string) {
  press(this, actions);
});

Given("I have pressed {string}", function (this: RunnerWorld, actions: string) {
  press(this, actions);
});

Then("the events should be {string}", function (this: RunnerWorld, names: string) {
  assert.equal(this.events.map(eventName).join(","), names);
});

Then("the events should include {string}", function (this: RunnerWorld, name: string) {
  assert.ok(
    this.events.some((event) => eventName(event) === name),
    `no "${name}" event`,
  );
});

Then("there should be no events", function (this: RunnerWorld) {
  assert.deepEqual(this.events, []);
});
