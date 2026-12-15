// The reading algorithm follows js-yaml's loader (MIT, https://github.com/nodeca/js-yaml),
// restricted to the core schema: every node becomes a JSON-compatible value.
import { MAX_YAML_DEPTH } from '../constants.js'
import { isWhiteSpace, isWhiteSpaceOrLineBreak } from './characters.js'
import { END, NON_SPECIFIC_TAG } from './constants.js'
import { getResolvedScalar } from './getResolvedScalar.js'
import { getTaggedValue } from './getTaggedValue.js'
import type { NodeKind } from './NodeKind.js'
import { readBlockScalar } from './readBlockScalar.js'
import { readDirectives } from './readDirectives.js'
import { readDoubleQuotedScalar } from './readDoubleQuotedScalar.js'
import { readNodeName } from './readNodeName.js'
import { readPlainScalar } from './readPlainScalar.js'
import { readSingleQuotedScalar } from './readSingleQuotedScalar.js'
import { readTag } from './readTag.js'
import { type Mapping, setMappingEntry } from './setMappingEntry.js'
import { YamlCursor } from './YamlCursor.js'

/** Where a node sits: inside or outside a flow collection, as a block sequence entry or elsewhere in a block. */
type Context = 'flow-in' | 'flow-out' | 'block-in' | 'block-out'

/** A node's value with what it was read as; `source` is a scalar's text before its type was resolved. */
interface Node {
  kind: NodeKind
  value: unknown
  source: string
}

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

const EMPTY_NODE: Node = { kind: 'empty', value: null, source: '' }

/** Reads every document of a YAML stream into JSON-compatible values. */
export class YamlParser {
  private readonly cursor: YamlCursor
  private anchors = new Map<string, unknown>()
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
    this.anchors = new Map()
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
    const node = this.compose(cursor.lineIndent - 1, 'block-out', { allowToSeek: false, allowCompact: true })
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

  private compose(parentIndent: number, context: Context, options: { allowToSeek: boolean, allowCompact: boolean }): Node | null {
    const cursor = this.cursor
    if (this.depth >= MAX_YAML_DEPTH) cursor.fail(`nesting exceeded maxDepth (${MAX_YAML_DEPTH})`)
    this.depth += 1
    const properties: Properties = { tag: null, tagPosition: cursor.position, anchor: null }
    const allowBlockStyles = context === 'block-out' || context === 'block-in'
    let allowBlockCollections = allowBlockStyles
    let indentStatus = 1
    let atNewLine = false
    let propertyStart: CursorState | null = null
    if (options.allowToSeek && cursor.skipSpaceAndComments()) {
      atNewLine = true
      indentStatus = Math.sign(cursor.lineIndent - parentIndent)
    }
    if (indentStatus === 1) {
      while (true) {
        const ch = cursor.peek()
        const before = this.saveCursor()
        if (atNewLine && ((ch === '!' && properties.tag !== null) || (ch === '&' && properties.anchor !== null))) break
        if (!this.readProperty(properties)) break
        propertyStart ??= before
        if (cursor.skipSpaceAndComments()) {
          atNewLine = true
          allowBlockCollections = allowBlockStyles
          indentStatus = Math.sign(cursor.lineIndent - parentIndent)
        } else {
          allowBlockCollections = false
        }
      }
    }
    if (allowBlockCollections) allowBlockCollections = atNewLine || options.allowCompact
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
    if (!this.anchors.has(name)) cursor.failAt(position, `unidentified alias "${name}"`)
    cursor.skipSpaceAndComments()
    if (properties.tag !== null || properties.anchor !== null) cursor.fail('alias node should not have any properties')
    return { kind: 'alias', value: this.anchors.get(name), source: '' }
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
    const tagged = getTaggedValue(tag, node.kind, node)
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
      items.push(this.compose(nodeIndent, 'block-in', { allowToSeek: false, allowCompact: true })?.value ?? null)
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
    const mapping: Mapping = {}
    let key: unknown = null
    let keyPosition = cursor.position
    let atExplicitKey = false
    let isDetected = false
    let allowCompact = false
    let ch = cursor.peek()
    while (ch !== END) {
      if (!atExplicitKey) this.failOnTabIndent()
      const following = cursor.peek(1)
      const line = cursor.line
      if ((ch === '?' || ch === ':') && isWhiteSpaceOrLineBreak(following)) {
        if (ch === '?') {
          if (atExplicitKey) setMappingEntry(cursor, mapping, { key, value: null }, keyPosition)
          key = null
          keyPosition = cursor.position
          atExplicitKey = true
        } else if (!atExplicitKey) {
          // A `:` with no key before it maps a null key, as in js-yaml 5.
          key = null
          keyPosition = cursor.position
        }
        if (ch === ':') atExplicitKey = false
        isDetected = true
        allowCompact = true
        cursor.position += 1
        ch = following
      } else {
        keyPosition = cursor.position
        const keyNode = this.compose(flowIndent, 'flow-out', { allowToSeek: false, allowCompact: true })
        if (keyNode === null) break
        if (cursor.line !== line) {
          if (isDetected) cursor.fail('can not read a block mapping entry; a multiline key may not be an implicit key')
          return keyNode
        }
        ch = cursor.peek()
        while (isWhiteSpace(ch)) ch = cursor.advance()
        if (ch !== ':') {
          if (isDetected) cursor.fail('can not read an implicit mapping pair; a colon is missed')
          return keyNode
        }
        ch = cursor.advance()
        if (!isWhiteSpaceOrLineBreak(ch)) cursor.fail('a whitespace character is expected after the key-value separator within a block mapping')
        if (atExplicitKey) setMappingEntry(cursor, mapping, { key, value: null }, keyPosition)
        isDetected = true
        atExplicitKey = false
        allowCompact = false
        key = keyNode.value
      }
      if (cursor.line === line || cursor.lineIndent > nodeIndent) {
        const valueNode = this.compose(nodeIndent, 'block-out', { allowToSeek: true, allowCompact })
        if (atExplicitKey) {
          key = valueNode === null ? key : valueNode.value
        } else {
          setMappingEntry(cursor, mapping, { key, value: valueNode?.value ?? null }, keyPosition)
          key = null
        }
        cursor.skipSpaceAndComments()
        ch = cursor.peek()
      }
      if ((cursor.line === line || cursor.lineIndent > nodeIndent) && ch !== END) cursor.fail('bad indentation of a mapping entry')
      if (cursor.lineIndent < nodeIndent) break
    }
    if (atExplicitKey) setMappingEntry(cursor, mapping, { key, value: null }, keyPosition)
    return isDetected ? { kind: 'mapping', value: mapping, source: '' } : null
  }

