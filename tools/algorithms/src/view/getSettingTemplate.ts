import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import type { LabSetting } from "../lab/LabSetting.ts";

/**
 * The control of a setting, set to `value`, or null for one that is drawn on the scene. The value of
 * a range is no `output`, which would take the label away from the control.
 */
export const getSettingTemplate = (setting: LabSetting, value: string): NodeTemplate | null => {
  if (setting.kind === "drawn") return null;
  const { id, label } = setting;
  if (setting.kind === "choice") {
    const options = setting.choices.map(([choice, name]): NodeTemplate => [
      "option",
      { value: choice, selected: choice === value },
      name,
    ]);
    return ["label", label, ["select", { name: id }, options]];
  }
  const { min, max, step } = setting;
  return [
    "label",
    ["span", label, " ", ["span", { className: "setting-value" }, value]],
    ["input", { type: "range", name: id, min, max, step, value }],
  ];
};
