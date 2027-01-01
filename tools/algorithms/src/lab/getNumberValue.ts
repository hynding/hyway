import type { LabValues } from "./LabValues.ts";

/** What a range is set to. */
export const getNumberValue = (values: LabValues, id: string): number => {
  const value = Number(values[id]);
  if (Number.isNaN(value)) throw new RangeError(`the setting "${id}" is not a number`);
  return value;
};
