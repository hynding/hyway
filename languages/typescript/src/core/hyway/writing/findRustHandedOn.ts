import { typeNames } from "./typeNames.js";

/** A function handed one name and nothing else: `Self::moved(piece)`. */
const PLAIN_CALL = /^((?:\w+::)*\w+)\((\w+)\)$/;

/**
 * The function that a closure over `item` only hands its item on to, which Clippy asks for in the
 * closure's place; null when it does more. `type` is the item's: a list or a text is lent as a
 * slice, which only a closure turns `&Vec<T>` and `&String` into.
 */
export function findRustHandedOn(made: string, item: string, type: string): string | null {
  const [, called = "", handed = ""] = PLAIN_CALL.exec(made) ?? [];
  const isSliced = typeNames.isList(type) || type === "text";
  return handed === item && !isSliced ? called : null;
}
