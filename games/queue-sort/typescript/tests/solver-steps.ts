import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { pour, solve } from "../src/index.ts";
import type { Pour } from "../src/index.ts";
import { formatPours } from "./parsing.ts";
import type { QueueSortWorld } from "./world.ts";

function requiredSolution(world: QueueSortWorld): Pour[] {
  if (world.solution === null) throw new Error("no solution: add a step that asks for one");
  return world.solution;
}

When("I ask for a solution", function (this: QueueSortWorld) {
  this.solution = solve(this.game);
});

Then("the solution should be {string}", function (this: QueueSortWorld, pours: string) {
  assert.equal(formatPours(requiredSolution(this)), pours);
});

Then("the solution should have {int} pours", function (this: QueueSortWorld, count: number) {
  assert.equal(requiredSolution(this).length, count);
});

Then("following the solution should solve the game", function (this: QueueSortWorld) {
  const solved = requiredSolution(this).reduce(
    (state, step) => pour(state, step.from, step.to).state,
    this.game,
  );
  assert.equal(solved.status, "solved");
});

Then("there should be no solution", function (this: QueueSortWorld) {
  assert.equal(this.solution, null);
});
