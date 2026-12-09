import { ASSETS, assetUrl, tileAsset } from "../assets.ts";
import type { BoardRenderer, Snapshot } from "../engine.ts";

/** Renders the board as absolutely positioned <img> elements; CSS handles slide/pop animation. */
export function createDomRenderer(root: HTMLElement): BoardRenderer {
  const tiles = new Map<number, HTMLImageElement>();
  let size = 0;

  const place = (el: HTMLElement, row: number, col: number) => {
    el.style.setProperty("--row", String(row));
    el.style.setProperty("--col", String(col));
  };

  const buildCells = (n: number) => {
    size = n;
    tiles.clear();
    root.replaceChildren();
    root.style.setProperty("--size", String(n));
    for (let i = 0; i < n * n; i++) {
      const cell = new Image();
      cell.className = "cell";
      cell.alt = "";
      cell.src = assetUrl(ASSETS.cell);
      place(cell, Math.floor(i / n), i % n);
      root.append(cell);
    }
  };

  return {
    render(snapshot: Snapshot) {
      if (snapshot.size !== size) buildCells(snapshot.size);
      const live = new Set(snapshot.tiles.map((t) => t.id));
      for (const [id, el] of tiles) {
        if (!live.has(id)) {
          el.remove();
          tiles.delete(id);
        }
      }
      for (const t of snapshot.tiles) {
        let el = tiles.get(t.id);
        if (!el) {
          el = new Image();
          el.className = "tile pop";
          el.src = tileAsset(t.value);
          el.alt = String(t.value);
          tiles.set(t.id, el);
          root.append(el);
        }
        place(el, t.row, t.col);
      }
    },
  };
}
