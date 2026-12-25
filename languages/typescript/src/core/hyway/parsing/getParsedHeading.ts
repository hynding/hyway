import type { HywayItem } from "../HywayItem.js";
import { getCaptures } from "./getCaptures.js";
import { getNumberType } from "./getNumberType.js";

type Heading = Pick<HywayItem, "phrase" | "kind" | "isPrivate" | "value" | "provides">;

/** `phrase (kind)`, with `~` before the kind's symbol for a private item. */
const KIND_HEADING = /^(.+) \((~?)(\S)\)$/;
/** `phrase = number`: a constant. */
const CONSTANT_HEADING = /^(.+) = (-?\d+(?:\.\d+)?)$/;
const CONSTANT = "=";

/** Reads a heading as the start of an item: its kind is "" when it names a section instead. */
export function getParsedHeading(text: string): Heading {
  const [constant = "", value = ""] = getCaptures(CONSTANT_HEADING, text) ?? [];
  if (constant !== "") {
    const provides = getNumberType(value);
    return { phrase: constant, kind: CONSTANT, isPrivate: false, value, provides };
  }
  const [phrase = text, privacy = "", kind = ""] = getCaptures(KIND_HEADING, text) ?? [];
  return { phrase, kind, isPrivate: privacy !== "", value: null, provides: null };
}
