/**
 * One number of a shape: the names of the fields that lead to it, outer ones first, and the
 * phrase of the shape (`owner`) whose field the last one is.
 */
export interface HywayShapeNumber {
  readonly path: readonly string[];
  readonly owner: string;
}
