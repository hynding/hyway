import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { ENGINE_PLAYERS } from "../src/ENGINE_PLAYERS.mjs";
import { getSplitMixRandom } from "../src/getSplitMixRandom.mjs";
import { loadEngines } from "../src/loadEngines.mjs";
import { playEngines } from "../src/playEngines.mjs";

/** Keeps the numbers the player draws apart from those the games draw. */
const PLAYER_SEED = 1_000_000;

Given("both engines of {string}", async function (game) {
  this.game = game;
  this.startEngines = await loadEngines(game);
});

When("{int} games of {int} random actions are played on both", function (games, count) {
  this.differences = [];
  this.statuses = new Set();
  for (let seed = 1; seed <= games; seed += 1) {
    const random = getSplitMixRandom(PLAYER_SEED + seed);
    const options = ENGINE_PLAYERS[this.game].getOptions(random);
    const engines = this.startEngines(options, seed);
    const { difference, statuses } = playEngines(this.game, engines, { count, random });
    if (difference !== null) this.differences.push({ seed, options, ...difference });
    for (const status of statuses) this.statuses.add(status);
  }
});

Then("both engines should give the same answers and snapshots", function () {
  assert.deepEqual(this.differences, []);
});

Then("the games should have been {string}", function (statuses) {
  assert.deepEqual([...this.statuses].sort(), statuses.split(", ").sort());
});
