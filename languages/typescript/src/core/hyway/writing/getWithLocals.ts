import type { HywayScope } from "./HywayScope.js";

/**
 * What `read` gives while each of `names` holds its type in the scope; after it, each name holds
 * what it held before, or is gone.
 */
export function getWithLocals<Result>(
  { locals }: HywayScope,
  names: readonly { readonly name: string; readonly type: string }[],
  read: () => Result,
): Result {
  const before = names.map(({ name }) => ({ name, type: locals.get(name) }));
  for (const { name, type } of names) locals.set(name, type);
  const result = read();
  for (const { name, type } of before) {
    if (type === undefined) locals.delete(name);
    else locals.set(name, type);
  }
  return result;
}
