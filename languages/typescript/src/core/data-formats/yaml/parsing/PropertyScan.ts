import type { CursorState } from "./CursorState.js";
import type { Properties } from "./Properties.js";

/** What reading a node's properties found out about where its content starts. */
export interface PropertyScan {
  readonly properties: Properties;
  propertyStart: CursorState | null;
  /** The sign of the content's indentation against its parent's: 1 deeper, 0 same, -1 less. */
  indentStatus: number;
  isAtNewLine: boolean;
  canUseBlockCollections: boolean;
}
