import type { HywayItem } from "../HywayItem.js";
import { getPlainCaptures } from "./getPlainCaptures.js";
import { getNumberType } from "./getNumberType.js";
import { getParsedExpression } from "./getParsedExpression.js";

type Heading = Pick<HywayItem, "phrase" | "kind" | "isPrivate" | "value" | "made" | "provides">;

/** `phrase (kind)`, with `~` before the kind's symbol for a private item. */
const KIND_HEADING = /^(.+) \((~?)(\S)\)$/;
/** `phrase = number`: a constant. */
const CONSTANT_HEADING = /^(.+) = (-?\d+(?:\.\d+)?)$/;
/** `phrase = list of type`: a constant whose items are the rows of a table under it. */
const TABLE_HEADING = /^(.+) = (list of .+)$/;
/** `phrase = a type with pairs`: a constant that holds a shape. */
const SHAPE_HEADING = /^(.+) = (an? .+ with .+)$/;
const TYPE_MARK = /\*/g;
const CONSTANT = { kind: "=", isPrivate: false, value: null, made: null };

const findShape = (text: string): Heading | null => {
  const [phrase = "", said = ""] = getPlainCaptures(SHAPE_HEADING, text) ?? [];
  const made = getParsedExpression(said);
  return made.kind === "make" ? { ...CONSTANT, phrase, made, provides: made.type } : null;
};

/** Reads a heading that says what a constant stands for; null for any other heading. */
const findConstant = (text: string): Heading | null => {
  const [phrase = "", value = ""] = getPlainCaptures(CONSTANT_HEADING, text) ?? [];
  if (phrase !== "") return { ...CONSTANT, phrase, value, provides: getNumberType(value) };
  const [table = "", list = ""] = getPlainCaptures(TABLE_HEADING, text) ?? [];
  if (table === "") return findShape(text);
  return { ...CONSTANT, phrase: table, provides: list.replace(TYPE_MARK, "") };
};

/** Reads a heading as the start of an item: its kind is "" when it names a section instead. */
export function getParsedHeading(text: string): Heading {
  const constant = findConstant(text);
  if (constant !== null) return constant;
  const [phrase = text, privacy = "", kind = ""] = getPlainCaptures(KIND_HEADING, text) ?? [];
  return { phrase, kind, isPrivate: privacy !== "", value: null, made: null, provides: null };
}
