/** Items often found in one basket. */
export interface ItemSet<Item> {
  readonly items: readonly Item[];
  /** The share of the baskets that hold them all. */
  readonly support: number;
}
