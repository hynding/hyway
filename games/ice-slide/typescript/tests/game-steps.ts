import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import { fromGrid, getGrid, getHint, getSolution, newGame, restart, slide } from "../src/index.ts";
import {
  directionName,
  eventName,
  parseCellTable,
  parseDirection,
  parseOptions,
  statusName,
} from "./parsing.ts";
import type { IceSlideWorld } from "./world.ts";

Given("the options", function (this: IceSlideWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("the board", function (this: IceSlideWorld, table: DataTable) {
  const board = parseCellTable(table);
  this.state = fromGrid(board);
});

When("I start a new game with seed {int}", function (this: IceSlideWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

When("I start two new games with seed {int}", function (this: IceSlideWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
  this.earlierBoard = getGrid(this.game);
  this.state = newGame(this.options, getSeededRandom(seed));
});

When("I slide {string}", function (this: IceSlideWorld, directionText: string) {
  const direction = parseDirection(directionText);
  ({ state: this.state, events: this.events } = slide(this.game, direction));
});

When("I restart the level", function (this: IceSlideWorld) {
  this.state = restart(this.game);
});

When("I follow the solution", function (this: IceSlideWorld) {
  const solution = getSolution(this.game);
  assert.ok(solution !== null);
  for (const step of solution) {
    ({ state: this.state, events: this.events } = slide(this.game, step));
  }
});

Then("a new game should fail with {string}", function (this: IceSlideWorld, message: string) {
  assert.throws(() => newGame(this.options, getSeededRandom(0)), { name: "RangeError", message });
});

Then(
  "this board should fail with {string}",
  function (this: IceSlideWorld, message: string, table: DataTable) {
    const board = parseCellTable(table);
    assert.throws(() => fromGrid(board), { name: "RangeError", message });
  },
);

Then("the board should be", function (this: IceSlideWorld, table: DataTable) {
  const board = parseCellTable(table);
  assert.deepEqual(getGrid(this.game), board);
});

Then("both boards should be the same", function (this: IceSlideWorld) {
  const earlierBoard = this.known(this.earlierBoard, "earlier board");
  assert.deepEqual(getGrid(this.game), earlierBoard);
});

Then(
  "the board should be {int} by {int}",
  function (this: IceSlideWorld, columns: number, rows: number) {
    assert.equal(this.game.level.width, columns);
    assert.equal(this.game.level.height, rows);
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

Then("nothing should have moved", function (this: IceSlideWorld) {
  const events = this.events;
  assert.ok(events.length === 0);
});

Then("the moves should be {int}", function (this: IceSlideWorld, expected: number) {
  assert.equal(this.game.moves, expected);
});

Then("the moves should equal the par", function (this: IceSlideWorld) {
  assert.equal(this.game.par, this.game.moves);
});

Then("the events should be {string}", function (this: IceSlideWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the status should be {string}", function (this: IceSlideWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});

Then("the par should be {int}", function (this: IceSlideWorld, expected: number) {
  assert.equal(this.game.par, expected);
});

Then("the solution should be {string}", function (this: IceSlideWorld, directions: string) {
  assert.equal(getSolution(this.game)?.map(directionName).join(",") ?? "none", directions);
});

Then("the hint should be {string}", function (this: IceSlideWorld, expected: string) {
  const found = getHint(this.game);
  assert.equal(found === null ? "none" : directionName(found), expected);
});

Then("the level should have no solution", function (this: IceSlideWorld) {
  assert.ok(getSolution(this.game) === null);
  assert.ok(this.game.par === null);
});
