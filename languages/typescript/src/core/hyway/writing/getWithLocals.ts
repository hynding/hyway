import type { HywayScope } from "./HywayScope.js";

/** What `read` gives while each of `names` holds its type in the scope; the names are gone after. */
export function getWithLocals<Result>(
  scope: HywayScope,
  names: readonly { readonly name: string; readonly type: string }[],
  read: () => Result,
): Result {
  for (const { name, type } of names) scope.locals.set(name, type);
  const result = read();
  for (const { name } of names) scope.locals.delete(name);
  return result;
}
