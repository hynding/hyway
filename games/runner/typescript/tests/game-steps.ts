import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { newGame, start, togglePause } from "../src/index.ts";
import { parseOptions } from "./parsing.ts";
import type { RunnerWorld } from "./world.ts";

Given("the options", function (this: RunnerWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("a new game", function (this: RunnerWorld) {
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

Then("the status should be {string}", function (this: RunnerWorld, status: string) {
  assert.equal(this.game.status, status);
});

Then("the death cause should be {string}", function (this: RunnerWorld, cause: string) {
  assert.equal(this.game.deathCause ?? "none", cause);
});

Then("the death ticks should be {int}", function (this: RunnerWorld, ticks: number) {
  assert.equal(this.game.deathTicks, ticks);
});

Then("the score should be {int}", function (this: RunnerWorld, score: number) {
  assert.equal(this.game.score, score);
});

Then("a new game should fail with {string}", function (this: RunnerWorld, message: string) {
  assert.throws(() => newGame(this.options), { name: "RangeError", message });
});
