import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import type { Direction } from "hyway/core";
import { move, newGame, slide } from "../src/index.ts";
import { eventName, parseOptions } from "./parsing.ts";
import type { Game2048World } from "./world.ts";

Given("the options", function (this: Game2048World, table: DataTable) {
  this.options = parseOptions(table);
});

When("I start a new game with seed {int}", function (this: Game2048World, seed: number) {
  this.lastResult = newGame(getSeededRandom(seed), this.options);
  this.state = this.lastResult.state;
});

When("I start two new games with seed {int}", function (this: Game2048World, seed: number) {
  this.comparedStates = [
    newGame(getSeededRandom(seed), this.options).state,
    newGame(getSeededRandom(seed), this.options).state,
  ];
});

When("I slide {string}", function (this: Game2048World, direction: Direction) {
  this.lastResult = slide(this.game, direction);
  this.state = this.lastResult.state;
});

When(
  "I move {string} with seed {int}",
  function (this: Game2048World, direction: Direction, seed: number) {
    this.lastResult = move(this.game, direction, getSeededRandom(seed), this.options);
    this.state = this.lastResult.state;
  },
);

Then("nothing should have moved", function (this: Game2048World) {
  assert.equal(this.result.moved, false);
});

Then("the board should have changed", function (this: Game2048World) {
  assert.equal(this.result.moved, true);
});

Then("the score gained should be {int}", function (this: Game2048World, score: number) {
  assert.equal(this.result.scoreGained, score);
});

Then("the events should be {string}", function (this: Game2048World, names: string) {
  assert.equal(this.events.map(eventName).join(","), names);
});

Then("the events should include {string}", function (this: Game2048World, name: string) {
  assert.ok(
    this.events.some((event) => eventName(event) === name),
    `no "${name}" event`,
  );
});
