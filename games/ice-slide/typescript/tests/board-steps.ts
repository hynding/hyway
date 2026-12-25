import assert from "node:assert/strict";
import { Given, Then } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { fromGrid, getGrid } from "../src/index.ts";
import { formatBoard, parseBoard } from "./parsing.ts";
import type { IceSlideWorld } from "./world.ts";

Given("the board", function (this: IceSlideWorld, table: DataTable) {
  this.state = fromGrid(parseBoard(table));
});

Then("the board should be", function (this: IceSlideWorld, table: DataTable) {
  assert.equal(formatBoard(getGrid(this.game)), formatBoard(parseBoard(table)));
});

Then(
  "this board should fail with {string}",
  function (this: IceSlideWorld, message: string, table: DataTable) {
    assert.throws(() => fromGrid(parseBoard(table)), { name: "RangeError", message });
  },
);

Then(
  "the board should be {int} by {int}",
  function (this: IceSlideWorld, width: number, height: number) {
    assert.deepEqual([this.game.level.width, this.game.level.height], [width, height]);
  },
);

Then("the board should have {int} rocks", function (this: IceSlideWorld, count: number) {
  assert.equal(this.game.level.rocks.length, count);
});

Then("the piece should be at {int},{int}", function (this: IceSlideWorld, x: number, y: number) {
  assert.deepEqual(this.game.piece, { x, y });
});

Then("the gems left should be {int}", function (this: IceSlideWorld, count: number) {
  assert.equal(this.game.gems.length, count);
});

Then("both boards should be the same", function (this: IceSlideWorld) {
  const [first, second] = this.comparedStates.map((state) => formatBoard(getGrid(state)));
  assert.equal(first, second);
});
