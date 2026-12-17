import { PLAIN_GRAMMAR } from "./constants/PLAIN_GRAMMAR.js";

const PLAIN_KEY = new RegExp(`^(?:${PLAIN_GRAMMAR.oneLine})$`, "u");

/** Whether `text` may be written unquoted as a mapping key (one line only). */
export function canBePlainKey(text: string): boolean {
  return PLAIN_KEY.test(text);
}