  // `&anchor key: value` puts the properties on the key, so read again from them as a mapping.
  private readBlockMappingFromProperty(propertyStart: CursorState, flowIndent: number, properties: Properties): Node | null {
    const fallback = this.saveCursor()
    const anchors = new Map(this.anchors)
    this.restoreCursor(propertyStart)
    const mapping = this.readBlockMapping(propertyStart.position - propertyStart.lineStart, flowIndent)
    if (mapping !== null && mapping.kind === 'mapping') {
      properties.tag = null
      properties.anchor = null
      return mapping
    }
    this.anchors = anchors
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
      if (isMapping) setMappingEntry(cursor, mapping, entry, entry.keyPosition)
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
  private readFlowEntry(nodeIndent: number, collection: 'mapping' | 'sequence'): { key: unknown, value: unknown, keyPosition: number, isPair: boolean } {
    const cursor = this.cursor
    let isExplicitPair = false
    if (cursor.peek() === '?' && isWhiteSpaceOrLineBreak(cursor.peek(1))) {
      isExplicitPair = true
      cursor.advance()
      cursor.skipSpaceAndComments(nodeIndent)
    }
    const line = cursor.line
    const keyPosition = cursor.position
    const key = this.compose(nodeIndent, 'flow-in', { allowToSeek: false, allowCompact: true })?.value ?? null
    cursor.skipSpaceAndComments(nodeIndent)
    if ((!isExplicitPair && collection === 'sequence' && cursor.line !== line) || cursor.peek() !== ':') {
      return { key, value: null, keyPosition, isPair: isExplicitPair }
    }
    cursor.advance()
    cursor.skipSpaceAndComments(nodeIndent)
    const value = this.compose(nodeIndent, 'flow-in', { allowToSeek: false, allowCompact: true })?.value ?? null
    return { key, value, keyPosition, isPair: true }
  }

  private getSinglePairMapping(entry: { key: unknown, value: unknown, keyPosition: number }): Mapping {
    const mapping: Mapping = {}
    setMappingEntry(this.cursor, mapping, entry, entry.keyPosition)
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
