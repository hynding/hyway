// The reading algorithm follows js-yaml's loader (MIT, https://github.com/nodeca/js-yaml),
// restricted to the core schema: every node becomes a JSON value. Collections are read by
// readBlockSequence, readBlockMapping and readFlowCollection, which call back into `compose`.
import type { JsonValue } from "../../json/JsonValue.js";
import { MAX_YAML_DEPTH } from "../constants/index.js";
import { Anchors } from "./Anchors.js";
import type { ComposeOptions } from "./ComposeOptions.js";
import type { Composer } from "./Composer.js";
import { DOCUMENT_MARKER_LENGTH, NON_SPECIFIC_TAG } from "./constants/index.js";
import type { Context } from "./Context.js";
import type { CursorState } from "./CursorState.js";
import type { Directives } from "./Directives.js";
import { getResolvedScalar } from "./getResolvedScalar.js";
import { getTaggedValue } from "./getTaggedValue.js";
import { IN_PLACE } from "./IN_PLACE.js";
import { isBlockContext } from "./isBlockContext.js";
import type { Node } from "./Node.js";
import type { NodeRequest } from "./NodeRequest.js";
import type { Properties } from "./Properties.js";
import type { PropertyScan } from "./PropertyScan.js";
import { readBlockMapping } from "./readBlockMapping.js";
import { readBlockMappingFromProperty } from "./readBlockMappingFromProperty.js";
import { readBlockScalar } from "./readBlockScalar.js";
import { readBlockSequence } from "./readBlockSequence.js";
import { readDirectives } from "./readDirectives.js";
import { readDoubleQuotedScalar } from "./readDoubleQuotedScalar.js";
import { readFlowCollection } from "./readFlowCollection.js";
import { readNodeName } from "./readNodeName.js";
import { readPlainScalar } from "./readPlainScalar.js";
import { readProperties } from "./readProperties.js";
import { readSingleQuotedScalar } from "./readSingleQuotedScalar.js";
import { YamlCursor } from "./YamlCursor.js";

interface ContentRequest {
  readonly properties: Properties;
  readonly propertyStart: CursorState | null;
  readonly flowIndent: number;
  readonly blockIndent: number;
  readonly context: Context;
  readonly canUseBlockCollections: boolean;
}

/** A document's value and where it starts, for errors about it. */
interface Document {
  readonly value: JsonValue;
  readonly position: number;
}

const EMPTY_NODE: Node = { kind: "empty", value: null, source: "" };

/** Reads every document of a YAML stream into JSON values. */
export class YamlParser implements Composer {
  readonly cursor: YamlCursor;
  anchors = new Anchors();
  private handles = new Map<string, string>();
  private depth = 0;

  constructor(source: string) {
    this.cursor = new YamlCursor(source);
  }

  /** The value of the stream's only document; fails when it has none or more than one. */
  readSingleDocument(): JsonValue {
    const [first, second] = this.readDocuments();
    if (first === undefined) {
      return this.cursor.failAt(0, "expected a document, but the input is empty");
    }
    if (second !== undefined) {
      return this.cursor.failAt(
        second.position,
        "expected a single document in the stream, but found more",
      );
    }
    return first.value;
  }

  compose(parentIndent: number, context: Context, options: ComposeOptions): Node | null {
    if (this.depth >= MAX_YAML_DEPTH) {
      this.cursor.fail(`nesting exceeded maxDepth (${MAX_YAML_DEPTH})`);
    }
    this.depth += 1;
    const request: NodeRequest = { parentIndent, context, options };
    const scan = readProperties(this.cursor, this.handles, request);
    const node = this.applyProperties(scan.properties, this.readNodeContent(scan, request));
    this.depth -= 1;
    return node;
  }

  private readDocuments(): Document[] {
    const documents: Document[] = [];
    this.skipFirstIndent();
    while (this.cursor.position < this.cursor.length - 1) {
      const document = this.readDocument();
      if (document !== null) documents.push(document);
    }
    return documents;
  }

  private skipFirstIndent(): void {
    while (this.cursor.peek() === " ") {
      this.cursor.lineIndent += 1;
      this.cursor.position += 1;
    }
  }

  private readDocument(): Document | null {
    const cursor = this.cursor;
    this.anchors = new Anchors();
    const directives = readDirectives(cursor);
    this.handles = directives.handles;
    cursor.skipSpaceAndComments();
    const position = cursor.position;
    const hasStartMarker = this.readDocumentStart(directives);
    const node = this.compose(cursor.lineIndent - 1, "block-out", IN_PLACE);
    cursor.skipSpaceAndComments();
    const document =
      hasStartMarker || node !== null ? { value: node?.value ?? null, position } : null;
    if (cursor.isAtLineStartSeparator()) {
      this.skipDocumentEnd();
      return document;
    }
    if (cursor.position < cursor.length - 1) {
      cursor.fail("end of the stream or a document separator is expected");
    }
    return document;
  }

