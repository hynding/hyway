import type { JsonValue } from "../data-formats/json/JsonValue.js";

/** Whether a value read from YAML is a map of keys to values, not a list or a single value. */
export function isJsonMap(value: unknown): value is Record<string, JsonValue> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
