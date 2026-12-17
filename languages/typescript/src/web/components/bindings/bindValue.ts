import type { ComponentState } from "../ComponentState.js";
import type { ComponentView } from "./ComponentView.js";

type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const FORM_FIELD_NAMES = new Set(["input", "textarea", "select"]);

/** Whether `element` is a form field with a `value`. */
const isFormField = (element: Element): element is FormField =>
  FORM_FIELD_NAMES.has(element.localName);

/** Keeps each form field with a `data-value` attribute and the state key it names in step, both ways. */
export const bindValue = (root: ParentNode, state: ComponentState, view: ComponentView): void => {
  root.querySelectorAll("[data-value]").forEach((element) => {
    const key = element.getAttribute("data-value") ?? "";
    if (!isFormField(element) || !Object.hasOwn(state, key)) return;
    view.watch(key, () => {
      const value = state[key];
      if (typeof value === "string" || typeof value === "number") {
        element.value = String(value);
      }
    });
    view.listen(element, "input", () => {
      state[key] = element.value;
    });
  });
};
