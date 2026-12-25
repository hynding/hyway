import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import { ASSETS, SLIDE_MS_PER_CELL, assetUrl } from "../assets.ts";
import type { GridPoint } from "../../typescript/src/index.ts";
import type { Snapshot } from "../engine.ts";
import type { BoardRenderer } from "../renderer.ts";

const CELL_PX = 40;

const images = new Map<string, HTMLImageElement>();
function load(asset: string): HTMLImageElement {
  const cached = images.get(asset);
  if (cached !== undefined) return cached;
  const img = new Image();
  img.src = assetUrl(asset);
  images.set(asset, img);
  return img;
}

const distance = (a: GridPoint, b: GridPoint): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

const isAmong = (point: GridPoint, points: readonly GridPoint[]): boolean =>
  points.some((other) => other.x === point.x && other.y === point.y);

/** A slide in progress: where the piece started, the gems before it began, and when. */
interface Slide {
  from: GridPoint;
  gemsBefore: GridPoint[];
  startedAt: number;
}

/** Where the piece is `cells` cells into a slide toward `to`. */
function pointAlong(from: GridPoint, to: GridPoint, cells: number): GridPoint {
  const length = distance(from, to);
  const progress = length === 0 ? 1 : Math.min(Math.max(cells / length, 0), 1);
  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress };
}

/** Draws one sprite on a cell, or asks for a redraw once it has loaded. */
type DrawSprite = (asset: string, at: GridPoint) => void;

function drawBoard(snapshot: Snapshot, drawSprite: DrawSprite): void {
  for (let y = 0; y < snapshot.height; y++) {
    for (let x = 0; x < snapshot.width; x++) drawSprite(ASSETS.ice, { x, y });
  }
  for (const rock of snapshot.rocks) drawSprite(ASSETS.rock, rock);
}

/** How far a frame is into a slide: `cells` cells, or at rest when `slide` is null. */
interface Motion {
  slide: Slide | null;
  cells: number;
}

/** Draws one frame; returns true while the piece is still moving. */
function drawFrame(snapshot: Snapshot, { slide, cells }: Motion, drawSprite: DrawSprite): boolean {
  const from = slide?.from ?? snapshot.piece;
  drawBoard(snapshot, drawSprite);
  // Gems the piece has not reached yet stay on the board until it passes them.
  const gems = (slide?.gemsBefore ?? snapshot.gems).filter(
    (gem) => isAmong(gem, snapshot.gems) || distance(from, gem) > cells,
  );
  for (const gem of gems) drawSprite(ASSETS.gem, gem);
  drawSprite(ASSETS.piece, pointAlong(from, snapshot.piece, cells));
  return cells < distance(from, snapshot.piece);
}

/** Draws the board with drawImage and animates each slide; redraws once loading sprites finish. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): BoardRenderer {
  const ctx = getCanvasContext(canvas);
  let last: Snapshot | null = null;
  let slide: Slide | null = null;

  const drawSprite: DrawSprite = (asset, at) => {
    const img = load(asset);
    if (!img.complete) {
      img.addEventListener("load", () => requestAnimationFrame(frame), { once: true });
      return;
    }
    ctx.drawImage(img, at.x * CELL_PX, at.y * CELL_PX, CELL_PX, CELL_PX);
  };

  function frame(now: number): void {
    if (last === null) return;
    const cells = slide === null ? Infinity : (now - slide.startedAt) / SLIDE_MS_PER_CELL;
    if (drawFrame(last, { slide, cells }, drawSprite)) requestAnimationFrame(frame);
    else slide = null;
  }

  return {
    render(snapshot: Snapshot) {
      const [width, height] = [snapshot.width * CELL_PX, snapshot.height * CELL_PX];
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const previous = last;
      slide =
        previous !== null && snapshot.moves === previous.moves + 1
          ? { from: previous.piece, gemsBefore: previous.gems, startedAt: performance.now() }
          : null;
      last = snapshot;
      requestAnimationFrame(frame);
    },
  };
}
