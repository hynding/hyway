import type { Anchors } from './Anchors.js'
import type { Node } from './Node.js'
import type { YamlCursor } from './YamlCursor.js'

/** Where a node sits: inside or outside a flow collection, as a block sequence entry or elsewhere in a block. */
export type Context = 'flow-in' | 'flow-out' | 'block-in' | 'block-out'

export interface ComposeOptions {
  readonly allowToSeek: boolean
  readonly allowCompact: boolean
}

/** Options for a node that may not seek past line breaks and may start a compact collection. */
export const IN_PLACE: ComposeOptions = { allowToSeek: false, allowCompact: true }

/** What the collection readers need from the parser: its cursor, its anchors and a way to read a nested node. */
export interface Composer {
  readonly cursor: YamlCursor
  readonly anchors: Anchors
  compose(parentIndent: number, context: Context, options: ComposeOptions): Node | null
}
