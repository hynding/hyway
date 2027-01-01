import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import type { Activation } from "@/core/neural-networks/Activation";
import { getTrainedNetwork } from "@/core/neural-networks/getTrainedNetwork";
import { getRecurrentBackpropagation } from "@/core/neural-networks/recurrent-networks/getRecurrentBackpropagation";
import { getRecurrentNetwork } from "@/core/neural-networks/recurrent-networks/getRecurrentNetwork";
import { getSettledState } from "@/core/neural-networks/recurrent-networks/getSettledState";
import type { RecurrentNetwork } from "@/core/neural-networks/recurrent-networks/RecurrentNetwork";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { isSteepAs } from "./isSteepAs";
import { getNumbersText, parseNumberOptions, parseRows } from "./parsing";

/** How near to its target an output has to come. */
const NEARNESS = 0.1;

const getOutputs = (network: RecurrentNetwork, sample: readonly number[]): readonly number[] =>
  getSettledState(network, sample).values.slice(-network.outputCount);

Given("the recurrent network", function (this: LibraryWorld, table: DataTable) {
  const rows = table.rowsHash();
  this.algorithms.recurrentNetwork = {
    inputCount: Number(rows["input count"]),
    hiddenCount: Number(rows["hidden count"] ?? 0),
    outputCount: Number(rows["output count"]),
    activation: rows.activation as Activation,
    weights: parseNumbers(rows.weights ?? ""),
  };
});

When(
  "I make a recurrent network with {int} inputs, {int} hidden neurons and {int} output(s)",
  function (this: LibraryWorld, inputCount: number, hiddenCount: number, outputCount: number) {
    const options = { inputCount, hiddenCount, outputCount };
    const { random } = this.machineLearning;
    this.algorithms.recurrentNetwork = getRecurrentNetwork(options, random);
  },
);

Then(
  "the network should settle at {string} for {string}",
  function (this: LibraryWorld, expected: string, sample: string) {
    const state = getSettledState(this.algorithms.recurrentNetwork, parseNumbers(sample));
    assert.strictEqual(getNumbersText(state.values), expected);
    assert.ok(state.isSettled);
  },
);

Then("the network should not settle for {string}", function (this: LibraryWorld, sample: string) {
  const state = getSettledState(this.algorithms.recurrentNetwork, parseNumbers(sample));
  assert.ok(!state.isSettled);
});

Then(
  "settling for {string} should fail with {string}",
  function (this: LibraryWorld, sample: string, message: string) {
    const network = this.algorithms.recurrentNetwork;
    assert.strictEqual(
      getThrownMessage(() => getSettledState(network, parseNumbers(sample))),
      message,
    );
  },
);

Then("the recurrent weights should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getNumbersText(this.algorithms.recurrentNetwork.weights), expected);
});

Then(
  "the recurrent gradient for {string} and {string} should be as steep as the cost",
  function (this: LibraryWorld, sampleText: string, targetText: string) {
    const network = this.algorithms.recurrentNetwork;
    const [sample, target] = [parseNumbers(sampleText), parseNumbers(targetText)];
    const getCost = (weights: readonly number[]): number =>
      getOutputs({ ...network, weights }, sample).reduce(
        (cost, output, index) => cost + (output - getRequiredItem(target, index)) ** 2 / 2,
        0,
      );
    const gradient = getRecurrentBackpropagation(network, sample, target);
    assert.ok(isSteepAs(gradient, getCost, network.weights));
  },
);

When(
  "I train the recurrent network on {string} with the targets {string}",
  function (this: LibraryWorld, samples: string, targets: string) {
    const training = {
      network: this.algorithms.recurrentNetwork,
      trainingSet: { samples: parseRows(samples, ";"), labels: parseRows(targets, ";") },
      getGradient: getRecurrentBackpropagation,
    };
    const options = parseNumberOptions(this.dataFormats.options);
    const { random } = this.machineLearning;
    this.algorithms.recurrentNetwork = getTrainedNetwork(training, options, random);
  },
);

Then(
  "the recurrent network should tell about {string} of {string}",
  function (this: LibraryWorld, targets: string, samples: string) {
    const expected = parseRows(targets, ";").flat();
    const network = this.algorithms.recurrentNetwork;
    const outputs = parseRows(samples, ";").flatMap((sample) => getOutputs(network, sample));
    outputs.forEach((output, index) => {
      const error = Math.abs(output - getRequiredItem(expected, index));
      assert.ok(error < NEARNESS, `${getNumbersText(outputs)} is not about ${targets}`);
    });
  },
);
