import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getSimulatedAnnealing } from "@/core/optimization/annealing/getSimulatedAnnealing";
import type { DescentResult } from "@/core/optimization/descent/DescentResult";
import { getGradientDescent } from "@/core/optimization/descent/getGradientDescent";
import { getStochasticGradientDescent } from "@/core/optimization/descent/getStochasticGradientDescent";
import { getEvolvedPopulation } from "@/core/optimization/populations/getEvolvedPopulation";
import { getSettledSwarm } from "@/core/optimization/populations/getSettledSwarm";
import type { Swarm } from "@/core/optimization/populations/Swarm";
import type { RatedState } from "@/core/optimization/RatedState";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import {
  getNumbersText,
  getRoundedText,
  getRowsText,
  parseNumberOptions,
  parseRows,
} from "./parsing";
import { getResult } from "./world";

/** How close a seeded search has to come to the lowest point. */
const NEARNESS = 0.01;

const getOptions = (world: LibraryWorld): Record<string, number> =>
  parseNumberOptions(world.dataFormats.options);

const getBottom = (world: LibraryWorld): number[] => getRequiredItem(world.algorithms.rows, 0);

const isNear = (text: string, expected: string): boolean =>
  parseNumbers(text).every(
    (value, index) => Math.abs(value - getRequiredItem(parseNumbers(expected), index)) < NEARNESS,
  );

const descendBowl = (world: LibraryWorld, start: string): DescentResult => {
  const bottom = getBottom(world);
  const problem = {
    start: parseNumbers(start),
    getGradient: (point: readonly number[]) =>
      bottom.map((low, index) => 2 * (getRequiredItem(point, index) - low)),
  };
  return getGradientDescent(problem, getOptions(world));
};

const descendToSamples = (
  world: LibraryWorld,
  samplesText: string,
  start: string,
): readonly number[] => {
  const samples = parseRows(samplesText, ";");
  const problem = {
    start: parseNumbers(start),
    sampleCount: samples.length,
    getSampleGradient: (point: readonly number[], sample: number) =>
      point.map(
        (value, index) => 2 * (value - getRequiredItem(getRequiredItem(samples, sample), index)),
      ),
  };
  return getStochasticGradientDescent(problem, getOptions(world), world.machineLearning.random);
};

const anneal = (world: LibraryWorld, start: number): RatedState<number> => {
  const costs = getBottom(world);
  const problem = {
    start,
    getNeighbour: (place: number, random: () => number) =>
      Math.min(Math.max(place + (random() < 0.5 ? -1 : 1), 0), costs.length - 1),
    getCost: (place: number) => getRequiredItem(costs, place),
  };
  return getSimulatedAnnealing(problem, getOptions(world), world.machineLearning.random);
};

const breed = (world: LibraryWorld, length: number): readonly RatedState<string>[] => {
  const problem = {
    getNewGenome: (random: () => number) =>
      Array.from({ length }, () => (random() < 0.5 ? "0" : "1")).join(""),
    getCost: (genome: string) => genome.split("0").length - 1,
    getChild: ([mother, father]: readonly [string, string]) =>
      mother.slice(0, length / 2) + father.slice(length / 2),
    getMutant: (genome: string, random: () => number) => {
      const place = Math.floor(random() * length);
      const turned = genome[place] === "0" ? "1" : "0";
      return genome.slice(0, place) + turned + genome.slice(place + 1);
    },
  };
  return getEvolvedPopulation(problem, getOptions(world), world.machineLearning.random);
};

const settle = (world: LibraryWorld, lows: string, highs: string): Swarm => {
  const bottom = getBottom(world);
  const getCost = (point: readonly number[]): number =>
    point.reduce((sum, value, index) => sum + (value - getRequiredItem(bottom, index)) ** 2, 0);
  const problem = { lows: parseNumbers(lows), highs: parseNumbers(highs), getCost };
  return getSettledSwarm(problem, getOptions(world), world.machineLearning.random);
};

Given("a bowl with its lowest point at {string}", function (this: LibraryWorld, bottom: string) {
  this.algorithms.rows = [parseNumbers(bottom)];
});

