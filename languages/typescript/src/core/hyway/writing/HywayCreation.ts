import type { HywaySentence } from "../HywaySentence.js";

/**
 * How a transition that starts a new state is laid out for a writer: the names it works out
 * before there is a state (`lets`), the sentence that last sets each field by then (`sets`,
 * by field), and the sentences that follow once the state exists (`rest`).
 */
export interface HywayCreation {
  readonly lets: readonly HywaySentence[];
  readonly sets: ReadonlyMap<string, Extract<HywaySentence, { kind: "set" }>>;
  readonly rest: readonly HywaySentence[];
}
