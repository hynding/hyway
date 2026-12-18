import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getAnomalyScore } from "@/core/machine-learning/isolation-forests/getAnomalyScore";
import { getAveragePathLength } from "@/core/machine-learning/isolation-forests/getAveragePathLength";
import { getIsolationForest } from "@/core/machine-learning/isolation-forests/getIsolationForest";
import { getPathLength } from "@/core/machine-learning/isolation-forests/getPathLength";
import type { IsolationForest } from "@/core/machine-learning/isolation-forests/IsolationForest";
import type { LibraryWorld } from "../world";
import { getPresent } from "../world";
import { getIsolationTreeText, parseNumbers, parseOptions, parseSamples } from "./parsing";
import { getThrownMessage } from "./world";

const TOLERANCE = 1e-6;

/** Grows an isolation forest from the scenario's samples, options and random. */
const growIsolationForest = (world: LibraryWorld): IsolationForest => {
  const state = world.machineLearning;
  return getIsolationForest(state.samples, parseOptions(world.dataFormats.options), state.random);
};

/** The scenario's isolation forest; fails when no step grew one. */
const getForest = (world: LibraryWorld): IsolationForest =>
  getPresent(world.machineLearning.isolationForest, "isolation forest");

Given("the samples", function (this: LibraryWorld, table: DataTable) {
  this.machineLearning.samples = parseSamples(table.raw());
});

Then(
  "the average path length of {int} should be about {float}",
  function (this: LibraryWorld, size: number, expected: number) {
    assert.ok(Math.abs(getAveragePathLength(size) - expected) < TOLERANCE);
  },
);

Then(
  "the average path length of {float} should fail with {string}",
  function (this: LibraryWorld, size: number, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getAveragePathLength(size)),
      message,
    );
  },
);

When("I grow an isolation forest", function (this: LibraryWorld) {
  this.machineLearning.isolationForest = growIsolationForest(this);
});

Then(
  "isolation tree {int} should be {string}",
  function (this: LibraryWorld, position: number, expected: string) {
    const tree = getRequiredItem(getForest(this).trees, position - 1);
    assert.strictEqual(getIsolationTreeText(tree), expected);
  },
);

Then(
  "the path length of {string} in isolation tree {int} should be about {float}",
  function (this: LibraryWorld, sample: string, position: number, expected: number) {
    const tree = getRequiredItem(getForest(this).trees, position - 1);
    assert.ok(Math.abs(getPathLength(tree, parseNumbers(sample)) - expected) < TOLERANCE);
  },
);

Then(
  "the anomaly score of {string} should be about {float}",
  function (this: LibraryWorld, sample: string, expected: number) {
    const score = getAnomalyScore(getForest(this), parseNumbers(sample));
    assert.ok(Math.abs(score - expected) < TOLERANCE, `score ${score}`);
  },
);

Then(
  "the anomaly score of {string} should be above {float}",
  function (this: LibraryWorld, sample: string, bound: number) {
    const score = getAnomalyScore(getForest(this), parseNumbers(sample));
    assert.ok(score > bound, `score ${score}`);
  },
);

Then(
  "the anomaly score of {string} should be below {float}",
  function (this: LibraryWorld, sample: string, bound: number) {
    const score = getAnomalyScore(getForest(this), parseNumbers(sample));
    assert.ok(score < bound, `score ${score}`);
  },
);

Then(
  "the isolation forest should have {int} trees and a sample size of {int}",
  function (this: LibraryWorld, treeCount: number, sampleSize: number) {
    const forest = getForest(this);
    assert.strictEqual(forest.trees.length, treeCount);
    assert.strictEqual(forest.sampleSize, sampleSize);
  },
);

Then(
  "growing an isolation forest should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => growIsolationForest(this)),
      message,
    );
  },
);

Then(
  "scoring the sample {string} should fail with {string}",
  function (this: LibraryWorld, sample: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getAnomalyScore(getForest(this), parseNumbers(sample))),
      message,
    );
  },
);
