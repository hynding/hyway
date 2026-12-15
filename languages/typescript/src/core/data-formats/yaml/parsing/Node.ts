import type { NodeKind } from './NodeKind.js'

/** A node's value with what it was read as; `source` is a scalar's text before its type was resolved. */
export interface Node {
  kind: NodeKind
  value: unknown
  source: string
}
