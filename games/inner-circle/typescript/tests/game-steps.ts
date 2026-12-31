import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem, getSeededRandom, getVectorDifference, getVectorLength } from "hyway/core";
import {
  ARENA_RADIUS,
  ARRIVING_TICKS,
  getMiddle,
  headTo,
  newGame,
  steer,
  tick,
  togglePause,
} from "../src/index.ts";
import { eventName, parseOptions, parseVector, statusName } from "./parsing.ts";
import type { InnerCircleWorld } from "./world.ts";

Given("the options", function (this: InnerCircleWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("a new game", function (this: InnerCircleWorld) {
  this.random = getSeededRandom(1);
  const random = this.known(this.random, "random");
  ({ state: this.state, events: this.events } = newGame(this.options, random));
});

Given("the player is at {string}", function (this: InnerCircleWorld, atText: string) {
  const at = parseVector(atText);
  this.state = { ...this.game, player: at };
});

Given("the spot is at {string}", function (this: InnerCircleWorld, atText: string) {
  const at = parseVector(atText);
  this.state = { ...this.game, spot: at };
});

Given(
  "a ball at {string} moving {string}",
  function (this: InnerCircleWorld, atText: string, velocityText: string) {
    const at = parseVector(atText);
    const velocity = parseVector(velocityText);
    this.state = {
      ...this.game,
      balls: [...this.game.balls, { id: this.game.nextId, at, velocity, ticks: ARRIVING_TICKS }],
    };
    this.state = { ...this.game, nextId: this.game.nextId + 1 };
  },
);

Given("the spot has waited {int} ticks", function (this: InnerCircleWorld, waited: number) {
  this.state = { ...this.game, spotTicks: waited };
});

When("I steer {string}", function (this: InnerCircleWorld, wayText: string) {
  const way = parseVector(wayText);
  this.state = steer(this.game, way);
});

When("I head to {string}", function (this: InnerCircleWorld, placeText: string) {
  const place = parseVector(placeText);
  this.state = headTo(this.game, place);
});

When("I toggle pause", function (this: InnerCircleWorld) {
  this.state = togglePause(this.game);
});

When("the game ticks", function (this: InnerCircleWorld) {
  const random = this.known(this.random, "random");
  ({ state: this.state, events: this.events } = tick(this.game, random));
});

When("the game ticks {int} times", function (this: InnerCircleWorld, times: number) {
  const random = this.known(this.random, "random");
  for (let turn = 0; turn < times; turn += 1) {
    ({ state: this.state, events: this.events } = tick(this.game, random));
  }
});

Then("a new game should fail with {string}", function (this: InnerCircleWorld, message: string) {
  assert.throws(() => newGame(this.options, getSeededRandom(0)), { name: "RangeError", message });
});

Then("the status should be {string}", function (this: InnerCircleWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});

Then(
  "the player should be about at {float},{float}",
  function (this: InnerCircleWorld, across: number, down: number) {
    assert.ok(Math.abs(this.game.player.x - across) < 0.001);
    assert.ok(Math.abs(this.game.player.y - down) < 0.001);
  },
);

Then(
  "ball {int} should be about at {string}",
  function (this: InnerCircleWorld, place: number, expectedText: string) {
    const expected = parseVector(expectedText);
    const found = getRequiredItem(this.game.balls, place);
    const foundPlace = found.at;
    assert.ok(Math.abs(foundPlace.x - expected.x) < 0.001);
    assert.ok(Math.abs(foundPlace.y - expected.y) < 0.001);
  },
);

Then("the number of balls should be {int}", function (this: InnerCircleWorld, expected: number) {
  assert.equal(this.game.balls.length, expected);
});

Then("the spots collected should be {int}", function (this: InnerCircleWorld, expected: number) {
  assert.equal(this.game.collected, expected);
});

Then("the score should be {int}", function (this: InnerCircleWorld, expected: number) {
  assert.equal(this.game.score, expected);
});

Then("the events should be {string}", function (this: InnerCircleWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the events should include {string}", function (this: InnerCircleWorld, expected: string) {
  const events = this.events;
  assert.ok(events.some((each) => eventName(each) === expected));
});

Then("there should be no events", function (this: InnerCircleWorld) {
  const events = this.events;
  assert.ok(events.length === 0);
});

Then("everything should be in the arena", function (this: InnerCircleWorld) {
  const playerOffset = getVectorDifference(this.game.player, getMiddle());
  assert.ok(getVectorLength(playerOffset) < ARENA_RADIUS);
  const spotOffset = getVectorDifference(this.game.spot, getMiddle());
  assert.ok(getVectorLength(spotOffset) < ARENA_RADIUS);
  for (const ball of this.game.balls) {
    const ballOffset = getVectorDifference(ball.at, getMiddle());
    assert.ok(getVectorLength(ballOffset) < ARENA_RADIUS);
  }
});
