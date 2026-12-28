import type { HywayExpression } from "../../HywayExpression.js";

/**
 * One value an engine gives a host: one it shows in every snapshot, or one it works out when
 * asked. `source` is what it stands for: a field of the state or the options, a field of one
 * of those, or a function of the game. `kind` says how a flat API carries its `type`: as it is
 * (a number, a yes or no), as its word (a choice), or as the numbers of a shape's fields, for
 * one value or a list of them; the `optional` kinds may be nothing. `flat` carries anything
 * made of these, however deep, as one array of numbers read back one after another. `shape`
 * is the phrase of the one shape a value or a list is of, "" for the other kinds.
 */
export interface HywayShown {
  readonly name: string;
  readonly source: HywayExpression;
  readonly type: string;
  readonly kind:
    | "plain"
    | "optionalPlain"
    | "choice"
    | "optionalChoice"
    | "shape"
    | "optionalShape"
    | "shapes"
    | "flat";
  readonly shape: string;
  /** The lines that describe it: what its field is about, or a function's description. */
  readonly about: readonly string[];
}
