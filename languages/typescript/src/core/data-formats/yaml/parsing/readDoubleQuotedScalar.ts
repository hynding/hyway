import { isLineBreak, isWhiteSpace } from './characters.js'
import { END } from './constants.js'
import { foldedLines } from './readPlainScalar.js'
import { captureJson } from './readSingleQuotedScalar.js'
import type { YamlCursor } from './YamlCursor.js'

const SIMPLE_ESCAPES: Readonly<Record<string, string>> = {
  '0': '\x00', a: '\x07', b: '\x08', t: '\x09', '\t': '\x09', n: '\x0A', v: '\x0B', f: '\x0C', r: '\x0D',
  e: '\x1B', ' ': ' ', '"': '"', '/': '/', '\\': '\\', N: '\x85', _: '\xA0', L: '\u{2028}', P: '\u{2029}',
}
const HEX_ESCAPE_LENGTHS: Readonly<Record<string, number>> = { x: 2, u: 4, U: 8 }
const HEX_DIGIT = /^[0-9a-fA-F]$/
const HEX_RADIX = 16
const MAX_CODE_POINT = 0x10FFFF

/** Reads a `"double quoted"` scalar, decoding its escapes, and returns its text, or null when none starts here. */
export function readDoubleQuotedScalar(cursor: YamlCursor, nodeIndent: number): string | null {
  if (cursor.peek() !== '"') return null
  let result = ''
  let ch = cursor.advance()
  let captureStart = cursor.position
  let captureEnd = cursor.position
  while (ch !== END) {
    if (ch === '"') {
      result += captureJson(cursor, captureStart, cursor.position)
      cursor.advance()
      return result
    }
    if (ch === '\\') {
      result += captureJson(cursor, captureStart, cursor.position) + readEscape(cursor, nodeIndent)
      captureStart = captureEnd = cursor.position
    } else if (isLineBreak(ch)) {
      result += captureJson(cursor, captureStart, captureEnd) + foldedLines(cursor.skipSpace(nodeIndent))
      captureStart = captureEnd = cursor.position
    } else if (cursor.isAtLineStartSeparator()) {
      cursor.fail('unexpected end of the document within a double quoted scalar')
    } else {
      cursor.advance()
      if (!isWhiteSpace(ch)) captureEnd = cursor.position
    }
    ch = cursor.peek()
  }
  return cursor.fail('unexpected end of the stream within a double quoted scalar')
}

// The cursor is on the backslash; leaves it after the escape.
function readEscape(cursor: YamlCursor, nodeIndent: number): string {
  const ch = cursor.advance()
  if (isLineBreak(ch)) {
    cursor.skipSpace(nodeIndent)
    return ''
  }
  const simple = SIMPLE_ESCAPES[ch]
  if (simple !== undefined) {
    cursor.advance()
    return simple
  }
  const hexLength = HEX_ESCAPE_LENGTHS[ch]
  if (hexLength === undefined) return cursor.fail('unknown escape sequence')
  return readHexEscape(cursor, hexLength)
}

function readHexEscape(cursor: YamlCursor, hexLength: number): string {
  let digits = ''
  for (let index = 0; index < hexLength; index += 1) {
    const ch = cursor.advance()
    if (!HEX_DIGIT.test(ch)) cursor.fail('expected hexadecimal character')
    digits += ch
  }
  const codePoint = parseInt(digits, HEX_RADIX)
  if (codePoint > MAX_CODE_POINT) cursor.fail('escaped character is out of the Unicode range')
  cursor.advance()
  return String.fromCodePoint(codePoint)
}
