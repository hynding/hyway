import { hasNonPrintable, isLineBreak, isWhiteSpace } from './characters.js'
import { END } from './constants.js'
import type { YamlCursor } from './YamlCursor.js'

type Chomping = 'clip' | 'strip' | 'keep'

interface BlockHeader {
  isFolded: boolean
  chomping: Chomping
  /** Indentation of the content when the header gives it, otherwise null to detect it. */
  textIndent: number | null
}

/** Reads a `|` literal or `>` folded block scalar and returns its text, or null when none starts here. */
export function readBlockScalar(cursor: YamlCursor, nodeIndent: number): string | null {
  const indicator = cursor.peek()
  if (indicator !== '|' && indicator !== '>') return null
  const header = readHeader(cursor, nodeIndent)
  return readContent(cursor, nodeIndent, header)
}

// Reads from the `|` or `>` indicator to the end of the header line.
function readHeader(cursor: YamlCursor, nodeIndent: number): BlockHeader {
  const header: BlockHeader = { isFolded: cursor.peek() === '>', chomping: 'clip', textIndent: null }
  let ch = cursor.advance()
  while (ch !== END) {
    if (ch === '+' || ch === '-') {
      if (header.chomping !== 'clip') cursor.fail('repeat of a chomping mode identifier')
      header.chomping = ch === '+' ? 'keep' : 'strip'
    } else if (ch >= '0' && ch <= '9') {
      if (ch === '0') cursor.fail('bad explicit indentation width of a block scalar; it cannot be less than one')
      if (header.textIndent !== null) cursor.fail('repeat of an indentation width identifier')
      header.textIndent = nodeIndent + Number(ch) - 1
    } else {
      break
    }
    ch = cursor.advance()
  }
  skipHeaderComment(cursor)
  return header
}

function skipHeaderComment(cursor: YamlCursor): void {
  let ch = cursor.peek()
  if (!isWhiteSpace(ch)) return
  while (isWhiteSpace(ch)) ch = cursor.advance()
  if (ch !== '#') return
  while (ch !== END && !isLineBreak(ch)) ch = cursor.advance()
}

function readContent(cursor: YamlCursor, nodeIndent: number, header: BlockHeader): string {
  let textIndent = header.textIndent ?? nodeIndent
  let hasIndent = header.textIndent !== null
  let result = ''
  let hasContent = false
  let emptyLines = 0
  let atMoreIndented = false
  let ch = cursor.peek()
  while (ch !== END) {
    cursor.readLineBreak()
    ch = readLineIndent(cursor, hasIndent ? textIndent : Infinity)
    if (!hasIndent && cursor.lineIndent > textIndent) textIndent = cursor.lineIndent
    if (ch === END) break
    if (isLineBreak(ch)) {
      emptyLines += 1
      continue
    }
    // A block scalar at the root may have no indentation; a document marker still ends it.
    if (cursor.lineIndent < textIndent || cursor.isAtLineStartSeparator()) {
      result += trailingLines(header.chomping, hasContent, emptyLines)
      return result
    }
    result += lineJoint({ isFolded: header.isFolded, ch, hasContent, emptyLines, atMoreIndented })
    if (header.isFolded) atMoreIndented = isWhiteSpace(ch)
    hasContent = true
    hasIndent = true
    emptyLines = 0
    result += readLine(cursor)
    ch = cursor.peek()
  }
  return result + trailingLines(header.chomping, hasContent, emptyLines)
}

// Consumes up to `limit` spaces of indentation and returns the character after them.
function readLineIndent(cursor: YamlCursor, limit: number): string {
  cursor.lineIndent = 0
  let ch = cursor.peek()
  while (cursor.lineIndent < limit && ch === ' ') {
    cursor.lineIndent += 1
    ch = cursor.advance()
  }
  return ch
}

interface Joint {
  isFolded: boolean
  ch: string
  hasContent: boolean
  emptyLines: number
  atMoreIndented: boolean
}

// What goes between the previous content line and this one: folded lines join with a space.
function lineJoint({ isFolded, ch, hasContent, emptyLines, atMoreIndented }: Joint): string {
  const breaks = hasContent ? 1 + emptyLines : emptyLines
  if (!isFolded || isWhiteSpace(ch)) return '\n'.repeat(breaks)
  if (atMoreIndented) return '\n'.repeat(emptyLines + 1)
  if (emptyLines === 0) return hasContent ? ' ' : ''
  return '\n'.repeat(emptyLines)
}

function trailingLines(chomping: Chomping, hasContent: boolean, emptyLines: number): string {
  if (chomping === 'keep') return '\n'.repeat(hasContent ? 1 + emptyLines : emptyLines)
  if (chomping === 'clip' && hasContent) return '\n'
  return ''
}

function readLine(cursor: YamlCursor): string {
  const start = cursor.position
  let ch = cursor.peek()
  while (ch !== END && !isLineBreak(ch)) ch = cursor.advance()
  const text = cursor.input.slice(start, cursor.position)
  if (hasNonPrintable(text)) cursor.failAt(start, 'the stream contains non-printable characters')
  return text
}
