import type { Lab } from "../lab/Lab.ts";
import type { LabValues } from "../lab/LabValues.ts";

/** The address of a lab as it is set, which says only what differs from how the lab starts. */
export const getLabHash = (
  { id, settings }: Lab,
  values: LabValues,
  step: number | null = null,
): string => {
  const search = new URLSearchParams();
  for (const setting of settings) {
    const value = values[setting.id];
    if (value !== undefined && value !== setting.start) search.set(setting.id, value);
  }
  if (step !== null) search.set("step", step.toString());
  return search.size === 0 ? `#${id}` : `#${id}?${search.toString()}`;
};
