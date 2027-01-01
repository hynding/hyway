import { assertBetween } from "../../assertions/assertBetween.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import { getLinearSolution } from "../../math/linear-algebra/getLinearSolution.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import { getMean } from "../../math/statistics/getMean.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { LinearModel } from "./LinearModel.js";

const getCentred = (values: readonly number[]): { mean: number; centred: number[] } => {
  const mean = getMean(values);
  return { mean, centred: values.map((value) => value - mean) };
};

/**
 * Linear regression: the model with the least squared error on the training set, solved for at once.
 * A `ridge` above 0 keeps the weights small (ridge regression), which helps when features tell nearly
 * the same. Throws a RangeError when they tell exactly the same and there is no ridge.
 */
export const getLinearRegression = (trainingSet: TrainingSet<number>, ridge = 0): LinearModel => {
  getTrainingFeatureCount(trainingSet);
  assertBetween(ridge, [0, Infinity], "ridge");
  // Around the means the bias drops out, so the ridge does not pull on it.
  const features = getTransposedMatrix(trainingSet.samples).map(getCentred);
  const labels = getCentred(trainingSet.labels);
  const products = features.map(({ centred }, row) =>
    features.map(
      (other, column) => getDotProduct(centred, other.centred) + (row === column ? ridge : 0),
    ),
  );
  const constants = features.map(({ centred }) => getDotProduct(centred, labels.centred));
  const weights = getLinearSolution(products, constants);
  if (weights === null) {
    throw new RangeError("the features depend on one another: give a ridge above 0");
  }
  const bias = features.reduce(
    (rest, { mean }, feature) => rest - mean * getRequiredItem(weights, feature),
    labels.mean,
  );
  return { weights, bias };
};
