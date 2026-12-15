// The YAML 1.2 grammar for unquoted scalars in block context (productions ns-plain-one-line and
// ns-plain-multi-line, flow-out), as js-yaml's presenter checks it.

const NB_CHAR = '(?:(?![\\n\\r\\uFEFF])[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}])'
const NS_CHAR = `(?:(?![ \\t])${NB_CHAR})`
const INDICATOR = "[-?:,\\[\\]{}#&*!|>'\"%@`]"
const PLAIN_FIRST = `(?:(?:(?!${INDICATOR})${NS_CHAR})|[?:-](?=${NS_CHAR}))`
const PLAIN_CHAR = `(?:(?:(?![:#])${NS_CHAR})|:(?=${NS_CHAR}))#*`
const PLAIN_IN_LINE = `(?:[ \\t]*${PLAIN_CHAR})*`
const PLAIN_ONE_LINE = `${PLAIN_FIRST}#*${PLAIN_IN_LINE}`
const PLAIN_NEXT_LINE = `\\n+${PLAIN_CHAR}${PLAIN_IN_LINE}`
const PLAIN_VALUE = new RegExp(`^(?:${PLAIN_ONE_LINE}(?:${PLAIN_NEXT_LINE})*)$`, 'u')
const PLAIN_KEY = new RegExp(`^(?:${PLAIN_ONE_LINE})$`, 'u')
const DOCUMENT_MARKER = /^(?:---|\.\.\.)(?=$|[ \t\n\r])/

/** Whether `text` may be written unquoted as a mapping key (one line only). */
export function canBePlainKey(text: string): boolean {
  return PLAIN_KEY.test(text)
}

/** Whether `text` may be written unquoted as a value. */
export function canBePlainValue(text: string): boolean {
  return PLAIN_VALUE.test(text)
}

/** Whether `text` is a document marker (`---` or `...`) at its start. */
export function startsWithDocumentMarker(text: string): boolean {
  return DOCUMENT_MARKER.test(text)
}
