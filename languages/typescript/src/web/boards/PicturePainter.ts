import type { GridPoint } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import { drawPicturePart } from "./drawPicturePart.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";
import { PictureCopies } from "./PictureCopies.js";
import type { PictureFrame } from "./PictureFrame.js";
import type { PicturePart } from "./PicturePart.js";
import { SPRITE_MOTION } from "./SPRITE_MOTION.js";

const HALF_TURN_DEGREES = 180;
/** How finely a picture that is still is placed between two pixels. */
const PIXEL_PARTS = 64;
const NO_INSET: GridPoint = { x: 0, y: 0 };

/** What a picture is painted with: where it is in pixels, its part to draw, and how it looks. */
interface PaintedPart extends PicturePart, PictureFrame {
  /** How many pixels the lengths of motions count as one, by which its glow grows. */
  readonly reachPixels: number;
}

type Look = Pick<PaintedPart, "turn" | "scale" | "glow" | "flare" | "grey">;

/** Has what is drawn next glow, flare or be grey as the picture does. */
const setEffects = (
  context: CanvasRenderingContext2D,
  { glow, flare, grey, reachPixels }: PaintedPart,
): void => {
  if (glow !== 0) {
    context.shadowColor = PICTURE_MOTION.glowColour;
    context.shadowBlur = PICTURE_MOTION.glowCells * reachPixels * glow;
  }
  if (flare !== 0) {
    context.shadowColor = SPRITE_MOTION.flareColour;
    context.shadowBlur = SPRITE_MOTION.flareCells * reachPixels * flare;
  }
  if (grey !== 0) {
    const dimmed = 1 - SPRITE_MOTION.greyDimming * grey;
    context.filter = `grayscale(${grey}) brightness(${dimmed})`;
  }
};

/** Whether a picture is drawn as its file has it, but for how much it hides. */
const isUpright = ({ turn, scale, glow, flare, grey }: Look): boolean =>
  scale === 1 && [turn, glow, flare, grey].every((share) => share === 0);

const getPixelPart = (pixels: number): number =>
  Math.round((pixels - Math.floor(pixels)) * PIXEL_PARTS) / PIXEL_PARTS;

/** Paints pictures on a canvas, from copies of them where they are drawn alike more than once. */
export class PicturePainter {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly copies = new PictureCopies();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.context = getCanvasContext(canvas);
  }

  /** Clears the canvas for the next painting. */
  startPainting(): void {
    const { width, height } = this.canvas;
    this.context.clearRect(0, 0, width, height);
    this.copies.startPainting();
  }

  /** Paints a picture in its box, about its middle when it is turned, scaled or glowing. */
  paint(part: PaintedPart): void {
    const { opacity, scale } = part;
    if (opacity * scale === 0) return;
    if (!isUpright(part)) {
      this.paintTurned(part);
      return;
    }
    if (opacity === 1) {
      this.paintUpright(part);
      return;
    }
    this.context.save();
    this.context.globalAlpha = opacity;
    this.paintUpright(part);
    this.context.restore();
  }

  /**
   * A copy of a picture that is still has it as far from the pixels' edges as it is on the canvas,
   * so that it is as sharp as from its file. One that moves is another way off in every frame.
   */
  private paintUpright(part: PaintedPart): void {
    const { at, isMoving } = part;
    const inset = isMoving ? NO_INSET : { x: getPixelPart(at.x), y: getPixelPart(at.y) };
    const copy = this.copies.take(part, inset);
    if (copy === null) drawPicturePart(this.context, part, at);
    else if (isMoving) this.context.drawImage(copy, at.x, at.y);
    else this.context.drawImage(copy, Math.round(at.x - inset.x), Math.round(at.y - inset.y));
  }

  private paintTurned(part: PaintedPart): void {
    const { context } = this;
    const { at, width, height, turn, scale, opacity } = part;
    context.save();
    context.translate(at.x + width / 2, at.y + height / 2);
    if (turn !== 0) context.rotate((turn * Math.PI) / HALF_TURN_DEGREES);
    if (scale !== 1) context.scale(scale, scale);
    if (opacity !== 1) context.globalAlpha = opacity;
    setEffects(context, part);
    const corner = { x: -width / 2, y: -height / 2 };
    const copy = part.isMoving ? this.copies.take(part, NO_INSET) : null;
    if (copy === null) drawPicturePart(context, part, corner);
    else context.drawImage(copy, corner.x, corner.y);
    context.restore();
  }
}
