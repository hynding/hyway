/** A fact that follows, and the index of the rule it follows by. */
export interface Inference<Fact> {
  readonly fact: Fact;
  readonly rule: number;
}
