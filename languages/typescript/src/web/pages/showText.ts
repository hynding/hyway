import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";

/** Shows a text in the element of an id; one that is already there is left alone. */
export const showText = (id: string, text: string): void => {
  const element = getRequiredElement(id, window.HTMLElement);
  if (element.textContent !== text) element.textContent = text;
};
