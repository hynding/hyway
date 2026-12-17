import type { JsonValue } from "../../json/JsonValue.js";

/**
 * A composed node, told apart by `kind`. Only scalars, and `empty` nodes (properties with no
 * content), carry `source`: the text before its type was resolved, which an explicit tag reads.
 */
export type Node =
  | { kind: "scalar" | "empty"; value: JsonValue; source: string }
  | { kind: "sequence" | "mapping" | "alias"; value: JsonValue };
