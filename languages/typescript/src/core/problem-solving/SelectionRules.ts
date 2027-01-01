/** What a greedy selection goes by. */
export interface SelectionRules<Item> {
  /** The items of the lowest cost are looked at first. */
  readonly getCost: (item: Item) => number;
  /** Whether an item goes with those selected so far. */
  readonly canAdd: (selection: readonly Item[], item: Item) => boolean;
}
