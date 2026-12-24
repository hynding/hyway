import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import { ASSETS, HEAD_ROTATION, assetUrl, cellAsset } from "../assets.ts";
import type { Point } from "../../typescript/src/index.ts";
import type { Snapshot } from "../engine.ts";
import type { BoardRenderer } from "../renderer.ts";

const CELL_PX = 32;
const HALF_CELL = 0.5;
const DEGREES_PER_HALF_TURN = 180;

const images = new Map<string, HTMLImageElement>();
function load(url: string): HTMLImageElement {
  const cached = images.get(url);
  if (cached !== undefined) return cached;
  const img = new Image();
  img.src = url;
  images.set(url, img);
  return img;
}

/** One image to draw on a cell, turned by `degrees`. */
interface CellSprite {
  url: string;
  at: Point;
  degrees: number;
}

/** Every sprite of a frame, back to front: cells, food, then the snake. */
function frameSprites(snapshot: Snapshot): CellSprite[] {
  const sprites: CellSprite[] = [];
  for (let y = 0; y < snapshot.height; y++) {
    for (let x = 0; x < snapshot.width; x++) {
      sprites.push({ url: cellAsset(x, y), at: { x, y }, degrees: 0 });
    }
  }
  if (snapshot.food) sprites.push({ url: assetUrl(ASSETS.food), at: snapshot.food, degrees: 0 });
  snapshot.snake.forEach((at, i) => {
    sprites.push(
      i === 0
        ? { url: assetUrl(ASSETS.head), at, degrees: HEAD_ROTATION[snapshot.direction] }
        : { url: assetUrl(ASSETS.body), at, degrees: 0 },
    );
  });
  return sprites;
}

/** Draws the board with drawImage; redraws once any still-loading sprites finish. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): BoardRenderer {
  const ctx = getCanvasContext(canvas);
  let last: Snapshot | null = null;

  const drawSprite = ({ url, at, degrees }: CellSprite) => {
    const img = load(url);
    if (!img.complete) {
      img.addEventListener(
        "load",
        () => {
          if (last) draw(last);
        },
        { once: true },
      );
      return;
    }
    ctx.save();
    ctx.translate((at.x + HALF_CELL) * CELL_PX, (at.y + HALF_CELL) * CELL_PX);
    ctx.rotate((degrees * Math.PI) / DEGREES_PER_HALF_TURN);
    ctx.drawImage(img, -CELL_PX / 2, -CELL_PX / 2, CELL_PX, CELL_PX);
    ctx.restore();
  };

  function draw(snapshot: Snapshot) {
    last = snapshot;
    const [width, height] = [snapshot.width * CELL_PX, snapshot.height * CELL_PX];
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    frameSprites(snapshot).forEach(drawSprite);
  }

  return { render: draw };
}
