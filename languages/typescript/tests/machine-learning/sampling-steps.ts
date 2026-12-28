import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getBootstrapSample } from "@/core/data-structures/arrays/getBootstrapSample";
import { getMostFrequentIndex } from "@/core/data-structures/arrays/getMostFrequentIndex";
import { getRandomSubset } from "@/core/data-structures/arrays/getRandomSubset";
import { getEuclideanDistance } from "@/core/math/geometry/getEuclideanDistance";
import { getRandomNumber } from "@/core/math/random/getRandomNumber";
import { getSeededRandom } from "@/core/math/random/getSeededRandom";
import { getHarmonicNumber } from "@/core/math/statistics/getHarmonicNumber";
import { getMean } from "@/core/math/statistics/getMean";
import type { LibraryWorld } from "../world";
import { getScriptedRandom, parseList, parseNumbers } from "./parsing";
import { getThrownMessage } from "./world";

const TOLERANCE = 1e-9;

Given("the random numbers {string}", function (this: LibraryWorld, randoms: string) {
  this.machineLearning.random = getScriptedRandom(parseNumbers(randoms));
});

Given("a seeded random with seed {int}", function (this: LibraryWorld, seed: number) {
  this.machineLearning.random = getSeededRandom(seed);
});

When(
  "I take a bootstrap sample of {int} from {string}",
  function (this: LibraryWorld, count: number, items: string) {
    const state = this.machineLearning;
    state.picked = getBootstrapSample(parseList(items), count, state.random);
  },
);

When(
  "I take a random subset of {int} from {string}",
  function (this: LibraryWorld, count: number, items: string) {
    const state = this.machineLearning;
    state.picked = getRandomSubset(parseList(items), count, state.random);
  },
);

Then("the picked items should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.machineLearning.picked.join(","), expected);
});

Then(
  "taking a bootstrap sample of {float} from {string} should fail with {string}",
  function (this: LibraryWorld, count: number, items: string, message: string) {
    const action = (): unknown => getBootstrapSample(parseList(items), count, Math.random);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "taking a random subset of {float} from {string} should fail with {string}",
  function (this: LibraryWorld, count: number, items: string, message: string) {
    const action = (): unknown => getRandomSubset(parseList(items), count, Math.random);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the most frequent index of {string} should be {string}",
  function (this: LibraryWorld, items: string, expected: string) {
    assert.strictEqual(String(getMostFrequentIndex(parseList(items)) ?? "none"), expected);
  },
);

Then(
  "the mean of {string} should be about {float}",
  function (this: LibraryWorld, values: string, expected: number) {
    assert.ok(Math.abs(getMean(parseNumbers(values)) - expected) < TOLERANCE);
  },
);

Then(
  "the mean of {string} should fail with {string}",
  function (this: LibraryWorld, values: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getMean(parseNumbers(values))),
      message,
    );
  },
);

Then(
  "the Euclidean distance between {string} and {string} should be about {float}",
  function (this: LibraryWorld, point: string, otherPoint: string, expected: number) {
    const distance = getEuclideanDistance(parseNumbers(point), parseNumbers(otherPoint));
    assert.ok(Math.abs(distance - expected) < TOLERANCE);
  },
);

Then(
  "the Euclidean distance between {string} and {string} should fail with {string}",
  function (this: LibraryWorld, point: string, otherPoint: string, message: string) {
    const action = (): unknown =>
      getEuclideanDistance(parseNumbers(point), parseNumbers(otherPoint));
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the random number between {float} and {float} with a fixed random of {float} should be about {float}",
  function (this: LibraryWorld, low: number, high: number, fixed: number, expected: number) {
    assert.ok(Math.abs(getRandomNumber(low, high, () => fixed) - expected) < TOLERANCE);
  },
);

Then(
  "the harmonic number of {float} should be about {float}",
  function (this: LibraryWorld, n: number, expected: number) {
    assert.ok(Math.abs(getHarmonicNumber(n) - expected) < TOLERANCE);
  },
);

Then(
  "the harmonic number of {float} should fail with {string}",
  function (this: LibraryWorld, n: number, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getHarmonicNumber(n)),
      message,
    );
  },
);
