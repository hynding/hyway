import { isJsonText, isLineBreak, isWhiteSpace } from './characters.js'
import { END } from './constants.js'
import { foldedLines } from './readPlainScalar.js'
import type { YamlCursor } from './YamlCursor.js'

/** Reads a `'single quoted'` scalar and returns its text, or null when none starts here. */
export function readSingleQuotedScalar(cursor: YamlCursor, nodeIndent: number): string | null {
  if (cursor.peek() !== "'") return null
  let result = ''
  let ch = cursor.advance()
  let captureStart = cursor.position
  let captureEnd = cursor.position
  while (ch !== END) {
    if (ch === "'") {
      result += captureJson(cursor, captureStart, cursor.position)
      ch = cursor.advance()
      if (ch !== "'") return result
      captureStart = cursor.position
      ch = cursor.advance()
      captureEnd = cursor.position
    } else if (isLineBreak(ch)) {
      result += captureJson(cursor, captureStart, captureEnd) + foldedLines(cursor.skipSpace(nodeIndent))
      captureStart = captureEnd = cursor.position
      ch = cursor.peek()
    } else if (cursor.isAtLineStartSeparator()) {
      cursor.fail('unexpected end of the document within a single quoted scalar')
    } else {
      const passed = ch
      ch = cursor.advance()
      if (!isWhiteSpace(passed)) captureEnd = cursor.position
    }
  }
  return cursor.fail('unexpected end of the stream within a single quoted scalar')
}

/** The text between `start` and `end`, which must hold only JSON-compatible characters. */
export function captureJson(cursor: YamlCursor, start: number, end: number): string {
  const text = cursor.input.slice(start, end)
  if (!isJsonText(text)) cursor.failAt(start, 'expected valid JSON character')
  return text
}
