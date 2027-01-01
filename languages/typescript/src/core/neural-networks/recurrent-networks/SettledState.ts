/** What all neurons of a network tell once it stays the same. */
export interface SettledState {
  readonly values: readonly number[];
  /** Whether it does stay the same, or the rounds ran out. */
  readonly isSettled: boolean;
}
