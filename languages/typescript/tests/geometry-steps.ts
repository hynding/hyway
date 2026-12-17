import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { Coordinate } from "@/core/math/geometry/Coordinate";
import type { CoordinateObject } from "@/core/math/geometry/CoordinateObject";
import { getPresent, type LibraryWorld } from "./world";

When("I make a coordinate from {}", function (this: LibraryWorld, input: string) {
  this.coordinate =
    input === "nothing" ? new Coordinate() : new Coordinate(JSON.parse(input) as CoordinateObject);
});

Then(
  "the coordinate should be {int}, {int}, {int}",
  function (this: LibraryWorld, x: number, y: number, z: number) {
    const { x: actualX, y: actualY, z: actualZ } = getPresent(this.coordinate, "the coordinate");
    assert.deepStrictEqual([actualX, actualY, actualZ], [x, y, z]);
  },
);
