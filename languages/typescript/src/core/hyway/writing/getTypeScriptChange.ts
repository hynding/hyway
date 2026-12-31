import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCompared } from "./getCompared.js";
import { getChange } from "./getChange.js";
import type { HywayScope } from "./HywayScope.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";

/** What the values are written with, and what the state that changes is called. */
interface Writing {
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
  readonly stateName: string;
}

/** One key of the next state: a list with the value added, a number raised by it, or the value. */
export function getTypeScriptChange(
  { scope, expressions, stateName }: Writing,
  sentence: Extract<HywaySentence, { kind: "add" | "set" }>,
): string {
  const change = getChange(scope, sentence);
  const key = toCamelCase(change.field);
  // An input of the same name hides the field, but what is added to is the field.
  const path = `${stateName}.${key}`;
  const value = expressions.getValue(change.value, change.type);
  if (change.kind === "append") return `${key}: [...${path}, ${value}]`;
  if (change.kind === "increase") return `${key}: ${path} + ${getCompared(value, change.value)}`;
  return key === value ? key : `${key}: ${value}`;
}
