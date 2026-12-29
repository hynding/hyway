import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findParsedRefusal } from "./findParsedRefusal.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getTextParts } from "./getTextParts.js";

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
const DRAW =
  /^draw (.+?) at (.+?)(?:, turned to (.+?))?(?:, (sliding)(?: as (.+?))?)?(, popping in)?(, fading out)?$/;
const PAIR = /^(.+?) -> (.+)$/;
const SEPARATOR = ", ";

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

/** One `name -> value` of an event, or a bare name that is its own value. */
const getPair = (text: string): { name: string; value: HywayExpression } => {
  const [name = text, value = text] = getCaptures(PAIR, text) ?? [];
  return { name, value: getParsedExpression(value) };
};

/** The parts of a list written with commas; none when the text is empty. */
const getParts = (text: string): string[] => (text === "" ? [] : text.split(SEPARATOR));

const findLet = (text: string): Body | null => {
  const [name = "", value = ""] = getCaptures(LET, text) ?? [];
  return name === "" ? null : { kind: "let", name, value: getParsedExpression(value) };
};

const findDo = (text: string): Body | null => {
  const [phrase = "", inputs = ""] = getCaptures(DO, text) ?? [];
  if (phrase === "") return null;
  return { kind: "do", phrase, inputs: getParts(inputs).map(getParsedExpression) };
};

const findEmit = (text: string): Body | null => {
  const [event = "", pairs = ""] = getCaptures(EMIT, text) ?? [];
  return event === "" ? null : { kind: "emit", event, pairs: getParts(pairs).map(getPair) };
};

/** Reads `draw` with its endings. A picture that is `sliding` as nothing else goes by its own name. */
const findDraw = (text: string): Body | null => {
  const captures = getCaptures(DRAW, text);
  if (captures === null) return null;
  const [name = "", at = "", turn = "", sliding, id = "", popping, fading] = captures;
  const picture = getTextParts(name, getParsedExpression);
  const known: HywayExpression =
    id === "" ? { kind: "text", parts: picture } : getParsedExpression(id);
  return {
    kind: "draw",
    picture,
    at: getParsedExpression(at),
    turn: turn === "" ? null : getParsedExpression(turn),
    id: sliding === "" ? null : known,
    isPoppingIn: popping !== "",
    isFadingOut: fading !== "",
  };
};

/** Reads `stop`, `let`, `do`, `emit` and `draw` without their guard; null for any other sentence. */
const findAction = (text: string): Body | null =>
  text === STOP
    ? { kind: "stop" }
    : (findLet(text) ?? findDo(text) ?? findEmit(text) ?? findDraw(text));

const getGuardedSentence = (line: string): HywaySentence => {
  const guarded = line.includes(OTHERWISE) ? null : getCaptures(GUARDED, line);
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
