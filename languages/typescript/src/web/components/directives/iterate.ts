import type { DOMRenderer } from "../../renderers/DOMRenderer.js";
import type { Iteration } from "./Iteration.js";

const SEPARATOR = " in ";

/** Whether a child repeats for each item: elements and non-empty text do, comments do not. */
const isRepeatable = (child: ChildNode): boolean =>
  child.nodeType === Node.ELEMENT_NODE ||
  (child.nodeType === Node.TEXT_NODE && child.textContent !== "");

/** Reads a `data-for-each="<id> in <data>"` element through `render` and passes its iteration to `onIteration`. */
export const iterate =
  (render: (content: Element) => DOMRenderer, onIteration: (iteration: Iteration) => void) =>
  (content: Element): void => {
    const view = render(content);
    const expression = view.attribute("data-for-each") ?? "";
    const separatorIndex = expression.indexOf(SEPARATOR);
    if (separatorIndex < 1) {
      throw new TypeError(`data-for-each must read "<item> in <list>", not "${expression}"`);
    }
    const children = Array.from(view.children)
      .filter(isRepeatable)
      .map((child) => child.cloneNode(true));
    onIteration({
      content,
      id: expression.slice(0, separatorIndex).trim(),
      data: expression.slice(separatorIndex + SEPARATOR.length).trim(),
      children,
    });
  };
