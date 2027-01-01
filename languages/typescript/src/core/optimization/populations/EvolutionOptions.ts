/** How a genetic algorithm breeds. Every option is optional. */
export interface EvolutionOptions {
  /** Genomes in each generation. Default 50. */
  readonly populationSize?: number;
  /** Generations bred after the first. Default 100. */
  readonly generationCount?: number;
  /** The best genomes that live on unchanged. Default 2. */
  readonly eliteCount?: number;
  /** Genomes drawn for each parent, of which the best becomes it. Default 3. */
  readonly tournamentSize?: number;
  /** How likely a child is to mutate, from 0 to 1. Default 0.1. */
  readonly mutationRate?: number;
}
