import { getChunkedItems, getRandomNumber, type Vector } from "hyway/core";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { MARGIN, SCENE } from "./constants.ts";

/** The places to visit: some by chance, then those put down by hand. */
export const getPlaces = (values: LabValues): Vector[] => {
  const random = getValuesRandom(values);
  const chanced = Array.from({ length: getNumberValue(values, "places") }, () => ({
    x: Math.round(getRandomNumber(MARGIN, SCENE.width - MARGIN, random)),
    y: Math.round(getRandomNumber(MARGIN, SCENE.height - MARGIN, random)),
  }));
  const added = getChunkedItems(getListedNumbers(values.added), 2);
  return [...chanced, ...added.map(([x = 0, y = 0]) => ({ x, y }))];
};
