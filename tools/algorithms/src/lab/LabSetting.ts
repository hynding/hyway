import type { LabValues } from "./LabValues.ts";

interface SettingBase {
  /** The name it has in an address. */
  readonly id: string;
  /** What it is set to at first. */
  readonly start: string;
}

interface ShownSetting extends SettingBase {
  readonly label: string;
  /** Whether it has a say beside what the other settings are set to. Left out, it always has. */
  readonly isUsed?: (values: LabValues) => boolean;
}

interface ChoiceSetting extends ShownSetting {
  readonly kind: "choice";
  readonly choices: readonly (readonly [value: string, label: string])[];
}

interface RangeSetting extends ShownSetting {
  readonly kind: "range";
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** Something put down by pressing the scene, kept in the address and not shown among the settings. */
interface DrawnSetting extends SettingBase {
  readonly kind: "drawn";
  /** What a drawing looks like; one that looks otherwise is left out. */
  readonly pattern: RegExp;
}

/** Something about a lab that can be changed. */
export type LabSetting = ChoiceSetting | RangeSetting | DrawnSetting;
