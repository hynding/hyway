/** What `pattern`'s groups captured in `text`, an unmatched group as "", or null when it does not match. */
export const getPlainCaptures = (pattern: RegExp, text: string): string[] | null => {
  const match = pattern.exec(text);
  if (match === null) return null;
  return match.slice(1).map((capture: string | undefined) => capture ?? "");
};
