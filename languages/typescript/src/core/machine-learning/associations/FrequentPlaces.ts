/** Items of baskets, by their places among all items. */
export interface FrequentPlaces {
  /** In ascending order. */
  readonly places: readonly number[];
  /** The indices of the baskets that hold them all, in ascending order. */
  readonly baskets: readonly number[];
}
