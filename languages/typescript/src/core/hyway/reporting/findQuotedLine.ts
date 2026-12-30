const QUOTES = /"/g;
const INDENTED = /^ {4}/;
const LETTER = /[a-z0-9]/i;
const FEWEST_WORDS = 2;

/** Every text between two quotes of `message`, the longest first: a quoted sentence may hold quotes. */
const getQuoted = (message: string): string[] => {
  const places = [...message.matchAll(QUOTES)].map(({ index }) => index);
  return places
    .flatMap((start, index) => places.slice(index + 1).map((end) => message.slice(start + 1, end)))
    .filter((quoted) => quoted.trim() !== "")
    .sort((a, b) => b.length - a.length);
};

/** How the quoted text begins, ever shorter, down to two words: a message may fill in names a line only calls. */
const getBeginnings = (quoted: string): string[] => {
  const words = quoted.split(" ");
  return words
    .slice(FEWEST_WORDS)
    .map((_, index) => words.slice(0, words.length - 1 - index).join(" "));
};

/** Whether the line says `wanted` as words of its own, and not as a part of longer ones. */
const isSaying = (line: string, wanted: string): boolean => {
  const start = line.indexOf(wanted);
  if (start < 0) return false;
  const beside = `${line[start - 1] ?? ""}${line[start + wanted.length] ?? ""}`;
  return !LETTER.test(beside) || isSaying(line.slice(start + 1), wanted);
};

/**
 * The index of the line that `message` is about: the first that holds the longest of the texts
 * it quotes, or failing that the longest beginning of one, a line of a block before a heading or
 * prose. Null when no line holds any.
 */
export function findQuotedLine(message: string, lines: readonly string[]): number | null {
  const quoted = getQuoted(message);
  for (const wanted of [...quoted, ...quoted.flatMap(getBeginnings)]) {
    const said = lines.findIndex((line) => INDENTED.test(line) && isSaying(line, wanted));
    const found = said < 0 ? lines.findIndex((line) => isSaying(line, wanted)) : said;
    if (found >= 0) return found;
  }
  return null;
}
