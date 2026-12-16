import { Coordinate } from "@/core/math/geometry/Coordinate";
import type { Material } from "./Material";
import { BoundingBox } from "@/core/math/geometry/BoundingBox";

//https://en.wikipedia.org/wiki/Physical_object
export class PhysicalObject {
  public mass = 1;
  public rotation = 0; // in radians
  public velocity: Coordinate = new Coordinate();
  public density = 1;
  public volume = 0;
  public radius = 0;
  public friction = 0.1;
  public restitution = 0.5;
  public magnetism = 0;
  public materials: Material[] = [];
  public boundingBox: BoundingBox = new BoundingBox();
  public origin: Coordinate = new Coordinate();
  public direction: Coordinate = new Coordinate(1, 0, 0); // Default direction along the x-axis
}
