import type { ComponentState } from "../ComponentState.js";
import type { ComponentView } from "./ComponentView.js";

/** Shows each element with a `data-show` attribute as a block while the state key it names is truthy, and hides it otherwise. */
export const bindShow = (root: ParentNode, state: ComponentState, view: ComponentView): void => {
  root.querySelectorAll<HTMLElement>("[data-show]").forEach((element) => {
    const key = element.getAttribute("data-show") ?? "";
    view.watch(key, () => {
      const isShown = Boolean(state[key]);
      element.style.display = isShown ? "block" : "none";
    });
  });
};
