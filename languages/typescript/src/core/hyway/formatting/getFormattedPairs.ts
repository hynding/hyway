const QUOTED = /("[^"]*")/;
/** Where the pairs of a sentence start, and each `name:` from there on. */
const PAIRS = /\bwith .*$/;
const EARLIER_PAIR = /(\bwith |, )((?:(?!with )[a-z0-9 ])+): /g;

/** A sentence with `->` in its pairs, for the `:` that is accepted there. A text in quotes is kept. */
export function getFormattedPairs(text: string): string {
  let hasPairs = false;
  return text
    .split(QUOTED)
    .map((part) => {
      if (QUOTED.test(part)) return part;
      const wasOpen = hasPairs;
      hasPairs ||= PAIRS.test(part);
      const format = (pairs: string): string => pairs.replace(EARLIER_PAIR, "$1$2 -> ");
      return wasOpen ? format(part) : part.replace(PAIRS, format);
    })
    .join("");
}
