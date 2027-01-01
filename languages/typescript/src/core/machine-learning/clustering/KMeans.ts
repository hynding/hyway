/** Samples in clusters, each around a center. */
export interface KMeans {
  /** The mean of the samples of each cluster. */
  readonly centers: readonly (readonly number[])[];
  /** The place in `centers` of each sample's cluster. */
  readonly clusters: readonly number[];
  /** The squared distance of every sample to its center, added up. */
  readonly cost: number;
  /** Whether another round would change nothing. */
  readonly isSettled: boolean;
}
