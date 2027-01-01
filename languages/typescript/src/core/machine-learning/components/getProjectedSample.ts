import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import type { PrincipalComponents } from "./PrincipalComponents.js";

/** Where the sample is along each component, measured from the middle of the samples. */
export const getProjectedSample = (
  { means, components }: PrincipalComponents,
  sample: readonly number[],
): number[] => {
  if (sample.length !== means.length) {
    throw new RangeError("sample must have as many features as the samples");
  }
  const centred = sample.map((value, feature) => value - getRequiredItem(means, feature));
  return components.map((component) => getDotProduct(component, centred));
};
