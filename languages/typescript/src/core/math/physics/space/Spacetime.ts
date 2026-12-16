//https://en.wikipedia.org/wiki/Spacetime
import type { PhysicalObject } from "../PhysicalObject.js";
import { Coordinate } from "@/core/math/geometry/Coordinate.js";

export class Spacetime {
  public origin: Coordinate = new Coordinate({ x: 0, y: 0, z: 0 });
  public bodies: PhysicalObject[] = [];
  public lengthUnit = "m";
  public timeUnit = "s";
  public massUnit = "kg";
  public time = 0;

  constructor() {}
}
