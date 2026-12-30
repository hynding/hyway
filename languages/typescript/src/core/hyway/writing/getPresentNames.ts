import type { HywayExpression } from "../HywayExpression.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

/** The name a condition says is there (`name is not nothing`), or null for any other condition. */
const findPresentName = (condition: HywayExpression): string | null => {
  if (condition.kind !== "not" || condition.value.kind !== "is") return null;
  const { left, right } = condition.value;
  const isNothing = right.kind === "name" && right.name === typeNames.nothing;
  return isNothing && left.kind === "name" ? left.name : null;
};

/**
 * The names a sentence introduced that may be nothing and are not while `condition` holds, with
 * the types they then have.
 */
export function getPresentNames(
  { locals }: HywayScope,
  condition: HywayExpression | null,
): { readonly name: string; readonly type: string }[] {
  if (condition === null) return [];
  const terms = condition.kind === "and" ? condition.terms : [condition];
  return terms.flatMap((term) => {
    const name = findPresentName(term);
    const type = locals.get(name ?? "") ?? "";
    return name !== null && typeNames.isOptional(type)
      ? [{ name, type: typeNames.getPresent(type) }]
      : [];
  });
}
