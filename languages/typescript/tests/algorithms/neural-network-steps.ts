import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import type { TrainingSet } from "@/core/machine-learning/TrainingSet";
import type { Activation } from "@/core/neural-networks/Activation";
import type { DenseNetwork } from "@/core/neural-networks/dense-networks/DenseNetwork";
import { getBackpropagation } from "@/core/neural-networks/dense-networks/getBackpropagation";
import { getDenseNetwork } from "@/core/neural-networks/dense-networks/getDenseNetwork";
import { getLayerOutputs } from "@/core/neural-networks/dense-networks/getLayerOutputs";
import { getNetworkCost } from "@/core/neural-networks/dense-networks/getNetworkCost";
import { getNetworkOutput } from "@/core/neural-networks/dense-networks/getNetworkOutput";
import type { OutputActivation } from "@/core/neural-networks/dense-networks/OutputActivation";
import { getTrainedNetwork } from "@/core/neural-networks/getTrainedNetwork";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { isSteepAs } from "./isSteepAs";
import {
  getNumbersText,
  getRoundedText,
  getRowsText,
  parseNumberOptions,
  parseRows,
} from "./parsing";

const parseExamples = (samples: string, targets: string): TrainingSet<number[]> => ({
  samples: parseRows(samples, ";"),
  labels: parseRows(targets, ";"),
});

const getGradient = ({ algorithms }: LibraryWorld, sample: string, target: string): number[] =>
  getBackpropagation(algorithms.denseNetwork, parseNumbers(sample), parseNumbers(target));

Given("the dense network", function (this: LibraryWorld, table: DataTable) {
  const rows = table.rowsHash();
  this.algorithms.denseNetwork = {
    layerSizes: parseNumbers(rows["layer sizes"] ?? ""),
    hiddenActivation: rows["hidden activation"] as Activation,
    outputActivation: rows["output activation"] as OutputActivation,
    weights: parseNumbers(rows.weights ?? ""),
  };
});

Then(
  "the layers should tell {string} of {string}",
  function (this: LibraryWorld, expected: string, sample: string) {
    const outputs = getLayerOutputs(this.algorithms.denseNetwork, parseNumbers(sample));
    assert.strictEqual(getRowsText(outputs, ";"), expected);
  },
);

Then(
  "the network output for {string} should be {string}",
  function (this: LibraryWorld, sample: string, expected: string) {
    const output = getNetworkOutput(this.algorithms.denseNetwork, parseNumbers(sample));
    assert.strictEqual(getNumbersText(output), expected);
  },
);

Then(
  "the network output for {string} should fail with {string}",
  function (this: LibraryWorld, sample: string, message: string) {
    const action = (): readonly number[] =>
      getNetworkOutput(this.algorithms.denseNetwork, parseNumbers(sample));
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the network gradient for {string} and {string} should be {string}",
  function (this: LibraryWorld, sample: string, target: string, expected: string) {
    assert.strictEqual(getNumbersText(getGradient(this, sample, target)), expected);
  },
);

Then(
  "the network gradient for {string} and {string} should fail with {string}",
  function (this: LibraryWorld, sample: string, target: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getGradient(this, sample, target)),
      message,
    );
  },
);

Then(
  "the network gradient for {string} and {string} should be as steep as the cost",
  function (this: LibraryWorld, sample: string, target: string) {
    const network = this.algorithms.denseNetwork;
    const examples = parseExamples(sample, target);
    const getCost = (weights: readonly number[]): number =>
      getNetworkCost({ ...network, weights }, examples);
    assert.ok(isSteepAs(getGradient(this, sample, target), getCost, network.weights));
  },
);

const getCost = (world: LibraryWorld, samples: string, targets: string): number =>
  getNetworkCost(world.algorithms.denseNetwork, parseExamples(samples, targets));

Then(
  "the network cost of {string} with the targets {string} should be {float}",
  function (this: LibraryWorld, samples: string, targets: string, expected: number) {
    assert.strictEqual(getRoundedText(getCost(this, samples, targets)), String(expected));
  },
);

Then(
  "the network cost of {string} with the targets {string} should be below {float}",
  function (this: LibraryWorld, samples: string, targets: string, limit: number) {
    const cost = getCost(this, samples, targets);
    assert.ok(cost < limit, `${cost} is not below ${limit}`);
  },
);

const makeNetwork = ({ machineLearning }: LibraryWorld, layerSizes: string): DenseNetwork =>
  getDenseNetwork({ layerSizes: parseNumbers(layerSizes) }, machineLearning.random);

When(
  "I make a dense network with the layer sizes {string}",
  function (this: LibraryWorld, layerSizes: string) {
    this.algorithms.denseNetwork = makeNetwork(this, layerSizes);
  },
);

Then(
  "making a dense network with the layer sizes {string} should fail with {string}",
  function (this: LibraryWorld, layerSizes: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => makeNetwork(this, layerSizes)),
      message,
    );
  },
);

Then("the network weights should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getNumbersText(this.algorithms.denseNetwork.weights), expected);
});

When(
  "I train the network on {string} with the targets {string}",
  function (this: LibraryWorld, samples: string, targets: string) {
    const training = {
      network: this.algorithms.denseNetwork,
      trainingSet: parseExamples(samples, targets),
      getGradient: getBackpropagation,
    };
    const options = parseNumberOptions(this.dataFormats.options);
    const { random } = this.machineLearning;
    this.algorithms.denseNetwork = getTrainedNetwork(training, options, random);
  },
);
