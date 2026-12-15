// Character classes from the YAML 1.2 grammar, shared by the scalar readers.

// Control characters, U+FFFE and U+FFFF, and unpaired surrogates.
const NON_PRINTABLE = new RegExp(
  '[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F-\\x84\\x86-\\x9F\\uFFFE\\uFFFF]'
  + '|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|(?:[^\\uD800-\\uDBFF]|^)[\\uDC00-\\uDFFF]',
)
const TAB_CODE = 0x09
const FIRST_PRINTABLE_CODE = 0x20

export function isLineBreak(ch: string): boolean {
  return ch === '\n' || ch === '\r'
}

export function isWhiteSpace(ch: string): boolean {
  return ch === ' ' || ch === '\t'
}

export function isWhiteSpaceOrLineBreak(ch: string): boolean {
  return isWhiteSpace(ch) || isLineBreak(ch)
}

export function isFlowIndicator(ch: string): boolean {
  return ch === ',' || ch === '[' || ch === ']' || ch === '{' || ch === '}'
}

/** Whether `text` holds a character YAML does not allow outside quoted scalars. */
export function hasNonPrintable(text: string): boolean {
  return NON_PRINTABLE.test(text)
}

/** Whether every character of `text` is allowed in a quoted (JSON-compatible) scalar. */
export function isJsonText(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    if (code !== TAB_CODE && code < FIRST_PRINTABLE_CODE) return false
  }
  return true
}
