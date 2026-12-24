import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { newGame, start, togglePause, tickIntervalMs } from "../src/index.ts";
import { deathReasonName, parseOptions } from "./parsing.ts";
import type { SnakeWorld } from "./world.ts";

Given("the options", function (this: SnakeWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("a new game with seed {int}", function (this: SnakeWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed)).state;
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

Then("the status should be {string}", function (this: SnakeWorld, status: string) {
  assert.equal(this.game.status, status);
});

Then("the death reason should be {string}", function (this: SnakeWorld, reason: string) {
  assert.equal(deathReasonName(this.game.deathReason), reason);
});

Then("the score should be {int}", function (this: SnakeWorld, score: number) {
  assert.equal(this.game.score, score);
});

Then("the tick interval should be {int} ms", function (this: SnakeWorld, interval: number) {
  assert.equal(tickIntervalMs(this.game), interval);
});

Given("the tick interval is {int} ms", function (this: SnakeWorld, interval: number) {
  assert.equal(tickIntervalMs(this.game), interval);
});
