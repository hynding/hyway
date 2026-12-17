// The YAML 1.2 grammar for unquoted scalars in block context (productions ns-plain-one-line and
// ns-plain-multi-line, flow-out), as js-yaml's presenter checks it.

const NB_CHAR =
  "(?:(?![\\n\\r\\uFEFF])[\\t\\n\\r\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}])";
const NS_CHAR = `(?:(?![ \\t])${NB_CHAR})`;
const INDICATOR = "[-?:,\\[\\]{}#&*!|>'\"%@`]";
const PLAIN_FIRST = `(?:(?:(?!${INDICATOR})${NS_CHAR})|[?:-](?=${NS_CHAR}))`;
const PLAIN_CHAR = `(?:(?:(?![:#])${NS_CHAR})|:(?=${NS_CHAR}))#*`;
const PLAIN_IN_LINE = `(?:[ \\t]*${PLAIN_CHAR})*`;

/** Regular expression sources for one line of a plain scalar, and for each line after the first. */
export const PLAIN_GRAMMAR = {
  oneLine: `${PLAIN_FIRST}#*${PLAIN_IN_LINE}`,
  nextLine: `\\n+${PLAIN_CHAR}${PLAIN_IN_LINE}`,
} as const;
