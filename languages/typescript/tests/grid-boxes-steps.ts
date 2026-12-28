import assert from "assert";
import { type DataTable, Then, When } from "@cucumber/cucumber";
import { getEqualBoxPoints } from "@/core/data-structures/grids/getEqualBoxPoints";
import { getGridPoints } from "@/core/data-structures/grids/getGridPoints";
import { getRandomVariedGrid } from "@/core/data-structures/grids/getRandomVariedGrid";
import { getReplacedGridItems } from "@/core/data-structures/grids/getReplacedGridItems";
import { getRingDistance } from "@/core/data-structures/grids/getRingDistance";
import { getSwappedGridItems } from "@/core/data-structures/grids/getSwappedGridItems";
import type { GridSize } from "@/core/data-structures/grids/GridSize";
import { hasEqualBox } from "@/core/data-structures/grids/hasEqualBox";
import { hasEqualBoxSwap } from "@/core/data-structures/grids/hasEqualBoxSwap";
import { formatPoints } from "./formatPoints";
import { getThrownMessage } from "./machine-learning/world";
import { parsePoints } from "./parsePoints";
import type { LibraryWorld } from "./world";

/** Reads boxes written as "2 by 3, 1 by 4". */
const parseBoxes = (text: string): GridSize[] =>
  text
    .split(", ")
    .filter((box) => box !== "")
    .map((box) => {
      const [width = 0, height = 0] = box.split(" by ").map(Number);
      return { width, height };
    });

/** Writes rows as "a,b/c,d". */
const formatRows = (rows: readonly (readonly unknown[])[]): string =>
  rows.map((row) => row.join(",")).join("/");

const parseRows = (text: string): string[][] => text.split("/").map((row) => row.split(","));

const findBoxes = (world: LibraryWorld, rows: string[][], boxes: string): void => {
  const sizes = parseBoxes(boxes);
  world.text = formatPoints(getEqualBoxPoints(rows, sizes));
  world.result = hasEqualBox(rows, sizes);
};

Then(
  "the points of a {int} by {int} grid should be {string}",
  (width: number, height: number, points: string) => {
    assert.strictEqual(formatPoints(getGridPoints({ width, height })), points);
  },
);

When(
  "I find the points in the equal boxes of {string} in the rows",
  function (this: LibraryWorld, boxes: string, table: DataTable) {
    findBoxes(this, table.raw(), boxes);
  },
);

When(
  "I find the points in the equal boxes of {string} in no rows",
  function (this: LibraryWorld, boxes: string) {
    findBoxes(this, [], boxes);
  },
);

Then("the points in the boxes should be {string}", function (this: LibraryWorld, points: string) {
  assert.strictEqual(this.text, points);
});

When(
  "I look for a swap that leaves an equal box of {string} in the rows",
  function (this: LibraryWorld, boxes: string, table: DataTable) {
    this.result = hasEqualBoxSwap(table.raw(), parseBoxes(boxes));
  },
);

Then(
  /^there should be such a (?:box|swap): (yes|no)$/,
  function (this: LibraryWorld, answer: string) {
    assert.strictEqual(this.result, answer === "yes");
  },
);

Then(
  "finding the equal boxes of {string} should fail with {string}",
  (boxes: string, message: string) => {
    const action = (): unknown => getEqualBoxPoints([["a"]], parseBoxes(boxes));
    assert.strictEqual(getThrownMessage(action), message);
  },
);

When(
  /^I swap the grid items at (\d+,\d+) and (\d+,\d+) in the rows$/,
  function (this: LibraryWorld, first: string, second: string, table: DataTable) {
    const [from = { x: 0, y: 0 }, to = from] = parsePoints(`${first} ${second}`);
    this.text = formatRows(getSwappedGridItems(table.raw(), from, to));
  },
);

When(
  "I replace the grid items at {string} by {string} in the rows",
  function (this: LibraryWorld, points: string, items: string, table: DataTable) {
    const replaced = getReplacedGridItems(table.raw(), parsePoints(points), items.split(","));
    this.text = formatRows(replaced);
  },
);

Then("the rows should be", function (this: LibraryWorld, table: DataTable) {
  assert.strictEqual(this.text, formatRows(table.raw()));
});

Then(
  "replacing {int} grid items by {int} should fail with {string}",
  (pointCount: number, itemCount: number, message: string) => {
    const points = getGridPoints({ width: pointCount, height: 1 });
    const items = points.slice(0, itemCount).map(() => "x");
    const action = (): unknown => getReplacedGridItems([["a", "b"]], points, items);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the ring distance from {int},{int} to {string} should be {int}",
  (x: number, y: number, centers: string, distance: number) => {
    assert.strictEqual(getRingDistance({ x, y }, parsePoints(centers)), distance);
  },
);

Then("the ring distance to no centers should fail with {string}", (message: string) => {
  assert.strictEqual(
    getThrownMessage(() => getRingDistance({ x: 0, y: 0 }, [])),
    message,
  );
});

When(
  /^I make a random varied grid of (\d+ by \d+) with (\d+) kinds and no "(.*)"$/,
  function (this: LibraryWorld, size: string, kinds: string, boxes: string) {
    const [grid = { width: 0, height: 0 }] = parseBoxes(size);
    const plan = { size: grid, kinds: Number(kinds), boxes: parseBoxes(boxes) };
    this.text = formatRows(getRandomVariedGrid(plan, this.machineLearning.random));
  },
);

Then(
  "the grid should be {int} by {int} of numbers below {int}",
  function (this: LibraryWorld, width: number, height: number, kinds: number) {
    const rows = parseRows(this.text);
    assert.strictEqual(rows.length, height);
    assert.ok(rows.every((row) => row.length === width));
    assert.ok(rows.flat().every((kind) => Number(kind) < kinds));
  },
);

Then("no box of {string} should hold one number", function (this: LibraryWorld, boxes: string) {
  assert.ok(!hasEqualBox(parseRows(this.text), parseBoxes(boxes)));
});

Then(
  "a random varied grid of 1 kind and no {string} should fail with {string}",
  (boxes: string, message: string) => {
    const plan = { size: { width: 2, height: 2 }, kinds: 1, boxes: parseBoxes(boxes) };
    assert.strictEqual(
      getThrownMessage(() => getRandomVariedGrid(plan, () => 0)),
      message,
    );
  },
);
