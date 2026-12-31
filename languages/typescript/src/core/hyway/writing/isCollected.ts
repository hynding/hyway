import type { HywayExpression } from "../HywayExpression.js";

type Collected = Extract<
  HywayExpression,
  { kind: "each" | "carried" | "those" | "without" | "followed" }
>;

const COLLECTED_KINDS: ReadonlySet<string> = new Set([
  "each",
  "carried",
  "those",
  "without",
  "followed",
]);

/** Whether the value is a list made item by item, whose Rust ends by collecting the items. */
export const isCollected = (value: HywayExpression): value is Collected =>
  COLLECTED_KINDS.has(value.kind);
