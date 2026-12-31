/** What stands for each character of a group: nothing a reader looks for. */
const HIDDEN = "\u0001";
const GROUP_MARKS = /[()"]/g;

/**
 * `text` with everything in parentheses hidden, them included, so that what is looked for in it is
 * only found outside a group. Every other character keeps its place. A text in quotes is no group,
 * nor is a parenthesis with no other to it.
 */
export function getMasked(text: string): string {
  if (!text.includes("(")) return text;
  let masked = text;
  let isQuoted = false;
  const starts: number[] = [];
  for (const { 0: mark, index } of text.matchAll(GROUP_MARKS)) {
    if (mark === '"') isQuoted = !isQuoted;
    else if (isQuoted) continue;
    else if (mark === "(") starts.push(index);
    else {
      const start = starts.pop();
      if (start === undefined) continue;
      const hidden = HIDDEN.repeat(index + 1 - start);
      masked = `${masked.slice(0, start)}${hidden}${masked.slice(index + 1)}`;
    }
  }
  return masked;
}
