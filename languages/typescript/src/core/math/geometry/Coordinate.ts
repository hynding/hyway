import type { CoordinateObject } from "./CoordinateObject.js";

/** The x, y and z of a tuple or object, with `y` and `z` standing in for parts it lacks and 0 for x. */
const getParts = (coordinate: CoordinateObject, y: number, z: number): [number, number, number] =>
  Array.isArray(coordinate)
    ? [coordinate[0] ?? 0, coordinate[1] ?? y, coordinate[2] ?? z]
    : [coordinate.x ?? 0, coordinate.y ?? y, coordinate.z ?? z];

/** A point in up to three dimensions. */
export class Coordinate {
  public x = 0;
  public y = 0;
  public z = 0;

  constructor(xOrObject: number | CoordinateObject = 0, y = 0, z = 0) {
    [this.x, this.y, this.z] =
      typeof xOrObject === "number" ? [xOrObject, y, z] : getParts(xOrObject, y, z);
  }
}
