import type { ObstacleKind } from "../typescript/src/index.ts";
import { assetUrl } from "./assets.ts";
import { OBSTACLE_SHEETS } from "./sprites.ts";
import type { SpriteSheet } from "./sprites.ts";
import { toPercent } from "./toPercent.ts";

/** One card of the start screen: an obstacle, the key that gets past it, and what that key does to it. */
export interface GuideEntry {
  kind: ObstacleKind;
  key: string;
  label: string;
}

export const OBSTACLE_GUIDE: readonly GuideEntry[] = [
  { kind: "hurdle", key: "↑", label: "Jump the hurdle" },
  { kind: "beam", key: "↓", label: "Slide under the beam" },
  { kind: "drone", key: "→", label: "Shoot the drone" },
  { kind: "brute", key: "←", label: "Kick the brute behind you" },
];

/** Very tall sprites (the beam) show only their bottom, at most this many times their width. */
const MAX_THUMBNAIL_ASPECT = 3;

/** CSS for a sprite's first frame, scaled to fill its box; tall sprites are cropped to their bottom. */
export function thumbnailStyle(sheet: SpriteSheet): Partial<CSSStyleDeclaration> {
  const visibleHeight = Math.min(sheet.drawHeight, sheet.drawWidth * MAX_THUMBNAIL_ASPECT);
  return {
    aspectRatio: `${sheet.drawWidth} / ${visibleHeight}`,
    backgroundImage: `url("${assetUrl(sheet.image)}")`,
    backgroundSize: `${toPercent(sheet.frameCount)} ${toPercent(sheet.drawHeight / visibleHeight)}`,
    backgroundPosition: "0 100%",
  };
}

/** Fills a list with one item per guide entry. */
export function renderGuide(list: HTMLElement): void {
  list.replaceChildren(
    ...OBSTACLE_GUIDE.map((entry) => {
      const item = document.createElement("li");
      const sprite = document.createElement("div");
      sprite.className = "guide-sprite";
      Object.assign(sprite.style, thumbnailStyle(OBSTACLE_SHEETS[entry.kind]));
      const key = document.createElement("kbd");
      key.textContent = entry.key;
      const label = document.createElement("span");
      label.textContent = entry.label;
      item.append(sprite, key, label);
      return item;
    }),
  );
}
