import { getRequiredItem } from "../data-structures/arrays/getRequiredItem.js";
import { assertTarget } from "./assertTarget.js";

/** How far each output is above its target. */
export const getOutputErrors = (
  outputs: readonly number[],
  target: readonly number[],
): number[] => {
  assertTarget(outputs, target);
  return outputs.map((output, index) => output - getRequiredItem(target, index));
};
