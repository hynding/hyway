// The reading algorithm follows js-yaml's loader (MIT, https://github.com/nodeca/js-yaml),
// restricted to the core schema: every node becomes a JSON-compatible value.
import { MAX_YAML_DEPTH } from '../constants.js'
import { isWhiteSpace, isWhiteSpaceOrLineBreak } from './characters.js'
import { END, NON_SPECIFIC_TAG } from './constants.js'
import { getResolvedScalar } from './getResolvedScalar.js'
import { getTaggedValue } from './getTaggedValue.js'
import { readBlockScalar } from './readBlockScalar.js'
import { readDirectives } from './readDirectives.js'
import { readDoubleQuotedScalar } from './readDoubleQuotedScalar.js'
import { readNodeName } from './readNodeName.js'
import { readPlainScalar } from './readPlainScalar.js'
import { readSingleQuotedScalar } from './readSingleQuotedScalar.js'
import { readTag } from './readTag.js'
import type { Node } from './Node.js'
import { Anchors } from './Anchors.js'
import { type Mapping, type MappingEntry, setMappingEntry } from './setMappingEntry.js'
import { YamlCursor } from './YamlCursor.js'

/** Where a node sits: inside or outside a flow collection, as a block sequence entry or elsewhere in a block. */
type Context = 'flow-in' | 'flow-out' | 'block-in' | 'block-out'

/** A node's tag and anchor, read before its content. */
interface Properties {
  tag: string | typeof NON_SPECIFIC_TAG | null
  tagPosition: number
  anchor: string | null
}

interface CursorState {
  position: number
  line: number
  lineStart: number
  lineIndent: number
  firstTabInLine: number
}

/** What reading a node's properties found out about where its content starts. */
interface PropertyScan {
  properties: Properties
  propertyStart: CursorState | null
  /** The sign of the content's indentation against its parent's: 1 deeper, 0 same, -1 less. */
  indentStatus: number
  atNewLine: boolean
  allowBlockCollections: boolean
}

/** A block mapping being read: its entries so far and the key waiting for a value. */
interface BlockMapping {
  mapping: Mapping
  key: unknown
  keyPosition: number
  /** Whether the pending key came after `?`, so its value may follow on a `:` line. */
  atExplicitKey: boolean
  isDetected: boolean
  allowCompact: boolean
}

/** How reading an implicit `key:` went: read, no node here (the mapping ends), or a node that is not a key. */
type ImplicitKey = { kind: 'read' } | { kind: 'missing' } | { kind: 'not-a-key', node: Node }

interface ComposeOptions {
  allowToSeek: boolean
  allowCompact: boolean
}

/** Options for a node that may not seek past line breaks and may start a compact collection. */
const IN_PLACE: ComposeOptions = { allowToSeek: false, allowCompact: true }
const EMPTY_NODE: Node = { kind: 'empty', value: null, source: '' }

/** Reads every document of a YAML stream into JSON-compatible values. */
export class YamlParser {
  private readonly cursor: YamlCursor
  private anchors = new Anchors()
  private handles = new Map<string, string>()
  private depth = 0

  constructor(source: string) {
    this.cursor = new YamlCursor(source)
  }

  /** The value of the stream's only document; fails when it has none or more than one. */
  readSingleDocument(): unknown {
    const documents = this.readDocuments()
    if (documents.length === 0) return this.cursor.failAt(0, 'expected a document, but the input is empty')
    if (documents.length > 1) {
      return this.cursor.failAt(documents[1].position, 'expected a single document in the stream, but found more')
    }
    return documents[0].value
  }

  private readDocuments(): { value: unknown, position: number }[] {
    const documents: { value: unknown, position: number }[] = []
    this.skipFirstIndent()
    while (this.cursor.position < this.cursor.length - 1) {
      const document = this.readDocument()
      if (document !== null) documents.push(document)
    }
    return documents
  }

  private skipFirstIndent(): void {
    while (this.cursor.peek() === ' ') {
      this.cursor.lineIndent += 1
      this.cursor.position += 1
    }
  }

