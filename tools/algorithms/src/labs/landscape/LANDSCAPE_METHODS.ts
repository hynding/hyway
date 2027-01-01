import {
  getEvolvedPopulation,
  getGradientDescent,
  getRandomNormal,
  getRandomNumber,
  getRequiredItem,
  getSettledSwarm,
  getSimulatedAnnealing,
  getStochasticGradientDescent,
} from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import {
  ACROSS,
  ANNEALING,
  ANNEALING_STEPS,
  ANNEALING_STRIDE,
  DESCENT_STEPS,
  EVOLUTION,
  EVOLUTION_STEPS,
  SAMPLE_COUNT,
  SAMPLE_TILT,
  SWARM,
  SWARM_STEPS,
  UP,
} from "./constants.ts";
import type { Descent } from "./Descent.ts";
import { getSlope } from "./getSlope.ts";
import type { Whereabouts } from "./Whereabouts.ts";

interface LandscapeMethod extends LabMethod {
  readonly stepName: string;
  readonly lastStep: number;
  readonly note: string;
  readonly getWhereabouts: (descent: Descent, step: number) => Whereabouts;
}

/** A point near another, as far off as `reach` on average in each direction. */
const getNeighbour = (
  point: readonly number[],
  reach: number,
  random: () => number,
): readonly number[] => point.map((value) => getRandomNormal(value, reach, random));

/** The methods that go down from a point, and those that try many at once. */
export const LANDSCAPE_METHODS: Readonly<Record<string, LandscapeMethod>> = {
  gradient: {
    label: "Gradient descent",
    sources: ["optimization/descent/getGradientDescent"],
    stepName: "step",
    lastStep: DESCENT_STEPS,
    note: "It follows the slope down from where it starts. Too high a learning rate makes it jump from side to side; momentum carries it along a valley.",
    getWhereabouts: ({ getCost, start, learningRate, momentum }, maxSteps) => {
      const problem = {
        start,
        getGradient: (point: readonly number[]) => getSlope(getCost, point),
      };
      const { point } = getGradientDescent(problem, { learningRate, momentum, maxSteps });
      return { best: point, others: [] };
    },
  },
  stochastic: {
    label: "Stochastic gradient descent",
    sources: ["optimization/descent/getStochasticGradientDescent"],
    stepName: "epoch",
    lastStep: DESCENT_STEPS,
    note: "Each step sees the slope of one sample only, which is a little off. It staggers, and gets down all the same.",
    getWhereabouts: ({ getCost, start, learningRate, momentum, getRandom }, epochCount) => {
      // Tilts all round the compass, which come to nothing over all samples.
      const getSampleGradient = (point: readonly number[], sample: number): number[] => {
        const angle = (2 * Math.PI * sample) / SAMPLE_COUNT;
        const [across = 0, up = 0] = getSlope(getCost, point);
        return [across + SAMPLE_TILT * Math.cos(angle), up + SAMPLE_TILT * Math.sin(angle)];
      };
      const problem = { start, sampleCount: SAMPLE_COUNT, getSampleGradient };
      const options = { learningRate: learningRate / 2, momentum, epochCount };
      return { best: getStochasticGradientDescent(problem, options, getRandom()), others: [] };
    },
  },
  annealing: {
    label: "Simulated annealing",
    sources: ["optimization/annealing/getSimulatedAnnealing"],
    stepName: "cooling",
    lastStep: ANNEALING_STEPS,
    note: "It tries points nearby and, while it is hot, takes worse ones too, so it can climb out of a dip. The line joins the best points so far.",
    getWhereabouts: ({ getCost, start, getRandom }, step) => {
      const { startTemperature, coolingRate, reach } = ANNEALING;
      const { state } = getSimulatedAnnealing(
        { start, getCost, getNeighbour: (point, random) => getNeighbour(point, reach, random) },
        { startTemperature, coolingRate, stepCount: step * ANNEALING_STRIDE },
        getRandom(),
      );
      return { best: state, others: [] };
    },
  },
  genetic: {
    label: "Genetic algorithm",
    sources: ["optimization/populations/getEvolvedPopulation"],
    stepName: "generation",
    lastStep: EVOLUTION_STEPS,
    note: "The cheaper points of each generation have children somewhere between them, and some of those are moved a little by chance.",
    getWhereabouts: ({ getCost, getRandom }, generationCount) => {
      const { populationSize, mutationRate, reach } = EVOLUTION;
      const population = getEvolvedPopulation<readonly number[]>(
        {
          getCost,
          getNewGenome: (random) =>
            [ACROSS, UP].map(([low, high]) => getRandomNumber(low, high, random)),
          getChild: ([mother, father], random) =>
            mother.map((value, feature) =>
              getRandomNumber(value, getRequiredItem(father, feature), random),
            ),
          getMutant: (point, random) => getNeighbour(point, reach, random),
        },
        { populationSize, mutationRate, generationCount },
        getRandom(),
      );
      const points = population.map(({ state }) => state);
      return { best: getRequiredItem(points, 0), others: points };
    },
  },
  swarm: {
    label: "Particle swarm",
    sources: ["optimization/populations/getSettledSwarm"],
    stepName: "round",
    lastStep: SWARM_STEPS,
    note: "Each particle flies on, pulled to the best point it has seen itself and to the best the swarm has seen.",
    getWhereabouts: ({ getCost, getRandom }, iterationCount) => {
      const edges = [ACROSS, UP];
      const lows = edges.map(([low]) => low);
      const highs = edges.map(([, high]) => high);
      const options = { ...SWARM, iterationCount };
      const swarm = getSettledSwarm({ lows, highs, getCost }, options, getRandom());
      return { best: swarm.best.state, others: swarm.particles.map(({ point }) => point) };
    },
  },
};
