import type { HywaySentence } from "../HywaySentence.js";

/**
 * How a transition that starts a new state is laid out for a writer: the sentences before
 * there is a state (`opening`: names it works out and what it refuses), how the state comes to
 * be, and the sentences that follow once it exists (`rest`). The state is either what another
 * creation gives (`start`), or built with the sentence that sets each field (`sets`, by field).
 */
export interface HywayCreation {
  readonly opening: readonly HywaySentence[];
  readonly start: Extract<HywaySentence, { kind: "do" }> | null;
  readonly sets: ReadonlyMap<string, Extract<HywaySentence, { kind: "set" }>>;
  readonly rest: readonly HywaySentence[];
}
