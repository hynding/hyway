import type { HywayExpression } from "../../HywayExpression.js";

/**
 * One value an engine gives a host: one it shows in every snapshot, or one it works out when
 * asked. `source` is what it stands for: a field of the state or the options, a field of one
 * of those, or a function of the game. `kind` says how a value that is asked for crosses a flat
 * API: as it is (a number, a yes or no), as its word (a choice), or as one array of numbers read
 * back one after another, however deep it is (`flat`); the `optional` kinds may be nothing. A
 * snapshot is one such array for all it shows.
 */
export interface HywayShown {
  readonly name: string;
  readonly source: HywayExpression;
  readonly type: string;
  readonly kind: "plain" | "optionalPlain" | "choice" | "optionalChoice" | "flat";
  /** The lines that describe it: what its field is about, or a function's description. */
  readonly about: readonly string[];
}
