import type { HywayField } from "../../HywayField.js";
import type { HywayPageSetting } from "../../HywayPageSetting.js";

/**
 * How a page asks for one `option`: a `number` in a field, one that a box beside it says there is
 * none of (`optional`), a `box` for a yes or no, or one box for each of the `words` of a choice.
 */
export interface HywaySettingField {
  readonly setting: HywayPageSetting;
  readonly option: HywayField;
  readonly kind: "number" | "optional" | "box" | "words";
  readonly words: readonly HywayField[];
}
