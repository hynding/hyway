import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "hyway/core";
import { pour, restart, selectQueue, undo } from "../src/index.ts";
import type { TurnResult } from "../src/index.ts";
import { eventName, formatItem } from "./parsing.ts";
import type { QueueSortWorld } from "./world.ts";

function applyTurn(world: QueueSortWorld, result: TurnResult): void {
  world.state = result.state;
  world.events = result.events;
}

When(
  "I pour queue {int} into queue {int}",
  function (this: QueueSortWorld, from: number, to: number) {
    applyTurn(this, pour(this.game, from - 1, to - 1));
  },
);

When("I select queue {int}", function (this: QueueSortWorld, queue: number) {
  applyTurn(this, selectQueue(this.game, queue - 1));
});

When("I undo", function (this: QueueSortWorld) {
  applyTurn(this, undo(this.game));
});

When("I restart", function (this: QueueSortWorld) {
  this.state = restart(this.game);
  this.events = [];
});

Then("the events should be {string}", function (this: QueueSortWorld, names: string) {
  assert.equal(this.events.map(eventName).join(","), names);
});

Then(
  "the last pour should move {int} of {string}",
  function (this: QueueSortWorld, count: number, letter: string) {
    const last = getRequiredItem(this.game.history, this.game.history.length - 1);
    assert.equal(last.count, count);
    assert.equal(formatItem(last.item), letter);
  },
);

Then("queue {int} should be selected", function (this: QueueSortWorld, queue: number) {
  assert.equal(this.game.selected, queue - 1);
});

Then("no queue should be selected", function (this: QueueSortWorld) {
  assert.equal(this.game.selected, null);
});

Then("the selected run should be {int} items", function (this: QueueSortWorld, count: number) {
  const select = this.events.find((event) => event.type === "select");
  assert.equal(select?.type === "select" ? select.count : null, count);
});
