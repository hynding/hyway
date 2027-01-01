import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { getNearestNeighbourPrediction } from "@/core/machine-learning/nearest-neighbours/getNearestNeighbourPrediction";
import type { TrainingSet } from "@/core/machine-learning/TrainingSet";
import { getEuclideanDistance } from "@/core/math/geometry/getEuclideanDistance";
import { getPointBetween } from "@/core/math/geometry/getPointBetween";
import { getGrowingMap } from "@/core/neural-networks/growing-maps/getGrowingMap";
import type { MapNode } from "@/core/neural-networks/growing-maps/MapNode";
import { getVectorQuantization } from "@/core/neural-networks/vector-quantization/getVectorQuantization";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getNumbersText, parseNumberOptions, parseRows } from "./parsing";

const learnPrototypes = ({ machineLearning, dataFormats }: LibraryWorld): TrainingSet<string> => {
  const { samples, labels, random } = machineLearning;
  return getVectorQuantization(
    { samples, labels },
    parseNumberOptions(dataFormats.options),
    random,
  );
};

const growMap = ({ machineLearning, dataFormats }: LibraryWorld, samples: string): MapNode[] => {
  const options = parseNumberOptions(dataFormats.options);
  return getGrowingMap(parseRows(samples, ";"), options, machineLearning.random);
};

When("I learn prototypes", function (this: LibraryWorld) {
  this.algorithms.prototypes = learnPrototypes(this);
});

Then("the prototypes should be {string}", function (this: LibraryWorld, expected: string) {
  const { samples, labels } = this.algorithms.prototypes;
  const texts = samples.map((sample, index) => `${labels[index]} ${getNumbersText(sample)}`);
  assert.strictEqual(texts.join(";"), expected);
});

Then(
  "the prototypes should give {string} for {string}",
  function (this: LibraryWorld, expected: string, samples: string) {
    const predictions = parseRows(samples, ";").map((sample) =>
      getNearestNeighbourPrediction(this.algorithms.prototypes, sample, 1),
    );
    assert.strictEqual(predictions.join(";"), expected);
  },
);

Then(
  "learning prototypes should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => learnPrototypes(this)),
      message,
    );
  },
);

When("I grow a map over {string}", function (this: LibraryWorld, samples: string) {
  this.algorithms.mapNodes = growMap(this, samples);
});

Then("the map should be {string}", function (this: LibraryWorld, expected: string) {
  const texts = this.algorithms.mapNodes.map(
    ({ place, weights }) => `${place.x},${place.y} ${getNumbersText(weights)}`,
  );
  assert.strictEqual(texts.join(";"), expected);
});

Then("the map should have {int} nodes", function (this: LibraryWorld, count: number) {
  assert.strictEqual(this.algorithms.mapNodes.length, count);
});

Then("the map should have more than {int} nodes", function (this: LibraryWorld, count: number) {
  assert.ok(this.algorithms.mapNodes.length > count);
});

Then(
  "every sample of {string} should be less than {float} from a node",
  function (this: LibraryWorld, samples: string, limit: number) {
    for (const sample of parseRows(samples, ";")) {
      const isNear = ({ weights }: MapNode): boolean =>
        getEuclideanDistance(weights, sample) < limit;
      assert.ok(this.algorithms.mapNodes.some(isNear), `no node is near ${getNumbersText(sample)}`);
    }
  },
);

Then(
  "growing a map over {string} should fail with {string}",
  function (this: LibraryWorld, samples: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => growMap(this, samples)),
      message,
    );
  },
);

Then(
  "the point {float} of the way from {string} to {string} should be {string}",
  function (this: LibraryWorld, share: number, point: string, other: string, expected: string) {
    const between = getPointBetween(parseNumbers(point), parseNumbers(other), share);
    assert.strictEqual(getNumbersText(between), expected);
  },
);

Then(
  "the point {float} of the way from {string} to {string} should fail with {string}",
  function (this: LibraryWorld, share: number, point: string, other: string, message: string) {
    const action = (): number[] => getPointBetween(parseNumbers(point), parseNumbers(other), share);
    assert.strictEqual(getThrownMessage(action), message);
  },
);
