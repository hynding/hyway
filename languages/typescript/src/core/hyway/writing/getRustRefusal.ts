import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";

type Refusal = Extract<HywaySentence, { kind: "refuse" }>;

/** A name on its own, which a message can hold in braces; any other value is handed after it. */
const NAME = /^\w+$/;

/**
 * The statement that refuses what an item was given: an `assert!` that `condition` holds, or a
 * `panic!` when there is none, with the refusal's message and each value in place.
 */
export function getRustRefusal(
  { message }: Refusal,
  condition: string | null,
  getValue: (expression: HywayExpression, type: string) => string,
): string {
  const values: string[] = [];
  const text = message
    .map((part) => {
      if (typeof part === "string") return part;
      const value = getValue(part, "");
      if (NAME.test(value)) return `{${value}}`;
      values.push(value);
      return "{}";
    })
    .join("");
  const inputs = [...(condition === null ? [] : [condition]), `"${text}"`, ...values].join(", ");
  return `${condition === null ? "panic" : "assert"}!(${inputs});`;
}
