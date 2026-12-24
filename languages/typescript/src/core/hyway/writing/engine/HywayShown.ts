/**
 * One thing an engine shows a host. `source` is the field or function it stands for and
 * `owner` where that is: the state, the options, or an item of the game (a function of the
 * state). `kind` says how a flat API carries its `type`: as it is (a number, a yes or no),
 * as its word (a choice), or as the numbers of a shape's fields, for one value, a list of
 * them, or one that may be nothing. `shape` is that shape's phrase, "" for the other kinds.
 */
export interface HywayShown {
  readonly name: string;
  readonly source: string;
  readonly owner: "state" | "options" | "item";
  readonly type: string;
  readonly kind: "plain" | "choice" | "shape" | "shapes" | "optionalShape";
  readonly shape: string;
  readonly about: string;
}
