import type { HywayExpression } from "./HywayExpression.js";

/**
 * A rule handed to the call above it: `where _point_ is open when ice of point`, or
 * `where next node of _node_, _step_ is node + step`.
 */
export type HywayRule = Extract<HywayExpression, { kind: "call" }>["rules"][number];
