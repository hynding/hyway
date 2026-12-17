import type { Coordinate } from "../Coordinate.js";
import type { CoordinateObject } from "../CoordinateObject.js";
import { Shape } from "../Shape.js";
import type { ShapeStyles } from "./ShapeStyles.js";

/** A circle around its origin. */
export class Circle extends Shape<ShapeStyles> {
  constructor(
    origin: Coordinate | CoordinateObject,
    public radius: number,
    styles: ShapeStyles = {},
  ) {
    super("circle", origin, styles);
  }

  getArea(): number {
    return Math.PI * this.radius * this.radius;
  }

  getCircumference(): number {
    return 2 * Math.PI * this.radius;
  }
}
