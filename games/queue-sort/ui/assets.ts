import type { Item } from "./engine.ts";

/** Pages sit one level below `ui/` (e.g. `ui/dom-canvas/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

/** One ball per kind, each with its own colour and mark. */
export const itemUrl = (item: Item): string => assetUrl(`item-${String(item)}.svg`);

/** Kinds of item that have art. */
export const ITEM_ART_COUNT = 12;

/** A letter for each kind, for screen readers: "A" is 0. */
export const itemName = (item: Item): string => String.fromCharCode("A".charCodeAt(0) + item);
