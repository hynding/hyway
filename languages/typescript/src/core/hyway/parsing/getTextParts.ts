/** What stands in braces in a text is an expression, whose value takes its place. */
const HELD = /\{([^}]+)\}/;

/**
 * The words of a text and what `read` makes of what stands in braces between them, in order
 * (`at most {max gems}`). None for an empty text.
 */
export function getTextParts<Held>(text: string, read: (held: string) => Held): (string | Held)[] {
  // Splitting by a pattern with a group leaves the words and what it captured by turns.
  return text
    .split(HELD)
    .map((part, place) => (place % 2 === 0 ? part : read(part)))
    .filter((part) => part !== "");
}
