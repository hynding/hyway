import { hasNonPrintable, isFlowIndicator, isLineBreak, isWhiteSpace, isWhiteSpaceOrLineBreak } from './characters.js'
import { END } from './constants.js'
import type { YamlCursor } from './YamlCursor.js'

/** Inside a flow collection, `,[]{}` end a plain scalar; in a block they are text. */
export type PlainContext = 'flow' | 'block'

const PLAIN_FORBIDDEN_FIRST = new Set(['#', '&', '*', '!', '|', '>', "'", '"', '%', '@', '`'])

/**
 * Reads an unquoted scalar, folding its lines, and returns its text, or null when none starts here.
 * Continuation lines must be indented more than `nodeIndent`.
 */
export function readPlainScalar(cursor: YamlCursor, nodeIndent: number, context: PlainContext): string | null {
  if (!canStartPlain(cursor, context)) return null
  let result = ''
  let captureStart = cursor.position
  let captureEnd = cursor.position
  let pendingLine = -1
  let ch = cursor.peek()
  while (ch !== END) {
    if (endsPlain(cursor, context)) break
    if (isLineBreak(ch)) {
      const saved = { line: cursor.line, lineStart: cursor.lineStart, lineIndent: cursor.lineIndent }
      cursor.skipSpace()
      if (cursor.lineIndent >= nodeIndent) {
        if (pendingLine === -1) pendingLine = saved.line
        ch = cursor.peek()
        continue
      }
      cursor.position = captureEnd
      cursor.line = saved.line
      cursor.lineStart = saved.lineStart
      cursor.lineIndent = saved.lineIndent
      break
    }
    if (pendingLine !== -1) {
      result += capture(cursor, captureStart, captureEnd) + foldedLines(cursor.line - pendingLine)
      captureStart = captureEnd = cursor.position
      pendingLine = -1
    }
    if (!isWhiteSpace(ch)) captureEnd = cursor.position + 1
    ch = cursor.advance()
  }
  result += capture(cursor, captureStart, captureEnd)
  return result === '' ? null : result
}

/** The text that `count` line breaks between two lines of a scalar fold into. */
export function foldedLines(count: number): string {
  if (count === 1) return ' '
  return '\n'.repeat(Math.max(count - 1, 0))
}

function canStartPlain(cursor: YamlCursor, context: PlainContext): boolean {
  const ch = cursor.peek()
  if (isWhiteSpaceOrLineBreak(ch) || isFlowIndicator(ch) || PLAIN_FORBIDDEN_FIRST.has(ch)) return false
  if (ch !== '?' && ch !== '-') return true
  const following = cursor.peek(1)
  return !(isWhiteSpaceOrLineBreak(following) || (context === 'flow' && isFlowIndicator(following)))
}

function endsPlain(cursor: YamlCursor, context: PlainContext): boolean {
  const ch = cursor.peek()
  if (ch === ':') {
    const following = cursor.peek(1)
    return isWhiteSpaceOrLineBreak(following) || (context === 'flow' && isFlowIndicator(following))
  }
  if (ch === '#') return isWhiteSpaceOrLineBreak(cursor.peek(-1))
  return cursor.isAtLineStartSeparator() || (context === 'flow' && isFlowIndicator(ch))
}

function capture(cursor: YamlCursor, start: number, end: number): string {
  const text = cursor.input.slice(start, end)
  if (hasNonPrintable(text)) cursor.failAt(start, 'the stream contains non-printable characters')
  return text
}
