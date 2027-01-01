import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getFilteredEstimates } from "@/core/inference/filtering/getFilteredEstimates";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getNumbersText, getRowsText, parseRows } from "./parsing";
import { type AlgorithmsState, getResult, getText } from "./world";

const filter = (state: AlgorithmsState, measurements: string, start: [string, string]): string => {
  const getMatrix = (name: string): number[][] => parseRows(getText(state, name), ";");
  const model = {
    transition: getMatrix("transition"),
    transitionNoise: getMatrix("transition noise"),
    measurement: getMatrix("measurement"),
    measurementNoise: getMatrix("measurement noise"),
  };
  const [mean, covariance] = start;
  const estimates = getFilteredEstimates(
    model,
    { mean: parseNumbers(mean), covariance: parseRows(covariance, ";") },
    measurements.split(";").map((text) => (text === "-" ? null : parseNumbers(text))),
  );
  return estimates
    .map(
      (estimate) => `${getNumbersText(estimate.mean)} +- ${getRowsText(estimate.covariance, ";")}`,
    )
    .join("; ");
};

Given("the Kalman model", function (this: LibraryWorld, table: DataTable) {
  for (const [name = "", matrix = ""] of table.raw()) this.algorithms.texts.set(name, matrix);
});

When(
  "I filter {string} from {string} with a covariance of {string}",
  function (this: LibraryWorld, measurements: string, mean: string, covariance: string) {
    const estimates = filter(this.algorithms, measurements, [mean, covariance]);
    this.algorithms.results.set("estimates", estimates);
  },
);

Then("the estimates should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "estimates"), expected);
});

Then(
  "filtering {string} from {string} with a covariance of {string} should fail with {string}",
  function (
    this: LibraryWorld,
    measurements: string,
    mean: string,
    covariance: string,
    message: string,
  ) {
    assert.strictEqual(
      getThrownMessage(() => filter(this.algorithms, measurements, [mean, covariance])),
      message,
    );
  },
);
