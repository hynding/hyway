import type { HywayStep } from "../HywayStep.js";
import type { HywayStepLine } from "../HywayStepLine.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedSentence } from "./getParsedSentence.js";

/** Each kind of line without its text. */
type Body<Line = HywayStepLine> = Line extends unknown ? Omit<Line, "text"> : never;
type Find = (text: string, inner: readonly string[]) => Body | null;

const STEP = /^(Given|When|Then) (.+)$/;
const INDENT = /^ */;
/** An `each` that runs lines has no `as`: one that has is a value. */
const EACH = /^each _([^_]+)_ in (.+)$/;
const PRESENT = /^expect (.+) is not nothing$/;
const EXPECT = /^expect (not )?(.+)$/;
const REFUSED = /^expect (.+) refuses with (.+)$/;
const TABLE = /^where _([^_]+)_ is (.+) from the table$/;
const FILL = /^fill (.+) from the table$/;
/** The type a step's own input is of, with how the scenario writes it where it follows a pattern. */
const WRITTEN = /^where _([^_]+)_ is (.+?)(?: written "(.+)")?$/;
const TYPE_MARK = /\*/g;
const NATIVE = "native";

const getIndent = (line: string): number => (INDENT.exec(line)?.[0] ?? "").length;

const findEach: Find = (text, inner) => {
  const [name = "", list = ""] = getCaptures(EACH, text) ?? [];
  if (name === "") return null;
  return { kind: "each", name, list: getParsedExpression(list), lines: getLines(inner) };
};

const findExpect: Find = (text) => {
  const [present = ""] = getCaptures(PRESENT, text) ?? [];
  if (present !== "") return { kind: "present", name: present };
  const [not = "", condition = ""] = getCaptures(EXPECT, text) ?? [];
  if (condition === "") return null;
  return { kind: "expect", isNegated: not !== "", condition: getParsedExpression(condition) };
};

const findRefused: Find = (text) => {
  const [creation = "", message = ""] = getCaptures(REFUSED, text) ?? [];
  if (creation === "") return null;
  const sentence = getParsedSentence(`do ${creation}`);
  return sentence.kind === "do" ? { kind: "refused", sentence, message } : null;
};

const findTable: Find = (text) => {
  const [phrase = ""] = getCaptures(FILL, text) ?? [];
  if (phrase !== "") return { kind: "fill", phrase };
  const [name = "", type = ""] = getCaptures(TABLE, text) ?? [];
  return name === "" ? null : { kind: "table", name, type: type.replace(TYPE_MARK, "") };
};

const findSetup: Find = (text) => {
  const [name = "", type = "", pattern = ""] = getCaptures(WRITTEN, text) ?? [];
  if (name !== "") return { kind: "written", name, type: type.replace(TYPE_MARK, ""), pattern };
  return text === NATIVE ? { kind: "native" } : null;
};

const findSentence: Find = (text) => {
  const sentence = getParsedSentence(text);
  return sentence.kind === "unknown" ? null : { kind: "sentence", sentence };
};

const FORMS: readonly Find[] = [
  findEach,
  findRefused,
  findExpect,
  findTable,
  findSetup,
  findSentence,
];

/** The lines of one depth, each with the deeper lines beneath it. */
function getLines(lines: readonly string[]): HywayStepLine[] {
  const depth = Math.min(...lines.map(getIndent));
  return lines.flatMap((line, index) => {
    if (getIndent(line) !== depth) return [];
    const rest = lines.slice(index + 1);
    const end = rest.findIndex((next) => getIndent(next) <= depth);
    const inner = end < 0 ? rest : rest.slice(0, end);
    const text = line.trim();
    const body = FORMS.reduce<Body | null>((found, find) => found ?? find(text, inner), null);
    return [{ ...(body ?? { kind: "unknown" }), text }];
  });
}

/**
 * Reads a block of steps: each Gherkin line that is not indented starts a step, and the
 * lines indented beneath it say what it means. A line that is neither is left out.
 */
export function getParsedSteps(text: string): HywayStep[] {
  const lines = text.split("\n");
  return lines.flatMap((line, index) => {
    const [word = "", sentence = ""] = getCaptures(STEP, line) ?? [];
    if (word !== "Given" && word !== "When" && word !== "Then") return [];
    const rest = lines.slice(index + 1);
    const end = rest.findIndex((next) => getIndent(next) === 0);
    return [{ word, sentence, lines: getLines(end < 0 ? rest : rest.slice(0, end)) }];
  });
}
