/** Pages sit one level below `ui/` (e.g. `ui/dom-canvas/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

/** One ball per kind, each with its own colour and mark. Kinds go from 1, their art from 0. */
export const itemUrl = (item: number): string => assetUrl(`item-${String(item - 1)}.svg`);

/** A letter for each kind, for screen readers: "A" is 1. */
export const itemName = (item: number): string => String.fromCharCode("A".charCodeAt(0) + item - 1);
