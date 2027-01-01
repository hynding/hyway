import type { HornRule } from "./HornRule.js";

/** What is known to hold, and the rules for what follows. Facts are alike when `===` says so. */
export interface Knowledge<Fact> {
  readonly facts: readonly Fact[];
  readonly rules: readonly HornRule<Fact>[];
}
