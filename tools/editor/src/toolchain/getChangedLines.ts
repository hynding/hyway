/** The most pairs of lines that are compared one by one; beyond it every line between the ends counts. */
const MAX_PAIRS = 4_000_000;

const getCommonLength = (before: readonly string[], after: readonly string[]): number => {
  const end = Math.min(before.length, after.length);
  let length = 0;
  while (length < end && before[length] === after[length]) length += 1;
  return length;
};

/** For each place in both, how many lines the two have in common from there on, row by row. */
const getCommonCounts = (before: readonly string[], after: readonly string[]): Uint32Array => {
  const width = after.length + 1;
  const counts = new Uint32Array((before.length + 1) * width);
  for (let row = before.length - 1; row >= 0; row -= 1) {
    for (let column = after.length - 1; column >= 0; column -= 1) {
      const place = row * width + column;
      const below = counts[place + width] ?? 0;
      const beside = counts[place + 1] ?? 0;
      const inside = counts[place + width + 1] ?? 0;
      counts[place] = before[row] === after[column] ? inside + 1 : Math.max(below, beside);
    }
  }
  return counts;
};

/** The lines of `after` that are in no longest run of lines the two have in common. */
const getNewLines = (before: readonly string[], after: readonly string[]): number[] => {
  if (before.length * after.length > MAX_PAIRS) return after.map((_, index) => index);
  const counts = getCommonCounts(before, after);
  const width = after.length + 1;
  const lines: number[] = [];
  let row = 0;
  let column = 0;
  while (column < after.length) {
    const place = row * width + column;
    if (row < before.length && before[row] === after[column]) {
      row += 1;
      column += 1;
    } else if (row < before.length && (counts[place + width] ?? 0) >= (counts[place + 1] ?? 0)) {
      row += 1;
    } else {
      lines.push(column);
      column += 1;
    }
  }
  return lines;
};

/** The 0-based lines of `after` that `before` does not have there. */
export function getChangedLines(before: string, after: string): number[] {
  const old = before.split("\n");
  const written = after.split("\n");
  const start = getCommonLength(old, written);
  const end = getCommonLength(old.slice(start).reverse(), written.slice(start).reverse());
  return getNewLines(
    old.slice(start, old.length - end),
    written.slice(start, written.length - end),
  ).map((line) => start + line);
}
