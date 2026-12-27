const OPENING = "([{<";
const CLOSING = ")]}>";
/** What comes before a `>` that is the end of an arrow, not of a bracket. */
const ARROW_STARTS = "=-";

const getDepthChange = (code: string, place: number): number => {
  const character = code.charAt(place);
  if (OPENING.includes(character)) return 1;
  if (!CLOSING.includes(character)) return 0;
  const isArrow = character === ">" && place > 0 && ARROW_STARTS.includes(code.charAt(place - 1));
  return isArrow ? 0 : -1;
};

/**
 * `code` split at each `separator` that stands outside every bracket, with the space around
 * the parts taken off: `a: (b, c) => d, e` splits at `,` into two.
 */
export function getTopLevelParts(code: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let place = 0; place < code.length; place++) {
    if (depth === 0 && place >= start && code.startsWith(separator, place)) {
      parts.push(code.slice(start, place));
      start = place + separator.length;
    }
    depth += getDepthChange(code, place);
  }
  return [...parts, code.slice(start)].map((part) => part.trim());
}
