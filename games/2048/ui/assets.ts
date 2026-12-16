/** Pages sit one level below `ui/` (e.g. `ui/dom-elements/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

/** Tiles 2 (2^1) through 2048 (2^11) have their own art; bigger tiles share `tile-super.svg`. */
const HIGHEST_DRAWN_POWER = 11;
const TILE_VALUES = new Set(
  Array.from({ length: HIGHEST_DRAWN_POWER }, (_, index) => 2 ** (index + 1)),
);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

export const tileAsset = (value: number): string =>
  assetUrl(TILE_VALUES.has(value) ? `tile-${value}.svg` : "tile-super.svg");

export const ASSETS = {
  cell: "cell.svg",
  restart: "icon-restart.svg",
  trophy: "icon-trophy.svg",
  skull: "icon-skull.svg",
} as const;
