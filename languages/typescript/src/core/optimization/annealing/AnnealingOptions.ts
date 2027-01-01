/** How a simulated annealing cools down. Every option is optional. */
export interface AnnealingOptions {
  /** About the rise in cost taken often at the start; 0 takes none, which is hill climbing. Default 1. */
  readonly startTemperature?: number;
  /** What each step leaves of the temperature, from 0 to 1. Default 0.995. */
  readonly coolingRate?: number;
  /** Default 1000. */
  readonly stepCount?: number;
}
