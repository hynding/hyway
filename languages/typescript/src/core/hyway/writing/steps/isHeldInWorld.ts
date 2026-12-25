import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayScope } from "../HywayScope.js";

/**
 * Whether what a new state is started with is read from the world: the options, or a value
 * named like one of the state's fields. There is no state yet to read it from.
 */
export function isHeldInWorld(
  { state, options }: HywayScope,
  input: HywayExpression,
): input is Extract<HywayExpression, { kind: "name" }> {
  if (input.kind !== "name") return false;
  return input.name === options.phrase || state.fields.some(({ name }) => name === input.name);
}
