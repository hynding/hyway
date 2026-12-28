import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import { ASSETS, assetUrl, tileAsset } from "../assets.ts";
import type { Snapshot } from "../engine.ts";
import type { BoardRenderer } from "../renderer.ts";

interface Sprite {
  value: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  scale: number;
}

const PIXELS = 600;
const BOARD_COLOR = "#bbada0";
/** Share of the remaining distance a sprite covers each frame. */
const MOVE_EASING = 0.4;
const SCALE_EASING = 0.35;
/** Closer than this, a sprite snaps to its target. */
const SETTLED_PIXELS = 0.5;
const SETTLED_SCALE = 0.01;
/** Gap around each cell, as a share of the cell's size. */
const CELL_PADDING = 0.06;
/** A new tile pops in from this scale. */
const SPAWN_SCALE = 0.4;

/** Moves a sprite one frame toward its target; returns whether it has arrived. */
function easeSprite(sprite: Sprite): boolean {
  sprite.x += (sprite.tx - sprite.x) * MOVE_EASING;
  sprite.y += (sprite.ty - sprite.y) * MOVE_EASING;
  sprite.scale += (1 - sprite.scale) * SCALE_EASING;
  const isSettled =
    Math.abs(sprite.tx - sprite.x) < SETTLED_PIXELS &&
    Math.abs(sprite.ty - sprite.y) < SETTLED_PIXELS &&
    1 - sprite.scale < SETTLED_SCALE;
  if (!isSettled) return false;
  sprite.x = sprite.tx;
  sprite.y = sprite.ty;
  sprite.scale = 1;
  return true;
}

/** Points each tile's sprite at its cell, adding sprites for new tiles and dropping gone ones. */
function updateSprites(sprites: Map<number, Sprite>, snapshot: Snapshot): void {
  const cell = PIXELS / snapshot.size;
  const live = new Set(snapshot.tiles.map((t) => t.id));
  for (const id of sprites.keys()) if (!live.has(id)) sprites.delete(id);
  for (const t of snapshot.tiles) {
    const tx = t.at.x * cell;
    const ty = t.at.y * cell;
    const sprite = sprites.get(t.id);
    if (sprite === undefined) {
      sprites.set(t.id, { value: t.value, x: tx, y: ty, tx, ty, scale: SPAWN_SCALE });
      continue;
    }
    sprite.tx = tx;
    sprite.ty = ty;
    sprite.value = t.value;
  }
}

/** What a frame draws: the board's size in cells, its tile sprites, and a loader for their images. */
interface Frame {
  size: number;
  sprites: Map<number, Sprite>;
  image: (url: string) => HTMLImageElement;
}

function drawFrame(ctx: CanvasRenderingContext2D, { size, sprites, image }: Frame): void {
  const cell = PIXELS / size;
  const pad = cell * CELL_PADDING;
  const inner = cell - pad * 2;
  ctx.fillStyle = BOARD_COLOR;
  ctx.fillRect(0, 0, PIXELS, PIXELS);
  const cellImg = image(assetUrl(ASSETS.cell));
  for (let i = 0; i < size * size; i++) {
    const [row, col] = [Math.floor(i / size), i % size];
    ctx.drawImage(cellImg, col * cell + pad, row * cell + pad, inner, inner);
  }
  for (const s of sprites.values()) {
    const w = inner * s.scale;
    const offset = (cell - w) / 2;
    ctx.drawImage(image(tileAsset(s.value)), s.x + offset, s.y + offset, w, w);
  }
}

/** Loads each image once; `onLoad` runs whenever one finishes loading. */
function createImageCache(onLoad: () => void): (url: string) => HTMLImageElement {
  const images = new Map<string, HTMLImageElement>();
  return (url) => {
    const cached = images.get(url);
    if (cached !== undefined) return cached;
    const img = new Image();
    img.onload = onLoad;
    img.src = url;
    images.set(url, img);
    return img;
  };
}

/** Draws the board on a <canvas>, easing sprites toward their cell each frame. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): BoardRenderer {
  canvas.width = PIXELS;
  canvas.height = PIXELS;
  const ctx = getCanvasContext(canvas);
  const frame: Frame = {
    size: 0,
    sprites: new Map(),
    image: createImageCache(() => {
      schedule();
    }),
  };
  let request: number | null = null;

  const schedule = () => {
    request ??= requestAnimationFrame(step);
  };

  const step = () => {
    request = null;
    const isMoving = [...frame.sprites.values()].map(easeSprite).includes(false);
    drawFrame(ctx, frame);
    if (isMoving) schedule();
  };

  return {
    render(snapshot: Snapshot) {
      frame.size = snapshot.size;
      updateSprites(frame.sprites, snapshot);
      drawFrame(ctx, frame);
      schedule();
    },
  };
}
