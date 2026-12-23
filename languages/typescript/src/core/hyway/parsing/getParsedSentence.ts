import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";

/** Each kind of sentence without its text and guard. */
type Body<Sentence = HywaySentence> = Sentence extends unknown
  ? Omit<Sentence, "guard" | "text">
  : never;

const GUARDED = /^(.+) (when|unless) (.+)$/;
const GIVE = /^give (.+)$/;
const ADD = /^add (.+) to (.+)$/;
const SET = /^set (.+) to (.+)$/;

const getExpressions = (pattern: RegExp, text: string): HywayExpression[] | null =>
  getCaptures(pattern, text)?.map(getParsedExpression) ?? null;

/** The field a sentence changes: a name, read as one. */
const getFieldName = (field: HywayExpression | undefined): string =>
  field?.kind === "name" ? field.name : "";

/** Reads a sentence without its guard; null for one this reader does not know yet. */
const findBody = (text: string): Body | null => {
  const [given] = getExpressions(GIVE, text) ?? [];
  if (given !== undefined) return { kind: "give", value: given };
  const [added, list] = getExpressions(ADD, text) ?? [];
  if (added !== undefined) return { kind: "add", value: added, field: getFieldName(list) };
  const [field, value] = getExpressions(SET, text) ?? [];
  if (value !== undefined) return { kind: "set", value, field: getFieldName(field) };
  return null;
};

/**
 * Reads one sentence of logic, with its trailing `when` or `unless` if it has one.
 * Throws a RangeError for a sentence this reader does not know yet.
 */
export function getParsedSentence(line: string): HywaySentence {
  const [text = line, word = "", condition = ""] = getCaptures(GUARDED, line) ?? [];
  const body = findBody(text);
  if (body === null) throw new RangeError(`hyway cannot read this sentence yet: "${line}"`);
  if (word !== "when" && word !== "unless") return { ...body, text: line, guard: null };
  return { ...body, text: line, guard: { word, condition: getParsedExpression(condition) } };
}
