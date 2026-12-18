import type { Composer } from "./Composer.js";
import type { CursorState } from "./CursorState.js";
import type { Node } from "./Node.js";
import { readBlockMapping } from "./readBlockMapping.js";

/**
 * `&anchor key: value` puts the properties on the key, so this reads again from `propertyStart`
 * as a mapping. Null, with the cursor and anchors as they were, when that is not a mapping.
 */
export function readBlockMappingFromProperty(
  composer: Composer,
  propertyStart: CursorState,
  flowIndent: number,
): Node | null {
  const { cursor, anchors } = composer;
  const fallback = cursor.save();
  const checkpoint = anchors.checkpoint();
  cursor.restore(propertyStart);
  // An error ends the whole parse, so it needs no roll back.
  const mapping = readBlockMapping(
    composer,
    propertyStart.position - propertyStart.lineStart,
    flowIndent,
  );
  if (mapping?.kind === "mapping") {
    anchors.commit();
    return mapping;
  }
  anchors.rollBack(checkpoint);
  cursor.restore(fallback);
  return null;
}
