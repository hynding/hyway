/** How k-means groups samples. */
export interface KMeansOptions {
  /** How many clusters to make. */
  readonly clusterCount: number;
  /** The most times the centers move. Default 100. */
  readonly maxRounds?: number;
}
