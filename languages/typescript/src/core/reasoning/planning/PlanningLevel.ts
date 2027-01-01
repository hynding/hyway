/** What may hold after some steps, and what can lead there: a level of a planning graph. */
export interface PlanningLevel {
  /** For each fact, the actions that bring it about in the step before; keeping it comes first. */
  readonly makers: readonly (readonly number[])[];
  /** For each action, those it cannot be done together with in the step before. */
  readonly actionClashes: readonly ReadonlySet<number>[];
  /** For each fact, whether it may hold. */
  readonly canHold: readonly boolean[];
  /** For each fact, those it cannot hold together with: all others when it cannot hold at all. */
  readonly factClashes: readonly ReadonlySet<number>[];
}
