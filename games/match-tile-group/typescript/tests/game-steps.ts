import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem, getScriptedRandom, getSeededRandom, isSameGridPoint } from "hyway/core";
import {
  canSwap,
  fromRows,
  getBoxSize,
  getCellSides,
  getMatchedPoints,
  getSideQueue,
  newGame,
  swap,
} from "../src/index.ts";
import {
  eventName,
  gridPointText,
  gridSizeText,
  overReasonName,
  parseCountTable,
  parseGridPoint,
  parseOptions,
  parseSide,
  parseSideTable,
  statusName,
} from "./parsing.ts";
import type { MatchTileGroupWorld } from "./world.ts";

Given("the options", function (this: MatchTileGroupWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("the incoming tiles are {string}", function (this: MatchTileGroupWorld, picksText: string) {
  const picks = picksText.split(",").map(Number);
  const options = this.options;
  this.random = getScriptedRandom(picks, options.tileKinds);
});

Given("the board", function (this: MatchTileGroupWorld, table: DataTable) {
  const random = this.known(this.random, "random");
  const rows = parseCountTable(table);
  this.state = fromRows(rows, this.options, random);
});

When("I start a new game with seed {int}", function (this: MatchTileGroupWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

When(
  "I swap {string} with {string}",
  function (this: MatchTileGroupWorld, oneText: string, otherText: string) {
    const one = parseGridPoint(oneText);
    const other = parseGridPoint(otherText);
    const random = this.known(this.random, "random");
    const pair = { one, other };
    ({ state: this.state, events: this.events } = swap(this.game, pair, random));
  },
);

Then("a new game should fail with {string}", function (this: MatchTileGroupWorld, message: string) {
  assert.throws(() => newGame(this.options, getSeededRandom(0)), { name: "RangeError", message });
});

Then("the board should be", function (this: MatchTileGroupWorld, table: DataTable) {
  const expected = parseCountTable(table);
  assert.deepEqual(this.game.tiles, expected);
});

Then(
  "the board should be {int} by {int}",
  function (this: MatchTileGroupWorld, width: number, height: number) {
    assert.equal(this.game.tiles.length, height);
    assert.ok(this.game.tiles.every((row) => row.length === width));
  },
);

Then("the board should have no matches", function (this: MatchTileGroupWorld) {
  assert.ok(getMatchedPoints(this.game).length === 0);
});

Then("a swap should be possible", function (this: MatchTileGroupWorld) {
  assert.ok(canSwap(this.game));
});

Then("the cell sides should be", function (this: MatchTileGroupWorld, table: DataTable) {
  const expected = parseSideTable(table);
  assert.deepEqual(getCellSides(this.game), expected);
});

Then("there should be {int} incoming tiles", function (this: MatchTileGroupWorld, count: number) {
  assert.equal(this.game.incoming.length, count);
});

Then(
  "the incoming tiles from the {string} should be {string}",
  function (this: MatchTileGroupWorld, sideText: string, expected: string) {
    const side = parseSide(sideText);
    assert.equal(getSideQueue(this.game, side).map(String).join(","), expected);
  },
);

Then(
  "the box for a match size of {int} should be {string}",
  function (this: MatchTileGroupWorld, matchSize: number, expected: string) {
    assert.equal(gridSizeText(getBoxSize(matchSize)), expected);
  },
);

Then("the events should be {string}", function (this: MatchTileGroupWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("the exploded tiles should be {string}", function (this: MatchTileGroupWorld, points: string) {
  const events = this.events;
  const explosions = events.flatMap((event) => (event.type === "clear" ? [event.exploded] : []));
  const blasts = explosions.flat();
  const cells = blasts.map((blast) => blast.cell);
  assert.equal(cells.map(gridPointText).join(" "), points);
});

Then(
  "the incoming tiles after drop {int} should be {string}",
  function (this: MatchTileGroupWorld, number: number, expected: string) {
    const events = this.events;
    const queues = events.flatMap((event) => (event.type === "drop" ? [event.incoming] : []));
    const queue = getRequiredItem(queues, number - 1);
    assert.equal(queue.map(String).join(","), expected);
  },
);

Then(
  "a tile should drop from {string} to {string}",
  function (this: MatchTileGroupWorld, startText: string, endText: string) {
    const start = parseGridPoint(startText);
    const end = parseGridPoint(endText);
    const events = this.events;
    const falls = events.flatMap((event) => (event.type === "drop" ? [event.drops] : []));
    const landed = falls.flat();
    assert.ok(
      landed.some((drop) => isSameGridPoint(drop.from, start) && isSameGridPoint(drop.to, end)),
    );
  },
);

Then(
  "a new tile should drop from {string} to {string}",
  function (this: MatchTileGroupWorld, startText: string, endText: string) {
    const start = parseGridPoint(startText);
    const end = parseGridPoint(endText);
    const events = this.events;
    const falls = events.flatMap((event) => (event.type === "drop" ? [event.drops] : []));
    const landed = falls.flat();
    assert.ok(
      landed.some(
        (drop) => drop.isNew && isSameGridPoint(drop.from, start) && isSameGridPoint(drop.to, end),
      ),
    );
  },
);

Then("the score should be {int}", function (this: MatchTileGroupWorld, expected: number) {
  assert.equal(this.game.score, expected);
});

Then("the moves left should be {int}", function (this: MatchTileGroupWorld, expected: number) {
  assert.equal(this.game.movesLeft, expected);
});

Then("the moves should be unlimited", function (this: MatchTileGroupWorld) {
  assert.ok(this.game.movesLeft === null);
});

Then("the status should be {string}", function (this: MatchTileGroupWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});

Then("the over reason should be {string}", function (this: MatchTileGroupWorld, expected: string) {
  assert.equal(
    this.game.overReason === null ? "none" : overReasonName(this.game.overReason),
    expected,
  );
});
