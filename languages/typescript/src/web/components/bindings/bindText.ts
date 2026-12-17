import type { ComponentState } from "../ComponentState.js";
import type { ComponentView } from "./ComponentView.js";
import { getBindingText } from "./getBindingText.js";

/** Shows each state key named by a `data-bind` attribute as the element's text. */
export const bindText = (root: ParentNode, state: ComponentState, view: ComponentView): void => {
  root.querySelectorAll("[data-bind]").forEach((element) => {
    const key = element.getAttribute("data-bind") ?? "";
    if (!Object.hasOwn(state, key)) return;
    view.watch(key, () => {
      element.textContent = getBindingText(state[key], state);
    });
  });
};
