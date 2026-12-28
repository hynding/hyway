import { ASSETS, assetUrl, tileAsset } from "../assets.ts";
import type { Snapshot } from "../engine.ts";
import type { BoardRenderer } from "../renderer.ts";

const place = (el: HTMLElement, row: number, col: number) => {
  el.style.setProperty("--row", String(row));
  el.style.setProperty("--col", String(col));
};

/** Replaces the board's children with `size` × `size` empty cells. */
function buildCells(root: HTMLElement, size: number): void {
  root.replaceChildren();
  root.style.setProperty("--size", String(size));
  for (let i = 0; i < size * size; i++) {
    const cell = new Image();
    cell.className = "cell";
    cell.alt = "";
    cell.src = assetUrl(ASSETS.cell);
    place(cell, Math.floor(i / size), i % size);
    root.append(cell);
  }
}

function createTile(value: number): HTMLImageElement {
  const el = new Image();
  el.className = "tile pop";
  el.src = tileAsset(value);
  el.alt = String(value);
  return el;
}

/** Renders the board as absolutely positioned <img> elements; CSS handles slide/pop animation. */
export function createDomRenderer(root: HTMLElement): BoardRenderer {
  const tiles = new Map<number, HTMLImageElement>();
  let size = 0;

  const removeGoneTiles = (snapshot: Snapshot) => {
    const live = new Set(snapshot.tiles.map((t) => t.id));
    for (const [id, el] of tiles) {
      if (live.has(id)) continue;
      el.remove();
      tiles.delete(id);
    }
  };

  return {
    render(snapshot: Snapshot) {
      if (snapshot.size !== size) {
        size = snapshot.size;
        tiles.clear();
        buildCells(root, size);
      }
      removeGoneTiles(snapshot);
      for (const t of snapshot.tiles) {
        const el = tiles.get(t.id) ?? createTile(t.value);
        if (!tiles.has(t.id)) {
          tiles.set(t.id, el);
          root.append(el);
        }
        place(el, t.at.y, t.at.x);
      }
    },
  };
}
