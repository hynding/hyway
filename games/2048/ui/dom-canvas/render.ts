import { ASSETS, assetUrl, tileAsset } from "../assets.ts";
import type { BoardRenderer, Snapshot } from "../engine.ts";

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

/** Draws the board on a <canvas>, easing sprites toward their cell each frame. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): BoardRenderer {
  canvas.width = PIXELS;
  canvas.height = PIXELS;
  const ctx = canvas.getContext("2d")!;
  const images = new Map<string, HTMLImageElement>();
  const sprites = new Map<number, Sprite>();
  let size = 4;
  let frame = 0;

  const image = (url: string) => {
    let img = images.get(url);
    if (!img) {
      img = new Image();
      img.onload = () => {
        schedule();
      };
      img.src = url;
      images.set(url, img);
    }
    return img;
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  const step = () => {
    frame = 0;
    let moving = false;
    for (const s of sprites.values()) {
      s.x += (s.tx - s.x) * 0.4;
      s.y += (s.ty - s.y) * 0.4;
      s.scale += (1 - s.scale) * 0.35;
      const settled =
        Math.abs(s.tx - s.x) < 0.5 && Math.abs(s.ty - s.y) < 0.5 && 1 - s.scale < 0.01;
      if (settled) {
        s.x = s.tx;
        s.y = s.ty;
        s.scale = 1;
      } else {
        moving = true;
      }
    }
    draw();
    if (moving) schedule();
  };

  const draw = () => {
    const cell = PIXELS / size;
    const pad = cell * 0.06;
    ctx.fillStyle = BOARD_COLOR;
    ctx.fillRect(0, 0, PIXELS, PIXELS);
    const cellImg = image(assetUrl(ASSETS.cell));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        ctx.drawImage(cellImg, c * cell + pad, r * cell + pad, cell - pad * 2, cell - pad * 2);
      }
    }
    for (const s of sprites.values()) {
      const w = (cell - pad * 2) * s.scale;
      const offset = (cell - w) / 2;
      ctx.drawImage(image(tileAsset(s.value)), s.x + offset, s.y + offset, w, w);
    }
  };

  return {
    render(snapshot: Snapshot) {
      size = snapshot.size;
      const cell = PIXELS / size;
      const live = new Set(snapshot.tiles.map((t) => t.id));
      for (const id of sprites.keys()) if (!live.has(id)) sprites.delete(id);
      for (const t of snapshot.tiles) {
        const tx = t.col * cell;
        const ty = t.row * cell;
        const s = sprites.get(t.id);
        if (s) {
          s.tx = tx;
          s.ty = ty;
          s.value = t.value;
        } else {
          sprites.set(t.id, { value: t.value, x: tx, y: ty, tx, ty, scale: 0.4 });
        }
      }
      draw();
      schedule();
    },
  };
}
