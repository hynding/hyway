import { buildElement } from "./buildElement.js";
import type { ElementFactoryType } from "./ElementFactoryType.js";
import { wrapElement } from "./wrapElement.js";

/**
 * A wrapper around a new element: a copy of `reference`, a copy of the element its selector
 * matches, or one built from the selector when nothing matches.
 */
export const elementFactory = (reference: string | HTMLElement): ElementFactoryType => {
  if (reference === "") {
    throw new TypeError("elementFactory requires a reference to an element");
  }
  const lookup =
    typeof reference === "string" ? document.querySelector<HTMLElement>(reference) : reference;
  if (lookup !== null) {
    return wrapElement(lookup.cloneNode(true) as HTMLElement);
  }
  // Only a selector can miss; an element reference is always its own match.
  return wrapElement(buildElement(reference as string));
};
