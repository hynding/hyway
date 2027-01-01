import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDecisionTreePrediction } from "../decision-trees/getDecisionTreePrediction.js";
import type { AdaBoost } from "./AdaBoost.js";

/** The label whose trees have the largest say together, the first voted for of equals. */
export const getAdaBoostPrediction = <Label>(
  { voters }: AdaBoost<Label>,
  sample: readonly number[],
): Label => {
  const says = new Map<Label, number>();
  for (const { tree, say } of voters) {
    const label = getDecisionTreePrediction(tree, sample);
    says.set(label, (says.get(label) ?? 0) + say);
  }
  return getRequiredItem([...says.keys()], getHighestIndex([...says.values()]) ?? 0);
};
