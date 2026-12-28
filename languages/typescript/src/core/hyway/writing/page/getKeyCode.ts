import { getFound } from "../getFound.js";

const LETTER = /^[a-z]$/;
const KEY_CODES: Partial<Record<string, string>> = {
  space: "Space",
  enter: "Enter",
  escape: "Escape",
  backspace: "Backspace",
};

/** The `KeyboardEvent.code` of a key a page names. Throws a RangeError for a key hyway has no name for. */
export const getKeyCode = (name: string): string =>
  LETTER.test(name) ? `Key${name.toUpperCase()}` : getFound(KEY_CODES[name], `the key "${name}"`);
