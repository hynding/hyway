/** Something that can be done when its conditions hold, and what holds or no longer holds after it. */
export interface PlanningAction<Fact> {
  readonly conditions: readonly Fact[];
  readonly additions: readonly Fact[];
  readonly removals: readonly Fact[];
}
