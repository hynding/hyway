/** That baskets with the `given` items often hold the `implied` ones too. */
export interface AssociationRule<Item> {
  readonly given: readonly Item[];
  readonly implied: readonly Item[];
  /** The share of all baskets that hold both. */
  readonly support: number;
  /** The share that hold the implied items of the baskets that hold the given ones. */
  readonly confidence: number;
  /** How many times as often as in any basket; 1 when they have nothing to do with one another. */
  readonly lift: number;
}
