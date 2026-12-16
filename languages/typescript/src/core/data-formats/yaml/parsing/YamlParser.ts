// The reading algorithm follows js-yaml's loader (MIT, https://github.com/nodeca/js-yaml),
// restricted to the core schema: every node becomes a JSON value. Collections are read by
// readBlockSequence, readBlockMapping and readFlowCollection, which call back into `compose`.
import type { JsonValue } from '../../json/JsonValue.js'
import { MAX_YAML_DEPTH } from '../constants.js'
import { Anchors } from './Anchors.js'
import { type ComposeOptions, type Composer, type Context, IN_PLACE } from './Composer.js'
import { NON_SPECIFIC_TAG } from './constants.js'
import { getResolvedScalar } from './getResolvedScalar.js'
import { getTaggedValue } from './getTaggedValue.js'
import type { Node } from './Node.js'
import { readBlockMapping } from './readBlockMapping.js'
import { readBlockMappingFromProperty } from './readBlockMappingFromProperty.js'
import { readBlockScalar } from './readBlockScalar.js'
import { readBlockSequence } from './readBlockSequence.js'
import { readDirectives } from './readDirectives.js'
import { readDoubleQuotedScalar } from './readDoubleQuotedScalar.js'
import { readFlowCollection } from './readFlowCollection.js'
import { readNodeName } from './readNodeName.js'
import { readPlainScalar } from './readPlainScalar.js'
import { readSingleQuotedScalar } from './readSingleQuotedScalar.js'
import { readTag } from './readTag.js'
import { type CursorState, YamlCursor } from './YamlCursor.js'

const DOCUMENT_MARKER_LENGTH = 3

/** A node's tag and anchor, read before its content. */
interface Properties {
  tag: string | typeof NON_SPECIFIC_TAG | null
  tagPosition: number
  anchor: string | null
}

/** What reading a node's properties found out about where its content starts. */
interface PropertyScan {
  readonly properties: Properties
  propertyStart: CursorState | null
  /** The sign of the content's indentation against its parent's: 1 deeper, 0 same, -1 less. */
  indentStatus: number
  atNewLine: boolean
  allowBlockCollections: boolean
}

interface ContentRequest {
  readonly properties: Properties
  readonly propertyStart: CursorState | null
  readonly flowIndent: number
  readonly blockIndent: number
  readonly context: Context
  readonly allowBlockStyles: boolean
  readonly allowBlockCollections: boolean
}

/** A document's value and where it starts, for errors about it. */
interface Document {
  readonly value: JsonValue
  readonly position: number
}

const EMPTY_NODE: Node = { kind: 'empty', value: null, source: '' }

/** Reads every document of a YAML stream into JSON values. */
export class YamlParser implements Composer {
  readonly cursor: YamlCursor
  anchors = new Anchors()
  private handles = new Map<string, string>()
  private depth = 0

  constructor(source: string) {
    this.cursor = new YamlCursor(source)
  }

  /** The value of the stream's only document; fails when it has none or more than one. */
  readSingleDocument(): JsonValue {
    const [first, second] = this.readDocuments()
    if (first === undefined) return this.cursor.failAt(0, 'expected a document, but the input is empty')
    if (second !== undefined) return this.cursor.failAt(second.position, 'expected a single document in the stream, but found more')
    return first.value
  }

  compose(parentIndent: number, context: Context, options: ComposeOptions): Node | null {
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
        content = readBlockSequence(this, blockIndent)
      }
    }
    const node = this.applyProperties(properties, content)
    this.depth -= 1
    return node
  }

  private readDocuments(): Document[] {
    const documents: Document[] = []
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

  private readDocument(): Document | null {
    const cursor = this.cursor
    this.anchors = new Anchors()
    const directives = readDirectives(cursor)
    this.handles = directives.handles
    cursor.skipSpaceAndComments()
    const position = cursor.position
    const hasStartMarker = cursor.lineIndent === 0 && cursor.peek() === '-' && cursor.isAtDocumentSeparator()
    if (hasStartMarker) {
      cursor.position += DOCUMENT_MARKER_LENGTH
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
    this.cursor.position += DOCUMENT_MARKER_LENGTH
    this.cursor.skipSpaceAndComments()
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
      const before = cursor.save()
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

  private readContent(request: ContentRequest): Node | null {
    const { properties, propertyStart, flowIndent, blockIndent, allowBlockStyles, allowBlockCollections } = request
    const cursor = this.cursor
    const collection = (allowBlockCollections ? readBlockSequence(this, blockIndent) ?? readBlockMapping(this, blockIndent, flowIndent) : null)
      ?? readFlowCollection(this, flowIndent)
    if (collection !== null) return collection
    const ch = cursor.peek()
    if (propertyStart !== null && allowBlockStyles && !allowBlockCollections && ch !== '|' && ch !== '>') {
      const mapping = readBlockMappingFromProperty(this, propertyStart, flowIndent)
      if (mapping !== null) {
        // The properties belonged to the mapping's first key.
        properties.tag = null
        properties.anchor = null
        return mapping
      }
    }
    return this.readScalar(request)
  }

  private readScalar({ properties, flowIndent, context, allowBlockStyles }: ContentRequest): Node | null {
    const cursor = this.cursor
    const quoted = (allowBlockStyles ? readBlockScalar(cursor, flowIndent) : null)
      ?? readSingleQuotedScalar(cursor, flowIndent)
      ?? readDoubleQuotedScalar(cursor, flowIndent)
    if (quoted !== null) return { kind: 'scalar', value: quoted, source: quoted }
    if (cursor.peek() === '*') return this.readAlias(properties)
    const plain = readPlainScalar(cursor, flowIndent, context === 'flow-in' ? 'flow' : 'block')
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
    return { kind: 'alias', value: expanded.value }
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
}
