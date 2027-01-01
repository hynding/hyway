import { getShareImpurity } from "./getShareImpurity.js";
import type { SplitSweep } from "./SplitSweep.js";

/**
 * A sweep that measures Gini impurity. `tallies` holds the weight of each label of the node, and
 * `getSample` gives the label and weight of one of its samples.
 */
export const getGiniSweep = <Label>(
  tallies: ReadonlyMap<Label, number>,
  getSample: (index: number) => { label: Label; weight: number },
): SplitSweep => {
  const above = new Map(tallies);
  const below = new Map([...tallies.keys()].map((label) => [label, 0]));
  const total = [...tallies.values()].reduce((sum, weight) => sum + weight, 0);
  let totalBelow = 0;
  return {
    moveBelow: (index) => {
      const { label, weight } = getSample(index);
      above.set(label, (above.get(label) ?? 0) - weight);
      below.set(label, (below.get(label) ?? 0) + weight);
      totalBelow += weight;
    },
    getImpurity: () => {
      const totalAbove = total - totalBelow;
      const mixedBelow = totalBelow * getShareImpurity(below.values(), totalBelow);
      const mixedAbove = totalAbove * getShareImpurity(above.values(), totalAbove);
      return (mixedBelow + mixedAbove) / total;
    },
  };
};
