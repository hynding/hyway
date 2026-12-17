/** A coordinate as an `[x, y, z]` tuple or an `{ x, y, z }` object; missing parts take defaults. */
export type CoordinateObject = [number?, number?, number?] | { x?: number; y?: number; z?: number };
