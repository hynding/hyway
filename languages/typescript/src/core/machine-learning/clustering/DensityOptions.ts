/** What counts as crowded. */
export interface DensityOptions {
  /** How far apart two samples can be and still count as near, above 0. */
  readonly radius: number;
  /** How many samples are near one in a crowd, itself included. */
  readonly minSamples: number;
}
