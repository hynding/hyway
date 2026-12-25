import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";

type Refusal = Extract<HywaySentence, { kind: "refuse" }>;

/** The statement that refuses what an item was given, its message with each value in place. */
export function getTypeScriptRefusal(
  { message }: Refusal,
  getValue: (expression: HywayExpression, type: string) => string,
): string {
  const isPlain = message.every((part) => typeof part === "string");
  const text = message
    .map((part) => (typeof part === "string" ? part : `\${${getValue(part, "")}}`))
    .join("");
  return `throw new RangeError(${isPlain ? JSON.stringify(text) : `\`${text}\``});`;
}
