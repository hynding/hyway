import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import type { LinearModel } from "./LinearModel.js";

/** What the model makes of the sample: its features, each times its weight, and the bias added up. */
export const getLinearPrediction = (
  { weights, bias }: LinearModel,
  sample: readonly number[],
): number => getDotProduct(weights, sample) + bias;
