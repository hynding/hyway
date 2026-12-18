/** Pages sit one level below `ui/` (e.g. `ui/dom-canvas/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

export const ICONS = { restart: "icon-restart.svg" } as const;

/** Colours of the meadow, the pens' ground and the waiting spot. */
export const FIELD_COLOURS = {
  meadow: "#5d8f3a",
  pen: "#7a5a36",
  waiting: "#6fa548",
} as const;
