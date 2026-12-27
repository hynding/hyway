import { getTopLevelParts } from "./getTopLevelParts.js";

/** What closes each opening bracket. */
const CLOSINGS: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}", "<": ">" };

/**
 * What stands between the bracket that `code` starts with and the one that closes it, and
 * what follows. Null when it does not start with a bracket or nothing closes it.
 */
export function getBracketed(code: string): { inside: string; rest: string } | null {
  const closing = CLOSINGS[code.charAt(0)];
  if (closing === undefined) return null;
  const [inside = "", ...others] = getTopLevelParts(code.slice(1), closing);
  if (others.length === 0) return null;
  return {
    inside,
    rest: code
      .slice(code.indexOf(inside, 1) + inside.length)
      .trim()
      .slice(1),
  };
}
