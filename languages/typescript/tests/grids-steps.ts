import assert from "assert";
import { Then } from "@cucumber/cucumber";
import { isSameGridPoint } from "@/core/data-structures/grids/isSameGridPoint";

Then(
  /^the points (-?\d+),(-?\d+) and (-?\d+),(-?\d+) should be (the same|different)$/,
  function (firstX: string, firstY: string, secondX: string, secondY: string, expected: string) {
    const first = { x: Number(firstX), y: Number(firstY) };
    const second = { x: Number(secondX), y: Number(secondY) };
    assert.strictEqual(isSameGridPoint(first, second), expected === "the same");
  },
);
