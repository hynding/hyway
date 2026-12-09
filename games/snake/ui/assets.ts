/** Pages sit one level below `ui/` (e.g. `ui/dom-elements/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

export const ASSETS = {
  cellLight: "cell-light.svg",
  cellDark: "cell-dark.svg",
  head: "snake-head.svg",
  body: "snake-body.svg",
  food: "food.svg",
  restart: "icon-restart.svg",
  pause: "icon-pause.svg",
  play: "icon-play.svg",
  trophy: "icon-trophy.svg",
  skull: "icon-skull.svg",
} as const;

/** Rotation in degrees for the head sprite, which faces right. */
export const HEAD_ROTATION = { right: 0, down: 90, left: 180, up: 270 } as const;

export const cellAsset = (x: number, y: number): string =>
  assetUrl((x + y) % 2 === 0 ? ASSETS.cellLight : ASSETS.cellDark);
