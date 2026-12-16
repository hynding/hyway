import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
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

Then("the swap should be {string}", function (this: MatchTileGroupWorld, outcome: string) {
  const first = this.events[0]?.type;
  assert.equal(first === "swap" ? "accepted" : first === "reject" ? "rejected" : "none", outcome);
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
  function (this: MatchTileGroupWorld, side: string, drop: number, letters: string) {
    const dropEvents = this.events.flatMap((event) => (event.type === "drop" ? [event] : []));
    const incoming = dropEvents[drop - 1]?.incoming;
    assert.ok(incoming, `there is no drop ${drop}`);
    const fromSide = lanes(this.game)
      .map((lane, i) => ({ lane, tile: incoming[i] }))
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

function assertDrop(world: MatchTileGroupWorld, from: string, to: string, isNew: boolean): void {
  const wanted = { from: parsePoint(from), to: parsePoint(to) };
  const found = drops(world).some(
    (drop) =>
      drop.isNew === isNew &&
      isSamePoint(drop.from, wanted.from) &&
      isSamePoint(drop.to, wanted.to),
  );
  assert.ok(found, `no ${isNew ? "new " : ""}tile dropped from ${from} to ${to}`);
}

Then(
  /^a new tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$/,
  function (this: MatchTileGroupWorld, from: string, to: string) {
    assertDrop(this, from, to, true);
  },
);

Then(
  /^a tile should drop from (-?\d+,-?\d+) to (-?\d+,-?\d+)$/,
  function (this: MatchTileGroupWorld, from: string, to: string) {
    assertDrop(this, from, to, false);
  },
);
