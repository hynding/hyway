import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { LEARNERS } from "./learners";
import { getRowsText, parseNumberOptions, parseRows } from "./parsing";
import { getResult } from "./world";

const learn = (world: LibraryWorld, method: string, text: string): void => {
  const learner = LEARNERS[method];
  if (learner === undefined) throw new Error(`unknown method "${method}"`);
  const { samples, labels } = world.machineLearning;
  const learnt = learner({ samples, labels }, parseNumberOptions(world.dataFormats.options));
  const toPredict = parseRows(text, ";");
  const { getProbabilities } = learnt;
  const probabilities = getProbabilities === undefined ? [] : toPredict.map(getProbabilities);
  world.algorithms.results = new Map([
    ["predictions", toPredict.map(learnt.predict).join(";")],
    ["probabilities", getRowsText(probabilities, ";")],
    ["model", learnt.model ?? "not told"],
  ]);
};

When(
  "I learn by {string} and predict {string}",
  function (this: LibraryWorld, method: string, samples: string) {
    learn(this, method, samples);
  },
);

Then("the predictions should be {string}", function (this: LibraryWorld, predictions: string) {
  assert.strictEqual(getResult(this.algorithms, "predictions"), predictions);
});

Then("the probabilities should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "probabilities"), expected);
});

Then("the model should be {string}", function (this: LibraryWorld, model: string) {
  assert.strictEqual(getResult(this.algorithms, "model"), model);
});

Then(
  "learning by {string} should fail with {string}",
  function (this: LibraryWorld, method: string, message: string) {
    const sample = this.machineLearning.samples[0] ?? parseNumbers("0");
    const action = (): void => {
      learn(this, method, sample.join(","));
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "learning by {string} and predicting {string} should fail with {string}",
  function (this: LibraryWorld, method: string, samples: string, message: string) {
    const action = (): void => {
      learn(this, method, samples);
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);
