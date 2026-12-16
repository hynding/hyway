import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "hyway/core";
import { lanes, swap } from "../src/index.ts";
import type { Drop, GridPoint } from "../src/index.ts";
import { formatEventTypes, formatPoints, formatTile, parsePoint, parseSide } from "./parsing.ts";
import type { MatchTileGroupWorld } from "./world.ts";

function swapTiles(world: MatchTileGroupWorld, from: string, to: string): void {
  const result = swap(world.game, parsePoint(from), parsePoint(to), world.random);
  world.state = result.state;
  world.events = result.events;
}

// "When I swap 2,4 with 3,4", also used as a Given/And setup step.
When(
  /^I swap (-?\d+,-?\d+) with (-?\d+,-?\d+)$/,
  function (this: MatchTileGroupWorld, from: string, to: string) {
    swapTiles(this, from, to);
  },
);

/** Canonical swap outcomes, by the type of the first event a swap returns. */
const SWAP_OUTCOMES: Partial<Record<string, string>> = { swap: "accepted", reject: "rejected" };

Then("the swap should be {string}", function (this: MatchTileGroupWorld, outcome: string) {
  const first = this.events[0];
  assert.equal(first === undefined ? "none" : SWAP_OUTCOMES[first.type], outcome);
});

Then("the events should be {string}", function (this: MatchTileGroupWorld, types: string) {
  assert.equal(formatEventTypes(this.events), types);
});

Then("the exploded tiles should be {string}", function (this: MatchTileGroupWorld, points: string) {
  const exploded = this.events.flatMap((event) =>
    event.type === "clear" ? event.exploded.map((explosion) => explosion.cell) : [],
  );
  assert.equal(formatPoints(exploded), points);
});

Then(
  "the incoming tiles from the {string} after drop {int} should be {string}",
  // eslint-disable-next-line @typescript-eslint/max-params -- cucumber passes `this` and one argument per captured value
  function (this: MatchTileGroupWorld, side: string, drop: number, letters: string) {
    const dropEvents = this.events.flatMap((event) => (event.type === "drop" ? [event] : []));
    assert.ok(drop >= 1 && drop <= dropEvents.length, `there is no drop ${drop}`);
    const incoming = getRequiredItem(dropEvents, drop - 1).incoming;
    const fromSide = lanes(this.game)
      .map((lane, i) => ({ lane, tile: getRequiredItem(incoming, i) }))
      .filter(({ lane }) => lane.side === parseSide(side))
      .map(({ tile }) => formatTile(tile));
    assert.equal(fromSide.join(""), letters);
  },
);

function drops(world: MatchTileGroupWorld): Drop[] {
  return world.events.flatMap((event) => (event.type === "drop" ? event.drops : []));
}

function isSamePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

/** A drop a scenario expects, with its points as written in the step. */
interface ExpectedDrop {
  from: string;
  to: string;
  isNew: boolean;
}

function assertDrop(world: MatchTileGroupWorld, expected: ExpectedDrop): void {
  const [from, to] = [parsePoint(expected.from), parsePoint(expected.to)];
  const isFound = drops(world).some(
    (drop) =>
      drop.isNew === expected.isNew && isSamePoint(drop.from, from) && isSamePoint(drop.to, to),
  );
  const kind = expected.isNew ? "new " : "";
  assert.ok(isFound, `no ${kind}tile dropped from ${expected.from} to ${expected.to}`);
}

Then(
  /^a new tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$/,
  function (this: MatchTileGroupWorld, from: string, to: string) {
    assertDrop(this, { from, to, isNew: true });
  },
);

Then(
  /^a tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$/,
  function (this: MatchTileGroupWorld, from: string, to: string) {
    assertDrop(this, { from, to, isNew: false });
  },
);
