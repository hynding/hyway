/** Pages sit one level below `ui/` (e.g. `ui/dom-elements/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

const TILE_VALUES = new Set([2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048]);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

export const tileAsset = (value: number): string =>
  assetUrl(TILE_VALUES.has(value) ? `tile-${value}.svg` : "tile-super.svg");

export const ASSETS = {
  cell: "cell.svg",
  restart: "icon-restart.svg",
  trophy: "icon-trophy.svg",
  skull: "icon-skull.svg",
} as const;
