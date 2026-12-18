/** The text that `count` line breaks between two lines of a scalar fold into. */
export function foldedLines(count: number): string {
  if (count === 1) return " ";
  return "\n".repeat(Math.max(count - 1, 0));
}
