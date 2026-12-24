import { ASSETS, HEAD_ROTATION, assetUrl, cellAsset } from "../assets.ts";
import type { Point } from "../../typescript/src/index.ts";
import type { Snapshot } from "../engine.ts";
import type { BoardRenderer } from "../renderer.ts";

/** An <img> sized and placed on one cell by CSS (`--x`, `--y`). */
function cellImage(url: string, at: Point): HTMLImageElement {
  const img = new Image();
  img.className = "cell";
  img.alt = "";
  img.src = url;
  img.style.setProperty("--x", String(at.x));
  img.style.setProperty("--y", String(at.y));
  return img;
}

/** Fills the board with its cells and an empty layer for food and snake; returns that layer. */
function buildBoard(root: HTMLElement, snapshot: Snapshot): HTMLElement {
  const { width, height } = snapshot;
  root.replaceChildren();
  root.style.setProperty("--cols", String(width));
  root.style.setProperty("--rows", String(height));
  root.style.aspectRatio = `${width} / ${height}`;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) root.append(cellImage(cellAsset(x, y), { x, y }));
  }
  const entities = document.createElement("div");
  entities.className = "entities";
  root.append(entities);
  return entities;
}

/** The food and snake images for a frame. */
function entityImages(snapshot: Snapshot): HTMLImageElement[] {
  const images = snapshot.food ? [cellImage(assetUrl(ASSETS.food), snapshot.food)] : [];
  snapshot.snake.forEach((at, i) => {
    const isHead = i === 0;
    const img = cellImage(assetUrl(isHead ? ASSETS.head : ASSETS.body), at);
    if (isHead) img.style.transform = `rotate(${HEAD_ROTATION[snapshot.direction]}deg)`;
    images.push(img);
  });
  return images;
}

/** Renders the board as absolutely positioned <img> elements; CSS sizes them from --cols/--rows. */
export function createDomRenderer(root: HTMLElement): BoardRenderer {
  let board: { width: number; height: number; entities: HTMLElement } | null = null;
  return {
    render(snapshot: Snapshot) {
      if (board?.width !== snapshot.width || board.height !== snapshot.height) {
        const { width, height } = snapshot;
        board = { width, height, entities: buildBoard(root, snapshot) };
      }
      board.entities.replaceChildren(...entityImages(snapshot));
    },
  };
}
