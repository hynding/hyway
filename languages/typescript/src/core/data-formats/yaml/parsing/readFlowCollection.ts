import type { JsonArray } from '../../json/JsonArray.js'
import type { JsonObject } from '../../json/JsonObject.js'
import { isWhiteSpaceOrLineBreak } from './characters.js'
import { type Composer, IN_PLACE } from './Composer.js'
import { END } from './constants.js'
import type { Node } from './Node.js'
import { type MappingEntry, setMappingEntry } from './setMappingEntry.js'

/** A flow collection's entries so far, told apart by `kind`. */
type FlowContent = { kind: 'mapping', value: JsonObject } | { kind: 'sequence', value: JsonArray }

/** One entry of a flow collection; `isPair` when it is `key: value` or `? key`. */
type FlowEntry = MappingEntry & { isPair: boolean }

const TERMINATORS = { mapping: '}', sequence: ']' } as const satisfies Record<FlowContent['kind'], string>

/** A flow sequence (`[a, b]`) or flow mapping (`{a: 1}`), or null when there is none here. */
export function readFlowCollection(composer: Composer, nodeIndent: number): Node | null {
  const { cursor } = composer
  const opener = cursor.peek()
  if (opener !== '[' && opener !== '{') return null
  const content: FlowContent = opener === '{' ? { kind: 'mapping', value: {} } : { kind: 'sequence', value: [] }
  let readNext = true
  cursor.advance()
  while (cursor.peek() !== END) {
    cursor.skipSpaceAndComments(nodeIndent)
    const ch = cursor.peek()
    if (ch === TERMINATORS[content.kind]) {
      cursor.advance()
      return content
    }
    if (!readNext) cursor.fail('missed comma between flow collection entries')
    if (ch === ',') cursor.fail("expected the node content, but found ','")
    addFlowEntry(composer, content, readFlowEntry(composer, nodeIndent, content.kind))
    cursor.skipSpaceAndComments(nodeIndent)
    readNext = cursor.peek() === ','
    if (readNext) cursor.advance()
  }
  return cursor.fail('unexpected end of the stream within a flow collection')
}

// A pair in a flow sequence becomes a mapping with one entry.
function addFlowEntry({ cursor }: Composer, content: FlowContent, entry: FlowEntry): void {
  if (content.kind === 'mapping') {
    setMappingEntry(cursor, content.value, entry)
  } else if (entry.isPair) {
    const pair: JsonObject = {}
    setMappingEntry(cursor, pair, entry)
    content.value.push(pair)
  } else {
    content.value.push(entry.key)
  }
}

// In a flow mapping the `:` may follow its key on a later line; in a flow sequence it may not.
function readFlowEntry(composer: Composer, nodeIndent: number, collection: FlowContent['kind']): FlowEntry {
  const { cursor } = composer
  let isExplicitPair = false
  if (cursor.peek() === '?' && isWhiteSpaceOrLineBreak(cursor.peek(1))) {
    isExplicitPair = true
    cursor.advance()
    cursor.skipSpaceAndComments(nodeIndent)
  }
  const line = cursor.line
  const keyPosition = cursor.position
  const key = composer.compose(nodeIndent, 'flow-in', IN_PLACE)?.value ?? null
  cursor.skipSpaceAndComments(nodeIndent)
  if ((!isExplicitPair && collection === 'sequence' && cursor.line !== line) || cursor.peek() !== ':') {
    return { key, value: null, keyPosition, isPair: isExplicitPair }
  }
  cursor.advance()
  cursor.skipSpaceAndComments(nodeIndent)
  const value = composer.compose(nodeIndent, 'flow-in', IN_PLACE)?.value ?? null
  return { key, value, keyPosition, isPair: true }
}
