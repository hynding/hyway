/** Marks the end of the input, so reading past it never needs a bounds check. */
export const END = '\0'
/** A byte order mark, which may start the stream and is not part of the document. */
export const BYTE_ORDER_MARK = '\u{FEFF}'
/** A minimum indentation that is never checked. */
export const ANY_INDENT = -1
/** Prefix of the standard tags written as `!!name`. */
export const STANDARD_TAG_PREFIX = 'tag:yaml.org,2002:'
/** The non-specific tag `!`: the node keeps its text as a string. */
export const NON_SPECIFIC_TAG = Symbol('non-specific tag')
