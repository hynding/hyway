import { renderer } from "../../renderers/DOMRenderer.js";
import type { ComponentState } from "../ComponentState.js";
import type { Iteration } from "../directives/Iteration.js";
import { iterate } from "../directives/iterate.js";
import type { ComponentView } from "./ComponentView.js";
import { getBindingText } from "./getBindingText.js";

/** The value of `item`'s own `field`, or undefined when the item has none. */
const getField = (item: unknown, field: string): unknown =>
  typeof item === "object" && item !== null
    ? Object.getOwnPropertyDescriptor(item, field)?.value
    : undefined;

/** Fills `element`'s `data-bind="<id>.<field>"` with the item's field and drops the attribute. */
const fillBinding = (element: Element, id: string, item: unknown): void => {
  const binding = element.getAttribute("data-bind") ?? "";
  if (binding.startsWith(`${id}.`)) {
    element.textContent = getBindingText(getField(item, binding.slice(id.length + 1)), {});
  }
  element.removeAttribute("data-bind");
};

/** A copy of `child` with its item bindings, and those of its descendants, filled in. */
const renderChild = (child: Node, id: string, item: unknown): Node => {
  const copy = child.cloneNode(true);
  if (copy instanceof Element) {
    [copy, ...copy.querySelectorAll("[data-bind]")]
      .filter((element) => element.hasAttribute("data-bind"))
      .forEach((element) => {
        fillBinding(element, id, item);
      });
  }
  return copy;
};

/** Replaces the iteration's content with its children repeated once for each item in `items`. */
const renderIteration = ({ content, id, children }: Iteration, items: unknown): void => {
  const list: unknown[] = Array.isArray(items) ? items : [];
  content.replaceChildren(
    ...list.flatMap((item) => children.map((child) => renderChild(child, id, item))),
  );
};

/** Repeats the children of each `data-for-each="<item> in <list>"` element for every item in the list. */
export const bindForEach = (root: ParentNode, state: ComponentState, view: ComponentView): void => {
  const collect = iterate(renderer, (iteration) => {
    view.watch(iteration.data, () => {
      renderIteration(iteration, state[iteration.data]);
    });
  });
  root.querySelectorAll("[data-for-each]").forEach(collect);
};
