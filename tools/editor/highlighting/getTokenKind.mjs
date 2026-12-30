/**
 * What a token of code coloured with the site's theme is (`keyword`, `string-expression`), or null
 * for plain text and punctuation.
 *
 * @param {{ color?: string }} token
 * @returns {string | null}
 */
export function getTokenKind({ color }) {
  const kind = color?.match(/^var\(--shiki-token-([a-z-]+)\)$/)?.[1] ?? null;
  return kind === "punctuation" ? null : kind;
}
