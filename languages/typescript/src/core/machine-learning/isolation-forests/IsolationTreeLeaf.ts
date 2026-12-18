/** An isolation tree node that stopped splitting, holding `size` training samples. */
export interface IsolationTreeLeaf {
  readonly kind: "leaf";
  readonly size: number;
}
