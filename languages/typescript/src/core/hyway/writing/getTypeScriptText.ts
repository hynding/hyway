import type { HywayExpression } from "../HywayExpression.js";

/** A text as TypeScript: a string, or a template where it has values in it, each written by `getValue`. */
export function getTypeScriptText(
  parts: readonly (string | HywayExpression)[],
  getValue: (expression: HywayExpression, type: string) => string,
): string {
  const isPlain = parts.every((part) => typeof part === "string");
  const text = parts
    .map((part) => (typeof part === "string" ? part : `\${${getValue(part, "")}}`))
    .join("");
  return isPlain ? JSON.stringify(text) : `\`${text}\``;
}
