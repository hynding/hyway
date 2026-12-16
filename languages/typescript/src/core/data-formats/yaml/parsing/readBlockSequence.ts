import type { JsonArray } from '../../json/JsonArray.js'
import { isWhiteSpaceOrLineBreak } from './characters.js'
import { type Composer, IN_PLACE } from './Composer.js'
import { END } from './constants.js'
import type { Node } from './Node.js'

/** A block sequence (`- item` lines) at `nodeIndent`, or null when there is none here. */
export function readBlockSequence(composer: Composer, nodeIndent: number): Node | null {
  const { cursor } = composer
  if (cursor.firstTabInLine !== -1) return null
  const items: JsonArray = []
  let isDetected = false
  while (cursor.peek() !== END) {
    cursor.failOnTabIndent()
    if (cursor.peek() !== '-' || !isWhiteSpaceOrLineBreak(cursor.peek(1))) break
    isDetected = true
    cursor.advance()
    if (cursor.skipSpaceAndComments() && cursor.lineIndent <= nodeIndent) {
      items.push(null)
      continue
    }
    const line = cursor.line
    items.push(composer.compose(nodeIndent, 'block-in', IN_PLACE)?.value ?? null)
    cursor.skipSpaceAndComments()
    if ((cursor.line === line || cursor.lineIndent > nodeIndent) && cursor.peek() !== END) {
      cursor.fail('bad indentation of a sequence entry')
    }
    if (cursor.lineIndent < nodeIndent) break
  }
  return isDetected ? { kind: 'sequence', value: items } : null
}
