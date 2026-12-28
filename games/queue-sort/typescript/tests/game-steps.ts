import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getCountedItems, getRequiredItem, getSeededRandom } from "hyway/core";
import {
  canPour,
  fromBoard,
  getAllKinds,
  getFilledBoard,
  getItemCount,
  getSolution,
  isQueueComplete,
  newGame,
  pour,
  restart,
  selectQueue,
  undo,
} from "../src/index.ts";
import {
  eventName,
  parseCountRows,
  parseCountTable,
  parseListMoveTable,
  parseOptions,
  statusName,
} from "./parsing.ts";
import type { QueueSortWorld } from "./world.ts";

Given("the options", function (this: QueueSortWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("the queues", function (this: QueueSortWorld, table: DataTable) {
  const rows = parseCountTable(table);
  this.state = fromBoard(getFilledBoard(rows));
});

Given("the queues {string}", function (this: QueueSortWorld, rowsText: string) {
  const rows = parseCountRows(rowsText);
  this.state = fromBoard(getFilledBoard(rows));
});

When("I start a new game with seed {int}", function (this: QueueSortWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

When("I start two new games with seed {int}", function (this: QueueSortWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
  this.earlierBoard = this.game.board;
  this.state = newGame(this.options, getSeededRandom(seed));
});

When(
  "I pour queue {int} into queue {int}",
  function (this: QueueSortWorld, from: number, to: number) {
    ({ state: this.state, events: this.events } = pour(this.game, from - 1, to - 1));
  },
);

When("I select queue {int}", function (this: QueueSortWorld, queue: number) {
  ({ state: this.state, events: this.events } = selectQueue(this.game, queue - 1));
});

When("I undo", function (this: QueueSortWorld) {
  ({ state: this.state, events: this.events } = undo(this.game));
});

When("I restart", function (this: QueueSortWorld) {
  this.state = restart(this.game);
});

When("I follow the solution", function (this: QueueSortWorld) {
  const pours = getSolution(this.game);
  assert.ok(pours !== null);
  for (const foundPour of pours) {
    ({ state: this.state, events: this.events } = pour(this.game, foundPour.from, foundPour.to));
  }
});

Then("a new game should fail with {string}", function (this: QueueSortWorld, message: string) {
  assert.throws(() => newGame(this.options, getSeededRandom(0)), { name: "RangeError", message });
});

Then(
  "a game on the queues {string} should fail with {string}",
  function (this: QueueSortWorld, rowsText: string, message: string) {
    const rows = parseCountRows(rowsText);
    const options = this.options;
    const unplayable = { queues: rows, queueSize: options.queueSize };
    assert.throws(() => fromBoard(unplayable), { name: "RangeError", message });
  },
);

Then(
  "there should be {int} queues of {int}",
  function (this: QueueSortWorld, count: number, size: number) {
    assert.equal(this.game.board.queues.length, count);
    assert.equal(this.game.board.queueSize, size);
  },
);

Then("the queues should be", function (this: QueueSortWorld, table: DataTable) {
  const rows = parseCountTable(table);
  assert.deepEqual(this.game.board, getFilledBoard(rows));
});

Then("both games should have the same queues", function (this: QueueSortWorld) {
  const earlierBoard = this.known(this.earlierBoard, "earlier board");
  assert.deepEqual(this.game.board, earlierBoard);
});

Then("each kind should fill one queue", function (this: QueueSortWorld) {
  const options = this.options;
  assert.ok(
    getAllKinds(options).every(
      (kind) => getItemCount(this.game, kind) === this.game.board.queueSize,
    ),
  );
});

Then("queue {int} should be complete", function (this: QueueSortWorld, queue: number) {
  const place = queue - 1;
  assert.ok(isQueueComplete(this.game, place));
});

Then("queue {int} should not be complete", function (this: QueueSortWorld, queue: number) {
  const place = queue - 1;
  assert.ok(!isQueueComplete(this.game, place));
});

Then("no queue should be complete", function (this: QueueSortWorld) {
  assert.ok(
    getCountedItems(this.game.board.queues.length, (queue) => queue).every(
      (queue) => !isQueueComplete(this.game, queue),
    ),
  );
});

Then(
  "queue {int} can pour into queue {int}",
  function (this: QueueSortWorld, from: number, to: number) {
    assert.ok(canPour(this.game, from - 1, to - 1));
  },
);

Then(
  "queue {int} can't pour into queue {int}",
  function (this: QueueSortWorld, from: number, to: number) {
    assert.ok(!canPour(this.game, from - 1, to - 1));
  },
);

Then("the game should be solvable", function (this: QueueSortWorld) {
  assert.ok(getSolution(this.game) !== null);
});

Then("there should be no solution", function (this: QueueSortWorld) {
  assert.ok(getSolution(this.game) === null);
});

Then("the solution should have {int} pours", function (this: QueueSortWorld, count: number) {
  assert.equal(getSolution(this.game)?.length ?? null, count);
});

Then("the solution should be", function (this: QueueSortWorld, table: DataTable) {
  const pours = parseListMoveTable(table);
  const numbered = pours.map((pour) => ({
    from: pour.from - 1,
    to: pour.to - 1,
    count: pour.count,
  }));
  assert.deepEqual(getSolution(this.game), numbered);
});

Then("the last pour should move {int} items", function (this: QueueSortWorld, count: number) {
  assert.equal(getRequiredItem(this.game.history, this.game.history.length - 1).count, count);
});

Then("queue {int} should be selected", function (this: QueueSortWorld, queue: number) {
  assert.equal(this.game.selected, queue - 1);
});

Then("no queue should be selected", function (this: QueueSortWorld) {
  assert.ok(this.game.selected === null);
});

Then("the moves should be {int}", function (this: QueueSortWorld, moves: number) {
  assert.equal(this.game.history.length, moves);
});

Then("the events should be {string}", function (this: QueueSortWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the status should be {string}", function (this: QueueSortWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});
