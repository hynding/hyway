import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

/**
 * The type of the field called `name` that a value of `type` has, which is what
 * `name of value` reads; null when the type has no such field.
 */
export function findFieldType(scope: HywayScope, type: string, name: string): string | null {
  const owner = scope.items.get(typeNames.getPresent(type));
  return owner?.fields.find((field) => field.name === name)?.type ?? null;
}
