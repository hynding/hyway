import {
  getAntColony,
  getEvolvedPopulation,
  getNearestNeighbourTour,
  getOrderCrossover,
  getRandomReversal,
  getRequiredItem,
  getShuffledArray,
  getSimulatedAnnealing,
  getTourLength,
  type Matrix,
} from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import {
  ANNEALING,
  ANNEALING_STEPS,
  ANNEALING_STRIDE,
  COLONY_STEPS,
  EVOLUTION,
  EVOLUTION_STEPS,
  EVOLUTION_STRIDE,
} from "./constants.ts";
import type { FoundTour } from "./FoundTour.ts";

interface TourMethod extends LabMethod {
  readonly stepName: string;
  /** The last step there is for a number of places. */
  readonly getLastStep: (placeCount: number) => number;
  readonly note: string;
  readonly getFound: (distances: Matrix, step: number, random: () => number) => FoundTour;
}

const getPlaces = (distances: Matrix): number[] => [...distances.keys()];

/** The ways to look for a short round trip. */
export const TOUR_METHODS: Readonly<Record<string, TourMethod>> = {
  ants: {
    label: "Ant colony",
    sources: ["optimization/tours/getAntColony"],
    stepName: "round",
    getLastStep: () => COLONY_STEPS,
    note: "Ants go round by chance, and favour near places and strong trails. Short tours leave stronger trails, drawn in green.",
    getFound: (distances, roundCount, random) => {
      const { best, trails } = getAntColony(distances, { roundCount }, random);
      return { tour: best.state, trails };
    },
  },
  annealing: {
    label: "Simulated annealing",
    sources: [
      "optimization/annealing/getSimulatedAnnealing",
      "optimization/tours/getRandomReversal",
    ],
    stepName: "cooling",
    getLastStep: () => ANNEALING_STEPS,
    note: "It turns a stretch of the tour around, again and again. At first it takes changes for the worse too, later hardly any.",
    getFound: (distances, step, random) => {
      const { state } = getSimulatedAnnealing(
        {
          start: getPlaces(distances),
          getNeighbour: getRandomReversal,
          getCost: (tour) => getTourLength(distances, tour),
        },
        { ...ANNEALING, stepCount: step * ANNEALING_STRIDE },
        random,
      );
      return { tour: state };
    },
  },
  genetic: {
    label: "Genetic algorithm",
    sources: [
      "optimization/populations/getEvolvedPopulation",
      "optimization/tours/getOrderCrossover",
    ],
    stepName: "stage",
    getLastStep: () => EVOLUTION_STEPS,
    note: "A child keeps a stretch of one parent’s tour and visits the rest in the order of the other. Each stage is four generations.",
    getFound: (distances, step, random) => {
      const population = getEvolvedPopulation<readonly number[]>(
        {
          getNewGenome: (chance) => getShuffledArray(getPlaces(distances), chance),
          getCost: (tour) => getTourLength(distances, tour),
          getChild: getOrderCrossover,
          getMutant: getRandomReversal,
        },
        { ...EVOLUTION, generationCount: step * EVOLUTION_STRIDE },
        random,
      );
      return { tour: getRequiredItem(population, 0).state };
    },
  },
  nearest: {
    label: "Nearest neighbour",
    sources: ["optimization/tours/getNearestNeighbourTour"],
    stepName: "place",
    getLastStep: (placeCount) => placeCount,
    note: "It always goes on to the nearest place not visited yet: quick, until the far ones left over have to be fetched.",
    getFound: (distances, step) => ({
      tour: getNearestNeighbourTour(distances, 0).slice(0, step),
    }),
  },
};
