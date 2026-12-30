import { getSettingFields } from "./getSettingFields.js";
import { SETTING_WORDS } from "./SETTING_WORDS.js";

/** Puts what an address says of a setting in one of its fields. */
const fillField = (field: HTMLInputElement, said: string): void => {
  if (field.type !== "checkbox") {
    if (said !== SETTING_WORDS.none) field.value = said;
    return;
  }
  const isYesOrNo = !field.hasAttribute("value");
  field.checked = isYesOrNo ? said === SETTING_WORDS.yes : said.split(",").includes(field.value);
};

/**
 * Fills a form of settings with what an address says after its `?`, and gives whether it says
 * anything of them. What it says nothing of stays as it is.
 */
export const fillSettings = (form: HTMLFormElement, search: string): boolean => {
  const params = new URLSearchParams(search);
  const said = getSettingFields(form).filter(({ name }) => params.has(name));
  for (const field of said) fillField(field, params.get(field.name) ?? "");
  return said.length > 0;
};
