import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import type { GaussianPart } from "@/core/inference/mixtures/GaussianPart";
import { getGaussianMixture } from "@/core/inference/mixtures/getGaussianMixture";
import { getMixtureProbabilities } from "@/core/inference/mixtures/getMixtureProbabilities";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getNumbersText, getRowsText, parseNumberOptions, parseRows } from "./parsing";

const findMixture = (world: LibraryWorld, samples: string): readonly GaussianPart[] => {
  const { partCount = 1, ...rest } = parseNumberOptions(world.dataFormats.options);
  const { random } = world.machineLearning;
  return getGaussianMixture(parseRows(samples, ";"), { partCount, ...rest }, random).parts;
};

When("I find a Gaussian mixture of {string}", function (this: LibraryWorld, samples: string) {
  this.algorithms.parts = findMixture(this, samples);
});

Then("the shares should be {string}", function (this: LibraryWorld, expected: string) {
  const shares = this.algorithms.parts.map(({ share }) => share);
  assert.strictEqual(getNumbersText(shares), expected);
});

Then("the means of the parts should be {string}", function (this: LibraryWorld, expected: string) {
  const means = this.algorithms.parts.map(({ mean }) => mean);
  assert.strictEqual(getRowsText(means, ";"), expected);
});

Then(
  "the covariances of the parts should be {string}",
  function (this: LibraryWorld, expected: string) {
    const covariances = this.algorithms.parts.map(({ covariance }) => covariance.flat());
    assert.strictEqual(getRowsText(covariances, ";"), expected);
  },
);

Then(
  "the sample {string} should belong to the parts by {string}",
  function (this: LibraryWorld, sample: string, expected: string) {
    const shares = getMixtureProbabilities(this.algorithms.parts, parseNumbers(sample));
    assert.strictEqual(getNumbersText(shares), expected);
  },
);

Then(
  "finding a Gaussian mixture of {string} should fail with {string}",
  function (this: LibraryWorld, samples: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => findMixture(this, samples)),
      message,
    );
  },
);

Then(
  "telling where the sample {string} belongs should fail with {string}",
  function (this: LibraryWorld, sample: string, message: string) {
    const action = (): number[] =>
      getMixtureProbabilities(this.algorithms.parts, parseNumbers(sample));
    assert.strictEqual(getThrownMessage(action), message);
  },
);
