const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const ATTRIBUTES = /#!?\[[^\]]*\]/g;
const SPACE = /\s+/g;
/** A comma that a formatter leaves before a closing bracket. */
const TRAILING_COMMA = /,\s*([)\]}>])/g;

/**
 * `source` with its comments, Rust attributes and layout taken out, so that a declaration
 * reads the same however it was laid out. Good for finding declarations only: what looks
 * like a comment inside a text goes too.
 */
export function getDeclaredCode(source: string): string {
  return source
    .replace(COMMENTS, " ")
    .replace(ATTRIBUTES, " ")
    .replace(TRAILING_COMMA, "$1")
    .replace(SPACE, " ");
}
