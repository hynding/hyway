import assert from "assert";
import { type DataTable, Then, When } from "@cucumber/cucumber";
import type { GridPoint } from "@/core/data-structures/grids/GridPoint";
import { getGridItem } from "@/core/data-structures/grids/getGridItem";
import { getMatchingPoints } from "@/core/data-structures/grids/getMatchingPoints";
import { getOpenPath } from "@/core/data-structures/grids/getOpenPath";
import { getRandomWalk } from "@/core/data-structures/grids/getRandomWalk";
import { getVisitingDirections } from "@/core/data-structures/grids/getVisitingDirections";
import { isPointInGrid } from "@/core/data-structures/grids/isPointInGrid";
import { isSameGridPoint } from "@/core/data-structures/grids/isSameGridPoint";
import type { Direction } from "@/core/math/geometry/Direction";
import { getThrownMessage } from "./machine-learning/world";
import { parseDirection } from "./parseDirection";
import type { LibraryWorld } from "./world";

type GetPath = (from: GridPoint, direction: Direction) => GridPoint[];

const formatPoint = (point: GridPoint): string => `${point.x},${point.y}`;

const formatPoints = (points: readonly GridPoint[]): string => points.map(formatPoint).join(" ");

/** Reads points written as "x,y x,y". */
const parsePoints = (text: string): GridPoint[] =>
  text
    .split(" ")
    .filter((point) => point !== "")
    .map((point) => {
      const [x = 0, y = 0] = point.split(",").map(Number);
      return { x, y };
    });

/** The open paths on a 4x4 grid with the points in `closed` not open. */
const getPathOn = (closed: string): GetPath => {
  const closedPoints = parsePoints(closed);
  const isOpen = (point: GridPoint): boolean =>
    isPointInGrid(point, 4, 4) && !closedPoints.some((other) => isSameGridPoint(other, point));
  return (from, direction) => getOpenPath(from, direction, isOpen);
};

Then(
  /^the points (-?\d+),(-?\d+) and (-?\d+),(-?\d+) should be (the same|different)$/,
  function (firstX: string, firstY: string, secondX: string, secondY: string, expected: string) {
    const first = { x: Number(firstX), y: Number(firstY) };
    const second = { x: Number(secondX), y: Number(secondY) };
    assert.strictEqual(isSameGridPoint(first, second), expected === "the same");
  },
);

When(
  "I follow the open path from {int},{int} {string} on a 4x4 grid with {string} closed",
  function (this: LibraryWorld, x: number, y: number, direction: string, closed: string) {
    this.text = formatPoints(getPathOn(closed)({ x, y }, parseDirection(direction)));
  },
);

Then("the open path should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When(
  "I find the points of {string} in the rows",
  function (this: LibraryWorld, item: string, table: DataTable) {
    this.text = formatPoints(getMatchingPoints(table.raw(), (other) => other === item));
  },
);

When(
  "I get the grid item at {int},{int} in the rows",
  function (this: LibraryWorld, x: number, y: number, table: DataTable) {
    this.text = getGridItem(table.raw(), { x, y });
  },
);

Then("the grid item should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then("the matching points should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When(
  "I find the visiting directions from {int},{int} to {string} on a 4x4 grid with {string} closed",
  function (this: LibraryWorld, x: number, y: number, targets: string, closed: string) {
    const directions = getVisitingDirections({ x, y }, parsePoints(targets), getPathOn(closed));
    this.text = directions === null ? "none" : directions.join(",");
  },
);

Then("the visiting directions should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "finding the visiting directions to {int} targets should fail with {string}",
  function (this: LibraryWorld, count: number, message: string) {
    const start = { x: 0, y: 0 };
    const targets = Array.from({ length: count }, () => start);
    const action = (): unknown => getVisitingDirections(start, targets, getPathOn(""));
    assert.strictEqual(getThrownMessage(action), message);
  },
);

When(
  "I take a random walk of {int} steps from {int},{int} on a 4x4 grid with {string} closed",
  function (this: LibraryWorld, stepCount: number, x: number, y: number, closed: string) {
    const { random } = this.machineLearning;
    this.text = formatPoints(
      getRandomWalk({ start: { x, y }, stepCount }, getPathOn(closed), random),
    );
  },
);

Then("the walk should pass {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});
