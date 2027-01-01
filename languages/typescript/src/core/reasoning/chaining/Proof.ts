/** Why a fact holds: it is known (`rule` is null), or a rule gives it for the reasons proved below. */
export interface Proof<Fact> {
  readonly fact: Fact;
  /** The index of the rule that gives it. */
  readonly rule: number | null;
  /** A proof for each condition of the rule. */
  readonly reasons: readonly Proof<Fact>[];
}
