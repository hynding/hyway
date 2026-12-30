import type { PageSettings } from "./PageSettings.js";
import { getSettingFields } from "./getSettingFields.js";
import { SettingsForm } from "./SettingsForm.js";
import { SETTING_WORDS } from "./SETTING_WORDS.js";

type Row = ReturnType<NonNullable<PageSettings["rows"]>[string]>;

const showRow = (field: HTMLInputElement, { isShown = true, max, label }: Row): void => {
  const row = field.closest("label");
  if (row !== null) row.hidden = !isShown;
  const text = row?.querySelector("span");
  if (text && label !== undefined) text.textContent = label;
  if (max === undefined) return;
  field.max = String(max);
  if (field.valueAsNumber > max) field.value = String(max);
};

/** Lets the number beside a box that says there is none be typed only while that is not ticked. */
const showUnlimited = (form: HTMLFormElement): void => {
  for (const box of getSettingFields(form)) {
    if (box.type !== "checkbox" || box.getAttribute("value") !== SETTING_WORDS.none) continue;
    for (const field of getSettingFields(form, box.name)) {
      if (field.type === "number") field.disabled = box.checked;
    }
  }
};

/**
 * Shows the rows of a form that depend on others as those now ask for. While a number is being
 * typed and is none yet, they stay as they are.
 */
export const showSettingRows = (form: HTMLFormElement, { rows = {} }: PageSettings): void => {
  showUnlimited(form);
  const isTyping = getSettingFields(form).some(
    ({ type, valueAsNumber }) => type === "number" && Number.isNaN(valueAsNumber),
  );
  if (isTyping) return;
  const read = new SettingsForm(form);
  for (const [name, getRow] of Object.entries(rows)) {
    const [field] = getSettingFields(form, name);
    if (field !== undefined) showRow(field, getRow(read));
  }
};
