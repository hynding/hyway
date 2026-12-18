import assert from "node:assert/strict";
import { Given, Then } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { canPour, fromQueues, isQueueComplete } from "../src/index.ts";
import { formatQueues, parseQueueTable, parseQueueText } from "./parsing.ts";
import type { QueueRows } from "./parsing.ts";
import type { QueueSortWorld } from "./world.ts";

function setQueues(world: QueueSortWorld, rows: QueueRows): void {
  world.state = fromQueues(rows.queues, rows.queueSize);
}

Given("the queues", function (this: QueueSortWorld, table: DataTable) {
  setQueues(this, parseQueueTable(table));
});

Given("the queues {string}", function (this: QueueSortWorld, text: string) {
  setQueues(this, parseQueueText(text));
});

Then("the queues should be", function (this: QueueSortWorld, table: DataTable) {
  const expected = parseQueueTable(table);
  assert.equal(
    formatQueues(this.game.queues, this.game.queueSize),
    formatQueues(expected.queues, expected.queueSize),
  );
});

Then("queue {int} should be complete", function (this: QueueSortWorld, queue: number) {
  assert.equal(isQueueComplete(this.game, queue - 1), true);
});

Then("queue {int} should not be complete", function (this: QueueSortWorld, queue: number) {
  assert.equal(isQueueComplete(this.game, queue - 1), false);
});

Then(
  "queue {int} can pour into queue {int}",
  function (this: QueueSortWorld, from: number, to: number) {
    assert.equal(canPour(this.game, from - 1, to - 1), true);
  },
);

Then(
  "queue {int} can't pour into queue {int}",
  function (this: QueueSortWorld, from: number, to: number) {
    assert.equal(canPour(this.game, from - 1, to - 1), false);
  },
);

Then("the status should be {string}", function (this: QueueSortWorld, status: string) {
  assert.equal(this.game.status, status);
});

Then("the moves should be {int}", function (this: QueueSortWorld, moves: number) {
  assert.equal(this.game.moves, moves);
});

Then(
  "a game on the queues {string} of {int} should fail with {string}",
  function (this: QueueSortWorld, text: string, queueSize: number, message: string) {
    const { queues } = parseQueueText(text);
    assert.throws(() => fromQueues(queues, queueSize), { name: "RangeError", message });
  },
);
