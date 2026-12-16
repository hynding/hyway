import { ASSETS, HEAD_ROTATION, assetUrl, cellAsset } from "../assets.ts";
import type { BoardRenderer, Snapshot } from "../engine.ts";

const CELL_PX = 32;

const images = new Map<string, HTMLImageElement>();
function load(url: string): HTMLImageElement {
  let img = images.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    images.set(url, img);
  }
  return img;
}

/** Draws the board with drawImage; redraws once any still-loading sprites finish. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): BoardRenderer {
  const ctx = canvas.getContext("2d")!;
  let last: Snapshot | null = null;

  const sprite = (url: string, x: number, y: number, degrees = 0) => {
    const img = load(url);
    if (!img.complete) {
      img.addEventListener("load", () => last && draw(last), { once: true });
      return;
    }
    ctx.save();
    ctx.translate((x + 0.5) * CELL_PX, (y + 0.5) * CELL_PX);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.drawImage(img, -CELL_PX / 2, -CELL_PX / 2, CELL_PX, CELL_PX);
    ctx.restore();
  };

  function draw(s: Snapshot) {
    last = s;
    if (canvas.width !== s.width * CELL_PX || canvas.height !== s.height * CELL_PX) {
      canvas.width = s.width * CELL_PX;
      canvas.height = s.height * CELL_PX;
    }
    for (let y = 0; y < s.height; y++) {
      for (let x = 0; x < s.width; x++) sprite(cellAsset(x, y), x, y);
    }
    if (s.food) sprite(assetUrl(ASSETS.food), s.food.x, s.food.y);
    s.snake.forEach((p, i) => {
      i === 0
        ? sprite(assetUrl(ASSETS.head), p.x, p.y, HEAD_ROTATION[s.direction])
        : sprite(assetUrl(ASSETS.body), p.x, p.y);
    });
  }

  return { render: draw };
}
