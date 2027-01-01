/** A point on its way down, and the last step it took. */
export interface Motion {
  readonly point: readonly number[];
  readonly velocity: readonly number[];
}
