import type { Side, Tile } from "./engine.ts";

/** Pages sit one level below `ui/` (e.g. `ui/dom-canvas/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

/** One original gem per tile kind, each with its own colour and shape. */
export const tileImage = (tile: Tile): string => `tile-${tile}.svg`;

export const ICONS = { restart: "icon-restart.svg" } as const;

/** Colour of each side's edge marks; the region borders are drawn in `BORDER_COLOUR`. */
export const SIDE_COLOURS: Record<Side, string> = {
  top: "#ffb224",
  bottom: "#3dd6f5",
  left: "#ff5fae",
  right: "#a6e34d",
};

export const BORDER_COLOUR = "#ffffff";
export const BORDER_SHADOW = "rgba(0, 0, 0, 0.55)";
export const BOARD_COLOUR = "#1b2236";
export const CELL_COLOUR = "#232c45";
export const GLOW_COLOUR = "#fff6c2";
export const BURST_COLOUR = "#ff8a2a";
export const BURST_FILL = "rgba(255, 214, 102, 0.35)";
