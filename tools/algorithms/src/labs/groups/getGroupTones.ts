import { getNumberedTone } from "../../lab/getNumberedTone.ts";
import type { Tone } from "../../lab/Tone.ts";
import { MAX_GROUPS } from "./constants.ts";

/**
 * The colour of each sample by its group: one for each of the largest groups, as far as there are
 * colours, and none for a group smaller than `leastSize` or for a sample in no group.
 */
export const getGroupTones = (groups: readonly (number | null)[], leastSize = 1): Tone[] => {
  const sizes = new Map<number, number>();
  for (const group of groups) {
    if (group !== null) sizes.set(group, (sizes.get(group) ?? 0) + 1);
  }
  // By number, so that a group keeps its colour as long as the ones before it stay.
  const coloured = [...sizes]
    .filter(([, size]) => size >= leastSize)
    .sort(([, size], [, otherSize]) => otherSize - size)
    .slice(0, MAX_GROUPS)
    .map(([group]) => group)
    .sort((group, other) => group - other);
  return groups.map((group) => {
    const place = group === null ? -1 : coloured.indexOf(group);
    return place === -1 ? "muted" : getNumberedTone(place);
  });
};