When("I descend the bowl from {string}", function (this: LibraryWorld, start: string) {
  const { point, stepCount, isSettled } = descendBowl(this, start);
  const end = getNumbersText(point);
  this.algorithms.results = new Map([
    ["end", `${end} after ${stepCount} steps, ${isSettled ? "" : "not "}settled`],
    ["settled", isSettled ? end : "nowhere"],
  ]);
});

When(
  "I descend to the samples {string} from {string}",
  function (this: LibraryWorld, samples: string, start: string) {
    const end = getNumbersText(descendToSamples(this, samples, start));
    this.algorithms.results = new Map([["end", end]]);
  },
);

Then("the descent should end at {string}", function (this: LibraryWorld, end: string) {
  assert.strictEqual(getResult(this.algorithms, "end"), end);
});

Then("the descent should have settled at {string}", function (this: LibraryWorld, point: string) {
  assert.ok(isNear(getResult(this.algorithms, "settled"), point));
});

Then(
  "descending the bowl from {string} should fail with {string}",
  function (this: LibraryWorld, start: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => descendBowl(this, start)),
      message,
    );
  },
);

Then(
  "descending to the samples {string} from {string} should fail with {string}",
  function (this: LibraryWorld, samples: string, start: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => descendToSamples(this, samples, start)),
      message,
    );
  },
);

Given("the row of costs {string}", function (this: LibraryWorld, costs: string) {
  this.algorithms.rows = [parseNumbers(costs)];
});

When("I anneal from place {int}", function (this: LibraryWorld, start: number) {
  const { state, cost } = anneal(this, start);
  this.algorithms.results = new Map([["best", `${state} at ${cost}`]]);
});

Then(
  "the best state should be {string} at a cost of {float}",
  function (this: LibraryWorld, state: string, cost: number) {
    assert.strictEqual(getResult(this.algorithms, "best"), `${state} at ${cost}`);
  },
);

Then(
  "annealing from place {int} should fail with {string}",
  function (this: LibraryWorld, start: number, message: string) {
    assert.strictEqual(
      getThrownMessage(() => anneal(this, start)),
      message,
    );
  },
);

When("I breed genomes of {int}", function (this: LibraryWorld, length: number) {
  const genomes = breed(this, length).map(({ state }) => state);
  this.algorithms.results = new Map([
    ["population", genomes.join(" ")],
    ["best", getRequiredItem(genomes, 0)],
  ]);
});

Then("the population should be {string}", function (this: LibraryWorld, population: string) {
  assert.strictEqual(getResult(this.algorithms, "population"), population);
});

Then("the best genome should be {string}", function (this: LibraryWorld, genome: string) {
  assert.strictEqual(getResult(this.algorithms, "best"), genome);
});

Then(
  "breeding genomes of {int} should fail with {string}",
  function (this: LibraryWorld, length: number, message: string) {
    assert.strictEqual(
      getThrownMessage(() => breed(this, length)),
      message,
    );
  },
);

When(
  "I let a swarm settle between {string} and {string}",
  function (this: LibraryWorld, lows: string, highs: string) {
    const { best, particles } = settle(this, lows, highs);
    this.algorithms.results = new Map([
      ["best", getNumbersText(best.state)],
      ["cost", getRoundedText(best.cost)],
      ["particles", getRowsText(particles.map(({ point }) => point))],
    ]);
  },
);

Then("the swarm's particles should be at {string}", function (this: LibraryWorld, points: string) {
  assert.strictEqual(getResult(this.algorithms, "particles"), points);
});

Then(
  "the swarm's best point should be {string} at a cost of {float}",
  function (this: LibraryWorld, point: string, cost: number) {
    assert.strictEqual(getResult(this.algorithms, "best"), point);
    assert.strictEqual(getResult(this.algorithms, "cost"), String(cost));
  },
);

Then(
  "the swarm's best point should be near {string}",
  function (this: LibraryWorld, point: string) {
    assert.ok(isNear(getResult(this.algorithms, "best"), point));
  },
);

Then(
  "letting a swarm settle between {string} and {string} should fail with {string}",
  function (this: LibraryWorld, lows: string, highs: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => settle(this, lows, highs)),
      message,
    );
  },
);
