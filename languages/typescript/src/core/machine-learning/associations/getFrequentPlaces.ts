import { assertBetween } from "../../assertions/assertBetween.js";
import { assertPositive } from "../../assertions/assertPositive.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getLabelIndices } from "../getLabelIndices.js";
import type { FrequentPlaces } from "./FrequentPlaces.js";

const getKey = (places: readonly number[]): string => places.join(",");

/** The baskets that each item is in. */
const getHoldingBaskets = (baskets: readonly (readonly unknown[])[]): FrequentPlaces[] => {
  const { distinct, indices } = getLabelIndices(baskets.flat());
  const holding = distinct.map((): number[] => []);
  let next = 0;
  baskets.forEach((basket, index) => {
    const places = new Set(indices.slice(next, next + basket.length));
    for (const place of places) getRequiredItem(holding, place).push(index);
    next += basket.length;
  });
  return holding.map((held, place) => ({ places: [place], baskets: held }));
};

/** The two sets as one, when they differ in their last item only and each part of it is known. */
const getJoinedSet = (
  first: FrequentPlaces,
  second: FrequentPlaces,
  known: ReadonlySet<string>,
): FrequentPlaces | null => {
  const shared = first.places.slice(0, -1);
  if (!shared.every((place, index) => place === second.places[index])) return null;
  const places = [...first.places, ...second.places.slice(-1)];
  const isPossible = shared.every((left) =>
    known.has(getKey(places.filter((place) => place !== left))),
  );
  if (!isPossible) return null;
  const held = new Set(second.baskets);
  return { places, baskets: first.baskets.filter((basket) => held.has(basket)) };
};

/**
 * The sets of items in a `minSupport` share of the baskets or more, the smallest sets first
 * (Apriori): a set is only looked at when every set with one item fewer is frequent.
 */
export const getFrequentPlaces = (
  baskets: readonly (readonly unknown[])[],
  minSupport: number,
): FrequentPlaces[] => {
  assertPositive(minSupport, "min support");
  assertBetween(minSupport, [0, 1], "min support");
  const isFrequent = (set: FrequentPlaces): boolean =>
    set.baskets.length / baskets.length >= minSupport;
  const found: FrequentPlaces[] = [];
  let sets = getHoldingBaskets(baskets).filter(isFrequent);
  while (sets.length > 0) {
    found.push(...sets);
    const known = new Set(sets.map(({ places }) => getKey(places)));
    const joined = sets.flatMap((first, index) =>
      sets.slice(index + 1).flatMap((second) => getJoinedSet(first, second, known) ?? []),
    );
    sets = joined.filter(isFrequent);
  }
  return found;
};
