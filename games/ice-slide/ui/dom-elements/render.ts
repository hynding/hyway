import { ASSETS, SLIDE_MS_PER_CELL, assetUrl } from "../assets.ts";
import type { GridPoint } from "../../typescript/src/index.ts";
import type { Snapshot } from "../engine.ts";
import type { BoardRenderer } from "../renderer.ts";

const place = (element: HTMLElement, point: GridPoint) => {
  element.style.setProperty("--x", String(point.x));
  element.style.setProperty("--y", String(point.y));
};

const pointKey = (point: GridPoint): string => `${point.x},${point.y}`;

function pointOf(key: string): GridPoint {
  const [x = 0, y = 0] = key.split(",").map(Number);
  return { x, y };
}

/** Cells the piece crosses between two points on one row or column. */
const distance = (a: GridPoint, b: GridPoint): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function sprite(className: string, asset: string, point: GridPoint): HTMLImageElement {
  const element = new Image();
  element.className = className;
  element.alt = "";
  element.src = assetUrl(asset);
  place(element, point);
  return element;
}

/** Replaces the board's children with the ice, the rocks and the gems of a new level. */
function buildLevel(root: HTMLElement, snapshot: Snapshot): Map<string, HTMLImageElement> {
  root.replaceChildren();
  root.style.setProperty("--width", String(snapshot.width));
  root.style.setProperty("--height", String(snapshot.height));
  for (let y = 0; y < snapshot.height; y++) {
    for (let x = 0; x < snapshot.width; x++) root.append(sprite("cell", ASSETS.ice, { x, y }));
  }
  for (const rock of snapshot.rocks) root.append(sprite("cell rock", ASSETS.rock, rock));
  const gems = new Map(snapshot.gems.map((gem) => [pointKey(gem), sprite("gem", ASSETS.gem, gem)]));
  root.append(...gems.values());
  return gems;
}

/**
 * Renders the board as absolutely positioned <img> elements. CSS slides the piece; each gem fades
 * once the piece reaches it.
 */
export function createDomRenderer(root: HTMLElement): BoardRenderer {
  let levelKey = "";
  let gems = new Map<string, HTMLImageElement>();
  let from: GridPoint = { x: 0, y: 0 };
  const piece = sprite("piece", ASSETS.piece, from);

  return {
    render(snapshot: Snapshot) {
      const key = JSON.stringify([snapshot.width, snapshot.height, snapshot.rocks]);
      if (key !== levelKey) {
        levelKey = key;
        gems = buildLevel(root, snapshot);
        root.append(piece);
      }
      const isSliding = snapshot.moves > 0;
      const left = new Set(snapshot.gems.map(pointKey));
      for (const [gemKey, gem] of gems) {
        const isCollected = !left.has(gemKey);
        // A gem fades when the piece reaches it, not when the slide starts.
        const delay = isCollected && isSliding ? distance(from, pointOf(gemKey)) : 0;
        if (gem.classList.contains("collected") !== isCollected) {
          gem.style.transitionDelay = `${delay * SLIDE_MS_PER_CELL}ms`;
        }
        gem.classList.toggle("collected", isCollected);
      }
      const duration = isSliding ? distance(from, snapshot.piece) * SLIDE_MS_PER_CELL : 0;
      piece.style.transitionDuration = `${duration}ms`;
      place(piece, snapshot.piece);
      from = snapshot.piece;
    },
  };
}