  private readDocument(): { value: unknown, position: number } | null {
    const cursor = this.cursor
    this.anchors = new Anchors()
    const directives = readDirectives(cursor)
    this.handles = directives.handles
    cursor.skipSpaceAndComments()
    const position = cursor.position
    const hasStartMarker = cursor.lineIndent === 0 && cursor.peek() === '-' && cursor.isAtDocumentSeparator()
    if (hasStartMarker) {
      cursor.position += 3
      cursor.skipSpaceAndComments()
    } else if (directives.count > 0) {
      cursor.fail('directives end mark is expected')
    }
    const node = this.compose(cursor.lineIndent - 1, 'block-out', IN_PLACE)
    cursor.skipSpaceAndComments()
    const document = hasStartMarker || node !== null ? { value: node?.value ?? null, position } : null
    if (cursor.isAtLineStartSeparator()) {
      this.skipDocumentEnd()
      return document
    }
    if (cursor.position < cursor.length - 1) cursor.fail('end of the stream or a document separator is expected')
    return document
  }

  private skipDocumentEnd(): void {
    if (this.cursor.peek() !== '.') return
    this.cursor.position += 3
    this.cursor.skipSpaceAndComments()
  }

  private compose(parentIndent: number, context: Context, options: ComposeOptions): Node | null {
    const cursor = this.cursor
    if (this.depth >= MAX_YAML_DEPTH) cursor.fail(`nesting exceeded maxDepth (${MAX_YAML_DEPTH})`)
    this.depth += 1
    const allowBlockStyles = context === 'block-out' || context === 'block-in'
    const scan = this.readProperties(parentIndent, allowBlockStyles, options)
    const { properties, propertyStart, indentStatus } = scan
    const allowBlockCollections = scan.allowBlockCollections && (scan.atNewLine || options.allowCompact)
    let content: Node | null = null
    if (indentStatus === 1 || context === 'block-out') {
      const flowIndent = context === 'flow-in' || context === 'flow-out' ? parentIndent : parentIndent + 1
      const blockIndent = cursor.position - cursor.lineStart
      if (indentStatus === 1) {
        content = this.readContent({ properties, propertyStart, flowIndent, blockIndent, context, allowBlockStyles, allowBlockCollections })
      } else if (indentStatus === 0 && allowBlockCollections) {
        content = this.readBlockSequence(blockIndent)
      }
    }
    const node = this.applyProperties(properties, content)
    this.depth -= 1
    return node
  }

  // Reads any tag and anchor before the content, noting whether a line break followed them.
  private readProperties(parentIndent: number, allowBlockStyles: boolean, options: ComposeOptions): PropertyScan {
    const cursor = this.cursor
    const properties: Properties = { tag: null, tagPosition: cursor.position, anchor: null }
    const scan: PropertyScan = { properties, propertyStart: null, indentStatus: 1, atNewLine: false, allowBlockCollections: allowBlockStyles }
    if (options.allowToSeek && cursor.skipSpaceAndComments()) {
      scan.atNewLine = true
      scan.indentStatus = Math.sign(cursor.lineIndent - parentIndent)
    }
    if (scan.indentStatus !== 1) return scan
    // Keeps reading properties even after a line break changes the indentation, as js-yaml does.
    while (true) {
      const ch = cursor.peek()
      const before = this.saveCursor()
      if (scan.atNewLine && ((ch === '!' && properties.tag !== null) || (ch === '&' && properties.anchor !== null))) break
      if (!this.readProperty(properties)) break
      scan.propertyStart ??= before
      if (cursor.skipSpaceAndComments()) {
        scan.atNewLine = true
        scan.allowBlockCollections = allowBlockStyles
        scan.indentStatus = Math.sign(cursor.lineIndent - parentIndent)
      } else {
        scan.allowBlockCollections = false
      }
    }
    return scan
  }

