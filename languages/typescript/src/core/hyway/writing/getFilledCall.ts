import { getTerm } from "./getTerm.js";

/** An input's name in a wrapping's `called as` line, with what is taken of it or stands before it. */
const NAMED = /([&*!-]?)(?<![a-z0-9])_([a-z][a-z0-9 ]*)_(?=([.[]?))/g;

/**
 * What a `called as` line writes with each input's name replaced by its value, as one term where a
 * method is called on it, a part is taken of it or a sign stands before it. `borrowed` are the
 * inputs that are borrowed already, which are handed on without another `&`.
 */
export function getFilledCall(
  calledAs: string,
  values: ReadonlyMap<string, string>,
  borrowed: ReadonlySet<string> = new Set(),
): string {
  return calledAs.replace(NAMED, (written, ...[sign, name, taken]: [string, string, string]) => {
    const value = values.get(name);
    if (value === undefined) return written;
    if (sign === "&" && borrowed.has(name)) return taken === "" ? value : getTerm(value);
    return `${sign}${sign === "" && taken === "" ? value : getTerm(value)}`;
  });
}
