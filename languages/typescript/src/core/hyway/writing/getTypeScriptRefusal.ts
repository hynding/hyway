import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getTypeScriptText } from "./getTypeScriptText.js";

type Refusal = Extract<HywaySentence, { kind: "refuse" }>;

/** The statement that refuses what an item was given, its message with each value in place. */
export function getTypeScriptRefusal(
  { message }: Refusal,
  getValue: (expression: HywayExpression, type: string) => string,
): string {
  return `throw new RangeError(${getTypeScriptText(message, getValue)});`;
}
