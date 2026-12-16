import { nodeToArray } from "../utilities/nodeToArray.js";
import type { NodeChild } from "./NodeRenderer.js";
import { Renderer } from "./Renderer.js";

export class DOMRenderer extends Renderer {
  nodeArray: NodeChild = [];
  content: Element;

  static getTemplate(content: string): HTMLTemplateElement | null {
    return new DOMParser().parseFromString(content, "text/html").querySelector("template");
  }
  constructor(content: Element | string) {
    super();
    this.content =
      typeof content === "string"
        ? (DOMRenderer.getTemplate(content) ?? document.createElement("div"))
        : content;
  }

  attribute(name: string): string | null {
    return this.content.getAttribute(name);
  }

  get children(): NodeListOf<ChildNode> {
    return this.content.childNodes;
  }

  get type(): number {
    return this.content.nodeType;
  }

  clone(): Node | undefined {
    if (this.content.nodeType === Node.ELEMENT_NODE) {
      return this.content.cloneNode(true);
    }
    const text = this.content.textContent;
    if (this.content.nodeType === Node.TEXT_NODE && text !== "") {
      return document.createTextNode(text);
    }
    return undefined;
  }

  virtualize(): void {
    this.nodeArray = nodeToArray(this.content);
  }
}

export const renderer = (content: Element | string): DOMRenderer => new DOMRenderer(content);
