import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayStep } from "../../HywayStep.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getInnerExpressions } from "../getInnerExpressions.js";

const INTRODUCED = /_[^_]+_/g;

/** The lines of a step and of its `each` blocks, one after the other. */
const getAllLines = (lines: readonly HywayStepLine[]): HywayStepLine[] =>
  lines.flatMap((line) => (line.kind === "each" ? [line, ...getAllLines(line.lines)] : [line]));

/** Whether the value reads the name itself; a phrase it calls may share its words. */
const isNameIn = (value: HywayExpression, name: string): boolean =>
  (value.kind === "name" && value.name === name) ||
  getInnerExpressions(value).some((inner) => isNameIn(inner, name));

/**
 * Whether the line reads the name, which it does not where it introduces it (`_name_`), where
 * it asks something for a field or an item of that name (`name of value`), nor where a `let`
 * says it as a part of a longer phrase (`a tile pair with ...`).
 */
const isReading = (line: HywayStepLine, name: string): boolean => {
  if (line.kind === "sentence" && line.sentence.kind === "let") {
    return isNameIn(line.sentence.value, name);
  }
  return new RegExp(String.raw`\b${name}\b(?! of\b)`).test(line.text.replaceAll(INTRODUCED, ""));
};

/**
 * Whether the step reads the value an earlier step left in the world under `name`: it reads the
 * name, and does not introduce it itself before.
 */
export function isReadingWorld(step: HywayStep, name: string): boolean {
  if (step.sentence.includes(`_${name}_`)) return false;
  const lines = getAllLines(step.lines);
  const read = lines.findIndex((line) => isReading(line, name));
  const introduced = lines.findIndex((line) => line.text.includes(`_${name}_`));
  return read >= 0 && (introduced < 0 || read <= introduced);
}
