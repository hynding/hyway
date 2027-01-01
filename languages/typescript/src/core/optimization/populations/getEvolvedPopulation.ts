import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getBootstrapSample } from "../../data-structures/arrays/getBootstrapSample.js";
import { getSortedItems } from "../../data-structures/arrays/getSortedItems.js";
import type { RatedState } from "../RatedState.js";
import type { EvolutionOptions } from "./EvolutionOptions.js";
import type { EvolutionProblem } from "./EvolutionProblem.js";

const DEFAULT_OPTIONS: Required<EvolutionOptions> = {
  populationSize: 50,
  generationCount: 100,
  eliteCount: 2,
  tournamentSize: 3,
  mutationRate: 0.1,
};

type Population<Genome> = readonly RatedState<Genome>[];

const getSettings = (options: EvolutionOptions): Required<EvolutionOptions> => {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(settings.populationSize, 1, "population size");
  assertWholeNumber(settings.generationCount, 0, "generation count");
  assertWholeNumber(settings.eliteCount, 0, "elite count");
  assertBetween(settings.eliteCount, [0, settings.populationSize], "elite count");
  assertWholeNumber(settings.tournamentSize, 1, "tournament size");
  assertBetween(settings.mutationRate, [0, 1], "mutation rate");
  return settings;
};

/** The best of `size` genomes drawn at random; `population` is in order, the best first. */
const getTournamentWinner = <Genome>(
  population: Population<Genome>,
  size: number,
  random: () => number,
): Genome =>
  getBootstrapSample(population, size, random).reduce((best, entrant) =>
    entrant.cost < best.cost ? entrant : best,
  ).state;

/** A child of two tournament winners, mutated by chance. */
const getOffspring = <Genome>(
  { getChild, getMutant }: EvolutionProblem<Genome>,
  getParent: () => Genome,
  { mutationRate, random }: { readonly mutationRate: number; readonly random: () => number },
): Genome => {
  const mother = getParent();
  const father = getParent();
  const child = getChild([mother, father], random);
  return random() < mutationRate ? getMutant(child, random) : child;
};

/**
 * A genetic algorithm: breeds generation after generation from the cheaper genomes of the last, and
 * keeps the best as they are. Gives the last generation, the cheapest genome first.
 */
export const getEvolvedPopulation = <Genome>(
  problem: EvolutionProblem<Genome>,
  options: EvolutionOptions = {},
  random: () => number = Math.random,
): Population<Genome> => {
  const settings = getSettings(options);
  const { populationSize, eliteCount, tournamentSize, mutationRate } = settings;
  const getRated = (state: Genome): RatedState<Genome> => ({ state, cost: problem.getCost(state) });
  const getOrdered = (genomes: Population<Genome>): Population<Genome> =>
    getSortedItems(genomes, ({ cost }) => cost);
  let population = getOrdered(
    Array.from({ length: populationSize }, () => getRated(problem.getNewGenome(random))),
  );
  for (let generation = 0; generation < settings.generationCount; generation++) {
    const parents = population;
    const getParent = (): Genome => getTournamentWinner(parents, tournamentSize, random);
    const children = Array.from({ length: populationSize - eliteCount }, () =>
      getRated(getOffspring(problem, getParent, { mutationRate, random })),
    );
    population = getOrdered([...parents.slice(0, eliteCount), ...children]);
  }
  return population;
};
