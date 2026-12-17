import { isLineBreak } from "./isLineBreak.js";
import { isWhiteSpace } from "./isWhiteSpace.js";

/** Whether `ch` is a space, tab or line break. */
export function isWhiteSpaceOrLineBreak(ch: string): boolean {
  return isWhiteSpace(ch) || isLineBreak(ch);
}
