/** Where a descent ended. */
export interface DescentResult {
  readonly point: readonly number[];
  readonly stepCount: number;
  /** Whether the ground was level there, or the descent ran out of steps. */
  readonly isSettled: boolean;
}
