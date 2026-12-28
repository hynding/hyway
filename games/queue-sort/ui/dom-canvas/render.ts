import { getTrailingRunLength } from "hyway/core";
import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import { itemUrl } from "../assets.ts";
import { queueEffects, queueGrid } from "../layout.ts";
import type { QueueEffects } from "../layout.ts";
import type { BoardRenderer, View } from "../renderer.ts";
import { boardGeometry, boardHeight, itemCorner, tubeAt } from "./geometry.ts";
import type { BoardGeometry, TubeRect } from "./geometry.ts";

/** How long a pour, fill or reject effect plays. */
const EFFECT_MS = 320;
const SHAKE_WAVES = 3;
const SHAKE_SIZE = 0.12;
const TUBE_RADIUS = 0.4;
const TUBE_LINE = 0.06;
const GLOW_BLUR = 0.6;
const TUBE_FILL = "rgba(255, 255, 255, 0.08)";
const TUBE_STROKE = "rgba(255, 255, 255, 0.45)";
const SELECTED_STROKE = "#ffd166";
const HINT_STROKE = "#7ee0ff";
const FILLED_GLOW = "#a6f4c5";

/** Everything one frame draws from. */
interface Frame {
  context: CanvasRenderingContext2D;
  view: View;
  geometry: BoardGeometry;
  effects: QueueEffects;
  /** 0 when the last action's effects start, 1 once they are over. */
  progress: number;
}

const images = new Map<number, HTMLImageElement>();
/** Loads once; `onLoad` redraws when the image arrives. */
function itemImage(item: number, onLoad: () => void): HTMLImageElement {
  const cached = images.get(item);
  if (cached !== undefined) return cached;
  const image = new Image();
  image.addEventListener("load", onLoad);
  image.src = itemUrl(item);
  images.set(item, image);
  return image;
}

function tubeStroke(frame: Frame, index: number): string {
  if (frame.view.snapshot.selected === index) return SELECTED_STROKE;
  if (frame.view.hint?.from === index || frame.view.hint?.to === index) return HINT_STROKE;
  return TUBE_STROKE;
}

function drawTube(frame: Frame, tube: TubeRect, index: number): void {
  const { context, geometry } = frame;
  const isGlowing = frame.effects.filled.has(index) && frame.progress < 1;
  context.save();
  context.shadowColor = FILLED_GLOW;
  context.shadowBlur = isGlowing ? GLOW_BLUR * geometry.unit * (1 - frame.progress) : 0;
  context.beginPath();
  context.roundRect(tube.x, tube.y, tube.width, tube.height, [
    0,
    0,
    geometry.unit * TUBE_RADIUS,
    geometry.unit * TUBE_RADIUS,
  ]);
  context.fillStyle = TUBE_FILL;
  context.fill();
  context.lineWidth = TUBE_LINE * geometry.unit;
  context.strokeStyle = tubeStroke(frame, index);
  context.stroke();
  context.restore();
}

/** How far each item of a queue rises: the selected run is lifted, landed items fall into place. */
function itemRise(frame: Frame, index: number, queue: readonly number[]): (slot: number) => number {
  const lifted = frame.view.snapshot.selected === index ? getTrailingRunLength(queue) : 0;
  const landed = frame.effects.landed.get(index) ?? 0;
  const falling = frame.geometry.lift * (1 - frame.progress) ** 2;
  return (slot) => {
    const fromTop = queue.length - slot;
    if (fromTop <= lifted) return frame.geometry.lift;
    return fromTop <= landed ? falling : 0;
  };
}

function drawQueue(frame: Frame, index: number, repaint: () => void): void {
  const tube = frame.geometry.tubes[index];
  const queue = frame.view.snapshot.queues[index];
  if (tube === undefined || queue === undefined) return;
  const isShaking = frame.effects.rejected.has(index) && frame.progress < 1;
  const shake = isShaking ? Math.sin(frame.progress * Math.PI * 2 * SHAKE_WAVES) * SHAKE_SIZE : 0;
  const shifted = { ...tube, x: tube.x + shake * frame.geometry.unit };
  drawTube(frame, shifted, index);
  const rise = itemRise(frame, index, queue);
  queue.forEach((item, slot) => {
    const corner = itemCorner(frame.geometry, shifted, slot);
    const size = frame.geometry.unit;
    frame.context.drawImage(itemImage(item, repaint), corner.x, corner.y - rise(slot), size, size);
  });
}

/** The queue under a click, or null. */
function clickedQueue(
  canvas: HTMLCanvasElement,
  geometry: BoardGeometry,
  event: MouseEvent,
): number | null {
  const bounds = canvas.getBoundingClientRect();
  const scale = canvas.width / bounds.width;
  return tubeAt(
    geometry,
    (event.clientX - bounds.left) * scale,
    (event.clientY - bounds.top) * scale,
  );
}

/** Draws the queues as tubes on a canvas and animates each action's effects. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): BoardRenderer {
  const context = getCanvasContext(canvas);
  let view: View | null = null;
  let geometry: BoardGeometry | null = null;
  let startedAt = 0;
  let listener: (queue: number) => void = () => undefined;

  const paint = (now: number) => {
    if (view === null || geometry === null) return;
    const progress = Math.min(1, (now - startedAt) / EFFECT_MS);
    const frame: Frame = { context, view, geometry, effects: queueEffects(view.events), progress };
    context.clearRect(0, 0, canvas.width, canvas.height);
    const repaint = () => requestAnimationFrame(paint);
    view.snapshot.queues.forEach((_, index) => {
      drawQueue(frame, index, repaint);
    });
    if (progress < 1) repaint();
  };

  canvas.addEventListener("click", (event) => {
    const queue = geometry === null ? null : clickedQueue(canvas, geometry, event);
    if (queue !== null) listener(queue);
  });

  return {
    render(next) {
      view = next;
      const grid = queueGrid(next.snapshot.queues.length);
      const width = canvas.clientWidth * devicePixelRatio;
      canvas.width = width;
      canvas.height = boardHeight(width, grid, next.snapshot.queueSize);
      geometry = boardGeometry(width, grid, next.snapshot.queueSize);
      startedAt = performance.now();
      requestAnimationFrame(paint);
    },
    onQueueClick(next) {
      listener = next;
    },
  };
}
