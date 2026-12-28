import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import {
  act,
  getObstacleBody,
  getScore,
  getSpawnGap,
  getSpeed,
  getWaveSize,
  newGame,
  start,
  tick,
  togglePause,
} from "../src/index.ts";
import {
  eventName,
  movementName,
  obstacleKindName,
  parseAction,
  parseObstacleKind,
  parseOptions,
  statusName,
} from "./parsing.ts";
import type { RunnerWorld } from "./world.ts";

Given("the options", function (this: RunnerWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("a new game", function (this: RunnerWorld) {
  this.random = getSeededRandom(1);
  this.state = newGame(this.options);
});

Given("the game has started", function (this: RunnerWorld) {
  this.state = start(this.game);
});

Given("the game is paused", function (this: RunnerWorld) {
  this.state = togglePause(this.game);
});

When("I toggle pause", function (this: RunnerWorld) {
  this.state = togglePause(this.game);
});

Given("a {string} at {int}", function (this: RunnerWorld, kindText: string, x: number) {
  const kind = parseObstacleKind(kindText);
  const body = getObstacleBody(kind, x);
  this.state = {
    ...this.game,
    obstacles: [
      ...this.game.obstacles,
      { id: this.game.nextId, kind, body, defeated: false, ticks: 0 },
    ],
  };
  this.state = { ...this.game, nextId: this.game.nextId + 1 };
});

Given("the distance is {int}", function (this: RunnerWorld, units: number) {
  this.state = { ...this.game, distance: units };
});

When("the game ticks", function (this: RunnerWorld) {
  const random = this.known(this.random, "random");
  ({ state: this.state, events: this.events } = tick(this.game, random));
});

When("the game ticks {int} times", function (this: RunnerWorld, times: number) {
  const random = this.known(this.random, "random");
  for (let turn = 0; turn < times; turn += 1) {
    ({ state: this.state, events: this.events } = tick(this.game, random));
  }
});

Given("the game has ticked {int} times", function (this: RunnerWorld, times: number) {
  const random = this.known(this.random, "random");
  for (let turn = 0; turn < times; turn += 1) {
    ({ state: this.state, events: this.events } = tick(this.game, random));
  }
});

When("I press {string}", function (this: RunnerWorld, actionsText: string) {
  const actions = actionsText.split(",").map(parseAction);
  for (const pressed of actions) {
    ({ state: this.state, events: this.events } = act(this.game, pressed));
  }
});

Given("I have pressed {string}", function (this: RunnerWorld, actionsText: string) {
  const actions = actionsText.split(",").map(parseAction);
  for (const pressed of actions) {
    ({ state: this.state, events: this.events } = act(this.game, pressed));
  }
});

Then("a new game should fail with {string}", function (this: RunnerWorld, message: string) {
  assert.throws(() => newGame(this.options), { name: "RangeError", message });
});

Then("the status should be {string}", function (this: RunnerWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});

Then("the death cause should be {string}", function (this: RunnerWorld, expected: string) {
  assert.equal(
    this.game.deathCause === null ? "none" : obstacleKindName(this.game.deathCause),
    expected,
  );
});

Then("the death ticks should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(this.game.deathTicks, expected);
});

Then("the distance should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(this.game.distance, expected);
});

Then("the score should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(getScore(this.game), expected);
});

Then("the speed should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(getSpeed(this.game), expected);
});

Then("the spawn gap should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(getSpawnGap(this.game), expected);
});

Then("the wave size should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(getWaveSize(this.game), expected);
});

Then("the player should be {string}", function (this: RunnerWorld, expected: string) {
  assert.equal(movementName(this.game.movement), expected);
});

Then("the altitude should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(this.game.altitude, expected);
});

Then("the {string} should be defeated", function (this: RunnerWorld, kindText: string) {
  const kind = parseObstacleKind(kindText);
  assert.ok(this.game.obstacles.some((obstacle) => obstacle.kind === kind && obstacle.defeated));
});

Then("the number of obstacles should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(this.game.obstacles.length, expected);
});

Then("the number of shots should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(this.game.projectiles.length, expected);
});

Then("the events should be {string}", function (this: RunnerWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the events should include {string}", function (this: RunnerWorld, expected: string) {
  const events = this.events;
  assert.ok(events.some((each) => eventName(each) === expected));
});

Then("there should be no events", function (this: RunnerWorld) {
  const events = this.events;
  assert.ok(events.length === 0);
});
