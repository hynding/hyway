import assert from "node:assert/strict";
import { Given, Then } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem } from "hyway/core";
import { canSwap, cellSide, fromGrid, lanes, matchedCells, toGrid } from "../src/index.ts";
import { formatGrid, formatTile, parseGrid, parseSide } from "./parsing.ts";
import type { MatchTileGroupWorld } from "./world.ts";

Given("the board", function (this: MatchTileGroupWorld, table: DataTable) {
  this.state = fromGrid(parseGrid(table), this.options, this.random);
});

Then("the board should be", function (this: MatchTileGroupWorld, table: DataTable) {
  assert.deepEqual(formatGrid(toGrid(this.game)), table.raw());
});

Then(
  "the board should be {int} by {int}",
  function (this: MatchTileGroupWorld, width: number, height: number) {
    const grid = toGrid(this.game);
    assert.equal(grid.length, height);
    assert.ok(grid.every((row) => row.length === width));
  },
);

Then("the board should have no matches", function (this: MatchTileGroupWorld) {
  assert.deepEqual(matchedCells(this.game), []);
});

Then("a swap should be possible", function (this: MatchTileGroupWorld) {
  assert.ok(canSwap(this.game));
});

Then("the cell sides should be", function (this: MatchTileGroupWorld, table: DataTable) {
  const sides = table.raw().map((row, y) => row.map((_, x) => cellSide(this.game, { x, y })));
  assert.deepEqual(
    sides,
    table.raw().map((row) => row.map(parseSide)),
  );
});

Then("there should be {int} incoming tiles", function (this: MatchTileGroupWorld, count: number) {
  assert.equal(this.game.incoming.length, count);
});

Then(
  "the incoming tiles from the {string} should be {string}",
  function (this: MatchTileGroupWorld, side: string, letters: string) {
    const fromSide = lanes(this.game)
      .map((lane, i) => ({ lane, tile: getRequiredItem(this.game.incoming, i) }))
      .filter(({ lane }) => lane.side === parseSide(side))
      .map(({ tile }) => formatTile(tile));
    assert.equal(fromSide.join(""), letters);
  },
);
