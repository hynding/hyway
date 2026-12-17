import type { JsonValue } from "../../json/JsonValue.js";

/** A node's value under an explicit tag, or the error message that says why the tag does not fit. */
export type TaggedValue = { value: JsonValue } | { error: string };
