/** What a composed node holds; `empty` is a node with properties but no content. */
export type NodeKind = 'scalar' | 'sequence' | 'mapping' | 'alias' | 'empty'
