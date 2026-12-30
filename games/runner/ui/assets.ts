/** Pages sit one level below `ui/` (e.g. `ui/dom-canvas/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

export const ICONS = {
  restart: "icon-restart.svg",
  pause: "icon-pause.svg",
  play: "icon-play.svg",
  skull: "icon-skull.svg",
} as const;
