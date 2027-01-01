import type { LabSetting } from "./LabSetting.ts";
import type { LabValues } from "./LabValues.ts";

/** Whether a setting can be set to `value`. */
const isFitting = (setting: LabSetting, value: string): boolean => {
  if (setting.kind === "drawn") return setting.pattern.test(value);
  if (setting.kind === "choice") return setting.choices.some(([choice]) => choice === value);
  const number = Number(value);
  return value !== "" && number >= setting.min && number <= setting.max;
};

/** Every setting with what `given` says of it, or its start where that says nothing it can be. */
export const getCheckedValues = (
  settings: readonly LabSetting[],
  given: Readonly<Record<string, string | undefined>>,
): LabValues =>
  Object.fromEntries(
    settings.map((setting) => {
      const value = given[setting.id];
      const isGiven = value !== undefined && isFitting(setting, value);
      return [setting.id, isGiven ? value : setting.start];
    }),
  );
