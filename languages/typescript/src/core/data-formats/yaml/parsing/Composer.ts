import type { Anchors } from "./Anchors.js";
import type { ComposeOptions } from "./ComposeOptions.js";
import type { Context } from "./Context.js";
import type { Node } from "./Node.js";
import type { YamlCursor } from "./YamlCursor.js";

/** What the collection readers need from the parser: its cursor, its anchors and a way to read a nested node. */
export interface Composer {
  readonly cursor: YamlCursor;
  readonly anchors: Anchors;
  compose(parentIndent: number, context: Context, options: ComposeOptions): Node | null;
}
