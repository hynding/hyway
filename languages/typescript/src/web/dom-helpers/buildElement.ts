import { ce } from "./abbreviations.js";

export const buildElement = (selector: string): HTMLElement => {
  const [tagId = "", ...classNames] = selector.split(".");
  const [tag = "", id] = tagId.split("#");
  const element = ce(tag === "" ? "div" : tag);
  if (id !== undefined && id !== "") {
    element.id = id;
  }
  element.className = classNames.join(" ");
  return element;
};
