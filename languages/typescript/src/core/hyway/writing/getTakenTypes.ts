import type { HywayExpression } from "../HywayExpression.js";
import { getBoundTypes } from "./getBoundTypes.js";
import { getTypeOf } from "./getTypeOf.js";
import { getWithLocals } from "./getWithLocals.js";
import type { HywayScope } from "./HywayScope.js";

type Call = Pick<Extract<HywayExpression, { kind: "call" }>, "inputs" | "rules">;

/**
 * The type the item called `phrase` takes each of its inputs as, in order, with a word that
 * stands for any type (`<item>`) replaced by what the call hands it for; none for a phrase
 * that is no item.
 */
export function getTakenTypes(scope: HywayScope, phrase: string, call: Call): readonly string[] {
  const item = scope.items.get(phrase);
  if (item === undefined) return [];
  return getBoundTypes(item, call, (value, names) =>
    getWithLocals(scope, names, () => getTypeOf(scope, value)),
  ).inputs;
}