  private readContent(request: {
    properties: Properties
    propertyStart: CursorState | null
    flowIndent: number
    blockIndent: number
    context: Context
    allowBlockStyles: boolean
    allowBlockCollections: boolean
  }): Node | null {
    const { properties, propertyStart, flowIndent, blockIndent, context, allowBlockStyles, allowBlockCollections } = request
    const cursor = this.cursor
    const collection = (allowBlockCollections && (this.readBlockSequence(blockIndent) ?? this.readBlockMapping(blockIndent, flowIndent)))
      || this.readFlowCollection(flowIndent)
    if (collection) return collection
    const ch = cursor.peek()
    if (propertyStart !== null && allowBlockStyles && !allowBlockCollections && ch !== '|' && ch !== '>') {
      const mapping = this.readBlockMappingFromProperty(propertyStart, flowIndent, properties)
      if (mapping !== null) return mapping
    }
    const quoted = (allowBlockStyles ? readBlockScalar(cursor, flowIndent) : null)
      ?? readSingleQuotedScalar(cursor, flowIndent)
      ?? readDoubleQuotedScalar(cursor, flowIndent)
    if (quoted !== null) return { kind: 'scalar', value: quoted, source: quoted }
    if (cursor.peek() === '*') return this.readAlias(properties)
    const plain = readPlainScalar(cursor, flowIndent, context === 'flow-in')
    if (plain === null) return null
    const value = properties.tag === null ? getResolvedScalar(plain) : plain
    return { kind: 'scalar', value, source: plain }
  }

  private readProperty(properties: Properties): boolean {
    const cursor = this.cursor
    const ch = cursor.peek()
    if (ch === '!') {
      if (properties.tag !== null) cursor.fail('duplication of a tag property')
      properties.tagPosition = cursor.position
      properties.tag = readTag(cursor, this.handles)
      return true
    }
    if (ch !== '&') return false
    if (properties.anchor !== null) cursor.fail('duplication of an anchor property')
    properties.anchor = readNodeName(cursor, 'anchor')
    return true
  }

  private readAlias(properties: Properties): Node {
    const cursor = this.cursor
    const position = cursor.position + 1
    const name = readNodeName(cursor, 'alias')
    const expanded = this.anchors.expand(name)
    if ('error' in expanded) return cursor.failAt(position, expanded.error)
    cursor.skipSpaceAndComments()
    if (properties.tag !== null || properties.anchor !== null) cursor.fail('alias node should not have any properties')
    return { kind: 'alias', value: expanded.value, source: '' }
  }

  // Gives the node its tag's value and records its anchor.
  private applyProperties(properties: Properties, content: Node | null): Node | null {
    if (properties.tag === null && properties.anchor === null) return content
    const node = this.getTaggedNode(properties, content ?? EMPTY_NODE)
    if (properties.anchor !== null) this.anchors.set(properties.anchor, node.value)
    return node
  }

  private getTaggedNode(properties: Properties, node: Node): Node {
    const { tag } = properties
    if (tag === null) return node
    if (tag === NON_SPECIFIC_TAG) return node.kind === 'scalar' || node.kind === 'empty' ? { ...node, value: node.source } : node
    const tagged = getTaggedValue(tag, node)
    if ('error' in tagged) return this.cursor.failAt(properties.tagPosition, tagged.error)
    return { ...node, value: tagged.value }
  }

  private readBlockSequence(nodeIndent: number): Node | null {
    const cursor = this.cursor
    if (cursor.firstTabInLine !== -1) return null
    const items: unknown[] = []
    let isDetected = false
    let ch = cursor.peek()
    while (ch !== END) {
      this.failOnTabIndent()
      if (ch !== '-' || !isWhiteSpaceOrLineBreak(cursor.peek(1))) break
      isDetected = true
      cursor.advance()
      if (cursor.skipSpaceAndComments() && cursor.lineIndent <= nodeIndent) {
        items.push(null)
        ch = cursor.peek()
        continue
      }
      const line = cursor.line
      items.push(this.compose(nodeIndent, 'block-in', IN_PLACE)?.value ?? null)
      cursor.skipSpaceAndComments()
      ch = cursor.peek()
      if ((cursor.line === line || cursor.lineIndent > nodeIndent) && ch !== END) cursor.fail('bad indentation of a sequence entry')
      if (cursor.lineIndent < nodeIndent) break
    }
    return isDetected ? { kind: 'sequence', value: items, source: '' } : null
  }

