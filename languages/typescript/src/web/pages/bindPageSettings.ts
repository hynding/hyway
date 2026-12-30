import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { fillSettings } from "./fillSettings.js";
import { getSettingFields } from "./getSettingFields.js";
import { getSettingsSearch } from "./getSettingsSearch.js";
import type { PageSettings } from "./PageSettings.js";
import { SettingsForm } from "./SettingsForm.js";
import { showSettingRows } from "./showSettingRows.js";
import { showText } from "./showText.js";

const FORM = "settings";
const PROBLEM = "settings-problem";
const NOT_WHOLE = "every number must be a whole number";

/** What is wrong with a number in the form, whatever the game would say of it; null for nothing. */
const findNumberProblem = (form: HTMLFormElement): string | null =>
  getSettingFields(form).every(
    ({ type, disabled, valueAsNumber }) =>
      type !== "number" || disabled || Number.isInteger(valueAsNumber),
  )
    ? null
    : NOT_WHOLE;

/** Starts a game with what a form says, and gives what is wrong with it, or null for nothing. */
const applySettings = (form: HTMLFormElement, settings: PageSettings): string | null => {
  const problem = findNumberProblem(form);
  if (problem !== null) return problem;
  try {
    settings.apply(new SettingsForm(form));
    return null;
  } catch (error) {
    if (error instanceof RangeError) return error.message;
    throw error;
  }
};

/** Starts the game an address asks for, or says why it cannot and leaves the one there is. */
const applyAddress = (form: HTMLFormElement, settings: PageSettings): void => {
  if (!fillSettings(form, location.search)) return;
  showSettingRows(form, settings);
  const problem = applySettings(form, settings);
  if (problem === null) return;
  form.reset();
  showText(PROBLEM, `${problem}; using the defaults.`);
};

/**
 * Has the form `settings` start another game when it is sent, through `act`, and the address of
 * the page start its first where it holds settings. What the game refuses is shown in the element
 * `settings-problem`, and the one being played goes on.
 */
export const bindPageSettings = (
  settings: PageSettings,
  act: (action: () => void) => void,
): void => {
  const form = getRequiredElement(FORM, window.HTMLFormElement);
  if (settings.isInAddress === true) applyAddress(form, settings);
  showSettingRows(form, settings);
  form.addEventListener("input", () => {
    showSettingRows(form, settings);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    act(() => {
      const problem = applySettings(form, settings);
      showText(PROBLEM, problem ?? "");
      if (problem !== null || settings.isInAddress !== true) return;
      history.replaceState(null, "", getSettingsSearch(form, location.search));
    });
  });
};
