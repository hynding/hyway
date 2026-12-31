import { getMasked } from "./getMasked.js";
import { getPlainCaptures } from "./getPlainCaptures.js";

/**
 * `getPlainCaptures` for a text that may hold parentheses: what is in them is hidden from the
 * pattern, so that a word it looks for is not found in there, and is captured as it stands.
 */
export const getCaptures = (pattern: RegExp, text: string): string[] | null => {
  const masked = getMasked(text);
  if (masked === text) return getPlainCaptures(pattern, text);
  // Only a match that is asked for its places has them.
  const places = new RegExp(pattern.source, `${pattern.flags}d`).exec(masked)?.indices;
  if (places === undefined) return null;
  return places
    .slice(1)
    .map((place: [number, number] | undefined) =>
      place === undefined ? "" : text.slice(...place),
    );
};
