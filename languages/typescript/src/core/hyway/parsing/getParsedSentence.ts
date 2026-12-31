import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findParsedDrawing } from "./findParsedDrawing.js";
import { findParsedRefusal } from "./findParsedRefusal.js";
import { getCaptures } from "./getCaptures.js";
import { getMasked } from "./getMasked.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedPairs } from "./getParsedPairs.js";
import { getParts } from "./getParts.js";

/** Each kind of sentence without its text and guard. */
type Body<Sentence = HywaySentence> = Sentence extends unknown
  ? Omit<Sentence, "guard" | "text">
  : never;

/** A condition holds no text, so a `when` before a closing quote is a word of the text. */
const GUARDED = /^(.+) (when|unless) ([^"]+)$/;
/** A value that is one of two (`a when c, otherwise b`): its `when` is not a guard. */
const OTHERWISE = ", otherwise ";
const GIVE = /^give (.+)$/;
const ADD = /^add (.+) to (.+)$/;
/** The field is the words up to the first ` to `: a value may hold `up to`. */
const SET = /^set (.+?) to (.+)$/;
const STOP = "stop";
const LET = /^let _([^_]+)_ be (.+)$/;
const DO = /^do (.+?)(?: with (.+))?$/;
const EMIT = /^emit (.+?)(?: with (.+))?$/;
const SEPARATOR = /, /g;

const getExpressions = (pattern: RegExp, text: string): HywayExpression[] | null =>
  getCaptures(pattern, text)?.map(getParsedExpression) ?? null;

/** The field a sentence changes: a name, read as one. */
const getFieldName = (field: HywayExpression | undefined): string =>
  field?.kind === "name" ? field.name : "";

/** Reads `give`, `add` and `set` without their guard; null for any other sentence. */
const findChange = (text: string): Body | null => {
  const [given] = getExpressions(GIVE, text) ?? [];
  if (given !== undefined) return { kind: "give", value: given };
  const [added, list] = getExpressions(ADD, text) ?? [];
  if (added !== undefined) return { kind: "add", value: added, field: getFieldName(list) };
  const [field, value] = getExpressions(SET, text) ?? [];
  if (value !== undefined) return { kind: "set", value, field: getFieldName(field) };
  return null;
};

/** The values of a list written with commas; none when the text is empty. */
const getValues = (text: string): HywayExpression[] =>
  text === "" ? [] : getParts(text, SEPARATOR).map(getParsedExpression);

const findLet = (text: string): Body | null => {
  const [name = "", value = ""] = getCaptures(LET, text) ?? [];
  return name === "" ? null : { kind: "let", name, value: getParsedExpression(value) };
};

const findDo = (text: string): Body | null => {
  const [phrase = "", inputs = ""] = getCaptures(DO, text) ?? [];
  if (phrase === "") return null;
  return { kind: "do", phrase, inputs: getValues(inputs) };
};

const findEmit = (text: string): Body | null => {
  const [event = "", pairs = ""] = getCaptures(EMIT, text) ?? [];
  return event === "" ? null : { kind: "emit", event, pairs: getParsedPairs(pairs) };
};

const findDraw = (text: string): Body | null => {
  const drawing = findParsedDrawing(text);
  return drawing === null ? null : { kind: "draw", ...drawing };
};

/** Reads `stop`, `let`, `do`, `emit` and `draw` without their guard; null for any other sentence. */
const findAction = (text: string): Body | null =>
  text === STOP
    ? { kind: "stop" }
    : (findLet(text) ?? findDo(text) ?? findEmit(text) ?? findDraw(text));

const getGuardedSentence = (line: string): HywaySentence => {
  const guarded = getMasked(line).includes(OTHERWISE) ? null : getCaptures(GUARDED, line);
  const [text = line, word = "", condition = ""] = guarded ?? [];
  const body = findChange(text) ?? findAction(text) ?? { kind: "unknown" };
  if (word !== "when" && word !== "unless") return { ...body, text: line, guard: null };
  return { ...body, text: line, guard: { word, condition: getParsedExpression(condition) } };
};

/**
 * Reads one sentence of logic, with its trailing `when` or `unless` if it has one. A sentence
 * this reader does not know yet is read as `unknown`.
 */
export function getParsedSentence(line: string): HywaySentence {
  return findParsedRefusal(line) ?? getGuardedSentence(line);
}
