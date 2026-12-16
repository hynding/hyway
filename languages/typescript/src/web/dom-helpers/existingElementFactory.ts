import type { ElementFactoryType } from "./ElementFactoryType.js";
import { wrapElement } from "./wrapElement.js";

/** A wrapper around the element `selector` matches, not a copy; throws a TypeError when none does. */
export const existingElementFactory = (selector: string): ElementFactoryType => {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new TypeError(`elementFactory could not find element with selector ${selector}`);
  }
  return wrapElement(element);
};
