import { Renderer } from "./Renderer.js";

export type NodeAttributes = Record<string, unknown>;
// Falsy values are skipped so children can be rendered conditionally: `isOpen && ['span', 'open']`
export type NodeChild = NodeTemplate | NodeChild[] | string | number | boolean | null | undefined;
export type NodeTemplate = [
  tagName: string,
  attributesOrChild?: NodeAttributes | NodeChild,
  ...children: NodeChild[],
];

type RenderedElement = HTMLElement | SVGElement;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const ATTRIBUTE_ALIASES: Record<string, string> = {
  className: "class",
  htmlFor: "for",
};

const isTemplate = (value: unknown): value is NodeTemplate =>
  Array.isArray(value) && typeof value[0] === "string";

const isAttributes = (value: unknown): value is NodeAttributes =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Renders JsonML-style templates, e.g. ['ul', { className: 'list' }, ['li', 'one'], ['li', 'two']]
export class NodeRenderer extends Renderer {
  render<T extends RenderedElement = HTMLElement>(template: NodeTemplate): T;
  render(nodes: NodeChild[]): DocumentFragment;
  render(nodes: NodeTemplate | NodeChild[]): RenderedElement | DocumentFragment {
    if (!Array.isArray(nodes)) {
      throw new Error("NodeRenderer.render expects a node template or an array of nodes");
    }
    if (isTemplate(nodes)) {
      return this.renderElement(nodes);
    }
    const fragment = document.createDocumentFragment();
    fragment.append(...this.renderChildren(nodes));
    return fragment;
  }

  // Descendants of <svg> inherit its namespace until a <foreignObject> switches back to HTML
  private renderElement(template: NodeTemplate, parentNamespace?: string): RenderedElement {
    const [tagName, attributesOrChild, ...children] = template;
    const attributes = isAttributes(attributesOrChild) ? attributesOrChild : undefined;
    if (!attributes) {
      children.unshift(attributesOrChild as NodeChild);
    }

    const namespace = getNamespace(tagName, attributes, parentNamespace);
    const element =
      namespace === undefined || namespace === ""
        ? document.createElement(tagName)
        : (document.createElementNS(namespace, tagName) as RenderedElement);

    if (attributes) {
      this.applyAttributes(element, attributes);
    }
    element.append(
      ...this.renderChildren(children, tagName === "foreignObject" ? undefined : namespace),
    );
    return element;
  }

  private renderChildren(children: NodeChild[], namespace?: string): (Node | string)[] {
    return children.flatMap((child) => {
      if (child === null || child === undefined || typeof child === "boolean") {
        return [];
      }
      if (isTemplate(child)) {
        return [this.renderElement(child, namespace)];
      }
      if (Array.isArray(child)) {
        return this.renderChildren(child, namespace);
      }
      return [String(child)];
    });
  }

  private applyAttributes(element: RenderedElement, attributes: NodeAttributes): void {
    Object.entries(attributes).forEach(([key, value]) => {
      applyAttribute(element, key, value);
    });
  }
}

/** The namespace an element is created in: its own `xmlns`, SVG for `<svg>`, else its parent's. */
const getNamespace = (
  tagName: string,
  attributes: NodeAttributes | undefined,
  parentNamespace: string | undefined,
): string | undefined => {
  if (typeof attributes?.xmlns === "string") return attributes.xmlns;
  return tagName === "svg" ? SVG_NAMESPACE : parentNamespace;
};

/** Whether an attribute value means "leave the attribute out". */
const isAbsent = (value: unknown): boolean =>
  value === null || value === undefined || value === false;

/** Sets one template attribute: data and style objects, `on*` listeners, or a plain attribute. */
const applyAttribute = (element: RenderedElement, key: string, value: unknown): void => {
  if (isAbsent(value)) return;
  if (key === "data" && isAttributes(value)) {
    Object.entries(value).forEach(([dataKey, dataValue]) => {
      element.dataset[dataKey] = String(dataValue);
    });
    return;
  }
  if (key === "style" && isAttributes(value)) {
    Object.assign(element.style, value);
    return;
  }
  if (key.startsWith("on") && typeof value === "function") {
    element.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    return;
  }
  const name = ATTRIBUTE_ALIASES[key] ?? key;
  element.setAttribute(name, value === true ? "" : String(value));
};

export const nodeRenderer = (): NodeRenderer => new NodeRenderer();
