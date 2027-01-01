/** How a map learns and grows. Every option is optional. */
export interface GrowingMapOptions {
  /** How far the map spreads, above 0 and below 1: the higher, the more nodes. Default 0.5. */
  readonly spreadFactor?: number;
  /** The share of the way a node moves for the first sample; it falls to 0. Default 0.3. */
  readonly learningRate?: number;
  /** Times each sample is used while the map grows. Default 10. */
  readonly growingEpochCount?: number;
  /** Times each sample is used after that, to smooth the map. Default 10. */
  readonly smoothingEpochCount?: number;
}
