import type { NodeAttributes } from "./NodeAttributes.js";
import type { NodeChild } from "./NodeChild.js";

/** A JsonML-style element: its tag name, then attributes or a first child, then more children. */
export type NodeTemplate = [
  tagName: string,
  attributesOrChild?: NodeAttributes | NodeChild,
  ...children: NodeChild[],
];
