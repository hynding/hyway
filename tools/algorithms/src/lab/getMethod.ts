import type { LabMethod } from "./LabMethod.ts";
import type { LabValues } from "./LabValues.ts";

/** The method that the setting `method` names. */
export const getMethod = <Method extends LabMethod>(
  methods: Readonly<Record<string, Method>>,
  { method = "" }: LabValues,
): Method => {
  const chosen = methods[method];
  if (chosen === undefined) throw new RangeError(`there is no method "${method}"`);
  return chosen;
};
