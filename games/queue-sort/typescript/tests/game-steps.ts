import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { DEFAULT_OPTIONS, isQueueComplete, newGame, solve } from "../src/index.ts";
import { parseOptions } from "./parsing.ts";
import type { QueueSortWorld } from "./world.ts";

Given("the options", function (this: QueueSortWorld, table: DataTable) {
  this.options = parseOptions(table);
});

When("I start a new game with seed {int}", function (this: QueueSortWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

When("I start two new games with seed {int}", function (this: QueueSortWorld, seed: number) {
  this.comparedStates = [
    newGame(this.options, getSeededRandom(seed)),
    newGame(this.options, getSeededRandom(seed)),
  ];
});

Then(
  "there should be {int} queues of {int}",
  function (this: QueueSortWorld, count: number, queueSize: number) {
    assert.equal(this.game.queues.length, count);
    assert.equal(this.game.queueSize, queueSize);
  },
);

Then("each kind should fill one queue", function (this: QueueSortWorld) {
  const kinds = this.options.kinds ?? DEFAULT_OPTIONS.kinds;
  const counts = Array.from({ length: kinds }, () => 0);
  for (const item of this.game.queues.flat()) counts[item] = (counts[item] ?? 0) + 1;
  assert.deepEqual(
    counts,
    Array.from({ length: kinds }, () => this.game.queueSize),
  );
});

Then("no queue should be complete", function (this: QueueSortWorld) {
  const complete = this.game.queues.filter((_, queue) => isQueueComplete(this.game, queue));
  assert.equal(complete.length, 0);
});

Then("the game should be solvable", function (this: QueueSortWorld) {
  assert.notEqual(solve(this.game), null);
});

Then("both games should have the same queues", function (this: QueueSortWorld) {
  const [first, second] = this.comparedStates;
  assert.deepEqual(first?.queues, second?.queues);
});

Then("a new game should fail with {string}", function (this: QueueSortWorld, message: string) {
  assert.throws(() => newGame(this.options), { name: "RangeError", message });
});
