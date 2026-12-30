const INTRODUCED = /_([^_]+)_/g;

/** The names some lines introduce, of whatever kind: what they mean is not looked into. */
export const getIntroducedWords = (lines: readonly string[]): ReadonlySet<string> =>
  new Set(lines.flatMap((line) => [...line.matchAll(INTRODUCED)].map(([, name = ""]) => name)));
