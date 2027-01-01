import { assertBetween } from "../../assertions/assertBetween.js";
import { getLabelIndices } from "../getLabelIndices.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { AssociationOptions } from "./AssociationOptions.js";
import type { AssociationRule } from "./AssociationRule.js";
import { getFrequentPlaces } from "./getFrequentPlaces.js";

const DEFAULT_MIN_SUPPORT = 0.1;
const DEFAULT_MIN_CONFIDENCE = 0.5;

interface Parting {
  readonly given: readonly number[];
  readonly implied: readonly number[];
}

/** Every way to part the items in two, neither empty: each next item doubles the ways. */
const getPartings = (places: readonly number[]): Parting[] => {
  const ways = places.reduce<readonly Parting[]>(
    (partings, place) => [
      ...partings.map(({ given, implied }) => ({ given, implied: [...implied, place] })),
      ...partings.map(({ given, implied }) => ({ given: [...given, place], implied })),
    ],
    [{ given: [], implied: [] }],
  );
  // The first way gives nothing, and the last implies nothing.
  return ways.slice(1, -1);
};

/**
 * Which items go with which: the rules that hold in a `minSupport` share of the baskets or more, and
 * in a `minConfidence` share or more of those with the given items. In the order of the item sets
 * they come from, as `getFrequentItemSets` gives them.
 */
export const getAssociationRules = <Item>(
  baskets: readonly (readonly Item[])[],
  {
    minSupport = DEFAULT_MIN_SUPPORT,
    minConfidence = DEFAULT_MIN_CONFIDENCE,
  }: AssociationOptions = {},
): AssociationRule<Item>[] => {
  assertBetween(minConfidence, [0, 1], "min confidence");
  const { distinct } = getLabelIndices(baskets.flat());
  const sets = getFrequentPlaces(baskets, minSupport);
  const counts = new Map(sets.map(({ places, baskets: held }) => [places.join(","), held.length]));
  // Every part of a frequent set is frequent, so its count is there.
  const getCount = (places: readonly number[]): number => counts.get(places.join(",")) ?? 0;
  const getItems = (places: readonly number[]): Item[] =>
    places.map((place) => getRequiredItem(distinct, place));
  const rules = sets.flatMap(({ places, baskets: held }) =>
    getPartings(places).map(({ given, implied }) => {
      const confidence = held.length / getCount(given);
      return {
        given: getItems(given),
        implied: getItems(implied),
        support: held.length / baskets.length,
        confidence,
        lift: (confidence * baskets.length) / getCount(implied),
      };
    }),
  );
  return rules.filter(({ confidence }) => confidence >= minConfidence);
};
