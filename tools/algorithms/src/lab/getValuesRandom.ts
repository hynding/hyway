import { getSeededRandom } from "hyway/core";
import { getNumberValue } from "./getNumberValue.ts";
import type { LabValues } from "./LabValues.ts";

/** Random numbers from the setting `seed`, the same each time. */
export const getValuesRandom = (values: LabValues): (() => number) =>
  getSeededRandom(getNumberValue(values, "seed"));
