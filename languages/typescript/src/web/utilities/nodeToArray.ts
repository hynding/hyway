import { stringToDocument } from "./stringToDocument.js";
import type { NodeAttributes, NodeChild, NodeTemplate } from "../renderers/NodeRenderer.js";

export type NodeArray = NodeTemplate;

// Create a tree structure similar to React's element structure; the inverse of NodeRenderer.render
// Node types are checked via nodeType rather than instanceof so nodes from other realms (iframes, jsdom) work
export const nodeToArray = (node: string | Node): NodeChild => {
  if (typeof node === "string") {
    const doc = stringToDocument(node);
    return Array.from(doc.body.childNodes, nodeToArray);
  }

  switch (node.nodeType) {
    case Node.DOCUMENT_NODE: {
      // The DOM types say every document has a body, but an XML document's is null.
      const body = (node as Document).body as HTMLElement | null;
      return body === null ? null : nodeToArray(body);
    }
    case Node.DOCUMENT_FRAGMENT_NODE:
      return Array.from(node.childNodes, nodeToArray);
    case Node.TEXT_NODE:
      return node.textContent === "" ? null : node.textContent;
    case Node.ELEMENT_NODE: {
      const element = node as Element;
      return [
        // localName keeps SVG casing (e.g. foreignObject) where tagName would be uppercased for HTML
        element.localName,
        Array.from(element.attributes).reduce<NodeAttributes>((acc, attr) => {
          acc[attr.name] = attr.value;
          return acc;
        }, {}),
        ...Array.from(element.childNodes, nodeToArray),
      ];
    }
    default:
      // Comments, processing instructions, etc. have no template representation
      return null;
  }
};
