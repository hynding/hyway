import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { boxSize, DEFAULT_OPTIONS, newGame } from "../src/index.ts";
import { formatMovesLeft, formatOverReason, parseOptions, scriptedRandom } from "./parsing.ts";
import type { MatchTileGroupWorld } from "./world.ts";

Given("the options", function (this: MatchTileGroupWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("the incoming tiles are {string}", function (this: MatchTileGroupWorld, letters: string) {
  this.random = scriptedRandom(letters, this.options.tileKinds ?? DEFAULT_OPTIONS.tileKinds);
});

When("I start a new game with seed {int}", function (this: MatchTileGroupWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

Then("the status should be {string}", function (this: MatchTileGroupWorld, status: string) {
  assert.equal(this.game.status, status);
});

Then("the over reason should be {string}", function (this: MatchTileGroupWorld, reason: string) {
  assert.equal(formatOverReason(this.game.overReason), reason);
});

Then("the score should be {int}", function (this: MatchTileGroupWorld, score: number) {
  assert.equal(this.game.score, score);
});

Then("the moves left should be {string}", function (this: MatchTileGroupWorld, movesLeft: string) {
  assert.equal(formatMovesLeft(this.game.movesLeft), movesLeft);
});

Then(
  "the box for a match size of {int} should be {int} by {int}",
  function (this: MatchTileGroupWorld, matchSize: number, short: number, long: number) {
    assert.deepEqual(boxSize(matchSize), { short, long });
  },
);

Then("a new game should fail with {string}", function (this: MatchTileGroupWorld, message: string) {
  assert.throws(() => newGame(this.options), { name: "RangeError", message });
});
