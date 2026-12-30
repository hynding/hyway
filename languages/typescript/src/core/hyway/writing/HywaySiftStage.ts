import type { HywayExpression } from "../HywayExpression.js";

/** A list made item by item, one of the items a condition holds for, or a search for one of them. */
export type HywaySiftStage = Extract<HywayExpression, { kind: "each" | "those" | "search" }>;
