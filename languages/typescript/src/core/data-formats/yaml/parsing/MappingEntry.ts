import type { JsonValue } from "../../json/JsonValue.js";

/** A key and value read from a mapping, with where the key starts for errors. */
export interface MappingEntry {
  key: JsonValue;
  value: JsonValue;
  keyPosition: number;
}
