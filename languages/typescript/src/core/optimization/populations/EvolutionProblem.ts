/** Something to make as cheap as possible by breeding the best tries so far. */
export interface EvolutionProblem<Genome> {
  /** A genome made at random, for the first generation. */
  readonly getNewGenome: (random: () => number) => Genome;
  /** What a genome costs; lower is better. */
  readonly getCost: (genome: Genome) => number;
  /** A genome with something of both parents. */
  readonly getChild: (parents: readonly [Genome, Genome], random: () => number) => Genome;
  /** A genome with a small change. */
  readonly getMutant: (genome: Genome, random: () => number) => Genome;
}
