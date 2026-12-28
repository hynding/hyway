import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getSeededRandom } from "hyway/core";
import {
  canMove,
  continueGame,
  fromBoard,
  getBoard,
  move,
  newGame,
  playAgain,
  slide,
} from "../src/index.ts";
import { eventName, parseCountTable, parseDirection, parseOptions, statusName } from "./parsing.ts";
import type { Game2048World } from "./world.ts";

Given("the options", function (this: Game2048World, table: DataTable) {
  this.options = parseOptions(table);
});

Given("the board", function (this: Game2048World, table: DataTable) {
  const board = parseCountTable(table);
  this.state = fromBoard(board, this.options);
});

When("I start a new game with seed {int}", function (this: Game2048World, seed: number) {
  ({ state: this.state, events: this.events } = newGame(this.options, getSeededRandom(seed)));
});

When("I start two new games with seed {int}", function (this: Game2048World, seed: number) {
  ({ state: this.state, events: this.events } = newGame(this.options, getSeededRandom(seed)));
  this.earlierBoard = getBoard(this.game);
  ({ state: this.state, events: this.events } = newGame(this.options, getSeededRandom(seed)));
});

When("I slide {string}", function (this: Game2048World, directionText: string) {
  const direction = parseDirection(directionText);
  ({ state: this.state, events: this.events } = slide(this.game, direction));
});

When(
  "I move {string} with seed {int}",
  function (this: Game2048World, directionText: string, seed: number) {
    const direction = parseDirection(directionText);
    ({ state: this.state, events: this.events } = move(
      this.game,
      direction,
      getSeededRandom(seed),
    ));
  },
);

When("I continue the game", function (this: Game2048World) {
  this.state = continueGame(this.game);
});

When("I play again with seed {int}", function (this: Game2048World, seed: number) {
  ({ state: this.state, events: this.events } = playAgain(this.game, getSeededRandom(seed)));
});

Then("the board should be", function (this: Game2048World, table: DataTable) {
  const expected = parseCountTable(table);
  assert.deepEqual(getBoard(this.game), expected);
});

Then("both boards should be the same", function (this: Game2048World) {
  const earlierBoard = this.known(this.earlierBoard, "earlier board");
  assert.deepEqual(getBoard(this.game), earlierBoard);
});

Then("the board should have {int} tile(s)", function (this: Game2048World, count: number) {
  assert.equal(this.game.tiles.length, count);
});

Then(
  "the board should have between {int} and {int} tiles",
  function (this: Game2048World, least: number, most: number) {
    assert.ok(this.game.tiles.length >= least && this.game.tiles.length <= most);
  },
);

Then("nothing should have moved", function (this: Game2048World) {
  const events = this.events;
  assert.ok(events.length === 0);
});

Then("the board should have changed", function (this: Game2048World) {
  const events = this.events;
  assert.ok(events.length !== 0);
});

Then("the score should be {int}", function (this: Game2048World, expected: number) {
  assert.equal(this.game.score, expected);
});

Then("the best score should be {int}", function (this: Game2048World, expected: number) {
  assert.equal(this.game.best, expected);
});

Then("the events should be {string}", function (this: Game2048World, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the events should include {string}", function (this: Game2048World, expected: string) {
  const events = this.events;
  assert.ok(events.some((each) => eventName(each) === expected));
});

Then("no move should be possible", function (this: Game2048World) {
  assert.ok(!canMove(this.game));
});

Then("the status should be {string}", function (this: Game2048World, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});
