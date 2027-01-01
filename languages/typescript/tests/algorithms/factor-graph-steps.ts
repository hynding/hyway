import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getPosterior } from "@/core/inference/bayes/getPosterior";
import { getBeliefs } from "@/core/inference/factor-graphs/getBeliefs";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getNumbersText, getRowsText, parseNumberOptions } from "./parsing";
import { getResult } from "./world";

const propagate = ({ algorithms, dataFormats }: LibraryWorld): void => {
  const { stateCounts, factors } = algorithms;
  const { probabilities, isSettled } = getBeliefs(
    { stateCounts, factors },
    parseNumberOptions(dataFormats.options),
  );
  algorithms.results.set("beliefs", getRowsText(probabilities, ";"));
  algorithms.results.set("settled", String(isSettled));
};

Given("variables with {string} states", function (this: LibraryWorld, stateCounts: string) {
  this.algorithms.stateCounts = parseNumbers(stateCounts);
});

Given("the factors", function (this: LibraryWorld, table: DataTable) {
  this.algorithms.factors = table.rows().map(([variables = "", weights = ""]) => ({
    variables: parseNumbers(variables),
    weights: parseNumbers(weights),
  }));
});

When("I propagate beliefs", function (this: LibraryWorld) {
  propagate(this);
});

Then("the beliefs should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "beliefs"), expected);
});

Then("the beliefs should be settled", function (this: LibraryWorld) {
  assert.strictEqual(getResult(this.algorithms, "settled"), "true");
});

Then("the beliefs should not be settled", function (this: LibraryWorld) {
  assert.strictEqual(getResult(this.algorithms, "settled"), "false");
});

Then(
  "propagating beliefs should fail with {string}",
  function (this: LibraryWorld, message: string) {
    const action = (): void => {
      propagate(this);
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the posterior of {string} after {string} should be {string}",
  function (this: LibraryWorld, priors: string, likelihoods: string, expected: string) {
    const posterior = getPosterior(parseNumbers(priors), parseNumbers(likelihoods));
    assert.strictEqual(posterior === null ? "none" : getNumbersText(posterior), expected);
  },
);

Then(
  "the posterior of {string} after {string} should fail with {string}",
  function (this: LibraryWorld, priors: string, likelihoods: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getPosterior(parseNumbers(priors), parseNumbers(likelihoods))),
      message,
    );
  },
);
