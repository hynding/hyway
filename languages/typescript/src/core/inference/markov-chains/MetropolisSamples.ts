/** States drawn by a walk among them. */
export interface MetropolisSamples<State> {
  readonly samples: readonly State[];
  /** The share of steps that went somewhere; a quarter to a half is usually best. */
  readonly acceptedShare: number;
}
