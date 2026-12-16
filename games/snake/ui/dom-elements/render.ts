import { ASSETS, HEAD_ROTATION, assetUrl, cellAsset } from "../assets.ts";
import type { BoardRenderer, Snapshot } from "../engine.ts";

/** Renders the board as absolutely positioned <img> elements; CSS sizes them from --cols/--rows. */
export function createDomRenderer(root: HTMLElement): BoardRenderer {
  let width = 0;
  let height = 0;
  let entities: HTMLElement;

  const place = (el: HTMLElement, x: number, y: number) => {
    el.style.setProperty("--x", String(x));
    el.style.setProperty("--y", String(y));
  };

  const sprite = (url: string, className: string, x: number, y: number) => {
    const img = new Image();
    img.className = className;
    img.alt = "";
    img.src = url;
    place(img, x, y);
    return img;
  };

  const buildCells = (w: number, h: number) => {
    width = w;
    height = h;
    root.replaceChildren();
    root.style.setProperty("--cols", String(w));
    root.style.setProperty("--rows", String(h));
    root.style.aspectRatio = `${w} / ${h}`;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) root.append(sprite(cellAsset(x, y), "cell", x, y));
    }
    entities = document.createElement("div");
    entities.className = "entities";
    root.append(entities);
  };

  return {
    render(snapshot: Snapshot) {
      if (snapshot.width !== width || snapshot.height !== height) {
        buildCells(snapshot.width, snapshot.height);
      }
      const items: HTMLElement[] = [];
      if (snapshot.food) {
        items.push(sprite(assetUrl(ASSETS.food), "cell", snapshot.food.x, snapshot.food.y));
      }
      snapshot.snake.forEach((p, i) => {
        const head = i === 0;
        const el = sprite(assetUrl(head ? ASSETS.head : ASSETS.body), "cell", p.x, p.y);
        if (head) el.style.transform = `rotate(${HEAD_ROTATION[snapshot.direction]}deg)`;
        items.push(el);
      });
      entities.replaceChildren(...items);
    },
  };
}
