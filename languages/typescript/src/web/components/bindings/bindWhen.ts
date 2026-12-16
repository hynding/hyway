import type { ComponentState } from "../ComponentState.js";
import type { ComponentView } from "./ComponentView.js";

/** Keeps each element with a `data-when` attribute in the document only while the state key it names is truthy. */
export const bindWhen = (root: ParentNode, state: ComponentState, view: ComponentView): void => {
  root.querySelectorAll("[data-when]").forEach((element) => {
    const key = element.getAttribute("data-when") ?? "";
    // The marker holds the element's place while it is out of the document.
    const marker = document.createComment(`data-when ${key}`);
    element.before(marker);
    view.watch(key, () => {
      const isPresent = Boolean(state[key]);
      if (isPresent) {
        marker.after(element);
      } else {
        element.remove();
      }
    });
  });
};
