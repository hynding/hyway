import assert from "node:assert/strict";
import { Given, Then } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { fromGrid, toGrid } from "../src/index.ts";
import { formatBoard, parseBoard } from "./parsing.ts";
import type { Game2048World } from "./world.ts";

Given("the board", function (this: Game2048World, table: DataTable) {
  this.state = fromGrid(parseBoard(table), 0, this.options);
});

Then("the board should be", function (this: Game2048World, table: DataTable) {
  assert.equal(formatBoard(toGrid(this.game)), formatBoard(parseBoard(table)));
});

Then("the board should have {int} tile(s)", function (this: Game2048World, count: number) {
  assert.equal(this.game.tiles.length, count);
});

Then(
  "the board should have between {int} and {int} tiles",
  function (this: Game2048World, min: number, max: number) {
    const count = this.game.tiles.length;
    assert.ok(count >= min && count <= max, `expected ${min}..${max} tiles, got ${count}`);
  },
);

Then("both boards should be the same", function (this: Game2048World) {
  const [first, second] = this.comparedStates.map((state) => formatBoard(toGrid(state)));
  assert.equal(first, second);
});
