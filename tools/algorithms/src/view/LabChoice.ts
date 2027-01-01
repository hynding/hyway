import type { LabValues } from "../lab/LabValues.ts";

/** What an address asks for. */
export interface LabChoice {
  /** The id of a lab, or nothing. */
  readonly id: string;
  /** What it says of the lab's settings, whether they can be so or not. */
  readonly values: LabValues;
  /** The step to show, or null for the last. */
  readonly step: number | null;
}
