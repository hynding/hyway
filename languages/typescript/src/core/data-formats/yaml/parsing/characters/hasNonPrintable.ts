// Control characters, U+FFFE and U+FFFF, and unpaired surrogates. Built from a string because
// a regular expression literal with control characters trips no-control-regex.
const NON_PRINTABLE = new RegExp(
  "[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F-\\x84\\x86-\\x9F\\uFFFE\\uFFFF]" +
    "|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|(?:[^\\uD800-\\uDBFF]|^)[\\uDC00-\\uDFFF]",
);

/** Whether `text` holds a character YAML does not allow outside quoted scalars. */
export function hasNonPrintable(text: string): boolean {
  return NON_PRINTABLE.test(text);
}
