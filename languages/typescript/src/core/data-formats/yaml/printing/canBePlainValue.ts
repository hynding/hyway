import { PLAIN_GRAMMAR } from "./constants/PLAIN_GRAMMAR.js";

const PLAIN_VALUE = new RegExp(`^(?:${PLAIN_GRAMMAR.oneLine}(?:${PLAIN_GRAMMAR.nextLine})*)$`, "u");

/** Whether `text` may be written unquoted as a value. */
export function canBePlainValue(text: string): boolean {
  return PLAIN_VALUE.test(text);
}
