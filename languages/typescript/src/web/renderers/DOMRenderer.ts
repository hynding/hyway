import { nodeToArray } from "../utilities/nodeToArray.js";
import type { NodeChild } from "./NodeChild.js";

/** Reads an element, or the template parsed from HTML, for directives and node templates. */
export class DOMRenderer {
  nodeArray: NodeChild = [];
  content: Element;

  static getTemplate(content: string): HTMLTemplateElement | null {
    return new DOMParser().parseFromString(content, "text/html").querySelector("template");
  }
  constructor(content: Element | string) {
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
