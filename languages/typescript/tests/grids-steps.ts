import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import type { GridPoint } from "@/core/data-structures/grids/GridPoint";
import { getOpenPath } from "@/core/data-structures/grids/getOpenPath";
import { isPointInGrid } from "@/core/data-structures/grids/isPointInGrid";
import { isSameGridPoint } from "@/core/data-structures/grids/isSameGridPoint";
import { parseDirection } from "./parseDirection";
import type { LibraryWorld } from "./world";

const formatPoint = (point: GridPoint): string => `${point.x},${point.y}`;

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
    const closedPoints = closed.split(" ");
    const isOpen = (point: GridPoint): boolean =>
      isPointInGrid(point, 4, 4) && !closedPoints.includes(formatPoint(point));
    const path = getOpenPath({ x, y }, parseDirection(direction), isOpen);
    this.text = path.map(formatPoint).join(" ");
  },
);

Then("the open path should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});
