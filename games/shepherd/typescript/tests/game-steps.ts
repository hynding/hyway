import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { distance, newGame } from "../src/index.ts";
import { parseOptions } from "./parsing.ts";
import type { ShepherdWorld } from "./world.ts";

Given("the options", function (this: ShepherdWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("a seeded random with seed {int}", function (this: ShepherdWorld, seed: number) {
  this.random = getSeededRandom(seed);
});

When("I start a new game", function (this: ShepherdWorld) {
  this.state = newGame(this.options, this.random);
});

Then(
  "starting a new game should fail with {string}",
  function (this: ShepherdWorld, message: string) {
    assert.throws(() => newGame(this.options, this.random), { message });
  },
);

Then(
  "the game should be at round {int} of {int}",
  function (this: ShepherdWorld, round: number, rounds: number) {
    assert.equal(this.game.round, round);
    assert.equal(this.game.options.rounds, rounds);
  },
);

Then("the game should be {string}", function (this: ShepherdWorld, status: string) {
  assert.equal(this.game.status, status);
});

Then("the game should be over", function (this: ShepherdWorld) {
  assert.notEqual(this.game.status, "playing");
});

Then(
  "every critter should look like something between {int} and {int}",
  function (this: ShepherdWorld, min: number, max: number) {
    const critters = [...this.game.pens, this.game.critter];
    for (const critter of critters) {
      assert.equal(critter.features.length, 3);
      assert.ok(critter.features.every((value) => value >= min && value <= max));
    }
  },
);

Then("the herds should look at least {float} apart", function (this: ShepherdWorld, apart: number) {
  const [left = [], right = []] = this.game.herds;
  assert.ok(distance(left, right) >= apart);
});
