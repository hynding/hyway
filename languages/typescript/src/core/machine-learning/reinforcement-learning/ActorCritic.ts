/** What actor–critic learnt. */
export interface ActorCritic {
  /** A row per state, a number per action: `getSoftmax` of a row gives the chances to act by. */
  readonly preferences: readonly (readonly number[])[];
  /** What the critic expects to come from each state. */
  readonly values: readonly number[];
}
