import type { NodeTemplate } from "./NodeTemplate.js";

/**
 * A child in a node template: an element template, a list of children, or text.
 * Falsy values are skipped so children can be rendered conditionally: `isOpen && ['span', 'open']`.
 */
export type NodeChild = NodeTemplate | NodeChild[] | string | number | boolean | null | undefined;
