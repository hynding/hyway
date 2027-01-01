/** How an ant colony looks for a tour. Every option is optional. */
export interface AntColonyOptions {
  /** Ants sent out each round. Default: one per place. */
  readonly antCount?: number;
  /** Default 100. */
  readonly roundCount?: number;
  /** The share of every trail that fades each round, from 0 to 1. Default 0.5. */
  readonly evaporation?: number;
  /** How much an ant minds the trails. Default 1. */
  readonly trailWeight?: number;
  /** How much an ant minds how near a place is. Default 3. */
  readonly nearnessWeight?: number;
}
