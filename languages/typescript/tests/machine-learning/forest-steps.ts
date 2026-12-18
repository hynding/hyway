import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getDecisionTree } from "@/core/machine-learning/decision-trees/getDecisionTree";
import { getDecisionTreePrediction } from "@/core/machine-learning/decision-trees/getDecisionTreePrediction";
import { getGiniImpurity } from "@/core/machine-learning/decision-trees/getGiniImpurity";
import { getRandomForest } from "@/core/machine-learning/random-forests/getRandomForest";
import { getRandomForestPrediction } from "@/core/machine-learning/random-forests/getRandomForestPrediction";
import { getRandomForestVotes } from "@/core/machine-learning/random-forests/getRandomForestVotes";
import type { LibraryWorld } from "../world";
import { getPresent } from "../world";
import { getTreeText, parseList, parseNumbers, parseOptions, parseTrainingSet } from "./parsing";
import { getThrownMessage } from "./world";

const TOLERANCE = 1e-9;

/** Grows a decision tree from the scenario's training set, options and random. */
const growDecisionTree = (world: LibraryWorld): ReturnType<typeof getDecisionTree<string>> => {
  const state = world.machineLearning;
  const options = parseOptions(world.dataFormats.options);
  return getDecisionTree({ samples: state.samples, labels: state.labels }, options, state.random);
};

/** Grows a random forest from the scenario's training set, options and random. */
const growRandomForest = (world: LibraryWorld): ReturnType<typeof getRandomForest<string>> => {
  const state = world.machineLearning;
  const options = parseOptions(world.dataFormats.options);
  return getRandomForest({ samples: state.samples, labels: state.labels }, options, state.random);
};

Given("the training set", function (this: LibraryWorld, table: DataTable) {
  const { samples, labels } = parseTrainingSet(table.raw());
  this.machineLearning.samples = samples;
  this.machineLearning.labels = labels;
});

Given("the training set has an extra label", function (this: LibraryWorld) {
  this.machineLearning.labels.push("extra");
});

Given("a sample with one feature too few", function (this: LibraryWorld) {
  const { samples, labels } = this.machineLearning;
  samples.push(getRequiredItem(samples, 0).slice(1));
  labels.push(getRequiredItem(labels, 0));
});

Then(
  "the gini impurity of {string} should be about {float}",
  function (this: LibraryWorld, labels: string, expected: number) {
    assert.ok(Math.abs(getGiniImpurity(parseList(labels)) - expected) < TOLERANCE);
  },
);

When("I grow a decision tree", function (this: LibraryWorld) {
  this.machineLearning.tree = growDecisionTree(this);
});

Then("the decision tree should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getTreeText(getPresent(this.machineLearning.tree, "decision tree")), expected);
});

Then(
  "the decision tree should predict {string} for {string}",
  function (this: LibraryWorld, expected: string, sample: string) {
    const tree = getPresent(this.machineLearning.tree, "decision tree");
    assert.strictEqual(getDecisionTreePrediction(tree, parseNumbers(sample)), expected);
  },
);

Then(
  "growing a decision tree should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => growDecisionTree(this)),
      message,
    );
  },
);

Then(
  "predicting with the decision tree for {string} should fail with {string}",
  function (this: LibraryWorld, sample: string, message: string) {
    const tree = getPresent(this.machineLearning.tree, "decision tree");
    assert.strictEqual(
      getThrownMessage(() => getDecisionTreePrediction(tree, parseNumbers(sample))),
      message,
    );
  },
);

When("I grow a random forest", function (this: LibraryWorld) {
  this.machineLearning.forest = growRandomForest(this);
});

Then("the random forest should have {int} trees", function (this: LibraryWorld, count: number) {
  assert.strictEqual(getPresent(this.machineLearning.forest, "random forest").trees.length, count);
});

Then(
  "random forest tree {int} should be {string}",
  function (this: LibraryWorld, position: number, expected: string) {
    const { trees } = getPresent(this.machineLearning.forest, "random forest");
    assert.strictEqual(getTreeText(getRequiredItem(trees, position - 1)), expected);
  },
);

Then(
  "the random forest votes for {string} should be {string}",
  function (this: LibraryWorld, sample: string, expected: string) {
    const forest = getPresent(this.machineLearning.forest, "random forest");
    assert.strictEqual(getRandomForestVotes(forest, parseNumbers(sample)).join(","), expected);
  },
);

Then(
  "the random forest should predict {string} for {string}",
  function (this: LibraryWorld, expected: string, sample: string) {
    const forest = getPresent(this.machineLearning.forest, "random forest");
    assert.strictEqual(getRandomForestPrediction(forest, parseNumbers(sample)), expected);
  },
);

Then(
  "growing a random forest should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => growRandomForest(this)),
      message,
    );
  },
);
