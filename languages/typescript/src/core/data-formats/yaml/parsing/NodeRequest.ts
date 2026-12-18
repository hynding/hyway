import type { ComposeOptions } from "./ComposeOptions.js";
import type { Context } from "./Context.js";

/** Where a node is asked for: its parent's indentation, its context and how it may start. */
export interface NodeRequest {
  readonly parentIndent: number;
  readonly context: Context;
  readonly options: ComposeOptions;
}