  // Skips a `---` start marker and reports whether there was one; directives need one.
  private readDocumentStart(directives: Directives): boolean {
    const cursor = this.cursor;
    const hasStartMarker =
      cursor.lineIndent === 0 && cursor.peek() === "-" && cursor.isAtDocumentSeparator();
    if (hasStartMarker) {
      cursor.position += DOCUMENT_MARKER_LENGTH;
      cursor.skipSpaceAndComments();
    } else if (directives.count > 0) {
      cursor.fail("directives end mark is expected");
    }
    return hasStartMarker;
  }

  private skipDocumentEnd(): void {
    if (this.cursor.peek() !== ".") return;
    this.cursor.position += DOCUMENT_MARKER_LENGTH;
    this.cursor.skipSpaceAndComments();
  }

  private readNodeContent(scan: PropertyScan, request: NodeRequest): Node | null {
    const { parentIndent, context, options } = request;
    const cursor = this.cursor;
    const canUseBlockCollections =
      scan.canUseBlockCollections && (scan.isAtNewLine || options.canBeCompact);
    const blockIndent = cursor.position - cursor.lineStart;
    if (scan.indentStatus === 1) {
      return this.readContent({
        properties: scan.properties,
        propertyStart: scan.propertyStart,
        flowIndent: isBlockContext(context) ? parentIndent + 1 : parentIndent,
        blockIndent,
        context,
        canUseBlockCollections,
      });
    }
    const isSequenceAtSameIndent =
      scan.indentStatus === 0 && context === "block-out" && canUseBlockCollections;
    return isSequenceAtSameIndent ? readBlockSequence(this, blockIndent) : null;
  }

  private readContent(request: ContentRequest): Node | null {
    return (
      this.readCollection(request) ??
      this.readMappingFromProperties(request) ??
      this.readScalar(request)
    );
  }

  private readCollection(request: ContentRequest): Node | null {
    const { blockIndent, flowIndent } = request;
    const blockCollection = request.canUseBlockCollections
      ? (readBlockSequence(this, blockIndent) ?? readBlockMapping(this, blockIndent, flowIndent))
      : null;
    return blockCollection ?? readFlowCollection(this, flowIndent);
  }

  // `&anchor key: value` on one line: the properties belong to the mapping's first key.
  private readMappingFromProperties(request: ContentRequest): Node | null {
    const { properties, propertyStart } = request;
    const ch = this.cursor.peek();
    const canStartMapping =
      isBlockContext(request.context) &&
      !request.canUseBlockCollections &&
      ch !== "|" &&
      ch !== ">";
    if (propertyStart === null || !canStartMapping) return null;
    const mapping = readBlockMappingFromProperty(this, propertyStart, request.flowIndent);
    if (mapping !== null) {
      properties.tag = null;
      properties.anchor = null;
    }
    return mapping;
  }

  private readScalar({ properties, flowIndent, context }: ContentRequest): Node | null {
    const cursor = this.cursor;
    const quoted =
      (isBlockContext(context) ? readBlockScalar(cursor, flowIndent) : null) ??
      readSingleQuotedScalar(cursor, flowIndent) ??
      readDoubleQuotedScalar(cursor, flowIndent);
    if (quoted !== null) return { kind: "scalar", value: quoted, source: quoted };
    if (cursor.peek() === "*") return this.readAlias(properties);
    const plain = readPlainScalar(cursor, flowIndent, context === "flow-in" ? "flow" : "block");
    if (plain === null) return null;
    const value = properties.tag === null ? getResolvedScalar(plain) : plain;
    return { kind: "scalar", value, source: plain };
  }

  private readAlias(properties: Properties): Node {
    const cursor = this.cursor;
    const position = cursor.position + 1;
    const name = readNodeName(cursor, "alias");
    const expanded = this.anchors.expand(name);
    if ("error" in expanded) return cursor.failAt(position, expanded.error);
    cursor.skipSpaceAndComments();
    if (properties.tag !== null || properties.anchor !== null) {
      cursor.fail("alias node should not have any properties");
    }
    return { kind: "alias", value: expanded.value };
  }

  // Gives the node its tag's value and records its anchor.
  private applyProperties(properties: Properties, content: Node | null): Node | null {
    if (properties.tag === null && properties.anchor === null) return content;
    const node = this.getTaggedNode(properties, content ?? EMPTY_NODE);
    if (properties.anchor !== null) this.anchors.set(properties.anchor, node.value);
    return node;
  }

  private getTaggedNode(properties: Properties, node: Node): Node {
    const { tag } = properties;
    if (tag === null) return node;
    if (tag === NON_SPECIFIC_TAG) {
      return node.kind === "scalar" || node.kind === "empty"
        ? { ...node, value: node.source }
        : node;
    }
    const tagged = getTaggedValue(tag, node);
    if ("error" in tagged) return this.cursor.failAt(properties.tagPosition, tagged.error);
    return { ...node, value: tagged.value };
  }
}
