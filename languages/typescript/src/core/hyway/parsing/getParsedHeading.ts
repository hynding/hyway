import type { HywayItem } from "../HywayItem.js";
import { getPlainCaptures } from "./getPlainCaptures.js";
import { getNumberType } from "./getNumberType.js";

type Heading = Pick<HywayItem, "phrase" | "kind" | "isPrivate" | "value" | "provides">;

/** `phrase (kind)`, with `~` before the kind's symbol for a private item. */
const KIND_HEADING = /^(.+) \((~?)(\S)\)$/;
/** `phrase = number`: a constant. */
const CONSTANT_HEADING = /^(.+) = (-?\d+(?:\.\d+)?)$/;
/** `phrase = list of type`: a constant whose items are the rows of a table under it. */
const TABLE_HEADING = /^(.+) = (list of .+)$/;
const TYPE_MARK = /\*/g;
const CONSTANT = "=";

/** Reads a heading that says what a constant stands for; null for any other heading. */
const findConstant = (text: string): Heading | null => {
  const [phrase = "", value = ""] = getPlainCaptures(CONSTANT_HEADING, text) ?? [];
  if (phrase !== "") {
    const provides = getNumberType(value);
    return { phrase, kind: CONSTANT, isPrivate: false, value, provides };
  }
  const [table = "", list = ""] = getPlainCaptures(TABLE_HEADING, text) ?? [];
  if (table === "") return null;
  const provides = list.replace(TYPE_MARK, "");
  return { phrase: table, kind: CONSTANT, isPrivate: false, value: null, provides };
};

/** Reads a heading as the start of an item: its kind is "" when it names a section instead. */
export function getParsedHeading(text: string): Heading {
  const constant = findConstant(text);
  if (constant !== null) return constant;
  const [phrase = text, privacy = "", kind = ""] = getPlainCaptures(KIND_HEADING, text) ?? [];
  return { phrase, kind, isPrivate: privacy !== "", value: null, provides: null };
}