  private failOnTabIndent(): void {
    if (this.cursor.firstTabInLine === -1) return
    this.cursor.failAt(this.cursor.firstTabInLine, 'tab characters must not be used in indentation')
  }

  private readBlockMapping(nodeIndent: number, flowIndent: number): Node | null {
    const cursor = this.cursor
    if (cursor.firstTabInLine !== -1) return null
    const state: BlockMapping = { mapping: {}, key: null, keyPosition: cursor.position, atExplicitKey: false, isDetected: false, allowCompact: false }
    while (cursor.peek() !== END) {
      if (!state.atExplicitKey) this.failOnTabIndent()
      const line = cursor.line
      if (this.isAtMappingIndicator()) {
        this.readMappingIndicator(state)
      } else {
        const implicitKey = this.readImplicitKey(state, flowIndent, line)
        if (implicitKey.kind === 'missing') break
        if (implicitKey.kind === 'not-a-key') return implicitKey.node
      }
      this.readMappingValue(state, nodeIndent, line)
      if (cursor.lineIndent < nodeIndent) break
    }
    if (state.atExplicitKey) this.flushKey(state, null)
    return state.isDetected ? { kind: 'mapping', value: state.mapping, source: '' } : null
  }

  private isAtMappingIndicator(): boolean {
    const ch = this.cursor.peek()
    return (ch === '?' || ch === ':') && isWhiteSpaceOrLineBreak(this.cursor.peek(1))
  }

  // `? ` starts an explicit key; `: ` starts the value of the explicit key, or of a null key.
  private readMappingIndicator(state: BlockMapping): void {
    const isExplicitKey = this.cursor.peek() === '?'
    if (isExplicitKey && state.atExplicitKey) this.flushKey(state, null)
    if (isExplicitKey || !state.atExplicitKey) {
      // A `:` with no key before it maps a null key, as in js-yaml 5.
      state.key = null
      state.keyPosition = this.cursor.position
    }
    state.atExplicitKey = isExplicitKey
    state.isDetected = true
    state.allowCompact = true
    this.cursor.position += 1
  }

  private readImplicitKey(state: BlockMapping, flowIndent: number, line: number): ImplicitKey {
    const cursor = this.cursor
    // A pending explicit key is reported at the implicit key's position, as in js-yaml.
    state.keyPosition = cursor.position
    const keyNode = this.compose(flowIndent, 'flow-out', IN_PLACE)
    if (keyNode === null) return { kind: 'missing' }
    if (cursor.line !== line) {
      if (state.isDetected) cursor.fail('can not read a block mapping entry; a multiline key may not be an implicit key')
      return { kind: 'not-a-key', node: keyNode }
    }
    while (isWhiteSpace(cursor.peek())) cursor.advance()
    if (cursor.peek() !== ':') {
      if (state.isDetected) cursor.fail('can not read an implicit mapping pair; a colon is missed')
      return { kind: 'not-a-key', node: keyNode }
    }
    if (!isWhiteSpaceOrLineBreak(cursor.advance())) {
      cursor.fail('a whitespace character is expected after the key-value separator within a block mapping')
    }
    if (state.atExplicitKey) this.flushKey(state, null)
    state.key = keyNode.value
    state.isDetected = true
    state.atExplicitKey = false
    state.allowCompact = false
    return { kind: 'read' }
  }

  // Reads the value on the key's line or indented below it: the value of the pending key, or
  // the explicit key itself after `?`.
  private readMappingValue(state: BlockMapping, nodeIndent: number, line: number): void {
    const cursor = this.cursor
    if (cursor.line === line || cursor.lineIndent > nodeIndent) {
      const valueNode = this.compose(nodeIndent, 'block-out', { allowToSeek: true, allowCompact: state.allowCompact })
      if (!state.atExplicitKey) this.flushKey(state, valueNode?.value ?? null)
      else if (valueNode !== null) state.key = valueNode.value
      cursor.skipSpaceAndComments()
    }
    if ((cursor.line === line || cursor.lineIndent > nodeIndent) && cursor.peek() !== END) {
      cursor.fail('bad indentation of a mapping entry')
    }
  }

