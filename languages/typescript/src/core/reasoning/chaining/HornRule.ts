/** When all of the conditions hold, so does the conclusion. */
export interface HornRule<Fact> {
  readonly conditions: readonly Fact[];
  readonly conclusion: Fact;
}
