import { isBlockContext } from "./isBlockContext.js";
import type { NodeRequest } from "./NodeRequest.js";
import type { Properties } from "./Properties.js";
import type { PropertyScan } from "./PropertyScan.js";
import { readNodeName } from "./readNodeName.js";
import { readTag } from "./readTag.js";
import type { YamlCursor } from "./YamlCursor.js";

/**
 * Reads any tag and anchor before a node's content, noting whether a line break followed them
 * and how the content is indented. `handles` maps `%TAG` handles to their prefixes.
 */
export function readProperties(
  cursor: YamlCursor,
  handles: ReadonlyMap<string, string>,
  request: NodeRequest,
): PropertyScan {
  const scan: PropertyScan = {
    properties: { tag: null, tagPosition: cursor.position, anchor: null },
    propertyStart: null,
    indentStatus: 1,
    isAtNewLine: false,
    canUseBlockCollections: isBlockContext(request.context),
  };
  if (request.options.canSeek && cursor.skipSpaceAndComments() > 0) {
    markNewLine(cursor, scan, request);
  }
  if (scan.indentStatus !== 1) return scan;
  // Keeps reading properties even after a line break changes the indentation, as js-yaml does.
  while (readNextProperty(cursor, handles, scan)) {
    if (cursor.skipSpaceAndComments() > 0) {
      markNewLine(cursor, scan, request);
    } else {
      scan.canUseBlockCollections = false;
    }
  }
  return scan;
}

function markNewLine(cursor: YamlCursor, scan: PropertyScan, request: NodeRequest): void {
  scan.isAtNewLine = true;
  scan.canUseBlockCollections = isBlockContext(request.context);
  scan.indentStatus = Math.sign(cursor.lineIndent - request.parentIndent);
}

// Reads one property unless the cursor is not on one, or on one the node already has on a new line.
function readNextProperty(
  cursor: YamlCursor,
  handles: ReadonlyMap<string, string>,
  scan: PropertyScan,
): boolean {
  if (scan.isAtNewLine && isRepeatedProperty(cursor.peek(), scan.properties)) return false;
  const before = cursor.save();
  if (!readProperty(cursor, handles, scan.properties)) return false;
  scan.propertyStart ??= before;
  return true;
}

function isRepeatedProperty(ch: string, properties: Properties): boolean {
  return (ch === "!" && properties.tag !== null) || (ch === "&" && properties.anchor !== null);
}

function readProperty(
  cursor: YamlCursor,
  handles: ReadonlyMap<string, string>,
  properties: Properties,
): boolean {
  const ch = cursor.peek();
  if (ch === "!") {
    if (properties.tag !== null) cursor.fail("duplication of a tag property");
    properties.tagPosition = cursor.position;
    properties.tag = readTag(cursor, handles);
    return true;
  }
  if (ch !== "&") return false;
  if (properties.anchor !== null) cursor.fail("duplication of an anchor property");
  properties.anchor = readNodeName(cursor, "anchor");
  return true;
}