  // Adds the pending key with `value` and clears it.
  private flushKey(state: BlockMapping, value: unknown): void {
    setMappingEntry(this.cursor, state.mapping, { key: state.key, value, keyPosition: state.keyPosition })
    state.key = null
  }

  // `&anchor key: value` puts the properties on the key, so read again from them as a mapping.
  private readBlockMappingFromProperty(propertyStart: CursorState, flowIndent: number, properties: Properties): Node | null {
    const fallback = this.saveCursor()
    const checkpoint = this.anchors.checkpoint()
    this.restoreCursor(propertyStart)
    // An error ends the whole parse, so it needs no roll back.
    const mapping = this.readBlockMapping(propertyStart.position - propertyStart.lineStart, flowIndent)
    if (mapping !== null && mapping.kind === 'mapping') {
      this.anchors.commit()
      properties.tag = null
      properties.anchor = null
      return mapping
    }
    this.anchors.rollBack(checkpoint)
    this.restoreCursor(fallback)
    return null
  }

  private readFlowCollection(nodeIndent: number): Node | null {
    const cursor = this.cursor
    const opener = cursor.peek()
    if (opener !== '[' && opener !== '{') return null
    const isMapping = opener === '{'
    const terminator = isMapping ? '}' : ']'
    const mapping: Mapping = {}
    const items: unknown[] = []
    let readNext = true
    let ch = cursor.advance()
    while (ch !== END) {
      cursor.skipSpaceAndComments(nodeIndent)
      ch = cursor.peek()
      if (ch === terminator) {
        cursor.advance()
        return isMapping ? { kind: 'mapping', value: mapping, source: '' } : { kind: 'sequence', value: items, source: '' }
      }
      if (!readNext) cursor.fail('missed comma between flow collection entries')
      if (ch === ',') cursor.fail("expected the node content, but found ','")
      const entry = this.readFlowEntry(nodeIndent, isMapping ? 'mapping' : 'sequence')
      if (isMapping) setMappingEntry(cursor, mapping, entry)
      else if (entry.isPair) items.push(this.getSinglePairMapping(entry))
      else items.push(entry.key)
      cursor.skipSpaceAndComments(nodeIndent)
      ch = cursor.peek()
      readNext = ch === ','
      if (readNext) ch = cursor.advance()
    }
    return cursor.fail('unexpected end of the stream within a flow collection')
  }

  // In a flow mapping the `:` may follow its key on a later line; in a flow sequence it may not.
  private readFlowEntry(nodeIndent: number, collection: 'mapping' | 'sequence'): MappingEntry & { isPair: boolean } {
    const cursor = this.cursor
    let isExplicitPair = false
    if (cursor.peek() === '?' && isWhiteSpaceOrLineBreak(cursor.peek(1))) {
      isExplicitPair = true
      cursor.advance()
      cursor.skipSpaceAndComments(nodeIndent)
    }
    const line = cursor.line
    const keyPosition = cursor.position
    const key = this.compose(nodeIndent, 'flow-in', IN_PLACE)?.value ?? null
    cursor.skipSpaceAndComments(nodeIndent)
    if ((!isExplicitPair && collection === 'sequence' && cursor.line !== line) || cursor.peek() !== ':') {
      return { key, value: null, keyPosition, isPair: isExplicitPair }
    }
    cursor.advance()
    cursor.skipSpaceAndComments(nodeIndent)
    const value = this.compose(nodeIndent, 'flow-in', IN_PLACE)?.value ?? null
    return { key, value, keyPosition, isPair: true }
  }

  private getSinglePairMapping(entry: MappingEntry): Mapping {
    const mapping: Mapping = {}
    setMappingEntry(this.cursor, mapping, entry)
    return mapping
  }

  private saveCursor(): CursorState {
    const { position, line, lineStart, lineIndent, firstTabInLine } = this.cursor
    return { position, line, lineStart, lineIndent, firstTabInLine }
  }

  private restoreCursor(state: CursorState): void {
    Object.assign(this.cursor, state)
  }
}
