const WHITE_SPACE = /\s+/g;
const TRAILING_COMMA = /,([)\]}])/g;
/** Where a formatter may wrap one value: a returned value, and the body of a Rust closure. */
const WRAPPED = /\breturn(?=\()|\|[\w,&]*\|(?=\{)/g;
const CLOSERS: Readonly<Record<string, string>> = { "(": ")", "{": "}" };

/** Where the bracket opened at `start` closes; the end of the text when it never does. */
const getCloserIndex = (text: string, start: number): number => {
  const opener = text.charAt(start);
  const closer = CLOSERS[opener];
  let depth = 0;
  for (let index = start; index < text.length; index++) {
    if (text.charAt(index) === opener) depth += 1;
    if (text.charAt(index) === closer) depth -= 1;
    if (depth === 0) return index;
  }
  return text.length;
};

/** The text without the bracket at `start` and its closer, when they hold all of one value. */
const getUnwrapped = (text: string, start: number): string => {
  const end = getCloserIndex(text, start);
  const held = text.slice(start + 1, end);
  const isWhole = text.charAt(start) === "{" ? !held.includes(";") : text.charAt(end + 1) === ";";
  return isWhole ? `${text.slice(0, start)}${held}${text.slice(end + 1)}` : text;
};

/**
 * Code with its layout taken out: no white space, and none of what a formatter adds when it
 * breaks a line (a comma before a closing bracket, parentheses around a returned value, braces
 * around the one value of a Rust closure).
 */
export function getUnlaidText(code: string): string {
  const text = code.replaceAll(WHITE_SPACE, "").replaceAll(TRAILING_COMMA, "$1");
  const starts = [...text.matchAll(WRAPPED)].map((match) => match.index + match[0].length);
  return starts.reduceRight(getUnwrapped, text);
}
