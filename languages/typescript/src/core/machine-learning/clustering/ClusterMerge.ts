/**
 * Two clusters that became one. A cluster's number is the index of its sample when it is one sample;
 * the first merge makes the cluster whose number is the count of samples, and each next one the next.
 */
export interface ClusterMerge {
  /** The lower number of the two. */
  readonly first: number;
  readonly second: number;
  /** How far apart they were. */
  readonly distance: number;
  /** How many samples are in the new cluster. */
  readonly size: number;
}
