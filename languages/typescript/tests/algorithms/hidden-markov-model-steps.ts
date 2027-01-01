import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getBaumWelch } from "@/core/inference/hidden-markov-models/getBaumWelch";
import { getLikeliestStates } from "@/core/inference/hidden-markov-models/getLikeliestStates";
import { getStateProbabilities } from "@/core/inference/hidden-markov-models/getStateProbabilities";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getRoundedText, getRowsText, parseNumberOptions, parseRows } from "./parsing";
import { getResult } from "./world";

const learnModel = (world: LibraryWorld, sequences: string): void => {
  const { algorithms, dataFormats } = world;
  const { model, isSettled } = getBaumWelch(
    algorithms.hiddenMarkovModel,
    parseRows(sequences, ";"),
    parseNumberOptions(dataFormats.options),
  );
  algorithms.hiddenMarkovModel = model;
  algorithms.results.set("settled", String(isSettled));
};

Given("the hidden Markov model", function (this: LibraryWorld, table: DataTable) {
  const { start = "", transitions = "", emissions = "" } = table.rowsHash();
  this.algorithms.hiddenMarkovModel = {
    start: parseNumbers(start),
    transitions: parseRows(transitions, ";"),
    emissions: parseRows(emissions, ";"),
  };
});

Then(
  "the likeliest states behind {string} should be {string}",
  function (this: LibraryWorld, observations: string, expected: string) {
    const states = getLikeliestStates(
      this.algorithms.hiddenMarkovModel,
      parseNumbers(observations),
    );
    assert.strictEqual(states?.join(",") ?? "none", expected);
  },
);

When(
  "I find the state probabilities behind {string}",
  function (this: LibraryWorld, observations: string) {
    const found = getStateProbabilities(
      this.algorithms.hiddenMarkovModel,
      parseNumbers(observations),
    );
    const { results } = this.algorithms;
    results.set("chances", found === null ? "none" : getRowsText(found.probabilities, ";"));
    results.set("log likelihood", getRoundedText(found?.logLikelihood ?? -Infinity));
  },
);

Then("the chances should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "chances"), expected);
});

Then("the log likelihood should be {float}", function (this: LibraryWorld, expected: number) {
  assert.strictEqual(getResult(this.algorithms, "log likelihood"), String(expected));
});

When(
  "I learn a hidden Markov model from {string}",
  function (this: LibraryWorld, sequences: string) {
    learnModel(this, sequences);
  },
);

Then("the learnt transitions should be {string}", function (this: LibraryWorld, expected: string) {
  const { transitions } = this.algorithms.hiddenMarkovModel;
  assert.strictEqual(getRowsText(transitions, ";"), expected);
});

Then("the learnt model should be settled", function (this: LibraryWorld) {
  assert.strictEqual(getResult(this.algorithms, "settled"), "true");
});

Then("the learnt model should not be settled", function (this: LibraryWorld) {
  assert.strictEqual(getResult(this.algorithms, "settled"), "false");
});

Then(
  "learning a hidden Markov model from {string} should fail with {string}",
  function (this: LibraryWorld, sequences: string, message: string) {
    const action = (): void => {
      learnModel(this, sequences);
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);
