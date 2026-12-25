import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { newGame } from "../src/index.ts";
import { parseOptions } from "./parsing.ts";
import type { IceSlideWorld } from "./world.ts";

Given("the options", function (this: IceSlideWorld, table: DataTable) {
  this.options = parseOptions(table);
});

When("I start a new game with seed {int}", function (this: IceSlideWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

When("I start two new games with seed {int}", function (this: IceSlideWorld, seed: number) {
  this.comparedStates = [
    newGame(this.options, getSeededRandom(seed)),
    newGame(this.options, getSeededRandom(seed)),
  ];
});

Then("a new game should fail with {string}", function (this: IceSlideWorld, message: string) {
  assert.throws(() => newGame(this.options, getSeededRandom(0)), { name: "RangeError", message });
});
