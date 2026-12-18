/** Pages sit one level below `ui/` (e.g. `ui/dom-elements/index.html`), so `../svg/` reaches the shared assets. */
const SVG_DIR = new URL("../svg/", document.baseURI);

export const assetUrl = (name: string): string => new URL(name, SVG_DIR).href;

export const ASSETS = {
  ice: "ice.svg",
  rock: "rock.svg",
  gem: "gem.svg",
  piece: "piece.svg",
  restart: "icon-restart.svg",
  newLevel: "icon-new-level.svg",
  hint: "icon-hint.svg",
  trophy: "icon-trophy.svg",
} as const;

/** How long the piece takes to cross one cell, in milliseconds. */
export const SLIDE_MS_PER_CELL = 45;
