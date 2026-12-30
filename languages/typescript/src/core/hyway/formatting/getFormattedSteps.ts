import { getCaptures } from "../parsing/getCaptures.js";
import { getFormattedSentences } from "./getFormattedSentences.js";
import { getFormattedType } from "./getFormattedType.js";
import type { HywayLine } from "./HywayLine.js";

/** The type of a step's placeholder, and how a scenario writes it. */
const TYPED = /^where (_[^_]+_) is (.+?)( written ".+"| from the table)?$/;
/** A rule under a call says when it holds: it is no type. */
const RULE = / (?:when|unless) /;

const getTyped = ({ text, inner }: HywayLine): HywayLine => {
  const [name = "", type = "", rest = ""] = getCaptures(TYPED, text) ?? [];
  const isTyped = name !== "" && !RULE.test(text);
  return {
    text: isTyped ? `where ${name} is ${getFormattedType(type)}${rest}` : text,
    inner: inner.map(getTyped),
  };
};

/** Steps whose meaning is in the words `hyway format` writes; the Gherkin lines are kept. */
export function getFormattedSteps(steps: readonly HywayLine[]): HywayLine[] {
  return steps.map(({ text, inner }) => ({
    text,
    inner: getFormattedSentences(inner).map(getTyped),
  }));
}
