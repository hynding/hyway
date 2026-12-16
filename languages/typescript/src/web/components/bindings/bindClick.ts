import type { ComponentState } from "../ComponentState.js";
import type { ComponentView } from "./ComponentView.js";

/** Calls the method a `data-click` attribute names, with the state as `this`, when its element is clicked. */
export const bindClick = (root: ParentNode, state: ComponentState, view: ComponentView): void => {
  root.querySelectorAll("[data-click]").forEach((element) => {
    const key = element.getAttribute("data-click") ?? "";
    const method = state[key];
    if (typeof method !== "function") return;
    view.listen(element, "click", (event) => {
      (method as (this: ComponentState, event: Event) => unknown).call(state, event);
    });
  });
};
