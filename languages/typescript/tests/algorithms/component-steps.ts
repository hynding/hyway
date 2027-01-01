import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { getNonnegativeFactors } from "@/core/machine-learning/components/getNonnegativeFactors";
import { getPrincipalComponents } from "@/core/machine-learning/components/getPrincipalComponents";
import { getProjectedSample } from "@/core/machine-learning/components/getProjectedSample";
import type { NonnegativeFactors } from "@/core/machine-learning/components/NonnegativeFactors";
import type { PrincipalComponents } from "@/core/machine-learning/components/PrincipalComponents";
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

/** How close to nothing a seeded factorization has to come. */
const NEARNESS = 0.01;

const findComponents = (samples: string, componentCount: number): PrincipalComponents =>
  getPrincipalComponents(parseRows(samples, ";"), componentCount);

const findFactors = (world: LibraryWorld, matrix: string): NonnegativeFactors => {
  const { partCount = 1, ...rest } = parseNumberOptions(world.dataFormats.options);
  const random = world.machineLearning.random;
  return getNonnegativeFactors(parseRows(matrix, ";"), { partCount, ...rest }, random);
};

const getFoundComponents = ({ algorithms }: LibraryWorld): PrincipalComponents => {
  if (algorithms.components === null) throw new Error("no components: add a step that finds them");
  return algorithms.components;
};

When(
  "I find {int} principal components of {string}",
  function (this: LibraryWorld, componentCount: number, samples: string) {
    const found = findComponents(samples, componentCount);
    this.algorithms.components = found;
    this.algorithms.results = new Map([
      ["means", getNumbersText(found.means)],
      ["components", getRowsText(found.components, ";")],
      ["variances", getNumbersText(found.variances)],
    ]);
  },
);

Then(
  /^the (means|components|variances|weights|parts) should be "([^"]*)"$/,
  function (this: LibraryWorld, name: string, expected: string) {
    assert.strictEqual(getResult(this.algorithms, name), expected);
  },
);

Then(
  "the sample {string} should be projected to {string}",
  function (this: LibraryWorld, sample: string, expected: string) {
    const projected = getProjectedSample(getFoundComponents(this), parseNumbers(sample));
    assert.strictEqual(getNumbersText(projected), expected);
  },
);

Then(
  "projecting the sample {string} should fail with {string}",
  function (this: LibraryWorld, sample: string, message: string) {
    const action = (): number[] =>
      getProjectedSample(getFoundComponents(this), parseNumbers(sample));
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "finding {int} principal components of {string} should fail with {string}",
  function (this: LibraryWorld, componentCount: number, samples: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => findComponents(samples, componentCount)),
      message,
    );
  },
);

When("I find the non-negative factors of {string}", function (this: LibraryWorld, matrix: string) {
  const { weights, parts, cost } = findFactors(this, matrix);
  this.algorithms.results = new Map([
    ["weights", getRowsText(weights, ";")],
    ["parts", getRowsText(parts, ";")],
    ["cost", getRoundedText(cost)],
  ]);
});

Then("the factors should cost {float}", function (this: LibraryWorld, cost: number) {
  assert.strictEqual(getResult(this.algorithms, "cost"), String(cost));
});

Then("the factors should cost about 0", function (this: LibraryWorld) {
  assert.ok(Number(getResult(this.algorithms, "cost")) < NEARNESS);
});

Then(
  "finding the non-negative factors of {string} should fail with {string}",
  function (this: LibraryWorld, matrix: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => findFactors(this, matrix)),
      message,
    );
  },
);
