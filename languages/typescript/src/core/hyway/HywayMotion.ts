import type { HywayExpression } from "./HywayExpression.js";

/**
 * What a drawn picture does by itself, as an ending of its `draw` says it: `sliding to` a place,
 * `falling from` one or no more than `bursting`. It waits `after` milliseconds, and does so only
 * while its `condition` holds; each is null where the ending says nothing of it.
 */
export interface HywayMotion {
  readonly word: string;
  readonly place: { readonly name: "to" | "from"; readonly value: HywayExpression } | null;
  readonly after: HywayExpression | null;
  readonly condition: HywayExpression | null;
}
