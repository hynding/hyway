import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import {
  BOARD_COLOUR,
  BORDER_COLOUR,
  BORDER_SHADOW,
  BURST_COLOUR,
  BURST_FILL,
  CELL_COLOUR,
  GLOW_COLOUR,
  SIDE_COLOURS,
  assetUrl,
  greyFilter,
  tileImage,
} from "../assets.ts";
import type { SceneRenderer } from "../scene-types.ts";
import { HALF_CELL, outward } from "../layout.ts";
import type { Scene, Segment, TileSprite } from "../scene-types.ts";

const CELL_INSET = 0.04;
const CELL_RADIUS = 0.14;
const BORDER_WIDTH = 0.07;
const EDGE_WIDTH = 0.12;
const EDGE_OFFSET = 0.12;
const MARK_WIDTH = 0.06;
const GLOW_BLUR = 0.5;
const POPUP_FONT = 0.5;
const BURST_WIDTH = 0.08;
/** Dash and gap lengths of the cursor's outline, in cells. */
const CURSOR_DASH_LENGTH = 0.12;
const CURSOR_GAP_LENGTH = 0.08;
const CURSOR_DASH = [CURSOR_DASH_LENGTH, CURSOR_GAP_LENGTH];

const images = new Map<string, HTMLImageElement>();
/** Loads once; returns null until the image can be drawn (the next frame will try again). */
function loaded(name: string): HTMLImageElement | null {
  let img = images.get(name);
  if (!img) {
    img = new Image();
    img.src = assetUrl(name);
    images.set(name, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Matches the canvas's pixel size to its CSS size; returns pixels per view unit (one cell). */
function fitToDisplay(canvas: HTMLCanvasElement, scene: Scene): number {
  const width = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
  const height = Math.round((width * scene.size.rows) / scene.size.columns);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return width / scene.size.columns;
}

function strokeSegments(ctx: CanvasRenderingContext2D, segments: readonly Segment[]): void {
  ctx.beginPath();
  for (const s of segments) {
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
  }
  ctx.stroke();
}

function drawBoard(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { board } = scene;
  ctx.fillStyle = BOARD_COLOUR;
  ctx.beginPath();
  ctx.roundRect(
    board.x - EDGE_OFFSET,
    board.y - EDGE_OFFSET,
    board.width + 2 * EDGE_OFFSET,
    board.height + 2 * EDGE_OFFSET,
    CELL_RADIUS * 2,
  );
  ctx.fill();
  ctx.fillStyle = CELL_COLOUR;
  ctx.beginPath();
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      ctx.roundRect(
        board.x + x + CELL_INSET,
        board.y + y + CELL_INSET,
        1 - 2 * CELL_INSET,
        1 - 2 * CELL_INSET,
        CELL_RADIUS,
      );
    }
  }
  ctx.fill();
}

/** Each lane's mouth, pushed just outside the board so tiles never hide it. */
function drawEdges(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.lineWidth = EDGE_WIDTH;
  ctx.lineCap = "round";
  for (const edge of scene.edges) {
    const step = outward(edge.side);
    const [dx, dy] = [step.x * EDGE_OFFSET, step.y * EDGE_OFFSET];
    ctx.strokeStyle = SIDE_COLOURS[edge.side];
    strokeSegments(ctx, [
      { x1: edge.x1 + dx, y1: edge.y1 + dy, x2: edge.x2 + dx, y2: edge.y2 + dy },
    ]);
  }
}

function drawBorders(ctx: CanvasRenderingContext2D, segments: readonly Segment[]): void {
  if (segments.length === 0) return;
  ctx.lineCap = "round";
  ctx.strokeStyle = BORDER_SHADOW;
  ctx.lineWidth = BORDER_WIDTH * 2;
  strokeSegments(ctx, segments);
  ctx.strokeStyle = BORDER_COLOUR;
  ctx.lineWidth = BORDER_WIDTH;
  strokeSegments(ctx, segments);
}

function drawSprite(ctx: CanvasRenderingContext2D, sprite: TileSprite): void {
  const img = loaded(tileImage(sprite.tile));
  if (!img || sprite.alpha <= 0 || sprite.scale <= 0) return;
  ctx.save();
  ctx.globalAlpha = sprite.alpha;
  ctx.translate(sprite.x, sprite.y);
  ctx.rotate(sprite.rotation);
  if (sprite.glow > 0) {
    ctx.shadowColor = GLOW_COLOUR;
    ctx.shadowBlur = GLOW_BLUR * sprite.glow * ctx.getTransform().a;
  }
  if (sprite.grey > 0) {
    ctx.filter = greyFilter(sprite.grey);
  }
  ctx.drawImage(img, -sprite.scale / 2, -sprite.scale / 2, sprite.scale, sprite.scale);
  ctx.restore();
}

/** How a cell mark is outlined. */
interface MarkStyle {
  colour: string;
  dash: number[];
}

const CURSOR_MARK: MarkStyle = { colour: BORDER_COLOUR, dash: CURSOR_DASH };
const SELECTED_MARK: MarkStyle = { colour: GLOW_COLOUR, dash: [] };

function drawMark(
  ctx: CanvasRenderingContext2D,
  centre: { x: number; y: number } | null,
  style: MarkStyle,
): void {
  if (!centre) return;
  ctx.save();
  ctx.strokeStyle = style.colour;
  ctx.lineWidth = MARK_WIDTH;
  ctx.setLineDash(style.dash);
  ctx.beginPath();
  ctx.roundRect(
    centre.x - HALF_CELL + CELL_INSET,
    centre.y - HALF_CELL + CELL_INSET,
    1 - 2 * CELL_INSET,
    1 - 2 * CELL_INSET,
    CELL_RADIUS,
  );
  ctx.stroke();
  ctx.restore();
}

function drawBursts(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.save();
  ctx.lineWidth = BURST_WIDTH;
  for (const burst of scene.bursts) {
    ctx.globalAlpha = burst.alpha;
    ctx.strokeStyle = BURST_COLOUR;
    ctx.fillStyle = BURST_FILL;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, burst.radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPopups(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.font = `bold ${POPUP_FONT}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const popup of scene.popups) {
    ctx.globalAlpha = popup.alpha;
    ctx.lineWidth = 0.08;
    ctx.strokeStyle = BORDER_SHADOW;
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = GLOW_COLOUR;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

/** Draws each scene on a canvas in view units (one unit per cell), scaled to the canvas size. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): SceneRenderer {
  const ctx = getCanvasContext(canvas);
  return {
    render(scene) {
      const unit = fitToDisplay(canvas, scene);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(unit, 0, 0, unit, 0, 0);
      drawBoard(ctx, scene);
      drawEdges(ctx, scene);
      scene.incoming.forEach((sprite) => {
        drawSprite(ctx, sprite);
      });
      scene.tiles.forEach((sprite) => {
        drawSprite(ctx, sprite);
      });
      drawBursts(ctx, scene);
      drawBorders(ctx, scene.borders);
      drawMark(ctx, scene.cursor, CURSOR_MARK);
      drawMark(ctx, scene.selected, SELECTED_MARK);
      drawPopups(ctx, scene);
    },
  };
}
