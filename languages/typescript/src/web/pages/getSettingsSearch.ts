import { getSettingFields } from "./getSettingFields.js";
import { SETTING_WORDS } from "./SETTING_WORDS.js";

/** What the fields of one setting say, as an address has it. */
const getSaid = (fields: readonly HTMLInputElement[]): string => {
  const boxes = fields.filter(({ type }) => type === "checkbox");
  const [box] = boxes;
  if (box !== undefined && !box.hasAttribute("value")) {
    return box.checked ? SETTING_WORDS.yes : SETTING_WORDS.no;
  }
  const ticked = boxes.filter(({ checked }) => checked).map(({ value }) => value);
  const number = fields.find(({ type }) => type === "number");
  return number === undefined || ticked.length > 0 ? ticked.join(",") : number.value;
};

/**
 * What an address says after its `?` once it has the settings of a form, with the rest of what
 * `search` says in it as it was.
 */
export const getSettingsSearch = (form: HTMLFormElement, search: string): string => {
  const params = new URLSearchParams(search);
  for (const name of new Set(getSettingFields(form).map((field) => field.name))) {
    params.set(name, getSaid(getSettingFields(form, name)));
  }
  return `?${params.toString().replaceAll("%2C", ",")}`;
};
