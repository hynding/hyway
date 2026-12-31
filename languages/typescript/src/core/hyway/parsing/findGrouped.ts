import { getMasked } from "./getMasked.js";

const GROUP_START = "(";

/** What `text` holds in its parentheses when they are around all of it; null when they are not. */
export function findGrouped(text: string): string | null {
  const masked = getMasked(text);
  // A group is hidden, so only a parenthesis with no other to it is still there to be read.
  if (!text.startsWith(GROUP_START) || masked.startsWith(GROUP_START)) return null;
  if (new Set(masked).size > 1) return null;
  // Without its last character, a text that is one group has nothing left to hide at its start.
  const isOne = getMasked(text.slice(0, -1)).startsWith(GROUP_START);
  return isOne ? text.slice(1, -1) : null;
}
